#!/bin/zsh
set -e
cd "$(dirname "$0")/.."
docker compose -f docker-compose.local.yml stop kang
