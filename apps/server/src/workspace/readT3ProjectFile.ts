import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";

import { T3_PROJECT_FILE_NAMES } from "@t3tools/contracts";
import { parseT3ProjectFile } from "@t3tools/shared/t3ProjectFile";

/**
 * Reads a project's checked-in configuration, accepting both the current file name and the one
 * projects carried before the rename. `npie.json` wins when a project has both.
 *
 * Every caller treats a missing file as "no configuration", so a project that never had one is
 * unaffected. The same holds for one whose file predates the rename — that is the point.
 */
export const readT3ProjectFile = Effect.fn("readT3ProjectFile")(function* (
  fileSystem: FileSystem.FileSystem,
  projectRoot: string,
) {
  // `projectRoot` is always an absolute, already-resolved path, so a plain join is enough and
  // callers do not have to thread a Path service through for it.
  const root = projectRoot.replace(/[\\/]+$/, "");
  for (const name of T3_PROJECT_FILE_NAMES) {
    const filePath = `${root}/${name}`;
    // Only a regular file is read: a FIFO with no writer would block forever.
    const regular = yield* fileSystem.stat(filePath).pipe(
      Effect.map((info) => info.type === "File"),
      Effect.orElseSucceed(() => false),
    );
    if (!regular) continue;
    const contents = yield* fileSystem
      .readFileString(filePath)
      .pipe(Effect.orElseSucceed(() => null));
    if (contents !== null) return parseT3ProjectFile(contents);
  }
  return null;
});
