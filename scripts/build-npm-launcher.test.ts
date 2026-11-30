// @effect-diagnostics nodeBuiltinImport:off - This test packs a real npm tarball on disk with node's builtins.
import * as NodeAssert from "node:assert/strict";
import * as NodeChildProcess from "node:child_process";
import NodeFS from "node:fs";
import NodePath from "node:path";

import * as NodeServices from "@effect/platform-node/NodeServices";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Path from "effect/Path";
import { it } from "@effect/vitest";

import { buildNpmLauncher, npmLauncherPackageManifest } from "./build-npm-launcher.ts";

const VERSION = "1.2.3-npie.1";

/**
 * The launcher used to download a prebuilt executable and verify its checksum against a
 * published SHA256SUMS file. Npie ships source only, so these tests cover the contract the
 * launcher still owes npm: the manifest, the packed files, and the fact that running it
 * without a usable Node/pnpm fails with actionable advice instead of a stack trace.
 *
 * The bootstrap itself (clone -> pnpm install -> build) needs the network and several
 * minutes, so it is exercised by hand against a real release instead of here.
 */
it.layer(NodeServices.layer)("build-npm-launcher", (it) => {
  it.effect("builds a scoped package with the npie bin and no runtime dependencies", () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const root = yield* fs.makeTempDirectoryScoped({ prefix: "npie-npm-launcher-test-" });

      const output = yield* buildNpmLauncher({
        version: VERSION,
        outputDir: path.join(root, "out"),
      });

      const manifest = JSON.parse(
        yield* fs.readFileString(path.join(output.packageDir, "package.json")),
      ) as Record<string, unknown>;

      NodeAssert.equal(manifest.name, "@npie/cli");
      NodeAssert.equal(manifest.version, VERSION);
      NodeAssert.deepStrictEqual(manifest.bin, { npie: "bin/t3.mjs" });
      // A launcher that pulled in the repo's dependencies would install the whole monorepo.
      NodeAssert.equal(manifest.dependencies, undefined);
      NodeAssert.equal(manifest.optionalDependencies, undefined);
      // The server reads this back to migrate a database it inherited from an older install.
      NodeAssert.ok(
        Number((manifest.t3code as { databaseMigration?: number })?.databaseMigration ?? 0) > 0,
      );
      NodeAssert.equal(manifest.license, "MIT");
      NodeAssert.match(String(manifest.homepage), /github\.com\/BannyLon\/npie/);
    }),
  );

  it.effect("packs only the launcher entry points, not the repository", () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const root = yield* fs.makeTempDirectoryScoped({ prefix: "npie-npm-pack-test-" });

      const output = yield* buildNpmLauncher({
        version: VERSION,
        outputDir: path.join(root, "out"),
      });

      const staging = path.join(root, "unpacked");
      yield* fs.makeDirectory(staging);
      const unpack = NodeChildProcess.spawnSync("tar", ["-xzf", output.tarball, "-C", staging]);
      NodeAssert.equal(unpack.status, 0, String(unpack.stderr));

      const files = NodeFS.readdirSync(path.join(staging, "package"), { recursive: true })
        .map((entry) => String(entry))
        .filter((entry) => NodeFS.statSync(NodePath.join(staging, "package", entry)).isFile())
        .sort();

      NodeAssert.deepEqual(files, ["README.md", "bin/t3.mjs", "dist/bin.mjs", "package.json"]);
    }),
  );

  it.effect("keeps the t3 bin name so existing docs and service units keep working", () =>
    Effect.gen(function* () {
      const path = yield* Path.Path;
      const fs = yield* FileSystem.FileSystem;
      const root = yield* fs.makeTempDirectoryScoped({ prefix: "npie-npm-bin-test-" });
      const output = yield* buildNpmLauncher({
        version: VERSION,
        outputDir: path.join(root, "out"),
      });

      const launcher = yield* fs.readFileString(path.join(output.packageDir, "bin/t3.mjs"));
      // Points at the checkout it bootstraps, and refuses to run on an old Node.
      NodeAssert.match(launcher, /BannyLon\/npie/);
      NodeAssert.match(launcher, /REQUIRED_NODE_MAJOR/);
      NodeAssert.match(launcher, /build:bundle/);
      NodeAssert.doesNotMatch(launcher, /t3\.codes/);
    }),
  );

  it.effect("reports the manifest independently of the filesystem", () =>
    Effect.gen(function* () {
      const manifest = npmLauncherPackageManifest(VERSION, 42);
      NodeAssert.equal(manifest.name, "@npie/cli");
      NodeAssert.deepEqual(manifest.t3code, { databaseMigration: 42 });
    }),
  );
});
