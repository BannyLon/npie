// @effect-diagnostics nodeBuiltinImport:off - a release receipt is a plain file, outside the Effect runtime's lifetime.
// @effect-diagnostics globalDate:off - the receipt records wall-clock time for the user, not a Duration.
// @effect-diagnostics globalTimers:off - polling starts before the app runtime exists and must not need it.
/**
 * Community-edition release watch. Electron's auto-updater stays off so an official build can
 * never overwrite local changes; this only polls and *tells* the user. Downloading, installing and
 * relaunching stay manual, and the notification opens the page directly.
 */
import * as Electron from "electron";
import type { DesktopCommunityReleaseCheck } from "@t3tools/contracts";
import * as NodeChildProcess from "node:child_process";
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";

const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
const FIRST_CHECK_DELAY_MS = 8_000;
const REQUEST_TIMEOUT_MS = 15_000;
const STATE_FILE = "release-watch.json";

/** The release feed this fork follows. Override per checkout with T3_RELEASE_REPO=owner/name. */
const DEFAULT_REPOSITORY = "pingdotgg/t3code";

/** Repository the community check asks; `T3_RELEASE_REPO` wins so a fork can point at itself. */
export function resolveReleaseRepository(explicit?: string): string {
  const candidate = explicit ?? process.env.T3_RELEASE_REPO ?? DEFAULT_REPOSITORY;
  const trimmed = candidate.trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\/+$/, "");
  return /^[^/\s]+\/[^/\s]+$/.test(trimmed) ? trimmed : DEFAULT_REPOSITORY;
}

type WatchState = {
  /** Tag the user was last told about, so one release never notifies twice a day. */
  readonly notifiedTag?: string;
  readonly notifiedAt?: string;
};

export type ReleaseWatchOptions = {
  /** Version of this build, compared against the release tag. */
  readonly currentVersion: string;
  readonly repository?: string | undefined;
  /** Reports the outcome; the desktop log keeps this for support. */
  readonly onResult?: ((message: string) => void) | undefined;
};

function readState(path: string): WatchState {
  try {
    const parsed: unknown = JSON.parse(NodeFS.readFileSync(path, "utf8"));
    return typeof parsed === "object" && parsed !== null ? (parsed as WatchState) : {};
  } catch {
    return {};
  }
}

function writeState(path: string, state: WatchState): void {
  try {
    NodeFS.mkdirSync(NodePath.dirname(path), { recursive: true });
    NodeFS.writeFileSync(path, JSON.stringify(state, null, 2));
  } catch {
    // A missing receipt only costs one extra notification; never break startup over it.
  }
}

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

/**
 * The branch a source build actually follows. A `git pull` here, not a published release, is how
 * this install moves forward, so the check has to read the branch head too.
 */
const SOURCE_BRANCH = "main";

type BranchHead = { sha: string; committedAt: string; title: string };

/** Unauthenticated GitHub allows 60 requests an hour, shared by every check the user triggers. */
let branchHeadCache: { head: BranchHead; at: number } | null = null;
const BRANCH_HEAD_TTL_MS = 5 * 60 * 1000;

async function fetchBranchHead(repository: string, branch: string): Promise<BranchHead | null> {
  const cached = branchHeadCache;
  if (cached !== null && Date.now() - cached.at < BRANCH_HEAD_TTL_MS) return cached.head;
  const response = await Electron.net.fetch(
    `https://api.github.com/repos/${repository}/commits/${encodeURIComponent(branch)}`,
    {
      headers: {
        accept: "application/vnd.github+json",
        "user-agent": "t3-npie-release-watch",
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    },
  );
  if (response.status === 403 || response.status === 429) {
    throw new Error("GitHub rate limit reached; try again later.");
  }
  if (!response.ok) return null;
  const body: unknown = await response.json();
  if (typeof body !== "object" || body === null) return null;
  const record = body as Record<string, unknown>;
  const sha = typeof record.sha === "string" ? record.sha : null;
  const commit = record.commit;
  if (!sha || typeof commit !== "object" || commit === null) return null;
  const commitRecord = commit as Record<string, unknown>;
  const committer = commitRecord.committer;
  const committedAt =
    typeof committer === "object" && committer !== null
      ? (committer as Record<string, unknown>).date
      : undefined;
  const message = typeof commitRecord.message === "string" ? commitRecord.message : "";
  const head: BranchHead = {
    sha: sha.slice(0, 12),
    committedAt: typeof committedAt === "string" ? committedAt : "",
    title: message.split("\n")[0] ?? "",
  };
  branchHeadCache = { head, at: Date.now() };
  return head;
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
  const base = { currentVersion: options.currentVersion, repository };
  const localCommit = readLocalCommit();
  try {
    const head = await fetchBranchHead(repository, SOURCE_BRANCH).catch((error: unknown) => {
      // A rate limit is not "no data": surface it instead of silently falling back to releases.
      if (error instanceof Error && error.message.includes("rate limit")) throw error;
      return null;
    });
    if (head) {
      // Without a recorded local commit the build cannot know what it contains; report the head
      // and let the UI say the branch moved on rather than claiming the build is current.
      const mainAhead = localCommit === undefined ? true : head.sha !== localCommit;
      return {
        ...base,
        status: mainAhead ? "available" : "current",
        version: `${SOURCE_BRANCH}@${head.sha}`,
        url: `https://github.com/${repository}/commits/${SOURCE_BRANCH}`,
        mainHead: head,
        mainAhead,
        ...(localCommit === undefined ? {} : { localCommit }),
      };
    }

    const release = await fetchLatestRelease(repository);
    if (!release) {
      return { ...base, status: "failed", message: `no release or branch head for ${repository}` };
    }
    return {
      ...base,
      status: compareVersions(release.tag, options.currentVersion) <= 0 ? "current" : "available",
      version: release.tag,
      url: release.url,
      ...(localCommit === undefined ? {} : { localCommit }),
    };
  } catch (error) {
    return { ...base, status: "failed", message: String(error) };
  }
}

/**
 * Starts the watch. Returns a stop function so tests and quit can clear the timers.
 */
export function startReleaseWatch(options: ReleaseWatchOptions): () => void {
  const repository = resolveReleaseRepository(options.repository);
  const statePath = NodePath.join(Electron.app.getPath("userData"), STATE_FILE);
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
    const tag = result.version ?? "";
    const url = result.url ?? `https://github.com/${repository}/releases/latest`;
    try {
      const state = readState(statePath);
      if (state.notifiedTag === tag) {
        options.onResult?.(`release watch: already announced ${tag}`);
        return;
      }
      if (!Electron.Notification.isSupported()) {
        options.onResult?.(`release watch: ${tag} available, notifications unavailable`);
        return;
      }
      const notification = new Electron.Notification({
        title: `T3 Npie ${tag} is available`,
        body: "A newer community release exists. Open the download page to install it yourself.",
        silent: false,
      });
      notification.on("click", () => {
        void Electron.shell.openExternal(url);
      });
      notification.show();
      writeState(statePath, {
        notifiedTag: tag,
        notifiedAt: new Date().toISOString(),
      });
      options.onResult?.(`release watch: announced ${tag}`);
    } catch (error) {
      options.onResult?.(`release watch failed: ${String(error)}`);
    }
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
