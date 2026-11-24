import { msg } from "gt-react";

import { m } from "~/i18n/messages";
import { toastManager } from "./ui/toast";
import { stackedThreadToast } from "./ui/toastHelpers";

/**
 * The app-level "check for updates" action of a source build: ask the community GitHub releases,
 * report the answer, and open the release page. Nothing is downloaded or installed here, so the
 * same action serves the settings row, the sidebar pill and the macOS menu.
 *
 * Both entry points share this so the wording and the behaviour cannot drift apart.
 */
export async function runCommunityReleaseCheck(bridge: {
  checkCommunityRelease: () => Promise<{
    status: "available" | "current" | "failed";
    currentVersion: string;
    repository: string;
    version?: string | undefined;
    url?: string | undefined;
    message?: string | undefined;
    mainHead?:
      | { readonly sha: string; readonly committedAt: string; readonly title: string }
      | undefined;
    mainAhead?: boolean | undefined;
    localCommit?: string | undefined;
  }>;
  openExternal: (url: string) => Promise<unknown>;
}): Promise<void> {
  try {
    const result = await bridge.checkCommunityRelease();
    const head = result.mainHead;
    if (result.status === "available") {
      // A source build moves by pulling `main`, so name the commit rather than a release tag.
      const branchMoved = head !== undefined && result.mainAhead !== false;
      toastManager.add(
        stackedThreadToast({
          type: "info",
          title: branchMoved
            ? m(msg("Upstream main has newer commits"))
            : m(msg("Community release {version} is available"), {
                version: result.version ?? "",
              }),
          description: branchMoved
            ? m(
                msg(
                  "Newest on {branch}: {title}. Run git pull in your checkout to update; this build never overwrites your local changes.",
                ),
                { branch: head.sha, title: head.title },
              )
            : m(
                msg(
                  "You're running {current}. The release page opens in your browser; installing stays manual.",
                ),
                { current: result.currentVersion },
              ),
        }),
      );
      if (result.url) await bridge.openExternal(result.url);
      return;
    }
    if (result.status === "current") {
      toastManager.add(
        stackedThreadToast({
          type: "success",
          title: head
            ? m(msg("Your checkout is on the newest commit"))
            : m(msg("You're on the newest community release")),
          description: head
            ? m(msg("{branch} matches this build at {sha}."), {
                branch: head.sha,
                sha: result.localCommit ?? head.sha,
              })
            : m(msg("Nothing newer than {current} is published in {repository}."), {
                current: result.currentVersion,
                repository: result.repository,
              }),
        }),
      );
      return;
    }
    toastManager.add(
      stackedThreadToast({
        type: "error",
        title: m(msg("Could not check for updates")),
        description: result.message ?? result.repository,
      }),
    );
  } catch (error: unknown) {
    toastManager.add(
      stackedThreadToast({
        type: "error",
        title: m(msg("Could not check for updates")),
        description: error instanceof Error ? error.message : m(msg("Update check failed.")),
      }),
    );
  }
}
