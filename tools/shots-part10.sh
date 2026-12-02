#!/usr/bin/env bash
# Part 10 (#139) before / after screenshots at 1280 and 1024 into the review drop inbox.
# Usage: bash tools/shots-part10.sh before|after      (never deletes anything)
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DROP="$ROOT/../fitness-review-drop/inbox/mockup/2026-12-02-part10/${1:-after}"
mkdir -p "$DROP" "$ROOT/tools/out/chrome-profile"
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"; [ -x "$CHROME" ] || CHROME="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
BASE="file:///$(cygpath -m "$ROOT" | sed 's/ /%20/g')"
PROF="$(cygpath -w "$ROOT/tools/out/chrome-profile")"
S="$BASE/tools/tests/shot.html"
while read -r name hash; do
  [ -z "$name" ] && continue
  for w in 1280 1024; do
    h="${hash//@W@/$w}"
    "$CHROME" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files --user-data-dir="$PROF" --no-first-run \
      --window-size=$w,900 --virtual-time-budget=6000 --screenshot="$(cygpath -w "$DROP/$name-$w.png")" "$S#$h" >/dev/null 2>&1
  done
  echo "  $name"
done <<'LIST'
plans-tab p7,@W@,membership,CEO
outcome-ticked p1,@W@,outcome2,Sales%20Executive
outcome-unticked p1,@W@,outcome3,Sales%20Executive
clients-dropdowns page,features%2Fclients%2Findex.html,@W@,CEO
packages-settings page,features%2Fsettings%2Fpackages.html,@W@,CEO
LIST
echo "Saved to $DROP"
