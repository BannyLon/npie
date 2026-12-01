#!/usr/bin/env node
// Npie CLI bootstrap: builds a checkout from source in NPIE_HOME, then runs it.
// No prebuilt binaries: signing needs certificates this project does not hold.

import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const { version } = JSON.parse(
  fs.readFileSync(path.join(import.meta.dirname, "../package.json"), "utf8"),
);

const REPOSITORY = "BannyLon/npie";
// The release attaches a source archive and SHA256SUMS.txt covering it. Prefer those over
// GitHub's auto-generated tarball so the download can be verified against a published digest.
const RELEASE_BASE = `https://github.com/${REPOSITORY}/releases/download/v${version}`;
const TARBALL_NAME = `npie-v${version}-source.tar.gz`;
const TARBALL = `${RELEASE_BASE}/${TARBALL_NAME}`;
const CHECKSUMS = `${RELEASE_BASE}/SHA256SUMS.txt`;
const REQUIRED_NODE_MAJOR = 24;
const REQUIRED_NODE_MINOR = 10;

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

async function fetchText(url) {
  const response = await fetch(url, { redirect: "follow" });
  if (!response.ok) {
    throw new Error(`could not download ${url} (HTTP ${response.status})`);
  }
  return response.text();
}

/** Downloads the release source archive and verifies it against the published digest. */
async function downloadSource(target) {
  let expected;
  try {
    const sums = await fetchText(CHECKSUMS);
    const line = sums.split("\n").find((entry) => entry.trim().endsWith(TARBALL_NAME));
    expected = line?.trim().split(/\s+/)[0];
  } catch (error) {
    fail(
      `could not read the checksums for v${version}`,
      `${String(error?.message ?? error)}\nCheck that the tag exists: https://github.com/${REPOSITORY}/releases`,
    );
  }
  // Publishing an archive without a matching digest is a release bug, not something to skip.
  if (!expected || !/^[0-9a-f]{64}$/i.test(expected)) {
    fail(`v${version} has no SHA256 digest for ${TARBALL_NAME}; refusing an unverified download.`);
  }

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
  const bytes = Buffer.from(await response.arrayBuffer());
  const actual = createHash("sha256").update(bytes).digest("hex");
  if (actual !== expected.toLowerCase()) {
    fail(`checksum mismatch for ${TARBALL_NAME}`, `expected ${expected}, got ${actual}`);
  }
  fs.writeFileSync(target, bytes);
}

/** One checkout per version, marked complete only after dependencies and the build land. */
async function bootstrap(sourceDir) {
  const complete = path.join(sourceDir, ".npie-complete");
  if (fs.existsSync(complete) && fs.readFileSync(complete, "utf8").trim() === version) return;

  if (!which("node")) fail("Node.js is required but was not found on PATH.");
  const [major, minor] = process.versions.node.split(".").map(Number);
  if (
    major < REQUIRED_NODE_MAJOR ||
    (major === REQUIRED_NODE_MAJOR && minor < REQUIRED_NODE_MINOR)
  ) {
    fail(
      `Npie needs Node.js ${REQUIRED_NODE_MAJOR}.${REQUIRED_NODE_MINOR} or newer; this is ${process.versions.node}.`,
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
  await downloadSource(tarball);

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
