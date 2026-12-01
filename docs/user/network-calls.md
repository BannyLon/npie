# 网络请求说明

嗯哌（Npie）是一层**控制面**：它驱动你机器上已经装好、已经登录的编程智能体命令行工具
（Claude Code、Codex、Cursor 等）。它本身不调用模型 API——提示词和代码由你选择的智能体
直接发往它们各自的提供方。

这份文档按代码说明什么情况下会访问网络。

## 遥测：默认关闭

应用内置了遥测模块，但**默认完全关闭**：

- 上报地址（`T3CODE_TELEMETRY_HOST`）默认为空
- 上报密钥（`T3CODE_TELEMETRY_KEY`）默认为空
- 两者都未配置时，遥测不会发送任何数据

代码里**没有硬编码任何第三方统计服务的上报地址**（没有 PostHog、Sentry 等默认端点）。
只有你自己设置上面两个环境变量，遥测才会工作，且数据只发往你指定的地址。

## 会产生的网络请求

### 1. 智能体提供方（由你配置）

这是主要流量，但**由智能体命令行工具发出，不是 Npie 直接发**：当你运行一个会话时，
本机已安装的智能体把它登录的服务（Anthropic、OpenAI、OpenRouter 等）当作模型后端。
本地模型端点（Ollama 等）只走本机。

### 2. 模型目录与价格信息：默认不发请求

模型清单随源码打包在 `apps/server/src/provider/model-manifest.json`，开箱即用。
只有当你显式设置 `T3CODE_MODEL_MANIFEST_URL` 指向自己的目录服务，且开启
`enableProviderUpdateChecks`，才会去拉取远端目录；默认不会访问 `api.openai.com`、
OpenRouter 或 Hugging Face。

### 3. GitHub（只读）

- 检查更新：`api.github.com` 查询最新 release（只读，不会自动下载或安装）
- 首次通过 npm 启动器运行时，会从 GitHub release 下载源码包并校验 `SHA256SUMS.txt`

### 4. 远程访问（仅当你启用时）

- 局域网直连：只走你的本地网络
- Tailscale：走你自己的 Tailscale 网络
- 自建中继：走你配置的 `T3CODE_RELAY_URL`

本分支不提供托管中继服务；未配置时不会有相关连接。

### 5. Markdown 渲染

渲染消息里的 Markdown 时，若内容包含远程图片或媒体，浏览器/客户端会按作者指定的地址
加载它们——这会让该地址看到你的网络位置。详见 [SECURITY.md](../../SECURITY.md)。

### 6. 移动端通知（仅当你启用时）

若在手机端开启通知，客户端会连到其配置的通知/中继服务；默认未配置时不会连接。

### 7. 托管安装与登录（特定提供方）

这些请求由 Npie 自己发出，不是你的智能体在调用模型 API：

- **Antigravity**：从 Google Cloud Run 上的更新清单
  （`antigravity-cli-auto-updater-*.run.app/manifests`）检查版本，并从
  `storage.googleapis.com` 下载 CLI 程序。下载带 `sha512` 校验。
- **托管 Codex**：在"托管 Codex"模式下，Npie 完成 ChatGPT 登录、保管与续期令牌，
  并自动安装 Codex 程序；令牌随后用于 `api.openai.com`。相关凭据存放在服务端数据目录
  的 `userdata/secrets/` 下（默认 `~/.npie/userdata/secrets/`）。

这些只在对应提供方启用时发生，不是遥测。

## 不会做的事

- 不会在后台偷偷上报你的对话内容
- 不会把使用数据发往任何默认服务器
- 不会在没有你配置的情况下连接第三方统计服务
- 不会自动下载安装官方版本覆盖你的本地修改

## 如何确认

不设置 `T3CODE_TELEMETRY_HOST` / `T3CODE_TELEMETRY_KEY`，用网络监控工具观察出站连接，
即可确认只有你主动触发的流量。
