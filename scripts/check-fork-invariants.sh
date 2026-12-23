#!/usr/bin/env bash
# Guards the invariants that keep this fork independent from upstream.
# Run after every upstream merge; the npie-safe-update skill calls this.
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
FAILED=0

pass() { echo "OK   $1"; }
fail() { echo "FAIL $1 -- $2"; FAILED=1; }

# A pattern MUST be present in a file.
check() {
  local label="$1" file="$2" pattern="$3"
  if [ -f "$ROOT/$file" ] && grep -qE "$pattern" "$ROOT/$file"; then
    pass "$label"
  else
    fail "$label" "expected pattern not found in $file"
  fi
}

# A pattern must NOT be present.
reject() {
  local label="$1" file="$2" pattern="$3"
  if [ ! -f "$ROOT/$file" ]; then
    fail "$label" "file missing: $file"
  elif grep -qE "$pattern" "$ROOT/$file"; then
    fail "$label" "forbidden pattern found in $file"
  else
    pass "$label"
  fi
}

echo "== Brand constants =="
check "web brand EN is Npie" apps/web/src/branding.ts 'APP_BASE_NAME_EN = "Npie"'
check "web brand ZH is 嗯哌" apps/web/src/branding.ts 'APP_BASE_NAME_ZH = "嗯哌"'
check "desktop brand EN is Npie" apps/desktop/src/app/DesktopAppIdentity.ts 'APP_BASE_NAME_EN = "Npie"'
check "desktop brand ZH is 嗯哌" apps/desktop/src/app/DesktopAppIdentity.ts 'APP_BASE_NAME_ZH = "嗯哌"'
check "productName is 嗯哌" apps/desktop/package.json '"productName": "嗯哌 \(Beta\)"'
check "launcher brand is Npie/嗯哌" apps/desktop/scripts/electron-launcher.mjs 'appBaseName = .*"嗯哌" : "Npie"'

echo "== Provider source branding =="
# Provider driver copy is plain TypeScript (not i18n catalogs); upstream merges can
# reintroduce old brand names into user-visible errors without touching catalogs.
PROVIDER_BRAND_HITS=$(grep -rnE 'T3 (Code|Connect|Chat)' "$ROOT/apps/server/src/provider/Drivers" \
  --include='*.ts' --exclude='*.test.ts' --exclude='*.spec.ts' 2>/dev/null | wc -l | tr -d ' ')
if [ "$PROVIDER_BRAND_HITS" = "0" ]; then
  pass "no upstream T3 brand names in provider driver source"
else
  fail "no upstream T3 brand names in provider driver source" "$PROVIDER_BRAND_HITS references found"
fi

echo "== README =="
# Chinese and English are separate files; each must carry its own brand name.
check "README (zh) has Chinese name" README.md '<h1 align="center">嗯哌 · Npie</h1>'
check "README (en) has English name" README.en.md '<h1 align="center">Npie</h1>'
for readme in README.md README.en.md; do
  reject "$readme has no official download links" "$readme" 't3\.codes'
  reject "$readme has no upstream branding" "$readme" 'T3 Code is an open-source'
done

echo "== i18n =="
# User-visible T3 brand names must not return in translation catalogs.
T3_HITS=$(grep -rlE 'T3 (Code|Connect|Chat|嗯哌|Npie)' \
  "$ROOT/apps/web/src/i18n/translations" \
  "$ROOT/apps/desktop/src/i18n/translations" \
  "$ROOT/apps/mobile/src/i18n/translations" 2>/dev/null | wc -l | tr -d ' ')
if [ "$T3_HITS" = "0" ]; then
  pass "no T3 brand names in i18n catalogs"
else
  fail "no T3 brand names in i18n catalogs" "$T3_HITS files still contain brand names"
fi

echo "== Installer and user docs =="
# A user following the docs must never be told to run the upstream command name.
DOC_CMD_HITS=$(grep -rnE '`t3( |`)' \
  "$ROOT/docs/user" "$ROOT/README.md" "$ROOT/README.en.md" 2>/dev/null | wc -l | tr -d ' ')
if [ "$DOC_CMD_HITS" = "0" ]; then
  pass "no upstream command name in user docs"
else
  fail "no upstream command name in user docs" "$DOC_CMD_HITS references still say t3"
fi
reject "install.sh banner is not upstream" scripts/install.sh 'T3 Code'
check "install.sh reports Npie on success" scripts/install.sh 'Installed Npie'
check "install.sh PATH hint names Npie" scripts/install.sh 'to use Npie here'
reject "install.sh does not fetch upstream-hosted archives" scripts/install.sh 'pingdotgg/t3code'
check "project config filename is npie.json" packages/contracts/src/t3ProjectFile.ts 'T3_PROJECT_FILE_NAME = "npie.json"'
check "default Npie home is ~/.npie" apps/server/src/os-jank.ts 'join\(home, "\.npie"\)'
check "home ownership marker is .npie-home" apps/server/src/os-jank.ts 'HOME_MARKER = "\.npie-home"'
reject "npm README has no upstream command" scripts/npm-launcher/README.md '^t3 '
reject "npm README links a stale branch" scripts/npm-launcher/README.md 'blob/npie/'

echo "== Remote cache =="
# The shared build cache belongs to upstream; a fork must not point at it.
reject "no upstream task-cache endpoint" .task-cache.json 't3-task-cache\.pinglabs\.workers\.dev'

echo "== Hosted relay default-off =="
HOSTED_RELAY_HITS=$(grep -rnE 'relay\.t3\.codes|pk_live_Y2xlcmsudDMuY29kZXMk' "$ROOT/apps" "$ROOT/packages" \
  --exclude='*.test.*' --exclude='*.spec.*' --exclude-dir=node_modules --exclude-dir=dist --exclude-dir=build --exclude-dir=fixtures 2>/dev/null | wc -l | tr -d ' ')
if [ "$HOSTED_RELAY_HITS" = "0" ]; then
  pass "no hardcoded T3 relay URL or Clerk publishable key in source"
else
  fail "no hardcoded T3 relay URL or Clerk publishable key in source" "$HOSTED_RELAY_HITS references found"
fi

echo "== Runtime downloads =="
check "CLI release repository is Npie-owned" \
  packages/shared/src/cliRelease.ts \
  'CLI_RELEASE_REPOSITORY = "BannyLon/npie"'
reject "CLI release repository not upstream" \
  packages/shared/src/cliRelease.ts \
  'CLI_RELEASE_REPOSITORY = "pingdotgg/t3code"'

echo "== Telemetry =="
check "Telemetry ingest key defaults to empty" \
  apps/server/src/telemetry/AnalyticsService.ts \
  'T3CODE_TELEMETRY_KEY.*withDefault\(""\)'
reject "No PostHog dependency" package.json 'posthog'
reject "No Sentry dependency" package.json '@sentry'
check "feedback subject message names the npie command" apps/server/src/feedback/FeedbackReport.ts 'the npie command'

echo "== Icons =="
# Our Npie icons must exist (not the old vector placeholders).
for icon in assets/prod/black-macos-1024.png assets/dev/blueprint-macos-1024.png assets/nightly/nightly-macos-1024.png; do
  if [ -f "$ROOT/$icon" ]; then
    pass "icon exists: $icon"
  else
    fail "icon exists: $icon" "file missing"
  fi
done

echo "== Local private files =="
# These machine-local paths are ignored in .gitignore. `git add -f` can still
# stage them, so fail loudly and name every tracked file if any slips in.
PRIVATE_TRACKED_PATTERN='(^|/)\.(viwork|eval|backup|plans|repos|t3|diag|workbuddy)(/|$)|(^|/)\.session-[^/]*(/|$)|(^|/)npm-packages(/|$)|\.bundle$|(^|/)\.npie-[^/]*\.md$'
PRIVATE_TRACKED=()
while IFS= read -r -d '' file; do
  if [[ "$file" =~ $PRIVATE_TRACKED_PATTERN ]]; then
    PRIVATE_TRACKED+=("$file")
  fi
done < <(git -C "$ROOT" ls-files -z)
if [ "${#PRIVATE_TRACKED[@]}" -eq 0 ]; then
  pass "no local private files are tracked"
else
  fail "no local private files are tracked" "${#PRIVATE_TRACKED[@]} tracked file(s) match .gitignore's local-private block"
  for file in "${PRIVATE_TRACKED[@]}"; do
    printf '     %s\n' "$file"
  done
fi

if [ "$FAILED" -ne 0 ]; then
  echo ""
  echo "Npie invariants violated -- fix before continuing."
  exit 1
fi
echo ""
echo "All Npie invariants hold."
