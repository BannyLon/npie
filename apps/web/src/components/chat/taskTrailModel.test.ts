import type { EnvironmentThreadShell, ThreadStructure } from "@t3tools/client-runtime/state/shell";
import { RunId, TurnItemId } from "@t3tools/contracts";
import * as DateTime from "effect/DateTime";
import { describe, expect, it } from "vite-plus/test";

import { makeThreadProjectionFixture } from "../../test-fixtures";
import { liveActivityTrailSnapshot } from "./taskTrailModel";

const at = (minute: number) =>
  DateTime.makeUnsafe(`2026-01-01T00:${String(minute).padStart(2, "0")}:00.000Z`);

const search = (ordinal: number, runId: string) => ({
  id: TurnItemId.make(`item-${ordinal}`),
  type: "file_search",
  status: "completed",
  ordinal,
  runId: RunId.make(runId),
  pattern: `needle-${ordinal}`,
  title: null,
});

const projection = (overrides: Record<string, unknown>) =>
  ({ ...makeThreadProjectionFixture(), ...overrides }) as unknown as ThreadStructure;

const completedRun = (id: string, ordinal = 1) => ({
  id: RunId.make(id),
  ordinal,
  status: "completed",
  requestedAt: at(0),
  startedAt: at(0),
  completedAt: at(1),
});

/** A shell already on the handoff run, which is exactly the state that used to blank the card. */
const shellFor = (runId: string) =>
  ({
    latestRun: { runId: RunId.make(runId), status: "running" },
    runtime: { activeRunId: RunId.make(runId) },
    hasPendingApprovals: false,
    hasPendingUserInput: false,
    blockedOnThreadWait: false,
  }) as unknown as EnvironmentThreadShell;

describe("liveActivityTrailSnapshot", () => {
  it("keeps the trail when the shell names a run the projection has not received yet", () => {
    const snapshot = liveActivityTrailSnapshot(
      projection({
        runs: [completedRun("run-1")],
        turnItems: [search(1, "run-1"), search(2, "run-1")],
      }),
      // Right after a context handoff the new run id arrives before its row does.
      shellFor("run-handoff"),
    );

    expect(snapshot).not.toBeNull();
    expect(snapshot!.progress.total).toBeGreaterThan(0);
    expect(snapshot!.progress.steps.length).toBe(snapshot!.progress.total);
  });

  it("stays empty when the thread never ran anything", () => {
    const snapshot = liveActivityTrailSnapshot(
      projection({ runs: [], turnItems: [] }),
      shellFor("run-handoff"),
    );
    expect(snapshot).toBeNull();
  });

  it("stays empty when the named run exists but has no items yet", () => {
    const snapshot = liveActivityTrailSnapshot(
      projection({
        runs: [completedRun("run-1"), { ...completedRun("run-2", 2), status: "running" }],
        turnItems: [],
      }),
      shellFor("run-2"),
    );
    expect(snapshot).toBeNull();
  });
});
