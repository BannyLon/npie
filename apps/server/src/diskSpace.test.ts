import { describe, expect, it } from "@effect/vitest";
import type { DiskSpaceItem } from "@t3tools/contracts";

import {
  appendDailySample,
  flagOverRetention,
  parseDuKilobytes,
  summarizeGrowth,
} from "./diskSpace.ts";

const item = (name: string, modifiedAt: string | null, bytes: number | null = 1024) =>
  ({
    name,
    path: `/data/${name}`,
    bytes,
    modifiedAt,
  }) satisfies Omit<DiskSpaceItem, "overRetention">;

describe("disk space parsing", () => {
  it("reads kilobytes from du and rejects output without a total", () => {
    expect(parseDuKilobytes("2048\t/Users/me/data\n")).toBe(2_097_152);
    expect(parseDuKilobytes("du: cannot read\n")).toBeNull();
    expect(parseDuKilobytes("")).toBeNull();
  });

  it("flags exactly the entries past the retention window", () => {
    const now = Date.parse("2026-11-23T00:00:00.000Z");
    const flagged = flagOverRetention(
      [
        item("fresh", "2026-11-22T00:00:00.000Z"),
        item("stale", "2026-11-01T00:00:00.000Z"),
        item("unknown", null),
      ],
      7,
      now,
    );
    expect(flagged.map((entry) => [entry.name, entry.overRetention])).toEqual([
      ["fresh", false],
      ["stale", true],
      ["unknown", false],
    ]);
  });

  it("flags nothing when the retention rule is off", () => {
    const flagged = flagOverRetention(
      [item("old", "2020-01-01T00:00:00.000Z")],
      null,
      Date.parse("2026-11-23T00:00:00.000Z"),
    );
    expect(flagged[0]?.overRetention).toBe(false);
  });
});

describe("disk space history", () => {
  it("keeps one sample per day, newest last", () => {
    const history = [
      { at: "2026-11-20T09:00:00.000Z", freeBytes: 10, bytesByKind: {} },
      { at: "2026-11-21T09:00:00.000Z", freeBytes: 9, bytesByKind: {} },
    ];
    const next = appendDailySample(
      history,
      { at: "2026-11-21T18:00:00.000Z", freeBytes: 8, bytesByKind: {} },
      30,
    );
    expect(next.map((sample) => sample.at)).toEqual([
      "2026-11-20T09:00:00.000Z",
      "2026-11-21T18:00:00.000Z",
    ]);
    expect(next.at(-1)?.freeBytes).toBe(8);
  });

  it("caps the history at the newest samples", () => {
    const history = Array.from({ length: 30 }, (_, index) => ({
      at: `2026-10-${String(index + 1).padStart(2, "0")}T00:00:00.000Z`,
      freeBytes: index,
      bytesByKind: {},
    }));
    const next = appendDailySample(
      history,
      { at: "2026-11-22T00:00:00.000Z", freeBytes: 99, bytesByKind: {} },
      30,
    );
    expect(next).toHaveLength(30);
    expect(next[0]?.at).toBe("2026-10-02T00:00:00.000Z");
  });

  it("names the category that grew fastest between two samples", () => {
    const growth = summarizeGrowth([
      {
        at: "2026-11-21T00:00:00.000Z",
        freeBytes: 5_000,
        bytesByKind: { logs: 100, worktrees: 1_000 },
      },
      {
        at: "2026-11-22T00:00:00.000Z",
        freeBytes: 4_000,
        bytesByKind: { logs: 900, worktrees: 1_200 },
      },
    ]);
    expect(growth?.days).toBe(1);
    expect(growth?.freeBytesChange).toBe(-1_000);
    expect(growth?.fastest).toEqual({ kind: "logs", bytesChange: 800 });
  });

  it("has no growth story until a second day is measured", () => {
    expect(summarizeGrowth([])).toBeNull();
    expect(
      summarizeGrowth([{ at: "2026-11-22T00:00:00.000Z", freeBytes: 1, bytesByKind: {} }]),
    ).toBeNull();
  });
});
