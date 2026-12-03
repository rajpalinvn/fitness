#!/usr/bin/env bash
# Part 14 (#143) before / after screenshots at 1280 and 1024 into the review drop inbox.
# Usage: bash tools/shots-part14.sh before|after      (never deletes anything)
set -u
ROOT="${SHOT_ROOT:-$(cd "$(dirname "$0")/.." && pwd)}"; OUTROOT="$(cd "$(dirname "$0")/.." && pwd)"
DROP="$OUTROOT/../fitness-review-drop/inbox/mockup/2026-12-03-part14/${1:-after}"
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
clients-mxm page,features%2Fclients%2Findex.html,@W@,MXM
clients-ceo page,features%2Fclients%2Findex.html,@W@,CEO
collections-week page,features%2Freports%2Fcollections.html%3Frange%3Dcustom,@W@,CEO
collections-entries page,features%2Freports%2Fcollections.html%3Frange%3Dcustom%26tab%3Dentries,@W@,Regional%20Manager
LIST
echo "Saved to $DROP"
