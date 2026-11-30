import * as Config from "effect/Config";
// @effect-diagnostics nodeBuiltinImport:off - statfs has no Effect equivalent.
import {
  DiskSpaceSample,
  type DiskSpaceCategory,
  type DiskSpaceInput,
  type DiskSpaceItem,
  type DiskSpaceKind,
  type DiskSpaceReport,
} from "@t3tools/contracts";
import * as HostProcess from "@t3tools/shared/HostProcess";
import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as DateTime from "effect/DateTime";
import * as Deferred from "effect/Deferred";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Ref from "effect/Ref";
import * as Schema from "effect/Schema";
import * as Scope from "effect/Scope";
import * as NodeFSP from "node:fs/promises";
import * as NodeOS from "node:os";

import * as ServerConfig from "./config.ts";
import * as ProcessRunner from "./processRunner.ts";
import * as Settings from "./serverSettings.ts";

/** Largest worktree directories listed individually; the rest are only counted. */
const LISTED_WORKTREES = 8;
/** Newest artifacts listed individually; older ones are counted toward the total only. */
const LISTED_ARTIFACTS = 8;
/** One sample per day, so a month of growth stays under a few kilobytes. */
const HISTORY_MAX_SAMPLES = 30;
const REPORT_MAX_AGE = Duration.minutes(10);
const MEASURE_CONCURRENCY = 4;
const MEASURE_TIMEOUT_PER_TARGET = Duration.minutes(3);
const MEASUREMENT_MAX_DURATION = Duration.minutes(6);
const AWAIT_MEASUREMENT_MAX = Duration.minutes(5);
const HISTORY_FILE_NAME = "disk-space-history.json";
const DAY_MS = 86_400_000;

class VolumeStatisticsError extends Schema.TaggedError<VolumeStatisticsError>()(
  "VolumeStatisticsError",
  { cause: Schema.Unknown },
) {}

const HistoryJson = Schema.fromJsonString(Schema.Array(DiskSpaceSample));
const decodeHistory = Schema.decodeUnknownOption(HistoryJson);
const encodeHistory = Schema.encodeSync(HistoryJson);

/** `du -sk` prints "<kilobytes>\t<path>" per argument; null when the output has no total. */
export function parseDuKilobytes(stdout: string): number | null {
  const match = /^(\d+)\s/.exec(stdout.trim());
  if (match === null) return null;
  const kilobytes = Number(match[1]);
  return Number.isSafeInteger(kilobytes) ? kilobytes * 1024 : null;
}

/**
 * Items arrive newest first; everything older than the retention window is
 * flagged, which is what the next cleanup run would remove.
 */
export function flagOverRetention(
  items: ReadonlyArray<Omit<DiskSpaceItem, "overRetention">>,
  days: number | null,
  now: number,
): ReadonlyArray<DiskSpaceItem> {
  return [...items].map((item) => {
    const modifiedAt = Date.parse(item.modifiedAt ?? "");
    const expired =
      days !== null && Number.isFinite(modifiedAt) && now - modifiedAt > days * DAY_MS;
    return { ...item, overRetention: expired };
  });
}

/** Replaces today's sample if present, then keeps only the newest `max`. */
export function appendDailySample(
  history: ReadonlyArray<DiskSpaceSample>,
  sample: DiskSpaceSample,
  max: number,
): ReadonlyArray<DiskSpaceSample> {
  const day = sample.at.slice(0, 10);
  return [...history.filter((entry) => entry.at.slice(0, 10) !== day), sample].slice(-max);
}

/** Compares the two newest daily samples; null until a second day has been measured. */
export function summarizeGrowth(history: DiskSpaceReport["history"]): {
  readonly days: number;
  readonly freeBytesChange: number | null;
  readonly fastest: { readonly kind: DiskSpaceKind; readonly bytesChange: number } | null;
} | null {
  const current = history.at(-1);
  const previous = history.at(-2);
  if (current === undefined || previous === undefined) return null;
  const days = Math.max(1, Math.round((Date.parse(current.at) - Date.parse(previous.at)) / DAY_MS));
  let fastest: { kind: DiskSpaceKind; bytesChange: number } | null = null;
  for (const [kind, after] of Object.entries(current.bytesByKind) as Array<
    [DiskSpaceKind, number]
  >) {
    const before = previous.bytesByKind[kind];
    if (before === undefined) continue;
    const bytesChange = after - before;
    if (bytesChange > 0 && (fastest === null || bytesChange > fastest.bytesChange)) {
      fastest = { kind, bytesChange };
    }
  }
  return {
    days,
    freeBytesChange:
      current.freeBytes !== null && previous.freeBytes !== null
        ? current.freeBytes - previous.freeBytes
        : null,
    fastest,
  };
}

const sumKnown = (values: ReadonlyArray<number | null>): number | null => {
  const known = values.filter((value): value is number => value !== null);
  return known.length === 0 ? null : known.reduce((total, value) => total + value, 0);
};

export class DiskSpace extends Context.Service<
  DiskSpace,
  {
    /**
     * Returns the cached measurement immediately and refreshes it in the background when stale.
     * With `awaitMeasurement` it waits for the running measurement instead.
     */
    readonly report: (input: DiskSpaceInput) => Effect.Effect<DiskSpaceReport>;
  }
>()("t3/diskSpace") {}

const make = Effect.gen(function* () {
  const config = yield* ServerConfig.ServerConfig;
  const settingsService = yield* Settings.ServerSettingsService;
  const platform = yield* HostProcess.Platform;
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const scope = yield* Scope.Scope;
  const runner = yield* ProcessRunner.ProcessRunner;

  const historyPath = path.join(config.stateDir, HISTORY_FILE_NAME);
  const codexHome = yield* Config.String("CODEX_HOME").pipe(Config.withDefault(""));
  const codexSessionsDir = path.join(
    codexHome.length > 0 ? codexHome : path.join(NodeOS.homedir(), ".codex"),
    "sessions",
  );
  const worktreesDir = config.worktreesDir;
  const artifactsDir = config.browserArtifactsDir;

  const latest = yield* Ref.make<DiskSpaceReport | null>(null);
  const inflight = yield* Ref.make<Deferred.Deferred<DiskSpaceReport> | null>(null);

  // Allocated size, like `df` sees it. Hard links are counted once and APFS clones in full, so the
  // numbers are an upper bound, which is the safe side for a "what is filling my disk" view.
  const allocatedBytes = (target: string): Effect.Effect<number | null> =>
    platform === "win32"
      ? Effect.succeed(null)
      : runner
          .run({
            command: "du",
            args: ["-sk", "--", target],
            timeout: MEASURE_TIMEOUT_PER_TARGET,
            timeoutBehavior: "timedOutResult",
          })
          // Unreadable subdirectories make du exit non-zero but it still prints the total.
          .pipe(
            Effect.map((output) => (output.timedOut ? null : parseDuKilobytes(output.stdout))),
            Effect.orElseSucceed(() => null),
          );

  const modifiedAtOf = (target: string) =>
    fs.stat(target).pipe(
      Effect.map((stat) =>
        Option.match(stat.mtime, {
          onNone: () => null,
          onSome: (date) => DateTime.formatIso(DateTime.fromDateUnsafe(date)),
        }),
      ),
      Effect.orElseSucceed(() => null),
    );

  const measureChildren = Effect.fn("DiskSpace.measureChildren")(function* (directory: string) {
    const names = yield* fs.readDirectory(directory).pipe(Effect.orElseSucceed(() => []));
    return yield* Effect.forEach(
      names,
      (name) => {
        const child = path.join(directory, name);
        return Effect.all({ bytes: allocatedBytes(child), modifiedAt: modifiedAtOf(child) }).pipe(
          Effect.map(({ bytes, modifiedAt }) => ({ name, path: child, bytes, modifiedAt })),
        );
      },
      { concurrency: MEASURE_CONCURRENCY },
    );
  });

  const category = (
    kind: DiskSpaceKind,
    categoryPath: string,
    bytes: number | null,
    disposition: DiskSpaceCategory["disposition"],
    items: ReadonlyArray<DiskSpaceItem> = [],
    unlistedItemCount = 0,
  ): DiskSpaceCategory => ({
    kind,
    path: categoryPath,
    bytes,
    items,
    unlistedItemCount,
    disposition,
  });

  const retentionDays = Effect.map(settingsService.getSettings, (settings) => ({
    artifacts: settings.storageCleanup.browserArtifactsAfterDays,
    logs: settings.storageCleanup.logsAfterDays,
  }));

  const measureWorktrees = Effect.gen(function* () {
    const children = yield* measureChildren(worktreesDir);
    const bySize = children.toSorted((a, b) => (b.bytes ?? -1) - (a.bytes ?? -1));
    const listed = bySize
      .slice(0, LISTED_WORKTREES)
      .map((item): DiskSpaceItem => ({ ...item, overRetention: false }));
    return category(
      "worktrees",
      worktreesDir,
      sumKnown(bySize.map((item) => item.bytes)),
      "removable",
      listed,
      Math.max(0, bySize.length - listed.length),
    );
  });

  const measureArtifacts = Effect.gen(function* () {
    const [{ artifacts }, now] = yield* Effect.all([retentionDays, Clock.currentTimeMillis]);
    const children = yield* measureChildren(artifactsDir);
    const bySize = children.toSorted((a, b) => (b.bytes ?? -1) - (a.bytes ?? -1));
    const items = flagOverRetention(bySize.slice(0, LISTED_ARTIFACTS), artifacts, now);
    return category(
      "browser-artifacts",
      artifactsDir,
      sumKnown(bySize.map((item) => item.bytes)),
      artifacts === null ? "protected" : "removable",
      items,
      Math.max(0, bySize.length - items.length),
    );
  });

  const measureDatabase = Effect.gen(function* () {
    const sizes = yield* Effect.forEach(
      [config.dbPath, `${config.dbPath}-wal`, `${config.dbPath}-shm`],
      (file) =>
        fs.stat(file).pipe(
          Effect.map((stat) => Number(stat.size)),
          Effect.orElseSucceed(() => 0),
        ),
    );
    return category(
      "database",
      config.dbPath,
      sizes.reduce((total, size) => total + size, 0),
      "protected",
    );
  });

  const measureLogs = Effect.gen(function* () {
    const [{ logs }, now] = yield* Effect.all([retentionDays, Clock.currentTimeMillis]);
    const children = yield* measureChildren(config.logsDir);
    const bySize = children.toSorted((a, b) => (b.bytes ?? -1) - (a.bytes ?? -1));
    const items = flagOverRetention(bySize.slice(0, LISTED_ARTIFACTS), logs, now);
    return category(
      "logs",
      config.logsDir,
      sumKnown(bySize.map((item) => item.bytes)),
      logs === null ? "protected" : "removable",
      items,
      Math.max(0, bySize.length - items.length),
    );
  });

  const measureTree = (kind: DiskSpaceKind, target: string) =>
    allocatedBytes(target).pipe(Effect.map((bytes) => category(kind, target, bytes, "protected")));

  const volumeOf = (target: string) =>
    Effect.tryPromise({
      try: () => NodeFSP.statfs(target),
      catch: (cause) => new VolumeStatisticsError({ cause }),
    }).pipe(
      Effect.map((stats) => ({
        freeBytes: Number(stats.bavail) * Number(stats.bsize),
        totalBytes: Number(stats.blocks) * Number(stats.bsize),
      })),
      Effect.orElseSucceed(() => null),
    );

  const readHistory = fs.readFileString(historyPath).pipe(
    Effect.map((text) => Option.getOrElse(decodeHistory(text), () => [])),
    Effect.orElseSucceed((): ReadonlyArray<DiskSpaceSample> => []),
  );

  const placeholder = Effect.gen(function* () {
    const history = yield* readHistory;
    const now = yield* Clock.currentTimeMillis;
    return {
      measuredAt: DateTime.formatIso(DateTime.makeUnsafe(now)),
      measuring: true,
      volume: yield* volumeOf(config.baseDir),
      categories: [
        category("worktrees", worktreesDir, null, "removable"),
        category("browser-artifacts", artifactsDir, null, "removable"),
        category("agent-history", codexSessionsDir, null, "protected"),
        category("database", config.dbPath, null, "protected"),
        category("attachments", config.attachmentsDir, null, "protected"),
        category("logs", config.logsDir, null, "removable"),
      ],
      history,
    } satisfies DiskSpaceReport;
  });

  const measure = Effect.gen(function* () {
    const categories = yield* Effect.all(
      [
        measureWorktrees,
        measureArtifacts,
        measureTree("agent-history", codexSessionsDir),
        measureDatabase,
        measureTree("attachments", config.attachmentsDir),
        measureLogs,
      ],
      { concurrency: 2 },
    );
    const now = yield* Clock.currentTimeMillis;
    const at = DateTime.formatIso(DateTime.makeUnsafe(now));
    const volume = yield* volumeOf(config.baseDir);
    const previous = yield* readHistory;
    const history = appendDailySample(
      previous,
      {
        at,
        freeBytes: volume?.freeBytes ?? null,
        bytesByKind: Object.fromEntries(
          categories.flatMap((entry) => (entry.bytes === null ? [] : [[entry.kind, entry.bytes]])),
        ),
      },
      HISTORY_MAX_SAMPLES,
    );
    yield* fs
      .writeFileString(historyPath, encodeHistory(history))
      .pipe(
        Effect.catch((cause) => Effect.logWarning("Could not save disk space history", { cause })),
      );
    return {
      measuredAt: at,
      measuring: false,
      volume,
      categories,
      history,
    } satisfies DiskSpaceReport;
  }).pipe(
    Effect.timeout(MEASUREMENT_MAX_DURATION),
    Effect.catch((cause) =>
      Effect.logWarning("Disk space measurement failed", { cause }).pipe(
        Effect.andThen(placeholder),
        Effect.map((report): DiskSpaceReport => ({ ...report, measuring: false })),
      ),
    ),
  );

  // One measurement at a time: a refresh while one runs joins it instead of walking the disk twice.
  const startMeasurement = Effect.gen(function* () {
    const done = yield* Deferred.make<DiskSpaceReport>();
    const running = yield* Ref.modify(inflight, (current) =>
      current === null ? [null, done] : [current, current],
    );
    if (running !== null) return running;
    yield* measure.pipe(
      Effect.tap((report) => Ref.set(latest, report)),
      Effect.tap((report) => Deferred.succeed(done, report)),
      Effect.ensuring(Ref.set(inflight, null)),
      Effect.forkIn(scope),
    );
    return done;
  });

  const report = Effect.fn("DiskSpace.report")(function* (input: DiskSpaceInput) {
    const cached = yield* Ref.get(latest);
    const now = yield* Clock.currentTimeMillis;
    const fresh =
      cached !== null &&
      input.refresh !== true &&
      now - Date.parse(cached.measuredAt) <= Duration.toMillis(REPORT_MAX_AGE);
    if (fresh) return cached;
    const pending = yield* startMeasurement;
    if (input.awaitMeasurement === true) {
      const finished = yield* Deferred.await(pending).pipe(
        Effect.timeout(AWAIT_MEASUREMENT_MAX),
        Effect.option,
      );
      if (Option.isSome(finished)) return finished.value;
    }
    return { ...(cached ?? (yield* placeholder)), measuring: true };
  });

  return DiskSpace.of({ report });
});

export const layer = Layer.effect(DiskSpace, make);
