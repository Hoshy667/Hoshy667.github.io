#!/usr/bin/env bash
set -euo pipefail

# Reliable npm wrapper for this macOS workspace:
# 1. Uses ChatGPT cua_node's corepack npm (12.2.3) since npm is not in default $PATH.
# 2. Works safely inside colon-containing directories ("个人主页:博客制作") when
#    package.json scripts invoke local CLIs via ./node_modules/.bin/* paths.

COREPACK_BIN="/Applications/ChatGPT.app/Contents/Resources/cua_node/bin/corepack"

if [ -x "$COREPACK_BIN" ]; then
  exec "$COREPACK_BIN" npm "$@"
elif command -v npm >/dev/null 2>&1; then
  exec npm "$@"
elif command -v corepack >/dev/null 2>&1; then
  exec corepack npm "$@"
else
  echo "Error: Neither corepack nor npm was found on this machine." >&2
  exit 1
fi
