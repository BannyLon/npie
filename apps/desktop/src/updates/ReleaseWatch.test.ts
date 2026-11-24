import { describe, expect, it } from "vite-plus/test";

import { compareVersions, parseBranchHeadFeed, resolveReleaseRepository } from "./ReleaseWatch.ts";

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

describe("branch head parsing", () => {
  it("reads the sha, time and title from the first Atom entry", () => {
    // Shape of https://github.com/<repo>/commits/main.atom, trimmed to the fields we read.
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Recent Commits to t3code:main</title>
  <entry>
    <id>tag:github.com,2008:Grit::Commit/2fe7febc8d73aabbccddeeff00112233445566</id>
    <updated>2026-11-24T07:46:10Z</updated>
    <title>fix(server): workflow runs are started &amp; changed only by commands</title>
  </entry>
  <entry>
    <id>tag:github.com,2008:Grit::Commit/1111111111111111111111111111111111aaaa</id>
    <updated>2026-11-23T00:00:00Z</updated>
    <title>an older commit</title>
  </entry>
</feed>`;
    const head = parseBranchHeadFeed(xml);
    expect(head?.sha).toBe("2fe7febc8d73");
    expect(head?.committedAt).toBe("2026-11-24T07:46:10Z");
    expect(head?.title).toBe("fix(server): workflow runs are started & changed only by commands");
  });

  it("returns null when the feed carries no commit entry", () => {
    expect(parseBranchHeadFeed("<feed></feed>")).toBeNull();
  });
});
