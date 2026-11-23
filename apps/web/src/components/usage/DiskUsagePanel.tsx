import type { DiskSpaceReport } from "@t3tools/contracts";
import { ChevronDownIcon, ChevronRightIcon, CopyIcon } from "lucide-react";
import { useState } from "react";

import { formatBytes } from "../../lib/formatBytes";
import { useUiText } from "../../portI18n/useUiText";
import {
  DISK_SPACE_KINDS,
  categoryFor,
  daysSince,
  overRetentionItems,
  sharePercent,
  summarizeGrowth,
} from "./diskSpaceModel";

/**
 * One machine's on-disk footprint: the volume it lives on, what each kind of
 * data takes, and — opened per row — the exact paths behind a size, so the
 * number above is checkable instead of a claim.
 */
export function DiskUsagePanel(props: {
  readonly label: string | null;
  readonly report: DiskSpaceReport | null;
  readonly loading: boolean;
  readonly failed: boolean;
  readonly now: number;
}) {
  const uiText = useUiText();
  const [openKind, setOpenKind] = useState<string | null>(null);
  const report = props.report;
  const total = report?.volume?.totalBytes ?? 0;
  const free = report?.volume?.freeBytes ?? 0;
  const used = Math.max(0, total - free);
  const growth = report ? summarizeGrowth(report.history) : null;

  if (props.failed) {
    return <p data-cleanup-empty>{uiText("This machine could not report disk usage.")}</p>;
  }
  if (!report) {
    return (
      <p data-cleanup-empty role="status">
        {props.loading ? uiText("Measuring disk usage…") : uiText("No measurement yet.")}
      </p>
    );
  }

  return (
    <div data-disk-usage>
      {props.label ? <h4 data-disk-title>{props.label}</h4> : null}
      {report.volume ? (
        <div data-disk-volume>
          <div data-disk-volume-line>
            <span>
              {uiText("{used} used of {total}", {
                used: formatBytes(used),
                total: formatBytes(total),
              })}
            </span>
            <span data-disk-volume-free>
              {uiText("{free} free", { free: formatBytes(free) })}
            </span>
          </div>
          <div data-disk-bar aria-hidden="true">
            <span data-disk-bar-fill style={{ width: `${sharePercent(used, total)}%` }} />
          </div>
          {growth?.freeBytesChange ? (
            <p data-disk-growth>
              {growth.freeBytesChange < 0
                ? uiText("{bytes} less free than {days}d ago", {
                    bytes: formatBytes(Math.abs(growth.freeBytesChange)),
                    days: growth.days,
                  })
                : uiText("{bytes} more free than {days}d ago", {
                    bytes: formatBytes(growth.freeBytesChange),
                    days: growth.days,
                  })}
            </p>
          ) : null}
        </div>
      ) : null}
      {report.measuring ? (
        <p data-disk-growth role="status">
          {uiText("Measuring now — sizes fill in when this pass finishes.")}
        </p>
      ) : null}

      <ul data-disk-kinds>
        {DISK_SPACE_KINDS.map((entry) => {
          const category = categoryFor(report, entry.kind);
          if (category === undefined) return null;
          const open = openKind === entry.kind;
          const expired = overRetentionItems(category).length;
          return (
            <li key={entry.kind} data-disk-kind data-open={open ? "true" : undefined}>
              <button
                type="button"
                data-disk-kind-head
                aria-expanded={open}
                onClick={() => setOpenKind(open ? null : entry.kind)}
              >
                <span data-disk-swatch style={{ background: entry.color }} aria-hidden="true" />
                <span data-disk-kind-name>
                  <span>{entry.label}</span>
                  <span data-disk-kind-hint>{entry.hint}</span>
                </span>
                <span data-disk-kind-bytes>
                  {category.bytes === null ? "—" : formatBytes(category.bytes)}
                </span>
                <span data-disk-kind-share>{sharePercent(category.bytes, used)}%</span>
                <span data-disk-kind-state data-state={category.disposition}>
                  {category.disposition === "protected"
                    ? uiText("Protected")
                    : uiText("Removable")}
                </span>
                {open ? (
                  <ChevronDownIcon aria-hidden="true" data-disk-chevron />
                ) : (
                  <ChevronRightIcon aria-hidden="true" data-disk-chevron />
                )}
              </button>
              {open ? (
                <div data-disk-items>
                  <p data-disk-items-path>{category.path}</p>
                  {category.items.length === 0 ? (
                    <p data-disk-items-empty>{uiText("Nothing here yet.")}</p>
                  ) : (
                    <ul>
                      {category.items.map((item) => {
                        const age = daysSince(item.modifiedAt, props.now);
                        return (
                          <li key={item.path} data-disk-item>
                            <span data-disk-item-name title={item.path}>
                              {item.name}
                            </span>
                            <span data-disk-item-bytes>
                              {item.bytes === null ? "—" : formatBytes(item.bytes)}
                            </span>
                            <span data-disk-item-age>
                              {age === null ? "" : uiText("{count}d old", { count: age })}
                            </span>
                            {item.overRetention ? (
                              <span data-disk-item-flag>
                                {uiText("Past retention · next run removes it")}
                              </span>
                            ) : null}
                            <button
                              type="button"
                              data-disk-copy
                              title={uiText("Copy path")}
                              aria-label={uiText("Copy path")}
                              onClick={() => void navigator.clipboard?.writeText(item.path)}
                            >
                              <CopyIcon aria-hidden="true" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  {category.unlistedItemCount > 0 ? (
                    <p data-disk-items-empty>
                      {uiText("{count} more not listed", { count: category.unlistedItemCount })}
                    </p>
                  ) : null}
                  {expired > 0 ? (
                    <p data-disk-items-note>
                      {uiText("{count} entries are past your retention window.", { count: expired })}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      <p data-disk-footnote>
        {uiText("Database, attachments and agent history are never removed by cleanup.")}
      </p>
    </div>
  );
}
