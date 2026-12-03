#!/usr/bin/env bash
# Part 13 (#142) before / after screenshots at 1280 and 1024 into the review drop inbox.
# Usage: bash tools/shots-part13.sh before|after      (never deletes anything)
set -u
ROOT="${SHOT_ROOT:-$(cd "$(dirname "$0")/.." && pwd)}"; OUTROOT="$(cd "$(dirname "$0")/.." && pwd)"
DROP="$OUTROOT/../fitness-review-drop/inbox/mockup/2026-12-03-part13/${1:-after}"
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
summary-today page,features%2Freports%2Fcollections.html,@W@,CEO
summary-week page,features%2Freports%2Fcollections.html%3Frange%3Dcustom,@W@,CEO
cash-drawer-cm page,features%2Freports%2Fcollections.html%3Frange%3Dcustom%26tab%3Dcash,@W@,Club%20Manager
entries-rm page,features%2Freports%2Fcollections.html%3Frange%3Dcustom%26tab%3Dentries,@W@,Regional%20Manager
entries-se-own page,features%2Freports%2Fcollections.html%3Frange%3Dcustom%26tab%3Dentries,@W@,Sales%20Executive
no-access-trainer page,features%2Freports%2Fcollections.html,@W@,Trainer
LIST
echo "Saved to $DROP"
