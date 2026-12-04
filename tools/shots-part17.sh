#!/usr/bin/env bash
# Part 17 (#148) responsive trainer + client apps at 390, 1024 and 1280 into the review drop inbox.
# Usage: bash tools/shots-part17.sh before|after      (never deletes anything)
set -u
ROOT="${SHOT_ROOT:-$(cd "$(dirname "$0")/.." && pwd)}"; OUTROOT="$(cd "$(dirname "$0")/.." && pwd)"
DROP="$OUTROOT/../fitness-review-drop/inbox/mockup/2026-12-04-part17/${1:-after}"
mkdir -p "$DROP" "$OUTROOT/tools/out/chrome-profile"
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"; [ -x "$CHROME" ] || CHROME="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
BASE="file:///$(cygpath -m "$ROOT" | sed 's/ /%20/g')"
PROF="$(cygpath -w "$OUTROOT/tools/out/chrome-profile")"
S="$BASE/tools/tests/shot.html"
while read -r name hash; do
  [ -z "$name" ] && continue
  for w in 390 1024 1280; do
    h="${hash//@W@/$w}"
    "$CHROME" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files --user-data-dir="$PROF" --no-first-run \
      --window-size=$w,$([ $w = 390 ] && echo 844 || echo 900) --virtual-time-budget=6000 --screenshot="$(cygpath -w "$DROP/$name-$w.png")" "$S#$h" >/dev/null 2>&1
  done
  echo "  $name"
done <<'LIST'
trainer-today page,features%2Ftrainer-app%2Findex.html%3Fas%3Du13,@W@,CEO
trainer-clients page,features%2Ftrainer-app%2Findex.html%3Fas%3Du13%26tab%3Dclients,@W@,CEO
trainer-availability page,features%2Ftrainer-app%2Findex.html%3Fas%3Du13%26tab%3Davail,@W@,CEO
trainer-trials page,features%2Ftrainer-app%2Findex.html%3Fas%3Du13%26tab%3Dtrials,@W@,CEO
client-home page,features%2Fclient-app%2Findex.html%3Fas%3Dp24,@W@,CEO
client-book page,features%2Fclient-app%2Findex.html%3Fas%3Dp24%26tab%3Dbook,@W@,CEO
client-sessions page,features%2Fclient-app%2Findex.html%3Fas%3Dp24%26tab%3Dsessions,@W@,CEO
LIST
echo "Saved to $DROP"
