#!/bin/zsh
# Start kang-video on this Mac (foreground). Ctrl+C to stop.
cd "$(dirname "$0")/.."
export PATH="/opt/homebrew/bin:$HOME/.local/bin:/usr/local/bin:$PATH"
export ADMIN_KEY="${ADMIN_KEY:-dev-key}"
export CHROME_PATH="${CHROME_PATH:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
export NODE_EXTRA_CA_CERTS="${NODE_EXTRA_CA_CERTS:-$PWD/certs/zscaler-root.crt}"   # Zscaler on the office network
exec node src/server.js
