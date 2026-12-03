#!/usr/bin/env bash
# Part 15 (#144) before / after screenshots at 1280 and 1024 into the review drop inbox.
# Usage: bash tools/shots-part15.sh before|after      (never deletes anything)
set -u
ROOT="${SHOT_ROOT:-$(cd "$(dirname "$0")/.." && pwd)}"; OUTROOT="$(cd "$(dirname "$0")/.." && pwd)"
DROP="$OUTROOT/../fitness-review-drop/inbox/mockup/2026-12-03-part15/${1:-after}"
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
bill-gst p1,@W@,picker,CEO
packages-gst page,features%2Fsettings%2Fpackages.html,@W@,CEO
items-gst page,features%2Fsettings%2Fitems.html,@W@,CEO
gst-rates-tab page,features%2Fsettings%2Fitems.html%3Ftab%3Dtax,@W@,CEO
sales-rules-gst page,features%2Fsettings%2Fsales.html,@W@,CEO
collections-entries-gst page,features%2Freports%2Fcollections.html%3Frange%3Dcustom%26tab%3Dentries,@W@,CEO
collections-summary page,features%2Freports%2Fcollections.html%3Frange%3Dcustom,@W@,CEO
LIST
echo "Saved to $DROP"
