---
name: npie-safe-update
description: 安全地把上游 pingdotgg/t3code 的新版本合并进本机 fork，保留「嗯哌 / Npie」品牌改名和全部本地定制。用户说「更新 Npie」「升级源码部署」「同步上游」「拉取新版本」时使用。任何时候都不要手工 git pull + merge，走这个 skill 的流程。
---

# 嗯哌安全更新

本仓库是 `pingdotgg/t3code` 的 fork，做了**品牌改名**（T3 Code → 嗯哌 / Npie）和若干本地定制。
直接 `git pull` 或 `git merge` 会产生大量冲突，并且可能把品牌改名冲掉。

**唯一正确做法**：在隔离分支上重放本地提交，冲突逐个解决，全绿后才切换。

## 先搞清楚两个分支和两个 remote

```
upstream  https://github.com/pingdotgg/t3code.git   ← 上游，只读
origin    https://github.com/BannyLon/npie.git      ← 你自己的仓库

main      ← 默认分支。v0.1.0-npie.5 起的历史快照，贡献者面板只算这里
npie      ← 完整历史（含上游全部提交）。同步上游只能从这里做
```

`main` 只有一个初始提交，**不要拿它去 rebase 上游**——它和上游没有共同祖先，
`git rebase` 会把整个仓库变成一团。同步永远在 `npie` 上做，完成后再把结果
快照到 `main`。

如果 `upstream` remote 不存在（历史上被清理过），先补上：

```bash
git remote add upstream https://github.com/pingdotgg/t3code.git
```

## 铁律

1. **先备份再动任何东西。** 没备份成功就停止。
2. **永远不直接在 `npie` 上 rebase。** 在临时分支上做，成功后才移动分支指针。
3. **任何一步失败，立刻回滚**，不要试图「修一修继续」。
4. **`vp run check:changed` 必须通过**才算更新成功。不要跑全量检查，CI 管那个。
5. **不要动 `~/.t3/userdata`**（用户真实数据）。

## 执行流程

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
git fetch upstream main
git log --oneline npie..upstream/main | wc -l
git log --oneline npie..upstream/main | head -40
```

把提交数和版本变化告诉用户，**等用户确认再继续。不要自动往下走。**

### 第 3 步：在临时分支上重放

```bash
git switch -c "update/$STAMP" npie
git rebase upstream/main
```

### 第 4 步：解决冲突

冲突几乎一定出现在品牌改名碰过的文件。按优先级：

**A. 品牌文案冲突**（i18n、branding、应用名）
→ **保留本地改名**。上游改了英文原文时，用上游的新句子，套回本地品牌词。

**B. i18n 翻译文件**（`*/i18n/translations/*.json`）
→ **不要手工合 JSON**。取上游版本后重新生成：

```bash
git checkout --theirs apps/web/src/i18n/translations/ 2>/dev/null || true
(cd apps/web && vp run i18n:generate)
(cd apps/desktop && vp run i18n:generate)
(cd apps/mobile && vp run i18n:generate)
```

再跑「品牌替换」，最后补中文译文。

**C. 普通代码冲突**
→ 取上游逻辑，只保留本地定制的那几行。看不懂就停下来问用户，**不要猜**。

**D. 品牌常量**
→ 保留本地值（见下方「品牌常量」）。

每解决一个文件：

```bash
git add <file> && git rebase --continue
```

### 第 5 步：验证（缺一不可）

```bash
# 1. 品牌不变量（这个脚本是权威，别自己 grep）
bash scripts/check-fork-invariants.sh

# 2. 品牌常量
grep -h "APP_BASE_NAME" apps/web/src/branding.ts
#   期望：APP_BASE_NAME = ... ?? "Npie";  APP_BASE_NAME_EN = "Npie";  APP_BASE_NAME_ZH = "嗯哌"

# 3. 类型检查
vp run typecheck

# 4. 只检查改动的
vp run check:changed
```

### 第 6 步：落到两个分支

先让 `npie` 前进：

```bash
git switch npie
git merge --ff-only "update/$STAMP"
git branch -d "update/$STAMP"
```

再把结果快照到 `main`。**不要用 `git merge`**——`main` 与 `npie` 没有共同祖先，
`merge -s ours` 虽然能保留 `main` 的提交，但会让 `git log main` 把 npie 的
14000 多条历史一起吐出来，等于白做。正确做法是只取树：

```bash
git switch main
git read-tree -u --reset npie    # 工作区与索引对齐到 npie 的树，不动 main 的历史
git commit -m "chore: 同步到上游 <版本>"
```

验证（两条都必须过）：

```bash
git diff npie main --stat      # 必须为空：代码一致
git rev-list --count main      # 必须很小：历史没被污染
```

告诉用户**重启应用**才生效。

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

品牌改名碰过 439 个文件，上游最常改的：

- `apps/web/src/i18n/translations/*.json`（10 个语言 × 3 个 app）
- `apps/web/src/branding.ts`、`apps/desktop/src/app/DesktopAppIdentity.ts`
- `apps/desktop/package.json`（productName）
- `apps/desktop/scripts/electron-launcher.mjs`
- `scripts/build-desktop-artifact.ts`

这些冲突时**优先保留本地品牌值**。

## 不要做的事

- 不要 `git pull` 后直接 merge
- 不要在 `main` 上 rebase 上游（两者无共同祖先）
- 不要 `git checkout --theirs` 整个目录了事（会丢本地定制）
- 不要在 `npie` 上直接 rebase
- 不要跳过 `vp run check:changed`
- 不要动 `~/.t3/userdata`
