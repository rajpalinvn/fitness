#!/usr/bin/env bash
# Part 24 (#168) small round per role, before / after, at 1280 and 1024 into the review drop inbox.
# Usage: bash tools/shots-part24.sh after  |  SHOT_ROOT=<checkout of the old commit> bash tools/shots-part24.sh before   (never deletes anything)
set -u
ROOT="${SHOT_ROOT:-$(cd "$(dirname "$0")/.." && pwd)}"; OUTROOT="$(cd "$(dirname "$0")/.." && pwd)"
DROP="$OUTROOT/../fitness-review-drop/inbox/mockup/2026-12-09-part24/${1:-after}"
mkdir -p "$DROP" "$OUTROOT/tools/out/chrome-profile"
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"; [ -x "$CHROME" ] || CHROME="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
BASE="file:///$(cygpath -m "$ROOT" | sed 's/ /%20/g')"
PROF="$(cygpath -w "$OUTROOT/tools/out/chrome-profile")"
S="$BASE/tools/tests/shot.html"
while read -r name hash; do
  [ -z "$name" ] && continue
  f="$(echo "$hash" | cut -d, -f2 | sed 's/%2F/\//g; s/%3F.*//; s/%23.*//')"; case "$hash" in page,*) [ -f "$ROOT/$f" ] || { echo "  $name (skipped: page not in this version)"; continue; } ;; esac
  for w in ${WIDTHS:-1280 1024}; do
    h="${hash//@W@/$w}"; h="${h//@Y@/$(date -d yesterday +%Y-%m-%d)}"
    "$CHROME" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files --user-data-dir="$PROF" --no-first-run \
      --window-size=$w,$([ $w = 390 ] && echo 844 || echo 900) --virtual-time-budget=6000 --screenshot="$(cygpath -w "$DROP/$name-$w.png")" "$S#$h" >/dev/null 2>&1
  done
  echo "  $name"
done <<'LIST'
rm-packages page,features%2Fsettings%2Fpackages.html,@W@,Regional%20Manager
cm-packages page,features%2Fsettings%2Fpackages.html,@W@,Club%20Manager
ceo-p13-upgrade-receipt-line p13,@W@,membership,CEO
ceo-p13-transactions p13,@W@,txn,CEO
trainer-today page,features%2Ftrainer-app%2Findex.html%3Fas%3Du13%26tab%3Dtoday,@W@,CEO
trainer-clients page,features%2Ftrainer-app%2Findex.html%3Fas%3Du13%26tab%3Dclients,@W@,CEO
trainer-avail page,features%2Ftrainer-app%2Findex.html%3Fas%3Du13%26tab%3Davail,@W@,CEO
trainer-trials page,features%2Ftrainer-app%2Findex.html%3Fas%3Du13%26tab%3Dtrials,@W@,CEO
trainer-assess page,features%2Ftrainer-app%2Findex.html%3Fas%3Du13%26tab%3Dassess,@W@,CEO
client-home page,features%2Fclient-app%2Findex.html%3Fas%3Dp24%26tab%3Dhome,@W@,CEO
client-book page,features%2Fclient-app%2Findex.html%3Fas%3Dp24%26tab%3Dbook,@W@,CEO
client-sessions page,features%2Fclient-app%2Findex.html%3Fas%3Dp24%26tab%3Dsessions,@W@,CEO
LIST
echo "Saved to $DROP"
