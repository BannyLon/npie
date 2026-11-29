import type { DiskSpaceCategory, DiskSpaceReport } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import {
  categoryFor,
  daysSince,
  overRetentionBytes,
  overRetentionItems,
  removableCategories,
  sharePercent,
  summarizeGrowth,
} from "./diskSpaceModel";

const category = (
  kind: DiskSpaceCategory["kind"],
  bytes: number | null,
  disposition: DiskSpaceCategory["disposition"],
  items: DiskSpaceCategory["items"] = [],
): DiskSpaceCategory => ({
  kind,
  path: `/data/${kind}`,
  bytes,
  items,
  unlistedItemCount: 0,
  disposition,
});

const entry = (
  name: string,
  overRetention: boolean,
  bytes: number | null,
  modifiedAt: string | null = null,
) => ({ name, path: `/data/${name}`, bytes, modifiedAt, overRetention });

const report = (categories: ReadonlyArray<DiskSpaceCategory>): DiskSpaceReport => ({
  measuredAt: "2026-11-23T00:00:00.000Z",
  measuring: false,
  volume: { freeBytes: 60, totalBytes: 100 },
  categories,
  history: [],
});

describe("disk space model", () => {
  it("finds a category by kind and keeps only removable ones for previews", () => {
    const value = report([
      category("logs", 30, "removable"),
      category("database", 200, "protected"),
      category("attachments", 10, "protected"),
    ]);
    expect(categoryFor(value, "logs")?.bytes).toBe(30);
    expect(categoryFor(value, "worktrees")).toBeUndefined();
    expect(removableCategories(value).map((entry) => entry.kind)).toEqual(["logs"]);
    expect(removableCategories(null)).toEqual([]);
  });

  it("counts only the rows past retention, and sums what is known", () => {
    const logs = category("logs", 300, "removable", [
      entry("old.log", true, 100),
      entry("older.log", true, 200),
      entry("fresh.log", false, 400),
      entry("unmeasured.log", true, null),
    ]);
    expect(overRetentionItems(logs).map((item) => item.name)).toEqual([
      "old.log",
      "older.log",
      "unmeasured.log",
    ]);
    expect(overRetentionBytes(logs)).toBe(300);
    expect(overRetentionBytes(undefined)).toBe(0);
  });

  it("reads a share of the total without rounding past it", () => {
    expect(sharePercent(50, 100)).toBe(50);
    expect(sharePercent(100, 60)).toBe(100);
    expect(sharePercent(null, 100)).toBe(0);
    expect(sharePercent(10, 0)).toBe(0);
  });

  it("counts whole days since a timestamp", () => {
    const now = Date.parse("2026-11-23T12:00:00.000Z");
    expect(daysSince("2026-11-20T12:00:00.000Z", now)).toBe(3);
    expect(daysSince("2026-11-23T18:00:00.000Z", now)).toBe(0);
    expect(daysSince(null, now)).toBeNull();
    expect(daysSince("not-a-date", now)).toBeNull();
  });

  it("reports which kind grew fastest, once two days exist", () => {
    expect(summarizeGrowth([])).toBeNull();
    const growth = summarizeGrowth([
      {
        at: "2026-11-21T00:00:00.000Z",
        freeBytes: 900,
        bytesByKind: { logs: 10, worktrees: 100 },
      },
      {
        at: "2026-11-23T00:00:00.000Z",
        freeBytes: 700,
        bytesByKind: { logs: 60, worktrees: 110 },
      },
    ]);
    expect(growth).toEqual({
      days: 2,
      freeBytesChange: -200,
      fastest: { kind: "logs", bytesChange: 50 },
    });
  });
});
