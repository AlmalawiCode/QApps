/* blocks.js — the language of the program: what a block can be.
   Holds: shapes, colours (+ "random" palette), block makers R() S() FD() BK() TURN() COL() PEN() IF() IFX() Q() ASG() V(),
   pen styles, operators OPS, the questions TESTS of «إذا», KIND (the ＋ menu: name + new block) and KICON (its icons),
   kidsOf() / condsOf() (the lists inside a block), MAXELIF,
   the loop kinds LOOPS + makers FOREVER() EVERY() WHILE() DOWHILE(), WAIT(), CLS(), the real-time values CLOCKS,
   someBlock(), isLive() / isEndless() (does a program need the live runner of live.js?),
   «🖨️ اطبع» PRINT() and «✍️ اكتب على الورقة» WRITE() with their items TX() (a text) / VL() (a value), itemsOf(), ROTS,
   usesPrint() (does the program need «🖥️ الشاشة»?) and textBox() (the size of a written text, for the zoom).
   Depends on: core.js.
   Change here: a new block kind starts in KIND + KICON (see README.md, "Add a new block kind"). */
"use strict";

/* ---------------- vocabulary ---------------- */
const SHAPES = {
  tri:  { n: 3, ar: "مثلث",  en: "triangle" },
  sq:   { n: 4, ar: "مربع",  en: "square" },
  pent: { n: 5, ar: "خماسي", en: "pentagon" },
  hex:  { n: 6, ar: "سداسي", en: "hexagon" },
  star: { star: true, ar: "نجمة", en: "star" },
  circ: { circle: true, ar: "دائرة", en: "circle" },
};
const COLORS = {
  ink: { ar: "أسود", en: "black", v: "#1f2328" }, red: { ar: "أحمر", en: "red", v: "#d62828" }   /* a true red (owner 18 Dec 2026: #e4572e looked orange) */,
  blue: { ar: "أزرق", en: "blue", v: "#2f6fde" }, green: { ar: "أخضر", en: "green", v: "#2e8b57" },
  purple: { ar: "بنفسجي", en: "purple", v: "#7c3aed" }, orange: { ar: "برتقالي", en: "orange", v: "#ff7f11" },
  yellow: { ar: "أصفر", en: "yellow", v: "#f4c20d" }, pink: { ar: "وردي", en: "pink", v: "#d6336c", py: "deep pink", logo: "[214 51 108]" },
  brown: { ar: "بني", en: "brown", v: "#8d5524", logo: "[141 85 36]" },
  random: { ar: "لون عشوائي 🎲", en: "a random colour 🎲", v: null },
};
// a colour block holds a name from COLORS, "random", or any colour the child picks ("#rrggbb"; owner 18 Dec 2026: colour squares + a colour picker)
const isHex = c => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c);
const colVal = c => COLORS[c] ? COLORS[c].v : isHex(c) ? c.toLowerCase() : COLORS.ink.v;
const colName = c => COLORS[c] ? T(COLORS[c].ar, COLORS[c].en) : T("لون من اختيارك", "your own colour");
const rgbList = h => "[" + [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(" ") + "]";
// colours for "random": clearly different from each other; two shapes in a row never share one
const PALETTE = ["#d62828", "#2f6fde", "#2e8b57", "#7c3aed", "#f4c20d", "#d6336c", "#0f9fb5", "#8d5524", "#1f2328", "#ff7f11"];
const R = (n, ...body) => ({ t: "repeat", n, body });
const S = (shape, size) => ({ t: "shape", shape, size });
const TURN = (deg, dir = "r") => ({ t: "turn", dir, deg });
const FD = n => ({ t: "fd", n });
const BK = n => ({ t: "bk", n });
const COL = c => ({ t: "color", c });
const PEN = (p, w = 1, s = "solid") => ({ t: "pen", p, w, s });   // «ارفع القلم / أنزل القلم»: move without drawing (owner, 17 Dec 2026)
const PENS = { up: { ar: "مرفوع ✋", en: "up ✋" }, down: { ar: "منزل ✏️", en: "down ✏️" } };   // short: the block stays small (owner, 18 Dec 2026)
// the pen's thickness and line type are pen settings, like its colour (owner chose 1-A 2-A, 18 Dec 2026)
const STYLES = { solid: { ar: "━━ متصل", en: "━━ solid", word: ["متصل", "solid"] }, dash: { ar: "╍╍ متقطّع", en: "╍╍ dashed", word: ["متقطّع", "dashed"], py: "(8, 5)" },
  dot: { ar: "┈┈ منقّط", en: "┈┈ dotted", word: ["منقّط", "dotted"], py: "(1, 6)" } };
const IF = (k, n, then, alt = [], lv = 0) => ({ t: "if", k, n, lv, body: then, alt });
// variables: a named box that holds a number. A number box may hold "$<id>" instead of a number.
// «العمر = العمر + 1» (owner chose 1-A 2-A 3-A, 18 Dec 2026): one line, written like code: a value, or two values and ONE operation.
// Calculations happen only in this line; a value is a number or "$<id>".
const ASG = (v, a, op = null, b = 1) => ({ t: "asg", v, a, op, b });
const OPS = { "+": { s: "+" }, "-": { s: "−" }, "*": { s: "×" }, "/": { s: "÷" } };   // the code uses the key (+ - * /), the page the sign
const Q = (k, n = 2, on) => on ? { k, n, lv: 0, on } : { k, n, lv: 0 };          // one question: «اللفة زوجية» or «العمر أصغر من 12»
// «إذا … وإلا إذا … وإلا»: the computer asks top to bottom and runs only the FIRST branch whose answer is yes
const IFX = (q, then, elifs = [], alt = []) => Object.assign({ t: "if" }, q, { body: then, alt }, elifs.length ? { elifs: elifs.map(([c, body]) => Object.assign({}, c, { body })) } : {});
const TESTS = {                                      // questions about the lap number (laps count from 1) or a variable
  even: { ar: "زوجية", arv: "عدد زوجي", en: "even", py: v => `${v} % 2 == 0`, logo: v => `(REMAINDER ${v} 2) = 0`, ok: (x) => x % 2 === 0 },
  odd:  { ar: "فردية", arv: "عدد فردي", en: "odd", py: v => `${v} % 2 == 1`, logo: v => `(REMAINDER ${v} 2) = 1`, ok: (x) => ((x % 2) + 2) % 2 === 1 },
  mult: { ar: "من مضاعفات", en: "a multiple of", num: true, py: (v, n) => `${v} % ${n} == 0`, logo: (v, n) => `(REMAINDER ${v} ${n}) = 0`, ok: (x, n) => n !== 0 && x % n === 0 },
  gt:   { ar: "أكبر من", en: "greater than", num: true, py: (v, n) => `${v} > ${n}`, logo: (v, n) => `${v} > ${n}`, ok: (x, n) => x > n },
  lt:   { ar: "أصغر من", en: "less than", num: true, py: (v, n) => `${v} < ${n}`, logo: (v, n) => `${v} < ${n}`, ok: (x, n) => x < n },
  eq:   { ar: "تساوي", arv: "يساوي", en: "equal to", num: true, py: (v, n) => `${v} == ${n}`, logo: (v, n) => `${v} = ${n}`, ok: (x, n) => x === n },
};
const VARS = ["i", "j", "k"];                         // loop counters in the code view: outer i, then j, then k
const V = (id, ar, en, code) => ({ id, ar, en, code });   // an example's variable: its name in both languages, and its name in the code
const kidsOf = b => [b.body, ...(b.elifs || []).map(f => f.body), b.alt].filter(Array.isArray);
const condsOf = b => [b, ...(b.elifs || [])];
const MAXELIF = 5;
// time and endless loops (owner chose 1-A 2-A 3-A 4-A, 18 Dec 2026). Every loop is the same open box; its kind is `lp`:
//   { t: "loop", lp: "forever", body }                 «كرّر دائمًا ∞»            Python: while True:
//   { t: "loop", lp: "timer", sec, body }              «⏱ كل [1] ثانية، كرّر»    while True: … time.sleep(1)
//   { t: "loop", lp: "while", k, n, lv, on?, body }    «كرّر طالما [سؤال]»        while cond:
//   { t: "loop", lp: "do", k, n, lv, on?, body }       «نفّذ … ثم كرّر طالما»     while True: … if not (cond): break
// The question (k, n, lv, on) is the same as in «إذا». «كرّر N مرة» stays { t: "repeat", n, body }.
const FOREVER = (...body) => ({ t: "loop", lp: "forever", body });
const EVERY = (sec, ...body) => ({ t: "loop", lp: "timer", sec, body });
const WHILE = (q, ...body) => Object.assign({ t: "loop", lp: "while" }, q, { body });
const DOWHILE = (q, ...body) => Object.assign({ t: "loop", lp: "do" }, q, { body });
const WAIT = sec => ({ t: "wait", sec });            // «⏳ انتظر [N] ثانية»: 0.1 to 60, real seconds
const CLS = () => ({ t: "clear" });                  // «🧽 امسح الورقة»: clean paper, turtle back in the middle facing up (4-A)
// the loop kinds, in the order of the small list on a loop's first word («كرّر ▾»)
const LOOPS = {
  count:   { ar: "كرّر N مرة", en: "Repeat N times", icon: "🔁" },
  forever: { ar: "كرّر دائمًا", en: "Repeat forever", icon: "∞" },
  timer:   { ar: "كل N ثانية، كرّر", en: "Every N seconds, repeat", icon: "⏱" },
  while:   { ar: "كرّر طالما…", en: "Repeat while…", icon: "🔄" },
  do:      { ar: "نفّذ… ثم كرّر طالما", en: "Do… then repeat while", icon: "🔃" },
};
const isAsk = b => b.t === "loop" && (b.lp === "while" || b.lp === "do");   // a loop with a question
// real-time values (3-A): ready-made values read from the device's clock. A number box holds them as "$@sec" etc.,
// like a variable ("$v1"), so they can go wherever a variable can. Hours are 0-23, as Python's tm_hour.
const CLOCKS = {
  "@sec":  { ar: "الثانية الآن", en: "second now", py: "time.localtime().tm_sec", logo: "SECOND", of: d => d.getSeconds(), i: 2 },
  "@min":  { ar: "الدقيقة الآن", en: "minute now", py: "time.localtime().tm_min", logo: "MINUTE", of: d => d.getMinutes(), i: 1 },
  "@hour": { ar: "الساعة الآن", en: "hour now", py: "time.localtime().tm_hour", logo: "HOUR", of: d => d.getHours(), i: 0 },
};
const isClk = x => typeof x === "string" && x[0] === "$" && !!CLOCKS[x.slice(1)];
const someBlock = (list, f) => list.some(b => f(b) || kidsOf(b).some(l => someBlock(l, f)));
// a program with a new loop kind or «انتظر»/«امسح» runs live (live.js); an endless one (دائمًا / المؤقّت) runs until ⏹
const isLive = list => someBlock(list, b => b.t === "loop" || b.t === "wait" || b.t === "clear");
const isEndless = list => someBlock(list, b => b.t === "loop" && (b.lp === "forever" || b.lp === "timer"));
// «🖨️ اطبع» and «✍️ اكتب على الورقة» (owner chose 1-A 2-A 3-A, 19 Dec 2026). An ITEM is a text or a value:
//   { s: "عمري" }  a text, typed by the child (cleanText: one line, at most LIMITS.text characters)
//   { n: 9 } / { n: "$v1" } / { n: "$@sec" }  a value: a number, a variable or a real-time value (the value menu of «=»)
//   { t: "print", items: [item, …] }            «🖨️ اطبع» 1 to LIMITS.items items, joined by one space (Python print(a, b, c))
//   { t: "write", item, size, rot }             «✍️ اكتب على الورقة» one item at the turtle, centred, in the pen colour;
//                                                size 8 … 72 steps; rot "head" = along the turtle's heading, "flat" = always horizontal
//   (an EXAMPLE's text may be a pair { s: [arabic, english] } (TX2): it is turned into the page's language when the example is
//    loaded (gallery.js) and on the language switch (page.js); txtOf() reads either form)
const TX = s => ({ s }), VL = n => ({ n }), TX2 = (ar, en) => ({ s: [ar, en] });
const txtOf = i => Array.isArray(i.s) ? i.s[L === "ar" ? 0 : 1] : i.s;
const PRINT = (...items) => ({ t: "print", items });
const WRITE = (item, size = 18, rot = "head") => ({ t: "write", item, size, rot });
const itemsOf = b => b.t === "print" ? b.items : b.t === "write" ? [b.item] : [];
const ROTS = { head: { ar: "مع اتجاه السلحفاة", en: "along the turtle's heading" }, flat: { ar: "أفقي دائمًا", en: "always horizontal" } };
const usesPrint = list => someBlock(list, b => b.t === "print");
// the size of a written text in steps of the paper, without a canvas (the same on every device, so the zoom is too):
// wide letters (Chinese, Japanese, Korean, emoji) count 1 size, others 0.6. Returns the half width and height of the
// box around it once it is turned by a degrees: { w, hh, ex, ey } (ex, ey = half extents for the zoom)
function textBox(s, size, a) {
  let w = 0; for (const c of String(s)) { const k = c.codePointAt(0); w += k >= 0x1100 && (k <= 0x115f || k >= 0x2e80) ? 1 : k === 0x200c || k === 0x200d || (k >= 0x300 && k < 0x370) ? 0 : 0.6; }
  w = Math.max(w, 0.6) * size; const hh = size * 1.25, r = a * Math.PI / 180, c = Math.abs(Math.cos(r)), n = Math.abs(Math.sin(r));
  return { w, hh, ex: (w * c + hh * n) / 2, ey: (w * n + hh * c) / 2 };
}
const usesClock = list => someBlock(list, b => condsOf(b).some(c => Object.values(c).some(isClk)) || itemsOf(b).some(i => isClk(i.n)));
const KIND = {
  shape: { ar: "ارسم شكلًا", en: "Draw a shape", make: () => S("tri", 100) },
  fd: { ar: "تقدّم", en: "Forward", make: () => FD(50) },
  bk: { ar: "ارجع", en: "Back", make: () => BK(50) },
  turn: { ar: "استدر", en: "Turn", make: () => TURN(10) },
  repeat: { ar: "كرّر N مرة", en: "Repeat N times", make: () => R(10) },
  forever: { ar: "كرّر دائمًا", en: "Repeat forever", make: () => FOREVER() },
  timer: { ar: "كل N ثانية", en: "Every N seconds", make: () => EVERY(1) },
  while: { ar: "كرّر طالما", en: "Repeat while", make: () => WHILE(Q("lt", 10)) },
  do: { ar: "نفّذ ثم كرّر طالما", en: "Do, then repeat while", make: () => DOWHILE(Q("lt", 10)) },
  color: { ar: "لون", en: "Colour", make: () => COL("red") },
  pen: { ar: "القلم", en: "Pen", make: () => PEN("up") },
  if: { ar: "إذا", en: "If", make: () => IF("even", 2, [], []) },
  asg: { ar: "متغيّر =", en: "Variable =", make: v => ASG(v, 1) },
  wait: { ar: "انتظر", en: "Wait", make: () => WAIT(1) },
  clear: { ar: "امسح الورقة", en: "Clear the paper", make: () => CLS() },
  print: { ar: "اطبع", en: "Print", make: () => PRINT(TX(T("مرحبًا يا عالم", "Hello, world"))) },
  write: { ar: "اكتب على الورقة", en: "Write on the paper", make: () => WRITE(TX(T("مرحبًا", "Hello"))) },
};
const KICON = { shape: "⬟", fd: "⬆", bk: "⬇", turn: "↪", repeat: "🔁", forever: "∞", timer: "⏱", while: "🔄", do: "🔃", color: "🎨", pen: "✏️", if: "❓", asg: "📦", wait: "⏳", clear: "🧽", print: "🖨️", write: "✍️" };
const LOOPKINDS = new Set(["repeat", "forever", "timer", "while", "do"]);   // the ＋ menu items that make a loop (limited by LIMITS.depth)
