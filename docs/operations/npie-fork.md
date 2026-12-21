# Npie fork 维护规则（给 Agent 和维护者）

## 身份

- 本仓库是 Npie / 嗯哌，T3 Code (pingdotgg/t3code) 的非官方分支，维护者 Banny (BannyLon)。
- AGENTS.md 中的 "we / maintainers" 在本仓库指 Banny；用户可见处 "T3 Code" 一律为 Npie / 嗯哌。

## 数据安全（最高优先级）

- 本机正在使用的数据目录是 ~/.t3/userdata（statev2.sqlite、settings.json、secrets 等）。只允许读取或复制，禁止写入、禁止对它启动服务、禁止清理。
- ~/.npie 将来可能成为数据目录，同样对待。
- 不得按名称或路径匹配杀进程（见 AGENTS.md）。

## 仓库与分支

- origin = BannyLon/npie。upstream = pingdotgg/t3code，只读，永不推送。
- 所有 gh 命令必须针对 BannyLon/npie（gh 默认仓库已设置，命令中仍显式加 --repo BannyLon/npie）。绝不在上游仓库创建 Issue、PR 或评论。
- main：默认分支与发版分支。日常改动从 main 新建分支，通过 PR 合入 main。
- npie：上游同步专用工作分支，只由 npie-safe-update 流程使用。同步前后 npie 与 main 内容必须对齐（git diff npie main --stat 为空）；两者没有共同祖先，同步后的 npie 和 main 都是用 `git commit-tree` 生成的快照提交。完整 rebase 历史在附注 tag `npie-sync/<版本>` 上，不在 npie 的快照提交历史里。
- 分支命名：feat/… fix/… docs/… i18n/… chore/…，一个分支只做一件事。

## 上游同步

- 只能按 .agents/skills/npie-safe-update/SKILL.md 执行；禁止 git pull upstream、禁止 git merge upstream/main。
- 按上游稳定 tag 逐级前进（先 v0.1.14，再 v0.1.15……），不直接追 upstream/main。
- skill 中的确认点必须停下等用户确认；push 被拒绝时停下询问，禁止 --force。
- github.com:443 直连可能超时，按 skill 中记载的代理方法执行。
- **同步开始前先补齐 main 上的改动，边界是 main 上最后一个同步提交。** 同步只跟上游，不会带 main 上后来合入的 PR。npie 与 main 无共同祖先，`npie..origin/main` 会列出 main 全部历史（约 59 条），不能用。用 `LAST_SYNC=$(git log origin/main --grep='^chore: 同步到上游' -1 --format=%H)` 取边界，再用 `git cherry -v npie origin/main "$LAST_SYNC"` 按补丁内容比对：只 cherry-pick 标 `+` 的，标 `-` 的说明 npie 里已有等价提交，跳过（否则会重复 replay）。最后验证 `git diff npie origin/main --stat` 为空。找不到 `LAST_SYNC`、或其 tree 在 npie 历史里找不到，都停下报给用户，不要自行合并。
- **往 npie 补提交一律用 `git cherry-pick -x`**，让提交正文留下 `(cherry picked from commit <sha>)`，方便以后追溯来源、核对 `git cherry` 的判定。cherry-pick 产生空提交时停下报告，不要用 `--allow-empty` 硬提交。
- **npie 和 main 都不用 `git branch -f`，改用 `git commit-tree` 生成快照提交。** 两者都必须始终是各自远端（`origin/npie` / `origin/main`）的快进；直接挪指针或对 rebase 后的临时分支用 `merge --ff-only` 会失败/分叉，之后只能 force push。分别用 `git commit-tree "update/<stamp>^{tree}" -p origin/npie -m "chore: 同步到上游 <tag>"` 和 `git commit-tree "npie^{tree}" -p origin/main -m "chore: 同步到上游 <tag>"` 生成提交，普通快进到各自分支；推送前验证 `git diff npie <新 main 提交> --stat` 为空、两者各自只有一个父提交、且 `origin/<branch>` 是本地分支祖先。禁止 force push。提交标题必须严格保持 `chore: 同步到上游 <tag>`，上面的边界查找依赖它，改了就找不到边界。
- **每次同步完成后推送附注 tag `npie-sync/<版本>`**（指向 `update/<stamp>` 的完整 rebase tip，不是快照提交），推送前确认远端没有同名 tag。下次同步的本地提交 = `git log --reverse <上一个 upstream tag>..npie-sync/<版本>` 列出的完整重放结果，再加上快照提交之后 npie 上新补的提交（用 `git cherry -v npie origin/main "$LAST_SYNC"` 判断）。具体命令见 skill 第 0 步与第 6 步。

## Fork 不变量（任何同步或改动后都必须成立）

- vp run check:invariants 必须全部 OK；不变量脚本只能增强，不能为了通过而删检查项。
- 品牌：用户可见处为 Npie / 嗯哌；i18n 中不得出现 T3 Code / T3 Connect 等品牌名。
- 下载与更新：CLI_RELEASE_REPOSITORY 必须是 BannyLon/npie；不得引用 t3.codes/install 或 pingdotgg/t3code 下载地址。
- 遥测：默认关闭，ingest key 默认为空；不得引入 PostHog、Sentry。
- 远程构建缓存不得指向上游 task-cache。
- 上游 release.yml 停放在 .github/workflows-disabled/，不得重新启用；上游新增的需要签名或商店凭据的工作流同样停放。

## 日常工作方式

1. 改动先对应一个 BannyLon/npie 的 Issue（没有就创建）。
2. 推送前运行 vp run check:changed 和 vp run check:invariants；不跑全仓检查。
3. 提交和 PR 标题用 Conventional Commits：fix(web): …、feat(server): …、i18n(zh): …、chore(sync): …
4. 界面文案改动同步翻译并运行 vp run i18n:check。
5. PR 正文写明：问题、解决方式、验证方式、影响的端（web / desktop / mobile / server / cli），并写 Closes #N。
6. 只有用户明确要求时才开 PR、合并、打标签、发版、发布 npm、回复 Issue。

## 版本与发版

- 版本格式 0.1.0-npie.<递增序号>（截至 2026-12-10 最新为 .10）。apps/desktop、apps/server、apps/web、packages/contracts 等带 -npie 后缀的包版本必须一致。
- 发布说明写在 .github/release-notes/v<版本>.md（先中文后英文，面向用户）。
- 只从 CI 全绿的 main 提交打 tag v<版本>；release.yml 会校验并发布源码包。
- npm 包 @npie/cli 按自身版本下载 npie-v<版本>-source.tar.gz，因此必须在对应 GitHub Release 成功发布之后再发布，且版本号与 tag 一致（发布前核对 scripts/npm-launcher 的版本）。目前为手动发布，须用户明确授权；dist-tag latest 与 next 指向最新版。
