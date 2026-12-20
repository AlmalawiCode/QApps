/* © 2026 qeuapps.com (Q Apps) — جميع الحقوق محفوظة. All rights reserved. Copying or republishing without permission is not allowed. */
/* code.js — the code views: the same program as Logo and as Python.
   Holds: logoCode() / logoShape(), pyCode(), pyProgram() (the Python file with only the helpers it needs),
   renderCode() and the Logo / Python switch, lapUsed() (does an «if» ask this loop's lap?), loopLogo() / loopPy() (the new loops:
   FOREVER / WHILE / DO.WHILE in Logo; while True / while cond / while True … break in Python), the helpers clear_paper() and
   `import time` only when the program needs them.
   «🖨️ اطبع»: Python print("عمري", age, "سنوات") / Logo (PRINT [عمري] :age [سنوات]). «✍️ اكتب على الورقة»: Python t.write(...)
   (always horizontal) or the helper write_turned() (along the heading, on the Tk canvas: t.write cannot turn), Logo LABEL.
   Texts: pyStr() (a valid Python string for any text: quotes, backslashes) and logoText() (a valid UCBLogo list).
   Depends on: core, blocks, state, engine.
   Change here: a new block kind needs one line in logoCode() AND one in pyCode(). */
"use strict";

// does this loop's lap get asked by an «if» inside it? (then the code view names its counter)
function lapUsed(list, up) {
  return list.some(b => (b.t === "if" && (condsOf(b).some(c => !isRef(c.on) && (c.lv || 0) === up) || kidsOf(b).some(l => lapUsed(l, up)))) ||
    (isAsk(b) && !isRef(b.on) && (b.lv || 0) === up) || ((b.t === "repeat" || b.t === "loop") && lapUsed(b.body, up + 1)));
}

/* ---------------- code view ---------------- */
let codeKind = "logo";
const vcode = id => { if (CLOCKS[id]) return CLOCKS[id].py; const v = vars.find(x => x.id === id); return v ? v.code : "x"; };
const pv = x => isRnd(x) ? `random.randint(${x.r[0]}, ${x.r[1]})` : isTxt(x) ? pyStr(txtOf(x)) : isRef(x) ? vcode(x.slice(1)) : isFl(x) ? nf(new Flt(x.f)) : x;          // Python: a number, a text "سارة" or a variable's name (or time.localtime().tm_sec)
const lg = x => isRnd(x) ? lgRnd(x.r[0], x.r[1], true) : isTxt(x) ? logoWord(txtOf(x)) : isClk(x) ? CLOCKS[x.slice(1)].logo : isRef(x) ? ":" + vcode(x.slice(1)) : isFl(x) ? x.f : x;    // Logo: a number, "word, or :name (or SECOND)
// Logo's RANDOM n gives 0 … n−1, so «from lo to hi» is lo + RANDOM (hi − lo + 1); with two numbers the count is worked out
function lgRnd(lo, hi, par) {
  const r = typeof lo === "number" && typeof hi === "number" ? (lo === 0 ? `RANDOM ${hi + 1}` : `${lo} + RANDOM ${hi - lo + 1}`) : `${lg(lo)} + RANDOM (${lg(hi)} - ${lg(lo)} + 1)`;
  return par && /\s/.test(r) ? `(${r})` : r;
}
// a «=» line in Python: the same values, the same operations and brackets, in the same order (never +=)
const pyG = t => t.neg && t.p.length === 1 && !(t.p[0] && Array.isArray(t.p[0].p)) ? `-${pv(t.p[0])}` : `${t.neg ? "-" : ""}(${pyX(t.p)})`;   // -size, -(2 + 3)
const pyX = x => x.map((t, i) => i % 2 ? t : t && typeof t === "object" && Array.isArray(t.p) ? pyG(t) : pv(t)).join(" ");
// in Logo: + between texts joins them with WORD; a text × number repeats it with the helper REPEAT.WORD (Logo has no such operation)
const logoWord = t => /^[^\s\[\](){};\\|~"]+$/u.test(String(t)) ? `"${t}` : `"|${String(t).replace(/[\\|]/g, "\\$&")}|`;
function lgX(x) {
  const txt = t => isTxt(t) || (isRef(t) && textVars.has(t.slice(1))) || (t && Array.isArray(t.p) && xIsText(t.p));
  const val = t => t && typeof t === "object" && Array.isArray(t.p) ? (t.neg ? `(MINUS ${t.p.length === 1 ? val(t.p[0]) : `(${lgX(t.p)})`})` : `(${lgX(t.p)})`) : lg(t);
  if (!xIsText(x)) {
    if (!x.includes("%")) return x.map((t, i) => i % 2 ? t : val(t)).join(" ");
    // «%»: Logo has no sign for it; MODULO keeps Python's rule (the sign of the divisor). × ÷ % are worked left to right, as Python
    const out = []; let cur = val(x[0]);
    for (let i = 1; i < x.length; i += 2) {
      const op = x[i], v = val(x[i + 1]);
      if (op === "%") cur = `(MODULO ${/\s/.test(cur) && !/^\(.*\)$/.test(cur) ? `(${cur})` : cur} ${v})`;
      else if (op === "*" || op === "/") cur = `${cur} ${op} ${v}`;
      else { out.push(cur, op); cur = v; }
    }
    out.push(cur); return out.join(" ");
  }
  // a text line: Logo's words. «أ + ب + ج» -> (WORD a b c); «النص × 3» -> REPEAT.WORD text 3
  const parts = []; let cur = null;
  for (let i = 0; i < x.length; i += 2) {
    const op = x[i - 1], t = x[i];
    if (op === "*" || op === "/") { const n = txt(t) ? cur : val(t), w = txt(t) ? val(t) : cur; usesRepWord = true; cur = `(REPEAT.WORD ${w} ${n})`; }
    else { if (cur != null) parts.push(cur); cur = val(t); }
  }
  parts.push(cur);
  return parts.length > 1 ? `(WORD ${parts.join(" ")})` : parts[0];
}
let textVars = new Set(), usesRepWord = false;
const xIsText = x => { let k = false; xVals(x, t => { if (isTxt(t) || (isRef(t) && textVars.has(t.slice(1)))) k = true; }); return k; };
const vnote = id => { const v = vars.find(x => x.id === id); return v && v.name !== v.code ? v.name : ""; };
// «اكسر الحلقة» in Logo (owner chose 2-A, 20 Dec 2026): Logo has no break, so a loop that breaks becomes a small procedure
// (TO LOOP1 … END, written at the top) and «اكسر» is STOP, which leaves that procedure — the usual way in Logo.
let logoProcs = [], logoInProc = new Set();
function logoCode(list, ind, depth = 0) {
  return list.map(b => {
    if ((b.t === "repeat" || b.t === "loop") && hasBrk(b.body) && !logoInProc.has(b)) {
      logoInProc.add(b); const name = `LOOP${logoProcs.length + 1}`; logoProcs.push(null);   // (its number is taken now; inner ones get the next)
      const k = logoProcs.length - 1;
      logoProcs[k] = `TO ${name}   ; ${T("حلقة فيها «اكسر الحلقة»: STOP يخرج من هذا الإجراء", "a loop with «break the loop»: STOP leaves this procedure")}\n${logoCode([b], 2, depth)}\nEND`;
      return `${" ".repeat(ind)}${name}`;
    }
    if (b.t === "shape") return logoShape(b, ind);
    const p = " ".repeat(ind);
    if (b.t === "color" && b.c === "random") return `${p}SETPENCOLOR 1 + RANDOM 15   ; ${T("لون عشوائي واحد", "one random colour")}`;
    if (b.t === "fd") return `${p}FD ${lg(b.n)}`;
    if (b.t === "bk") return `${p}BK ${lg(b.n)}`;
    if (b.t === "pen") return `${p}${b.p === "up" ? "PU" : "PD"}` + ((b.w || 1) !== 1 || (b.s && b.s !== "solid") || backToOne(b) ? `\n${p}SETPENSIZE ${lg(b.w || 1)}` : "") +
      (b.s && b.s !== "solid" ? `   ; ${T(`${STYLES[b.s].word[0]}: لا يوجد أمر له في Logo، يظهر في الصفحة فقط`, `${STYLES[b.s].word[1]}: Logo has no command for it; shown on the page only`)}` : "");
    if (b.t === "turn") return `${p}${b.dir === "l" ? "LT" : "RT"} ${lg(b.deg)}`;
    if (b.t === "color") return `${p}SETPENCOLOR ${COLORS[b.c] ? (COLORS[b.c].logo || '"' + COLORS[b.c].en) : rgbList(colVal(b.c))}`;
    if (b.t === "asg") return `${p}MAKE "${vcode(b.v)} ${lgX(xOf(b))}${firstNote(b.v, "   ; ")}`;
    if (b.t === "rnd") return `${p}MAKE "${vcode(b.v)} ${lgRnd(b.lo, b.hi)}   ; ${T(`عدد عشوائي من ${fmt(b.lo)} إلى ${fmt(b.hi)}`, `a random number from ${fmt(b.lo)} to ${fmt(b.hi)}`)}`;   // MAKE "age :age + 1
    if (b.t === "repeat") return `${p}REPEAT ${isRef(b.n) && fracVars.has(b.n.slice(1)) ? "INT " : ""}${lg(b.n)} [\n${lapUsed(b.body, 0) ? `${p}  MAKE "${VARS[depth]} REPCOUNT\n` : ""}${logoCode(b.body, ind + 2, depth + 1)}\n${p}]`;
    if (b.t === "wait") return `${p}WAIT ${isRef(b.sec) ? lg(b.sec) + " * 60" : Math.round(b.sec * 60)}   ; ${T(`${isRef(b.sec) ? vname(b.sec) : nf(b.sec)} ثانية (60 = ثانية واحدة)`, `${isRef(b.sec) ? vname(b.sec) : nf(b.sec)} s (60 = one second)`)}`;
    if (b.t === "clear") return `${p}CS`;
    if (b.t === "brk") return `${p}STOP   ; ${T("اكسر الحلقة", "break the loop")}`;
    if (b.t === "print") return b.items.length === 1 ? `${p}PRINT ${logoItem(b.items[0])}` : `${p}(PRINT ${b.items.map(logoItem).join(" ")})`;
    if (b.t === "write") return `${p}LABEL ${logoItem(b.item)}   ; ${b.rot === "flat"
      ? T(`الحجم ${secName(b.size)} في الصفحة فقط. LABEL في UCBLogo يبدأ من مكان السلحفاة، والصفحة تجعل السلحفاة في وسط الكتابة`, `size ${secName(b.size)}: page only. UCBLogo's LABEL starts at the turtle; the page centres the text on it`)
      : T(`الحجم ${secName(b.size)} والكتابة مع اتجاه السلحفاة: في الصفحة فقط. LABEL في UCBLogo يكتب أفقيًّا، وبعض نسخ Logo تديره مع اتجاه السلحفاة`, `size ${secName(b.size)} and turning with the heading: page only. UCBLogo's LABEL writes horizontally; some Logos turn it with the heading`)}`;
    if (b.t === "loop") return loopLogo(b, p, ind, depth);
    if (b.t === "if") {                              // «وإلا إذا» = another IFELSE inside the «else» part
      const cond = c => TESTS[c.k].logo(isRef(c.on) ? lg(c.on) : ":" + VARS[Math.max(0, depth - 1 - (c.lv || 0))], lg(c.n));
      const chain = (cs, q) => {
        const c = cs[0], rest = cs.slice(1), then = `[\n${logoCode(c.body, q + 2, depth)}\n${" ".repeat(q)}]`, pp = " ".repeat(q);
        if (rest.length) return `${pp}IFELSE ${cond(c)} ${then} [\n${chain(rest, q + 2)}\n${pp}]`;
        return b.alt.length ? `${pp}IFELSE ${cond(c)} ${then} [\n${logoCode(b.alt, q + 2, depth)}\n${pp}]` : `${pp}IF ${cond(c)} ${then}`;
      };
      return chain(condsOf(b), ind);
    }
  }).join("\n");
}
function logoShape(b, ind) {
  const p = " ".repeat(ind), s = SHAPES[b.shape];
  if (s.circle) return `${p}REPEAT 36 [FD ${isRef(b.size) ? `3.14159 * ${lg(b.size)} / 36` : (Math.PI * b.size / 36).toFixed(2)} RT 10]`;
  if (s.star) return `${p}REPEAT 5 [FD ${lg(b.size)} RT 144]`;
  return `${p}REPEAT ${s.n} [FD ${lg(b.size)} RT ${+(360 / s.n).toFixed(2)}]`;
}
function pyCode(list, ind, depth = 0) {
  return list.map(b => {
    const p = " ".repeat(ind);
    if (b.t === "shape") { const s = SHAPES[b.shape];
      if (s.circle) return `${p}circle_shape(${pv(b.size)})`;
      if (s.star) return `${p}star(${pv(b.size)})`;
      return `${p}polygon(${s.n}, ${pv(b.size)})`; }
    if (b.t === "fd") return `${p}t.forward(${pv(b.n)})`;
    if (b.t === "bk") return `${p}t.backward(${pv(b.n)})`;
    if (b.t === "pen") return `${p}t.${b.p === "up" ? "penup" : "pendown"}()` + ((b.w || 1) !== 1 || (b.s && b.s !== "solid") || backToOne(b) ? `\n${p}t.pensize(${pv(b.w || 1)})` : "") +
      (penStyled ? `\n${p}dash = ${b.s && b.s !== "solid" ? STYLES[b.s].py : "None"}` : "");
    if (b.t === "turn") return `${p}t.${b.dir === "l" ? "left" : "right"}(${pv(b.deg)})`;
    if (b.t === "color" && b.c === "paper") return `${p}t.pencolor(t.getscreen().bgcolor())   # ${T("ممحاة: لون الورقة", "eraser: the paper colour")}`;
    if (b.t === "color") return b.c === "random" ? `${p}t.pencolor(random.choice(COLORS))   # ${T("لون عشوائي واحد", "one random colour")}` : `${p}t.pencolor("${COLORS[b.c] ? (COLORS[b.c].py || COLORS[b.c].en) : colVal(b.c)}")`;
    if (b.t === "asg") return `${p}${vcode(b.v)} = ${pyX(xOf(b))}${firstNote(b.v, "   # ")}`;
    if (b.t === "rnd") return `${p}${vcode(b.v)} = random.randint(${pv(b.lo)}, ${pv(b.hi)})${firstNote(b.v, "   # ")}`;   // both ends can come, as on the page   // age = age + 1, as on the page (never +=)
    if (b.t === "repeat") {                         // laps count from 1, as on the page
      const n = isRef(b.n) && fracVars.has(b.n.slice(1)) ? `int(${pv(b.n)})` : pv(b.n);   // a variable that may hold a decimal (from ÷): range() needs a whole number
      const head = lapUsed(b.body, 0) ? `${p}for ${VARS[depth]} in range(1, ${isRef(b.n) ? n + " + 1" : b.n + 1}):` : `${p}for _ in range(${n}):`;
      return `${head}\n${b.body.length ? pyCode(b.body, ind + 4, depth + 1) : p + "    pass"}`;
    }
    if (b.t === "wait") return `${p}time.sleep(${pv(b.sec)})`;
    if (b.t === "clear") return `${p}clear_paper()`;
    if (b.t === "brk") return `${p}break   # ${T("اكسر الحلقة", "break the loop")}`;
    if (b.t === "print") return `${p}print(${b.items.map(pyItem).join(", ")})`;
    if (b.t === "write") return b.rot === "flat" ? `${p}t.write(${pyItem(b.item)}, align="center", font=("Arial", ${pv(b.size)}, "normal"))`
      : `${p}write_turned(${pyItem(b.item)}, ${pv(b.size)})`;
    if (b.t === "loop") return loopPy(b, p, ind, depth);
    if (b.t === "if") {
      const cond = c => TESTS[c.k].py(isRef(c.on) ? pv(c.on) : VARS[Math.max(0, depth - 1 - (c.lv || 0))], pv(c.n));
      const part = l => l.length ? pyCode(l, ind + 4, depth) : p + "    pass";
      return condsOf(b).map((c, i) => `${p}${i ? "elif" : "if"} ${cond(c)}:\n${part(c.body)}`).join("\n") +
        (b.alt.length ? `\n${p}else:\n${pyCode(b.alt, ind + 4, depth)}` : "");
    }
  }).join("\n");
}
// texts of «اطبع» / «اكتب». Python: JSON's string form is also a valid Python 3 string (\" \\ \n \uXXXX), for any language.
const pyStr = t => JSON.stringify(String(t));
const pyItem = i => i.s != null ? pyStr(txtOf(i)) : pv(i.n);
// Logo: a list prints its words without the brackets. A text of plain words is [عمري سنوات]; one with signs Logo reads in a
// special way ([ ] ( ) { } ; \ | ~), or with extra spaces, is ONE word between vertical bars: [|a  (b)|] (\ and | escaped)
function logoText(t) {
  t = String(t);
  if (/^[^\s\[\](){};\\|~]+( [^\s\[\](){};\\|~]+)*$/u.test(t) || t === "") return `[${t}]`;
  return `[|${t.replace(/[\\|]/g, "\\$&")}|]`;
}
const logoItem = i => i.s != null ? logoText(txtOf(i)) : lg(i.n);
// the new loops. A loop whose lap is asked about counts its laps itself (Python's while has no counter): i = 0 … i = i + 1
const askLogo = (b, depth) => TESTS[b.k].logo(isRef(b.on) ? lg(b.on) : ":" + VARS[Math.max(0, depth - 1 - (b.lv || 0))], lg(b.n));
const askPy = (b, depth) => TESTS[b.k].py(isRef(b.on) ? pv(b.on) : VARS[Math.max(0, depth - 1 - (b.lv || 0))], pv(b.n));
const secName = s => isRef(s) ? vname(s) : nf(s);
function loopLogo(b, p, ind, depth) {
  const lap = lapUsed(b.body, 0), c = VARS[depth];
  const inner = [lap ? `${p}  MAKE "${c} :${c} + 1` : "", logoCode(b.body, ind + 2, depth + 1),
    b.lp === "timer" ? `${p}  WAIT ${isRef(b.sec) ? lg(b.sec) + " * 60" : Math.round(b.sec * 60)}` : ""].filter(Boolean).join("\n");
  const head = (lap ? `${p}MAKE "${c} 0\n` : "") + p;
  if (b.lp === "forever") return `${head}FOREVER [\n${inner}\n${p}]`;
  if (b.lp === "timer") return `${head}FOREVER [   ; ${T(`كل ${secName(b.sec)} ثانية (WAIT 60 = ثانية واحدة)`, `every ${secName(b.sec)} s (WAIT 60 = one second)`)}\n${inner}\n${p}]`;
  if (b.lp === "while") return `${head}WHILE [${askLogo(b, depth)}] [\n${inner}\n${p}]`;
  return `${head}DO.WHILE [   ; ${T("ينفّذ أولًا، ثم يسأل", "runs first, then asks")}\n${inner}\n${p}] [${askLogo(b, depth)}]`;
}
function loopPy(b, p, ind, depth) {
  const lap = lapUsed(b.body, 0), c = VARS[depth], q = p + "    ";
  const head = b.lp === "while" ? `while ${askPy(b, depth)}:`
    : b.lp === "timer" ? `while True:   # ${T(`كل ${secName(b.sec)} ثانية`, `every ${secName(b.sec)} s`)}`
    : b.lp === "do" ? `while True:   # ${T("«نفّذ ثم كرّر طالما»: ينفّذ أولًا، ثم يسأل في آخره", "do-while: it runs first, then asks at the end")}`
    : `while True:   # ${T("دائمًا", "forever")}`;
  const body = [lap ? `${q}${c} = ${c} + 1` : "", b.body.length ? pyCode(b.body, ind + 4, depth + 1) : "",
    b.lp === "timer" ? `${q}time.sleep(${pv(b.sec)})` : "", b.lp === "do" ? `${q}if not (${askPy(b, depth)}): break` : ""].filter(Boolean);
  return (lap ? `${p}${c} = 0\n` : "") + `${p}${head}\n${body.length ? body.join("\n") : q + "pass"}`;
}
// the page's name of a variable, as a comment on its first «=» line in the code (when it differs from the code name)
let noted = new Set(), fracVars = new Set();
const firstNote = (id, mark) => { if (noted.has(id)) return ""; noted.add(id); const n = vnote(id); return n ? mark + n : ""; };
const anyBlock = (list, f) => list.some(b => f(b) || kidsOf(b).some(l => anyBlock(l, f)));
function renderCode() {
  noted = new Set(); fracVars = new Set(); textVars = new Set(); usesRepWord = false; penSized = anyBlock(prog, b => b.t === "pen" && (b.w || 1) !== 1);
  // variables that may hold a decimal (a ÷, a number like 2.5, or a value from such a variable): range() needs int() for them;
  // variables that may hold a text: Logo joins them with WORD
  for (let grew = true; grew;) { grew = false;
    anyBlock(prog, b => {
      if (b.t !== "asg") return false;
      const x = xOf(b); let fr = xHas(x, "/"), tx = false;
      xVals(x, t => { if ((typeof t === "number" && !Number.isInteger(t)) || isFl(t)) fr = true; if (isRef(t) && fracVars.has(t.slice(1))) fr = true; if (isTxt(t) || (isRef(t) && textVars.has(t.slice(1)))) tx = true; });
      if (fr && !fracVars.has(b.v)) { fracVars.add(b.v); grew = true; }
      if (tx && !textVars.has(b.v)) { textVars.add(b.v); grew = true; }
      return false; }); }
  const clockNote = usedClocks.length ? "; " + T("لا يوجد في Logo أمر قياسي للوقت: SECOND و MINUTE و HOUR هنا تعني وقت الجهاز الآن", "Logo has no standard clock: SECOND, MINUTE and HOUR here mean the device's time now") + "\n" : "";
  logoProcs = []; logoInProc = new Set();
  const logo0 = codeKind === "logo" ? logoCode(prog, 0) : "", logo = logoProcs.length ? logoProcs.join("\n\n") + "\n\n" + logo0 : logo0;   // once: it notes each variable's first line
  const repWord = usesRepWord ? `TO REPEAT.WORD :w :n   ; ${T("يكرّر النص n مرة، مثل «ها» × 3 في الصفحة", "repeats a text n times, like «ha» × 3 on the page")}\n  IF :n < 1 [OUTPUT "||]\n  OUTPUT WORD :w REPEAT.WORD :w :n - 1\nEND\n` : "";
  $("code").textContent = codeKind === "logo" ? (logo ? clockNote + repWord + logo : "; " + T("فارغ", "empty")) : pyProgram();
}
// «القلم منزل» with size 1 after a thicker pen: the page sets size 1 again, so the code must too (only in programs that use
// another size, so the code of other programs stays short)
let penSized = false;
const backToOne = b => penSized && b.p === "down" && (b.w || 1) === 1;
let penStyled = false;                              // the program uses dashed or dotted lines: Python gets a small helper for them
const anyStyle = list => list.some(b => (b.t === "pen" && b.s && b.s !== "solid") || kidsOf(b).some(anyStyle));
function pyProgram() {                            // only the helpers this program uses (18 Dec 2026)
  penStyled = anyStyle(prog);
  let body = pyCode(prog, 0); const use = w => body.includes(w + "(");
  // a live program: the turtle starts facing up, as on the page, so «امسح الورقة» (back to the start) and the clock agree
  // a live program, or one that writes on the paper: the turtle starts facing up, as on the page, so «امسح الورقة» (back to
  // the start), the clock and the written texts (their places and their direction) agree with the page
  const writes = anyBlock(prog, b => b.t === "write");
  const head = [(body.includes("random.") ? "import random\n" : "") + (body.includes("time.") ? "import time\n" : "") + "import turtle\nt = turtle.Turtle()\nt.speed(0)" +
    (isLive(prog) || writes ? `\nt.setheading(90)   # ${T("السلحفاة تبدأ متّجهة إلى الأعلى، كما في الصفحة", "the turtle starts facing up, as on the page")}` : "") +
    (writes ? `\n# ${T("ملاحظة: الحروف العربية على نافذة السلحفاة قد تظهر منفصلة في بعض الأجهزة؛ الأرقام والإنجليزية تظهر صحيحة", "Note: Arabic letters on the turtle window may show unjoined on some computers; numbers and English show correctly")}` : "")];
  if (body.includes("COLORS")) head.push(`COLORS = ${JSON.stringify(PALETTE).replace(/,/g, ", ")}`);
  if (use("polygon")) head.push("def polygon(n, size):\n    for _ in range(n):\n        t.forward(size)\n        t.right(360 / n)");
  if (use("star")) head.push("def star(size):\n    for _ in range(5):\n        t.forward(size)\n        t.right(144)");
  if (use("clear_paper")) head.push(`def clear_paper():   # ${T("«امسح الورقة»: ورقة نظيفة، والسلحفاة في الوسط متّجهة إلى الأعلى. اللون والقلم يبقيان", "«clear the paper»: a clean paper, the turtle back in the middle facing up; colour and pen stay")}
    down = t.isdown()
    t.penup()   # ${T("حتى لا ترسم خطًّا وهي تعود", "so it draws no line on its way back")}
    t.clear()
    t.home()
    t.setheading(90)
    if down:
        t.pendown()`);
  if (use("circle_shape")) head.push("def circle_shape(d):\n    for _ in range(36):\n        t.forward(3.14159 * d / 36)\n        t.right(10)");
  if (use("write_turned")) {                       // t.write() cannot turn a text: write it on the window's Tk canvas, at the turtle's angle
    head.push(`written = []   # ${T("الكتابات المائلة، حتى تمسحها «امسح الورقة»", "the turned texts, so «clear the paper» can remove them")}
def write_turned(text, size):   # ${T("«اكتب على الورقة» مع اتجاه السلحفاة: t.write لا يدير الكتابة، فنكتب على لوحة Tk نفسها", "«write on the paper» along the heading: t.write cannot turn text, so it goes on the Tk canvas itself")}
    x, y = t.position()
    canvas = t.getscreen().getcanvas()   # ${T("في لوحة Tk يتّجه y إلى الأسفل، فنكتب عند -y", "on the Tk canvas y points down, so the text goes at -y")}
    written.append(canvas.create_text(x, -y, text=str(text), angle=t.heading(), fill=t.pencolor(), font=("Arial", size, "normal")))`);
    const cp = head.findIndex(x => x.startsWith("def clear_paper"));   // «امسح الورقة» removes them too (t.clear() does not see them)
    if (cp >= 0) head[cp] = head[cp].replace("    t.clear()\n", "    t.clear()\n    for item in written:\n        t.getscreen().getcanvas().delete(item)\n    written.clear()\n");
  }
  if (penStyled) {                                 // Python turtle has no dashed lines: forward() draws them piece by piece
    head.splice(1, 0, `dash = None   # ${T("None = خط متصل، و(رسم، فراغ) = متقطّع أو منقّط. لا يوجد أمر للتقطيع في Python turtle، فهذه الدالة ترسمه قطعة قطعة", "None = a solid line; (draw, gap) = dashed or dotted. Python turtle has no dashed lines, so this function draws them piece by piece")}
def forward(n):
    if dash is None or not t.isdown():
        t.forward(n)
        return
    done = 0
    while done < n:
        step = min(dash[0], n - done)
        t.forward(step)
        done += step
        if done < n:
            step = min(dash[1], n - done)
            t.penup()
            t.forward(step)
            t.pendown()
            done += step`);
    const fix = x => x.replace(/t\.forward\(/g, "forward(").replace(/^def forward\(n\)/m, "def forward(n)");
    for (let i = 2; i < head.length; i++) head[i] = fix(head[i]);
    body = fix(body);
  }
  return head.join("\n\n") + "\n\n" + body + "\n\nturtle.done()";
}
document.querySelectorAll("[data-code]").forEach(b => b.onclick = () => {
  codeKind = b.dataset.code; document.querySelectorAll("[data-code]").forEach(x => x.classList.toggle("on", x === b)); renderCode();
});

