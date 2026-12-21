---
name: npie-safe-update
description: 安全地把上游 pingdotgg/t3code 的新版本合并进本机 fork，保留「嗯哌 / Npie」品牌改名和全部本地定制。用户说「更新 Npie」「升级源码部署」「同步上游」「拉取新版本」时使用。任何时候都不要手工 git pull + merge，走这个 skill 的流程。
---

# 嗯哌安全更新

本仓库是 `pingdotgg/t3code` 的 fork，做了**品牌改名**（T3 Code → 嗯哌 / Npie）和若干本地定制。
直接 `git pull` 或 `git merge` 会产生大量冲突，并且可能把品牌改名冲掉。

**唯一正确做法**：在隔离分支上重放本地提交，冲突逐个解决，全绿后才切换。

## 先搞清楚分支拓扑（2026-12-21 起按快照提交与同步 tag）

```
upstream  https://github.com/pingdotgg/t3code.git   ← 上游，只读
origin    https://github.com/BannyLon/npie.git      ← 你自己的仓库

main      ← 默认分支，也是实际在发版的分支
npie      ← 同步上游用的工作分支
npie-sync/<版本> ← 附注 tag，指向上次同步完整 rebase 结果的 tip
```

每次同步完成后的三个对象：

- `update/<stamp>`：完整 rebase 结果；`npie-sync/<版本>` 附注 tag 打在它的 tip。
- `npie`：`git commit-tree "update/<stamp>^{tree}" -p origin/npie -m "chore: 同步到上游 <tag>"` 生成的快照提交。
- `main`：`git commit-tree "npie^{tree}" -p origin/main -m "chore: 同步到上游 <tag>"` 生成的快照提交。

`npie` 和 `main` 的内容一致，但提交历史没有共同祖先；**不要 `git branch -f npie main`，
也不要用 `git merge --ff-only update/<stamp>` 落 npie**。同步只带上游和同步 tag 上的完整历史，
main 上后来合入的 PR 要先按第 0 步补到 `npie`；动手前 `git diff npie main --stat` 必须为空。

## 本仓库的历史被重写过，不能直接按 upstream 历史 rebase

这是最容易踩的坑。本地历史剥掉了 GPG 签名，所以**同一个内容对应不同的 SHA**：

- 抽样 300 条上游提交，300 条带 `gpgsig`；本地对应提交 0 条带
- `main` 与 `npie` 是两份独立快照提交历史，**没有共同祖先**；`npie` 只通过旧同步基点
  与上游共享历史，不能据此把整条重写过的历史直接 rebase 到 `upstream/main`。

后果：

```bash
git rebase upstream/main                  # ✗ 从头回放 14001 条，必炸
git rebase --onto <上游tag> <本地基点>     # ✓ 必须显式给基点
```

**下次同步的本地提交**来自上一轮完整 rebase 的同步 tag（见第 0 步的两个来源）：

```bash
# 上一轮同步的完整本地重放提交（例如 v0.1.14）
git log --reverse v0.1.14..npie-sync/v0.1.14
# 快照提交之后 npie 上新补的提交（按补丁内容判断，只补标 + 的）
LAST_SYNC=$(git log origin/main --grep='^chore: 同步到上游' -1 --format=%H)
git cherry -v npie origin/main "$LAST_SYNC"
```

旧流程（没有 `npie-sync/*` tag 的历史同步）才需要从 npie 历史上找「本地基点」。

确认基点的办法（树的哈希必须完全相等）：

```bash
LOCAL_BASE=<上一步的 SHA>
UPSTREAM_SHA=<上游里同一条提交信息的 SHA>
git rev-parse "$LOCAL_BASE^{tree}" "$UPSTREAM_SHA^{tree}"   # 两个值必须相同
```

如果 `upstream` remote 不存在（历史上被清理过），先补上：

```bash
git remote add upstream https://github.com/pingdotgg/t3code.git
```

## 网络

`github.com:443` 直连会超时（`curl 28`），但 `api.github.com` 和
`codeload.github.com` 通常可用。本机有 socks 代理时用它跑 git：

```bash
git -c http.proxy=socks5h://127.0.0.1:10807 fetch upstream main --tags
```

代理端口从 `scutil --proxy` 的 `SOCKSPort` 读，别写死。

## 铁律

1. **先备份再动任何东西。** 没备份成功就停止。
2. **永远不直接在 `npie` 上 rebase。** 在临时分支上做，成功后才移动分支指针。
3. **任何一步失败，立刻回滚**，不要试图「修一修继续」。
4. **`vp run check:changed` 必须通过**才算更新成功。不要跑全量检查，CI 管那个。
5. **不要动 `~/.t3/userdata`**（用户真实数据）。

## 执行流程

### 第 0 步：把 main 上自上次同步以来的改动补回 npie

同步只跟上游走，**不会**把 main 上的改动带过去。PR 合进 main 之后、
开始 rebase 之前，必须先让 npie 与 origin/main 内容一致，否则同步收尾时
`git diff npie main --stat` 不为空，而且 main 上的改动会被直接覆盖掉。

下次同步要重放的本地提交由两部分组成：

1. **上一次同步的完整重放结果**：`git log --reverse <上一个 upstream tag>..npie-sync/<版本>`
   （例如 `git log --reverse v0.1.14..npie-sync/v0.1.14`）。`npie-sync/<版本>` 打在完整
   rebase 结果上，不是打在快照提交上。
2. **快照提交之后 npie 上新补的提交**：先取 main 上最后一个快照提交
   `LAST_SYNC=$(git log origin/main --grep='^chore: 同步到上游' -1 --format=%H)`，再用
   `git cherry -v npie origin/main "$LAST_SYNC"` 按补丁内容判断哪些还没补到 npie；
   只处理标 `+` 的。

**不能用 `npie..origin/main` 当范围。** npie 和 main 没有共同祖先，
这个写法会把 main 的全部历史（约 59 条）都列出来，不是「自上次同步以来」。
边界要用 main 上最后一个同步提交：它的标题是 `chore: 同步到上游 <tag>`。

**也不能对范围里所有提交无脑 cherry-pick。** 已经补到 npie 的提交会被
重复 replay：要么空提交，要么冲突。用 `git cherry` 按**补丁内容**比对
（不是按 SHA，两边没有共同祖先），只处理标 `+` 的。

```bash
git -c http.proxy=socks5h://127.0.0.1:10807 fetch origin

# 1) 找边界
LAST_SYNC=$(git log origin/main --grep='^chore: 同步到上游' -1 --format=%H)
[ -z "$LAST_SYNC" ] && echo "找不到上次同步提交，停下报告" && exit 1

# 2) 校验边界：该提交的 tree 必须等于当时 npie 的 tree
#    （main 的同步提交是「内容取自 npie」，所以 main 历史里应该有同 tree 的提交）
LAST_TREE=$(git rev-parse "$LAST_SYNC^{tree}")
git log npie --format='%H %T' | awk -v t="$LAST_TREE" '$2==t {found=1} END {exit !found}' \
  || { echo "LAST_SYNC 的 tree 在 npie 历史里找不到，边界不可信，停下报告"; exit 1; }

# 3) 按补丁内容比对：+ 需要补，- 说明 npie 里已有等价提交，跳过
git cherry -v npie origin/main "$LAST_SYNC"

# 4) 只 pick 标 + 的（--reverse 保证从旧到新；-x 留下来源记录）
git switch npie
PICK=$(git rev-list --reverse "$LAST_SYNC"..origin/main \
  | grep -Fxf <(git cherry npie origin/main "$LAST_SYNC" | awk '$1=="+" {print $2}') || true)
[ -n "$PICK" ] && git cherry-pick -x $PICK

# 5) 必须为空才能往下走
git diff npie origin/main --stat
```

**一律用 `git cherry-pick -x`。** 它会在提交正文留下
`(cherry picked from commit <sha>)`，以后能直接对上来源提交，
`git cherry` 的 `-` 判定也更好核对。

实测（2026-12-11）：`LAST_SYNC=049aa7ef6d`，
`git cherry -v npie origin/main "$LAST_SYNC"` 输出
`- 9d346eb934 docs: add npie fork maintenance rules (#1)`——PR #1 已补过，
标 `-`，不会再被重复 pick；耗时约 1.4 秒。同一时刻
`npie..origin/main` 会列出 59 条。

**下面任一情况都停下报给用户，不要自行合并或挑选**：找不到 `LAST_SYNC`、
`LAST_SYNC^{tree}` 在 npie 历史里找不到、cherry-pick 有冲突、
**cherry-pick 产生空提交**（说明该提交其实已被补过，`git cherry` 判错或
补丁被后续改动抵消；**不要用 `--allow-empty` 硬提交**，停下来报告）、
最后 `git diff npie origin/main --stat` 不为空。

### 第 1 步：备份

```bash
cd "$(git rev-parse --show-toplevel)"
STAMP=$(date +%Y%m%d-%H%M)
git branch "backup/pre-update-$STAMP" npie
git bundle create ".backup/pre-update-$STAMP.bundle" --all
git stash push -u -m "pre-update-$STAMP"   # 仅当有未提交改动
```

确认 `.backup/pre-update-$STAMP.bundle` 存在且非空才继续。记录 `$STAMP`。

### 第 2 步：看上游有什么

```bash
# 记得带代理（见上面「网络」一节）
git -c http.proxy=socks5h://127.0.0.1:10807 fetch upstream main --tags

# 无共同祖先，npie..upstream/main 会把整个上游都算进来（一万多条），
# 要用本地基点量真实落后量：
git rev-list --count <本地基点>..<上游tag>
git rev-list --count <本地基点>..<上游tag> --no-merges
```

把提交数和版本变化告诉用户，**等用户确认再继续。不要自动往下走。**

### 第 3 步：在临时分支上重放

```bash
# 从上一个同步 tag 的完整 rebase 结果开工，而不是从 npie 的快照提交历史重放
git switch -c "update/$STAMP" "npie-sync/<上一个版本>"
git rebase --onto <新上游tag> <上一个上游tag>
# 再按固定顺序 cherry-pick -x 第 0 步列出的「快照提交之后 npie 上新补的提交」
```

**分步走，别一口气跳到最新版。** 实测：从同一个基点出发，
先到 `v0.1.13` 只有 6 个冲突文件，直接到 `v0.1.14` 有 344 个。
先跟最近的一个稳定版，验证通过、全绿、能跑起来，再推下一个。

历史上第一次还没有 `npie-sync/*` tag 的同步使用旧方式：
`git switch -c "update/$STAMP" npie && git rebase --onto <上游tag> <本地基点>`。

### 第 4 步：解决冲突

冲突几乎一定出现在品牌改名碰过的文件。按优先级：

**A. 品牌文案冲突**（i18n、branding、应用名）
→ **保留本地改名**。上游改了英文原文时，用上游的新句子，套回本地品牌词。

**特别注意：上游新增的文案永远不会被历史里的品牌改名提交覆盖。**
品牌改名是过去的一次性提交，上游后来新写的 `T3 Code` 它没机会处理。
实测踩过：`AntigravityDriver.ts` 里上游新加的
`only serves allowlisted editors, not T3 Code` 一直漏网，直到测试断言对不上。
冲突解决完必须全仓复查一遍：

```bash
grep -rn "T3 Code\|T3 Connect\|T3 Chat" --include='*.ts' --include='*.tsx' apps/ packages/ | head
```

**B. i18n 翻译文件**（`*/i18n/translations/*.json`）
→ **这些是生成物，冲突时一律取上游一侧，最后统一重新生成。** 不要手工合 JSON，
也不要逐个文件挑行——一次更新里这类文件会反复冲突十几轮。

一个循环把它们清掉（只解 i18n，遇到非 i18n 冲突就停下交给人）：

```bash
while :; do
  conf=$(git diff --name-only --diff-filter=U)
  [ -z "$conf" ] && { echo DONE; break; }
  other=$(echo "$conf" | grep -v 'i18n/translations' || true)
  [ -n "$other" ] && { echo "需人工: $other"; break; }
  echo "$conf" | while read -r f; do git checkout --ours -- "$f" && git add "$f"; done
  GIT_EDITOR=true git rebase --continue || true
done
```

rebase 全部重放完后，再重新生成三套目录（缺一不可，三个 app 的脚本不同）：

```bash
(cd apps/web && vp run i18n:generate)
(cd apps/mobile && vp run i18n:generate)
(cd apps/desktop && vp run i18n:generate)   # desktop 走自己的 node 脚本
```

生成只清理源语言（`en.json`），因为源码里已经是 Npie。**其余语种里上游新带进来的
品牌词要另外套 rebrand**，然后用 `vp run i18n:check` 确认目录与源码一致。

**C. 普通代码冲突**
→ 取上游逻辑，只保留本地定制的那几行。看不懂就停下来问用户，**不要猜**。

两个反复出现、且必须按上游办的形态：

- **`DU`（deleted by us / modified by them）**：上游整块删掉了某个文件或子系统，
  本地只是给它加过字段。跑 `git log --oneline <基点>..<上游tag> --diff-filter=D -- <file>`
  看上游的删除理由；确认没人再引用后 `git rm --force <file>`。
- **上游重命名/替换了 API**：本地那几行顺着新 API 改，不要保旧的。

**D. 生成物快照**
→ `agentContextBudget.json` 这类由测试测量出来的文件，**不要按字面挑一边**。
取任意一侧通过编译，跑对应测试拿到实测值再写入：

```bash
vp test run apps/server/src/provider/AgentContextBudget.test.ts   # 失败输出里就有实测值
```

**E. 品牌常量**
→ 保留本地值（见下方「品牌常量」）。

每解决一个文件：

```bash
git add <file>
# 确认没有冲突残留再 continue
grep -rn '^<<<<<<< \|^>>>>>>> ' --include='*.ts' --include='*.tsx' --include='*.json' apps/ packages/ | wc -l   # 必须 0
GIT_EDITOR=true git rebase --continue
```

### 第 5 步：验证（缺一不可）

```bash
# 1. 品牌不变量（这个脚本是权威，别自己 grep）
bash scripts/check-fork-invariants.sh

# 2. i18n 目录与源码一致
vp run i18n:check

# 3. 类型检查
vp run typecheck

# 4. 格式与 lint（合并后行宽变化会带出一批 fmt 问题，先 vp fmt 再 check）
vp fmt && vp run fmt:check
vp run lint          # 目标 0 error；warning 若是上游既有就不用管

# 5. 只检查改动的
vp run check:changed
```

`check:changed` 里的 `test` 会超时（462 个文件、900s 上限），
这是「超时不是失败」，要单独跑受影响的那几个包：

```bash
vp test run <改过的目录>/...
```

**本机 `LANG=zh_CN` 会让几个依赖星期的测试假失败**（实际输出「周四」，
期望「Thu」）。判定方法：

```bash
env LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 vp test run <失败的测试文件>
```

英文环境下通过就与本合并无关，不要为了它改代码。

### 第 6 步：落到两个分支

两个分支在跟之前已经对齐（见开头「分支拓扑」），所以同步做完后**两边内容应该一致**。
**npie 和 main 都改用 `commit-tree` 在各自远端父提交上生成内容相同的快照提交，再普通快进。**
不要对 npie 用 `git merge --ff-only update/$STAMP`：rebase 后的临时分支不是 `origin/npie`
的后代（它们的 merge-base 是更早的 upstream tag），那样无法普通快进。

**不要 `git branch -f main npie`。** main 是发版分支，它必须始终是 `origin/main`
的快进，指针一挪就会让 main 和远端分叉，之后只能 force push——那是禁止的。

```bash
# 冲突解决和验证产生的改动，单独落一个提交，别混进 rebase 历史
git add -A && git commit -m "chore: 同步上游 <版本>，修复合并后遗留的品牌与预算"

# 保存完整 rebase 历史：附注 tag 指向临时分支的 tip，供下次同步重放本地提交
git tag -a "npie-sync/<版本>" "update/$STAMP" \
  -m "v<版本> + npie 本地提交的完整 rebase 结果，下次同步以此为起点"

# npie 用 commit-tree 在 origin/npie 上生成快照提交，树取自 update
NEW_NPIE=$(git commit-tree "update/$STAMP^{tree}" -p origin/npie \
  -m "chore: 同步到上游 <tag>")
git switch npie && git merge --ff-only "$NEW_NPIE"

# main 用 commit-tree 在 origin/main 上生成快照提交，树取自 npie
NEW=$(git commit-tree "npie^{tree}" -p origin/main -m "chore: 同步到上游 <tag>")
git switch main && git merge --ff-only "$NEW"
```

**提交标题必须严格保持 `chore: 同步到上游 <tag>`。** 第 0 步靠
`--grep='^chore: 同步到上游'` 找边界，标题一改，下次就找不到边界、
整个流程会在第 0 步停下。不要加前缀、后缀，不要换措辞。

推送前验证（两条都必须过，任一不通过就停下）：

```bash
git diff npie "$NEW" --stat     # 必须为空：两边内容一致
git log --format='%H %P' -1 "$NEW"   # 必须只有一个父：origin/main
git log --format='%H %P' -1 "$NEW_NPIE"  # 必须只有一个父：origin/npie
git diff "update/$STAMP" npie --stat    # 必须为空：npie 与完整 rebase 结果内容一致
git merge-base --is-ancestor origin/npie npie
git merge-base --is-ancestor origin/main main
git merge-base --is-ancestor "$NEW_NPIE" npie
git merge-base --is-ancestor "$NEW" main
```

推送前确认远端没有同名同步 tag，然后普通推送（远端是祖先，不需要 force）：

```bash
git ls-remote --tags origin "refs/tags/npie-sync/<版本>*"   # 必须无输出
git push origin npie main
git push origin "refs/tags/npie-sync/<版本>"
```

**禁止 force push。如果 `git push` 被拒**，说明远端有本地没有的提交，
停下来问用户，不要 `--force`。

告诉用户**重启应用**才生效（源码部署要重新构建）。

## 回滚

任何一步出错：

```bash
git rebase --abort 2>/dev/null
git switch npie
git reset --hard "backup/pre-update-$STAMP"
git stash pop 2>/dev/null || true
```

分支乱了就用 bundle：

```bash
git bundle verify ".backup/pre-update-$STAMP.bundle"
```

## 品牌替换

更新后如果品牌痕迹回来了：

```python
import re

# 法律实体与商标必须原样保留，不能被品牌替换碰到。
PROTECTED = ["T3 Tools, Inc.", "T3 Tools", "T3CODE_HOME", "T3CODE_PORT"]

def rebrand(text: str) -> str:
    # 先把受保护的片段换成占位符，替换完再换回来。
    for i, keep in enumerate(PROTECTED):
        text = text.replace(keep, f"\x00KEEP{i}\x00")
    # 顺序有讲究：先整串，再拆开的，最后才是一般的 T3 X。
    # 反过来做会把 "T3 Code" 变成 "Npie Npie"。
    text = text.replace("T3 Code", "Npie")
    text = text.replace("T3 Connect", "Npie Connect")
    text = text.replace("T3 Chat", "Npie")
    text = re.sub(r"\bT3 (?=[A-Za-z])", "Npie ", text)
    text = re.sub(r"\bT3\b", "Npie", text)
    for i, keep in enumerate(PROTECTED):
        text = text.replace(f"\x00KEEP{i}\x00", keep)
    return text
```

这个函数是幂等的（已实测：`Npie` 不会被二次加工），重复跑无害。
但它**只处理品牌词**，不做别的清洗，别指望它修好别的冲突。

`LICENSE`、`TRADEMARK.md`、`SECURITY.md`、`CONTRIBUTING.md` 里的法律实体名
（`T3 Tools, Inc.`）**一个字都不要动**。那是授权条款的当事人，改了就是改合同。

## 品牌常量（冲突时以此为准）

| 位置                                         | 值                                                                                 |
| -------------------------------------------- | ---------------------------------------------------------------------------------- |
| `apps/web/src/branding.ts`                   | `APP_BASE_NAME = "Npie"`、`APP_BASE_NAME_EN = "Npie"`、`APP_BASE_NAME_ZH = "嗯哌"` |
| `apps/desktop/package.json`                  | `productName: "嗯哌 (Beta)"`                                                       |
| `apps/desktop/scripts/electron-launcher.mjs` | `appBaseName = ... "嗯哌" : "Npie"`                                                |
| `scripts/build-desktop-artifact.ts`          | 打包名 Npie                                                                        |

## 已知会冲突的文件

2026-12-06 那次（v0.1.12 → v0.1.13）实测：107 条本地提交，
344 个冲突文件（排除 `.repos`），其中：

- 209 个是纯品牌改名 → 品牌替换脚本可重放
- 134 个有实质定制，约 8600 行非品牌改动
- 11 个是 i18n 目录 → 取上游后重新生成

- `apps/web/src/i18n/translations/*.json`（10 个语言 × 3 个 app）
- `apps/web/src/branding.ts`、`apps/desktop/src/app/DesktopAppIdentity.ts`
- `apps/desktop/package.json`（productName）
- `apps/desktop/scripts/electron-launcher.mjs`
- `scripts/build-desktop-artifact.ts`
- `apps/server/src/telemetry/AnalyticsService.ts`（遥测字段名，本地是 `ingestKey`）
- `apps/server/src/provider/agentContextBudget.json`（测量快照）
- `apps/web/src/components/chat/ModelListRow.tsx` 等用量/模型选择面板

这些冲突时**优先保留本地品牌值**。

## 排出来的东西要清掉

探针 worktree 用完必须删，`git worktree remove --force`；
`.backup/*.bundle` 是 485MB 级别的，确认更新成功后可以删旧的。
**注意**：在 worktree 里跑 `git rebase` 会把**主仓库的分支指针**一起改掉
（`refs/heads/main` 指向新的 rebase 结果），收尾要核对 `git rev-parse main npie`。

## 不要做的事

- 不要 `git pull` 后直接 merge
- 不要用 `git rebase upstream/main`（无共同祖先，会回放一万多条）
- 不要拿本地 tag（`v0.1.12` 等）当基点，那是重写前的旧历史
- 不要 `git checkout --theirs` 整个目录了事（会丢本地定制）
- 不要在原始分支上直接 rebase（先建 `update/$STAMP`）
- 不要跳过 `vp run check:changed`
- 不要为了 `LANG=zh_CN` 导致的星期待测失败去改代码
- 不要 `git push --force`
- 不要动 `~/.t3/userdata`
