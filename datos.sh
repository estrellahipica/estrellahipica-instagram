#!/usr/bin/env bash
# Downloads the site's data to trabajo/prog.json and trabajo/hojas.json (see datos.cjs).
set -e
cd "$(dirname "$0")"
if ! node -e "require.resolve('playwright')" >/dev/null 2>&1; then
  npm install --no-save --no-audit --no-fund --silent playwright@1 >/dev/null
fi
npx --yes playwright install chromium >/dev/null 2>&1 || npx --yes playwright install --with-deps chromium
node datos.cjs "$@"
