import { describe, expect, it } from "vite-plus/test";

import {
  compareVersions,
  parseBranchFeedCommits,
  parseBranchHeadFeed,
  resolveReleaseRepository,
  summarizeCommits,
} from "./ReleaseWatch.ts";

describe("resolveReleaseRepository", () => {
  it("accepts owner/name and strips a GitHub URL", () => {
    expect(resolveReleaseRepository("someone/t3code")).toBe("someone/t3code");
    expect(resolveReleaseRepository("https://github.com/someone/t3code")).toBe("someone/t3code");
    expect(resolveReleaseRepository("https://github.com/someone/t3code/")).toBe("someone/t3code");
  });

  it("falls back to the upstream source repository when nothing is configured", () => {
    const previous = process.env.NPIE_RELEASE_REPO;
    delete process.env.NPIE_RELEASE_REPO;
    try {
      expect(resolveReleaseRepository()).toBe("pingdotgg/t3code");
    } finally {
      if (previous !== undefined) process.env.NPIE_RELEASE_REPO = previous;
    }
  });

  it("treats an explicit empty value as an opt-out", () => {
    expect(resolveReleaseRepository("")).toBeNull();
    expect(resolveReleaseRepository("   ")).toBeNull();
    expect(resolveReleaseRepository("no-slash")).toBeNull();
    expect(resolveReleaseRepository("a/b/c")).toBeNull();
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

describe("parseBranchFeedCommits", () => {
  it("reads every entry in feed order, newest first", () => {
    const xml = `<feed>
  <entry>
    <id>tag:github.com,2008:Grit::Commit/84a0c0516f53aaaa</id>
    <updated>2026-11-24T08:12:40Z</updated>
    <title>fix(server): an image shows as an attachment</title>
  </entry>
  <entry>
    <id>tag:github.com,2008:Grit::Commit/2fe7febc8d73bbbb</id>
    <updated>2026-11-24T07:57:07Z</updated>
    <title>feat(web): a new command palette</title>
  </entry>
</feed>`;
    const commits = parseBranchFeedCommits(xml);
    expect(commits.map((commit) => commit.sha)).toEqual(["84a0c0516f53", "2fe7febc8d73"]);
    expect(commits[1]?.title).toBe("feat(web): a new command palette");
    expect(commits[0]?.committedAt).toBe("2026-11-24T08:12:40Z");
  });
});

describe("summarizeCommits", () => {
  const commit = (title: string) => ({ sha: "abc123def456", committedAt: "", title });

  it("counts features separately from fixes", () => {
    const work = summarizeCommits([
      commit("feat(web): a new command palette"),
      commit("feat(server): workflows can be scheduled"),
      commit("fix(web): a label no longer overlaps"),
      commit("docs(security): clarify triage"),
      commit("ci: bump the release job"),
    ]);
    expect(work.features).toBe(2);
    expect(work.fixes).toBe(1);
    expect(work.other).toBe(2);
    expect(work.featureTitles).toEqual([
      "feat(web): a new command palette",
      "feat(server): workflows can be scheduled",
    ]);
  });

  it("treats a branch of pure fixes as nothing that needs the user", () => {
    const work = summarizeCommits([
      commit("fix(server): a hook runs at most 60 times a minute"),
      commit("fix(desktop): a WSL backend answers before ready"),
      commit("chore(deps): refresh the lockfile"),
    ]);
    expect(work.features).toBe(0);
    expect(work.fixes).toBe(2);
  });
});
