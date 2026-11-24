import { describe, expect, it } from "vite-plus/test";

import { compareVersions, resolveReleaseRepository } from "./ReleaseWatch.ts";

describe("resolveReleaseRepository", () => {
  it("accepts owner/name and strips a GitHub URL", () => {
    expect(resolveReleaseRepository("someone/t3code")).toBe("someone/t3code");
    expect(resolveReleaseRepository("https://github.com/someone/t3code")).toBe("someone/t3code");
    expect(resolveReleaseRepository("https://github.com/someone/t3code/")).toBe("someone/t3code");
  });

  it("falls back to the default repository for empty or malformed input", () => {
    expect(resolveReleaseRepository("")).toBe("pingdotgg/t3code");
    expect(resolveReleaseRepository("   ")).toBe("pingdotgg/t3code");
    expect(resolveReleaseRepository("no-slash")).toBe("pingdotgg/t3code");
    expect(resolveReleaseRepository("a/b/c")).toBe("pingdotgg/t3code");
  });
});

describe("compareVersions", () => {
  it("orders releases numerically, not lexically", () => {
    expect(compareVersions("0.1.11", "0.1.9")).toBe(1);
    expect(compareVersions("v0.2.0", "0.1.11")).toBe(1);
    expect(compareVersions("0.1.11", "0.1.11")).toBe(0);
    expect(compareVersions("0.1.11", "0.2.0")).toBe(-1);
  });

  it("treats a nightly of the next minor as newer than the stable it builds on", () => {
    // The repository publishes `v0.1.12-nightly.*` while the stable tag is still `v0.1.11`, and
    // `/releases/latest` skips every prerelease, so a source build must not rely on it.
    expect(compareVersions("v0.1.12-nightly.20261124.5178", "0.1.11")).toBe(1);
  });
});
