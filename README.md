<p align="center">
  <img src="./assets/prod/black-macos-1024.png" width="80" height="80" alt="Npie logo" />
</p>

<h1 align="center">嗯哌 · Npie</h1>

<p align="center">
  <a href="#中文">中文</a> · <a href="#english">English</a>
</p>

---

<a name="中文"></a>

## 嗯哌

**嗯哌（Npie）是一个开源的 AI 编程智能体控制台。** 它把你电脑上订阅的各种 AI 编程助手——Claude Code、Codex、Cursor、OpenCode、Grok、Antigravity、Kiro 等等——统一接入一个快速的界面里。

你可以在电脑前开启一个任务，然后用手机批准下一步；可以让 Claude 把任务交给 Codex；也可以让多个智能体在不同的工作区（worktree）里并行工作，互不干扰。

### 主要特点

- **用你自己的订阅。** 嗯哌不转售 token，它驱动的是你已经登录好的智能体。
- **所有智能体在一个地方。** 对话中途切换模型，让不同智能体互相协作。
- **桌面、网页、手机三端。** 一个服务端，所有客户端看到相同的会话。提供 iOS 和 Android 应用。
- **远程可用。** 智能体运行在你的机器上，通过局域网、Tailscale 或自建隧道连接。
- **内置 Git。** 每个会话可以在独立的工作区里工作，看差异、提交、推送、开 PR 一步完成。
- **性能优先。** 性能是特性，掉帧视为 bug。
- **完全开源。** 源码采用 MIT 许可。

### 从源码运行

这是源码部署方式，适合想自己掌控数据的用户。

```bash
# 克隆仓库
git clone https://github.com/BannyLon/npie
cd t3code

# 安装依赖并启动
vp i
vp run dev
```

更完整的说明见 [开发文档](./docs/operations/00_development.md)。

### 连接到智能体

嗯哌需要至少一个已安装并登录的智能体。例如安装 [Claude Code](https://claude.com/product/claude-code) 后运行 `claude auth login`，或安装 Codex CLI 后运行 `codex login`。

各智能体的配置步骤见 [Provider 文档](./docs/user/install.md#providers)。

### 文档

- [安装与首次运行](./docs/user/install.md)
- [从手机或其它设备远程访问](./docs/user/remote-access.md)
- [权限模式](./docs/user/permission-modes.md)
- [源代码管理](./docs/user/source-control.md)
- [通过 MCP 连接外部智能体](./docs/user/outside-agents.md)
- [常见问题](./docs/user/faq.md)

全部文档见 [docs/README.md](./docs/README.md)。

### 许可

源码采用 [MIT 许可](./LICENSE)。

---

<a name="english"></a>

## Npie

**Npie is an open-source control plane for coding agents.** It brings the AI coding assistants you already subscribe to — Claude Code, Codex, Cursor, OpenCode, Grok, Antigravity, Kiro, and more — into one fast interface.

Start a thread at your desk and approve the next step from your phone. Switch models mid-thread, hand a task from Claude to Codex, or run several agents in parallel worktrees.

### What you get

- **Your subscriptions.** Npie does not resell tokens. It drives the agents you are already signed in to.
- **Every agent in one place.** Change models in the middle of a thread. Let one agent hand a task to another.
- **Desktop, web, and phone.** One server, and every client shows the same threads.
- **Remote ready.** Agents run on your machine; connect over your local network, Tailscale, or your own tunnel.
- **Git built in.** Each thread can work in its own worktree. Review the diff, then commit, push, and open a pull request in one place.
- **Fast.** Performance is a feature here — a dropped frame is a bug.
- **Open.** The source code is MIT licensed.

### Run from source

```bash
git clone <your-repository-url>
cd t3code

vp i
vp run dev
```

See the [development runbook](./docs/operations/00_development.md) for the full setup.

### Connect an agent

Npie needs at least one installed and signed-in agent. For example, install [Claude Code](https://claude.com/product/claude-code) and run `claude auth login`, or install Codex CLI and run `codex login`.

See [Provider setup](./docs/user/install.md#providers) for each agent.

### Documentation

- [Install and first run](./docs/user/install.md)
- [Remote access](./docs/user/remote-access.md)
- [Permission modes](./docs/user/permission-modes.md)
- [Source control](./docs/user/source-control.md)
- [Connect outside agents over MCP](./docs/user/outside-agents.md)
- [FAQ](./docs/user/faq.md)

Full list: [docs/README.md](./docs/README.md).

### License

Source code is licensed under the [MIT License](./LICENSE).
