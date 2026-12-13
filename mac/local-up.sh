#!/bin/zsh
set -e
cd "$(dirname "$0")/.."
export PATH="/opt/homebrew/bin:$HOME/.local/bin:/usr/local/bin:$PATH"
if ! docker info >/dev/null 2>&1; then
  open -a Docker
  for i in {1..45}; do docker info >/dev/null 2>&1 && break; sleep 1; done
  docker info >/dev/null 2>&1 || { echo "Docker Desktop ยังไม่พร้อม"; exit 1; }
fi
[[ -f .env.local && -d data-local ]] || { echo "ยังไม่ได้เตรียม .env.local และ data-local"; exit 1; }
python3 mac/local-helper.py
for i in {1..20}; do [[ -f data/helper.token ]] && break; sleep 0.5; done
cp data/helper.token data-local/helper.token
chmod 600 data-local/helper.token
docker compose -f docker-compose.local.yml up -d
for i in {1..45}; do curl -sf http://127.0.0.1:8787/healthz >/dev/null && break; sleep 1; done
curl -fsS http://127.0.0.1:8787/api/version
echo "
เปิด http://localhost:8787"
