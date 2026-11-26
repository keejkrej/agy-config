#!/usr/bin/env bash
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is required to install the Antigravity config." >&2
  exit 1
fi
node "$HERE/scripts/install.mjs" "${AGY_CONFIG_DIR:-$HOME/.gemini/config}"
