import type {
  DiskSpaceCategory,
  DiskSpaceItem,
  DiskSpaceKind,
  DiskSpaceReport,
} from "@t3tools/contracts";
import { uiText } from "~/portI18n";

/**
 * How the cleanup pane names and colours each kind of on-disk data. Labels are
 * getters so a language switch re-reads them instead of freezing the first read.
 */
export const DISK_SPACE_KINDS: ReadonlyArray<{
  readonly kind: DiskSpaceKind;
  readonly label: string;
  readonly hint: string;
  readonly color: string;
}> = [
  {
    kind: "worktrees",
    get label() {
      return uiText("Task worktrees");
    },
    get hint() {
      return uiText("Copies of your projects made for tasks, with their dependencies.");
    },
    color: "#5b9bbd",
  },
  {
    kind: "browser-artifacts",
    get label() {
      return uiText("Browser artifacts");
    },
    get hint() {
      return uiText("Screenshots and recordings the agent's browser wrote.");
    },
    color: "#d97757",
  },
  {
    kind: "agent-history",
    get label() {
      return uiText("Agent history");
    },
    get hint() {
      return uiText("Conversation records kept by the agent. Never removed automatically.");
    },
    color: "#8c7bd1",
  },
  {
    kind: "database",
    get label() {
      return uiText("Chat database");
    },
    get hint() {
      return uiText("Every conversation lives here, including its revisions.");
    },
    color: "#4d9f8a",
  },
  {
    kind: "attachments",
    get label() {
      return uiText("Attachments");
    },
    get hint() {
      return uiText("Files and images attached to messages.");
    },
    color: "#8b8b8b",
  },
  {
    kind: "logs",
    get label() {
      return uiText("Logs");
    },
    get hint() {
      return uiText("Server and provider logs, rotated on the retention you set.");
    },
    color: "#b8a24a",
  },
];

export function categoryFor(
  report: DiskSpaceReport | null,
  kind: DiskSpaceKind,
): DiskSpaceCategory | undefined {
  return report?.categories.find((category) => category.kind === kind);
}

/** The rows the next run would delete: past the retention window the settings hold. */
export function overRetentionItems(category: DiskSpaceCategory | undefined): DiskSpaceItem[] {
  return (category?.items ?? []).filter((item) => item.overRetention);
}

export function overRetentionBytes(category: DiskSpaceCategory | undefined): number {
  return overRetentionItems(category).reduce((total, item) => total + (item.bytes ?? 0), 0);
}

export function removableCategories(
  report: DiskSpaceReport | null,
): ReadonlyArray<DiskSpaceCategory> {
  return (report?.categories ?? []).filter((category) => category.disposition === "removable");
}

/** A share of the measured total, clamped so a rounding artifact cannot exceed 100%. */
export function sharePercent(bytes: number | null, total: number): number {
  if (bytes === null || total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((bytes / total) * 100)));
}

export function daysSince(iso: string | null, now: number): number | null {
  if (iso === null) return null;
  const time = Date.parse(iso);
  return Number.isNaN(time) ? null : Math.max(0, Math.floor((now - time) / 86_400_000));
}

/** Free space and what changed since the last daily sample, when two exist. */
export function summarizeGrowth(history: DiskSpaceReport["history"]): {
  readonly days: number;
  readonly freeBytesChange: number | null;
  readonly fastest: { readonly kind: DiskSpaceKind; readonly bytesChange: number } | null;
} | null {
  const current = history.at(-1);
  const previous = history.at(-2);
  if (current === undefined || previous === undefined) return null;
  const days = Math.max(
    1,
    Math.round((Date.parse(current.at) - Date.parse(previous.at)) / 86_400_000),
  );
  let fastest: { kind: DiskSpaceKind; bytesChange: number } | null = null;
  for (const [kind, after] of Object.entries(current.bytesByKind) as Array<
    [DiskSpaceKind, number]
  >) {
    const before = previous.bytesByKind[kind];
    if (before === undefined) continue;
    const bytesChange = after - before;
    if (bytesChange > 0 && (fastest === null || bytesChange > fastest.bytesChange)) {
      fastest = { kind, bytesChange };
    }
  }
  return {
    days,
    freeBytesChange:
      current.freeBytes !== null && previous.freeBytes !== null
        ? current.freeBytes - previous.freeBytes
        : null,
    fastest,
  };
}
