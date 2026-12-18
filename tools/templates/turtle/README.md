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
| `js/editor.js` | «برنامجك»: `blockHTML()`, `listHTML()`, `render()`, `changed()`, the ＋ and colour menus, − / ＋ buttons, the «كرّر ▾» loop-kind list (`lpick`, `switchLoop`), `addAsk()` |
| `js/vars.js` | the «متغيّر جديد» window, `VDICT`, the «📦 المتغيّرات» panel (`showVars`) |
| `js/screen.js` | «🖥️ الشاشة»: `screenOn()` (shown only when the program prints), `outNow()`, `showOut()` (last 200 lines, «…» note, the step's line lit), the «نسخ» button |
| `js/code.js` | the Logo and Python views (`logoCode`, `pyCode`, `pyProgram`, `renderCode`) |
| `js/gallery.js` | the examples window: cards, thumbnails, choosing an example, «صفحة فارغة» |
| `js/share.js` | the link `#p=…` (`saveHash`, `loadHash`, `sanitize`), share, save picture |
| `js/vote.js` | «شارك للتصويت»: the picture card for a WhatsApp group |
| `js/page.js` | language switch, tips, themes, help window, `fitStage()` |
| `js/main.js` | start-up (always last) |

Each `js/` file starts with a short header: what it holds, what it uses, where to change common things.

## How the scripts work together

The files are plain scripts, not modules. They share one global scope, as if they were one file.
- **Load order** (in `index.html`): `core → blocks → examples → state → engine → draw → live → run → step → editor → vars → screen → code → gallery → share → vote → page → main`, then `phone.js`.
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
| «✍️ اكتب على الورقة» | `{ t: "write", item, size, rot }` size 8–72 steps, `rot` `"head"` (along the heading, default) / `"flat"` | flat: `t.write(x, align="center", font=("Arial", size, "normal"))`; head: helper `write_turned()` (Tk `create_text(x, -y, angle=t.heading())`) | `LABEL x` + a comment (size/turning are page only) |

- **An item** is a text `{ s: "عمري" }` or a value `{ n: 9 | "$v1" | "$@sec" }` (the value menu of «=» + «✎ نص»). An example's text may be `{ s: [ar, en] }` (`TX2`): `exProg()` (gallery.js) and the language switch (page.js) turn it into one language.
- **Output** joins the items with one space, like Python's `print(a, b, c)`; numbers as in the variables panel (`nf`: 2 decimals at most).
- **The engine**: a print adds `{ s, i, k, e }` to `M.out` (k = segments drawn before it, e = «امسح» count), so a line shows when the drawing reaches it; trace entries carry `o` (lines printed so far) for step by step. A written text is a segment of length 0 with a 12th field `{ s, size, a, h, w, hh, ex, ey }`; it counts in the zoom (`segsBox`), cards, the vote picture, step by step and taps.
- **Languages**: texts are cleaned by `cleanText()` (no control characters, no bidi overrides/isolates U+202A–202E, U+2066–2069, 60 characters). Screen lines use `dir="auto"` + `unicode-bidi: plaintext`; the canvas sets `direction` from the first strong letter (`rtlText`). Python strings are `JSON.stringify` (valid Python 3); Logo uses `[words]` or `[|text|]` with `\` escapes when the text has `[ ] ( ) { } ; \ | ~` or extra spaces.
- **Python** of a program that writes starts with `t.setheading(90)` (as the page), so places and angles match; a comment warns that Arabic on the turtle window may show unjoined letters.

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
| `asg_ui.js` | the whole page (37 checks): every example draws in AR and EN; variables, the «=» line and its window; step texts; errors; share and old links; phone 390×844; no page errors. Saves every Python program to `out/py/` |
| `ui_small.js` | step highlight, colour menu (computer + phone), pen sizes/dashes in Logo, the ＋ menu inside a nested loop (AR, EN, phone) |
| `live_ui.js` | time and endless loops (about 50 checks): the clock runs and its hand moves, ⏹, timer timing ± 15 %, the «طالما» spiral, the pair with 300 (0 lines / 1 line), the 10,000-lap guard (AR+EN), «دائمًا» at the line limit with the page answering (a 100 ms timer is never 200 ms late), step by step through a wait, ⏩ live, share links (good and bad), the ＋ menu and «كرّر ▾», EN, phone 390×844. Screenshots `out/live_*.png` |
| `print_ui.js` | «اطبع» / «🖥️ الشاشة» / «اكتب على الورقة» (142 checks): each example's lines (AR+EN) = Python's lines (stub), the 200-line cap with a timer, step highlight and going back, «نسخ», no screen without «اطبع», items ＋ ✕ ▾, rotated pixels (vertical / 45° / flat), Python text places and angles = page, 12 languages (directions, natural order, Arabic joined), link cleaning, `" \\ '` in Python, Logo bars, phone 390×844 and sideways. Screenshots `out/print_*.png` |
| `py_run.sh` | every saved Python program runs with the stub turtle `tests/stub/turtle.py` (through `tests/stub/run_one.py`). The stub is put first on `sys.path`, so no window opens. It also checks `t.write` and the Tk canvas of `write_turned` (`STUB_DUMP` saves every text). `time.sleep` does not sleep: after 5 calls (or 300,000 moves) the stub stops an endless program with `StubStop` («STUB_OK stopped …») |

`vhash` and `snapshot` prove that a refactor changed nothing. After a change in behaviour on purpose, refresh them with `UPDATE_REF=1`.
