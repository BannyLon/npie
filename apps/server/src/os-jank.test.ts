import * as NodeServices from "@effect/platform-node/NodeServices";
import { it as effectIt } from "@effect/vitest";
import * as HostProcess from "@t3tools/shared/HostProcess";
import { CommandAvailability, WindowsShellEnvironment } from "@t3tools/shared/shell";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
// @effect-diagnostics-next-line nodeBuiltinImport:off -- Observe the existing synchronous shell probe without launching the user's login shell.
import * as NodeChildProcess from "node:child_process";
// @effect-diagnostics-next-line nodeBuiltinImport:off -- Home ownership tests use temporary directories.
import * as NodeFS from "node:fs";
import * as NodeOS from "node:os";
// @effect-diagnostics-next-line nodeBuiltinImport:off -- Home ownership tests use temporary directories.
import * as NodePath from "node:path";
import { assert, vi } from "vite-plus/test";

import { fixPath, refreshWindowsPath, resolveBaseDir } from "./os-jank.ts";

vi.mock("node:child_process", { spy: true });

effectIt.effect("hydrates PATH when the desktop handoff is absent", () =>
  Effect.acquireUseRelease(
    Effect.sync(() =>
      vi
        .spyOn(NodeChildProcess, "execFileSync")
        .mockReturnValue("__T3CODE_ENV_PATH_START__\n/opt/tools/bin\n__T3CODE_ENV_PATH_END__\n"),
    ),
    (probe) =>
      Effect.gen(function* () {
        const env: NodeJS.ProcessEnv = { SHELL: "/bin/bash", PATH: "/usr/bin" };

        yield* fixPath().pipe(
          Effect.provideService(HostProcess.Platform, "linux"),
          Effect.provideService(HostProcess.Environment, env),
          Effect.provide(NodeServices.layer),
        );

        assert.equal(probe.mock.calls.length, 1);
        assert.equal(env.PATH, "/opt/tools/bin:/usr/bin");
      }),
    (probe) => Effect.sync(() => probe.mockRestore()),
  ),
);

// The inherited PATH already holds the absolute fallback dirs, so each case only
// depends on whether the fixture HOME has ~/.local/bin, not on this host.
effectIt.effect("falls back to existing CLI dirs when probes return no PATH", () =>
  Effect.gen(function* () {
    const fileSystem = yield* FileSystem.FileSystem;
    const cases = [
      {
        localBin: true,
        inherited: (home: string) =>
          `${home}/.nvm/bin:/usr/local/bin:/usr/bin:/opt/homebrew/bin:/usr/bin`,
        probe: "",
        expected: (home: string) =>
          `${home}/.nvm/bin:/usr/local/bin:/usr/bin:/opt/homebrew/bin:${home}/.local/bin`,
      },
      {
        localBin: false,
        inherited: () => "/usr/local/bin:/opt/homebrew/bin:/usr/bin",
        probe: "",
        expected: () => "/usr/local/bin:/opt/homebrew/bin:/usr/bin",
      },
      {
        localBin: true,
        inherited: () => "/usr/bin",
        probe: "__T3CODE_ENV_PATH_START__\n/opt/tools/bin\n__T3CODE_ENV_PATH_END__\n",
        expected: () => "/opt/tools/bin:/usr/bin",
      },
    ];

    for (const testCase of cases) {
      const home = yield* fileSystem.makeTempDirectoryScoped();
      if (testCase.localBin) {
        yield* fileSystem.makeDirectory(`${home}/.local/bin`, { recursive: true });
      }
      const env: NodeJS.ProcessEnv = {
        HOME: home,
        SHELL: "/bin/zsh",
        PATH: testCase.inherited(home),
      };

      yield* Effect.acquireUseRelease(
        Effect.sync(() =>
          vi.spyOn(NodeChildProcess, "execFileSync").mockReturnValue(testCase.probe),
        ),
        () =>
          fixPath().pipe(
            Effect.provideService(HostProcess.Platform, "darwin"),
            Effect.provideService(HostProcess.Environment, env),
          ),
        (probe) => Effect.sync(() => probe.mockRestore()),
      );

      assert.equal(env.PATH, testCase.expected(home));
    }
  }).pipe(Effect.scoped, Effect.provide(NodeServices.layer)),
);

const timedOut = (file: string) =>
  Object.assign(new Error(`spawnSync ${file} ETIMEDOUT`), { code: "ETIMEDOUT" });

effectIt.effect("waits longer for a login shell that times out at startup", () =>
  Effect.acquireUseRelease(
    Effect.sync(() =>
      vi.spyOn(NodeChildProcess, "execFileSync").mockImplementation((file, _args, options) => {
        // This profile takes 8 seconds while the machine is under load.
        if ((options?.timeout ?? 0) < 8_000) throw timedOut(String(file));
        return "__T3CODE_ENV_PATH_START__\n/opt/tools/bin\n__T3CODE_ENV_PATH_END__\n";
      }),
    ),
    () =>
      Effect.gen(function* () {
        const env: NodeJS.ProcessEnv = { SHELL: "/bin/zsh", PATH: "/usr/bin" };

        yield* fixPath().pipe(
          Effect.provideService(HostProcess.Platform, "linux"),
          Effect.provideService(HostProcess.Environment, env),
          Effect.provide(NodeServices.layer),
        );

        assert.equal(env.PATH, "/opt/tools/bin:/usr/bin");
      }),
    (probe) => Effect.sync(() => probe.mockRestore()),
  ),
);

effectIt.effect("replaces a Path-spelled Windows PATH instead of adding a second key", () =>
  Effect.gen(function* () {
    const env: NodeJS.ProcessEnv = { Path: "C:\\Windows" };

    yield* fixPath().pipe(
      Effect.provideService(HostProcess.Platform, "win32"),
      Effect.provideService(HostProcess.Environment, env),
      Effect.provideService(WindowsShellEnvironment, () => Effect.succeed({ PATH: "C:\\Tools" })),
      Effect.provideService(CommandAvailability, () => Effect.succeed(true)),
      Effect.provide(NodeServices.layer),
    );

    assert.deepEqual(env, { PATH: "C:\\Tools;C:\\Windows" });
  }),
);

effectIt.effect("adds a directory an installer wrote to the registry after launch", () =>
  Effect.gen(function* () {
    const env: NodeJS.ProcessEnv = { Path: "C:\\Tools;C:\\Windows" };
    const installed = "C:\\Users\\me\\AppData\\Local\\cursor-agent";

    yield* refreshWindowsPath().pipe(
      Effect.provideService(HostProcess.Platform, "win32"),
      Effect.provideService(HostProcess.Environment, env),
      Effect.provideService(WindowsShellEnvironment, () =>
        Effect.succeed({ PATH: `C:\\Windows;${installed}` }),
      ),
    );

    assert.deepEqual(env, { PATH: `C:\\Tools;C:\\Windows;${installed}` });
  }),
);

// Home-directory ownership: never adopt a directory that belonged to another program.
effectIt.layer(NodeServices.layer)("resolveBaseDir home ownership", (it) => {
  const withTemp = <A, E, R>(run: (home: string) => Effect.Effect<A, E, R>) =>
    Effect.acquireUseRelease(
      Effect.sync(() => NodeFS.mkdtempSync(NodePath.join(NodeOS.tmpdir(), "npie-home-test-"))),
      (home) =>
        Effect.sync(() => {
          // @effect-diagnostics-next-line processEnvInEffect:off -- opts this suite into ownership checks.
          process.env.NPIE_TEST_HOME_OWNERSHIP = "1";
        }).pipe(
          Effect.flatMap(() => run(home)),
          Effect.provideService(HostProcess.HomeDirectory, home),
          Effect.provideService(HostProcess.Platform, "linux" as const),
        ),
      (home) => Effect.sync(() => NodeFS.rmSync(home, { recursive: true, force: true })),
    );

  it.effect("resolves a fresh home read-only without creating it", () =>
    withTemp((home) =>
      Effect.gen(function* () {
        const base = yield* resolveBaseDir(undefined);
        assert.equal(base, NodePath.join(home, ".npie"));
        assert.isFalse(NodeFS.existsSync(base));
      }),
    ),
  );

  it.effect("refuses a non-empty unmarked home (another program's data)", () =>
    withTemp((home) =>
      Effect.gen(function* () {
        const target = NodePath.join(home, ".npie");
        NodeFS.mkdirSync(target, { recursive: true });
        NodeFS.writeFileSync(NodePath.join(target, "foreign.dat"), "other program");
        const error = yield* resolveBaseDir(undefined).pipe(Effect.flip);
        assert.equal((error as { _tag?: string })._tag, "UnownedHomeDirectoryError");
      }),
    ),
  );

  it.effect("accepts a marked home without re-warning", () =>
    withTemp((home) =>
      Effect.gen(function* () {
        const target = NodePath.join(home, ".npie");
        NodeFS.mkdirSync(target, { recursive: true });
        NodeFS.writeFileSync(NodePath.join(target, ".npie-home"), "npie\n");
        NodeFS.mkdirSync(NodePath.join(target, "userdata"), { recursive: true });
        const base = yield* resolveBaseDir(undefined);
        assert.equal(base, target);
      }),
    ),
  );

  it.effect("rejects a home copied by 0.6 (foreign data, no marker)", () =>
    withTemp((home) =>
      Effect.gen(function* () {
        const target = NodePath.join(home, ".npie");
        NodeFS.mkdirSync(NodePath.join(target, "userdata"), { recursive: true });
        NodeFS.writeFileSync(NodePath.join(target, "userdata", "statev2.sqlite"), "copied");
        const error = yield* resolveBaseDir(undefined).pipe(Effect.flip);
        assert.equal((error as { _tag?: string })._tag, "UnownedHomeDirectoryError");
      }),
    ),
  );

  it.effect("rejects a custom T3CODE_HOME that holds unmarked data", () =>
    withTemp((home) =>
      Effect.gen(function* () {
        const custom = NodePath.join(home, "custom-home");
        NodeFS.mkdirSync(custom, { recursive: true });
        NodeFS.writeFileSync(NodePath.join(custom, "foreign.dat"), "other program");
        const error = yield* resolveBaseDir(custom).pipe(Effect.flip);
        assert.equal((error as { _tag?: string })._tag, "UnownedHomeDirectoryError");
      }),
    ),
  );

  it.effect("resolves a fresh custom T3CODE_HOME read-only", () =>
    withTemp((home) =>
      Effect.gen(function* () {
        const custom = NodePath.join(home, "fresh-custom");
        assert.equal(yield* resolveBaseDir(custom), custom);
        assert.isFalse(NodeFS.existsSync(custom));
      }),
    ),
  );
});
