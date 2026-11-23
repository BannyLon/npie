import type { DiskSpaceReport, EnvironmentId, StorageCleanupReport } from "@t3tools/contracts";
import { useAtomValue } from "@effect/atom-react";
import { memo, useMemo, useState } from "react";
import { FolderOpenIcon, HardDriveIcon, ShieldCheckIcon, Trash2Icon } from "lucide-react";

import { formatBytes } from "../../lib/formatBytes";
import { environmentAtomList, environmentIdsKey } from "../../state/environmentAtomList";
import { serverEnvironment } from "../../state/server";
import { useAtomCommand } from "../../state/use-atom-command";
import { useUiText } from "../../portI18n/useUiText";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "../ui/alert-dialog";
import { Button } from "../ui/button";
import { Spinner } from "../ui/spinner";
import { toastManager } from "../ui/toast";
import { DiskUsagePanel } from "./DiskUsagePanel";
import {
  DISK_SPACE_KINDS,
  daysSince,
  overRetentionItems,
  removableCategories,
} from "./diskSpaceModel";
import "./usageCleanup.css";

/** The last cleanup run per environment: what was removed, what the rules protected, and why. */
const cleanupReportsAtom = environmentAtomList("web-usage-cleanup-reports", (environmentId) =>
  serverEnvironment.storageCleanupReport({ environmentId, input: {} }),
);
const cleanupPermissionsAtom = environmentAtomList(
  "web-usage-cleanup-permissions",
  serverEnvironment.runStorageCleanup.permissionAtom,
);
/** Per-volume sizes are measured on the server and cached for ten minutes. */
const diskSpaceAtom = environmentAtomList("web-usage-disk-space", (environmentId) =>
  serverEnvironment.diskSpace({ environmentId, input: {} }),
);

type CleanupEnvironment = { environmentId: EnvironmentId; label: string };

type CleanupEntry = StorageCleanupReport["entries"][number];

const KIND_LABELS: Record<CleanupEntry["kind"], string> = {
  worktree: "Worktrees",
  "browser-artifacts": "Browser artifacts",
  logs: "Logs",
};

/** How a disk kind is named on a cleanup row; the cleanup's own kinds come from KIND_LABELS. */
function kindLabel(kind: (typeof DISK_SPACE_KINDS)[number]["kind"]): string {
  return DISK_SPACE_KINDS.find((entry) => entry.kind === kind)?.label ?? kind;
}

function summarizeEntries(entries: ReadonlyArray<CleanupEntry>) {
  const candidates = entries.filter((entry) => entry.outcome === "removed");
  const kept = entries.filter((entry) => entry.outcome === "kept");
  const failed = entries.filter((entry) => entry.outcome === "failed");
  const bytes = candidates.reduce((total, entry) => total + (entry.bytes ?? 0), 0);
  const byKind = new Map<CleanupEntry["kind"], number>();
  for (const entry of candidates) byKind.set(entry.kind, (byKind.get(entry.kind) ?? 0) + 1);
  return { candidates, kept, failed, bytes, byKind };
}

/**
 * The usage page's fourth pane: what the cleanup rules would touch, and the last run's receipts.
 * Every row names the path it acted on, so a run is never a black box.
 */
export const UsageCleanupTab = memo(function UsageCleanupTab(props: {
  environments: ReadonlyArray<CleanupEnvironment>;
}) {
  const uiText = useUiText();
  const ids = useMemo(
    () => [...new Set(props.environments.map((environment) => environment.environmentId))].sort(),
    [props.environments],
  );
  const reports = useAtomValue(cleanupReportsAtom(environmentIdsKey(ids)));
  const permissions = useAtomValue(cleanupPermissionsAtom(environmentIdsKey(ids)));
  const diskSpaces = useAtomValue(diskSpaceAtom(environmentIdsKey(ids)));
  const run = useAtomCommand(serverEnvironment.runStorageCleanup);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [lastRun, setLastRun] = useState<ReadonlyArray<StorageCleanupReport>>([]);
  // Ages and "fresher than" lines are read against one moment, not per row.
  const [now] = useState(() => Date.now());

  const rows = props.environments.map((environment, index) => {
    const query = reports[index];
    const report =
      query?._tag === "Success"
        ? query.value
        : (lastRun.find((entry) => entry.startedAt) ?? null);
    const diskQuery = diskSpaces[index];
    const diskReport: DiskSpaceReport | null =
      diskQuery?._tag === "Success" ? diskQuery.value : null;
    return {
      ...environment,
      report,
      diskReport,
      diskLoading: diskQuery?.waiting === true,
      diskFailed: diskQuery?._tag === "Failure",
      loading: query?.waiting === true,
      failed: query?._tag === "Failure",
      allowed: permissions[index] === true,
    };
  });

  const combined = rows.reduce(
    (totals, row) => {
      if (!row.report) return totals;
      const summary = summarizeEntries(row.report.entries);
      return {
        bytes: totals.bytes + summary.bytes,
        removed: totals.removed + row.report.counts.removed,
        kept: totals.kept + row.report.counts.kept,
        failed: totals.failed + row.report.counts.failed,
      };
    },
    { bytes: 0, removed: 0, kept: 0, failed: 0 },
  );

  // What the next run would delete, row by row: files already past the retention
  // window. Worktrees are judged at run time (uncommitted changes protect them),
  // so they appear as one summary per machine instead of a per-path verdict.
  const previewRows = rows.flatMap((row) =>
    removableCategories(row.diskReport).flatMap((category) =>
      overRetentionItems(category).map((item) => ({
        key: `${row.environmentId}:${item.path}`,
        environmentLabel: row.label,
        kindLabel: kindLabel(category.kind),
        path: item.path,
        bytes: item.bytes,
        age: daysSince(item.modifiedAt, now),
      })),
    ),
  );
  const worktreeRows = rows.flatMap((row) => {
    const category = removableCategories(row.diskReport).find(
      (entry) => entry.kind === "worktrees",
    );
    if (category === undefined) return [];
    return [
      {
        key: `${row.environmentId}:worktrees`,
        environmentLabel: row.label,
        bytes: category.bytes,
        count: category.items.length + category.unlistedItemCount,
      },
    ];
  });
  const previewBytes = previewRows.reduce((total, entry) => total + (entry.bytes ?? 0), 0);

  const execute = async () => {
    setBusy(true);
    const finished: StorageCleanupReport[] = [];
    for (const row of rows) {
      if (!row.allowed) continue;
      const result = await run({ environmentId: row.environmentId, input: {} });
      if (result._tag === "Success") {
        finished.push(result.value);
        const failures = result.value.entries.filter((entry) => entry.outcome === "failed");
        if (failures.length > 0) {
          toastManager.add({
            type: "error",
            title: uiText("Cleanup failed on {label}", { label: row.label }),
            description: failures[0]!.reason,
          });
        }
      }
    }
    setLastRun(finished);
    setBusy(false);
    setConfirming(false);
  };

  if (props.environments.length === 0) {
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        {uiText("Connect an environment to see cleanup.")}
      </p>
    );
  }

  return (
    <div data-usage-cleanup className="space-y-4 py-1">
      <div data-cleanup-kpis>
        <article data-cleanup-kpi>
          <div data-cleanup-kpi-label>
            <Trash2Icon aria-hidden="true" />
            {uiText("Recovered last run")}
          </div>
          <div data-cleanup-kpi-value>{formatBytes(combined.bytes)}</div>
          <div data-cleanup-kpi-hint>
            {uiText("{count} items removed", { count: combined.removed })}
          </div>
        </article>
        <article data-cleanup-kpi>
          <div data-cleanup-kpi-label>
            <ShieldCheckIcon aria-hidden="true" />
            {uiText("Protected by rules")}
          </div>
          <div data-cleanup-kpi-value>{combined.kept}</div>
          <div data-cleanup-kpi-hint>{uiText("Kept, with the reason on every row")}</div>
        </article>
        <article data-cleanup-kpi>
          <div data-cleanup-kpi-label>
            <HardDriveIcon aria-hidden="true" />
            {uiText("Machines")}
          </div>
          <div data-cleanup-kpi-value>{rows.length}</div>
          <div data-cleanup-kpi-hint>
            {uiText("{count} runs ready", {
              count: rows.filter((row) => row.allowed).length,
            })}
          </div>
        </article>
        <article data-cleanup-kpi data-tone={combined.failed > 0 ? "warn" : undefined}>
          <div data-cleanup-kpi-label>
            <FolderOpenIcon aria-hidden="true" />
            {uiText("Could not remove")}
          </div>
          <div data-cleanup-kpi-value>{combined.failed}</div>
          <div data-cleanup-kpi-hint>{uiText("Retried on the next run")}</div>
        </article>
      </div>

      <section data-cleanup-card data-disk-card>
        <header data-cleanup-card-head>
          <div>
            <h3>{uiText("Disk usage by volume")}</h3>
            <p>{uiText("Open a row to see the exact paths behind its size.")}</p>
          </div>
        </header>
        <DiskUsagePanel
          label={rows.length > 1 ? (rows[0]?.label ?? null) : null}
          report={rows[0]?.diskReport ?? null}
          loading={rows[0]?.diskLoading === true}
          failed={rows[0]?.diskFailed === true}
          now={now}
        />
        {rows.slice(1).map((row) => (
          <DiskUsagePanel
            key={row.environmentId}
            label={row.label}
            report={row.diskReport}
            loading={row.diskLoading}
            failed={row.diskFailed}
            now={now}
          />
        ))}
      </section>

      <div data-cleanup-columns>
        <section data-cleanup-card>
          <header data-cleanup-card-head>
            <div>
              <h3>{uiText("Preview")}</h3>
              <p>{uiText("Paths the next run would clean under your retention rules.")}</p>
            </div>
            <Button
              onClick={() => setConfirming(true)}
              disabled={busy || !rows.some((row) => row.allowed)}
              size="sm"
            >
              {busy ? <Spinner /> : null}
              {uiText("Clean now")}
            </Button>
          </header>
          {previewRows.length === 0 && worktreeRows.length === 0 ? (
            <p data-cleanup-empty>
              {uiText("Nothing to clean right now. Worktrees with uncommitted changes stay put.")}
            </p>
          ) : (
            <>
              {previewRows.length === 0 ? (
                <p data-cleanup-empty>
                  {uiText(
                    "Retention is off for artifacts and logs, so this run only applies your worktree rules.",
                  )}
                </p>
              ) : null}
              {worktreeRows.length > 0 ? (
                <ul data-cleanup-list>
                  {worktreeRows.map((row) => (
                    <li key={row.key} data-cleanup-row data-outcome="pending">
                      <span data-cleanup-kind>{uiText("Worktrees")}</span>
                      <span data-cleanup-path>
                        {uiText("{count} worktrees · judged by the rules at run time", {
                          count: row.count,
                        })}
                      </span>
                      <span data-cleanup-bytes>
                        {row.bytes === null ? "—" : formatBytes(row.bytes)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
              {previewRows.length > 0 ? (
                <ul data-cleanup-list>
                  {previewRows.slice(0, 12).map((entry) => (
                    <li key={entry.key} data-cleanup-row data-outcome="pending">
                      <span data-cleanup-kind>{entry.kindLabel}</span>
                      <span data-cleanup-path title={entry.path}>
                        {entry.path}
                      </span>
                      <span data-cleanup-bytes>
                        {entry.age === null ? "" : uiText("{count}d", { count: entry.age })}{" "}
                        {entry.bytes === null ? "—" : formatBytes(entry.bytes)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
              {previewRows.length > 12 ? (
                <p data-cleanup-empty>
                  {uiText("+{count} more paths in the confirmation.", {
                    count: previewRows.length - 12,
                  })}
                </p>
              ) : null}
            </>
          )}
        </section>

        <section data-cleanup-card>
          <header data-cleanup-card-head>
            <div>
              <h3>{uiText("Protected items")}</h3>
              <p>{uiText("Each kept path keeps the reason that protected it.")}</p>
            </div>
          </header>
          {rows.every((row) => (row.report?.entries.length ?? 0) === 0) ? (
            <p data-cleanup-empty>{uiText("No cleanup has run on these machines yet.")}</p>
          ) : (
            <ul data-cleanup-list>
              {rows.flatMap((row) =>
                (row.report?.entries ?? [])
                  .filter((entry) => entry.outcome !== "removed")
                  .slice(0, 6)
                  .map((entry, index) => (
                    <li
                      key={`${row.environmentId}-${entry.path ?? entry.reason}-${index}`}
                      data-cleanup-row
                      data-outcome={entry.outcome}
                    >
                      <span data-cleanup-kind>{uiText(KIND_LABELS[entry.kind])}</span>
                      <span data-cleanup-path title={entry.path ?? undefined}>
                        {entry.path ?? uiText("No path recorded")} · {entry.reason}
                      </span>
                      <span data-cleanup-bytes>{row.label}</span>
                    </li>
                  )),
              )}
            </ul>
          )}
        </section>
      </div>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogPopup>
          <AlertDialogHeader>
            <AlertDialogTitle>{uiText("Clean up storage?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {uiText(
                "This removes {count} items across {machines} machines and frees about {bytes}. Kept worktrees with uncommitted changes are untouched.",
                {
                  count: previewRows.length,
                  machines: rows.filter((row) => row.allowed).length,
                  bytes: formatBytes(previewBytes),
                },
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {previewRows.length > 0 ? (
            <ul data-cleanup-confirm-list>
              {previewRows.map((entry) => (
                <li key={entry.key}>
                  <span data-cleanup-kind>{entry.kindLabel}</span>
                  <span data-cleanup-path title={entry.path}>
                    {entry.path}
                  </span>
                  <span data-cleanup-bytes>
                    {entry.bytes === null ? "—" : formatBytes(entry.bytes)}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="ghost" />}>
              {uiText("Cancel")}
            </AlertDialogClose>
            <Button onClick={() => void execute()} disabled={busy}>
              {busy ? <Spinner /> : null}
              {uiText("Run cleanup")}
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>
    </div>
  );
});
