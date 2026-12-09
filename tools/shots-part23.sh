#!/usr/bin/env bash
# Part 23 (#167) cash close by shift per role, before / after, at 1280 and 1024 into the review drop inbox.
# Usage: bash tools/shots-part23.sh after  |  SHOT_ROOT=<checkout of the old commit> bash tools/shots-part23.sh before   (never deletes anything)
set -u
ROOT="${SHOT_ROOT:-$(cd "$(dirname "$0")/.." && pwd)}"; OUTROOT="$(cd "$(dirname "$0")/.." && pwd)"
DROP="$OUTROOT/../fitness-review-drop/inbox/mockup/2026-12-09-part23/${1:-after}"
mkdir -p "$DROP" "$OUTROOT/tools/out/chrome-profile"
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"; [ -x "$CHROME" ] || CHROME="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
BASE="file:///$(cygpath -m "$ROOT" | sed 's/ /%20/g')"
PROF="$(cygpath -w "$OUTROOT/tools/out/chrome-profile")"
S="$BASE/tools/tests/shot.html"
while read -r name hash; do
  [ -z "$name" ] && continue
  f="$(echo "$hash" | cut -d, -f2 | sed 's/%2F/\//g; s/%3F.*//; s/%23.*//')"; case "$hash" in page,*) [ -f "$ROOT/$f" ] || { echo "  $name (skipped: page not in this version)"; continue; } ;; esac
  for w in 1280 1024; do
    h="${hash//@W@/$w}"; h="${h//@Y@/$(date -d yesterday +%Y-%m-%d)}"
    "$CHROME" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files --user-data-dir="$PROF" --no-first-run \
      --window-size=$w,$([ $w = 390 ] && echo 844 || echo 900) --virtual-time-budget=6000 --screenshot="$(cygpath -w "$DROP/$name-$w.png")" "$S#$h" >/dev/null 2>&1
  done
  echo "  $name"
done <<'LIST'
ceo-cash-drawer page,features%2Freports%2Fcollections.html%3Frange%3Dcustom%26tab%3Dcash,@W@,CEO
rm-cash-drawer page,features%2Freports%2Fcollections.html%3Frange%3Dcustom%26tab%3Dcash,@W@,Regional%20Manager
cm-cash-drawer page,features%2Freports%2Fcollections.html%3Frange%3Dcustom%26tab%3Dcash,@W@,Club%20Manager
mxm-cash-drawer page,features%2Freports%2Fcollections.html%3Frange%3Dcustom%26tab%3Dcash,@W@,MXM
se-cash-drawer page,features%2Freports%2Fcollections.html%3Frange%3Dcustom%26tab%3Dcash,@W@,Sales%20Executive
fin-cash-drawer page,features%2Freports%2Fcollections.html%3Frange%3Dcustom%26tab%3Dcash,@W@,Finance
ceo-cash-day-b2-yesterday-notcounted page,features%2Freports%2Fcollections.html%3Frange%3Dcustom%26tab%3Dcash%26day%3Db2%7C@Y@,@W@,CEO
cm-cash-day-b2-yesterday-notcounted page,features%2Freports%2Fcollections.html%3Frange%3Dcustom%26tab%3Dcash%26day%3Db2%7C@Y@,@W@,Club%20Manager
fin-cash-day-b2-yesterday-notcounted page,features%2Freports%2Fcollections.html%3Frange%3Dcustom%26tab%3Dcash%26day%3Db2%7C@Y@,@W@,Finance
se-today-my-shift page,features%2Ftoday%2Findex.html,@W@,Sales%20Executive
se-close-my-shift-screen page,features%2Ftoday%2Findex.html,@W@,Sales%20Executive,shift
se-collections-close-shift-button page,features%2Freports%2Fcollections.html%3Frange%3Dcustom,@W@,Sales%20Executive
ceo-general-settings-advanced page,features%2Fsettings%2Fvalues.html,@W@,CEO
LIST
echo "Saved to $DROP"
