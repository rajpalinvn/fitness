#!/usr/bin/env bash
# Part 8 (#137) before / after screenshots at 1280 and 1024 into the review drop inbox.
# Usage: bash tools/shots-part8.sh before|after      (never deletes anything)
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DROP="$ROOT/../fitness-review-drop/inbox/mockup/2026-12-01-part8/${1:-after}"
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
timeline-lead p1,@W@,timeline,Sales%20Executive
timeline-client p7,@W@,timeline,CEO
timeline-story p50,@W@,timeline,CEO
log-outcome-1 p1,@W@,outcome,Sales%20Executive
log-outcome-2 p1,@W@,outcome2,Sales%20Executive
no-owner-lead p36,@W@,timeline,CEO
membership-pt p24,@W@,membership,CEO
badges-client p7,@W@,details,CEO
settings-home page,features%2Fsettings%2Findex.html,@W@,CEO
settings-followups page,features%2Fsettings%2Ffollowups.html,@W@,CEO
staff-list page,features%2Fsettings%2Fbranches.html%3Ftab%3Dstaff,@W@,CEO
staff-handover page,features%2Fsettings%2Fbranches.html%3Ftab%3Dstaff%26handover%3Du11,@W@,CEO
followups-page page,features%2Ffollowups%2Findex.html,@W@,Club%20Manager
LIST
echo "Saved to $DROP"
