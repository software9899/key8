#!/bin/zsh
# Start (or update) kang-video: Mac helper + container. Run again after changing code to rebuild.
set -e
cd "$(dirname "$0")/.."
export PATH="/opt/homebrew/bin:$HOME/.local/bin:/usr/local/bin:$PATH"
mkdir -p data

# 1. Docker Desktop
if ! docker info >/dev/null 2>&1; then
  echo "เปิด Docker Desktop…"; open -a Docker
  for i in {1..90}; do docker info >/dev/null 2>&1 && break; sleep 2; done
  docker info >/dev/null 2>&1 || { echo "Docker Desktop ยังไม่พร้อม ลองเปิดเองแล้วรันใหม่"; exit 1; }
fi

# 2. Mac helper (restart so it always runs the current code)
if [[ -f data/helper.pid ]] && kill -0 "$(cat data/helper.pid)" 2>/dev/null; then kill "$(cat data/helper.pid)"; sleep 1; fi
NODE_EXTRA_CA_CERTS="$PWD/certs/zscaler-root.crt" nohup node mac/helper.js >> data/helper.log 2>&1 &
echo $! > data/helper.pid
for i in {1..20}; do [[ -f data/helper.token ]] && curl -sf -H "x-helper-token: $(cat data/helper.token)" http://127.0.0.1:8788/health >/dev/null && break; sleep 0.5; done
curl -sf -H "x-helper-token: $(cat data/helper.token)" http://127.0.0.1:8788/health >/dev/null || { echo "ตัวช่วยบน Mac เปิดไม่ขึ้น ดู data/helper.log"; exit 1; }
echo "ตัวช่วยบน Mac: พร้อม"

# 3. Container (rebuilds only what changed)
docker compose up -d --build
for i in {1..60}; do curl -sf http://localhost:8787/healthz >/dev/null && break; sleep 1; done
curl -sf http://localhost:8787/api/version && echo
echo "เปิด http://localhost:8787"
