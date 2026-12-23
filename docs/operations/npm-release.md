# npm 发布手册（@npie/cli）

Npie 的 GitHub Release 只发布源码归档和校验文件，**不发布 npm 包**。`@npie/cli` 由维护者手动构建、检查并发布；必须先让对应版本的 GitHub Release 成功，再执行本手册。

## 前置条件

1. 对应 tag 的 GitHub Release 已成功发布，且 `Release` workflow 的 `source-archive` 作业通过。
2. Release 附件中存在：
   - `npie-v<版本>-source.tar.gz`
   - `SHA256SUMS.txt`（其中包含 `npie-v<版本>-source.tar.gz` 的 SHA-256 校验值）
3. 本地工作区干净，并位于要发布的 tag 对应的提交（或包含该提交的 `main`）。
4. 版本号与 tag 一致（去掉开头的 `v`），例如 tag `v0.1.0-npie.12` 对应版本 `0.1.0-npie.12`。
5. 本机有 Node.js 24.10+，npm 已登录，且账号有 `@npie/cli` 的发布权限。
6. 发布前先记录当前 dist-tags 和上一个正常版本，便于出错时回退：

   ```bash
   npm view @npie/cli dist-tags --json
   ```

## 构建

在仓库根目录执行：

```bash
node scripts/build-npm-launcher.ts --version "0.1.0-npie.12" --output-dir npm-packages
```

输出：

- `npm-packages/npie-cli.tgz`：实际要发布的 tarball
- `npm-packages/@npie__cli/`：解包后的暂存目录，不需要提交

`npm-packages/` 是临时构建产物，发布后删除，不要提交到仓库。

## 发布前检查

### 1. 检查文件列表

```bash
tar -tzf npm-packages/npie-cli.tgz
```

正常应包含：

```text
package/
package/bin/
package/dist/
package/README.md
package/package.json
package/dist/bin.mjs
package/bin/t3.mjs
```

确认入口 `package/bin/t3.mjs`、`package/dist/bin.mjs`、`package/package.json` 和 `package/README.md` 都在，且没有多出源码、密钥、`.env` 或本地构建缓存。

### 2. 检查 package.json

```bash
tar -xzOf npm-packages/npie-cli.tgz package/package.json
```

逐项确认：

- `"name": "@npie/cli"`
- `"version"` 与本次版本完全一致
- `"bin": { "npie": "bin/t3.mjs" }`
- `"engines": { "node": ">=24.10" }`
- `"files": ["bin", "dist"]`
- `repository` / `homepage` 指向 `BannyLon/npie`
- `"t3code": { "databaseMigration": ... }` 是当前服务端最高 migration id（v0.1.0-npie.12 为 `130`）

检查通过后，再继续发布。

## 发布

先用 `next` 标签发布，避免验证前影响默认的 `latest`：

```bash
npm publish --access public --tag next ./npm-packages/npie-cli.tgz
```

如果 npm 账号开启了 2FA，`npm publish` 和 `npm dist-tag add` 都需要追加 `--otp=<验证码>`。

## 验证

确认 npm 上的版本、engines 和 dist-tags：

```bash
npm view @npie/cli@0.1.0-npie.12 version engines dist-tags --json
```

用真实用户入口做一次快速验证，并在临时 HOME 下运行，避免污染真实数据目录（首次会下载对应源码并构建，需要几分钟）：

```bash
TMP=$(mktemp -d) && HOME=$TMP T3CODE_HOME=$TMP/.npie npx -y @npie/cli@0.1.0-npie.12 --help
rm -rf "$TMP"
```

验证通过后，把 `latest` 和 `next` 都指向新版本：

```bash
npm dist-tag add @npie/cli@0.1.0-npie.12 latest
npm dist-tag add @npie/cli@0.1.0-npie.12 next
npm view @npie/cli dist-tags --json
```

最终 `latest` 与 `next` 都应指向新版本；`npx @npie/cli@latest` 和 `npm i -g @npie/cli` 才能拿到本次发布。

## 发错时处理

**不要 `npm unpublish`。** 已发布的版本不要复用，也不要试图覆盖。

1. 如果发布后发现内容有问题，先把 `latest` 和 `next` 移回上一个正常版本：

   ```bash
   npm dist-tag add @npie/cli@<上一个正常版本> latest
   npm dist-tag add @npie/cli@<上一个正常版本> next
   npm view @npie/cli dist-tags --json
   ```

2. 在仓库修复问题，把版本号递增到下一个序号（例如 `0.1.0-npie.13`），重新走 GitHub Release 和本手册的流程发布新版本。
3. 如果 `npm publish` 已成功但后续 `dist-tag` 操作失败，不要重发同一版本；直接检查并手动修正 dist-tags。
4. 如果 GitHub Release 尚未成功就误发布了 npm 包，同样不要 `npm unpublish`；先补齐对应 Release（launcher 需要下载该版本的源码归档和 `SHA256SUMS.txt`），或尽快发布下一个版本并移动 dist-tags。
