#!/bin/zsh
# npm run phone [path]: review the site at iPhone sizes from this Mac.
# Default: phone.html, a dev-only device frame, in Safari (same engine family as
# iPhone Safari; right sizes, no touch).
# npm run phone -- --sim [path]: real Safari on a simulated iPhone instead, for
# touch and Safari's own bars. Needs Xcode.
cd "$(dirname "$0")/.."
PORT=5174
SIM=0
if [ "$1" = "--sim" ]; then SIM=1; shift; fi
ROUTE="${1:-/}"
BASE="http://localhost:$PORT"

if ! curl -s -o /dev/null "$BASE"; then
  echo "Starting the dev server on port $PORT (logs in .shots/dev-server.log)..."
  mkdir -p .shots
  nohup npm run dev -- --port "$PORT" --strictPort > .shots/dev-server.log 2>&1 &
  for _ in {1..40}; do curl -s -o /dev/null "$BASE" && break; sleep 0.25; done
fi

if [ "$SIM" = 0 ]; then
  open -a Safari "$BASE/phone.html?page=$ROUTE"
  echo "Opened the device frame in Safari: $BASE/phone.html?page=$ROUTE"
  echo "It checks sizes and layout, without touch. For touch: npm run phone -- --sim $ROUTE"
  exit 0
fi

if ! xcrun simctl help >/dev/null 2>&1; then
  cat <<MSG
The Simulator needs Xcode:
  1. Install Xcode from the Mac App Store (free), open it once, and add the iOS platform.
  2. Run: sudo xcode-select -s /Applications/Xcode.app/Contents/Developer
  3. Run npm run phone -- --sim again.
MSG
  exit 1
fi

# The newest iPhone that's installed, unless one is already running.
if ! xcrun simctl list devices booted | grep -q iPhone; then
  UDID=$(xcrun simctl list devices available | grep -E '^ +iPhone [0-9]+ ' | tail -1 | grep -oE '[0-9A-F-]{36}')
  if [ -z "$UDID" ]; then
    echo "Xcode is installed, but no iPhone simulator is. In Xcode: Settings > Components > iOS."
    exit 1
  fi
  xcrun simctl boot "$UDID"
fi
open -a Simulator
xcrun simctl openurl booted "$BASE$ROUTE"
echo "Open in the Simulator: $BASE$ROUTE"
echo "To inspect it: Safari > Develop > Simulator (turn on Safari's developer features first)."
