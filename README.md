<p align="center">
  <img src="./.github/readme/logo.png" width="96" height="96" alt="嗯哌 Npie 标志：折纸风格的 Nπ 组合字，橙色内折，下方是 NPIE 字标" />
</p>

<h1 align="center">嗯哌 · Npie</h1>

<p align="center"><b>非官方分支</b>：本项目基于 T3 Code 源码修改，与 T3 Tools, Inc. 无关联，未获其认可或背书。</p>

<p align="center"><b>安全公告</b>：运行过 v0.1.0-npie.6 的用户请<a href="./docs/user/security-notice-npie6.md">检查数据目录</a>。</p>

<p align="center"><b>开源的 AI 编程智能体控制台。</b><br/>
把你在电脑上已经订阅的智能体，接进一个界面。</p>

<p align="center">
  <a href="https://npie.net">官网</a> · <a href="./README.en.md">English</a> · <a href="#快速开始">快速开始</a> · <a href="./docs/user/README.md">文档</a>
</p>

<p align="center">
  <img src="./.github/readme/hero.png" alt="Npie 桌面端：左侧是并行运行的会话列表，中间一个会话正在把任务分给 4 个子智能体，右侧是改动与谱系面板" />
</p>

---

## 这是什么

嗯哌不训练模型，也不转售 token。它是一层**控制面**：你机器上那些已经装好、已经登录的编程智能体——Claude Code、Codex、Cursor、Grok、Antigravity、OpenCode、Kiro 等等——由嗯哌统一驱动。

于是你可以：在电脑前开一个任务，走到厨房用手机批准下一步；让 Claude 把写不完的部分交给 Codex；同时开四个会话在各自独立的工作区里跑，互不踩脚。

代码、提示词、密钥都在你自己的机器上。嗯哌的服务端跑在本机，桌面端、浏览器、手机都只是连上去的客户端。

## 能做什么

**十种智能体，一个入口**

Codex、Claude Code、Cursor、Grok Build、fx、OpenCode、Google Antigravity、Kiro、Pi、Muse Code，以及通过 ACP 注册表接入的任意智能体（GitHub Copilot 等）。会话进行到一半可以换模型，也可以让一个智能体把任务转交给另一个。

**桌面、网页、手机，同一个现场**

服务端跑在放代码的那台机器上，三端连的是同一批会话。电脑上开的任务，手机上能看到进度、能批准、能继续说话。本分支不发布应用商店客户端，手机端需按 [`apps/mobile`](./docs/user/install.md#mobile-app) 自行编译。

**每个任务一个独立工作区**

会话可以跑在项目主目录，也可以开一个新的 Git worktree——独立分支、独立目录。四个智能体并行干活而不会互相覆盖，是这套设计的直接结果。

**Git 长在里面**

改了什么、谁改的、和主干的差异，都在会话旁边。提交、推送、开 PR、看 review、处理 issue，不用切出去。支持 GitHub、GitLab、Bitbucket、Azure DevOps、Forgejo/Gitea、GitCafe、Cursor Origin；issue 另支持 Linear。

**权限由你按会话调**

四档：**需审批**（每步问你）、**自动接受编辑**（文件改动放行）、**自动**（由智能体自审）、**完全访问**（不打断）。每个会话单独设，不必全局放开。

**远程连接，端到端可加密**

局域网、Tailscale、SSH 端口转发都支持。两个独立开关：**仅限私有传输**只接受本机与 Tailscale 的连接，隧道、代理、明文局域网一律拒绝；**端到端加密**则对会话本身做应用层加密（Ed25519 身份 + XChaCha20-Poly1305），客户端会固定并校验服务端指纹，指纹变了就断开。两者可以分开用。

**会话旁边的工具箱**

内置终端（真 PTY，重连保留历史）、可被智能体操作的浏览器、iOS/Android 模拟器面板、语音输入、窗口快照（仅桌面端）、定时任务、多阶段工作流、跨会话记忆、子智能体委派。

其中工作流、提示词建议、快速 worktree 检出等可选功能默认关闭，在**设置 → 早期功能**里打开。

**十种界面语言**

简体中文、English、Deutsch、Español、Français、日本語、한국어、Português、Русский、Svenska。

**默认不外发数据**

遥测默认关闭，且必须由你显式配置上报地址才会工作。没有任何使用数据被发往本项目作者。

这不是"零网络请求"：首次启动会从 npm 与 GitHub 拉取依赖和源码，运行中会检查更新（只读），
渲染 Markdown 时可能加载作者指定的远程图片。详见[网络请求说明](./docs/user/network-calls.md)。

## 快速开始

需要 **Node.js 24.10+**。

一条命令启动：

```bash
npx @npie/cli@latest
```

首次运行会拉取源码、安装依赖并构建服务端，需要几分钟；之后直接复用。源码放在 `~/.npie-cli/source/<version>`，可用 `NPIE_HOME` 改位置。

启动后打开终端给出的地址，按引导完成配对。

然后**至少装一个智能体**并登录。以 Claude Code 为例：

```bash
claude auth login
```

其余智能体见 [Provider 配置](./docs/user/install.md#providers)。

### 从源码运行

想改代码或参与开发：

```bash
git clone https://github.com/BannyLon/npie
cd npie
vp i          # 安装依赖
vp run dev    # 启动服务端与 Web 界面
```

### 桌面应用

```bash
vp run build:desktop
```

产物在 `apps/desktop/dist-electron`。预编译安装包还需要代码签名证书，暂未提供。

> 嗯哌不附带任何模型的额度。你需要自备订阅或 API Key。

## 常用操作

| 场景                          | 做法                                                                                                                                                                                        |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 手机上批准下一步              | 在服务端运行 `npx @npie/cli@latest serve --lan`，另开一个终端运行 `npx @npie/cli@latest pair` 出配对码，手机扫码（客户端需自行编译，见下方）。想直接敲 `npie` 命令，先 `npm i -g @npie/cli` |
| 让两个智能体协作              | 会话中切换模型，或让一个智能体派子任务                                                                                                                                                      |
| 并行跑多个任务                | 每个任务选「新建工作区」，各用独立分支                                                                                                                                                      |
| 只读不写，先看方案            | 权限设为「需审批」                                                                                                                                                                          |
| 换语言                        | 设置 → 外观 → 语言                                                                                                                                                                          |
| 用外部的 Claude/Cursor 连进来 | [通过 MCP 接入](./docs/user/outside-agents.md)                                                                                                                                              |
| 在别的电脑上继续              | [远程访问](./docs/user/remote-access.md)                                                                                                                                                    |

## 文档

|                |                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **上手**       | [安装](./docs/user/install.md) · [欢迎页](./docs/user/welcome-page.md) · [常见问题](./docs/user/faq.md)                                                                                                                                                                                                                                                                                                                                                           |
| **日常**       | [会话](./docs/user/thread-sidebar.md) · [输入与上下文](./docs/user/composer.md) · [权限模式](./docs/user/permission-modes.md) · [差异与工作区](./docs/user/diffs.md) · [源代码管理](./docs/user/source-control.md)                                                                                                                                                                                                                                                |
| **工具**       | [终端](./docs/user/terminal.md) · [浏览器](./docs/user/browser.md) · [设备](./docs/user/devices.md) · [语音](./docs/user/voice-input.md) · [快照](./docs/user/snap-shot.md) · [定时任务](./docs/user/workflows.md#triggers) · [工作流](./docs/user/workflows.md)                                                                                                                                                                                                  |
| **远程与安全** | [远程访问](./docs/user/remote-access.md) · [共享与访问](./docs/user/guest-links.md) · [密钥](./docs/user/secrets.md) · [托管策略](./docs/user/managed-policy.md)                                                                                                                                                                                                                                                                                                  |
| **智能体**     | [Codex](./docs/user/providers-codex.md) · [Claude](./docs/user/providers-claude.md) · [Cursor](./docs/user/cursor.md) · [Grok](./docs/user/providers-grok.md) · [Antigravity](./docs/user/providers-antigravity.md) · [OpenCode](./docs/user/providers-opencode.md) · [Kiro](./docs/user/providers-kiro.md) · [Pi](./docs/user/providers-pi.md) · [Muse](./docs/user/providers-muse.md) · [fx](./docs/user/providers-fx.md) · [ACP](./docs/user/providers-acp.md) |

完整索引见 [docs/README.md](./docs/README.md)。

## 关于这个仓库

嗯哌是 [T3 Code](https://github.com/pingdotgg/t3code) 的开源分支（fork），在其基础上做了品牌重构、中文化、端到端加密与传输策略、以及若干本地化改动。上游的架构与绝大部分能力来自 T3 Code 团队。

- 上游项目的商标、名称、图标仍归 T3 Tools, Inc. 所有，本仓库不主张任何相关权利
- 本分支使用自己的品牌：中文「嗯哌」、英文「Npie」
- 法律文件（[LICENSE](./LICENSE)、[TRADEMARK.md](./TRADEMARK.md)、[SECURITY.md](./SECURITY.md)）保留上游事实

## 参与

```bash
vp run check:changed   # 提交前跑这个
```

- 开发环境与脚本：[docs/operations/00_development.md](./docs/operations/00_development.md)
- 贡献规范：[CONTRIBUTING.md](./CONTRIBUTING.md)
- 安全问题请勿公开提交，见 [SECURITY.md](./SECURITY.md)

## 许可

源代码采用 [MIT 许可](./LICENSE)。商标与品牌资产不在授权范围内。
