#!/usr/bin/env bash
# All turtle page tests, against the BUILT page (run tools/build.py first) served at $TURTLE_URL
# (default http://127.0.0.1:8099/turtle/, a local server of the repo root). Prints one line per test; exit 1 if any fails.
#   UPDATE_REF=1 tests/run_all.sh   -> after a change ON PURPOSE (new example, new behaviour): store the new reference hashes
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
NODE="${NODE:-/home/abdul/node-v22.20.0-linux-x64/bin/node}"
OUT="${TURTLE_OUT:-$HERE/out}"; export TURTLE_OUT="$OUT"
mkdir -p "$OUT"
fail=0
run() { local name="$1"; shift; echo "== $name"; if "$@" > "$OUT/$name.log" 2>&1; then tail -n 2 "$OUT/$name.log"; else fail=1; cat "$OUT/$name.log"; echo "FAILED: $name"; fi; }

if [ "${UPDATE_REF:-0}" = "1" ]; then
  run vhash    "$NODE" "$HERE/vhash.js" "$HERE/ref/vhash.json"
  run snapshot "$NODE" "$HERE/snapshot.js" "$HERE/ref/snapshot.json"
  echo "reference hashes updated in $HERE/ref/"
else
  run vhash    "$NODE" "$HERE/vhash.js" "$OUT/vhash.json" "$HERE/ref/vhash.json"          # compile() of every example = reference
  run snapshot "$NODE" "$HERE/snapshot.js" "$OUT/snapshot.json" "$HERE/ref/snapshot.json" # drawings, Python, Logo, blocks (AR+EN) = reference
fi
rm -rf "$OUT/py"
run asg_ui   "$NODE" "$HERE/asg_ui.js"      # the whole page, AR + EN + phone (saves the Python of every example)
run ui_small "$NODE" "$HERE/ui_small.js"    # step highlight, colour menu, pen styles, ＋ menu
run errline_ui "$NODE" "$HERE/errline_ui.js"  # the line that stopped the program: red frame + «📍 أرني السطر»
run file_ui "$NODE" "$HERE/file_ui.js"        # 💾 save with a name / open / wrong file / spinner / undo
run xpad_ui "$NODE" "$HERE/xpad_ui.js"        # the «=» keypad on a touch screen (10 → 9, ready lines, keys, text, undo; pc keeps typing)
run speed_ui "$NODE" "$HERE/speed_ui.js"      # the speed button + panel of ten numbers: phone, tablets, pc; number, slider, tap outside
run scale_ui "$NODE" "$HERE/scale_ui.js"      # paper of 1000 steps, one step = one size, the zoom chip, the faint grid and its button
run repeat_limit "$NODE" "$HERE/repeat_limit.js"  # «كرّر» up to 10,000 laps; more = a clear message, never a silent cut
run random_ui "$NODE" "$HERE/random_ui.js"    # 🎲 random number: line + number box, range, seed, errors, step, Python/Logo, links, pc/phone/tablet
run live_ui  "$NODE" "$HERE/live_ui.js"     # time and endless loops: clock, ⏹, timer timing, while/do-while, guards, step, share, phone
run print_ui "$NODE" "$HERE/print_ui.js"    # «اطبع», «🖥 الشاشة», «اكتب على الورقة»: output, 200-line cap, step, copy, rotation, languages, links, Python
run task_ui  "$NODE" "$HERE/task_ui.js"     # «✅ سلّم الحل» task mode + ?ex=N: every task's check, spinner, marks, solved list, phone
run dnd_ui   "$NODE" "$HERE/dnd_ui.js"      # drag and drop: mouse (AR, EN), finger (phone), whole loops / «إذا» with branches, refusals, variables, «↶ تراجع», > < ==
run nest_ui  "$NODE" "$HERE/nest_ui.js"     # loops inside each other, up to 5: mouse, phone, labels, colours, i j k m n, page = real Python, links
run cards_ui "$NODE" "$HERE/cards_ui.js"    # slim one-line cards: ▲▼✕ on the touched card, the number window, ＋ in the tail, «إذا» without empty parts, sizes
run vars_cases "$NODE" "$HERE/vars_cases.js"  # every variable case ONE BY ONE: the page against real Python (stub turtle); texts, brackets, limits, links
run python   bash "$HERE/py_run.sh"         # every saved Python program runs with the stub turtle
[ "$fail" -eq 0 ] && echo "ALL TESTS PASSED" || echo "SOME TESTS FAILED (logs in $OUT)"
exit "$fail"
