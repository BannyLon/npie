# @npie/cli

**嗯哌 · Npie —— 开源的 AI 编程智能体控制台。**

The command-line entry point for [Npie](https://github.com/BannyLon/npie). It keeps a source
checkout on your machine, builds the server once, and runs it. Your code, prompts and keys stay
local; the server runs where your code is, and desktop, browser and phone connect to it.

## 用法

```bash
npx @npie/cli@latest          # 首次运行会拉取源码并构建，需要几分钟
```

装成全局命令：

```bash
npm install -g @npie/cli
npie                          # 启动服务端并打开 Web 界面
npie serve                      # 只启动服务端
npie pair                       # 生成配对链接，供手机或其它设备连接
```

## 它做了什么

第一次运行 `npie` 时，它会：

1. 从 GitHub 下载对应版本的源码
2. 运行 `pnpm install --frozen-lockfile`
3. 构建服务端
4. 启动它

源码放在 `~/.npie-cli/source/<version>`，每个版本一个目录，构建完成后打上标记；再次运行会直接复用。

想换位置就设 `NPIE_HOME`。

## 前置要求

|         |                                                                       |
| ------- | --------------------------------------------------------------------- |
| Node.js | **24.10 或更新**（`node --version` 检查）                             |
| pnpm    | 通过 `corepack enable pnpm` 启用（Node 24 自带；Node 25+ 需单独安装） |
| 磁盘    | 首次构建约需 1.5 GB（依赖 + 产物）                                    |
| 智能体  | 至少安装并登录一个，例如 `claude auth login` 或 `codex login`         |

## 为什么要先构建

Npie 目前只发布源码。预编译二进制需要 macOS 与 Windows 的代码签名证书，这个项目还没有。
与其发一个跑不起来的包，不如老实把构建放在这里——过程慢一点，但每一步都是透明的。

拿到签名证书后，这里会改成下载预编译版本，命令不变。

## 可能遇到的问题

**`pnpm: command not found`**
Node 24 执行 `corepack enable pnpm` 后重试；Node 25 起不再自带 corepack，请按 pnpm 官网单独安装。

**`ERR_PNPM_OUTDATED_LOCKFILE`**
源码包与锁文件不匹配，属于发布缺陷（源码包固定且有校验，重试或换版本都无效）。请到项目 Issues 反馈。

**构建卡住或失败**
删掉对应版本的目录再试：`rm -rf ~/.npie-cli/source/<version>`。

**公司网络装不上依赖**
设置 `npm_config_registry` 指向你的镜像，Npie 只是沿用 pnpm 的配置。

## 链接

- [项目主页](https://github.com/BannyLon/npie)
- [安装说明](https://github.com/BannyLon/npie/blob/main/docs/user/install.md)
- [常见问题](https://github.com/BannyLon/npie/blob/main/docs/user/faq.md)

## 许可

MIT。嗯哌是 [T3 Code](https://github.com/pingdotgg/t3code) 的开源分支，上游商标归 T3 Tools, Inc. 所有。
