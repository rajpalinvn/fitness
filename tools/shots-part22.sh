#!/usr/bin/env bash
# Part 22 (#164-#166) profile tabs + Upgrade per role, before / after, at 1280 and 1024 into the review drop inbox.
# Usage: bash tools/shots-part22.sh after  |  SHOT_ROOT=<checkout of the old commit> bash tools/shots-part22.sh before   (never deletes anything)
set -u
ROOT="${SHOT_ROOT:-$(cd "$(dirname "$0")/.." && pwd)}"; OUTROOT="$(cd "$(dirname "$0")/.." && pwd)"
DROP="$OUTROOT/../fitness-review-drop/inbox/mockup/2026-12-09-part22/${1:-after}"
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
ceo-p13-membership p13,@W@,membership,CEO
ceo-p13-txn p13,@W@,txn,CEO
ceo-p13-items p13,@W@,items,CEO
ceo-p13-tasks p13,@W@,tasks,CEO
rm-p13-membership p13,@W@,membership,Regional%20Manager
rm-p13-txn p13,@W@,txn,Regional%20Manager
rm-p13-items p13,@W@,items,Regional%20Manager
rm-p13-tasks p13,@W@,tasks,Regional%20Manager
cm-p13-membership p13,@W@,membership,Club%20Manager
cm-p13-txn p13,@W@,txn,Club%20Manager
cm-p13-items p13,@W@,items,Club%20Manager
cm-p13-tasks p13,@W@,tasks,Club%20Manager
mxm-p13-membership p13,@W@,membership,MXM
mxm-p13-txn p13,@W@,txn,MXM
mxm-p13-items p13,@W@,items,MXM
mxm-p13-tasks p13,@W@,tasks,MXM
se-p13-membership p13,@W@,membership,Sales%20Executive
se-p13-txn p13,@W@,txn,Sales%20Executive
se-p13-items p13,@W@,items,Sales%20Executive
se-p13-tasks p13,@W@,tasks,Sales%20Executive
se-p18-upgrade-step1 p18,@W@,up1,Sales%20Executive
se-p18-upgrade-step2 p18,@W@,up2,Sales%20Executive
se-p18-upgrade-step3 p18,@W@,up3,Sales%20Executive
se-p18-plans p18,@W@,membership,Sales%20Executive
ceo-p7-items p7,@W@,items,CEO
ceo-p7-transactions p7,@W@,txn,CEO
ceo-p12-tasks p12,@W@,tasks,CEO
ceo-p22-tasks-system p22,@W@,tasks,CEO
rm-p12-onboarding-assign p12,@W@,timeline,Regional%20Manager
ceo-collections-upgrade-tag page,features%2Freports%2Fcollections.html%3Frange%3Dcustom%26tab%3Dentries,@W@,CEO
LIST
echo "Saved to $DROP"
