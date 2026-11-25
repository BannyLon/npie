---
name: npie-safe-update
description: 安全地把上游 pingdotgg/t3code 的新版本合并进本机 fork，保留「嗯哌 / Npie」品牌改名和全部本地定制。用户说「更新 T3 Code」「升级源码部署」「同步上游」「拉取新版本」时使用。任何时候都不要手工 git pull + merge，走这个 skill 的流程。
---

# 嗯哌安全更新

本仓库是 `pingdotgg/t3code` 的 fork，做了**品牌改名**（T3 Code → 嗯哌/Npie）和若干本地定制。
直接 `git pull` 或 `git merge origin/main` 会产生大量冲突，并且可能把品牌改名冲掉。

**唯一正确做法**：在隔离分支上用 `git rebase` 重放本地提交，冲突逐个解决，全绿后才切换。

## 铁律

1. **先备份再动任何东西。** 没备份成功就停止。
2. **永远不直接在 `update-upstream` 上 rebase。** 在临时分支上做，成功后才移动分支指针。
3. **任何一步失败，立刻回滚到备份分支**，不要试图「修一修继续」。
4. **`vp run check:changed` 必须通过**才算更新成功。CI 全量检查不要跑。
5. **不要动 `~/.t3code-dev`**（用户真实数据）。

## 执行流程

### 第 1 步：备份

```bash
cd /Users/habhy/Sites/t3code
STAMP=$(date +%Y%m%d-%H%M)
git branch "backup/pre-update-$STAMP"
git bundle create ".backup/pre-update-$STAMP.bundle" --all
git stash push -u -m "pre-update-$STAMP"   # 仅当有未提交改动
```

记录 `$STAMP`，后面回滚要用。确认 `.backup/pre-update-$STAMP.bundle` 存在且非空才继续。

### 第 2 步：看上游有什么

```bash
git fetch origin main
git log --oneline HEAD..origin/main | head -40
git log --oneline HEAD..origin/main | wc -l
```

把提交数和版本变化告诉用户，等用户确认要不要继续。**不要自动继续。**

### 第 3 步：在临时分支上 rebase

```bash
git switch -c "update/$STAMP" update-upstream
git rebase origin/main
```

### 第 4 步：解决冲突（核心）

冲突几乎一定出现在品牌改名碰过的文件。按这个优先级处理：

**A. 品牌文案冲突**（i18n、branding、应用名）
→ **保留本地改名**。上游改了英文原文时，用上游的新句子，把 `T3 Code` 换成 `Npie`、
`T3 X` 换成 `Npie X`、`a Npie` 换成 `an Npie`。

**B. i18n 翻译文件冲突**（`*/i18n/translations/*.json`）
→ **不要手工合 JSON**。取上游版本，然后重新生成：

```bash
git checkout --theirs apps/web/src/i18n/translations/ 2>/dev/null || true
cd apps/web && vp run i18n:generate
cd ../desktop && vp run i18n:generate
cd ../mobile && vp run i18n:generate
```

再跑一次品牌替换（见「品牌替换脚本」），最后补中文译文。

**C. 普通代码冲突**
→ 取上游逻辑，**只保留本地定制的那几行**。看不懂就停下来问用户，不要猜。

**D. 品牌常量冲突**
→ 保留本地值：`嗯哌` / `Npie`。

每解决一个文件：
```bash
git add <file> && git rebase --continue
```

### 第 5 步：验证（缺一不可）

```bash
# 1. 品牌痕迹应为 0（T3CODE_HOME 等环境变量除外）
grep -rn "T3 嗯哌\|T3 Npie" apps packages --include=*.ts --include=*.tsx \
  | grep -v node_modules | grep -v "\.test\." | grep -v "i18n/translations"

# 2. 品牌常量正确
grep -h "APP_BASE_NAME" apps/web/src/branding.ts apps/desktop/src/app/DesktopAppIdentity.ts

# 3. 类型检查
vp run typecheck

# 4. 只检查改动的
vp run check:changed
```

### 第 6 步：重建并切换

```bash
cd apps/web && vp build && cd ../..
git switch update-upstream
git merge --ff-only "update/$STAMP"
git branch -d "update/$STAMP"
```

告诉用户**重启应用**（`./start-dev.sh`）才会生效。

## 回滚

任何一步出错：

```bash
git rebase --abort 2>/dev/null
git checkout update-upstream
git reset --hard "backup/pre-update-$STAMP"
git stash pop 2>/dev/null || true
```

如果连分支都乱了，用 bundle 恢复：
```bash
git bundle verify ".backup/pre-update-$STAMP.bundle"
```

## 品牌替换脚本

更新后如果发现品牌痕迹回来了，用这个（`packages` 下的可翻译字符串）：

```python
import pathlib, re
def rebrand(t):
    t = t.replace("T3 嗯哌", "嗯哌").replace("T3 Npie", "Npie").replace("T3 Code", "Npie")
    t = re.sub(r"\bT3 (?=[A-Za-z])", "Npie ", t)
    t = re.sub(r"\ba Npie\b", "an Npie", t)
    return t
```

**顺序很重要**：先处理 `T3 嗯哌` / `T3 Npie` 复合形式，再处理 `T3 Code`，
最后才是通用 `T3 X`。否则 `T3 Npie` 会被拆成 `Npie Npie`。

## 已知会冲突的文件

品牌改名碰过 439 个文件，其中上游最常改的：

- `apps/web/src/i18n/translations/*.json`（10 个语言 × 3 个 app）
- `apps/web/src/branding.ts`、`apps/desktop/src/app/DesktopAppIdentity.ts`
- `apps/desktop/package.json`（productName）
- `apps/desktop/scripts/electron-launcher.mjs`（开发模式应用名）
- `scripts/build-desktop-artifact.ts`（打包名）

这些文件冲突时**优先保留本地品牌值**。

## 不要做的事

- 不要 `git pull` 后直接 merge
- 不要 `git checkout --theirs` 整个目录了事（会丢本地定制）
- 不要在 `update-upstream` 上直接 rebase
- 不要跳过 `vp run check:changed`
- 不要动 `~/.t3code-dev`
