#!/usr/bin/env bash
# Part 26c (#172) one profile, before / after at 1280x900, 1024x768 and Galaxy Tab S7 (1138x712, 712x1138) into the review drop inbox.
# Usage: bash tools/shots-part26c.sh after  |  SHOT_ROOT=<checkout of the old commit> bash tools/shots-part26c.sh before   (never deletes anything)
set -u
ROOT="${SHOT_ROOT:-$(cd "$(dirname "$0")/.." && pwd)}"; OUTROOT="$(cd "$(dirname "$0")/.." && pwd)"
DROP="$OUTROOT/../fitness-review-drop/inbox/mockup/2026-12-11-part26c/${1:-after}"
mkdir -p "$DROP" "$OUTROOT/tools/out/chrome-profile"
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"; [ -x "$CHROME" ] || CHROME="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
BASE="file:///$(cygpath -m "$ROOT" | sed 's/ /%20/g')"
PROF="$(cygpath -w "$OUTROOT/tools/out/chrome-profile")"
S="$BASE/tools/tests/shot.html"
while read -r name hash; do
  [ -z "$name" ] && continue
  f="$(echo "$hash" | cut -d, -f2 | sed 's/%2F/\//g; s/%3F.*//; s/%23.*//')"; case "$hash" in page,*) [ -f "$ROOT/$f" ] || { echo "  $name (skipped: page not in this version)"; continue; } ;; esac
  for sz in ${SIZES:-1280x900 1024x768 1138x712 712x1138}; do w=${sz%x*}; ht=${sz#*x};
    h="${hash//@W@/$w}"; h="${h//@Y@/$(date -d yesterday +%Y-%m-%d)}"
    "$CHROME" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files --user-data-dir="$PROF" --no-first-run \
      --window-size=$w,$ht --virtual-time-budget=6000 --screenshot="$(cygpath -w "$DROP/$name-$sz.png")" "$S#$h" >/dev/null 2>&1
  done
  echo "  $name"
done <<'LIST'
ceo-lead-profile p1,@W@,timeline,CEO
ceo-lead-kavya p4,@W@,timeline,CEO
ceo-client-profile p19,@W@,timeline,CEO
mxm-client-from-assessments page,features%2Fassessments%2Findex.html,@W@,MXM,row
mxm-viewonly-tanvi p42,@W@,timeline,MXM
ceo-client-tasks-onboarding p50,@W@,tasks,CEO
mxm-assess-step1 p60,@W@,as1,MXM
mxm-assess-step2 p60,@W@,as2,MXM
ceo-renew-payment p19,@W@,rn2,CEO
ceo-settings-display page,features%2Fsettings%2Findex.html,@W@,CEO
rm-leads-topbar page,features%2Fleads%2Findex.html,@W@,Regional%20Manager
se-arjun-leads page,features%2Fleads%2Findex.html,@W@,Sales%20Executive,,u7
LIST
