#!/usr/bin/env bash
# Start the vibe-arcade deployment: pinned chat (.harness) + factory (.factory).
set -euo pipefail
cd "$(dirname "$0")"
set -a; source ./.env; set +a
export CHAT="http://127.0.0.1:${CHAT_PORT:-3040}"
export FACTORY="http://127.0.0.1:${FACTORY_PORT:-3031}/mcp"
export AIGW_URL="${AIGW_URL:-https://127.0.0.1:1234}"
export SBOX_HOST="${SBOX_HOST:-127.0.0.1}"; export SBOX_PORT="${SBOX_PORT:-3000}"
nohup .harness/bin/chat > /tmp/vibe-chat.log 2>&1 &
nohup .factory/bin/factory > /tmp/vibe-factory.log 2>&1 &
wait
