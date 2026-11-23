// @effect-diagnostics nodeBuiltinImport:off - these guards read the source they protect.
import * as NodeFSP from "node:fs/promises";

import { describe, expect, it } from "vite-plus/test";

const read = async (relative: string) =>
  NodeFSP.readFile(new URL(relative, import.meta.url), "utf8");

describe("task step card is mounted", () => {
  it("ChatView derives the snapshot, renders the trail and keeps the summary row", async () => {
    const source = await read("../ChatView.tsx");
    // The capsule was fully implemented but never rendered; these four anchors are the mount.
    expect(source).toContain('from "./chat/TaskTrailHost"');
    expect(source).toContain('from "./chat/TaskPlanSummary"');
    expect(source).toContain("liveActivityTrailSnapshot(");
    expect(source).toContain("<TaskTrailHost");
    expect(source).toContain("<TaskPlanSummary");
    expect(source).toContain('className="plan-anchor"');
  });

  it("falls back to live activity when a thread never published a plan", async () => {
    const source = await read("../ChatView.tsx");
    // Without this fallback every historical thread stays at total === 0 and renders nothing.
    expect(source).toContain("explicitTaskTrailProgress.total === 0");
    expect(source).toContain("liveActivityTrail?.progress ?? explicitTaskTrailProgress");
  });
});

describe("reasoning effort scale", () => {
  it("keeps every level on one row and lets the effort column grow to fit them", async () => {
    const css = await read("./npieComposerV9.css");
    const block = css.slice(css.indexOf("[data-cosmic-tier-scale] {"));
    const rule = block.slice(0, block.indexOf("}"));
    // Wrapping parked "Extra High" and "Max" on a second row under a five-level slider.
    expect(rule).toContain("flex-wrap: nowrap");
    expect(rule).not.toContain("flex-wrap: wrap");
    expect(rule).not.toContain("overflow: hidden");

    // The column sizes to the level list, so no list is squeezed out of a fixed 12rem rail.
    const picker = await read("./ProviderModelPicker.tsx");
    const columnClass = /data-model-picker-effort\s+className="([^"]+)"/.exec(picker)?.[1];
    expect(columnClass).toBeDefined();
    expect(columnClass).toContain("w-max");
    expect(columnClass).toContain("min-w-");
    expect(columnClass).not.toContain("w-48");
  });
});

describe("permission ladder", () => {
  it("lists every runtime mode once, from full access to supervised", async () => {
    const source = await read("./NpiePermissionSegments.tsx");
    const list = source.slice(
      source.indexOf("const V9_PERMISSION_ORDER"),
      source.indexOf("];", source.indexOf("const V9_PERMISSION_ORDER")),
    );
    const modes = [...list.matchAll(/"([a-z-]+)"/g)].map((match) => match[1]);
    // "自动接受编辑" used to be appended after 需审批 because it was missing from the ladder,
    // which read as a duplicate of 自动 right next to it.
    expect(modes).toEqual(["full-access", "auto", "auto-accept-edits", "approval-required"]);
  });
});
