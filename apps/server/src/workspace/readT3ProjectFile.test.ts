// @effect-diagnostics nodeBuiltinImport:off - Fixtures need real files on disk.
import NodeFS from "node:fs";
import NodeOS from "node:os";
import NodePath from "node:path";

import * as NodeServices from "@effect/platform-node/NodeServices";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import { describe, expect, it } from "@effect/vitest";

import { readT3ProjectFile } from "./readT3ProjectFile.ts";

const withProject = <A, E>(
  files: Record<string, string>,
  use: (root: string) => Effect.Effect<A, E>,
) =>
  Effect.acquireUseRelease(
    Effect.sync(() => {
      const root = NodeFS.mkdtempSync(NodePath.join(NodeOS.tmpdir(), "npie-project-file-"));
      for (const [name, contents] of Object.entries(files)) {
        NodeFS.writeFileSync(NodePath.join(root, name), contents);
      }
      return root;
    }),
    use,
    (root) => Effect.sync(() => NodeFS.rmSync(root, { recursive: true, force: true })),
  );

const read = (root: string) =>
  Effect.gen(function* () {
    const fileSystem = yield* FileSystem.FileSystem;
    return yield* readT3ProjectFile(fileSystem, root);
  }).pipe(Effect.provide(NodeServices.layer));

describe("readT3ProjectFile", () => {
  it.layer(NodeServices.layer)("accepts both names", (it) => {
    it.effect("reads npie.json", () =>
      withProject({ "npie.json": '{"iconPath":"new.png"}' }, (root) =>
        Effect.map(read(root), (file) => {
          expect(file?.iconPath).toBe("new.png");
        }),
      ),
    );

    // Projects configured before the rename keep working; dropping their settings would be a
    // silent data loss for anyone who upgraded.
    it.effect("falls back to t3.json", () =>
      withProject({ "t3.json": '{"iconPath":"old.png"}' }, (root) =>
        Effect.map(read(root), (file) => {
          expect(file?.iconPath).toBe("old.png");
        }),
      ),
    );

    it.effect("prefers npie.json when both exist", () =>
      withProject(
        { "npie.json": '{"iconPath":"new.png"}', "t3.json": '{"iconPath":"old.png"}' },
        (root) =>
          Effect.map(read(root), (file) => {
            expect(file?.iconPath).toBe("new.png");
          }),
      ),
    );

    it.effect("returns null when the project has no file", () =>
      withProject({}, (root) =>
        Effect.map(read(root), (file) => {
          expect(file).toBeNull();
        }),
      ),
    );

    it.effect("treats unparseable contents as no configuration", () =>
      withProject({ "npie.json": "{ not json" }, (root) =>
        Effect.map(read(root), (file) => {
          expect(file).toBeNull();
        }),
      ),
    );
  });
});
