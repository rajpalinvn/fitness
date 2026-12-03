#!/usr/bin/env bash
# Part 12 (#141) before / after screenshots at 1280 and 900 into the review drop inbox.
# Usage: bash tools/shots-part12.sh before|after      (never deletes anything)
set -u
ROOT="${SHOT_ROOT:-$(cd "$(dirname "$0")/.." && pwd)}"; OUTROOT="$(cd "$(dirname "$0")/.." && pwd)"
DROP="$OUTROOT/../fitness-review-drop/inbox/mockup/2026-12-03-part12/${1:-after}"
mkdir -p "$DROP" "$OUTROOT/tools/out/chrome-profile"
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"; [ -x "$CHROME" ] || CHROME="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
BASE="file:///$(cygpath -m "$ROOT" | sed 's/ /%20/g')"
PROF="$(cygpath -w "$OUTROOT/tools/out/chrome-profile")"
S="$BASE/tools/tests/shot.html"
while read -r name hash; do
  [ -z "$name" ] && continue
  for w in 1280 900; do
    h="${hash//@W@/$w}"
    "$CHROME" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files --user-data-dir="$PROF" --no-first-run \
      --window-size=$w,$(echo 900) --virtual-time-budget=6000 --screenshot="$(cygpath -w "$DROP/$name-$w.png")" "$S#$h" >/dev/null 2>&1
  done
  echo "  $name"
done <<'LIST'
bill-picker p1,@W@,picker,Sales%20Executive
bill-picker-search p1,@W@,pickerq,Sales%20Executive
cm-today page,features%2Ftoday%2Findex.html,@W@,Club%20Manager
rm-today page,features%2Ftoday%2Findex.html,@W@,Regional%20Manager
plans-cards p24,@W@,membership,CEO
LIST
echo "Saved to $DROP"
