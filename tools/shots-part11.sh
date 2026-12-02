#!/usr/bin/env bash
# Part 11 (#140) before / after screenshots at 1280 and 1024 into the review drop inbox.
# Usage: bash tools/shots-part11.sh before|after      (never deletes anything)
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DROP="$ROOT/../fitness-review-drop/inbox/mockup/2026-12-02-part11/${1:-after}"
mkdir -p "$DROP" "$ROOT/tools/out/chrome-profile"
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"; [ -x "$CHROME" ] || CHROME="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
BASE="file:///$(cygpath -m "$ROOT" | sed 's/ /%20/g')"
PROF="$(cygpath -w "$ROOT/tools/out/chrome-profile")"
S="$BASE/tools/tests/shot.html"
while read -r name hash; do
  [ -z "$name" ] && continue
  for w in 1280 390; do
    h="${hash//@W@/$w}"
    "$CHROME" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files --user-data-dir="$PROF" --no-first-run \
      --window-size=$w,$([ $w = 390 ] && echo 844 || echo 900) --virtual-time-budget=6000 --screenshot="$(cygpath -w "$DROP/$name-$w.png")" "$S#$h" >/dev/null 2>&1
  done
  echo "  $name"
done <<'LIST'
trainer-login page,features%2Ftrainer-app%2Findex.html,@W@,CEO
trainer-today page,features%2Ftrainer-app%2Findex.html%3Fas%3Du13,@W@,CEO
trainer-clients page,features%2Ftrainer-app%2Findex.html%3Fas%3Du13%26tab%3Dclients,@W@,CEO
trainer-avail page,features%2Ftrainer-app%2Findex.html%3Fas%3Du13%26tab%3Davail,@W@,CEO
trainer-noslots page,features%2Ftrainer-app%2Findex.html%3Fas%3Du15%26tab%3Davail,@W@,CEO
trainer-trials page,features%2Ftrainer-app%2Findex.html%3Fas%3Du13%26tab%3Dtrials,@W@,CEO
client-login page,features%2Fclient-app%2Findex.html,@W@,CEO
client-home page,features%2Fclient-app%2Findex.html%3Fas%3Dp24,@W@,CEO
client-book page,features%2Fclient-app%2Findex.html%3Fas%3Dp24%26tab%3Dbook,@W@,CEO
client-sessions page,features%2Fclient-app%2Findex.html%3Fas%3Dp24%26tab%3Dsessions,@W@,CEO
mxm-today page,features%2Ftoday%2Findex.html,@W@,MXM
settings-pt page,features%2Fsettings%2Fpt-sessions.html,@W@,CEO
clients-list page,features%2Fclients%2Findex.html,@W@,CEO
assess-assessed p63,@W@,timeline,MXM
assess-running p61,@W@,timeline,MXM
assess-nosale p64,@W@,timeline,MXM
plans-pt-sessions p24,@W@,membership,MXM
LIST
echo "Saved to $DROP"
