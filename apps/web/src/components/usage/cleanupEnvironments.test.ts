import { EnvironmentId } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import { environmentsForCleanup } from "./cleanupEnvironments";

const env = (id: string) => ({ environmentId: EnvironmentId.make(id), label: id });

describe("environmentsForCleanup", () => {
  // The picker's default state: "every environment" carries no explicit set.
  it("keeps every environment when the selection is null", () => {
    expect(environmentsForCleanup([env("a"), env("b")], null)).toHaveLength(2);
  });

  it("keeps only the environments the picker names", () => {
    const selected = new Set([EnvironmentId.make("b")]);
    expect(environmentsForCleanup([env("a"), env("b")], selected).map((row) => row.label)).toEqual([
      "b",
    ]);
  });

  it("drops everything when the picker selected none", () => {
    expect(environmentsForCleanup([env("a"), env("b")], new Set())).toHaveLength(0);
  });
});
