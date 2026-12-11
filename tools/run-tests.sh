#!/usr/bin/env bash
# Mockup test runner: headless Chrome runs every test page in tools/tests/
# and takes Self-check screenshots. Output goes to tools/out/.
# It never deletes anything: the Chrome profile folder tools/out/chrome-profile
# is reused (sessionStorage does not survive between runs, so tests start clean).
#
# Usage:  bash tools/run-tests.sh
# Exit code: 0 = all PASS, 1 = at least one FAIL or a suite did not finish.

set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/tools/out"
PROFILE="$OUT/chrome-profile"
mkdir -p "$OUT" "$PROFILE"

CHROME=""
for c in "/c/Program Files/Google/Chrome/Application/chrome.exe" \
         "/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" \
         "$(command -v google-chrome 2>/dev/null)" "$(command -v chromium 2>/dev/null)"; do
  if [ -n "$c" ] && [ -x "$c" ]; then CHROME="$c"; break; fi
done
if [ -z "$CHROME" ]; then echo "No Chrome/Edge found"; exit 1; fi

# file:// URL for the project (Windows-friendly when cygpath exists)
if command -v cygpath >/dev/null 2>&1; then BASE="file:///$(cygpath -m "$ROOT" | sed 's/ /%20/g')"; else BASE="file://$(echo "$ROOT" | sed 's/ /%20/g')"; fi
PROF_ARG="$PROFILE"; command -v cygpath >/dev/null 2>&1 && PROF_ARG="$(cygpath -w "$PROFILE")"

run_chrome() { "$CHROME" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files \
  --user-data-dir="$PROF_ARG" --no-first-run --no-default-browser-check "$@" 2>/dev/null; }

TOTAL_PASS=0; TOTAL_FAIL=0; STATUS=0
echo "Mockup tests  $(date '+%Y-%m-%d %H:%M')"
# #170 design rule A2: no hard-coded colour / font size / font / breakpoint outside shared/tokens.css
PY="$(command -v python 2>/dev/null || command -v python3 2>/dev/null)"
if [ -z "$PY" ]; then echo "  tokens: FAIL (python not found, cannot run tools/check-tokens.py)"; STATUS=1; TOTAL_FAIL=$((TOTAL_FAIL + 1))
else
  "$PY" "$ROOT/tools/check-tokens.py" > "$OUT/tokens.txt"
  P=$(grep -c '^PASS' "$OUT/tokens.txt"); F=$(grep -c '^FAIL' "$OUT/tokens.txt")
  echo "  tokens: $P PASS, $F FAIL"; grep '^FAIL' "$OUT/tokens.txt" | sed 's/^/    /'
  TOTAL_PASS=$((TOTAL_PASS + P)); TOTAL_FAIL=$((TOTAL_FAIL + F)); [ "$F" -gt 0 ] && STATUS=1
fi
for suite in shell profile features convert masters today quicklead payments clients roles access trial ownership answers renewal lifecycle ptquote nodecision values branches clientwork realign part7 part8 part9 part10 part11 part12 part13 part14 part15 part16 part17 part18 part19 part20 part21 part22 part23 part24 part25 part26 part26b part26c part26d part26e part26f part26g part26h console; do
  RES="$OUT/$suite.txt"
  run_chrome --window-size=1400,1000 --virtual-time-budget=$( { [ "$suite" = console ] || [ "$suite" = part20 ] || [ "$suite" = part21 ] || [ "$suite" = part22 ] || [ "$suite" = part23 ] || [ "$suite" = part24 ] || [ "$suite" = part25 ] || [ "$suite" = part26 ] || [ "$suite" = part26b ] || [ "$suite" = part26c ] || [ "$suite" = part26d ] || [ "$suite" = part26e ] || [ "$suite" = part26f ] || [ "$suite" = part26g ] || [ "$suite" = part26h ]; } && echo 240000 || echo 30000) --dump-dom "$BASE/tools/tests/$suite.html" \
    | sed -n '/<pre id="out">/,/<\/pre>/p' | sed 's/<[^>]*>//g; s/&gt;/>/g; s/&lt;/</g; s/&amp;/\&/g' > "$RES"
  P=$(grep -c '^PASS' "$RES"); F=$(grep -c '^FAIL' "$RES")
  if [ "$P" -eq 0 ] && [ "$F" -eq 0 ]; then echo "  $suite: DID NOT FINISH (see $RES)"; STATUS=1; TOTAL_FAIL=$((TOTAL_FAIL + 1)); continue; fi
  echo "  $suite: $P PASS, $F FAIL"
  grep '^FAIL' "$RES" | sed 's/^/    /'
  TOTAL_PASS=$((TOTAL_PASS + P)); TOTAL_FAIL=$((TOTAL_FAIL + F))
  [ "$F" -gt 0 ] && STATUS=1
done
echo "TOTAL: $TOTAL_PASS PASS, $TOTAL_FAIL FAIL"

# Self-check screenshots (1280px desktop, 900px tablet)
shot() { run_chrome --window-size="$2" --virtual-time-budget=5000 --screenshot="$(command -v cygpath >/dev/null 2>&1 && cygpath -w "$OUT/$1.png" || echo "$OUT/$1.png")" "$3" >/dev/null; }
shot list-1280      1280,800 "$BASE/features/leads/index.html"
shot list-900       900,800  "$BASE/features/leads/index.html"
shot settings-1280  1280,800 "$BASE/features/settings/index.html"
shot drawer-lead-1280    1280,800 "$BASE/tools/tests/shot.html#p1,1280,timeline"
shot drawer-client-900   900,800  "$BASE/tools/tests/shot.html#p7,900,membership"
shot convert-1280      1280,800 "$BASE/tools/tests/shot.html#p1,1280,convert"
shot convert-900       900,800  "$BASE/tools/tests/shot.html#p1,900,convert"
shot convert-pay-1280  1280,800 "$BASE/tools/tests/shot.html#p1,1280,pay"
shot convert-pay-900   900,800  "$BASE/tools/tests/shot.html#p1,900,pay"
shot sales-1280        1280,800 "$BASE/tools/tests/shot.html#page,features%2Fsettings%2Fsales.html,1280,CEO"
shot clients-1280      1280,800 "$BASE/tools/tests/shot.html#page,features%2Fclients%2Findex.html,1280,CEO"
shot clients-900       900,800  "$BASE/tools/tests/shot.html#page,features%2Fclients%2Findex.html,900,Sales%20Executive"
shot today-mxm-1280     1280,900 "$BASE/tools/tests/shot.html#page,features%2Ftoday%2Findex.html,1280,MXM"
shot today-mxm-900      900,900  "$BASE/tools/tests/shot.html#page,features%2Ftoday%2Findex.html,900,MXM"
shot values-cm-1280     1280,900 "$BASE/tools/tests/shot.html#page,features%2Fsettings%2Fvalues.html,1280,Club%20Manager"
shot values-cm-900      900,900  "$BASE/tools/tests/shot.html#page,features%2Fsettings%2Fvalues.html,900,Club%20Manager"
shot quote-request-1280 1280,800 "$BASE/tools/tests/shot.html#p1,1280,qreq,Sales%20Executive"
shot quote-request-900  900,800  "$BASE/tools/tests/shot.html#p1,900,qreq,Sales%20Executive"
shot quote-create-1280  1280,800 "$BASE/tools/tests/shot.html#p1,1280,qnew,Club%20Manager"
shot quote-create-900   900,800  "$BASE/tools/tests/shot.html#p1,900,qnew,Club%20Manager"
shot quote-bill-1280    1280,800 "$BASE/tools/tests/shot.html#p43,1280,qbill,Sales%20Executive"
shot quote-bill-900     900,800  "$BASE/tools/tests/shot.html#p43,900,qbill,Sales%20Executive"
shot convert-step3-1280 1280,800 "$BASE/tools/tests/shot.html#p1,1280,convert3,CEO"
shot quicklead-1280    1280,800 "$BASE/tools/tests/shot.html#p1,1280,quicklead"
shot quicklead-900     900,800  "$BASE/tools/tests/shot.html#p1,900,quicklead"
shot packages-1280     1280,800 "$BASE/tools/tests/shot.html#page,features%2Fsettings%2Fpackages.html,1280,CEO"
shot packages-900      900,800  "$BASE/tools/tests/shot.html#page,features%2Fsettings%2Fpackages.html,900,CEO"
shot fobs-1280         1280,800 "$BASE/tools/tests/shot.html#page,features%2Fsettings%2Fitems.html%3Ftab%3Dfobs,1280,Club%20Manager"
shot items-900         900,800  "$BASE/tools/tests/shot.html#page,features%2Fsettings%2Fitems.html%3Ftab%3Dstock,900,CEO"
shot noaccess-1280     1280,800 "$BASE/features/settings/packages.html"
shot today-1280        1280,800 "$BASE/tools/tests/shot.html#page,features%2Ftoday%2Findex.html,1280,Sales%20Manager"
shot today-900         900,800  "$BASE/tools/tests/shot.html#page,features%2Ftoday%2Findex.html,900,CEO"
shot today-se-1280     1280,800 "$BASE/features/today/index.html"
shot roles-1280        1280,800 "$BASE/tools/tests/shot.html#page,features%2Fsettings%2Froles.html,1280,CEO"
shot roles-900         900,800  "$BASE/tools/tests/shot.html#page,features%2Fsettings%2Froles.html,900,CEO"
shot roles-values-1280 1280,800 "$BASE/tools/tests/shot.html#page,features%2Fsettings%2Froles.html%3Ftab%3Dvalues,1280,CEO"
shot trial-1280        1280,800 "$BASE/tools/tests/shot.html#p26,1280,trial"
shot trial-900         900,800  "$BASE/tools/tests/shot.html#p26,900,trial"
shot today-approvals-1280 1280,800 "$BASE/tools/tests/shot.html#page,features%2Ftoday%2Findex.html,1280,CEO"
shot ownership-today-cm-1280 1280,800 "$BASE/tools/tests/shot.html#page,features%2Ftoday%2Findex.html,1280,Club%20Manager"
shot ownership-today-cm-900  900,800  "$BASE/tools/tests/shot.html#page,features%2Ftoday%2Findex.html,900,Club%20Manager"
shot ownership-leads-cm-1280 1280,800 "$BASE/tools/tests/shot.html#page,features%2Fleads%2Findex.html,1280,Club%20Manager"
shot ownership-leads-cm-900  900,800  "$BASE/tools/tests/shot.html#page,features%2Fleads%2Findex.html,900,Club%20Manager"
shot ownership-transfer-1280 1280,800 "$BASE/tools/tests/shot.html#p34,1280,timeline"
shot ownership-release-900   900,800  "$BASE/tools/tests/shot.html#p30,900,timeline"
shot answers-clients-1280 1280,800 "$BASE/tools/tests/shot.html#page,features%2Fclients%2Findex.html,1280,CEO"
shot answers-premium-1280  1280,800 "$BASE/tools/tests/shot.html#p2,1280,convert"
shot answers-roles-900     900,800  "$BASE/tools/tests/shot.html#page,features%2Fsettings%2Froles.html,900,CEO"
shot renewal-hold-1280 1280,800 "$BASE/tools/tests/shot.html#p40,1280,membership"
echo "Screenshots: tools/out/*.png"
exit $STATUS
