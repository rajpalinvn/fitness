#!/usr/bin/env bash
# Part 20 (#157-#159) navigation per role, before / after, at 1280 and 1024 into the review drop inbox.
# Usage: bash tools/shots-part20.sh after  |  SHOT_ROOT=<checkout of the old commit> bash tools/shots-part20.sh before   (never deletes anything)
set -u
ROOT="${SHOT_ROOT:-$(cd "$(dirname "$0")/.." && pwd)}"; OUTROOT="$(cd "$(dirname "$0")/.." && pwd)"
DROP="$OUTROOT/../fitness-review-drop/inbox/mockup/2026-12-09-part20/${1:-after}"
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
ceo-settings-pt-sessions page,features%2Fsettings%2Fpt-sessions.html,@W@,CEO
ceo-settings-packages page,features%2Fsettings%2Fpackages.html,@W@,CEO
ceo-staff-availability page,features%2Fstaff%2Favailability.html,@W@,CEO
rm-settings-home page,features%2Fsettings%2Findex.html,@W@,Regional%20Manager
rm-settings-pt-sessions page,features%2Fsettings%2Fpt-sessions.html,@W@,Regional%20Manager
rm-settings-packages page,features%2Fsettings%2Fpackages.html,@W@,Regional%20Manager
rm-staff-availability page,features%2Fstaff%2Favailability.html,@W@,Regional%20Manager
cm-settings-home page,features%2Fsettings%2Findex.html,@W@,Club%20Manager
cm-settings-pt-sessions page,features%2Fsettings%2Fpt-sessions.html,@W@,Club%20Manager
cm-settings-packages page,features%2Fsettings%2Fpackages.html,@W@,Club%20Manager
cm-staff-availability page,features%2Fstaff%2Favailability.html,@W@,Club%20Manager
mxm-settings-home page,features%2Fsettings%2Findex.html,@W@,MXM
mxm-settings-pt-sessions page,features%2Fsettings%2Fpt-sessions.html,@W@,MXM
mxm-settings-packages page,features%2Fsettings%2Fpackages.html,@W@,MXM
mxm-staff-availability page,features%2Fstaff%2Favailability.html,@W@,MXM
se-settings-home page,features%2Fsettings%2Findex.html,@W@,Sales%20Executive
se-settings-pt-sessions page,features%2Fsettings%2Fpt-sessions.html,@W@,Sales%20Executive
se-settings-packages page,features%2Fsettings%2Fpackages.html,@W@,Sales%20Executive
se-staff-availability page,features%2Fstaff%2Favailability.html,@W@,Sales%20Executive
ceo-staff-availability-trainer page,features%2Fstaff%2Favailability.html%23u13,@W@,CEO
trainer-app-availability page,features%2Ftrainer-app%2Findex.html%3Fas%3Du13%26tab%3Davail,@W@,CEO
leads-no-call-buttons page,features%2Fleads%2Findex.html,@W@,CEO
profile-email-only p1,@W@,timeline,CEO
cash-drawer-rollover page,features%2Freports%2Fcollections.html%3Frange%3Dcustom%26tab%3Dcash,@W@,CEO
LIST
echo "Saved to $DROP"
