# /turtle/ — «ماذا سترسم السلحفاة؟» (source)

The turtle programming page. `tools/build.py` (`page_turtle()`) publishes it to `/turtle/`.
Only the `.css` and `.js` files and `index.html` are published. `tests/` and this README stay in the source.

## File map

| file | what it holds |
|---|---|
| `index.html` | the markup: panels, buttons, dialogs, and the `<script>` list (load order) |
| `common.css`, `desktop.css`, `phone.css` | styles: shared, computers, phones (tabs) |
| `phone.js` | phones only: the three tabs at the bottom (separate, talks to the turtle through `window.Turtle`) |
| `js/core.js` | `$`, `PHONE`, language `L` + `T(ar, en)`, `LIMITS`, `esc`, `showInfo`, `toast`, `cleanText()` (one safe line of any language), `rtlText()` (its direction) |
| `js/blocks.js` | the language: shapes, colours, block makers `R S FD BK TURN COL PEN IF IFX Q ASG V`, `FOREVER EVERY WHILE DOWHILE WAIT CLS`, pen styles, `OPS`, `TESTS`, `LOOPS` (loop kinds), `CLOCKS` (real-time values), `KIND` + `KICON` (the ＋ menu), `kidsOf`, `condsOf`, `isLive` / `isEndless`, `PRINT WRITE` + items `TX VL TX2`, `itemsOf`, `txtOf`, `ROTS`, `usesPrint`, `textBox()` |
| `js/examples.js` | `EXAMPLES` (data) and `EXCATS` (sections) |
| `js/state.js` | `prog` (the program being edited), `vars`, variable helpers (a real-time value acts as a variable: `varOf("$@sec")`), `pruneVars`, `clocksOn` / `usedClocks` |
| `js/engine.js` | `machine()`: the interpreter as a generator (it can stop at a wait and go on later); `compile()`: runs it to the end at once (+ trace for step by step); `clockNow()`; questions, values, error texts |
| `js/draw.js` | the canvases (`ink`, `topCtx`), zoom (`fitOf`, `fitBox`, `segsBox`), line styles, turtle, speeds, `advanceDraw()` (shared), `tick()` (animation of a normal program), written texts (`paintText`, `TEXTFONT`, `segHead`, `textHalo`, `textHit`) |
| `js/live.js` | the live runner for programs that work with time: `liveStart()`, `liveFrame()`, `liveStop()` (⏹), pause/resume, the fixed scale `LIVEFIT` |
| `js/run.js` | the «ارسم» button states (incl. ⏹ «أوقف»), `start()`, `resumeJob()`, `stale()`, tap a line to see its command, `blockText()`, `loopText()` |
| `js/step.js` | «خطوة بخطوة»: `stepText()` (+ `loopStepText()` for the new loops, «انتظر», «امسح»), `stepShow()`, `stepGo()`, the step bar |
| `js/editor.js` | «برنامجك»: `blockHTML()`, `listHTML()`, `render()`, `changed()`, the ＋ and colour menus, the step code of − / ＋ (`bump`, `stepKeys`), the «كرّر ▾» loop-kind list (`lpick`, `switchLoop`), `addAsk()` |
| `js/cards.js` | the slim one-line cards (owner chose 1-A … 6-A, 19 Dec 2026, proposal «Compact Cards»): the touched card (`selB`, `applySel`: ▲▼✕ only on it, as a bar above it, with a loop's words), the number window (`openPop`, `quickFor`: −big − [n] ＋ ＋big, ready values, ✓, «⌨» on a phone; no keyboard on a phone until «⌨») |
| `js/drag.js` | drag and drop (owner, 19 Dec 2026): ⠿ moves a command with everything inside it (`slots`, `pickSlot`, `why` = the reason a place is refused), variable chips (`renderVchips`, `varTarget`, `dropVar`), «↶ تراجع» (`remember`, `undoLast`; 30 steps), auto-scroll near the edge. Pointer Events: mouse, finger, pen |
| `js/vars.js` | the «متغيّر جديد» window, `VDICT`, the «📦 المتغيّرات» panel (`showVars`) |
| `js/screen.js` | «🖥️ الشاشة»: `screenOn()` (shown only when the program prints), `outNow()`, `showOut()` (last 200 lines, «…» note, the step's line lit), the «نسخ» button |
| `js/code.js` | the Logo and Python views (`logoCode`, `pyCode`, `pyProgram`, `renderCode`) |
| `js/gallery.js` | the examples window: cards, thumbnails, choosing an example, «صفحة فارغة» |
| `js/share.js` | the link `#p=…` (`saveHash`, `loadHash`, `sanitize`), share, save picture |
| `js/vote.js` | «شارك للتصويت»: the picture card for a WhatsApp group |
| `js/page.js` | language switch, tips, themes, help window, `fitStage()` (also places the task banner) |
| `js/tasks.js` | `TASKS` (data only): the tasks of the seed course, strict JSON between `/*JSON*/` and `/*END*/` (see "Tasks" below) |
| `js/task.js` | task mode `?task=<id>` («✅ سلّم الحل»: banner, ghost, `taskJudge()`, marks, solved list) and the link `?ex=N`; `linkStart()` for main.js |
| `js/main.js` | start-up (always last) |

Each `js/` file starts with a short header: what it holds, what it uses, where to change common things.

## How the scripts work together

The files are plain scripts, not modules. They share one global scope, as if they were one file.
- **Load order** (in `index.html`): `core → blocks → examples → state → engine → draw → live → run → step → editor → vars → screen → code → gallery → share → vote → page → tasks → task → main`, then `phone.js`.
- A file may **call** functions from any file inside functions and event handlers. These run only after `main.js`.
- Code that runs **while the file loads** may use only earlier files. Examples: `EXAMPLES` uses the block makers, and `prog` starts as `EXAMPLES[0]`.
- New files: add a `<script src="js/name.js">` line in the right place. The build stops if a `.js`/`.css` file is not linked in `index.html`.
- Do not declare a global named like a browser global. `top`, `name`, `status`, `parent` and `self` are examples. That is why the overlay canvas is `topCtx`.

## Time and endless loops (owner chose 1-A 2-A 3-A 4-A, 18 Dec 2026)

**The blocks** (data as stored in `prog` and in share links):

| block | data | Python | Logo |
|---|---|---|---|
| «كرّر N مرة» | `{ t: "repeat", n, body }` (unchanged) | `for _ in range(n):` | `REPEAT n [ ]` |
| «كرّر دائمًا ∞» | `{ t: "loop", lp: "forever", body }` | `while True:` | `FOREVER [ ]` |
| «⏱ كل [1] ثانية، كرّر» | `{ t: "loop", lp: "timer", sec, body }` | `while True:` … `time.sleep(1)` | `FOREVER [ … WAIT 60 ]` |
| «كرّر طالما [سؤال]» | `{ t: "loop", lp: "while", k, n, lv, on?, body }` | `while cond:` | `WHILE [cond] [ ]` |
| «نفّذ … ثم كرّر طالما [سؤال]» | `{ t: "loop", lp: "do", k, n, lv, on?, body }` | `while True:` … `if not (cond): break` | `DO.WHILE [ ] [cond]` |
| «⏳ انتظر [N] ثانية» | `{ t: "wait", sec }` (0.1 … 60) | `time.sleep(N)` | `WAIT N*60` |
| «🧽 امسح الورقة» | `{ t: "clear" }` | `clear_paper()` (helper: `t.clear()`, `t.home()`, `t.setheading(90)`, pen kept) | `CS` |
| «🕒 الثانية / الدقيقة / الساعة الآن» | `"$@sec"`, `"$@min"`, `"$@hour"` in any number box or question | `time.localtime().tm_sec` … (hours 0–23) | `SECOND` … (with a comment: Logo has no standard clock) |
| «الطول = 🎲 [1] إلى [100]» (20 Dec 2026) | `{ t: "rnd", v, lo, hi }` (lo / hi: a number or a variable, −1000 … 1000) | `size = random.randint(1, 100)` | `MAKE "size 1 + RANDOM 100` |
| 🎲 in a number box («تقدّم 🎲 10 إلى 60») | `{ r: [lo, hi] }` in `n`, `deg`, `size`, `w`, `sec` (not questions, «اطبع», the timer) | `t.forward(random.randint(10, 60))` | `FD (10 + RANDOM 51)` |

- The question of «طالما» is the one of «إذا» (`k n lv on`, `TESTS`); `lv` counts the loops AROUND the loop. «نفّذ» shows it in its foot bar.
- Every loop is the same open box (`class="blk repeat loop <lp>"`); its first word «كرّر ▾» is a list that changes the kind.
- The real-time values appear in the ▾ menus (`clocksOn`) only in programs that work with time (or already use one), so the other programs' blocks stay as they were.
- Python of a live program starts with `t.setheading(90)` (facing up, as on the page) and imports `time` only when it uses it.

**How a program runs.** `isLive(prog)` (any new loop, «انتظر» or «امسح») decides:
- *Normal program:* as before. `compile()` computes the whole drawing, `fitOf()` zooms it to the paper, `tick()` animates it. The reference hashes prove this path is unchanged.
- *Live program* (`live.js`): the machine runs a little in every animation frame (at most `BUDGET` ms and `LIMITS.ahead` lines ahead of the drawing), and stops at a wait or before «امسح». The drawing follows at the chosen speed. When it has caught up, a wait starts its **real** seconds, «امسح» clears the paper (the old lines leave memory), the end ends the run.
- **Timing:** waits are real seconds at every speed; the speed changes only how fast the lines between two waits are drawn; «فوري» draws up to the next wait at once. The timer is `while True: body; sleep(N)`, as in Python, so a lap takes the drawing time + N seconds.
- **Scale:** an endless program (`isEndless`: forever / timer) uses `LIVEFIT` (1 step = 2 px, start in the middle: ±250 steps fit); a live program that ends is fitted from a quick dry run.
- **Guards:** a «طالما» / «نفّذ» that passes `LIMITS.laps` (10,000) laps with no wait stops with «هذا التكرار لم ينتهِ بعد 10,000 لفّة: هل يتغيّر شيء داخله؟»; «دائمًا» with no wait keeps `LIMITS.segments` and its message. A «طالما» that never ran, or a «نفّذ» that ran once, says so in the info line.
- **⏹ «أوقف»** replaces ⏸ while an endless program runs. Other live programs keep ⏸ / ▶ (a wait keeps the seconds it has left).
- **Step by step** uses `compile()` with a trace (at most `MAXTRACE` steps): «انتظر» is a step that does not wait, the laps of endless loops are numbered, «امسح» keeps the old lines in memory (trace entries carry `c0`, where the paper starts). ⏩ «ارسم الباقي» (or ▶) restarts live with the same seed and runs the steps already seen at once (`skip`).
- **Thumbnails** of live examples: `compile()` stops after the first lap of an endless loop; the time is fixed at 10:10:30 (`THUMBTIME`) and the random colours use a fixed seed. Tests fix the time with `window.TURTLE_TEST_TIME = [10, 10, 30]`.

## Print and write on the paper (owner chose 1-A 2-A 3-A, 19 Dec 2026)

| block | data | Python | Logo |
|---|---|---|---|
| «🖨️ اطبع» | `{ t: "print", items: [item, …] }` (1–3 items) | `print("عمري", age, "سنوات")` | `(PRINT [عمري] :age [سنوات])` (`PRINT x` for one item) |
| «✍️ اكتب على الورقة» | `{ t: "write", item, size, rot }` size 8–200 steps, `rot` `"head"` (along the heading, default) / `"flat"` | flat: `t.write(x, align="center", font=("Arial", size, "normal"))`; head: helper `write_turned()` (Tk `create_text(x, -y, angle=t.heading())`) | `LABEL x` + a comment (size/turning are page only) |

- **An item** is a text `{ s: "عمري" }` or a value `{ n: 9 | "$v1" | "$@sec" }` (the value menu of «=» + «✎ نص»). An example's text may be `{ s: [ar, en] }` (`TX2`): `exProg()` (gallery.js) and the language switch (page.js) turn it into one language.
- **Output** joins the items with one space, like Python's `print(a, b, c)`; numbers exactly as Python prints them (`nf`, see below).
- **The engine**: a print adds `{ s, i, k, e }` to `M.out` (k = segments drawn before it, e = «امسح» count), so a line shows when the drawing reaches it; trace entries carry `o` (lines printed so far) for step by step. A written text is a segment of length 0 with a 12th field `{ s, size, a, h, w, hh, ex, ey }`; it counts in the zoom (`segsBox`), cards, the vote picture, step by step and taps.
- **Languages**: texts are cleaned by `cleanText()` (no control characters, no bidi overrides/isolates U+202A–202E, U+2066–2069, 60 characters). Screen lines use `dir="auto"` + `unicode-bidi: plaintext`; the canvas sets `direction` from the first strong letter (`rtlText`). Python strings are `JSON.stringify` (valid Python 3); Logo uses `[words]` or `[|text|]` with `\` escapes when the text has `[ ] ( ) { } ; \ | ~` or extra spaces.
- **Python** of a program that writes starts with `t.setheading(90)` (as the page), so places and angles match; a comment warns that Arabic on the turtle window may show unjoined letters.

## Variables: values, «=» lines, texts and brackets, exactly as Python (owner chose 1-A 2-A 3-A 4-A, 19 Dec 2026)

The rule: a child who moves to Python sees the same thing. Every case is tested one by one against real Python (`tests/vars_cases.js`).
The cases and the owner's decisions: `Tathqifi/series_programming/proposals/2026-12-19_Variables_All_Cases_vs_Python_AR.html`.

- **A «=» line** is ONE line, read right to left like the Python line: `{ t: "asg", v, x: [value, op, value, op, …] }`. A value is a number
  (`2`, `2.5`), a text `{ s: "سارة" }` (`TX`; examples `TX2`), a variable / real-time value `"$v1"`, or brackets `{ p: [ … ] }` (`PAR`).
  Makers `ASG(v, a, op, b)` (the old short form) and `ASGX(v, ...x)`. At most `LIMITS.xvals` (12) values, brackets `LIMITS.xdepth` (4) deep.
- Loops inside each other: at most `LIMITS.depth` (5) (owner, 19 Dec 2026; it was 2). Python counters `VARS` = i, j, k, m, n (reserved as variable codes); a shared link with a 6th loop drops that loop.
  Helpers (blocks.js): `xOf` (old `{a, op, b}` -> x), `xVals`, `xCount`, `xDepth`, `xHas`, `isTxt`, `textsOf`.
- **Values** (engine.js): a whole number is a JS number (Python int); a number with a fraction is a `Flt` (Python float): every ÷ gives a
  `Flt`, so 360 ÷ 4 shows `90.0`; int with Flt gives Flt. `nf()` writes a value as Python's `print()` (`pyFloat`: `51.42857142857143`,
  `1e-05`, `1.5e+16`, `0.0`). A text is a JS string; the panel shows it between «», `print` without.
- **Calculation** `evalX()`: Python's order (brackets, then × ÷, then + − left to right). `pyOp()` has Python's type rules: text + text
  joins, text × whole number repeats (≤ 0 gives an empty text), every other mix stops with a kind message that names the Python error
  (`kidErr(ar, en, "TypeError")`: «لا أستطيع أن أجمع نصًّا مع رقم…», ««5» هنا نص… احذف العلامتين», ÷ 0 -> ZeroDivisionError, no value
  yet -> NameError). Limits instead of silent clamps: a number above `NMAX` (10^15, still exact) or a text above `LIMITS.textMax` (200
  letters) stops kindly (Python would go on: the only two "page only" cases).
- **Step by step** (`xSteps`): the line with its values put in, then one operation at a time: `(7 + 3) × 4 ← 10 × 4 ← العمر الآن 40`.
- **Blocks that need a number** (`numIn` in the machine: تقدّم، ارجع، استدر، كرّر، الشكل، القلم، انتظر، اكتب، كل N ثانية) stop kindly on a
  text (TypeError, as Python). «استدر» turns by any number (`% 360`); «كرّر» uses the whole part (Python code keeps `int()`).
- **Questions**: «يساوي / أكبر من / أصغر من» may compare with a text (`{ s }` in `n`; menu «✎ نص»). Text = number is False (Python);
  even / odd / multiple of a text, and text < number, stop kindly (TypeError).
- **Code**: Python `pyX()` writes the same tokens and brackets (`full = first + " " + last`, never `+=`); `fracVars` (int() for range)
  and `textVars` are found from ÷, decimals and texts. Logo: texts joined with `(WORD …)`, a text × n with the helper `REPEAT.WORD`
  (defined once at the top when used).
- **Editor** (old notes; since 19 Dec 2026 the «=» line is ONE typed box: `xboxHTML`, `readBox`, `parseSrc` — see editor.js head) (editor.js `xHTML`, `xMenu`, `xSet`, `xAt`): each value has a box and a ▾ (رقم، ✎ نص، the variables, the time, «( ) ضعه بين
  قوسين», «✕ احذف هذه القيمة»); each operation is a list; «＋ عملية» adds «+ 1» (inside brackets: a small ＋); the «(» opens «احذف القوسين».
- **Numbers typed in any language** (`readNum`, core.js; owner, 19 Dec 2026): every number box is a text box that accepts the decimal
  digits of every script (`\p{Nd}`: 12, ١٢, ۱۲, १२, ১২, １２ …), ONE decimal point (`.` `٫` `．`) and a minus at the start. Anything else
  (letters, «五», 1,000, 1e5, two points) is refused: the old value stays and a kind note shows. All ~700 Unicode digits give the value
  Python's `unicodedata.decimal()` gives (checked by the test). The code always shows ASCII digits.
- **Links**: `sanitize()` turns an old `{a, op, b}` line into `x`; a broken line (odd length, unknown operation, too deep, too many values,
  unknown variable) becomes «= 0»; texts go through `cleanText()`; numbers are kept within ±`NMAX`.
- **Examples** 71–75 (appended; 0–70 unchanged): a text in the box, a text × 3, brackets first, the average, a question about a text.

## Tasks: «✅ سلّم الحل» (`?task=<id>`) and `?ex=N`

The lesson pages (`/learn/programming/seed/ep-EE/`, built by `tools/learn_pages.py`) link here.

- **`/turtle/?ex=N`** opens example N (its index in `EXAMPLES`) exactly as if it was chosen in the examples window ("try it yourself").
  A bad N keeps the normal page. A program in the link (`#p=…`) wins over `?ex`.
- **`/turtle/?task=seed-05-2`** opens a task: a banner above the paper (title, request, «✅ سلّم الحل / Hand in», «↩ إلى الدرس»
  to `/learn/programming/seed/ep-05/`, the answer line), the program starts empty (or from the task's `start`), and the target is
  drawn faintly (canvas `#ghost`, under `#ink`) in the same coordinates (`taskBox()` widens the zoom of `fitOf` / `liveFit` so both fit;
  `clearInk()` redraws it). The student's work stays in `#p=…` like any program. An unknown id shows a friendly note and the normal page.
  On a phone held sideways `fitStage()` moves the banner beside the paper.
- **Data** (`js/tasks.js`): `const TASKS = /*JSON*/{ … }/*END*/;` — STRICT JSON (Python reads it). Each task:
  `{ "id": "seed-05-2", "ep": 5, "k": 2, "title": [en, ar], "ask": [en, ar], "target": [blocks], "vars"?: [V], "start"?: [blocks], "rules": {…} }`.
  Ids `seed-EE-K`: EE = episode 01–10, K = 2 «ارسم» (draw this), K = 3 «تحدٍّ» (challenge). Test 1 of each episode is the quiz on the lesson page.
  Blocks are in the stored format (as in share links). A task may use only the blocks taught up to its episode (checked by `tests/task_ui.js`).
- **Rules** (checked from the program, through every block body): `use` [kinds that must appear], `forbid` [kinds not allowed],
  `maxBlocks` N (every block counts, also those inside loops), `minCount` {kind: N}, `nest` N (2 = a loop inside a loop),
  `colours` true (compare ink colours) or [colour names that must be used], `out` [printed lines], `live` true (allow an endless/live
  program; otherwise it is refused kindly), `mirror` false (the side matters). Kinds: `fd bk turn shape repeat color pen if asg print write`,
  and for the other loops their `lp` (`forever timer while do`).
- **The check** (`taskJudge(task, program, vars)`, no page access; `compile()` with a fixed seed for both programs):
  only pen-down ink and written texts count (pen-up moves do not); points every diagonal/160 steps along every line;
  the two drawings are lined up by their boxes (centre, or an edge, or the start point: the best of 16 tries), so the start point,
  the order and the direction of the lines do not matter; the left-right mirror image is tried too (a shape drawn turning left instead
  of right), unless `mirror: false`. Tolerance `TOL`: 2 % of the target's diagonal, at least 3 and at most 8 steps; up to 0.5 % of the
  points may miss. Every target point needs student ink near it (else «ينقص جزء», red rings), every student point target ink (else
  «خطوط زائدة», orange rings); with `colours`, ink of the same colour must lie on each target point (else purple rings). Colours are
  ignored otherwise, and also when the target uses «لون عشوائي». Then the rules. Results: `why` = `empty live error over out nothing
  missing extra both colour use forbid maxBlocks minCount nest colours ok`.
- **Hand in**: the spinner shows on the first tap and repeat taps do nothing until the answer; the student's drawing is drawn at once
  (ghost under it, rings on `#marks` above it). A right answer is saved in **`localStorage["qapps-learn-tasks"]`** = JSON array of task
  ids (this device only, nothing is sent); the lesson pages read the same key to show ✓. The banner then shows «✓ حللته».
- Add a task: write it in `tasks.js`, then add its solutions to `SOL` in `tests/task_ui.js` (one drawn another way, two wrong ones).

## The eraser «ممحاة (لون الورقة)» and the clocks (owner, 19–20 Dec 2026)
- The owner saw the clock examples flicker: every second they cleared the paper («امسح الورقة») and drew the whole face again.
  Now the face is drawn ONCE, before «⏱ كل N ثانية»; in every lap the eraser wipes only the old hand and the new one is drawn.
- The colour `paper` (blocks.js `COLORS`) has the value `ERASE`: draw.js `penFor()` draws it with `destination-out` (the
  paper shows in every theme), at full strength and 2 px wider (no ghost of the line). On a canvas with its own background
  (the share picture, vote.js) it paints that background. Python: `t.pencolor(t.getscreen().bgcolor())`; Logo:
  `SETPENCOLOR BACKGROUND`. Its swatch (`swatchBg`) is the paper with thin stripes. Eraser lines are skipped by the tap on
  a line (run.js) and by the task check (task.js).
- The owner's rule for the hands: the second hand every second; the minute AND hour hands when the seconds finish a turn
  (new second angle − old one < 0, not «= 0»: a lap can be a little late); the hour hand moves inside its 30° slot,
  0.5° a minute (360 ÷ 12 = 30, 30 ÷ 60 = 0.5): `hour × 30 + minutes × 0.5`. All hands are drawn again every lap on top of
  themselves, which also mends any spot the eraser cut where the second hand passed over another hand.
- To fit these programs, `LIMITS.blocks` is 60 (it was 40). A clock that is never cleared keeps its lines: 250,000
  (`LIMITS.segments`) is about 5 hours of «ساعة كاملة».

## «⛔ اكسر الحلقة» and «%» (owner: «مهم جدًا»; chose 1-A 2-A 3-A, 20 Dec 2026)
- `{ t: "brk" }` (`BRK()`), Python's `break`: engine.js throws `BREAK`; the nearest «كرّر N» / `loop()` catches it and ends,
  and the program goes on after that loop. Allowed in all five loops (1-A); the ＋ menu offers it only inside a loop
  (`addHTML`: depth = loops around the list); outside one (a dragged block) it stops with a SyntaxError, as Python.
  `hasBrk(body)` (blocks.js) = this loop's body breaks it (a «اكسر» in it or in its «إذا», not in an inner loop):
  such a «دائمًا» / timer loop is not «endless» (`isEndless`, `Y_ENDLESS`), because it may end.
- Python `break`. Logo has no break (2-A): a loop that breaks becomes a procedure `TO LOOP1 … END` written at the top,
  called where the loop was, and «اكسر» is `STOP` (code.js `logoProcs`).
- `%` «باقي القسمة»: in `OPS`, `OPCH` (also «٪»), `OPRANK` 2 (as × ÷, left to right), `pyOp` with Python's sign rule
  (the sign of the divisor: -1 % 12 = 11); % 0 is a ZeroDivisionError. Logo `(MODULO a b)` (same sign rule).
  The «=» keypad has a % key. vars_cases m1–m9 and k1–k6 check both against real Python.
- 3-A: build.py puts a © notice at the top of every published turtle .js / .css; index.html has it in a comment and in the footer.
- Examples 76–79 (appended): growing squares (break), three colours in turn (% 3), the first number 7 divides (both),
  the 12-hour clock (% 12); section «اكسر الحلقة» in EXCATS.

## Add a new block kind (for example a new loop)

1. `js/blocks.js`: write a maker (like `R()`), and add the kind to `KIND` (menu name + new block) and `KICON`. If it holds blocks, keep them in `body` so `kidsOf()` finds them. A new loop kind: add it to `LOOPS` and `LOOPKINDS` too. If it needs time, make `isLive()` see it.
2. `js/engine.js`: what it does when it runs, in `one()` / `loop()` inside `machine()` (+ its trace entry for step by step). Anything that must wait: `yield { t: "wait", sec }`. Add any limit to `LIMITS` in `core.js`.
3. `js/editor.js`: how it looks, in `blockHTML()`. Field changes go in the `"change"` / `"click"` listeners. If it is a loop, update `hasLoop`.
4. `js/step.js`: its sentence in `stepText()`. `js/run.js`: its words in `blockText()`. `js/gallery.js`: its short form in `summary()`.
5. `js/code.js`: one branch in `logoCode()` and one in `pyCode()`. If it is a loop that `«إذا»` can ask about, also update `lapUsed()`.
6. `js/share.js`: accept it in `sanitize()`, or shared links drop it.
7. `js/state.js`: if a field may hold a variable, add the field in `refsIn()`.
8. Style: `common.css` (block colour class).
9. Build, then run the tests (below). A pure addition keeps the old reference hashes.

## Add an example

- Add it at the **end** of `EXAMPLES` in `js/examples.js`. Its `cat` picks the section, and the card appears there.
- **Never reorder or remove examples 0–58.** Published videos and links open them by their index.
- The display order is set by `EXCATS`: each section lists its cards in the order of the course (a card not listed comes last).
- A new example changes the snapshot reference on purpose. Refresh it with `UPDATE_REF=1 tests/run_all.sh` after checking the page.
  `snapshot.js` replaces `Math.random` with ONE fixed sequence for the whole page, so a new example with «لون عشوائي» (its card uses
  random numbers) also shifts the snapshot of older random-colour examples (2, 6, 23, 43, 44). That is not a change: `vhash.js`
  (a fixed seed per example) must still say that every old example is identical.

## Build and test

```bash
python3 tools/build.py                          # whole site (or only the turtle page: import build; build.page_turtle())
# only this page, from the repo root:  python3 -c "import sys; sys.path.insert(0, 'tools'); import build; print(build.page_turtle())"
bash tools/templates/turtle/tests/run_all.sh    # needs the local server: http://127.0.0.1:8099/ = repo root
```

The tests run headless Chrome with puppeteer-core. Change the paths with `TURTLE_URL`, `TURTLE_OUT`, `NODE`, `PUPPETEER` and `CHROME` (see `tests/lib.js`). The tests write screenshots and logs to `tests/out/`, which git ignores.

| test | checks |
|---|---|
| `vhash.js` | `compile()` of all examples = `ref/vhash.json` (segments, fixed seed, time 10:10:30) |
| `snapshot.js` | per example, AR + EN: finished drawing (pixels), Python, Logo, blocks, info line, each card, the sections = `ref/snapshot.json`. Live examples are taken at their first real wait (or end). Blocks are compared without the ＋ menus and with «كرّر ▾» read as its word |
| `asg_ui.js` | the whole page (49 checks): every example draws in AR and EN; variables, the «=» line (values, ▾, ＋ عملية, ✕, typing 2.5, brackets, the 6-value limit, a text, a text question) and its window; step texts; errors; share and old links; phone 390×844; no page errors. Saves every Python program to `out/py/` |
| `cards_ui.js` | the slim one-line cards (owner, 19 Dec 2026): every command and loop head is one row; ▲▼✕ hidden until a card is touched, then only on it, ▲ twice in a row, ✕, a tap outside / Esc unmark, ⠿ does not mark, a loop's words in the bar and nothing moves; the number window (keys, ready values per kind, hold ＋, ✓ / Esc, no phone keyboard until «⌨», typing on a computer); a loop's ＋ in its tail; «إذا» without «✔ نفّذ», «وإلا» only when it holds a command, «＋ وإلا» / «＋ وإلا إذا» in the tail; phone sizes (square ≤ 300 px, 5 loops + «إذا» ≤ 760 px); Python runs |
| `dnd_ui.js` | drag and drop (owner, 19 Dec 2026, choices 1-A … 5-A): ⠿ with the mouse (AR, EN) and a finger (phone); a loop / «إذا» moves with everything inside; refused moves (into itself, a 6th loop, a lap question out of its loop) stay put with a red line and the reason; Esc / letting go outside cancel; variable chips onto number boxes, «=» boxes, «اطبع», «إذا»; «↶ تراجع» after every kind of change; the question signs > < == (mirrored the Arabic way on the Arabic page); every new program's Python runs |
| `nest_ui.js` | loops inside each other, up to 5 (owner, 19 Dec 2026): built with the mouse (AR, EN, phone), no 6th loop offered, labels and colours of the 5 levels, the side bar getting thinner with each level (22 16 11 8 6 px; phone 14 10 7 5 4), Python counters i j k m n, the page's output = real Python, links with 5 and 6 loops |
| `ui_small.js` | step highlight, colour menu (computer + phone), pen sizes/dashes in Logo, the ＋ menu inside a nested loop (AR, EN, phone) |
| `live_ui.js` | time and endless loops (about 50 checks): the clock runs and its hand moves, ⏹, timer timing ± 15 %, the «طالما» spiral, the pair with 300 (0 lines / 1 line), the 10,000-lap guard (AR+EN), «دائمًا» at the line limit with the page answering (a 100 ms timer is never 200 ms late), step by step through a wait, ⏩ live, share links (good and bad), the ＋ menu and «كرّر ▾», EN, phone 390×844. Screenshots `out/live_*.png` |
| `print_ui.js` | «اطبع» / «🖥️ الشاشة» / «اكتب على الورقة» (142 checks): each example's lines (AR+EN) = Python's lines (stub), the 200-line cap with a timer, step highlight and going back, «نسخ», no screen without «اطبع», items ＋ ✕ ▾, rotated pixels (vertical / 45° / flat), Python text places and angles = page, 12 languages (directions, natural order, Arabic joined), link cleaning, `" \\ '` in Python, Logo bars, phone 390×844 and sideways. Screenshots `out/print_*.png` |
| `task_ui.js` | task mode (about 200 checks): `tasks.js` is strict JSON with the 20 ids and only taught blocks; for EVERY task the target, the same drawing from another start, a correct solution drawn another way pass and two or more wrong ones fail with the right reason; endless programs refused; the spinner on the first tap (repeat taps blocked); red / purple rings; ✔ saved in `qapps-learn-tasks` (also after a reload); «ابدأ من الصفر»; EN; `#p=`; phone 390×844 and 844×390; `?ex=N`; unknown ids. Screenshots `out/task_*.png` |
| `vars_cases.js` | every variable case ONE BY ONE (93 cases, about 170 checks): the page against real Python with the stub (printed lines, final values, distance walked, the error and where it stops, the step-by-step reduction, an exact expected answer); English, Chinese, Hindi, Russian and emoji texts; digits of every Unicode script vs Python's `unicodedata`; typing in the boxes; error messages in English; old and broken links; Logo of texts; examples 71–75 in AR and EN. Report `out/vars_cases.txt` |
| `py_run.sh` | every saved Python program runs with the stub turtle `tests/stub/turtle.py` (through `tests/stub/run_one.py`). The stub is put first on `sys.path`, so no window opens. It also checks `t.write` and the Tk canvas of `write_turned` (`STUB_DUMP` saves every text). `time.sleep` does not sleep: after 5 calls (or 300,000 moves) the stub stops an endless program with `StubStop` («STUB_OK stopped …») |

`vhash` and `snapshot` prove that a refactor changed nothing. After a change in behaviour on purpose, refresh them with `UPDATE_REF=1`.
