#!/bin/zsh
# Code-only update of key8: refuses to run when the shared server is busy. Usage: zsh deploy/update.sh
set -e
cd "$(dirname "$0")/.."
H=68.183.179.98
if ! SERVER_STATS=$(ssh -o BatchMode=yes -o ConnectTimeout=10 $H 'echo $(cut -d" " -f1 /proc/loadavg | cut -d. -f1) $(free -m | awk "/Mem/{print \$7}")'); then
  echo "SSH connection failed - nothing deployed" >&2
  exit 1
fi
read L A <<< "$SERVER_STATS"
if [[ "$L" != <-> || "$A" != <-> ]]; then
  echo "Invalid server load/memory response - nothing deployed" >&2
  exit 1
fi
echo "server load $L, free memory ${A}MB"
if [ "$L" -ge 15 ] || [ "$A" -lt 100 ]; then echo "server too busy - not updating"; exit 1; fi
# Do not switch to MMS unless its mounted model and Linux runtime are available.
ssh -o BatchMode=yes -o ConnectTimeout=10 $H 'cd /opt/kang-video && docker run --rm --memory=128m --cpus=1 --entrypoint node -v /opt/kang-video/mms:/mms:ro kang-video:prod --input-type=module -e '\''import {DatabaseSync} from "node:sqlite"; const db=new DatabaseSync(":memory:"); db.close(); import fs from "node:fs"; import {createRequire} from "node:module"; for (const p of ["/mms/model/model.onnx", "/mms/model/tokens.txt"]) fs.accessSync(p, fs.constants.R_OK); const require=createRequire("/mms/package.json"); require("sherpa-onnx-node"); console.log("MMS model and native runtime ready");'\'''
rsync -az --delete -e "ssh -o BatchMode=yes" src web kit package.json $H:/opt/kang-video/app/
scp -o BatchMode=yes -q deploy/docker-compose.prod.yml $H:/opt/kang-video/docker-compose.yml
zsh deploy/setup-social-proxy.sh
ssh -o BatchMode=yes $H 'cd /opt/kang-video && docker compose up -d 2>&1 | tail -1 && docker compose restart 2>&1 | tail -1; for i in $(seq 1 40); do curl -sf http://127.0.0.1:3095/healthz >/dev/null && break; sleep 1; done; curl -s http://127.0.0.1:3095/api/version; echo'
