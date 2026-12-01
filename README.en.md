<p align="center">
  <img src="./.github/readme/logo.png" width="96" height="96" alt="Npie logo: an origami Nπ ligature with orange fold interiors above the NPIE wordmark" />
</p>

<h1 align="center">Npie</h1>

<p align="center"><b>Unofficial fork</b>: based on the T3 Code source, and not affiliated with, endorsed by, or approved by T3 Tools, Inc.</p>

<p align="center"><b>Security notice</b>: if you ran v0.1.0-npie.6, <a href="./docs/user/security-notice-npie6.md">check your data directory</a>.</p>

<p align="center"><b>The open-source control plane for coding agents.</b><br/>
Everything you already subscribe to, behind one interface.</p>

<p align="center">
  <a href="https://npie.net">Website</a> · <a href="./README.md">简体中文</a> · <a href="#quickstart">Quickstart</a> · <a href="./docs/user/README.md">Docs</a>
</p>

<p align="center">
  <img src="./.github/readme/hero.png" alt="Npie desktop: threads running in parallel on the left, a thread delegating to four subagents in the middle, changes and lineage panels on the right" />
</p>

---

## What this is

Npie does not train models and does not resell tokens. It is a **control plane**: the coding agents already installed and signed in on your machine — Claude Code, Codex, Cursor, Grok, Antigravity, OpenCode, Kiro, and more — driven through one surface.

So you can start a task at your desk, approve the next step from your phone in the kitchen, hand the part Claude cannot finish to Codex, and run four threads in separate worktrees without them stepping on each other.

Your code, prompts, and keys stay on your machine. The Npie server runs locally; desktop, browser, and phone are just clients connected to it.

## What you get

**Ten agents, one entry point**

Codex, Claude Code, Cursor, Grok Build, fx, OpenCode, Google Antigravity, Kiro, Pi, Muse Code, and any agent reachable through the ACP registry (GitHub Copilot and others). Switch models mid-thread, or let one agent hand a task to another.

**Desktop, web, phone — the same live threads**

The server runs on the machine that holds your code. All three clients see the same threads: start a task on your laptop, watch progress and approve it from your phone. This fork publishes no App Store client—build the mobile app yourself from [`apps/mobile`](./docs/user/install.md#mobile-app).

**A workspace per task**

A thread runs in the project's main checkout, or in a new Git worktree with its own branch and directory. Four agents working in parallel without collisions follows from that design.

**Git built in**

See what changed and how it differs from main, right next to the conversation. Commit, push, open a PR, read review, work an issue — without switching apps. GitHub, GitLab, Bitbucket, Azure DevOps, Forgejo/Gitea, GitCafe, and Cursor Origin; issues also cover Linear.

**Permissions per thread**

Four levels: **Supervised** (asks before each step), **Auto-accept edits** (file edits go through), **Auto** (the agent self-reviews), **Full access** (no interruptions). Set per thread, so you never have to open everything up globally.

**Remote access, encryptable end to end**

LAN, Tailscale, and SSH port forwarding all work. Two independent switches: **private transports only** accepts just loopback and Tailscale, refusing tunnels, proxies, and plain LAN; **end-to-end encryption** encrypts the session itself (Ed25519 identity, XChaCha20-Poly1305), and clients pin and verify the server fingerprint, disconnecting when it changes. Use either on its own.

**A toolbox beside the thread**

A built-in terminal (a real PTY that keeps history across reconnects), a browser your agents can drive, an iOS/Android emulator panel, voice input, window snapshots (desktop only), scheduled tasks, multi-stage workflows, cross-thread memory, and subagent delegation.

Optional features such as workflows, prompt suggestions, and fast worktree checkout ship off by default; turn them on under **Settings → Early access**.

**Ten languages**

简体中文, English, Deutsch, Español, Français, 日本語, 한국어, Português, Русский, Svenska.

**No data leaves by default**

Telemetry is off by default and only works once you point it at an endpoint yourself. No usage data is sent to the authors of this project.

That is not "no network requests": the first run pulls dependencies and source from npm and GitHub, the app checks for updates (read-only), and rendering Markdown can load remote images its author points at. See [network calls](./docs/user/network-calls.md).

## Quickstart

Requires **Node.js 24.10+**.

One command:

```bash
npx @npie/cli@latest
```

The first run fetches the source, installs dependencies, and builds the server; that takes a few
minutes and is reused afterwards. The checkout lives in `~/.npie-cli/source/<version>`; set
`NPIE_HOME` to move it.

Open the address the terminal prints and finish pairing.

Then install **at least one agent** and sign in. With Claude Code:

```bash
claude auth login
```

Install and sign-in steps for every other agent are in [Provider setup](./docs/user/install.md#providers).

### Run from source

To change code or contribute:

```bash
git clone https://github.com/BannyLon/npie
cd npie
vp i          # install dependencies
vp run dev    # start the server and the web UI
```

### Desktop app

```bash
vp run build:desktop
```

The build lands in `apps/desktop/dist-electron`. Prebuilt installers need code-signing
certificates, so none are published yet.

> Npie ships no model quota. Bring your own subscription or API key.

## Common tasks

| I want to…                          | Do this                                                                                                                                                                                                                                 |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Approve the next step from my phone | Run `npx @npie/cli@latest serve --lan` on the server, then `npx @npie/cli@latest pair` in another terminal for a QR code (the mobile client must be built yourself, see below). To type `npie` directly, first run `npm i -g @npie/cli` |
| Make two agents collaborate         | Switch model mid-thread, or have one agent delegate                                                                                                                                                                                     |
| Run several tasks in parallel       | Choose **New worktree** per task, each gets its own branch                                                                                                                                                                              |
| Review a plan before any writes     | Set the thread to **Supervised**                                                                                                                                                                                                        |
| Change the interface language       | Settings → Appearance → Language                                                                                                                                                                                                        |
| Connect an external Claude/Cursor   | [Connect over MCP](./docs/user/outside-agents.md)                                                                                                                                                                                       |
| Continue from another computer      | [Remote access](./docs/user/remote-access.md)                                                                                                                                                                                           |

## Documentation

|                       |                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Getting started**   | [Install](./docs/user/install.md) · [Welcome page](./docs/user/welcome-page.md) · [FAQ](./docs/user/faq.md)                                                                                                                                                                                                                                                                                                                                                       |
| **Daily use**         | [Threads](./docs/user/thread-sidebar.md) · [Composer](./docs/user/composer.md) · [Permission modes](./docs/user/permission-modes.md) · [Diffs](./docs/user/diffs.md) · [Source control](./docs/user/source-control.md)                                                                                                                                                                                                                                            |
| **Tools**             | [Terminal](./docs/user/terminal.md) · [Browser](./docs/user/browser.md) · [Devices](./docs/user/devices.md) · [Voice](./docs/user/voice-input.md) · [SnapShots](./docs/user/snap-shot.md) · [Workflows](./docs/user/workflows.md)                                                                                                                                                                                                                                 |
| **Remote & security** | [Remote access](./docs/user/remote-access.md) · [Sharing & access](./docs/user/guest-links.md) · [Secrets](./docs/user/secrets.md) · [Managed policy](./docs/user/managed-policy.md)                                                                                                                                                                                                                                                                              |
| **Agents**            | [Codex](./docs/user/providers-codex.md) · [Claude](./docs/user/providers-claude.md) · [Cursor](./docs/user/cursor.md) · [Grok](./docs/user/providers-grok.md) · [Antigravity](./docs/user/providers-antigravity.md) · [OpenCode](./docs/user/providers-opencode.md) · [Kiro](./docs/user/providers-kiro.md) · [Pi](./docs/user/providers-pi.md) · [Muse](./docs/user/providers-muse.md) · [fx](./docs/user/providers-fx.md) · [ACP](./docs/user/providers-acp.md) |

Full index: [docs/README.md](./docs/README.md).

## About this repository

Npie is an open-source fork of [T3 Code](https://github.com/pingdotgg/t3code). This branch adds a rebrand, Chinese localization, end-to-end encryption with a transport policy, and assorted local changes. The architecture and the large majority of capabilities come from the T3 Code team.

- Upstream trademarks, name, and icons remain the property of T3 Tools, Inc.; this repository claims no rights to them
- This branch uses its own brand: 「嗯哌」 in Chinese, "Npie" in English
- Legal files ([LICENSE](./LICENSE), [TRADEMARK.md](./TRADEMARK.md), [SECURITY.md](./SECURITY.md)) keep the upstream facts

## Contributing

```bash
vp run check:changed   # run before committing
```

- Dev setup and scripts: [docs/operations/00_development.md](./docs/operations/00_development.md)
- Contribution policy: [CONTRIBUTING.md](./CONTRIBUTING.md)
- Report security issues privately, see [SECURITY.md](./SECURITY.md)

## License

Source code is [MIT licensed](./LICENSE). Trademarks and brand assets are not covered.
