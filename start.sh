#!/usr/bin/env bash
# Start the vibe-arcade deployment: one merged binary (.factory/bin/chat), one
# data root (.factory/), one process (foreground; launcher backgrounds it).
set -euo pipefail
cd "$(dirname "$0")"
set -a; source ./.env; set +a
export CHAT="http://127.0.0.1:${CHAT_PORT:-3040}"
export AIGW_URL="${AIGW_URL:-https://127.0.0.1:1234}"
export SBOX_HOST="${SBOX_HOST:-127.0.0.1}"; export SBOX_PORT="${SBOX_PORT:-3000}"
exec .factory/bin/chat server start -fg
