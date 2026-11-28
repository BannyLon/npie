#!/usr/bin/env bash
# Guards the invariants that keep this fork independent from upstream.
# Run after every upstream merge (the npie-safe-update skill should call this).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
FAILED=0

check() {
  local label="$1" file="$2" pattern="$3"
  if grep -qE "$pattern" "$ROOT/$file"; then
    echo "OK   $label"
  else
    echo "FAIL $label -- expected pattern not found in $file"
    FAILED=1
  fi
}

# Runtime downloads must never point back at the upstream project.
check "CLI release repository is Npie-owned" \
  packages/shared/src/cliRelease.ts \
  'CLI_RELEASE_REPOSITORY = "NpieAI/npie"'

if grep -q 'CLI_RELEASE_REPOSITORY = "pingdotgg/t3code"' "$ROOT/packages/shared/src/cliRelease.ts"; then
  echo "FAIL CLI release repository points at upstream"
  FAILED=1
fi

# Analytics ingest must stay blank by default (self-hosted builds are silent).
check "Telemetry ingest key defaults to empty" \
  apps/server/src/telemetry/AnalyticsService.ts \
  'T3CODE_TELEMETRY_KEY.*withDefault\(""\)'

if [ "$FAILED" -ne 0 ]; then
  echo "Fork invariants violated -- fix before continuing."
  exit 1
fi
echo "All fork invariants hold."
