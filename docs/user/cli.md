# CLI reference (`npie`)

The `npie` command runs and manages Npie servers, background services, remote access, threads, workflows, and diagnostics. Run `npie --help` or `npie <command> --help` for full flags.

See [Install Npie](./install.md#command-line) for installation (run `scripts/install.sh` or `scripts/install.ps1` from a release, or build from source).

## Running and connecting

| Command                      | Description                                                                                                                        |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `npie [path]` / `npie start` | Start a foreground server and open the web app (optionally in a project directory).                                                |
| `npie serve`                 | Start the server without opening a browser (`--lan`, `--tailscale-serve`, `--host`, `--port`, `--base-dir`).                       |
| `npie app [path]`            | Open a directory as a project/thread in the running desktop app.                                                                   |
| `npie up`                    | Interactive setup for remote access (Npie Connect and/or LAN) plus background service (`--connect`, `--lan`, `--no-lan`, `--yes`). |
| `npie connect`               | Manage Npie Connect (`npie connect`, `status`, `login`, `logout`, `link`, `unlink`).                                               |
| `npie status`                | Show how other devices can reach this host (`--json`).                                                                             |
| `npie pair`                  | Generate a one-time pairing URL / QR code (`--tailscale`, `--scope <scope>`).                                                      |

## Background service and updates

| Command                           | Description                                                                                                                                         |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npie service`                    | Manage the background service (`install`, `status`, `restart`, `uninstall`, `protect [--undo]`). See [Background service](./background-service.md). |
| `npie update [version]`           | Update `npie` and the service (`--channel nightly`, `--allow-downgrade`, `--yes`).                                                                  |
| `npie install` / `npie uninstall` | Install or remove the `npie` launcher and background service (keeps `~/.npie/userdata`).                                                            |

## Threads, projects, and workflows

| Command         | Description                                                                                                                                                                                                   |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npie thread`   | Script threads on the host (`start`, `send`, `show`, `list`; supports `--wait`, `--json`, `--worktree`, `--provider`, `--model`, `--option`). See [Host scripts](./outside-agents.md#host-scripts-t3-thread). |
| `npie project`  | Manage projects on the host (e.g. `npie project add <path> --track <folder>`).                                                                                                                                |
| `npie workflow` | Start and steer durable workflows (`start`, `list`, `show`, `resume`, `cancel`, `questions`, `signal`, `withdraw`, `hooks`, `store`). See [Workflows](./workflows.md).                                        |

## Environments, auth, themes, and policy

| Command            | Description                                                                                                                                              |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npie environment` | Link or manage peer environments (`npie environment link <addr> --pairing-code <code> --access <mode>`, `--from <file>`).                                |
| `npie auth`        | Manage pairing codes, sessions, and Npie Connect device approvals (`pairing create`, `session list/revoke/issue`, `connect-device list/approve/revoke`). |
| `npie theme`       | Manage server-published themes (`set <id>`, `clear`, `show`). See [Appearance](./appearance.md#environment-themes).                                      |
| `npie policy`      | Validate, inspect, and generate MDM/GPO templates for [managed policies](./managed-policy.md) (`check`, `show`, `settings`, `templates`).                |

## Diagnostics and maintenance

| Command              | Description                                                                                                |
| -------------------- | ---------------------------------------------------------------------------------------------------------- |
| `npie doctor`        | Inspect database size and reclaim disk space (`--dry-run`, `--fix`).                                       |
| `npie browser setup` | One-time Linux host setup (AppArmor sandbox profile, libraries, fonts) for the headless preview browser.   |
| `npie trace summary` | Summarize local server trace latency and errors (`--since 30m`, `--limit 50`).                             |
| `npie triage`        | Launch Claude Code, Codex, or Antigravity in your terminal with the Npie triage playbook.                  |
| `npie feedback`      | Send or inspect agent feedback reports (`list [--json]`, `--kind`, `--subject`, `--expected`, `--actual`). |
