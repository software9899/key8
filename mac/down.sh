#!/bin/zsh
# Stop kang-video: container + Mac helper.
cd "$(dirname "$0")/.."
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
docker compose down
if [[ -f data/helper.pid ]] && kill -0 "$(cat data/helper.pid)" 2>/dev/null; then kill "$(cat data/helper.pid)"; fi
rm -f data/helper.pid
echo "หยุดแล้ว"
