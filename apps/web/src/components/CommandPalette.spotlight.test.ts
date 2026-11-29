import { describe, expect, it } from "vite-plus/test";
import { buildSpotlightGroups } from "./CommandPalette.spotlight";
import type { CommandPaletteActionItem } from "./CommandPalette.logic";

const item = (
  value: string,
  extra: Partial<CommandPaletteActionItem> = {},
): CommandPaletteActionItem => ({
  kind: "action",
  value,
  title: value,
  searchTerms: [value],
  icon: null,
  run: async () => {},
  ...extra,
});

describe("buildSpotlightGroups", () => {
  it("opens recent work and keeps commands behind a submenu", () => {
    const groups = buildSpotlightGroups({
      query: "",
      projectItems: [],
      threadItems: [],
      activeGroups: [
        { value: "actions", label: "Actions", items: [item("new")] },
        { value: "recent-threads", label: "Recent", items: [item("work")] },
      ],
    });
    expect(groups.map((group) => group.value)).toEqual(["recent-threads", "commands"]);
    expect(groups[1]?.items[0]?.kind).toBe("submenu");
  });

  it("keeps approximate matches, orders relevance and collapses related rows", () => {
    const groups = buildSpotlightGroups({
      query: "有事就找妈",
      activeGroups: [],
      projectItems: [],
      threadItems: [
        item("old", { searchScore: 500, searchFamilyKey: "f", searchFamilyTitle: "动画制作" }),
        item("child", {
          searchScore: 300,
          searchFamilyKey: "f",
          searchFamilyTitle: "动画制作",
          searchSubagent: true,
        }),
        item("recent unrelated", { searchScore: 1, searchRecency: 999 }),
      ],
    });
    const first = groups[0]?.items[0];
    expect(first?.title).toBe("动画制作");
    expect(first?.kind).toBe("submenu");
    if (first?.kind === "submenu") {
      expect(first.groups.map((group) => group.items.map((row) => row.value))).toEqual([
        ["old"],
        ["child"],
      ]);
    }
    expect(groups[0]?.items).toHaveLength(2);
  });

  it("hides unrelated commands and sessions from keyword results", () => {
    expect(
      buildSpotlightGroups({
        query: "杆子",
        activeGroups: [{ value: "actions", label: "Actions", items: [item("杆子命令")] }],
        projectItems: [],
        threadItems: [item("无关")],
      }),
    ).toEqual([]);
  });

  it("lists projects above the conversation results", () => {
    const groups = buildSpotlightGroups({
      query: "lakebed",
      activeGroups: [],
      projectItems: [item("project:lakebed")],
      threadItems: [item("thread:1", { searchScore: 900 })],
    });
    expect(groups.map((group) => group.value)).toEqual(["projects-top", "spotlight-results"]);
  });
});
