# 嗯哌 / Npie 功能清单（严格基于仓库事实）

> 用途：宣传网站文案的唯一事实来源。每条都带文件路径 + 原文片段，无证据的不收录。
> 仓库：`/Users/habhy/Sites/t3code`（branch `main`，HEAD `4e426be0d8`，版本 `0.1.0-npie.5`）
> 取证日期：2026-11-29
> 取证方法：`read` / `grep` 逐条查证 `README.md`、`README.en.md`、`docs/README.md`、`docs/user/*.md`（60 篇）、`packages/contracts/src/*`、`apps/{server,web,mobile,desktop}/src`、`packages/*`。

## 分级与状态口径

| 分级      | 含义                                                               |
| --------- | ------------------------------------------------------------------ |
| **CORE**  | 基础必讲。缺了就不成其为这个产品，落地页首屏与「它能做什么」主体。 |
| **DIFF**  | 高级 / 差异化。值得单独一屏或一段展开，是相对同类产品的实质差异。  |
| **NICHE** | 小众、beta 或实验性。可放「还有这些」列表，不宜放首屏。            |

| 状态标签                    | 判定依据                                                                                                                                                                                                                          |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 默认开启                    | `packages/contracts/src/settings.ts` 中该键 `withDecodingDefault(Effect.succeed(true))`，或无开关                                                                                                                                 |
| 需在「设置 → 早期功能」开启 | `apps/web/src/components/settings/LabsSettingsPanel.tsx` 中列出的开关（UI 名 `Early access`，中文「早期功能」，见 `settingsSearch.ts:130` 与 `apps/web/src/i18n/translations/zh.json:11976`（`"23a102068e172266": "早期功能"`）） |
| 默认关闭（需手动打开）      | 有开关但默认 `false`，且在非「早期功能」页                                                                                                                                                                                        |
| 仅桌面端 / 仅移动端         | 实现只在对应客户端的 `src` 下，或文档明写                                                                                                                                                                                         |
| 需自备订阅                  | 文档明写需要付费计划 / API Key                                                                                                                                                                                                    |

**统计：共 61 条 —— CORE 18、DIFF 24、NICHE 19。**（详细见文末统计表）

**目录**

1. [CORE（18 条）](#一core18-条基础必讲)
2. [DIFF（24 条）](#二diff24-条值得单独一屏)
3. [NICHE（19 条）](#三niche19-条小众--beta--实验)
4. [不能对外宣称的东西](#四不能对外宣称的东西)
5. [可以用于信任背书的事实](#五可以用于信任背书的事实)
6. [口径与遗留](#六附口径与遗留)

---

# 一、CORE（18 条，基础必讲）

## F01 · 控制面：不训练模型、不转售 token

- **说明**：嗯哌不做模型，只把你机器上已装好、已登录的编程智能体接进一个界面统一驱动。
- **证据**：`README.md:22` —「嗯哌不训练模型，也不转售 token。它是一层**控制面**：你机器上那些已经装好、已经登录的编程智能体……由嗯哌统一驱动。」
  `docs/user/README.md:12` —「Npie is not a harness: It drives the agent harnesses you already have—Claude Code, Codex, Cursor, Grok Build, Google Antigravity, OpenCode, Kiro, Pi, Muse Code, fx, or any ACP agent.」
- **分级**：CORE ｜ **状态**：默认开启（产品定位，无需开关）

## F02 · 十种内置智能体 + ACP 注册表任意智能体

- **说明**：内置 10 个 provider 驱动，另可通过 ACP Registry 接入任意符合规范的智能体（GitHub Copilot 等）；同一会话可中途换模型、也可让一个智能体把任务交给另一个。
- **证据**：`apps/server/src/provider/builtInDrivers.ts:33-45` — `BUILT_IN_DRIVERS` 依次为 `CodexDriver, ClaudeDriver, CursorDriver, GrokDriver, FxDriver, OpenCodeDriver, AntigravityDriver, KiroDriver, PiDriver, MuseDriver, AcpRegistryDriver`（10 个具体驱动 + 1 个 ACP 注册表驱动）。
  `README.md:32` —「Codex、Claude Code、Cursor、Grok Build、fx、OpenCode、Google Antigravity、Kiro、Pi、Muse Code，以及通过 ACP 注册表接入的任意智能体（GitHub Copilot 等）。会话进行到一半可以换模型，也可以让一个智能体把任务转交给另一个。」
- **分级**：CORE ｜ **状态**：默认开启；各 provider 需在该环境自行安装并登录（Muse Code 文档明写 disabled by default，见 F20 备注）

## F03 · 桌面 / 网页 / 手机，同一批会话

- **说明**：服务端跑在代码所在机器，三个客户端连的是同一批会话；电脑上开的任务，手机上能看到、能批准、能继续说话。
- **证据**：`README.md:34-36` —「服务端跑在放代码的那台机器上，三端连的是同一批会话。电脑上开的任务，手机上能看到进度、能批准、能继续说话。」
  `docs/internals/01_architecture.md:4-6` —「Npie keeps execution in the environment that owns the workspace. Web, desktop, and mobile clients control it over authenticated RPC.」
- **分级**：CORE ｜ **状态**：默认开启（移动端需自行构建，见 §三-3）

## F04 · 代码、提示词、密钥留在你自己的机器上

- **说明**：代码与提示词从你的机器直接发往你所选的 provider，不经过 Npie 服务器。
- **证据**：`docs/user/README.md:20` —「**Code stays on your machine**: Your code and prompts go directly from your host machine to your chosen provider—never through Npie servers.」
  `docs/user/faq.md:66-67` —「**Does my code go to Npie servers?** No. Code and prompts go directly from your machine to your chosen provider.」
- **分级**：CORE ｜ **状态**：默认开启

## F05 · Host / Client 架构：服务端在放代码的那台机器

- **说明**：一个 Npie 服务端跑在持有代码与 provider CLI 的机器（笔记本 / 工作站 / VPS），桌面、浏览器、手机都只是连上去的客户端；可同时连多台机器。
- **证据**：`docs/user/README.md:11` —「**Host (Environment) vs. Clients**: An Npie **server** runs on the machine that holds your code and provider CLIs……Your desktop app, browser, and phone are **clients** connected to one or more environments.」
  `docs/internals/01_architecture.md:10-13` — 服务端拥有 provider 进程、终端、Git、检查点、持久状态与项目文件；契约层是带类型的 wire 边界。
- **分级**：CORE ｜ **状态**：默认开启

## F06 · 每个任务一个独立工作区（主目录或 Git worktree）

- **说明**：会话可跑在项目主检出目录，也可选「新建工作区」开一个独立分支 + 独立目录的 Git worktree，多个智能体并行不互相覆盖。
- **证据**：`README.md:38-40` —「会话可以跑在项目主目录，也可以开一个新的 Git worktree——独立分支、独立目录。四个智能体并行干活而不会互相覆盖，是这套设计的直接结果。」
  `docs/user/thread-sidebar.md:3` —「Choose **New worktree** when a task needs its own Git branch and working directory; threads sharing a checkout share its branch, so Npie blocks branch switches while one is running.」
- **分级**：CORE ｜ **状态**：默认开启

## F07 · 会话（Thread）模型：暂存、归档、置顶、免项目草稿

- **说明**：一个任务一个会话；可 Settle（收起但可搜索）、Snooze（定时唤醒、期间继续跑）、Archive（移出侧栏与搜索）、Pin（置顶排序）；也可以不挂项目直接开草稿会话。
- **证据**：`docs/user/thread-sidebar.md:44-48`（Settle/Snooze/Archive 三行表格原文）。
  `docs/user/thread-sidebar.md:13` —「Threads don't require a project. Pick **No project** …… to start a scratch thread in `~/.t3/scratch/<date>-<slug>-<id>`.」
- **分级**：CORE ｜ **状态**：默认开启（自动结算 7 天无活动，可在设置改）

## F08 · 四档权限模式，按会话单独设

- **说明**：需审批 / 自动接受编辑 / 自动 / 完全访问，四档每会话独立，不必全局放开；默认档位是「完全访问」。
- **证据**：`docs/user/permission-modes.md:8-11` 四行表格；`packages/contracts/src/providerPolicy.ts:32` — `export const DEFAULT_RUNTIME_MODE: RuntimeMode = "full-access";`
  `docs/user/permission-modes.md:5` —「Configure the default for new threads in **Settings → Threads → New threads → Permissions** (default: **Full access**)」
- **分级**：CORE ｜ **状态**：默认开启（默认值 Full access）

## F09 · Git 长在里面：7 家代码托管 + Linear issue

- **说明**：不切出应用即可克隆/发布仓库、提交、推送、开 PR、看 review、处理 issue；支持 GitHub、GitLab、Bitbucket、Azure DevOps、Forgejo/Gitea、GitCafe、Cursor Origin（另有 TanStack Source 内测）。
- **证据**：`apps/server/src/sourceControl/sourceControlDefinitions.ts:15-23` — `BUILT_IN_SOURCE_CONTROL_DRIVER_LIST` = GitHub、CursorOrigin、GitLab、GitCafe、TanStackSource、Forgejo、Bitbucket、AzureDevOps（8 个，其中 TanStackSource 受 `FLAGGED_DRIVERS` 开关控制，见 `builtInDrivers.ts:26-28`）。
  `docs/user/source-control.md:3` —「Npie integrates with GitHub, GitLab, Forgejo, Gitea, Bitbucket, Azure DevOps, GitCafe, Cursor Origin, and Linear to clone/publish repos, review and merge pull requests, manage issues, and watch CI.」
- **分级**：CORE ｜ **状态**：默认开启（TanStack Source 需 `T3CODE_FEATURE_FLAGS=tanstack_source`）
- **口径提醒**：issue 实际只覆盖 GitHub / GitLab / Azure DevOps / Forgejo / Linear（代码见 `packages/source-control-*/src/server/driver.ts` 的 `issues:` 注册；Bitbucket、GitCafe、Cursor Origin 无）。

## F10 · Diff 面板与行内 review 评论

- **说明**：右侧 Diff 面板可切「本轮改动 / 未提交 / 相对基线的完整变更 / 最近 100 次本地提交」；在任意 diff 或文件里选中行写评论，评论以 chip 形式挂到输入框，多条攒齐一次发给智能体。
- **证据**：`docs/user/diffs.md:9-12`（四种 source 原文）；`docs/user/diffs.md:27` —「Select lines in any diff or workspace file to leave a review comment. Comments attach to your composer as inline context chips……」
- **分级**：CORE ｜ **状态**：默认开启（仅 Web/桌面有 Diff 面板）

## F11 · 内置终端：真 PTY，重连保留历史

- **说明**：终端跑在环境那台机器上，每个终端在服务端保留最多 5000 行 / 8 MiB 回滚，断线重连不丢。
- **证据**：`docs/user/terminal.md:3` —「Npie includes integrated terminals running on the environment's host machine, with persistent scrollback across reconnects.」
  `apps/server/src/terminal/Manager.ts:107-108` — `DEFAULT_HISTORY_LINE_LIMIT = 5_000;` / `DEFAULT_HISTORY_BYTE_LIMIT = 8 * 1024 * 1024;`（PTY 实现见 `apps/server/src/terminal/NodePtyAdapter.ts`，依赖 `node-pty`）
- **分级**：CORE ｜ **状态**：默认开启

## F12 · 内置浏览器：预览、拾取元素、批注、录屏，智能体也能开

- **说明**：会话旁边一个预览浏览器，可看本地 dev server、拾取页面元素或区域批注成输入框上下文、录制操作；智能体可通过 `preview_*` 工具开标签、导航、点击、输入、读无障碍快照、截图。
- **证据**：`docs/user/browser.md:3` —「Npie includes a built-in preview browser beside your conversation so you and your agents can inspect local dev servers, annotate UI issues, record flows, and test web apps without leaving the thread.」
  `docs/user/browser.md:27` —「Agents can open tabs, navigate, click, type, inspect accessibility snapshots, and take screenshots using Npie's `preview_*` tools.」
- **分级**：CORE ｜ **状态**：默认开启（智能体访问由 `enableAgentBrowserAccess` 控制，默认 `true`，见 `packages/contracts/src/settings.ts:1466`）

## F13 · 远程访问：局域网 / Tailscale / SSH / 托管隧道

- **说明**：在任意一台机器上把服务端跑起来，就能从别的设备连过去；支持 LAN 直连、Tailscale HTTPS、桌面端托管 SSH、以及 Npie Connect 隧道；一台机器可同时有多条路由，自动选最快可达的一条。
- **证据**：`docs/user/remote-access.md:7` —「Npie Connect links your host to your other devices without router port-forwarding.」
  `docs/user/remote-access.md:30` —「A host can have multiple routes (LAN, Tailscale, VPN, public URL, SSH, Npie Connect). Npie automatically learns LAN and Tailscale routes……connects over the fastest working route」
- **分级**：CORE ｜ **状态**：LAN / Tailscale / SSH 三条路都不依赖托管服务；但服务端默认只绑回环，LAN 需要 `t3 up --lan` 或桌面端「网络访问」开关打开（`docs/user/background-service.md:25` —「New services bind to localhost only. Run `t3 up --lan`……to listen on LAN and Tailscale addresses」）。Npie Connect 见 §4.4（本仓库默认不带 relay 与 Clerk 配置）

## F14 · 手机就是遥控器

- **说明**：手机上能看进度、批准下一步、继续对话、看 PR；宿主机关机则智能体暂停，需要用后台服务保持常在线。
- **证据**：`docs/user/README.md:21` —「**Your host must stay awake**: Your phone and `app.t3.codes` are remote controls. If the host machine sleeps or shuts down, agents pause until it wakes.」
  `docs/user/faq.md:13` —「**Native mobile app**: Approve steps, review PRs, and steer threads from iOS and Android.」
- **分级**：CORE ｜ **状态**：需自行构建移动端（本仓库不上架商店，见 §三-3）

## F15 · 输入框：12 万字符、100 个附件、队列与 steer

- **说明**：单条消息上限 120,000 字符，单条最多 100 个附件（图片 10 MiB/张、80 MiB/条，其他文件 50 MiB/个）；智能体干活时可选择「排队」或「插入当前轮」；支持 `@` 线程/模型、`#` PR、提示词暂存、编辑历史消息重发。
- **证据**：`packages/contracts/src/chatAttachment.ts:13-14` — `PROVIDER_SEND_TURN_MAX_INPUT_CHARS = 120_000;` / `PROVIDER_SEND_TURN_MAX_ATTACHMENTS = 100;`
  `docs/user/composer.md:37-38` —「**Queue**: Holds the message on the server for the next turn.」「**Steer**: Injects the message into the running turn (when supported by the agent).」
- **分级**：CORE ｜ **状态**：默认开启

## F16 · 十种界面语言

- **说明**：Web 与移动端各 10 套界面语言：简中、英、德、西、法、日、韩、葡（巴西）、俄、瑞典。
- **证据**：`apps/web/src/i18n/translations/` 下 10 个 JSON（`de/en/es/fr/ja/ko/pt-BR/ru/sv/zh`）；`apps/web/gt.config.json:3` — `"locales": ["de", "es", "fr", "ja", "ko", "pt-BR", "ru", "sv", "zh"]`（+ 默认 en）。
  `README.md:62` —「简体中文、English、Deutsch、Español、Français、日本語、한국어、Português、Русский、Svenska。」
- **分级**：CORE ｜ **状态**：默认开启
- **口径提醒**：营销站 `apps/marketing/src/i18n/locales.ts` 只有 **9** 种（中、英、西、葡、法、德、日、韩、俄，无瑞典语），别把「10 种语言」套到官网上。

## F17 · 不卖额度：自带订阅，软件本身免费

- **说明**：Npie 免费，不转售 token、不附带任何模型额度；你需要自备订阅或 API Key。Npie Connect 免费账号可连 3 台宿主机器（手机与浏览器不计）。
- **证据**：`README.md:109` —「嗯哌不附带任何模型的额度。你需要自备订阅或 API Key。」
  `docs/user/faq.md:20-22` —「**How much does Npie cost?** Nothing. You pay your own model/agent providers. Npie Connect is free for up to 3 connected host machines per account (phones and browsers don't count).」
- **分级**：CORE ｜ **状态**：默认开启（需自备订阅）

## F18 · 开源：MIT

- **说明**：源代码 MIT 许可；商标与品牌资产不在授权范围内。
- **证据**：`LICENSE:1-3` —「MIT License / Copyright (c) 2026 T3 Tools Inc.」
  `README.md:155` —「源代码采用 [MIT 许可](./LICENSE)。商标与品牌资产不在授权范围内。」
- **分级**：CORE ｜ **状态**：默认开启

---

# 二、DIFF（24 条，值得单独一屏）

## F19 · 端到端加密的远程会话

- **说明**：WebSocket RPC 通道可做应用层加密：Ed25519 服务端身份 + X25519 临时密钥握手，HKDF-SHA256 派生，XChaCha20-Poly1305 记录加密并带单调计数器；客户端固定并校验服务端指纹，指纹变了直接断开。
- **证据**：`packages/shared/src/socketE2ee.ts:18-20` —「E2EE for the WebSocket RPC channel: Ed25519 identity + X25519 ephemeral handshake, HKDF-SHA256 and XChaCha20-Poly1305 records with a monotonic counter.」
  `packages/shared/src/socketE2ee.ts:59-61` —「The server identity key differs from the pinned one: a re-paired server, or a MITM.」（`E2eeIdentityMismatchError` 注释）
  `apps/server/src/auth/ServerE2eeIdentity.ts:15` — 身份种子存于服务端本地 `ServerSecretStore`。
- **分级**：DIFF ｜ **状态**：**默认关闭**（`packages/contracts/src/settings.ts:1187` — `DEFAULT_E2EE_MODE: E2eeMode = "off"`）；在「设置 → 共享与访问」打开，UI 文案见 `apps/web/src/components/settings/SavedEnvironmentRows.tsx:910-948`

## F20 · 仅私有传输（拒绝隧道、代理、明文局域网）

- **说明**：一个独立开关，只接受回环（本机 / SSH 端口转发）与 Tailscale 地址；带 Cloudflare 隧道头或来自普通局域网的请求一律 403。
- **证据**：`apps/server/src/auth/transportSecurity.ts:12-17` — 请求按 `loopback | tailscale | tunnel | lan-or-proxy` 分类，「SSH port-forwards present as loopback traffic, so they count as `loopback`」。
  `apps/web/src/components/settings/SavedEnvironmentRows.tsx:886-889` —「Only accept remote connections over private transports: this machine, Tailscale, or SSH. Tunnels, proxies, and plain LAN addresses are refused.」
- **分级**：DIFF ｜ **状态**：**默认关闭**（`settings.ts:1182` — `DEFAULT_REMOTE_TRANSPORT_POLICY = "any"`）；与 F19 是**两个独立开关**，可分开用

## F21 · 子智能体委派：跨 provider、跨工作区、跨机器

- **说明**：两种子智能体——Npie 委派的（有独立输入框、可交互、可指定另一 provider/model、独立 worktree、甚至另一台已链接的机器）与 provider 原生的（只读，审批冒泡到父会话）；子智能体的权限永远不超过父会话。
- **证据**：`docs/user/subagents.md:7-10`（两种类型的对比表）；`docs/user/subagents.md:19` —「A delegated subagent can never exceed its parent thread's permission mode.」
  `docs/user/subagents.md:12` —「Type `@` and part of a model name (such as `@opus` or `@opus:opencode`)……without changing the current thread's model.」
- **分级**：DIFF ｜ **状态**：默认开启

## F22 · 跨会话记忆（需你批准）

- **说明**：服务端保存「记忆条目」（全局或按项目），每个普通回合把最近批准的若干条注入提示词（上限约 2000 字符，新的优先）；智能体只能**提议**，必须你在「设置 → 记忆」批准后才对模型可见。
- **证据**：`apps/server/src/memory/memory.ts:80-96` — `formatMemoryContext`，`cap = 2000`，头部文案「T3 approved memories (user-reviewed context; changes require a new proposal and user approval):」
  `packages/contracts/src/memory.ts:9-30` — 单条最长 500 字符，已批准上限 1000 条、待批准上限 100 条。
  `apps/web/src/components/settings/MemorySettings.tsx` + `apps/web/src/routes/_chat.settings.memory.tsx` — 设置页「记忆」；UI 文案「批准前不会提供给模型」（`apps/web/src/portI18n/catalog.ts:214`）。
  MCP 工具：`apps/server/src/mcp/toolkits/project/tools.ts:197` — `memory_propose`；`:208` — `memory_list`。
- **分级**：DIFF ｜ **状态**：默认开启（无开关；入口在设置 → 记忆）
- **口径提醒**：`docs/user/` 下**没有**记忆的独立文档页，README 只在「工具箱」一句带过（`README.md:56`「跨会话记忆」）。写文案时可用，但属于代码先行、文档未覆盖的能力。

## F23 · 多阶段工作流（Workflows / Labs）

- **说明**：可写的 TypeScript 脚本把智能体步骤、代码步骤、定时、Webhook、issue/PR 触发、人工审批串成多阶段运行；每步完成即检查点，服务端重启后从断点继续。
- **证据**：`docs/user/workflows.md:3` —「Workflows (Labs) are durable TypeScript scripts that chain agents, code steps, schedules, webhooks, issue/PR triggers, and human approvals into multi-stage runs that survive server restarts. Each completed step is checkpointed so restarts resume where they left off.」
  `docs/user/workflows.md:88` —「Failed code steps auto-retry after 5, 20, and 80 minutes (or immediately on **Resume**).」
- **分级**：DIFF ｜ **状态**：**需在「设置 → 早期功能」开启**（`settings.ts:1560` — `workflowsEnabled` 默认 `false`；也可写 `"workflowsEnabled": true`）

## F24 · 定时任务与 Webhook 自动化

- **说明**：可建定时任务（每天固定时刻 / 一次），也可用 Webhook 触发；支持 HMAC 签名校验、过滤条件、去重键、合并窗口（10–3600 秒）、离线最多缓冲 24 小时；还有「投递记录」可用于调试。
- **证据**：`docs/user/project-settings.md:53` —「Create and manage scheduled tasks in **Settings → Scheduled tasks** (web, desktop, and mobile).」
  `docs/user/project-settings.md:63-69`（Webhook 段：请求头/查询/正文占位符、签名、过滤、去重与合并、离线投递）。
- **分级**：DIFF ｜ **状态**：默认开启（Webhook 需 Npie Connect 隧道才拿到公网 URL）

## F25 · 一个项目跨多个 Git 仓库

- **说明**：一个项目可以是一个装着多个仓库的普通文件夹、一个仓库 + 外部兄弟仓库、或带 submodule 的仓库；自动发现一层（及非仓库目录下再一层）的仓库，每仓独立 diff / 提交 / PR；worktree 线程会给每个选中的仓各开一个 worktree。
- **证据**：`docs/user/multi-repo-projects.md:3-9` —「A single Npie project can span multiple Git repositories so one thread can read and edit all of them.……The project folder itself does not need to be a Git repository.」
  `docs/user/multi-repo-projects.md:33` —「**New worktree** creates a thread folder matching the project layout, giving each selected repository its own worktree on the thread's branch.」
- **分级**：DIFF ｜ **状态**：默认开启（多仓的仓库选择器 UI 仅 Web/桌面）

## F26 · 自定义 worktree 布局脚本（命令需人工批准）

- **说明**：仓库里声明 `worktreeLayout.create/remove` 就能接管工作区生成（自带构建目录、初始化 submodule 等）；Npie 会把完整命令行摆给你批准，字符串一变就作废，智能体永远不能自己批准。
- **证据**：`docs/user/multi-repo-projects.md:42-51`（`worktreeLayout` JSON 示例）；`:82-86` —「Npie prompts you to approve the exact `create` and `remove` command strings……Agents can never approve commands and must be in **Full access** to trigger `worktreeLayout`」
- **分级**：DIFF ｜ **状态**：默认关闭（需项目 `npie.json` 声明 + 人工批准一次）

## F27 · 设备面板：iOS 模拟器 / Android 模拟器 / 真机 / SSH 设备主机

- **说明**：在会话旁直接操控并串流 iOS 模拟器、Android 模拟器、USB/无线连接的真机；有 Home/Back/Recents/旋转/折叠、暗色模式、字号、无障碍覆盖层、模拟定位、权限、推送等工具抽屉；也能把另一台 Mac/Linux 上的模拟器当设备主机用。
- **证据**：`docs/user/devices.md:3` —「Stream and interact with live iOS Simulators, Android Emulators, and physical Android devices right beside a thread, and let agents inspect and drive them via `device_*` tools and the `agent-device` CLI.」
  `docs/user/devices.md:34-40`（SSH 设备主机：`Settings → Devices → Add source → Machine over SSH`）
- **分级**：DIFF ｜ **状态**：**默认关闭**（`packages/contracts/src/settings.ts:1515-1517` — `enableAgentDeviceAccess` 与 `enableDeviceSupport` 默认均为 `false`；需在设置 → 设备里打开）

## F28 · 语音输入：端上 / 环境端 / 云端三档可选

- **说明**：可以完全在本机转写（macOS 26+ 桌面、iOS/Android 端上模型，首次可能下载模型后离线可用），也可以把音频发到你自己那台环境转写，或显式配置云端（OpenAI / Grok Voice Transcribe / OpenRouter），后者可要求零数据保留；支持自定义词典、静音过滤、口头语清除、转录清理。
- **证据**：`docs/user/voice-input.md:7` —「**Web and desktop**: Nothing is recorded or sent until you choose a destination in **Settings → Voice → Transcribe with**」
  `docs/user/voice-input.md:11` —「**Mobile (iOS and Android)**: Transcribes on-device by default……」
- **分级**：DIFF ｜ **状态**：默认开启；云端档需自备 API Key

## F29 · SnapShots：窗口快照带无障碍文本

- **说明**：桌面端任意窗口一键截图（两个 Shift 键），连同应用名、窗口标题、无障碍文本/控件一起附到当前草稿，让智能体理解你屏幕上是什么。
- **证据**：`docs/user/snap-shot.md:3` —「Capture any window on your desktop—along with its app name, window title, and accessibility text/controls—and attach it directly to your current draft so agents can reason about what's on screen.」
  `docs/user/snap-shot.md:5` —「Available in the desktop app on **macOS**, **Windows**, and **Linux (Wayland)** (X11 is not supported). Off by default.」
- **分级**：DIFF ｜ **状态**：**仅桌面端** + 默认关闭（`settings.ts:604` — `snapShotEnabled` 默认 `false`）

## F30 · 访客链接：把一条会话分享给队友，对方无需账号

- **说明**：生成一条 24 小时、单浏览器有效的链接；访客能实时看消息、文件、图片、计划、命令输出，但看不到 diff、文件浏览器，也不能切模型/回滚/批审批；他发的消息要你点「发送」才会以当前权限模式执行。
- **证据**：`docs/user/guest-links.md:3` —「Share a single thread with a teammate in their browser—no account required. Guests see messages and agent activity stream live, and any message they send waits for your approval before running.」
  `packages/contracts/src/guestShare.ts:18` — `GUEST_SHARE_TTL_MS = 24 * 60 * 60 * 1000;`
- **分级**：DIFF ｜ **状态**：**需在「设置 → 早期功能」开启**（`settings.ts:1553` 默认 `false`）+ **需要 Npie Connect**（`docs/user/guest-links.md:8`）；本仓库默认未启用 Connect，该开关在默认构建里不显示（`LabsSettingsPanel.tsx:44` 用 `hasCloudPublicConfig()` 包裹）

## F31 · 让外部的 Claude Code / Codex / ChatGPT 连进来（MCP）

- **说明**：把环境暴露成一个 MCP 端点，外部客户端用 OAuth 接入后可以读项目、读会话、开会话、发消息、订阅事件；另有 `t3 thread` 在服务端本机直接脚本化驱动会话。
- **证据**：`docs/user/outside-agents.md:3` —「Connect external agents (Claude Code or Codex in your terminal, ChatGPT, or any OAuth-capable MCP client) to your Npie environment over MCP to read projects/threads, launch and message threads, and monitor events.」
  `docs/user/outside-agents.md:45` —「On the server machine itself, drive threads directly without OAuth:」（`t3 thread start/send/show/list`）
- **分级**：DIFF ｜ **状态**：默认开启（云端助手需要 Npie Connect；OAuth 要求 `https` 或 `localhost`）

## F32 · 企业托管策略（MDM / GPO）

- **说明**：管理员可用一份 JSON（或 macOS 配置描述文件、Windows GPO/注册表）锁定设置、限制最高权限档、限定可用客户端与 provider、关掉遥测/Webhook/预览隧道等。
- **证据**：`docs/user/managed-policy.md:3` —「A managed policy lets an administrator set defaults, lock settings, and restrict capabilities (such as maximum permission mode, allowed providers, or remote access) for every user on a machine.」
  `docs/user/managed-policy.md:30` 起（策略 JSON 示例与 `limits` 字段）。
- **分级**：DIFF ｜ **状态**：默认不启用（有策略文件才生效）

## F33 · 用量与限额：跨环境聚合

- **说明**：聚合所有已连环境的 token、缓存命中、按 API 单价估算的成本，以及 Codex/Claude/Grok/OpenCode/Cursor/Antigravity 等订阅额度池（同一账号在多台机器登录会去重）；保留 92 天历史；还能接 CLIProxyAPI hub 或任意 HTTP 配额源。
- **证据**：`docs/user/usage.md:3` —「Track token usage, cache hit rates, estimated API-equivalent costs, and pooled subscription quotas across all connected environments.」
  `docs/user/usage.md:12` —「Servers keep scanned usage history for **92 days** by default」
  `docs/user/usage.md:44-46`（CLIProxyAPI hub）、`:48-72`（HTTP quota source 的返回结构）
- **分级**：DIFF ｜ **状态**：默认开启；价格表需手动「Set price」或预置 `usage-model-rates.json`（见 F33 备注）
- **口径提醒**：本 fork **不再从第三方抓取模型价格**（`apps/server/src/usage/UsageService.ts:78-81` —「Npie does not fetch model prices from third-party hosts. Rates are read only from the local cache file (usage-model-rates.json); if absent, costs stay unpriced」）。所以「成本」数字只有在你自己填了单价或放了缓存文件后才有；不要写「自动同步最新价格」。

## F34 · PR 工作流：评审指南、Stack、盯 PR

- **说明**：PR 页面可看 diff/评论/检查/提交、请求 reviewer；可让 Claude 或 Codex 读 PR 生成「有序导览」（标出要细看的地方）；GitHub stack 支持整摞合并与自底向上 rebase；可让智能体「盯」一个 PR——服务端每 2 分钟轮询，检查失败、必需检查通过、新评论、冲突、队列掉出、合并/关闭都会唤醒它。
- **证据**：`docs/user/source-control.md:51`（Review guides beta：「have Claude or Codex read the PR in a temporary read-only checkout and produce an ordered tour of the change」）
  `docs/user/source-control.md:66` —「The server polls every 2 minutes and wakes the agent on failed checks, passed required checks, new comments/reviews from others, conflicts, merge-queue drops, or merge/close.」
  `docs/user/source-control.md:72-75`（Merge stack / Rebase stack）
- **分级**：DIFF ｜ **状态**：Review guides 默认关（`settings.ts:1639`）；Stack 与盯 PR 默认开启

## F35 · 主题、自定义 CSS、服务器下发的环境主题

- **说明**：内置多套主题（浅/深可各配一套），可导入 Npie 或 VS Code 主题、导出 JSON；主题可带自定义 CSS（外部资源加载被禁用）与背景图；服务端还能发布默认主题（`t3 theme set`），连上来的 Web/桌面客户端跟随。
- **证据**：`docs/user/appearance.md:31` —「choose **Create theme** in **Settings → Appearance** to edit a palette, import an Npie or VS Code theme, or export your theme as JSON.」
  `docs/user/appearance.md:46-58` — 环境主题与 `t3 theme set/clear/show`。
- **分级**：DIFF ｜ **状态**：默认开启（自定义主题仅 Web/桌面）

## F36 · 键位自定义 + 全键盘导航

- **说明**：所有命令都可在「设置 → 键位」重绑，规则存 `~/.t3/userdata/keybindings.json`，支持 `when` 条件与 `!`/`&&`/`||` 组合；`F6` 在侧栏/会话/输入框/面板之间循环，配合方向键与 `Enter` 可全程不用鼠标。
- **证据**：`docs/user/keybindings.md:3` —「Customize keyboard shortcuts in **Settings → Keybindings** on web and desktop. That page lists every available command ID and default binding.」
  `docs/user/keybindings.md:48` —「Keybindings are stored on the environment's machine at `~/.t3/userdata/keybindings.json` as a JSON array」
  `docs/user/keyboard-focus.md:7` —「Press `F6` or `Shift+F6` to cycle between visible workspace areas」
- **分级**：DIFF ｜ **状态**：默认开启

## F37 · Prompt links：一条链接打开预填草稿

- **说明**：可以把一段提示词（可带仓库、provider、模型、PR）做成 URL，别人点开就是一条待发送草稿；链接**永不自动发送**，也不会改权限模式、分支或工作区。
- **证据**：`docs/user/prompt-links.md:3` —「A prompt link opens Npie with a prefilled draft—useful for sharing prompts or adding one-click fixes in pull request comments.」
  `docs/user/prompt-links.md:5` —「Links **never** auto-send or change your permission mode, branch, or worktree.」
- **分级**：DIFF ｜ **状态**：默认开启

## F38 · 会话里的可视化回复与 MCP Apps

- **说明**：智能体可以直接在会话里渲染自包含的 HTML 图表/示意图/表格/拼图（沙箱运行、跟随深浅主题），也支持 MCP Apps 标准——MCP 服务器把交互式 UI 渲染在工具调用下面。
- **证据**：`docs/user/html-renders.md:3` —「Agents can render self-contained HTML visuals (charts, diagrams, tables, image collages, mockups) and interactive MCP Apps inline in a thread on web, desktop, and mobile.」
  `docs/user/html-renders.md:15` —「MCP servers supporting the MCP Apps standard render interactive UIs directly below their tool calls」
- **分级**：DIFF ｜ **状态**：默认开启（MCP Apps 需 Codex / Claude Code 2.1.301+ 与较新的服务端）

## F39 · 换 provider 时的上下文迁移（Portable handoff）

- **说明**：会话中途换 provider、或目标 provider 无法原生续接时，按预算挑选历史消息迁移到新会话：短对话完整搬，长对话优先保留原始请求、最近的问答与关键命令结果，新提示词永不被截断；预算默认 16000 token，可用 `T3CODE_CONTEXT_HANDOFF_TOKEN_CAP` 调。
- **证据**：`docs/user/portable-handoffs.md:3` —「When you switch providers mid-thread, continue after a portable restart, or fork a thread the provider cannot resume natively, Npie transfers a budgeted selection of conversation history to the new provider session.」
  `docs/user/portable-handoffs.md:19` —「Operators can set `T3CODE_CONTEXT_HANDOFF_TOKEN_CAP` (default `16000`, range `1024`–`64000`)」
- **分级**：DIFF ｜ **状态**：默认开启

## F40 · 后台常驻服务 + `t3` 命令行

- **说明**：可装成 Linux/macOS/Windows 的后台用户服务，随登录/开机启动，桌面关掉也能连；`t3` 命令负责起服务、配对设备、装/修服务、更新、回滚、诊断、回收数据库空间。
- **证据**：`docs/user/background-service.md:3` —「Run Npie as a background user service on Linux, macOS, or Windows so your host stays reachable without keeping a terminal open.」
  `docs/user/cli.md:3` —「The `t3` command runs and manages Npie servers, background services, remote access, threads, workflows, and diagnostics.」
- **分级**：DIFF ｜ **状态**：默认可用（需手动 `t3 service install`）

## F41 · 多机负载均衡与路由自动切换

- **说明**：同时在线的机器 ≥2 台时，可让新会话自动挑一台共享项目所在的宿主，并给每台设「优先 / 普通 / 少用 / 仅手动」；网络切换（回家/出门）时会自动切回优先级更高的路由。
- **证据**：`docs/user/remote-access.md:41` —「On web and desktop with 2+ connected machines, enable **Settings → Environments → Load balancing**……Set each machine to **Prefer**, **Normal**, **Less often**, or **Manual only**.」
  `docs/user/remote-access.md:30`（多路由自动学习与回切）
- **分级**：DIFF ｜ **状态**：默认关闭（需手动开启，按客户端保存）

## F42 · 桌面端托管 SSH 环境

- **说明**：在桌面端「设置 → 环境 → 添加环境 → SSH」填一个主机或 SSH 别名，Npie 会往对方的 `~/.t3/runtime` 下载运行时、起/复用服务、自动做端口转发。
- **证据**：`docs/user/remote-access.md:45` —「In the desktop app, open **Settings → Environments → Add environment → SSH** and enter a host or SSH alias……Npie downloads its runtime to `~/.t3/runtime` on the Linux or Apple Silicon macOS host, starts or reuses a server, and manages port forwarding automatically.」
- **分级**：DIFF ｜ **状态**：**仅桌面端**

---

# 三、NICHE（19 条，小众 / beta / 实验）

## F43 · 链接环境（Linked environments，beta）

- **说明**：把两台 Npie 机器连起来，让一台上的智能体在另一台上开会话、发消息、委派任务、管理会话；链接单向（可勾双向）、不串联、30 天无活动过期；低权限链接受 `linkOrigin` 围栏限制。
- **证据**：`docs/user/remote-access.md:74` —「Link two Npie machines (beta) so agents on one can launch, message, delegate to, and manage threads on the other.」
  `docs/internals/05_remote.md:30-35`（`T3-Mode-Limit` 只能向下取交集；非 Full access 时只能改自己发起的线程）
- **分级**：NICHE ｜ **状态**：**需在「设置 → 早期功能」开启**（`settings.ts:1558` 默认 `false`）

## F44 · Simlock 设备池（alpha）

- **说明**：接 CallStack 的 Simlock 设备池，用完把设备「还回池子」会擦除并释放租约；UI 上工具/旋转/截图不可用，但智能体仍可通过 `device_open` 调。
- **证据**：`docs/user/devices.md:44-50` —「**Simlock hosts (alpha)**……requires Simlock `main` at commit `6316e10`+……Closing a device with **Return device to the pool** wipes and releases the lease.」
- **分级**：NICHE ｜ **状态**：**需在「设置 → 早期功能」开启**（`settings.ts:1523` — `simlockDeviceHostsEnabled` 默认 `false`）+ 需自备 Simlock 服务与 token

## F45 · 快速 worktree 检出（macOS beta）

- **说明**：用 APFS copy-on-write 从本地缓存克隆新 worktree，比逐文件写出快；跨盘、sparse checkout、Git LFS/filter 仓库会自动退回普通检出。
- **证据**：`docs/user/project-settings.md:34` —「**Fast worktree checkout (macOS beta)**: Enable **Settings → Early access → Fast worktree checkout** (Git 2.42+) to clone new worktrees via APFS copy-on-write from a local cache.」
  `packages/contracts/src/settings.ts:1438` — `fastWorktreeCheckout` 默认 `false`，注释「macOS only, Labs beta」。
- **分级**：NICHE ｜ **状态**：**需在「设置 → 早期功能」开启** + 仅 macOS + 需 Git 2.42+

## F46 · Boring sidebar：按项目分组（beta）

- **说明**：把侧栏活动会话收进可折叠的项目文件夹；置顶仍在最上，Snoozed/Settled 仍在最下；此模式下 Working 分区与拖拽排序会关掉。
- **证据**：`docs/user/thread-sidebar.md:38-40` —「Enable **Settings → Early access → Boring sidebar (group by project)** on web/desktop (per device) to group active threads into collapsible project folders.」
- **分级**：NICHE ｜ **状态**：**需在「设置 → 早期功能」开启**（`settings.ts:548` 默认 `false`）

## F47 · Working 分区（beta，默认开）

- **说明**：未置顶但正在跑（或在等子智能体、盯着的 PR、监视器）的会话会收进「Working」分区，跑完/失败/需要你输入时回到 Active 顶部。
- **证据**：`docs/user/thread-sidebar.md:32-36` —「Enabled by default (**Settings → General → Working section**, per device). Unpinned threads that are actively running……collapse into a **Working** section below Active」
  `packages/contracts/src/settings.ts:566` — `sidebarWorkingShelfEnabled` 默认 `true`。
- **分级**：NICHE ｜ **状态**：默认开启（可关）

## F48 · PR 评审指南（beta）

- **说明**：给 PR 页面加一个「Guide」标签页，让 Claude 或 Codex 在临时只读检出里读一遍改动，产出有序导览并标出「要细看」的地方，机械性改动归到末尾。
- **证据**：`docs/user/source-control.md:51` —「Turn on **Settings → Source control & issues → Review guides** to add a **Guide** tab to pull requests.」
  `packages/contracts/src/settings.ts:1639` — `reviewGuidesEnabled` 默认 `false`。
- **分级**：NICHE ｜ **状态**：默认关闭（在「源代码管理与 issue」设置里开）

## F49 · PR 跨环境共享（默认关）

- **说明**：把「读 PR」或「读并操作」的能力路由到同账号、同主机的另一台已连环境，凭据不离开原机器。
- **证据**：`docs/user/source-control.md:59` —「Disabled by default. In **Settings → Environments → Pull request sharing**……opt in trusted environments to **Read PRs** or **Read and act**」
- **分级**：NICHE ｜ **状态**：默认关闭（两侧都要开）

## F50 · 1Password 密钥引用与线程内密钥卡片

- **说明**：凭据字段可选「值」或 1Password 引用（`op://vault/item/field`）；智能体调 `request_secret` 时弹出私密卡片，值不进对话历史——Npie 工具直接传值，shell 命令则写进约 24 小时有效的私有临时文件。
- **证据**：`docs/user/secrets.md:3` —「Keep credentials in 1Password instead of storing raw values in Npie, and let agents request one-off secrets in a private card instead of chat history.」
  `docs/user/secrets.md:5` —「**Settings → Secrets** is in preview and may not appear in every build. In-thread secret request cards from agents work everywhere.」
- **分级**：NICHE ｜ **状态**：线程内密钥卡片默认可用；1Password 集成需自行安装 `op` 并配置（secrets 设置在 preview，可能不出现）

## F51 · TanStack Source（private beta）

- **说明**：另一个代码托管接入，支持实时 CI 日志、公开仓上的私有 PR、issue；需要特性开关。
- **证据**：`docs/user/source-control.md:18` —「**TanStack Source** (private beta) | Set `T3CODE_FEATURE_FLAGS=tanstack_source` and restart the server.」
  `packages/shared/src/FeatureFlags.ts:17` — `tanstackSource: Config.Boolean("tanstack_source").pipe(Config.withDefault(false))`
- **分级**：NICHE ｜ **状态**：默认关闭（需环境变量开关）

## F52 · 侧边对话（Side chat）

- **说明**：`/side` 或 `/btw` 开一条借用父会话上下文、目录、模型与权限的旁支对话，父会话继续跑，不污染主历史；结果可「Add to chat」带回。
- **证据**：`docs/user/thread-sidebar.md:91-93` —「Ask a quick side question about a thread without polluting its history. A side chat starts with the parent thread's context, folder, model, and permissions while the parent keeps working.」
- **分级**：NICHE ｜ **状态**：默认开启（仅 Web/桌面发起）

## F53 · `/goal` 跨回合持续目标

- **说明**：Codex、Claude、OpenCode 2.2.5+ 可用 `/goal <标准>` 让智能体跨多个回合持续推进直到达标；支持查看、清除、暂停/恢复（暂停/恢复仅 Codex 与 OpenCode）。
- **证据**：`docs/user/composer.md:140-145`；解析实现 `packages/contracts/src/orchestrationV2.ts:684-704`（`parseGoalCommand`，支持 `clear`/`pause`/`resume`/空参数）。
- **分级**：NICHE ｜ **状态**：默认开启（provider 相关）

## F54 · 同一提示词同时跑多个模型

- **说明**：新建会话时在模型选择器里 Shift 多选几个模型，发送后每个模型各起一个会话、各开一个 worktree。
- **证据**：`docs/user/thread-sidebar.md:22` —「**Same prompt, multiple models** (web/desktop, Git projects): `Shift`-click models in a new thread's model picker to select several. Sending starts a separate thread and worktree for each model.」
- **分级**：NICHE ｜ **状态**：默认开启（仅 Web/桌面 + Git 项目）

## F55 · 手机推送、Live Activity 与桌面组件

- **说明**：智能体完成/失败/需要批准或输入时推送到手机；iOS 有 Live Activity 与「Agent Activity」组件，Android 16+ 有 Live Updates；另有「订阅用量」组件看 Codex/Claude 额度。
- **证据**：`docs/user/mobile-notifications.md:3` —「Get push alerts, Live Activities, and home-screen widgets on iOS and Android when agents finish, fail, or need your approval or input.」
  `apps/mobile/app.config.ts:144-146` — 组件 `displayName: "Subscription usage"`；`:198` — `"Agent Activity"`。
- **分级**：NICHE ｜ **状态**：**仅移动端** + 需 Npie Connect 登录（`docs/user/mobile-notifications.md:7`）

## F56 · 把桌面端设成默认浏览器（macOS）

- **说明**：macOS 上可把 Npie 设为系统默认浏览器，外部链接与本地 HTML 直接在 Npie 里打开成一个带浏览器面板的会话。
- **证据**：`docs/user/default-browser.md:3` —「On macOS, you can set the Npie desktop app as your default web browser so links from other apps and local HTML files open directly in Npie.」
- **分级**：NICHE ｜ **状态**：**仅桌面端（macOS）**，需在系统设置里手动选

## F57 · 从 Chrome / Safari / Firefox 导入登录态

- **说明**：桌面端浏览器可一次性把别的浏览器的 cookie 复制进某个 profile，复用已登录会话（一次性拷贝，之后各自独立；分区 cookie 会跳过）。
- **证据**：`docs/user/browser-import.md:3` —「Import cookies from another browser into the desktop app's preview browser so you can reuse existing signed-in sessions.」
- **分级**：NICHE ｜ **状态**：**仅桌面端**；可被托管策略 `browserCookieImport: false` 关闭

## F58 · 服务端发布主题（`t3 theme`）

- **说明**：把导出的主题 JSON 放进服务端 `~/.t3/userdata/themes/`，用 `t3 theme set <id>` 设为默认并让连上的 Web/桌面客户端跟随；可带同名背景图（16 MB 内）。
- **证据**：`docs/user/appearance.md:46-58`；`:83` —「Place a JPEG, PNG, or WebP file (up to 16 MB) next to a published theme file with the same base name」
- **分级**：NICHE ｜ **状态**：默认可用（需手动放文件 + CLI）

## F59 · Triage an issue：让智能体自己查 bug

- **说明**：命令面板「Triage an issue」开一个无项目会话并挂上排查手册，让任意 provider 读本地日志/状态、翻当前版本源码、查已知 issue、帮你起草 GitHub issue；动手修或发帖前一定会先问。
- **证据**：`docs/user/triage.md:3` —「Let your own coding agent investigate an Npie problem—reading local logs/state, inspecting the source for your installed version, checking known issues, and helping draft a GitHub issue. The agent always asks before applying fixes or posting anything.」
- **分级**：NICHE ｜ **状态**：默认开启

## F60 · 旧版会话迁移（V1 → V2）

- **说明**：首次启动 V2 会把旧的 `state.sqlite` 复制成 `statev2.sqlite` 并迁移：迁会话元数据、消息、时间戳、支持的附件；不迁活动 provider 会话、检查点/diff、工具活动、审批记录。
- **证据**：`docs/user/thread-migration.md:3` 与 `:7-9`（Included / Not included 两段）。
- **分级**：NICHE ｜ **状态**：自动执行（一次性）

## F61 · 应用内查看第三方开源许可证

- **说明**：设置 → 关于 → 查看许可证，可按包名/版本/许可证检索并读全文（含按需下载的设备工具）。
- **证据**：`docs/user/open-source-licenses.md:3-5`。
- **分级**：NICHE ｜ **状态**：默认开启

---

# 四、不能对外宣称的东西

> 这一节是硬约束。左边是**诱人但会翻车的写法**，右边是仓库里的事实。

## 4.1 分发与安装

| 不要写                            | 事实                                                                                                                                                                                                                |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 「提供 macOS/Windows 安装包下载」 | `README.md:107` —「产物在 `apps/desktop/dist-electron`。预编译安装包还需要代码签名证书，暂未提供。」`docs/user/install.md:11` —「This fork does not publish a prebuilt `t3` binary yet, so install it from source」 |
| 「有 Homebrew / 应用商店版本」    | `docs/user/install.md:46` —「This fork has no package-manager or store listing of its own. Build the desktop app from source」                                                                                      |
| 「iOS / Android 已上架」          | `docs/user/install.md:69` —「This fork does not ship App Store or Google Play builds. Build the mobile client from `apps/mobile` with Expo」                                                                        |
| 「双击即用的移动端」              | 同上；移动端有 dev/preview/production 三个变体（`apps/mobile/README.md:9-12`），且不支持 Expo Go（同文件 `:8-9`）                                                                                                   |
| 「一条命令装完」                  | 真实路径是 `npx @npie/cli@latest`（`README.md:75`），首次会**拉源码 + 装依赖 + 构建服务端**，需要几分钟、约 1.5 GB 磁盘（`scripts/npm-launcher/README.md:43`「首次构建约需 1.5 GB（依赖 + 产物）」）                |

## 4.2 额度、价格、模型

| 不要写                             | 事实                                                                                                                                                                                                            |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 「送额度 / 免费无限用模型」        | `README.md:109` —「嗯哌不附带任何模型的额度。你需要自备订阅或 API Key。」                                                                                                                                       |
| 「Npie 是免费 AI」                 | `docs/user/faq.md:20-22` —「**How much does Npie cost?** Nothing. You pay your own model/agent providers.」免费的是软件，不是模型                                                                               |
| 「支持本地模型 / Ollama 跑智能体」 | `docs/user/faq.md:60-62` —「## Does Npie support local models? / No. Npie focuses on frontier coding agents.」本地 OpenAI 兼容端点**只能**用于起标题/提交信息这类轻量文本生成（`docs/user/text-generation.md`） |
| 「聚合所有编码额度、自动最新价格」 | 价格表只读本地 `usage-model-rates.json`，不联网抓价（`apps/server/src/usage/UsageService.ts:78-81`）；没有该文件时成本就是「未定价」                                                                            |
| 「自动切换多账号刷额度」           | `docs/user/faq.md:54` —「Npie intentionally does not include an automatic multi-account switcher to avoid risking provider TOS bans.」多实例是给「工作/个人各一个」用的，不是批量池                             |
| 「Npie 会代你调模型」              | `docs/user/README.md:12` —「Npie is not a harness」；它驱动你已装的 harness，没有 agent 就完全不能用                                                                                                            |

## 4.3 哪些功能**默认是关的**（别写成开箱即用）

| 功能                      | 默认值证据                                                                                       |
| ------------------------- | ------------------------------------------------------------------------------------------------ |
| 端到端加密                | `packages/contracts/src/settings.ts:1187` — `DEFAULT_E2EE_MODE = "off"`                          |
| 仅私有传输                | `packages/contracts/src/settings.ts:1182` — `DEFAULT_REMOTE_TRANSPORT_POLICY = "any"`            |
| 工作流                    | `settings.ts:1560` — `workflowsEnabled` 默认 `false`（Early access）                             |
| 访客链接                  | `settings.ts:1553` — `guestSharingEnabled` 默认 `false`（Early access + 需 Connect）             |
| 链接环境                  | `settings.ts:1558` — `linkedEnvironmentsEnabled` 默认 `false`（Early access）                    |
| 提示词建议                | `settings.ts:1566` — `promptSuggestionsEnabled` 默认 `false`（Early access）                     |
| 快速 worktree 检出        | `settings.ts:1438` — 默认 `false`（Early access，macOS）                                         |
| Simlock 设备池            | `settings.ts:1523` — 默认 `false`（Early access，alpha）                                         |
| Boring sidebar            | `settings.ts:548` — 默认 `false`（Early access）                                                 |
| 窗口快照 SnapShots        | `settings.ts:604` — 默认 `false`（桌面端）                                                       |
| 设备面板 / 智能体操控设备 | `settings.ts:1515-1517` — `enableAgentDeviceAccess`、`enableDeviceSupport` 均默认 `false`        |
| PR 评审指南               | `settings.ts:1639` — `reviewGuidesEnabled` 默认 `false`                                          |
| PR 跨环境共享             | `docs/user/source-control.md:57` —「Disabled by default」                                        |
| 自动 worktree 清理        | `docs/user/project-settings.md:38` —「(off by default; runs on startup, on change, and hourly)」 |
| 浏览器 cookie 导入限制    | 可被策略关闭，但导入本身在桌面端可用                                                             |

> 另：`packages/contracts/src/providerPolicy.ts:32` 显示**默认权限档是 Full access**。宣传时不要暗示「默认最安全/默认需审批」——默认其实是不打断。

## 4.4 Npie Connect（最容易被误写的一块）

- 代码里明确：本仓库**不带** relay 与 Clerk 配置，Connect 的所有入口默认关闭。
  `apps/web/src/cloud/publicConfig.ts:97-102` —「Npie Connect (managed tunnels, account sign-in, guest links) needs a relay service and a Clerk project this build does not operate, so every entry point is off. Setting `VITE_NPIE_CONNECT_ENABLED=1` brings the surface back once that infrastructure exists.」
- 因此凡依赖 Connect 的能力（托管隧道、访客链接、手机推送、云端助手接 MCP、`app.t3.codes`）在默认构建里**不可用**，不能写成「已提供」。
- `docs/user/*.md` 里仍大量描述 Connect（承接上游文档），**文档存在不等于本 fork 提供该服务**。写文案前务必按代码判断。
- 顺带：`docs/user/README.md:7` 里的 `app.t3.codes` 是上游托管域，不属于本 fork。

## 4.5 商标与身份

| 不要写                                          | 依据                                                                                                                                                                                                                                                 |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 自称「T3 Code」「T3 Code 中文版」「T3 Connect」 | `TRADEMARK.md:10-12` — T3 Code / T3 Connect / T3 Tools、T3 字标、图标、`t3.codes` 等官方域名与商店条目均归 T3 Tools, Inc.；`TRADEMARK.md:17-18` 明文要求 fork「Use your own branding」「Make it unmistakably clear that your project is unofficial」 |
| 暗示官方、授权、合作                            | `TRADEMARK.md:25` —「**Any project indicating or implying that it is an official version of T3 Code when it is not will be pursued to the full extent of the law.**」                                                                                |
| 用 T3 的图标/字标做站                           | `README.md:139` —「上游项目的商标、名称、图标仍归 T3 Tools, Inc. 所有，本仓库不主张任何相关权利」                                                                                                                                                    |
| 自称「Npie Tools, Inc.」                        | 只在 `docs/user/faq.md:26`（上游条款文字）出现；本仓库没有这个实体的任何注册信息                                                                                                                                                                     |

## 4.6 数字与用户量

| 不要写                            | 依据                                                                                                                                                                                            |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 「50 万用户」                     | 唯一出处 `AGENTS.md:9` —「We have over 500,000 users who love T3 Code.」这是**上游 T3 Code** 的开发者须知文字，主语是 T3 Code，不是本 fork；且仓库内没有任何可核对的指标数据                    |
| 「GitHub Star 数 / 下载量」       | 仓库里没有任何 star/download 数据；`@npie/cli` 的下载量属外部数据，不能当产品用户数                                                                                                             |
| 「支持 N 种语言 = 10 种」用于官网 | 应用内 10 种（`apps/web/gt.config.json`），营销站只有 9 种（`apps/marketing/src/i18n/locales.ts`）                                                                                              |
| 「支持 8 家代码托管」             | 默认可用 7 家；第 8 家 TanStack Source 要 `T3CODE_FEATURE_FLAGS=tanstack_source`                                                                                                                |
| 「issue 支持所有托管」            | 只有 GitHub / GitLab / Azure DevOps / Forgejo / Linear                                                                                                                                          |
| 「所有 provider 都支持四档权限」  | 见 `docs/user/permission-modes.md:28-35`：Grok 无「自动接受编辑」，fx 无「自动接受编辑」且 Full access 需 0.0.14+，Muse 与 Kiro 只有 Supervised / Full access，OpenCode 的 Auto 等同 Supervised |
| 「Windows 上 Cursor 全档可用」    | `docs/user/cursor.md` —「**Auto-accept edits** cannot start on Windows」                                                                                                                        |

## 4.7 安全表述的边界（重要）

- E2EE **只覆盖 WebSocket RPC 通道**（`packages/shared/src/socketE2ee.ts:18` 原文 "E2EE for the WebSocket RPC channel"）。文件/图片走 `/api/assets` 的签名 URL（`apps/server/src/assets/AssetAccess.ts:76` — `ASSET_ROUTE_PREFIX = "/api/assets"`；`:78` — `ASSET_TOKEN_TTL_MS = 60 * 60 * 1000`，即访问令牌 1 小时有效），不在这条加密通道内。不要写「所有流量端到端加密」。
- E2EE 默认关闭；打开后旧配对设备要重新配对（`SavedEnvironmentRows.tsx` 关闭时的警告文案）。不要写「默认加密」。
- 「代码不经过 Npie 服务器」成立（F04），但**遥测仍可被运维者开启**：`apps/server/src/telemetry/AnalyticsService.ts:71-74` 注释写明本 fork 不带自己的分析项目、`T3CODE_TELEMETRY_HOST/KEY` 默认为空才静默。所以正确表述是「默认不上报、且必须你显式配置上报地址才工作」（`README.md:66`、`docs/user/network-calls.md:7-14`），不要写「绝对零网络请求」——更新检查、模型目录、你配置的 provider 都会联网。
- 反过来说，有两处**可以**放心讲的加固：Antigravity 额度只调官方 CLI（`apps/server/src/provider/antigravityUsageLimits.ts:22-25` —「Quota comes from the official `agy --print /usage` CLI in a temp HOME with a copied token — no internal APIs, keyring reads, spoofed UA or fingerprints.」）；用量价格不抓第三方（F33 备注）。

## 4.8 容易被写成「有」但其实没有的

- 手机 App 商店版、TestFlight 公测（无）
- 官方 Docker 镜像 / 一键部署脚本（仓库只有 `infra/relay` 与 `scripts/install.sh`，后者装的是**源码归档**，见 `.github/workflows/release.yml:2-11` 注释「This workflow publishes source archives for a tag. Binary release channels are added once this fork has its own signing identities.」）
- 云端账号体系 / 团队协作 / 权限角色（除访客链接外无；托管策略是**单机**企业管理）
- 本地模型推理
- 移动端「随时断点续跑」——宿主机关机就暂停（`docs/user/README.md:21`）
- 付费版 / 订阅制（无）

---

# 五、可以用于信任背书的事实

## 5.1 许可与来源（可放心写）

| 事实                          | 证据                                                                                                                                                                                                                 |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 源代码 MIT                    | `LICENSE:1-21`（MIT 全文，`Copyright (c) 2026 T3 Tools Inc.`）                                                                                                                                                       |
| 是 T3 Code 的开源分支（fork） | `README.md:137` —「嗯哌是 [T3 Code](https://github.com/pingdotgg/t3code) 的开源分支（fork），在其基础上做了品牌重构、中文化、端到端加密与传输策略、以及若干本地化改动。上游的架构与绝大部分能力来自 T3 Code 团队。」 |
| 上游仓库可核对                | `git remote -v`：`upstream https://github.com/pingdotgg/t3code.git`、`origin https://github.com/BannyLon/npie.git`                                                                                                   |
| 自有品牌、上游商标不主张      | `README.md:139-141`；`TRADEMARK.md` 全文                                                                                                                                                                             |
| 法律文件保留上游事实          | `README.md:141` —「法律文件（LICENSE、TRADEMARK.md、SECURITY.md）保留上游事实」                                                                                                                                      |
| 有品牌一致性检查              | `scripts/check-fork-invariants.sh`（品牌常量、productName、launcher 品牌等断言），`release.yml` 在发版前跑它                                                                                                         |

> 表述建议：「基于 T3 Code 源码的 MIT 开源分支，品牌与本地化由本仓库维护；上游架构与大部分能力来自 T3 Code 团队。」——这句与 `README.md:137` 完全一致，不需要加任何修饰。

## 5.2 技术栈（全部可从清单文件核对）

| 层       | 事实                                                                                                          | 证据                                                                                                                                              |
| -------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| 语言     | TypeScript（全仓）                                                                                            | `apps/*/tsconfig.json`、`packages/*/src/*.ts`                                                                                                     |
| 运行时   | Node.js；服务端 `^22.16 \|\| ^23.11 \|\| >=24.10`，CLI 要求 Node 24+                                          | `apps/server/package.json:105-106`；`README.md:70`「需要 **Node.js 24+**」；`scripts/npm-launcher/t3.mjs:26` `REQUIRED_NODE_MAJOR = 24`           |
| 效果系统 | Effect 4.1.5                                                                                                  | `pnpm-workspace.yaml` catalog `effect: 4.1.5`                                                                                                     |
| 服务端   | Node WebSocket + 事件溯源编排（`Orchestrator` → `EventSink` → `EffectWorker`），`node:sqlite` 持久化          | `docs/internals/01_architecture.md:33-40`；`apps/server/src/persistence/Sqlite.ts:27` 注释提到 `node:sqlite` 扩展错误码                           |
| Web      | React 19.3 + Vite + TanStack Router 1.160 + Tailwind 4                                                        | `pnpm-workspace.yaml`（`react: 19.3.0`、`tailwindcss: 4.3.3`、`vite: npm:@voidzero-dev/vite-plus-core@8.3.8001`）；`apps/web/package.json:45,108` |
| 桌面     | Electron 44.10.1                                                                                              | `apps/desktop/package.json:26`                                                                                                                    |
| 移动     | Expo 58 / React Native 0.88.1                                                                                 | `apps/mobile/package.json:86,128`                                                                                                                 |
| 营销站   | Astro 7.3.5                                                                                                   | `apps/marketing/package.json:16`                                                                                                                  |
| 原生模块 | Rust：`resource-monitor`、`libghostty-vt`（终端）、`apple-speech`、`hyprland/kde-snap-shot`、`browser-secret` | `native/*` 目录与 `native/resource-monitor/Cargo.toml`                                                                                            |
| 终端     | 真 PTY（`node-pty ^1.2.0-beta.15`）                                                                           | `apps/server/package.json:70`；`apps/server/src/terminal/NodePtyAdapter.ts`                                                                       |

## 5.3 可核对的规模数字

| 指标                             | 数字                                                                    | 依据                                                                                                                                                                                                                                                                                                                                                       |
| -------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 内置智能体驱动                   | **10**（+ ACP 注册表）                                                  | `apps/server/src/provider/builtInDrivers.ts:33-45`                                                                                                                                                                                                                                                                                                         |
| ACP 注册表智能体                 | 任意符合 ACP 的智能体（Count 不可枚举）                                 | `docs/user/providers-acp.md:3`                                                                                                                                                                                                                                                                                                                             |
| 代码托管驱动                     | **8**（默认可用 7 + TanStack Source private beta）                      | `apps/server/src/sourceControl/sourceControlDefinitions.ts:15-23`                                                                                                                                                                                                                                                                                          |
| issue 追踪器                     | **5**（GitHub / GitLab / Azure DevOps / Forgejo / Linear）              | 各 `packages/source-control-*/src/server/driver.ts` 的 `issues:` 注册 + `apps/server/src/issue/IssueTrackerRegistry.ts:39`                                                                                                                                                                                                                                 |
| 权限模式                         | **4**                                                                   | `docs/user/permission-modes.md:8-11`                                                                                                                                                                                                                                                                                                                       |
| 界面语言（应用内）               | **10**                                                                  | `apps/web/src/i18n/translations/`（10 个 JSON）、`apps/web/gt.config.json:3`                                                                                                                                                                                                                                                                               |
| 界面语言（官网）                 | **9**                                                                   | `apps/marketing/src/i18n/locales.ts`                                                                                                                                                                                                                                                                                                                       |
| 智能体可用工具（MCP 工具注册表） | **94**                                                                  | `apps/server/src/mcp/toolkits/*/tools.ts` 中 `Tool.make("…")` 去重计数（39 个以 `t3_` 前缀）。注意：这是**给智能体用的工具注册表**，不等于对外部 MCP 客户端开放的集合——外部客户端按权限只看到其中一部分（`apps/server/src/mcp/McpToolExposure.ts` 的延迟加载与 `threadAccess` 控制）。宣传时建议写「90+ 个内置工具」并说明是智能体侧，或干脆不写具体数字。 |
| 设置页                           | **24** 个（分为 Preferences / Agents / Code / Connections / More 五组） | `apps/web/src/components/settings/settingsSearch.ts:104-137`（`SETTINGS_SECTION_LABELS`，其中 `/settings/memory` 以 getter 形式声明，共 24 项）                                                                                                                                                                                                            |
| 用户文档                         | **60** 篇（`docs/user/*.md`），全仓 docs **87** 篇 Markdown             | 目录计数                                                                                                                                                                                                                                                                                                                                                   |
| 应用与包                         | **5** 个 app（server/web/mobile/desktop/marketing）+ **33** 个 package  | `apps/`、`packages/` 目录计数                                                                                                                                                                                                                                                                                                                              |
| 终端回滚                         | **5000 行 / 8 MiB**                                                     | `apps/server/src/terminal/Manager.ts:107-108`                                                                                                                                                                                                                                                                                                              |
| 单条消息                         | **120,000 字符 / 100 个附件**                                           | `packages/contracts/src/chatAttachment.ts:13-14`                                                                                                                                                                                                                                                                                                           |
| 访客链接有效期                   | **24 小时**                                                             | `packages/contracts/src/guestShare.ts:18`                                                                                                                                                                                                                                                                                                                  |
| 用量历史保留                     | **92 天**（可改）                                                       | `docs/user/usage.md:12`                                                                                                                                                                                                                                                                                                                                    |
| PR 盯守轮询                      | **每 2 分钟**                                                           | `docs/user/source-control.md:66`                                                                                                                                                                                                                                                                                                                           |
| E2EE 握手超时                    | **15 秒**                                                               | `packages/shared/src/socketE2ee.ts:45`（`E2EE_HANDSHAKE_TIMEOUT = "15 seconds"`）                                                                                                                                                                                                                                                                          |
| 记忆注入预算                     | 每回合约 **2000 字符**，单条 500 字符                                   | `apps/server/src/memory/memory.ts:83`；`packages/contracts/src/memory.ts:11`                                                                                                                                                                                                                                                                               |
| 版本                             | `0.1.0-npie.5`                                                          | `apps/{server,web,desktop}/package.json`                                                                                                                                                                                                                                                                                                                   |

## 5.4 隐私与安全上可讲的「确定性事实」

- **遥测默认静默且不自带端点**：`apps/server/src/telemetry/AnalyticsService.ts:71-74` —「Npie ships with no analytics project of its own. Both values must be supplied by the operator; an unset endpoint or key means telemetry stays off and nothing leaves the machine.」
- **`DO_NOT_TRACK=1` 优先生效**：`docs/user/telemetry.md:10-11`。
- **用量价格不抓第三方**：`apps/server/src/usage/UsageService.ts:78-81`。
- **Antigravity 额度不碰内部 API / 不伪造 UA**：`apps/server/src/provider/antigravityUsageLimits.ts:22-25`。
- **子智能体权限不可越级**：`docs/user/subagents.md:19`。
- **worktree 布局命令需人工批准且智能体不能自批**：`docs/user/multi-repo-projects.md:82-86`。
- **访客看不到 diff / 文件浏览器，也不能批审批**：`docs/user/guest-links.md:19`。
- **E2EE 指纹变即断连**：`packages/shared/src/socketE2ee.ts:59-61`（`E2eeIdentityMismatchError`）。

## 5.5 表述示例（可直接改用）

> 嗯哌（Npie）是一个开源的 AI 编程智能体控制台，MIT 许可，基于 T3 Code 源码的开源分支。它不训练模型、不转售 token、不附带任何模型额度：把你已经装好并登录的 10 种编程智能体接进同一个界面，服务端跑在你自己的机器上，代码与提示词直接发往你所选的 provider。桌面、浏览器、手机连的是同一批会话，每个任务可以有自己的 Git worktree；权限按会话四档可调，默认不开遥测。远程连接支持局域网、Tailscale 与 SSH，并可选应用层端到端加密（Ed25519 身份 + XChaCha20-Poly1305，指纹固定，默认关闭）。

---

# 六、附：口径与遗留

## 6.1 文档与代码不一致的地方（写文案以代码为准）

1. **E2EE 与「仅私有传输」在 `docs/user/` 里没有独立文档页**，只在 `README.md:50-52` 与设置 UI 中出现；实现见 `packages/shared/src/socketE2ee.ts`、`apps/server/src/auth/transportSecurity.ts`。
2. **跨会话记忆没有用户文档页**，只有 `README.md:56` 一句与设置页 UI；实现见 `apps/server/src/memory/`、`packages/contracts/src/memory.ts`。
3. **`docs/user/network-calls.md` 未被 `docs/README.md` 索引**，且内容与 `docs/user/telemetry.md` 的默认值口径不同（前者说本 fork 默认完全关闭且不自带端点；后者是上游文案，写到 `ingest.t3.codes`）。**以代码为准**：本 fork 端点默认为空。
4. **`docs/user/updating.md:46`** 写「Update the mobile app via the App Store or Google Play」，但 `docs/user/install.md:69` 明写本 fork 不上架。以上架口径以 `install.md` 与 workflow 为准。
5. **`docs/user/README.md:7,21`** 提到 `app.t3.codes`，那是上游托管域，本 fork 不运营。
6. **`docs/user/telemetry.md:7`** 描述向 `ingest.t3.codes` 上报，属上游事实；本 fork `T3CODE_TELEMETRY_HOST` 默认为空。

## 6.2 尚未核实 / 无法从仓库证实的

- `npx @npie/cli@latest` 的 npm 包是否公开可装：仓库内只能证明打包脚本存在（`scripts/build-npm-launcher.ts:20`、`scripts/npm-launcher/t3.mjs`）。我另查了 npm registry，`@npie/cli` 存在 6 个版本、`latest` 为 `0.1.0-npie.5`（外部核实，2026-11-29；非仓库证据）。**发布网站前请再确认一次**，或直接写「源码构建」。
- 「四个智能体并行不互相覆盖」是 README 的**设计说明**，仓库内没有基准测试数据支撑具体倍数。可讲机制（每任务独立 worktree），不要讲性能数字。
- 仓库内没有任何用户数、下载量、star 数、留存率、性能基准数据。

## 6.3 统计表

| 分级  | 条数   | 编号    |
| ----- | ------ | ------- |
| CORE  | **18** | F01–F18 |
| DIFF  | **24** | F19–F42 |
| NICHE | **19** | F43–F61 |
| 合计  | **61** | —       |

> 编号 F01–F61 连续无缺号，61 条与编号数一致。

## 6.4 使用建议

- **首屏**：F01（控制面）+ F02（十种智能体）+ F03（三端同现场）+ F06（每任务独立工作区）+ F17（自带订阅）。
- **第二屏**：F08 权限、F09 Git、F11 终端、F12 浏览器、F21 子智能体、F34 PR 工作流。
- **差异屏**：F19 + F20（E2EE 与私有传输）单独一屏，但**必须标注默认关闭**。
- **「还有」**：NICHE 全列，按 3–4 列小字排。
- **信任页**：§5.1 许可与 fork 关系 + §5.2 技术栈 + §5.3 规模数字，一条一行。
- **页脚/免责**：必须出现「非官方分支，与 T3 Tools, Inc. 无关联」。
