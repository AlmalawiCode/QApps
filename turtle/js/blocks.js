/* © 2026 qeuapps.com (Q Apps) — جميع الحقوق محفوظة. All rights reserved. Copying or republishing without permission is not allowed. */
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
  // «ممحاة»: the pen gives the paper back (owner, 19 Dec 2026: a clock erases its old hands instead of clearing the paper).
  // Its value is ERASE, not a colour: the drawing removes ink, so the paper shows in every theme. Python: the screen's colour.
  paper: { ar: "ممحاة (لون الورقة)", en: "eraser (paper colour)", v: "erase", logo: "BACKGROUND" },
  random: { ar: "لون عشوائي 🎲", en: "a random colour 🎲", v: null },
};
// a colour block holds a name from COLORS, "random", or any colour the child picks ("#rrggbb"; owner 18 Dec 2026: colour squares + a colour picker)
const isHex = c => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c);
const colVal = c => COLORS[c] ? COLORS[c].v : isHex(c) ? c.toLowerCase() : COLORS.ink.v;
const ERASE = "erase";                                // the value of the «ممحاة» colour (draw.js: penFor)
// a colour as a CSS background (the colour squares, the step panel): the eraser shows the paper with thin stripes
const swatchBg = c => (c === ERASE || colVal(c) === ERASE) ? "repeating-linear-gradient(135deg,var(--paper) 0 5px,#c9c2b2 5px 7px)" : colVal(c);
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
// variables: a named box (a container) that holds a number OR a text, as in Python. A number box may hold "$<id>" instead of a number.
// «العمر = العمر + 1» (owner, 18 Dec 2026), and since 19 Dec 2026 (owner chose 1-A 2-A 3-A 4-A): ONE line, read right to left,
// the same as the Python line; any number of operations (up to LIMITS.xvals values) and brackets (up to LIMITS.xdepth deep).
//   { t: "asg", v, x: [value, op, value, op, value …] }   op = "+" "-" "*" "/"; Python's order: brackets, then × ÷, then + −,
//   left to right. A VALUE is a number (2, 2.5), "$<id>" (a variable or "$@sec"), a text { s: "سارة" } (or { s: [ar, en] } in an
//   example, as TX2), or brackets { p: [value, op, value …] }.
//   Old links stored { a, op, b }: xOf() reads them; sanitize() turns them into x.
const ASG = (v, a, op = null, b = 1) => ({ t: "asg", v, x: op ? [a, op, b] : [a] });
const ASGX = (v, ...x) => ({ t: "asg", v, x });      // «الاسم = الأول + « » + الأخير»
const PAR = (...x) => ({ p: x });                    // ( … ) inside a «=» line
/* the random number (owner, 20 Dec 2026: «like nextInt in Java, a range such as 1 to 100 or 1 to 1000»). Two ways, both Python's
   random.randint(lo, hi) (both ends can come):
   - a line «🎲 [الطول] = عدد عشوائي من [lo] إلى [hi]»: { t: "rnd", v, lo, hi } (lo / hi: a number or a variable). Inside «كرّر» each lap
     picks a new number, kept in the variable (step by step and «📦» show it).
   - a number box that holds { r: [lo, hi] } («تقدّم 🎲 من 1 إلى 100»): a new number every time that line runs.
   The numbers come from the run's seed (as «لون عشوائي»), so step by step shows the same numbers as the drawing. */
const RND = (lo = 1, hi = 100) => ({ r: [lo, hi] });
const isRnd = x => !!x && typeof x === "object" && Array.isArray(x.r) && x.r.length === 2;
const RNDSET = (v, lo = 1, hi = 100) => ({ t: "rnd", v, lo, hi });
const xOf = b => Array.isArray(b.x) ? b.x : b.op ? [b.a, b.op, b.b] : [b.a];
function xVals(x, f) { x.forEach((t, i) => { if (i % 2) return; if (t && typeof t === "object" && Array.isArray(t.p)) xVals(t.p, f); else f(t); }); }   // every value, also inside brackets
const xCount = x => { let n = 0; xVals(x, () => n++); return n; };
const xDepth = x => x.reduce((d, t, i) => i % 2 || !t || !Array.isArray(t.p) ? d : Math.max(d, 1 + xDepth(t.p)), 0);
const xHas = (x, op) => x.some((t, i) => i % 2 ? t === op : !!(t && Array.isArray(t.p) && xHas(t.p, op)));
const isTxt = t => !!t && typeof t === "object" && t.s != null;   // a text value { s }
const isFl = t => !!t && typeof t === "object" && typeof t.f === "number";   // 2.0 typed with its point: a decimal (float) in Python, { f: 2 }
// «%» باقي القسمة (owner chose it, 20 Dec 2026): 13 % 12 = 1, with Python's sign rule (-1 % 12 = 11); as × ÷ in the order
const OPS = { "+": { s: "+" }, "-": { s: "−" }, "*": { s: "×" }, "/": { s: "÷" }, "%": { s: "%" } };   // the code uses the key (+ - * /), the page the sign

/* ---------------- the «=» box: what the child types (owner chose 1-A … 5-A, 19 Dec 2026) ----------------
   The right side of «=» is ONE box. The child types numbers (digits of any language, one decimal point), + − × ÷ (also * and /),
   brackets, and texts between «…» or "…". A variable is never typed: it is chosen (right click, long press, its button, or a letter
   opens the list) and sits in the box as one piece. Stored as b.src: a list of typed pieces of text and { v: id } (a variable or a
   real-time value "@sec"). parseSrc() turns it into b.x, the line the engine calculates (values and operations taking turns,
   ( … ) as { p: [...] }, a minus before a variable or brackets as { p: [...], neg: true }), or into a kind SyntaxError message. */
const QUOTES = { "«": "»", '"': '"', "“": "”" };
const OPCH = { "+": "+", "-": "-", "−": "-", "–": "-", "*": "*", "×": "*", "/": "/", "÷": "/", "%": "%", "٪": "%", "(": "(", ")": ")", "（": "(", "）": ")" };
const srcErr = (ar, en, py = "SyntaxError") => ({ err: [ar, en], py });
function srcTokens(src) {                          // -> [{ k: "num"|"txt"|"var"|"op", v, raw }] or throws srcErr
  const out = [];
  for (const seg of src) {
    if (seg && typeof seg === "object") { out.push({ k: "var", v: "$" + seg.v, raw: CLOCKS[seg.v] ? T(CLOCKS[seg.v].ar, CLOCKS[seg.v].en) : vname("$" + seg.v) }); continue; }
    const ch = Array.from(String(seg));
    for (let i = 0; i < ch.length;) {
      const c = ch[i];
      if (/\s/u.test(c)) { i++; continue; }
      if (OPCH[c]) { out.push({ k: "op", v: OPCH[c], raw: c }); i++; continue; }
      if (ND.test(c) || ".٫．".includes(c)) {
        let raw = ""; while (i < ch.length && (ND.test(ch[i]) || ".٫．".includes(ch[i]))) raw += ch[i++];
        const v = readNum(raw);
        if (v === null) throw srcErr(`«${raw}» ليس رقمًا: في الرقم نقطة عشرية واحدة فقط.`, `“${raw}” is not a number: a number has one decimal point only.`);
        out.push({ k: "num", v, raw }); continue;
      }
      if (QUOTES[c]) {
        const close = QUOTES[c]; let j = i + 1, t = "";
        while (j < ch.length && ch[j] !== close && !(c === '"' && ch[j] === "”")) t += ch[j++];
        if (j >= ch.length) throw srcErr("النص بدأ بعلامة ولم ينتهِ. أغلقه بعلامة مثلها.", "The text starts with a quote mark and does not end. Close it with the same mark.");
        out.push({ k: "txt", v: cleanText(t), raw: ch.slice(i, j + 1).join("") }); i = j + 1; continue;
      }
      if (/\p{L}/u.test(c)) throw srcErr("الحروف خارج العلامتين لا تُقرأ: اختر المتغيّر من القائمة (الزر الأيمن)، أو ضع الكلمة بين «» لتكون نصًّا.",
        "Letters outside quote marks are not read: choose the variable from the list (right click), or put the word between quote marks to make it a text.", "NameError");
      throw srcErr(`الرمز «${c}» لا تعرفه الصفحة. المسموح: أرقام، ومتغيّرات، ونص بين علامتين، و + − × ÷ % ( ).`, `The page does not know the sign “${c}”. Allowed: numbers, variables, a text between quote marks, + − × ÷ ( ).`);
    }
  }
  return out;
}
function parseSrc(src) {                           // -> { x } or { err: [ar, en], py }
  try {
    const ts = srcTokens(Array.isArray(src) ? src : []);
    let i = 0, n = 0;
    const what = t => t ? t.raw : "";
    const value = d => {                             // one value: a number, a text, a variable, ( … ), or − before one
      const t = ts[i];
      if (!t) throw i ? srcErr(`بعد «${what(ts[i - 1])}» يجب أن يأتي رقم أو متغيّر.`, `After “${what(ts[i - 1])}” a number or a variable must come.`) : srcErr("اكتب قيمة بعد «=».", "Write a value after “=”.");
      if (++n > LIMITS.xvals) throw srcErr(`السطر طويل: ${LIMITS.xvals} قيمة على الأكثر.`, `The line is long: ${LIMITS.xvals} values at most.`);
      if (t.k === "op" && t.v === "(") {
        if (d >= LIMITS.xdepth) throw srcErr(`أقواس كثيرة داخل بعضها: ${LIMITS.xdepth} على الأكثر.`, `Too many brackets inside each other: ${LIMITS.xdepth} at most.`);
        i++; n--; const p = line(d + 1);
        if (!ts[i] || ts[i].v !== ")") throw srcErr("قوس فتحته ولم تغلقه. أضف «)».", "A bracket is opened and not closed. Add “)”.");
        i++; return { p };
      }
      if (t.k === "op" && t.v === "-") {             // −5 is the number -5; −الطول and −( … ) keep their minus
        i++; n--;
        if (ts[i] && ts[i].k === "num") { i++; n++; return -ts[i - 1].v; }
        const v = value(d + 1); return v && typeof v === "object" && Array.isArray(v.p) && !v.neg ? { p: v.p, neg: true } : { p: [v], neg: true };
      }
      if (t.k === "op") throw t.v === ")" ? srcErr("قوس إغلاق زائد: لا يوجد «(» قبله.", "An extra closing bracket: there is no “(” before it.")
        : srcErr(`قبل «${t.raw}» يجب أن يأتي رقم أو متغيّر.`, `Before “${t.raw}” a number or a variable must come.`);
      i++;
      if (t.k === "num") { const v = Math.max(-NMAX, Math.min(NMAX, t.v)); return Number.isInteger(v) && /[.٫．]/.test(t.raw) ? { f: v } : v; }
      return t.k === "txt" ? TX(t.v) : t.v;
    };
    const line = d => {
      const x = [value(d)];
      while (ts[i] && ts[i].k === "op" && OPS[ts[i].v]) { x.push(ts[i++].v); x.push(value(d)); }
      return x;
    };
    const x = line(0);
    if (i < ts.length) {
      const t = ts[i];
      throw t.v === ")" ? srcErr("قوس إغلاق زائد: لا يوجد «(» قبله.", "An extra closing bracket: there is no “(” before it.")
        : srcErr(`بين «${what(ts[i - 1])}» و«${what(t)}» تنقص عملية مثل + أو ×.`, `Between “${what(ts[i - 1])}” and “${what(t)}” an operation such as + or × is missing.`);
    }
    return { x };
  } catch (e) { if (e && e.err) return e; throw e; }
}
// a line (x) written back as what the child would type: the examples and old links open with their line in the box
function xToSrc(x) {
  const out = []; let s = "";
  const flush = () => { if (s) { out.push(s); s = ""; } };
  const val = t => {
    if (t && typeof t === "object" && Array.isArray(t.p)) {
      if (t.neg && t.p.length === 1 && !(t.p[0] && typeof t.p[0] === "object" && Array.isArray(t.p[0].p))) { s += "-"; val(t.p[0]); return; }
      s += (t.neg ? "-" : "") + "("; t.p.forEach((u, i) => i % 2 ? (s += ` ${OPS[u].s} `) : val(u)); s += ")"; return;
    }
    if (isTxt(t)) { const v = String(txtOf(t)); s += v.includes("»") ? `"${v.replace(/"/g, "")}"` : `«${v}»`; return; }
    if (isRef(t)) { flush(); out.push({ v: t.slice(1) }); return; }
    s += isFl(t) ? String(t.f) + (Number.isInteger(t.f) ? ".0" : "") : String(t);
  };
  x.forEach((t, i) => i % 2 ? (s += ` ${OPS[t].s} `) : val(t));
  flush(); return out;
}
const srcOf = b => Array.isArray(b.src) ? b.src : xToSrc(xOf(b));
// set what was typed: b.src, and b.x (or b.bad, the kind SyntaxError message, when it cannot be read)
function setSrc(b, src) {
  b.src = src; const r = parseSrc(src);
  if (r.err) { b.bad = r; b.x = b.x || [0]; } else { delete b.bad; b.x = r.x; }
  delete b.a; delete b.op; delete b.b;
}
const Q = (k, n = 2, on) => on ? { k, n, lv: 0, on } : { k, n, lv: 0 };          // one question: «اللفة زوجية» or «العمر أصغر من 12»
// «إذا … وإلا إذا … وإلا»: the computer asks top to bottom and runs only the FIRST branch whose answer is yes
const IFX = (q, then, elifs = [], alt = []) => Object.assign({ t: "if" }, q, { body: then, alt }, elifs.length ? { elifs: elifs.map(([c, body]) => Object.assign({}, c, { body })) } : {});
// sym: what the question's list shows instead of the words (owner, 19 Dec 2026: "use the symbol instead of the letter", to save
// space); == as in Python (a single = is the «=» line that gives a variable a value). On an Arabic page the line reads right to
// left, so > and < are written the Arabic way (the wide side faces the bigger value): «العدد < 10» read from the right is
// count > 10. symOf() gives the sign for the page's language; the list is dir="ltr" so no browser mirrors it a second time.
const symOf = t => t.sym && L === "ar" ? t.sym.replace(/[<>]/g, c => c === "<" ? ">" : "<") : t.sym;
const TESTS = {                                      // questions about the lap number (laps count from 1) or a variable
  even: { ar: "زوجية", arv: "عدد زوجي", en: "even", py: v => `${v} % 2 == 0`, logo: v => `(REMAINDER ${v} 2) = 0`, ok: (x) => x % 2 === 0 },
  odd:  { ar: "فردية", arv: "عدد فردي", en: "odd", py: v => `${v} % 2 == 1`, logo: v => `(REMAINDER ${v} 2) = 1`, ok: (x) => ((x % 2) + 2) % 2 === 1 },
  mult: { ar: "من مضاعفات", en: "a multiple of", num: true, py: (v, n) => `${v} % ${n} == 0`, logo: (v, n) => `(REMAINDER ${v} ${n}) = 0`, ok: (x, n) => n !== 0 && x % n === 0 },
  gt:   { ar: "أكبر من", en: "greater than", sym: ">", num: true, py: (v, n) => `${v} > ${n}`, logo: (v, n) => `${v} > ${n}`, ok: (x, n) => x > n },
  lt:   { ar: "أصغر من", en: "less than", sym: "<", num: true, py: (v, n) => `${v} < ${n}`, logo: (v, n) => `${v} < ${n}`, ok: (x, n) => x < n },
  eq:   { ar: "تساوي", arv: "يساوي", en: "equal to", sym: "==", num: true, py: (v, n) => `${v} == ${n}`, logo: (v, n) => `${v} = ${n}`, ok: (x, n) => x === n },
};
const VARS = ["i", "j", "k", "m", "n"];               // loop counters in the code view: outer i, then j, k, m, n (5 loops, LIMITS.depth)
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
// «⛔ اكسر الحلقة» (owner, 20 Dec 2026: «مهم جدًا»; chose 1-A 2-A): Python's break. It leaves the NEAREST loop at once and the
// program goes on after that loop. Only inside a loop (the ＋ menu offers it there only; outside one it is a SyntaxError, as Python).
const BRK = () => ({ t: "brk" });
// does this loop body break ITS loop? (a «اكسر» in it or in its «إذا», not one inside an inner loop)
const hasBrk = list => list.some(b => b.t === "brk" || (b.t === "if" && kidsOf(b).some(hasBrk)));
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
const isEndless = list => someBlock(list, b => b.t === "loop" && (b.lp === "forever" || b.lp === "timer") && !hasBrk(b.body));   // (one that can break may end)
// «🖨️ اطبع» and «✍️ اكتب على الورقة» (owner chose 1-A 2-A 3-A, 19 Dec 2026). An ITEM is a text or a value:
//   { s: "عمري" }  a text, typed by the child (cleanText: one line, at most LIMITS.text characters)
//   { n: 9 } / { n: "$v1" } / { n: "$@sec" }  a value: a number, a variable or a real-time value (the value menu of «=»)
//   { t: "print", items: [item, …] }            «🖨️ اطبع» 1 to LIMITS.items items, joined by one space (Python print(a, b, c))
//   { t: "write", item, size, rot }             «✍️ اكتب على الورقة» one item at the turtle, centred, in the pen colour;
//                                                size 8 … 200 steps; rot "head" = along the turtle's heading, "flat" = always horizontal
//   (an EXAMPLE's text may be a pair { s: [arabic, english] } (TX2): it is turned into the page's language when the example is
//    loaded (gallery.js) and on the language switch (page.js); txtOf() reads either form)
const TX = s => ({ s }), VL = n => ({ n }), TX2 = (ar, en) => ({ s: [ar, en] });
const txtOf = i => Array.isArray(i.s) ? i.s[L === "ar" ? 0 : 1] : i.s;
const PRINT = (...items) => ({ t: "print", items });
const WRITE = (item, size = 18, rot = "head") => ({ t: "write", item, size, rot });
const itemsOf = b => b.t === "print" ? b.items : b.t === "write" ? [b.item] : [];
// every text a block holds (items, texts of a «=» line, a question's text): an example's [ar, en] pairs are turned into one language
function textsOf(b) {
  const out = itemsOf(b).filter(i => i.s != null);
  if (b.t === "asg") xVals(xOf(b), t => { if (isTxt(t)) out.push(t); });
  for (const c of condsOf(b)) if (isTxt(c.n)) out.push(c.n);
  return out;
}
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
const usesClock = list => someBlock(list, b => condsOf(b).some(c => Object.values(c).some(isClk)) || itemsOf(b).some(i => isClk(i.n))
  || (b.t === "asg" && (() => { let k = false; xVals(xOf(b), t => { if (isClk(t)) k = true; }); return k; })()));
const KIND = {
  shape: { ar: "ارسم شكلًا", en: "Draw a shape", make: () => S("tri", 200) },
  fd: { ar: "تقدّم", en: "Forward", make: () => FD(200) },
  bk: { ar: "ارجع", en: "Back", make: () => BK(200) },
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
  rnd: { ar: "متغيّر = عدد عشوائي", en: "Variable = random number", make: v => RNDSET(v) },
  wait: { ar: "انتظر", en: "Wait", make: () => WAIT(1) },
  clear: { ar: "امسح الورقة", en: "Clear the paper", make: () => CLS() },
  brk: { ar: "اكسر الحلقة", en: "Break the loop", make: () => BRK() },
  print: { ar: "اطبع", en: "Print", make: () => PRINT(TX(T("مرحبًا يا عالم", "Hello, world"))) },
  write: { ar: "اكتب على الورقة", en: "Write on the paper", make: () => WRITE(TX(T("مرحبًا", "Hello"))) },
};
const KICON = { shape: "⬟", fd: "⬆", bk: "⬇", turn: "↪", repeat: "🔁", forever: "∞", timer: "⏱", while: "🔄", do: "🔃", color: "🎨", pen: "✏️", if: "❓", asg: "📦", rnd: "🎲", wait: "⏳", clear: "🧽", print: "🖨️", write: "✍️", brk: "⛔" };
const LOOPKINDS = new Set(["repeat", "forever", "timer", "while", "do"]);   // the ＋ menu items that make a loop (limited by LIMITS.depth)
