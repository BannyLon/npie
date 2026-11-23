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
  }>;
  openExternal: (url: string) => Promise<unknown>;
}): Promise<void> {
  try {
    const result = await bridge.checkCommunityRelease();
    if (result.status === "available") {
      toastManager.add(
        stackedThreadToast({
          type: "info",
          title: m(msg("Community release {version} is available"), {
            version: result.version ?? "",
          }),
          description: m(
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
          title: m(msg("You're on the newest community release")),
          description: m(msg("Nothing newer than {current} is published in {repository}."), {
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
