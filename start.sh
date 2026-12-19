#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# HADERA / ATMOS — app server launcher
# Starts the Vite dev server and opens the dashboard in a browser.
# Usage:  ./start.sh          (port 5173)
#         ATMOS_PORT=5174 ./start.sh
# ---------------------------------------------------------------------------
set -euo pipefail
cd "$(dirname "$0")"

PORT="${ATMOS_PORT:-5173}"
URL="http://localhost:${PORT}/"

open_browser() {
  if [ -n "${DISPLAY:-}${WAYLAND_DISPLAY:-}" ] && command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$URL" >/dev/null 2>&1 || true
  elif command -v open >/dev/null 2>&1; then
    open "$URL" >/dev/null 2>&1 || true
  fi
}

# Already up? Open it instead of starting a second server.
if curl -fsS --max-time 2 "$URL" 2>/dev/null | grep -aq "HADERA / ATMOS"; then
  echo "HADERA / ATMOS is already running: $URL"
  open_browser
  exit 0
fi

# Port occupied by something else — fail clearly rather than silently moving.
if curl -fsS --max-time 2 "$URL" >/dev/null 2>&1; then
  echo "Port $PORT is in use by another application."
  echo "Try:  ATMOS_PORT=5174 ./start.sh"
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "Installing dependencies…"
  npm install
fi

echo ""
echo "  HADERA / ATMOS"
echo "  Coastal meteorological command"
echo ""
echo "  → $URL"
echo "  Press Ctrl+C to stop the server."
echo ""

# Give Vite a moment, then open the browser.
( sleep 3; open_browser ) &
exec npm run dev -- --port "$PORT" --strictPort
