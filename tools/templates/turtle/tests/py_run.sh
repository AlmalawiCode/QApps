#!/usr/bin/env bash
# Runs every Python program the UI tests saved (out/py/*.py) with the STUB turtle module (tests/stub/turtle.py):
# no window opens, the stub counts the lines and checks pen sizes and colours, and prints STUB_OK at the end.
# Endless programs (while True) are stopped by the stub after a few time.sleep() calls or many moves: "STUB_OK stopped …".
# The stub folder is put FIRST on sys.path, otherwise Python's real turtle would open a window on the screen.
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="${TURTLE_OUT:-$HERE/out}"
STUB="$HERE/stub"
n=0; bad=0
for f in "$OUT"/py/*.py; do
  [ -e "$f" ] || { echo "no programs in $OUT/py: run asg_ui.js first"; exit 1; }
  n=$((n + 1))
  res="$(timeout 60 python3 "$HERE/stub/run_one.py" "$STUB" "$f" 2>&1 | tail -n 1)"
  case "$res" in STUB_OK*) ;; *) bad=$((bad + 1)); echo "FAIL $(basename "$f"): $res";; esac
done
echo "python: $((n - bad)) of $n programs ran with the stub ($(grep -l "while " "$OUT"/py/*.py 2>/dev/null | wc -l) of them with a while loop)"
[ "$bad" -eq 0 ]
