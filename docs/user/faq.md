# FAQ

## Is Npie a harness?

No. A harness turns an LLM into an agent (tools, execution loop, and results)—like Claude Code's Agent SDK or Codex App Server. Npie drives those harnesses through one fast interface; it does not work without at least one installed agent.

Bring your own: Claude Code, Codex, Cursor, Grok Build, OpenCode, Google Antigravity, Kiro, Pi, Muse Code, fx, or any [ACP agent](./providers-acp.md). See [Provider setup](./install.md#providers). (Longer read: [What is a harness?](https://github.com/pingdotgg/t3code/blob/main/docs/user/faq.md))

## Why use Npie instead of Claude Code or the Codex app?

- **Bring your own subscription**: Use Claude, Codex, and every other agent you already have installed in one place.
- **Remote-first**: Run `npie up` on any box and drive it from anywhere.
- **Remote mobile control**: Approve steps, review PRs, and steer threads from a mobile client you build from `apps/mobile` (no App Store build is published for this fork).
- **Open source (MIT)**: Fork the source code under your own branding if you ever want something different.

## Can I use Npie with my Claude Code subscription?

Yes.

## How much does Npie cost?

Nothing. You pay your own model/agent providers. Use LAN, Tailscale, or your own relay for remote access. This fork does not operate a Connect service or paid tiers.

## Can I fork or redistribute Npie?

Yes, for the source code. The [MIT License](../../LICENSE) covers source code only—not the upstream T3 Tools, Inc. trademarks, name, wordmark, logos, or icons. Npie is an unofficial fork: it is not affiliated with, endorsed by, or maintained by T3 Tools, Inc. See [TRADEMARK.md](../../TRADEMARK.md).

## Can I connect more than 3 machines with Npie Connect?

Paid Npie Chat tiers are an upstream T3 service, not part of this fork. For remote access here, use LAN, Tailscale, or relay infrastructure you operate yourself; there are no account machine limits.

## Why is my Claude 5-hour limit draining so fast?

Claude in Npie uses your Claude Code subscription directly. If you see a faster drain than expected, check the same limit in Claude Code itself and [update Npie](./updating.md) on the machine running your agents.

## How do I use Npie remotely?

Your agents run wherever the Npie server runs (desktop, server, or VPS). Run `npx @npie/cli@latest` then `npie up` on that machine and connect over LAN, Tailscale, SSH port forwarding, or [the local web app](http://localhost:3773). See [Remote access](./remote-access.md).

## How do I use Npie on my phone?

This fork does not publish an App Store or Google Play client. Build the iOS or Android client from `apps/mobile` yourself, then connect it to your computer with a pairing link over LAN, Tailscale, or your own relay. The phone is a remote control—your host computer runs the agents and must stay on. See [Mobile app](./install.md#mobile-app) and [Remote access](./remote-access.md).

## Why does my remote connection keep disconnecting?

Open **Settings → Environments**, select the machine, and choose **Details**—the first failed check identifies the cause. See [Connection troubleshooting](./t3-connect-troubleshooting.md). Tailscale also works great as a direct fallback.

## Will I get banned for using my subscription?

No. Npie stays within the TOS of Claude Code, Codex, Google Antigravity, Grok Build, Cursor, and official ACP bindings.

## Can I add a bunch of accounts for one provider?

Npie intentionally does not include an automatic multi-account switcher to avoid risking provider TOS bans. Adding a separate work/personal account is supported ([Codex](./providers-codex.md#use-multiple-accounts), [Claude](./providers-claude.md#multiple-accounts-and-presets)). For larger pools managed externally (e.g. via [CLIProxyAPI](https://github.com/router-for-me/CLIProxyAPI)), Npie can display pooled limits under Usage ([Connect a hub](./usage.md#connect-a-cliproxyapi-hub)).

## Can I use an API key or OpenRouter instead of a subscription?

Yes. Add another provider instance in **Settings → Providers** with its own environment variables and endpoint (your subscription setup stays untouched). See [OpenRouter for Claude](./providers-claude.md#openrouter-and-local-routers) and [Providers](./install.md#providers).

## Does Npie support local models?

No. Npie focuses on frontier coding agents.

## Does my code go to Npie servers?

No. Code and prompts go directly from your machine to your chosen provider. For remote access, use LAN, Tailscale, or relay infrastructure you operate yourself.

Product usage reporting is **off by default** in this fork: it requires you to set both `T3CODE_TELEMETRY_HOST` and `T3CODE_TELEMETRY_KEY` to your own endpoint before anything is sent. See [Product usage data](./telemetry.md).

## Worktrees are eating my disk. How do I clean them up?

Enable automatic cleanup or run **Delete now** in **Settings → Worktrees → Cleanup**. See [Storage cleanup](./project-settings.md#storage-cleanup).

## Is there voice input?

Yes—on-device speech on iOS, Android, and macOS 26+ desktop, or via a paired environment on web/desktop/mobile. See [Voice input](./voice-input.md).

## Does it work on Windows, Mac, and Linux?

Yes, all three (desktop app and CLI). Note: there is no standalone `npie` binary for Intel Macs (use the desktop app there), and Windows users can also run agents inside WSL. See [Install](./install.md).

## Why is my provider not showing up?

Usually the provider CLI is not installed, not signed in, or not on the `PATH` of the **server machine** (especially with version managers). Authenticate on the server machine first (e.g. `codex login` or `claude auth login`) and set **Binary path** in **Settings → Providers** if needed.
