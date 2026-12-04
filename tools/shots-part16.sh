#!/usr/bin/env bash
# Part 16 (#145-#147) before / after screenshots at 1280 and 1024 into the review drop inbox.
# Usage: bash tools/shots-part16.sh before|after      (never deletes anything)
set -u
ROOT="${SHOT_ROOT:-$(cd "$(dirname "$0")/.." && pwd)}"; OUTROOT="$(cd "$(dirname "$0")/.." && pwd)"
DROP="$OUTROOT/../fitness-review-drop/inbox/mockup/2026-12-04-part16/${1:-after}"
mkdir -p "$DROP" "$OUTROOT/tools/out/chrome-profile"
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"; [ -x "$CHROME" ] || CHROME="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
BASE="file:///$(cygpath -m "$ROOT" | sed 's/ /%20/g')"
PROF="$(cygpath -w "$OUTROOT/tools/out/chrome-profile")"
S="$BASE/tools/tests/shot.html"
while read -r name hash; do
  [ -z "$name" ] && continue
  for w in 1280 1024; do
    h="${hash//@W@/$w}"
    "$CHROME" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files --user-data-dir="$PROF" --no-first-run \
      --window-size=$w,$(echo 900) --virtual-time-budget=6000 --screenshot="$(cygpath -w "$DROP/$name-$w.png")" "$S#$h" >/dev/null 2>&1
  done
  echo "  $name"
done <<'LIST'
items-gst-upcoming page,features%2Fsettings%2Fitems.html,@W@,CEO
pt-policy-pay-rules page,features%2Fsettings%2Fpt-sessions.html,@W@,CEO
mxm-today-pin-locked page,features%2Ftoday%2Findex.html,@W@,MXM
trainer-today page,features%2Ftrainer-app%2Findex.html%3Fas%3Du13,@W@,CEO
client-home page,features%2Fclient-app%2Findex.html%3Fas%3Dp24,@W@,CEO
client-sessions page,features%2Fclient-app%2Findex.html%3Fas%3Dp24%26tab%3Dsessions,@W@,CEO
cash-drawer-cm page,features%2Freports%2Fcollections.html%3Frange%3Dcustom%26tab%3Dcash,@W@,Club%20Manager
cash-drawer-rm page,features%2Freports%2Fcollections.html%3Frange%3Dcustom%26tab%3Dcash,@W@,Regional%20Manager
collections-finance page,features%2Freports%2Fcollections.html%3Frange%3Dcustom,@W@,Finance
plans-gst p7,@W@,membership,CEO
LIST
echo "Saved to $DROP"
