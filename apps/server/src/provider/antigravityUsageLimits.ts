import * as NodeModule from "node:module";

import type { AntigravitySettings, ServerProviderUsageWindow } from "@t3tools/contracts";
import * as HostProcess from "@t3tools/shared/HostProcess";
import * as Clock from "effect/Clock";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as ChildProcess from "effect/process/ChildProcess";
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";

import { collectUint8StreamText } from "@t3tools/provider-core/server/collectStreamText";
import {
  makeUnavailableUsageLimits,
  makeUsageLimits,
} from "@t3tools/provider-core/server/usageLimits";

/**
 * Quota comes from the official `agy --print /usage` CLI in a temp HOME with a
 * copied token — no internal APIs, keyring reads, spoofed UA or fingerprints.
 */

const SUMMARY_WINDOW_MINS = new Map([
  ["5h", 5 * 60],
  ["weekly", 7 * 24 * 60],
]);
const MAX_USAGE_STDOUT_BYTES = 256 * 1024;
const MAX_USAGE_STDERR_BYTES = 32 * 1024;
const CLI_PRINT_TIMEOUT = "15s";
const PROBE_TIMEOUT = "25 seconds";

const QUOTA = Schema.Struct({
  remainingFraction: Schema.optional(Schema.Number),
  resetTime: Schema.optional(Schema.String),
});
const MODELS = Schema.Struct({
  models: Schema.Record(
    Schema.String,
    Schema.Struct({
      displayName: Schema.optional(Schema.String),
      modelProvider: Schema.optional(Schema.String),
      quotaInfo: Schema.optional(QUOTA),
      weeklyQuotaInfo: Schema.optional(QUOTA),
    }),
  ),
});
const CliUsageBucket = Schema.Struct({
  id: Schema.NonEmptyString,
  name: Schema.optional(Schema.String),
  description: Schema.optional(Schema.String),
  window: Schema.optional(Schema.String),
  remaining_fraction: Schema.optional(Schema.Number),
  reset_time: Schema.optional(Schema.String),
  disabled: Schema.optional(Schema.Boolean),
});
const CliUsageGroup = Schema.Struct({
  name: Schema.optional(Schema.String),
  description: Schema.optional(Schema.String),
  buckets: Schema.optional(Schema.Array(CliUsageBucket)),
});
const CliUsageOutput = Schema.Struct({
  status: Schema.optional(Schema.String),
  command: Schema.optional(
    Schema.Struct({
      name: Schema.optional(Schema.String),
      data: Schema.optional(
        Schema.Struct({
          groups: Schema.optional(Schema.Array(CliUsageGroup)),
          buckets: Schema.optional(Schema.Array(CliUsageBucket)),
        }),
      ),
    }),
  ),
});

const decodeCliUsageJson = Schema.decodeUnknownEffect(Schema.fromJsonString(CliUsageOutput));

function iso(value: string | undefined): string | undefined {
  const parsed = value ? DateTime.make(value) : Option.none();
  return Option.isSome(parsed) ? DateTime.formatIso(parsed.value) : undefined;
}

function quotaWindow(
  id: string,
  label: string,
  quota: typeof QUOTA.Type,
  kind: ServerProviderUsageWindow["kind"] = "other",
  windowDurationMins?: number,
): ServerProviderUsageWindow | undefined {
  if (quota.remainingFraction === undefined || !Number.isFinite(quota.remainingFraction)) {
    return undefined;
  }
  const resetsAt = iso(quota.resetTime);
  return {
    id,
    label,
    kind,
    usedPercent: (1 - Math.max(0, Math.min(1, quota.remainingFraction))) * 100,
    ...(resetsAt ? { resetsAt } : {}),
    ...(windowDurationMins === undefined ? {} : { windowDurationMins }),
  };
}

/** Pure model-catalog window conversion, kept for existing tests. */
export function antigravityModelWindows(models: typeof MODELS.Type) {
  const windows = new Map<string, ServerProviderUsageWindow>();
  for (const [modelId, model] of Object.entries(models.models)) {
    const family =
      model.modelProvider === "MODEL_PROVIDER_GOOGLE" || modelId.startsWith("gemini-")
        ? "Gemini"
        : model.modelProvider === "MODEL_PROVIDER_ANTHROPIC" || modelId.startsWith("claude-")
          ? "Claude"
          : model.modelProvider === "MODEL_PROVIDER_OPENAI" || modelId.startsWith("gpt-")
            ? "GPT"
            : undefined;
    if (!family) continue;
    const displayId = modelId.replace(/^models\//, "");
    for (const [suffix, quota] of [
      ["quota", model.quotaInfo],
      ["weekly", model.weeklyQuotaInfo],
    ] as const) {
      if (!quota) continue;
      const kind = suffix === "weekly" ? "weekly" : "other";
      const duration = suffix === "weekly" ? 7 * 24 * 60 : undefined;
      const familyWindow = quotaWindow(
        `${family.toLowerCase()}-${suffix}`,
        `${family} · ${suffix === "weekly" ? "Weekly" : "Reported quota"}`,
        quota,
        kind,
        duration,
      );
      if (familyWindow) {
        const previous = windows.get(familyWindow.id);
        if (!previous || familyWindow.usedPercent > previous.usedPercent) {
          windows.set(familyWindow.id, familyWindow);
        }
      }
      const perModelWindow = quotaWindow(
        `${family.toLowerCase()}-model-${displayId}-${suffix}`,
        `${displayId} · ${suffix === "weekly" ? "Weekly" : "Quota"}`,
        quota,
        kind,
        duration,
      );
      if (perModelWindow) {
        windows.set(perModelWindow.id, { ...perModelWindow, modelIds: [modelId, displayId] });
      }
    }
  }
  return [...windows.values()];
}

/** go-keyring's macOS encodings, kept for existing tests. */
export function decodeGoKeyringSecret(secret: ArrayLike<number>): string {
  const text = new TextDecoder().decode(Uint8Array.from(secret));
  if (text.startsWith("go-keyring-base64:")) {
    return Buffer.from(text.slice("go-keyring-base64:".length), "base64").toString("utf8");
  }
  if (text.startsWith("go-keyring-encoded:")) {
    return Buffer.from(text.slice("go-keyring-encoded:".length), "hex").toString("utf8");
  }
  return text;
}

const requireExternal = NodeModule.createRequire(import.meta.url);

/** Kept only so the existing Windows keyring decoding test still compiles. */
export function readWindowsCliCredential(
  architecture: NodeJS.Architecture,
): Uint8Array | undefined {
  if (architecture !== "x64" && architecture !== "arm64") {
    throw new Error(`no credential access on ${architecture}`);
  }
  const { DataType, load, open } = requireExternal("ffi-rs") as typeof import("ffi-rs");
  open({ library: "t3-advapi32", path: "advapi32.dll" });
  open({ library: "t3-kernel32", path: "kernel32.dll" });
  const copy = (into: Buffer, from: bigint) =>
    load({
      library: "t3-kernel32",
      funcName: "RtlMoveMemory",
      retType: DataType.Void,
      paramsType: [DataType.U8Array, DataType.BigInt, DataType.BigInt],
      paramsValue: [into, from, BigInt(into.length)],
    });
  const out = Buffer.alloc(8);
  const read = load({
    library: "t3-advapi32",
    funcName: "CredReadW",
    retType: DataType.I32,
    paramsType: [DataType.WString, DataType.U32, DataType.U32, DataType.U8Array],
    paramsValue: ["gemini:antigravity", 1, 0, out],
    errno: true as const,
  });
  if (read.value === 0) {
    if (read.errnoCode === 1168) return undefined;
    throw new Error(`CredReadW failed with Windows error ${read.errnoCode}`);
  }
  const credential = out.readBigUInt64LE();
  try {
    const header = Buffer.alloc(48);
    copy(header, credential);
    const size = header.readUInt32LE(32);
    if (size === 0) return undefined;
    const blob = Buffer.alloc(size);
    copy(blob, header.readBigUInt64LE(40));
    return blob;
  } finally {
    load({
      library: "t3-advapi32",
      funcName: "CredFree",
      retType: DataType.Void,
      paramsType: [DataType.BigInt],
      paramsValue: [credential],
    });
  }
}

function parseResetTime(
  bucket: typeof CliUsageBucket.Type,
  windowDurationMins: number | undefined,
  requestedAt: number,
): string | undefined {
  if (!bucket.reset_time) return undefined;
  const parsed = DateTime.make(bucket.reset_time);
  if (Option.isNone(parsed)) return undefined;
  const epochMillis = DateTime.toEpochMillis(parsed.value);
  if (epochMillis <= 0) return undefined;
  const untouched =
    bucket.remaining_fraction === 1 &&
    bucket.description === undefined &&
    windowDurationMins !== undefined &&
    Math.abs(epochMillis - requestedAt - windowDurationMins * 60_000) <= 60_000;
  return untouched ? undefined : DateTime.formatIso(parsed.value);
}

function cliUsageWindows(
  output: typeof CliUsageOutput.Type,
  requestedAt: number,
): ReadonlyArray<ServerProviderUsageWindow> {
  if (output.status !== undefined && output.status !== "SUCCESS") return [];
  const data = output.command?.data;
  if (!data) return [];
  const groups = data.groups?.some((group) => group.buckets?.length)
    ? data.groups
    : [{ buckets: data.buckets }];
  const windows = new Map<string, ServerProviderUsageWindow>();
  for (const group of groups ?? []) {
    for (const bucket of group.buckets ?? []) {
      if (bucket.disabled) continue;
      if (bucket.remaining_fraction === undefined || !Number.isFinite(bucket.remaining_fraction)) {
        continue;
      }
      const family = bucket.id.startsWith("gemini-argon-")
        ? group.name?.trim() || "Gemini Argon"
        : bucket.id.startsWith("gemini-carbon-")
          ? group.name?.trim() || "Gemini Carbon"
          : bucket.id.startsWith("gemini-")
            ? "Gemini"
            : bucket.id.startsWith("3p-")
              ? "Claude & GPT (shared)"
              : group.name?.trim() || bucket.id;
      const weekly = bucket.window === "weekly";
      const session = bucket.window === "5h";
      const windowDurationMins = SUMMARY_WINDOW_MINS.get(bucket.window ?? "");
      const resetsAt = parseResetTime(bucket, windowDurationMins, requestedAt);
      windows.set(bucket.id, {
        id: bucket.id,
        label: `${family} · ${weekly ? "Weekly" : session ? "5-hour" : bucket.name?.trim() || "Quota"}`,
        kind: weekly ? "weekly" : session ? "session" : "other",
        usedPercent: (1 - Math.max(0, Math.min(1, bucket.remaining_fraction))) * 100,
        ...(resetsAt ? { resetsAt } : {}),
        ...(windowDurationMins === undefined ? {} : { windowDurationMins }),
      });
    }
  }
  return [...windows.values()];
}

function extractJsonPayload(stdout: string): string {
  const trimmed = stdout.trim();
  if (trimmed.startsWith("{")) return trimmed;
  const lines = trimmed.split(/\r?\n/);
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const line = lines[index]?.trim();
    if (line && line.startsWith("{")) return line;
  }
  return trimmed;
}

/** Parse structured JSON emitted by `agy --print /usage --output-format json`. */
export const parseAntigravityCliUsageOutput = (stdout: string, requestedAt: number) =>
  decodeCliUsageJson(extractJsonPayload(stdout)).pipe(
    Effect.map((output) => cliUsageWindows(output, requestedAt)),
  );

const STRIPPED_ENV_KEYS = new Set([
  "DISPLAY",
  "WAYLAND_DISPLAY",
  "BROWSER",
  "GEMINI_HOME",
  "AGY_ACP_FORCE_FILE_STORAGE",
  "AGY_CLI_DISABLE_AUTO_UPDATE",
  "ELECTRON_RUN_AS_NODE",
  "CHROME_CRASHPAD_PIPE_NAME",
]);

function buildCliUsageEnvironment(input: {
  readonly baseEnv: NodeJS.ProcessEnv;
  readonly homeDir: string;
  readonly platform: NodeJS.Platform;
  readonly authMethod: AntigravitySettings["authMethod"];
}): NodeJS.ProcessEnv {
  const environment: NodeJS.ProcessEnv = {};
  for (const [key, value] of Object.entries(input.baseEnv)) {
    if (!STRIPPED_ENV_KEYS.has(key.toUpperCase())) environment[key] = value;
  }
  return {
    ...environment,
    HOME: input.homeDir,
    ...(input.platform === "win32" ? { USERPROFILE: input.homeDir } : {}),
    ...(input.authMethod === "oauth-personal"
      ? { SSH_CONNECTION: input.baseEnv.SSH_CONNECTION || "127.0.0.1 0 127.0.0.1 0" }
      : {}),
    AGY_CLI_DISABLE_AUTO_UPDATE: "1",
  };
}

/**
 * Reads Antigravity quota through the official `agy` CLI in a temporary HOME.
 * The saved sign-in token is copied (not symlinked) so the CLI writes logs into
 * the temp dir and never touches protected profile paths.
 */
export const makeAntigravityUsageProbe = Effect.fn("makeAntigravityUsageProbe")(function* (input: {
  readonly profileDirectory: string;
  readonly authMethod: AntigravitySettings["authMethod"];
  readonly resolveExecutable?: Effect.Effect<string | undefined, never>;
  readonly readKeyringSecret?: Effect.Effect<string | undefined, never>;
  readonly baseEnv?: NodeJS.ProcessEnv;
}) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const platform = yield* HostProcess.Platform;
  const acpDirectory = path.join(input.profileDirectory, "antigravity-acp");

  const read = Effect.gen(function* () {
    const checkedAt = DateTime.formatIso(yield* DateTime.now);
    if (input.authMethod !== "oauth-personal" && input.authMethod !== "oauth-business") {
      return makeUnavailableUsageLimits({ checkedAt, reason: "unsupported" });
    }
    if (!(yield* fs.exists(acpDirectory))) {
      return makeUnavailableUsageLimits({
        checkedAt,
        reason: "unsupported",
        message: "Sign in with Google to see Antigravity limits.",
      });
    }
    if (input.authMethod === "oauth-personal") {
      const hasSavedToken =
        (yield* fs.exists(path.join(acpDirectory, "antigravity-oauth-token"))) ||
        (yield* fs.exists(path.join(acpDirectory, "acp_token.json")));
      if (!hasSavedToken) {
        return makeUnavailableUsageLimits({
          checkedAt,
          reason: "unsupported",
          message: "Sign in with Google to see Antigravity limits.",
        });
      }
    }
    const executablePath = input.resolveExecutable
      ? yield* input.resolveExecutable.pipe(Effect.orElseSucceed(() => undefined))
      : undefined;
    if (!executablePath) {
      return makeUnavailableUsageLimits({
        checkedAt,
        reason: "probeFailed",
        message: "Antigravity CLI executable could not be resolved.",
      });
    }

    const requestedAt = yield* Clock.currentTimeMillis;
    const { stdout, stderr, exitCode } = yield* Effect.scoped(
      Effect.gen(function* () {
        const homeDir = yield* fs.makeTempDirectoryScoped({ prefix: "npie-antigravity-usage-" });
        const cliDir = path.join(homeDir, ".gemini", "antigravity-cli");
        yield* fs.makeDirectory(cliDir, { recursive: true, mode: 0o700 });
        // Copy the saved sign-in token(s) instead of symlinking the real profile:
        // the CLI then writes its logs into the temp dir on every platform.
        for (const name of ["antigravity-oauth-token", "acp_token.json"]) {
          const source = path.join(acpDirectory, name);
          if (yield* fs.exists(source)) {
            const contents = yield* fs.readFileString(source);
            yield* fs.writeFileString(path.join(cliDir, name), contents);
          }
        }
        const child = yield* spawner.spawn(
          ChildProcess.make(
            executablePath,
            ["--print", "/usage", "--output-format", "json", "--print-timeout", CLI_PRINT_TIMEOUT],
            {
              cwd: homeDir,
              env: buildCliUsageEnvironment({
                baseEnv: input.baseEnv ?? process.env,
                homeDir,
                platform,
                authMethod: input.authMethod,
              }),
              extendEnv: false,
              shell: false,
            },
          ),
        );
        yield* Stream.empty.pipe(Stream.run(child.stdin), Effect.ignore, Effect.forkScoped);
        const [out, err, code] = yield* Effect.all(
          [
            collectUint8StreamText({ stream: child.stdout, maxBytes: MAX_USAGE_STDOUT_BYTES }),
            collectUint8StreamText({ stream: child.stderr, maxBytes: MAX_USAGE_STDERR_BYTES }),
            child.exitCode,
          ],
          { concurrency: "unbounded" },
        );
        return { stdout: out.text, stderr: err.text, exitCode: Number(code) };
      }),
    ).pipe(Effect.timeout(PROBE_TIMEOUT));

    const combinedOutput = `${stdout}\n${stderr}`;
    if (/authentication required/i.test(combinedOutput)) {
      return makeUnavailableUsageLimits({
        checkedAt,
        reason: "probeFailed",
        message:
          "Antigravity's saved sign-in has expired. Start an Antigravity turn to renew it, then refresh limits.",
      });
    }
    if (exitCode !== 0) {
      return makeUnavailableUsageLimits({
        checkedAt,
        reason: "probeFailed",
        message: "Could not read Antigravity usage limits from the agy CLI.",
      });
    }
    const windows = yield* parseAntigravityCliUsageOutput(stdout, requestedAt);
    if (windows.length === 0) {
      return makeUnavailableUsageLimits({
        checkedAt,
        reason: "probeFailed",
        message: "Antigravity CLI did not return any usage limit windows.",
      });
    }
    return makeUsageLimits({ checkedAt, windows });
  });

  const probe = read.pipe(
    Effect.catch(() =>
      DateTime.now.pipe(
        Effect.map((now) =>
          makeUnavailableUsageLimits({
            checkedAt: DateTime.formatIso(now),
            reason: "probeFailed",
            message: "Could not read Antigravity usage limits. Refresh provider status to retry.",
          }),
        ),
      ),
    ),
  );
  return { probe, clear: Effect.void };
});
