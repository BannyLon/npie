import { msg } from "gt-react";

import { m } from "~/i18n/messages";
import { toastManager } from "./ui/toast";
import { stackedThreadToast } from "./ui/toastHelpers";

/**
 * The app-level "check for updates" action of a source build: compare this checkout against the
 * upstream main branch, report the answer, and open the commit list. Nothing is downloaded or
 * installed here, so the same action serves the settings row, the sidebar pill and the macOS menu.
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
    upstreamWork?:
      | {
          readonly features: number;
          readonly fixes: number;
          readonly other: number;
          readonly featureTitles: ReadonlyArray<string>;
        }
      | undefined;
    recommendation?: "update-now" | "optional" | "current" | undefined;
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
            ? result.recommendation === "update-now"
              ? m(msg("Worth updating: new features are waiting"))
              : m(msg("Nothing here needs you yet: upstream is only fixing bugs"))
            : m(msg("Community release {version} is available"), {
                version: result.version ?? "",
              }),
          description: branchMoved
            ? (() => {
                const work = result.upstreamWork;
                const counts =
                  work === undefined
                    ? null
                    : m(
                        msg(
                          "{features, plural, =0 {no new features} one {# new feature} other {# new features}} · {fixes, plural, =0 {no fixes} one {# fix} other {# fixes}}",
                        ),
                        { features: String(work.features), fixes: String(work.fixes) },
                      );
                const newest = work?.featureTitles[0] ?? head.title;
                return counts === null
                  ? newest
                  : `${counts}\n${newest}\n${m(
                      msg(
                        "Run git pull when you choose to; this build never overwrites your local changes.",
                      ),
                    )}`;
              })()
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
      // A published release is the authoritative answer; only fall back to branch wording when
      // no release tag was available and the check had to read main.
      const releaseTag = result.mainHead === undefined ? result.version : undefined;
      toastManager.add(
        stackedThreadToast({
          type: "success",
          title: releaseTag
            ? m(msg("You're on the newest community release {version}"), {
                version: releaseTag,
              })
            : head
              ? m(msg("Your checkout already includes the newest upstream commit"))
              : m(msg("You're on the newest community release")),
          description: releaseTag
            ? m(msg("Nothing newer than {version} is published in {repository}."), {
                version: releaseTag,
                repository: result.repository,
              })
            : head
              ? m(msg("Upstream main is at {sha}, already included in this checkout."), {
                  sha: head.sha,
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
