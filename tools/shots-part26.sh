#!/usr/bin/env bash
# Part 26 (#170) design rules + fixes, before / after, at 1280 and 390 (review size) into the review drop inbox.
# Usage: bash tools/shots-part26.sh after  |  SHOT_ROOT=<checkout of the old commit> bash tools/shots-part26.sh before   (never deletes anything)
set -u
ROOT="${SHOT_ROOT:-$(cd "$(dirname "$0")/.." && pwd)}"; OUTROOT="$(cd "$(dirname "$0")/.." && pwd)"
DROP="$OUTROOT/../fitness-review-drop/inbox/mockup/2026-12-10-part26/${1:-after}"
mkdir -p "$DROP" "$OUTROOT/tools/out/chrome-profile"
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"; [ -x "$CHROME" ] || CHROME="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
BASE="file:///$(cygpath -m "$ROOT" | sed 's/ /%20/g')"
PROF="$(cygpath -w "$OUTROOT/tools/out/chrome-profile")"
S="$BASE/tools/tests/shot.html"
while read -r name hash; do
  [ -z "$name" ] && continue
  f="$(echo "$hash" | cut -d, -f2 | sed 's/%2F/\//g; s/%3F.*//; s/%23.*//')"; case "$hash" in page,*) [ -f "$ROOT/$f" ] || { echo "  $name (skipped: page not in this version)"; continue; } ;; esac
  for w in ${WIDTHS:-1280 390}; do
    h="${hash//@W@/$w}"; h="${h//@Y@/$(date -d yesterday +%Y-%m-%d)}"
    "$CHROME" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files --user-data-dir="$PROF" --no-first-run \
      --window-size=$w,$([ $w = 390 ] && echo 844 || echo 900) --virtual-time-budget=6000 --screenshot="$(cygpath -w "$DROP/$name-$w.png")" "$S#$h" >/dev/null 2>&1
  done
  echo "  $name"
done <<'LIST'
mxm-assess-step1 p60,@W@,as1,MXM
mxm-assess-step2 p60,@W@,as2,MXM
mxm-assess-step3 p60,@W@,as3,MXM
mxm-assess-step4 p60,@W@,as4,MXM
mxm-assess-step5 p60,@W@,as5,MXM
mxm-assess-closed p60,@W@,as6,MXM
mxm-assessments-list page,features%2Fassessments%2Findex.html,@W@,MXM
ceo-client-p7 p7,@W@,timeline,CEO
ceo-client-p13 p13,@W@,timeline,CEO
ceo-client-p12-onboarding p12,@W@,timeline,CEO
ceo-client-p7-items p7,@W@,items,CEO
ceo-lead-p1 p1,@W@,timeline,CEO
ceo-convert-step3-corporate p1,@W@,pay,CEO
cm-today page,features%2Ftoday%2Findex.html,@W@,Club%20Manager
ceo-settings-display page,features%2Fsettings%2Findex.html,@W@,CEO
ceo-clients-list page,features%2Fclients%2Findex.html,@W@,CEO
LIST
