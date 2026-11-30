#!/usr/bin/env node
// Npie CLI bootstrap.
//
// Npie ships source only. This launcher keeps a checkout in NPIE_HOME (default
// ~/.npie-cli/source), fetches the requested version, installs dependencies once, builds the
// server, and then runs it. The bin is still called `npie` because every doc, service unit
// and keybinding in the product uses that name.
//
// Why not ship prebuilt binaries: signing macOS and Windows builds needs certificates
// this project does not hold yet. A bootstrap is honest about what it does and works on
// every platform Node runs on.

import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const { version } = JSON.parse(
  fs.readFileSync(path.join(import.meta.dirname, "../package.json"), "utf8"),
);

const REPOSITORY = "BannyLon/npie";
const TARBALL = `https://codeload.github.com/${REPOSITORY}/tar.gz/refs/tags/v${version}`;
const REQUIRED_NODE_MAJOR = 24;

function npiHome() {
  const raw = (process.env.NPIE_HOME || "").trim();
  // Not `~/.npie`: that directory predates this project on some machines and holds
  // unrelated data. Keep the bootstrap in its own tree, matching T3CODE_HOME's shape.
  if (raw === "") return path.join(os.homedir(), ".npie-cli");
  if (raw === "~") return os.homedir();
  if (raw.startsWith("~/") || raw.startsWith("~\\")) return path.join(os.homedir(), raw.slice(2));
  return path.resolve(raw);
}

function fail(message, hint) {
  process.stderr.write(`npie: ${message}\n`);
  if (hint) process.stderr.write(`\n${hint}\n`);
  process.exit(1);
}

function which(command) {
  const probe = spawnSync(command, ["--version"], { stdio: "ignore" });
  return probe.status === 0;
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: "inherit", ...options });
  if (result.error) fail(`could not run ${command}`, String(result.error.message));
  if (result.status !== 0) {
    fail(`${command} ${args.join(" ")} exited with ${result.status || result.signal}`);
  }
}

async function downloadTarball(target) {
  let response;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    response = await fetch(TARBALL, { redirect: "follow" });
    if (response.ok || (response.status < 500 && response.status !== 429)) break;
    await response.body?.cancel();
    await new Promise((resolve) => setTimeout(resolve, 500 * 2 ** attempt));
  }
  if (!response?.ok) {
    fail(
      `could not download Npie v${version} (HTTP ${response?.status ?? "?"})`,
      `Check that the tag exists: https://github.com/${REPOSITORY}/releases`,
    );
  }
  fs.writeFileSync(target, Buffer.from(await response.arrayBuffer()));
}

/** One checkout per version, marked complete only after dependencies and the build land. */
async function bootstrap(sourceDir) {
  const complete = path.join(sourceDir, ".npie-complete");
  if (fs.existsSync(complete) && fs.readFileSync(complete, "utf8").trim() === version) return;

  if (!which("node")) fail("Node.js is required but was not found on PATH.");
  const major = Number(process.versions.node.split(".")[0]);
  if (major < REQUIRED_NODE_MAJOR) {
    fail(
      `Npie needs Node.js ${REQUIRED_NODE_MAJOR} or newer; this is ${process.versions.node}.`,
      "Install it from https://nodejs.org, then run this command again.",
    );
  }
  if (!which("pnpm")) {
    fail(
      "pnpm is required but was not found on PATH.",
      "Enable it with `corepack enable pnpm` (bundled with Node.js), then run this command again.",
    );
  }

  // mkdtemp needs its parent to exist; on a first run ~/.npie/source does not.
  fs.mkdirSync(path.dirname(sourceDir), { recursive: true });
  const staging = fs.mkdtempSync(`${sourceDir}.staging-`);
  process.stderr.write(`npie: fetching Npie v${version}…\n`);
  const tarball = path.join(staging, "source.tar.gz");
  await downloadTarball(tarball);

  process.stderr.write("npie: unpacking…\n");
  run("tar", ["-xzf", tarball, "-C", staging, "--strip-components=1"]);
  fs.rmSync(tarball);

  process.stderr.write("npie: installing dependencies (this takes a few minutes)…\n");
  run("pnpm", ["install", "--frozen-lockfile"], { cwd: staging });

  process.stderr.write("npie: building the server…\n");
  // The server package's bundling script is `build:bundle`; there is no plain `build`.
  run("pnpm", ["--filter", "t3", "run", "build:bundle"], { cwd: staging });

  fs.writeFileSync(path.join(staging, ".npie-complete"), `${version}\n`);
  fs.rmSync(sourceDir, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(sourceDir), { recursive: true });
  fs.renameSync(staging, sourceDir);
}

async function main() {
  const sourceDir = path.join(npiHome(), "source", version);
  await bootstrap(sourceDir);

  const entry = path.join(sourceDir, "apps", "server", "dist", "bin.mjs");
  if (!fs.existsSync(entry)) {
    fail(
      `the build finished but ${entry} is missing.`,
      `Delete ${sourceDir} and run this command again.`,
    );
  }

  const child = spawn(process.execPath, [entry, ...process.argv.slice(2)], {
    stdio: "inherit",
    env: { ...process.env, NPIE_NPM_LAUNCHER_PATH: fileURLToPath(import.meta.url) },
  });
  child.on("exit", (code, signal) => {
    process.exit(code ?? (signal ? 1 : 0));
  });
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
    process.on(signal, () => child.kill(signal));
  }
}

main().catch((error) => {
  fail(error?.message ?? String(error));
});
