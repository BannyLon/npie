// @effect-diagnostics globalDate:off - the branch-head cache measures a plain elapsed interval, not an Effect Duration.
// @effect-diagnostics globalTimers:off - polling starts before the app runtime exists and must not need it.
// @effect-diagnostics nodeBuiltinImport:off - reading the checkout's HEAD is a one-off shell call, not runtime work.
/**
 * Community-edition release watch. Electron's auto-updater stays off so an official build can
 * never overwrite local changes. Upstream commits land hourly, so the background watch only logs
 * what it finds; telling the user is left to the manual "check for updates" entries.
 */
import * as Electron from "electron";
import type { DesktopCommunityReleaseCheck } from "@t3tools/contracts";
import * as NodeChildProcess from "node:child_process";
import * as NodePath from "node:path";

const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
const FIRST_CHECK_DELAY_MS = 8_000;
const REQUEST_TIMEOUT_MS = 15_000;

/** Where update checks read from: the upstream this source fork was built from. Read-only (a tag
 * and a commit list, never an installer), so it cannot overwrite this build. Set
 * `NPIE_RELEASE_REPO=owner/name` for another source, or an empty value to switch it off. */
const UPSTREAM_REPOSITORY = "pingdotgg/t3code";

/** `null` means "do not check at all"; the caller hides the entry point. */
export function resolveReleaseRepository(explicit?: string): string | null {
  const configured = explicit ?? process.env.NPIE_RELEASE_REPO ?? process.env.T3_RELEASE_REPO;
  // An explicit empty value is an opt-out, not a fallback to upstream.
  if (configured !== undefined && configured.trim() === "") return null;
  const trimmed = (configured ?? UPSTREAM_REPOSITORY)
    .trim()
    .replace(/^https?:\/\/github\.com\//i, "")
    .replace(/\/+$/, "");
  return /^[^/\s]+\/[^/\s]+$/.test(trimmed) ? trimmed : null;
}

export type ReleaseWatchOptions = {
  /** Version of this build, compared against the release tag. */
  readonly currentVersion: string;
  readonly repository?: string | undefined;
  /** Reports the outcome; the desktop log keeps this for support. */
  readonly onResult?: ((message: string) => void) | undefined;
};

/** Numeric semver comparison: 0.1.11 < 0.2.0. Prerelease suffixes compare by their numbers. */
export function compareVersions(left: string, right: string): number {
  const parse = (value: string) =>
    value
      .trim()
      .replace(/^v/i, "")
      .split(/[.+-]/)
      .map((part) => Number.parseInt(part, 10))
      .map((part) => (Number.isFinite(part) ? part : 0));
  const a = parse(left);
  const b = parse(right);
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0);
    if (difference !== 0) return difference > 0 ? 1 : -1;
  }
  return 0;
}

type ReleaseInfo = { tag: string; url: string; name: string; notes: string };

async function fetchLatestRelease(repository: string): Promise<ReleaseInfo | null> {
  const response = await Electron.net.fetch(
    `https://api.github.com/repos/${repository}/releases/latest`,
    {
      headers: {
        accept: "application/vnd.github+json",
        "user-agent": "t3-npie-release-watch",
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    },
  );
  if (!response.ok) return null;
  const body: unknown = await response.json();
  if (typeof body !== "object" || body === null) return null;
  const record = body as Record<string, unknown>;
  const tag = typeof record.tag_name === "string" ? record.tag_name : null;
  const url = typeof record.html_url === "string" ? record.html_url : null;
  if (!tag || !url) return null;
  return {
    tag,
    url,
    name: typeof record.name === "string" ? record.name : tag,
    notes: typeof record.body === "string" ? record.body : "",
  };
}

/** Resolve a release tag to the commit it points at, following annotated tags. */
async function fetchReleaseTagSha(repository: string, tag: string): Promise<string | null> {
  const response = await Electron.net.fetch(
    `https://api.github.com/repos/${repository}/git/ref/tags/${encodeURIComponent(tag)}`,
    {
      headers: {
        accept: "application/vnd.github+json",
        "user-agent": "t3-npie-release-watch",
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    },
  );
  if (!response.ok) return null;
  const body: unknown = await response.json();
  if (typeof body !== "object" || body === null) return null;
  const obj = body as Record<string, unknown>;
  const ref = obj.object as Record<string, unknown> | undefined;
  const sha = typeof ref?.sha === "string" ? ref.sha : null;
  if (!sha) return null;
  if (ref?.type === "tag") {
    const tagResponse = await Electron.net.fetch(
      `https://api.github.com/repos/${repository}/git/tags/${encodeURIComponent(sha)}`,
      {
        headers: {
          accept: "application/vnd.github+json",
          "user-agent": "t3-npie-release-watch",
        },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      },
    );
    if (!tagResponse.ok) return null;
    const tagBody: unknown = await tagResponse.json();
    if (typeof tagBody !== "object" || tagBody === null) return null;
    const target = (tagBody as Record<string, unknown>).object as
      | Record<string, unknown>
      | undefined;
    return typeof target?.sha === "string" ? target.sha : null;
  }
  return sha;
}

/**
 * The branch a source build actually follows. A `git pull` here, not a published release, is how
 * this install moves forward, so the check has to read the branch head too.
 */
const SOURCE_BRANCH = "main";

type BranchHead = { sha: string; committedAt: string; title: string };

let branchHeadCache: { head: BranchHead; commits: ReadonlyArray<FeedCommit>; at: number } | null =
  null;
const BRANCH_HEAD_TTL_MS = 5 * 60 * 1000;

/**
 * Parses the first commit out of a GitHub commits Atom feed. Exported so the wire shape stays
 * testable without a network call.
 */
export function parseBranchHeadFeed(xml: string): BranchHead | null {
  const entry = /<entry>([\s\S]*?)<\/entry>/.exec(xml)?.[1];
  if (entry === undefined) return null;
  const sha = /Grit::Commit\/([0-9a-f]{7,40})/.exec(entry)?.[1];
  if (sha === undefined) return null;
  const committedAt = /<updated>([^<]+)<\/updated>/.exec(entry)?.[1] ?? "";
  const rawTitle = /<title>\s*([\s\S]*?)\s*<\/title>/.exec(entry)?.[1] ?? "";
  const title = rawTitle
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .trim();
  return { sha: sha.slice(0, 12), committedAt, title };
}

/** One commit from the feed, kept so the check can say what kind of work is waiting. */
type FeedCommit = { sha: string; committedAt: string; title: string };

/** Every commit the feed lists, newest first. The feed caps at 20; that is enough to classify. */
export function parseBranchFeedCommits(xml: string): ReadonlyArray<FeedCommit> {
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];
  const commits: FeedCommit[] = [];
  for (const entry of entries) {
    const sha = /Grit::Commit\/([0-9a-f]{7,40})/.exec(entry)?.[1];
    if (sha === undefined) continue;
    const committedAt = /<updated>([^<]+)<\/updated>/.exec(entry)?.[1] ?? "";
    const rawTitle = /<title>\s*([\s\S]*?)\s*<\/title>/.exec(entry)?.[1] ?? "";
    const title = rawTitle
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, "&")
      .trim();
    commits.push({ sha: sha.slice(0, 12), committedAt, title });
  }
  return commits;
}

/**
 * How much of the waiting work is new behaviour versus repairs. A conventional-commit prefix is
 * the only signal the feed carries, and it is enough to answer "is updating worth it".
 */
export type CommitBreakdown = {
  readonly features: number;
  readonly fixes: number;
  readonly other: number;
  /** Feature titles, so the dialog can name what is new rather than only counting it. */
  readonly featureTitles: ReadonlyArray<string>;
};

export function summarizeCommits(commits: ReadonlyArray<FeedCommit>): CommitBreakdown {
  let features = 0;
  let fixes = 0;
  let other = 0;
  const featureTitles: string[] = [];
  for (const commit of commits) {
    const kind = commit.title.split(":")[0]?.split("(")[0]?.trim().toLowerCase() ?? "";
    if (kind === "feat") {
      features += 1;
      featureTitles.push(commit.title);
    } else if (kind === "fix") {
      fixes += 1;
    } else {
      other += 1;
    }
  }
  return { features, fixes, other, featureTitles };
}

/**
 * Reads the branch head from the public Atom feed. The REST API allows 60 unauthenticated
 * requests an hour and answers 403 once spent, which a user clicking "check for updates" would
 * hit; the feed has no such budget and carries the same newest entry.
 */
async function fetchBranch(
  repository: string,
  branch: string,
): Promise<{ head: BranchHead; commits: ReadonlyArray<FeedCommit> } | null> {
  const cached = branchHeadCache;
  if (cached !== null && Date.now() - cached.at < BRANCH_HEAD_TTL_MS) return cached;
  const response = await Electron.net.fetch(
    `https://github.com/${repository}/commits/${encodeURIComponent(branch)}.atom`,
    {
      headers: { "user-agent": "t3-npie-release-watch" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    },
  );
  if (!response.ok) return null;
  const xml = await response.text();
  const head = parseBranchHeadFeed(xml);
  if (head === null) return null;
  const result = { head, commits: parseBranchFeedCommits(xml) };
  branchHeadCache = { ...result, at: Date.now() };
  return result;
}

/**
 * Commit this build was made from. Read from the checkout at runtime because a source build runs
 * inside its own repository; `T3_BUILD_COMMIT` lets a packaged build state it explicitly.
 */
function readLocalCommit(): string | undefined {
  const injected = process.env.T3_BUILD_COMMIT?.trim();
  if (injected !== undefined && injected !== "") return injected.slice(0, 12);
  try {
    // The main process runs from <repo>/apps/desktop/dist-electron, so the repo is three up.
    const repoRoot = NodePath.resolve(Electron.app.getAppPath(), "../../..");
    const sha = NodeChildProcess.execFileSync("git", ["rev-parse", "--short=12", "HEAD"], {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      timeout: 5_000,
    }).trim();
    return sha === "" ? undefined : sha;
  } catch {
    return undefined;
  }
}

/**
 * Whether the local checkout already contains `sha`. A source fork legitimately sits ahead of a
 * release tag with its own commits, so "update available" must mean the tag is NOT an ancestor of
 * HEAD — not that local HEAD differs from some upstream ref.
 */
function localContainsCommit(sha: string): boolean | undefined {
  try {
    const repoRoot = NodePath.resolve(Electron.app.getAppPath(), "../../..");
    NodeChildProcess.execFileSync("git", ["merge-base", "--is-ancestor", sha, "HEAD"], {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      timeout: 5_000,
    });
    return true;
  } catch (error) {
    // exit 1 means "not an ancestor"; any other failure means we cannot tell.
    const code = (error as { status?: number })?.status;
    return code === 1 ? false : undefined;
  }
}

/**
 * One community release check. The manual "Check for updates" entry points use this instead of
 * electron-updater, which has no feed in a source build; the same call also feeds the watch.
 *
 * Reads the branch head first: `/releases/latest` skips prereleases, and this repository publishes
 * nightly builds that never appear there.
 */
export async function checkCommunityRelease(options: {
  readonly currentVersion: string;
  readonly repository?: string | undefined;
}): Promise<DesktopCommunityReleaseCheck> {
  const repository = resolveReleaseRepository(options.repository);
  if (repository === null) {
    return {
      currentVersion: options.currentVersion,
      repository: "",
      status: "failed",
      failureReason: "unconfigured",
      message: "no release channel configured (set NPIE_RELEASE_REPO=owner/name)",
    };
  }
  const base = { currentVersion: options.currentVersion, repository };
  const localCommit = readLocalCommit();
  try {
    // Ask the latest published release first. A source fork sits ahead of main with its own
    // commits, so comparing HEAD to the branch tip would report "available" forever. The release
    // tag is what actually moves this install forward.
    const release = await fetchLatestRelease(repository).catch(() => null);
    if (release) {
      // Resolve the tag to a commit so we can ask whether this checkout already contains it.
      const tagSha = await fetchReleaseTagSha(repository, release.tag).catch(() => null);
      const contains = tagSha === null ? undefined : localContainsCommit(tagSha);
      // Fall back to the declared version when ancestry cannot be determined.
      const current =
        contains === true
          ? true
          : contains === false
            ? false
            : compareVersions(release.tag, options.currentVersion) <= 0;
      return {
        ...base,
        status: current ? "current" : "available",
        version: release.tag,
        url: release.url,
        ...(localCommit === undefined ? {} : { localCommit }),
      };
    }

    const branch = await fetchBranch(repository, SOURCE_BRANCH).catch(() => null);
    if (branch) {
      const { head } = branch;
      // No published release: fall back to the branch head. Compare ancestry rather than raw
      // sha equality so a fork's own commits do not look like an update.
      const containsHead = localContainsCommit(head.sha);
      const mainAhead = containsHead === false;
      const localIndex = branch.commits.findIndex((commit) => commit.sha === localCommit);
      const waiting = localIndex === -1 ? branch.commits : branch.commits.slice(0, localIndex);
      const work = summarizeCommits(waiting);
      return {
        ...base,
        status: mainAhead ? "available" : "current",
        version: `${SOURCE_BRANCH}@${head.sha}`,
        url: `https://github.com/${repository}/commits/${SOURCE_BRANCH}`,
        mainHead: head,
        mainAhead,
        ...(mainAhead ? { upstreamWork: work } : {}),
        recommendation: !mainAhead ? "current" : work.features > 0 ? "update-now" : "optional",
        ...(localCommit === undefined ? {} : { localCommit }),
      };
    }

    return {
      ...base,
      status: "failed",
      failureReason: "no-data",
      message: `no release or branch head for ${repository}`,
    };
  } catch (error) {
    return {
      ...base,
      status: "failed",
      failureReason: "network",
      message: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Starts the watch. Returns a stop function so tests and quit can clear the timers.
 */
export function startReleaseWatch(options: ReleaseWatchOptions): () => void {
  const repository = resolveReleaseRepository(options.repository);
  // Nothing to poll: asking another project's feed would report its releases as ours.
  if (repository === null) {
    options.onResult?.("release watch: no release channel configured");
    return () => {};
  }
  let stopped = false;
  let timer: NodeJS.Timeout | null = null;

  const check = async () => {
    if (stopped) return;
    const result = await checkCommunityRelease({
      currentVersion: options.currentVersion,
      repository,
    });
    if (result.status === "failed") {
      options.onResult?.(`release watch: ${result.message ?? "no release found"}`);
      return;
    }
    if (result.status === "current") {
      options.onResult?.(`release watch: ${options.currentVersion} is current (${result.version})`);
      return;
    }
    // Upstream commits land hourly, so a background notification would fire constantly. Record
    // it for support and leave telling the user to the manual "check for updates" entries.
    const head = result.mainHead;
    options.onResult?.(
      head === undefined
        ? `release watch: ${result.version ?? "a release"} is available`
        : `release watch: main moved to ${head.sha} (${head.title})`,
    );
  };

  const schedule = () => {
    if (stopped) return;
    timer = setTimeout(() => {
      void check().finally(schedule);
    }, CHECK_INTERVAL_MS);
    // Do not keep the app alive just to poll.
    timer.unref?.();
  };

  const first = setTimeout(() => {
    void check().finally(schedule);
  }, FIRST_CHECK_DELAY_MS);
  first.unref?.();

  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
    clearTimeout(first);
  };
}
