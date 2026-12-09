#!/usr/bin/env bash
# Part 21 (#160-#163) Release 2 per role, before / after, at 1280 and 1024 into the review drop inbox.
# Usage: bash tools/shots-part21.sh after  |  SHOT_ROOT=<checkout of the old commit> bash tools/shots-part21.sh before   (never deletes anything)
set -u
ROOT="${SHOT_ROOT:-$(cd "$(dirname "$0")/.." && pwd)}"; OUTROOT="$(cd "$(dirname "$0")/.." && pwd)"
DROP="$OUTROOT/../fitness-review-drop/inbox/mockup/2026-12-09-part21/${1:-after}"
mkdir -p "$DROP" "$OUTROOT/tools/out/chrome-profile"
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"; [ -x "$CHROME" ] || CHROME="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
BASE="file:///$(cygpath -m "$ROOT" | sed 's/ /%20/g')"
PROF="$(cygpath -w "$OUTROOT/tools/out/chrome-profile")"
S="$BASE/tools/tests/shot.html"
while read -r name hash; do
  [ -z "$name" ] && continue
  f="$(echo "$hash" | cut -d, -f2 | sed 's/%2F/\//g; s/%3F.*//; s/%23.*//')"; case "$hash" in page,*) [ -f "$ROOT/$f" ] || { echo "  $name (skipped: page not in this version)"; continue; } ;; esac
  for w in 1280 1024; do
    h="${hash//@W@/$w}"
    "$CHROME" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files --user-data-dir="$PROF" --no-first-run \
      --window-size=$w,$([ $w = 390 ] && echo 844 || echo 900) --virtual-time-budget=6000 --screenshot="$(cygpath -w "$DROP/$name-$w.png")" "$S#$h" >/dev/null 2>&1
  done
  echo "  $name"
done <<'LIST'
ceo-settings-home page,features%2Fsettings%2Findex.html,@W@,CEO
ceo-settings-assessment page,features%2Fsettings%2Fassessment.html,@W@,CEO
ceo-assessments page,features%2Fassessments%2Findex.html,@W@,CEO
ceo-today page,features%2Ftoday%2Findex.html,@W@,CEO
ceo-pt-clients page,features%2Fpt-clients%2Findex.html,@W@,CEO
rm-settings-home page,features%2Fsettings%2Findex.html,@W@,Regional%20Manager
rm-settings-assessment page,features%2Fsettings%2Fassessment.html,@W@,Regional%20Manager
rm-assessments page,features%2Fassessments%2Findex.html,@W@,Regional%20Manager
rm-today page,features%2Ftoday%2Findex.html,@W@,Regional%20Manager
rm-pt-clients page,features%2Fpt-clients%2Findex.html,@W@,Regional%20Manager
cm-settings-home page,features%2Fsettings%2Findex.html,@W@,Club%20Manager
cm-settings-assessment page,features%2Fsettings%2Fassessment.html,@W@,Club%20Manager
cm-assessments page,features%2Fassessments%2Findex.html,@W@,Club%20Manager
cm-today page,features%2Ftoday%2Findex.html,@W@,Club%20Manager
cm-pt-clients page,features%2Fpt-clients%2Findex.html,@W@,Club%20Manager
mxm-settings-home page,features%2Fsettings%2Findex.html,@W@,MXM
mxm-settings-assessment page,features%2Fsettings%2Fassessment.html,@W@,MXM
mxm-assessments page,features%2Fassessments%2Findex.html,@W@,MXM
mxm-today page,features%2Ftoday%2Findex.html,@W@,MXM
mxm-pt-clients page,features%2Fpt-clients%2Findex.html,@W@,MXM
se-settings-home page,features%2Fsettings%2Findex.html,@W@,Sales%20Executive
se-settings-assessment page,features%2Fsettings%2Fassessment.html,@W@,Sales%20Executive
se-assessments page,features%2Fassessments%2Findex.html,@W@,Sales%20Executive
se-today page,features%2Ftoday%2Findex.html,@W@,Sales%20Executive
se-pt-clients page,features%2Fpt-clients%2Findex.html,@W@,Sales%20Executive
ceo-settings-roles-permissions page,features%2Fsettings%2Froles.html,@W@,CEO
ceo-settings-general page,features%2Fsettings%2Fvalues.html,@W@,CEO
ceo-settings-onboarding page,features%2Fsettings%2Fonboarding.html,@W@,CEO
ceo-assessment-effort page,features%2Fassessments%2Findex.html%3Ftab%3Deffort,@W@,CEO
ceo-clients page,features%2Fclients%2Findex.html,@W@,CEO
profile-p61-assessment-in-progress p61,@W@,timeline,MXM
profile-p12-onboarding p12,@W@,tasks,CEO
profile-p19-onboarding-done p19,@W@,timeline,CEO
trainer-app-assessments page,features%2Ftrainer-app%2Findex.html%3Fas%3Du13%26tab%3Dassess,@W@,CEO
LIST
echo "Saved to $DROP"
