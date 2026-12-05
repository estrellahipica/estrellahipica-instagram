#!/usr/bin/env bash
# Installs Playwright + Chromium if missing, then renders trabajo/*.html to PNG.
# Usage: bash render.sh [name ...]
set -e
cd "$(dirname "$0")"
if ! node -e "require.resolve('playwright')" >/dev/null 2>&1; then
  npm install --no-save --no-audit --no-fund --silent playwright@1 >/dev/null
fi
npx --yes playwright install chromium >/dev/null 2>&1 || npx --yes playwright install --with-deps chromium
node render.cjs "$@"
