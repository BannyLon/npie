# Updating Npie

Npie clients and servers can run on different machines and must share a compatible orchestration protocol. When a server or provider is behind, the sidebar update button and **Settings → Environments** handle updates.

> **This fork publishes source archives only.** There is no prebuilt server or desktop artifact to
> download, so the built-in "update the server binary" path below cannot run here. Update a source
> deployment by pulling the new tag and rebuilding, or use the `npie-safe-update` skill. The
> Stable/Nightly channel switch, `npie update`, and the Nix/AUR rows describe the upstream release
> channels and do not apply until this fork ships binaries.

## Update everything at once

Click the **Update** button at the bottom of the sidebar (web or desktop) to update outdated providers, behind servers, and the desktop app in one step.

- Hover to preview what will update; click while running to view per-machine progress or retry failures.
- Confirmation dialogs show which machines are skipped (offline or manual-only) and how many active threads will pause/resume.
- Choose **Later** on the desktop restart countdown to restart when ready.

## Switch between Stable and Nightly

In the desktop app, change **Settings → About → Update track** to switch connected machines together.

- Moving a background service to an older Stable release requires running `npie update --channel stable --allow-downgrade` on that host.
- A switch is blocked if the machine's database has schema changes the target track doesn't support yet. macOS desktop apps must switch on that Mac.

## Continue threads after restarts

**Settings → Maintenance → Continue threads after restarts** is enabled by default. After an update, crash, or reboot (once Npie starts again), supported active threads automatically resume—and threads waiting on subagents or monitors are woken and notified that background work stopped.

- Threads waiting for your approval/answer/secret—or archived, snoozed, or settled—are not auto-resumed.
- After 3 consecutive crash recoveries of an unfinished turn, the thread waits for your next message.
- Updating from V1? Read [Threads from older Npie versions](./thread-migration.md).

## Update a connected server manually

| Situation                           | Action                                                                                                    |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Background service / desktop server | Click **Update server** in **Settings → Environments** (desktop hosts relaunch automatically).            |
| Installed `npie` CLI                | Run `npie update <version>` on the host (then `npie service restart` if you declined the restart prompt). |
| `npx` server                        | Stop the server and relaunch with `npx @npie/cli@<version>` and your usual flags.                         |
| Source checkout (this fork)         | Use the `npie-safe-update` skill; do not `git merge` upstream into `main`.                                |
| Package manager (Nix, AUR)          | Update via your package manager.                                                                          |

Each server checks npm/Homebrew/pnpm using its own local registry and proxy settings.

## Update providers

Open **Settings → Providers** and click **Update now** on individual providers or **Update all** across connected environments. Running chats keep using their current CLI until they end; new sessions and model catalogs refresh automatically. (Provider update checks in **Settings → Maintenance** must be enabled to fetch model catalog updates.)

## Mobile updates

- Update connected environments and providers from **Settings → Environments** on mobile.
- This fork publishes no App Store / Google Play build. Rebuild the mobile client from `apps/mobile` when you update the server; store-listed T3 Code apps connect to upstream T3 services, not your Npie server.

## Sync with upstream T3 Code

This fork keeps two branches: `main` is a snapshot of the release history, while `npie` carries the full upstream history. Never `git merge` upstream into `main`—the two histories have no common ancestor. The `npie-safe-update` skill (`.agents/skills/npie-safe-update/SKILL.md`) backs up, rebases upstream changes onto `npie`, resolves branding conflicts, runs the invariant checks, and snapshots the result back to `main` with `git read-tree`. Follow that skill for every upstream security fix.

## Troubleshooting

- **Version mismatch**: Update whichever side (app or server) the connection notice names.
- **Failed update**: Retry once; confirm you updated the host machine (not just the client) and that only one server owns the Npie home directory.
- **macOS Alpha → Beta**: Open `/Applications/Npie (Beta).app` manually and re-pin it to the Dock.
- **Desktop won't start**: Use the recovery window's **Update** button, install the linked last-working version, or **Copy details** for a bug report.
