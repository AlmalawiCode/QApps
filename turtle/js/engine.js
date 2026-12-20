/* © 2026 qeuapps.com (Q Apps) — جميع الحقوق محفوظة. All rights reserved. Copying or republishing without permission is not allowed. */
/* engine.js — runs the program: blocks -> line segments (+ a trace for step by step).
   Holds: machine() (the interpreter, written as a generator so it can stop at a wait and go on later: loops of every kind,
   «إذا / وإلا إذا / وإلا», the «=» line, pen, colours, «انتظر», «امسح الورقة», errors, the 10,000-lap guard of «طالما»),
   compile() (runs the machine to the end at once: normal programs, thumbnails, step by step), clockNow() (the real-time
   values), the seeded random colours, the answers to questions (passes, branchOf), and the words for values (nf, dval, fmt, condText).
   «🖨️ اطبع» adds a line to M.out (the lines of «🖥️ الشاشة», see screen.js); «✍️ اكتب على الورقة» adds a TEXT segment (below).
   Depends on: core.js, blocks.js, state.js.  The live runner (live.js) drives the same machine frame by frame.
   Change here: what a block DOES when it runs -> one() / loop() in machine(); a new question -> TESTS in blocks.js. */
"use strict";

/* ---------------- run the program -> line segments ---------------- */
// each segment: [x1, y1, x2, y2, color, path, iters, width, style, dist, values]  (path = block id "0.1", iters = loop counters)
//   a written text («اكتب على الورقة») is a segment of length 0 at the turtle with a 12th field:
//   [x, y, x, y, color, path, iters, 1, null, dist, values, { s, size, a, h, w, hh, ex, ey }]
//   (s = the text, size in steps, a = its angle in degrees (0 = horizontal), h = the turtle's heading, w/hh/ex/ey: textBox())
// M.out (the lines «اطبع» printed): { lines: [{ s, i, k, e, path }], n }  i = the line's number (from 0), k = the segments drawn
//   before it and e = the «امسح الورقة» count at that moment (a line shows when the drawing reaches it), n = lines printed in all
// trace (step by step): one entry per command run: { b, kind, path, it, ns, s0, s1, c0, x, y, h, yes }
//   (c0 = where the paper starts after the last «امسح الورقة»: step by step keeps the cleared lines, but does not show them)
const MAXTRACE = 5000;
// seed: «ألوان عشوائية» picks the same colours again for the same seed, so step by step matches the drawing on screen
function seeded(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const newSeed = () => Math.floor(Math.random() * 4294967296);
// the time now, for «الثانية الآن», «الدقيقة الآن», «الساعة الآن». Thumbnails use a fixed time (THUMBTIME = 10:10:30),
// and so do the tests (window.TURTLE_TEST_TIME = [h, m, s]), so their pictures never change.
const THUMBTIME = [10, 10, 30];
let clockFix = null;
function clockNow(id) {
  const f = clockFix || window.TURTLE_TEST_TIME;
  return f ? f[CLOCKS[id].i] : CLOCKS[id].of(new Date());
}
const secOf = v => Math.round(Math.min(LIMITS.secMax, Math.max(LIMITS.secMin, Number.isFinite(v) ? v : 1)) * 10) / 10;   // 0.1 … 60 seconds
// what the machine gives back when it stops for a moment (the live runner waits for the drawing, or for real time)
const BREAK = { brk: true };                      // thrown by «اكسر الحلقة», caught by the nearest loop (never an error)
const Y_LAP = { t: "lap" }, Y_ENDLESS = { t: "lap", endless: true }, Y_CLEAR = { t: "clear" };

/* ---------------- values, as in Python (owner chose 1-A 2-A 3-A 4-A, 19 Dec 2026) ---------------- */
// A variable is a container. It holds a whole number (a JS number = Python int), a number with a fraction (a Flt = Python float),
// or a text (a JS string = Python str). Every result of ÷ is a Flt, so 360 ÷ 4 is 90.0, as Python prints it; a whole-number
// result stays whole (6 × 2 = 12). nf() writes a value the way Python's print() does (51.42857142857143, 1e-05, 90.0).
class Flt { constructor(v) { this.v = v; } valueOf() { return this.v; } }
const isFlt = x => x instanceof Flt;
const numV = x => isFlt(x) ? x.v : x;              // the number inside a value (a text stays a text)
function pyFloat(v) {                              // Python's repr() of a float
  if (v === 0) return Object.is(v, -0) ? "-0.0" : "0.0";
  const a = Math.abs(v);
  if (a >= 1e16 || a < 1e-4) {                     // Python switches to an exponent here: 1e-05, 1.5e+16
    const [m, e] = v.toExponential().split("e"), n = +e;
    return `${m}e${n < 0 ? "-" : "+"}${String(Math.abs(n)).padStart(2, "0")}`;
  }
  const t = String(v);
  return /[.e]/.test(t) ? t : t + ".0";
}
const pyName = n => T(` (في Python اسم هذا الخطأ: ${n})`, ` (Python calls this ${n})`);
const kidErr = (ar, en, py) => ({ err: T(ar, en) + (py ? pyName(py) : "") });
// a value written for the child: a text between «», a number as Python prints it
const shownV = x => typeof x === "string" ? `«${x}»` : nf(x);
// one operation, with Python's rules. A text and a number never mix, except text × whole number (it repeats the text).
function pyOp(a, op, b) {
  const ta = typeof a === "string", tb = typeof b === "string";
  if (ta || tb) {
    const tx = ta ? a : b, other = ta ? b : a;
    if (op === "+" && ta && tb) {
      const r = a + b; if (Array.from(r).length > LIMITS.textMax) throw kidErr(`النص صار أطول من ${LIMITS.textMax} حرف.`, `The text is now longer than ${LIMITS.textMax} letters.`);
      return r;
    }
    if (op === "*" && ta !== tb) {                 // «ها» × 3 = «هاهاها»
      if (isFlt(other) || !Number.isInteger(other)) throw kidErr(`نكرّر النص عددًا صحيحًا من المرات، و${nf(other)} ليس عددًا صحيحًا.`, `A text repeats a whole number of times, and ${nf(other)} is not a whole number.`, "TypeError");
      const r = other > 0 ? tx.repeat(Math.min(other, LIMITS.textMax + 1)) : "";
      if (Array.from(r).length > LIMITS.textMax) throw kidErr(`النص صار أطول من ${LIMITS.textMax} حرف.`, `The text is now longer than ${LIMITS.textMax} letters.`);
      return r;
    }
    if (op === "*") throw kidErr("نستطيع أن نكرّر النص برقم («ها» × 3)، لكن لا نضرب نصًّا في نص.", "We can repeat a text by a number («ha» × 3), but we cannot multiply a text by a text.", "TypeError");
    if (op === "+") {
      if (readNum(tx) !== null) throw kidErr(`«${tx}» هنا نص لأنه بين علامتين، وليس رقمًا. احذف العلامتين ليصبح رقمًا.`, `«${tx}» is a text here, because it is between quote marks, not a number. Remove the marks to make it a number.`, "TypeError");
      throw kidErr(`لا أستطيع أن أجمع نصًّا («${tx}») مع رقم (${nf(other)}). اجعل الاثنين نصًّا أو الاثنين رقمًا.`, `I cannot add a text («${tx}») and a number (${nf(other)}). Make both texts, or both numbers.`, "TypeError");
    }
    throw kidErr(`${op === "-" ? "الطرح" : op === "%" ? "باقي القسمة" : "القسمة"} للأرقام فقط، و«${tx}» نص.`, `${op === "-" ? "Subtraction" : op === "%" ? "The remainder" : "Division"} is for numbers only, and «${tx}» is a text.`, "TypeError");
  }
  const x = numV(a), y = numV(b), fl = isFlt(a) || isFlt(b) || !Number.isInteger(x) || !Number.isInteger(y);
  let r;
  if (op === "/") { if (y === 0) throw { zero: true }; r = x / y; }
  else if (op === "%") {                           // Python: the remainder has the sign of the divisor (-1 % 12 = 11, 7 % -3 = -2)
    if (y === 0) throw { zero: true };
    r = x % y; if (r !== 0 && (r < 0) !== (y < 0)) r += y; if (r === 0) r = 0;   // (no −0)
  }
  else r = op === "+" ? x + y : op === "-" ? x - y : x * y;
  if (!Number.isFinite(r) || Math.abs(r) > NMAX) throw kidErr("هذا الرقم أكبر مما تستطيع الصفحة حفظه بدقّة (أكبر من 1,000,000,000,000,000).", "This number is bigger than the page can keep exactly (more than 1,000,000,000,000,000).");
  return op === "/" || fl ? new Flt(r) : r;
}
const OPRANK = { "+": 1, "-": 1, "*": 2, "/": 2, "%": 2 };
// a value of a «=» line: a number (2 or 2.5), a text { s }, brackets { p }, or "$<id>" (get() reads it)
const litV = n => Number.isInteger(n) ? n : new Flt(n);
// a minus before a value (−الطول, −(2 + 3)): as Python's unary minus; a text cannot take it
function pyNeg(v) {
  if (typeof v === "string") throw kidErr(`لا نضع − قبل نص («${v}»): الإشارة للأرقام فقط.`, `A − cannot go before a text (“${v}”): the sign is for numbers only.`, "TypeError");
  return isFlt(v) ? new Flt(-v.v) : -v;
}
const srcShow = src => src.map(t => typeof t === "string" ? t : vname("$" + t.v)).join("").replace(/\s+/g, " ").trim();   // the box as one line of words
function xAtom(t, get) {
  if (isFl(t)) return new Flt(t.f);
  if (t && typeof t === "object") return Array.isArray(t.p) ? (t.neg ? pyNeg(evalX(t.p, get)) : evalX(t.p, get)) : String(txtOf(t));
  return isRef(t) ? get(t) : litV(t);
}
// a whole «=» line, in Python's order: brackets, then × ÷, then + −, left to right (each side is read before the operation)
function evalX(x, get) {
  const term = i => { let v = xAtom(x[i], get); while (i + 1 < x.length && OPRANK[x[i + 1]] === 2) { const op = x[i + 1]; v = pyOp(v, op, xAtom(x[i + 2], get)); i += 2; } return [v, i]; };
  let [v, i] = term(0);
  while (i + 1 < x.length) { const op = x[i + 1]; const [w, j] = term(i + 2); v = pyOp(v, op, w); i = j; }
  return v;
}
// «خطوة بخطوة»: the line with the values put in, then one operation at a time: (العمر + 3) × 4 ← (7 + 3) × 4 ← 10 × 4 ← 40
function xSteps(x, get) {
  const grp = t => t && typeof t === "object" && Array.isArray(t.p);
  // −الطول is put in at once as its value (−10); −( … ) keeps its minus until the brackets are worked out
  const sub = l => l.map((t, i) => i % 2 ? t : grp(t) ? (t.neg && t.p.length === 1 && !grp(t.p[0]) ? { v: pyNeg(xAtom(t.p[0], get)) } : { p: sub(t.p), neg: !!t.neg })
    : { v: xAtom(t, get) });
  const show = l => l.map((t, i) => i % 2 ? OPS[t].s : t.p ? `${t.neg ? "−" : ""}(${show(t.p)})` : shownV(t.v)).join(" ");
  const done1 = g => g.p.length === 1 && !g.p[0].p;   // ( 5 ): one value left inside
  const out1 = g => g.neg ? { v: pyNeg(g.p[0].v) } : g.p[0];
  const once = l => {                              // one operation, in the innermost first bracket, × ÷ before + −
    for (let i = 0; i < l.length; i += 2) if (l[i].p) {
      if (done1(l[i])) { l[i] = out1(l[i]); return true; }
      if (once(l[i].p)) { if (done1(l[i])) l[i] = out1(l[i]); return true; }
    }
    let k = -1; for (let i = 1; i < l.length; i += 2) if (OPRANK[l[i]] === 2) { k = i; break; }
    if (k < 0) k = l.length > 1 ? 1 : -1;
    if (k < 0) return false;
    l.splice(k - 1, 3, { v: pyOp(l[k - 1].v, l[k], l[k + 1].v) }); return true;
  };
  try {
    const l = sub(x), out = [show(l)];
    for (let n = 0; n < 20 && once(l); n++) out.push(show(l));
    return out;
  } catch (e) { return null; }
}

/* machine(p, o): the interpreter. o = { trace, seed, vs (variables), live (stop after every lap of every loop, so
   the live runner can share the work between animation frames), box (keep the drawing's bounds in M.box) }.
   Returns M: { gen (call gen.next() to run on), segs, over, err, env, pose(), notes, waits, inked, why, box }.
   gen yields { t: "wait", sec } at «انتظر» and at the end of each timer lap, Y_CLEAR before «امسح الورقة», and
   Y_LAP / Y_ENDLESS at the end of loop laps. Normal programs never yield (compile() runs them in one go). */
function machine(p, o = {}) {
  const trace = o.trace || null, vs = o.vs, rand = o.seed == null ? Math.random : seeded(o.seed);
  const M = { segs: [], over: false, err: null, env: {}, notes: 0, waits: 0, c0: 0, inked: 0, why: null, box: o.box ? [Infinity, Infinity, -Infinity, -Infinity] : null,
    out: { lines: [], n: 0 }, clears: 0, rv: [] };   // rv: the random numbers picked since the last step (step by step shows them)
  let x = 0, y = 0, h = -90, color = COLORS.ink.v, penUp = false, penRnd = false, penW = 1, penS = null, dist = 0;
  M.pose = () => ({ x, y, h });
  // variables: a variable has no value until a «=» line gives it one; a number box that holds a variable is read when its block runs
  const ids = new Set((vs || []).map(v => v.id)), nm = id => { const v = (vs || []).find(o => o.id === id); return v ? v.name : "?"; };
  const env = M.env;
  let snap = ids.size ? {} : null;                 // the values now, shared by the segments drawn until the next change
  // a random whole number from lo to hi, both ends included (Python random.randint); lo above hi stops the program, as in Python
  const pick = (lo, hi, word) => {
    lo = numV(lo); hi = numV(hi);
    if (!Number.isInteger(lo) || !Number.isInteger(hi)) throw kidErr(`«${word[0]}» يحتاج عددين صحيحين، مثل 1 و 100، لا أعدادًا فيها كسر.`, `“${word[1]}” needs two whole numbers, such as 1 and 100, not numbers with a fraction.`, "TypeError");
    if (lo > hi) throw kidErr(`«${word[0]}»: الرقم الأول (${lo}) أكبر من الثاني (${hi}). اجعل «من» أصغر من «إلى» أو مثله.`, `“${word[1]}”: the first number (${lo}) is bigger than the second (${hi}). Make «from» smaller than «to», or the same.`, "ValueError");
    const r = lo + Math.floor(rand() * (hi - lo + 1)); if (M.rv.length < 20) M.rv.push(r); return r;
  };
  const val = v => {                               // reading a variable before any «=» gave it a value stops the program (Python: NameError)
    if (isRnd(v)) return pick(v.r[0], v.r[1], ["عدد عشوائي", "Random number"]);   // 🎲 in a number box: a new number each time the line runs
    if (!isRef(v)) return v;
    const id = v.slice(1);
    if (CLOCKS[id]) { const n = clockNow(id); if (env[id] !== n) { env[id] = n; snap = Object.assign({}, env); } return n; }   // «الثانية الآن»: read now
    if (id in env) return env[id];
    // no line before gave it a first value (owner, 19 Dec 2026: say why, and offer «X = 0» with one tap: M.need)
    M.need = id; const n = nm(id), b = M.cur;
    if (b && b.t === "asg") {                        // «عمر = عمر + 10» as the first line: the right side needs the old value
      const line = `${nm(b.v)} = ${srcShow(srcOf(b))}`;
      throw kidErr(`السطر «${line}» يحتاج قيمة «${n}» الآن، لكن «${n}» ليس له قيمة بعد: لم يعطه أي سطر قبله أول قيمة. أضف قبله سطرًا مثل: ${n} = 0`,
        `The line “${line}” needs the value of “${n}” now, but “${n}” has no value yet: no line before it gave it a first value. Add a line before it, such as: ${n} = 0`, "NameError");
    }
    throw kidErr(`المتغيّر «${n}» ليس فيه قيمة بعد: لم يعطه أي سطر قبله أول قيمة. أضف قبله سطرًا مثل: ${n} = 0`, `The variable “${n}” has no value yet: no line before it gave it a first value. Add a line before it, such as: ${n} = 0`, "NameError");
  };
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : 0));
  // a block that needs a number («تقدّم»، «استدر»، «كرّر»…): a text stops the program kindly (Python: TypeError)
  const numIn = (v, word) => { const r = val(v); if (typeof r === "string") throw kidErr(`«${word[0]}» يحتاج رقمًا، و«${r}» نص.`, `«${word[1]}» needs a number, and «${r}» is a text.`, "TypeError"); return numV(r); };
  // a question asks about a number, or (only «يساوي», «أكبر من», «أصغر من») about a text, as Python allows
  const askOk = c => {
    const subj = isRef(c.on) ? val(c.on) : 0, nv = TESTS[c.k].num ? (isTxt(c.n) ? String(txtOf(c.n)) : val(c.n)) : 0;
    const st = typeof subj === "string", nt = typeof nv === "string";
    if (st && !TESTS[c.k].num) throw kidErr(`«زوجي» و«فردي» للأرقام فقط، و«${subj}» نص.`, `“Even” and “odd” are for numbers only, and «${subj}» is a text.`, "TypeError");
    if ((st || nt) && c.k === "mult") throw kidErr(`«من مضاعفات» للأرقام فقط، و«${st ? subj : nv}» نص.`, `“A multiple of” is for numbers only, and «${st ? subj : nv}» is a text.`, "TypeError");
    if (c.k === "mult" && numV(nv) === 0) throw kidErr("لا يمكن السؤال «من مضاعفات 0»: هذا قسمة على صفر.", "You cannot ask “a multiple of 0”: that is a division by zero.", "ZeroDivisionError");
    if (st !== nt && (c.k === "lt" || c.k === "gt")) throw kidErr("لا أستطيع أن أقارن نصًّا برقم. قارن نصًّا بنص، أو رقمًا برقم.", "I cannot compare a text with a number. Compare a text with a text, or a number with a number.", "TypeError");
  };
  const note = (b, kind, path, it, ns, s0, extra) => {
    const rv = M.rv.length ? M.rv.splice(0) : null;   // the random numbers of this step (emptied always, so they never pile up)
    M.notes++;                                     // counted always: «ارسم الباقي» after step by step skips this many
    if (!trace) return;
    if (trace.length >= MAXTRACE) { trace.cut = true; return; }
    trace.push(Object.assign({ b, kind, rv, path, it, ns, s0, s1: M.segs.length, c0: M.c0, x, y, h, pen: color, rnd: penRnd, up: penUp, env: snap, o: M.out.n }, extra));
  };
  const walk = (n, path, it) => {
    const r = h * Math.PI / 180, nx = x + n * Math.cos(r), ny = y + n * Math.sin(r);
    if (M.segs.length >= LIMITS.segments) { M.over = true; return; }
    M.segs.push([x, y, nx, ny, penUp ? null : color, path, it, penW, penS, dist, snap]); dist += Math.abs(n);
    if (!penUp) M.inked++;
    if (M.box) { const B = M.box; B[0] = Math.min(B[0], x, nx); B[1] = Math.min(B[1], y, ny); B[2] = Math.max(B[2], x, nx); B[3] = Math.max(B[3], y, ny); }
    x = nx; y = ny;
  };
  // «اطبع» / «اكتب»: an item as text. A value is read now (a variable with no value stops the program, as in Python)
  const itemText = i => i.s != null ? String(txtOf(i)) : nf(val(i.n));   // a text value prints as it is (no «»), as Python
  const print = (s, path) => {
    const O = M.out; O.lines.push({ s, i: O.n++, k: M.segs.length, e: M.clears, path });
    if (O.lines.length > LIMITS.outKeep + 500) O.lines.splice(0, O.lines.length - LIMITS.outKeep);   // older lines are counted, not kept
  };
  const write = (s, size, rot, path, it) => {        // a text segment of length 0 (see the top of this file); the turtle does not move
    if (M.segs.length >= LIMITS.segments) { M.over = true; return; }
    const a = rot === "flat" ? 0 : h, tb = textBox(s, size, a);
    M.segs.push([x, y, x, y, color, path, it, 1, null, dist, snap, Object.assign({ s, size, a, h }, tb)]); M.inked++;
    if (M.box) { const B = M.box; B[0] = Math.min(B[0], x - tb.ex); B[1] = Math.min(B[1], y - tb.ey); B[2] = Math.max(B[2], x + tb.ex); B[3] = Math.max(B[3], y + tb.ey); }
  };
  function* run(list, prefix, it, ns = []) {
    for (let i = 0; i < list.length; i++) {
      if (M.over) return;
      const b = list[i], path = prefix + i, s0 = M.segs.length;
      try { yield* one(b, path, it, ns, s0); }
      catch (e) { if (e && e.err && !e.noted) { e.noted = true; M.err = e.err; M.errPath = path; note(b, "err", path, it, ns, s0, { msg: e.err }); } throw e; }   // step by step ends on the error
    }
  }
  function* one(b, path, it, ns, s0) {
      M.cur = b;                                     // the block running now (for the «no value yet» message)
      if (b.t === "shape") {
        const s = SHAPES[b.shape], size = clamp(numIn(b.size, ["ارسم", "Draw"]), 5, LIMITS.size);
        if (s.circle) { const k = 36, side = Math.PI * size / k; for (let j = 0; j < k; j++) { walk(side, path, it); h += 360 / k; } }
        else if (s.star) { for (let j = 0; j < 5; j++) { walk(size, path, it); h += 144; } }
        else for (let j = 0; j < s.n; j++) { walk(size, path, it); h += 360 / s.n; }
        note(b, "shape", path, it, ns, s0);
      } else if (b.t === "fd") { walk(clamp(numIn(b.n, ["تقدّم", "Forward"]), -LIMITS.fd, LIMITS.fd), path, it); note(b, "fd", path, it, ns, s0); }
      else if (b.t === "bk") { walk(-clamp(numIn(b.n, ["ارجع", "Back"]), -LIMITS.fd, LIMITS.fd), path, it); note(b, "bk", path, it, ns, s0); }
      else if (b.t === "turn") { let d = numIn(b.deg, ["استدر", "Turn"]); if (Math.abs(d) >= 360) d %= 360; h += b.dir === "l" ? -d : d; note(b, "turn", path, it, ns, s0); }   // a whole turn more changes nothing (Python turns by any number)
      else if (b.t === "color") {   // a random colour is picked ONCE, when this block runs (owner 18 Dec 2026: outside «كرّر» it gives one colour;
        // inside «كرّر» it runs every lap, so every lap gets a new colour)
        if (b.c === "random") { const pool = PALETTE.filter(c => c !== color && !lookAlike(c, color)); color = pool[Math.floor(rand() * pool.length)]; penRnd = true; } else { color = colVal(b.c); penRnd = false; }
        note(b, "color", path, it, ns, s0); }
      else if (b.t === "pen") { penUp = b.p === "up"; penW = Math.round(clamp(numIn(b.w || 1, ["القلم", "Pen"]), 1, 10)); penS = b.s && b.s !== "solid" ? b.s : null; note(b, "pen", path, it, ns, s0); }
      else if (b.t === "asg" && ids.has(b.v)) {     // the right side first (Python's order), then the result goes into the box on the left
        const x = xOf(b), steps = trace ? xSteps(x, val) : null;
        let r;
        try { r = evalX(x, val); }
        catch (e) {                                  // ÷ 0: which value is 0 now
          if (!e || !e.zero) throw e;
          const z = (() => { let id = null; const look = l => l.forEach((t, i) => { if (i > 1 && (l[i - 1] === "/" || l[i - 1] === "%") && isRef(t) && numV(val(t)) === 0) id = t; if (t && Array.isArray(t.p)) look(t.p); }); look(x); return id; })();
          const md = !xHas(x, "/") ? T(" (ولا حساب باقي القسمة عليه)", " (nor take a remainder by it)") : "";   // the 0 came after «%»
          throw z && !isClk(z) ? kidErr(`لا يمكن القسمة على صفر${md}: قيمة ${nm(z.slice(1))} الآن 0`, `You cannot divide by zero${md}: ${nm(z.slice(1))} is 0 now`, "ZeroDivisionError")
            : kidErr(`لا يمكن القسمة على صفر${md}.`, `You cannot divide by zero${md}.`, "ZeroDivisionError");
        }
        env[b.v] = r; snap = Object.assign({}, env); note(b, "asg", path, it, ns, s0, { steps });
      }
      else if (b.t === "rnd" && ids.has(b.v)) {     // «🎲 الطول = عدد عشوائي من 1 إلى 100»: a new number each time this line runs
        const w = ["عدد عشوائي", "Random number"];
        env[b.v] = pick(numIn(b.lo, w), numIn(b.hi, w), w); snap = Object.assign({}, env); note(b, "rnd", path, it, ns, s0);
      }
      else if (b.t === "repeat") { const n0 = Math.trunc(numIn(b.n, ["كرّر", "Repeat"]));   // the count is read once, when the loop starts; a whole number, as Python int(); below 0 = no laps
        if (n0 > LIMITS.repeat) throw kidErr(`«كرّر» يصل إلى ${nf(LIMITS.repeat)} مرة على الأكثر، والعدد هنا ${nf(n0)}.`, `«Repeat» goes up to ${nf(LIMITS.repeat)} times at most, and the count here is ${nf(n0)}.`);   // never cut a loop silently
        const n = Math.max(0, n0);
        try {
          for (let k = 0; k < n && !M.over; k++) {
            note(b, "lap", path, it.concat(k + 1), ns.concat(n), M.segs.length);
            yield* run(b.body, path + ".", it.concat(k + 1), ns.concat(n));
            if (o.live) yield Y_LAP;
          }
        } catch (e) { if (e !== BREAK) throw e; } }   // «اكسر الحلقة»: this loop ends here; the program goes on after it
      else if (b.t === "brk") {                     // «⛔ اكسر الحلقة»: Python's break
        if (!it.length) throw kidErr("«اكسر الحلقة» يعمل داخل حلقة فقط: ضعه داخل «كرّر»، وغالبًا داخل «إذا».", "“Break the loop” works only inside a loop: put it inside a «Repeat», usually inside an «If».", "SyntaxError");
        note(b, "brk", path, it, ns, s0); throw BREAK;
      }
      else if (b.t === "if" && (it.length || isRef(b.on))) {
        const cs = condsOf(b); let br = -1;           // asked top to bottom; each question reads its variables only when it is asked
        for (let q = 0; q < cs.length; q++) { askOk(cs[q]); if (passes(cs[q], it, env)) { br = q; break; } }
        note(b, "if", path, it, ns, s0, { yes: br === 0, br });
        if (br === 0) yield* run(b.body, path + ".", it, ns);
        else if (br > 0) yield* run(b.elifs[br - 1].body, path + ".f" + (br - 1) + ".", it, ns);
        else yield* run(b.alt, path + ".e.", it, ns);
      }
      else if (b.t === "loop") yield* loop(b, path, it, ns);
      else if (b.t === "wait") {                    // «انتظر»: a real wait in the live runner; step by step only shows it
        const sec = secOf(numIn(b.sec, ["انتظر", "Wait"])); note(b, "wait", path, it, ns, s0, { sec }); M.waits++; yield { t: "wait", sec };
      }
      else if (b.t === "print") {                   // «🖨️ اطبع»: the items joined by ONE space, as Python's print(a, b, c)
        const line = b.items.map(itemText).join(" "); print(line, path); note(b, "print", path, it, ns, s0, { line });
      }
      else if (b.t === "write") {                   // «✍️ اكتب على الورقة»: at the turtle, in the pen colour, pen up or down (as turtle.write)
        const s = itemText(b.item); write(s, Math.round(clamp(numIn(b.size, ["اكتب على الورقة", "Write on the paper"]), LIMITS.wsMin, LIMITS.wsMax)), b.rot, path, it); note(b, "write", path, it, ns, s0, { line: s });
      }
      else if (b.t === "clear") {                   // «امسح الورقة» (4-A): clean paper, the turtle in the middle facing up; colour, pen and variables stay
        yield Y_CLEAR;                              // the live runner first finishes drawing the lines before it
        M.clears++;
        if (trace) M.c0 = M.segs.length; else M.segs = [];   // step by step keeps the lines (going back needs them); otherwise they leave memory
        x = 0; y = 0; h = -90; note(b, "clear", path, it, ns, M.segs.length);
      }
  }
  // the four new loops. Laps are numbered from 1 (the lap a question can ask about); an endless loop has no «of N».
  function* loop(b, path, it, ns) {
    const lp = b.lp, ask = lp === "while" || lp === "do";
    const answer = () => { askOk(b); return passes(b, it, env); };   // the question is asked outside the lap
    const why = () => `${subjNow(b, it, env)} ${condText(b, false, env)}`;
    let k = 0, laps = 0, w0 = M.waits;
    const ends = hasBrk(b.body);                    // a «اكسر الحلقة» inside: «دائمًا» / the timer may end, so they are not «endless»
    try { for (;;) {
      if (M.over) return;
      if (lp === "while") {                         // «طالما»: asked BEFORE every lap
        const yes = answer(); note(b, "while", path, it, ns, M.segs.length, { yes, lap: k + 1 });
        if (!yes) { if (k === 0 && !M.why) M.why = T(`«كرّر طالما» لم يدخل ولا مرة: سأل أولًا، و${why()}.`, `“Repeat while” never ran: it asked first, and ${why()}.`); return; }
      }
      k++;
      if (ask) {                                    // the 10,000-lap guard: a «طالما» that never ends and never waits
        if (M.waits !== w0) { w0 = M.waits; laps = 0; }
        if (++laps > LIMITS.laps) throw { err: T(`هذا التكرار لم ينتهِ بعد ${LIMITS.laps.toLocaleString("en")} لفّة: هل يتغيّر شيء داخله؟`, `This loop has not ended after ${LIMITS.laps.toLocaleString("en")} laps: does anything change inside it?`) };
      }
      if (lp !== "while") note(b, "lap", path, it.concat(k), ns.concat(null), M.segs.length);
      yield* run(b.body, path + ".", it.concat(k), ns.concat(null));
      if (M.over) return;
      if (lp === "timer") { const sec = secOf(numIn(b.sec, ["كل N ثانية", "Every N seconds"])); note(b, "tick", path, it.concat(k), ns.concat(null), M.segs.length, { sec }); M.waits++; yield { t: "wait", sec }; }
      if (lp === "do") {                            // «نفّذ … ثم كرّر طالما»: asked AFTER every lap, so it runs at least once
        const yes = answer(); note(b, "dowhile", path, it, ns, M.segs.length, { yes, lap: k });
        if (!yes) { if (k === 1 && !M.why) M.why = T(`«نفّذ» عمل مرة واحدة، ثم سأل: ${why()}، فتوقّف.`, `“Do” ran once, then asked: ${why()}, so it stopped.`); return; }
      }
      yield (lp === "forever" || lp === "timer") && !ends ? Y_ENDLESS : Y_LAP;
    } } catch (e) { if (e !== BREAK) throw e; }    // «اكسر الحلقة»: the loop ends; the program goes on after it
  }
  // a «=» box that cannot be read stops the WHOLE program before anything runs, as a SyntaxError does in Python (owner chose 4-A)
  let badPath = null;                               // (where it is: the page marks that line)
  const bad = (function find(list, pre) { for (let i = 0; i < list.length; i++) { const b = list[i]; if (b.t === "asg" && b.bad) { badPath = pre + i; return b; }
    const ks = [["body", "."], ...(b.elifs || []).map((f, k) => [k, `.f${k}.`]), ["alt", ".e."]];
    for (const [k, suf] of ks) { const l = typeof k === "number" ? b.elifs[k].body : b[k]; if (!Array.isArray(l)) continue; const r = find(l, pre + i + suf); if (r) return r; } } return null; })(p, "");
  if (bad) M.errPath = badPath;
  if (bad) M.err = T(`لم يبدأ البرنامج: السطر «${vname("$" + bad.v)} = ${srcShow(srcOf(bad))}» لا يُقرأ. ${bad.bad.err[0]}`,
    `The program did not start: the line “${vname("$" + bad.v)} = ${srcShow(srcOf(bad))}” cannot be read. ${bad.bad.err[1]}`) + pyName(bad.bad.py);
  M.gen = (function* () { if (bad) return; try { yield* run(p, "", []); } catch (e) { if (!(e && e.err)) throw e; } })();
  return M;
}
// run a program to its end at once. A live program stops early: an endless one after its first lap (thumbnails, the
// picture for «شارك للتصويت»), or, in step by step, when the trace is full. Waits are not waited here.
function compile(p, trace, seed, vs = vars) {
  const M = machine(p, { trace, seed, vs }), live = isLive(p);
  for (let r = M.gen.next(); !r.done; r = M.gen.next()) if (live && (trace ? trace.cut : r.value.endless)) break;
  return { segs: M.segs, over: M.over, end: M.pose(), env: Object.assign({}, M.env), err: M.err, errPath: M.err ? M.errPath : null, why: M.why, out: M.out, need: M.err ? M.need : null };
}

function lapOf(b, it) { return it[Math.max(0, it.length - 1 - (b.lv || 0))]; }   // lv 0 = the nearest loop
const valIn = (v, env) => isTxt(v) ? String(txtOf(v)) : isClk(v) && !(env && v.slice(1) in env) ? clockNow(v.slice(1)) : isRef(v) ? ((env && env[v.slice(1)]) || 0) : v;   // a clock not read yet: the time now
// a value as Python's print() writes it: 12, 90.0, 51.42857142857143, 1e-05; a text as it is (owner chose 2-A, 19 Dec 2026)
const nf = x => isFlt(x) ? pyFloat(x.v) : typeof x === "number" ? (Number.isInteger(x) ? String(x) : pyFloat(x)) : String(x);
const dval = (v, env) => isRef(v) ? (env && v.slice(1) in env ? shownV(env[v.slice(1)]) : T("؟", "?")) : isTxt(v) ? `«${txtOf(v)}»` : nf(v);   // «؟» = no value yet; a text between «»
const subjOf = (c, it, env) => isRef(c.on) ? valIn(c.on, env) : lapOf(c, it);       // what the question asks about: a lap or a variable
function passes(c, it, env) { return !!TESTS[c.k].ok(numV(subjOf(c, it, env)), numV(valIn(c.n, env))); }
function branchOf(b, it, env) {                   // 0 = «نفّذ», 1.. = «وإلا إذا» number, -1 = «وإلا»
  const cs = condsOf(b);
  for (let i = 0; i < cs.length; i++) if (passes(cs[i], it, env)) return i;
  return -1;
}
const testWord = c => { const t = TESTS[c.k]; return T(isRef(c.on) && t.arv ? t.arv : t.ar, t.en); };
function condText(b, yes = true, env) {           // «اللفة 4 زوجية» / «اللفة 4 ليست زوجية»
  const t = TESTS[b.k], n = t.num ? " " + fmt(b.n, env) : "";
  return T(`${yes ? "" : isRef(b.on) ? "ليس " : "ليست "}${testWord(b)}${n}`, `${yes ? "is" : "is not"} ${t.en}${n}`);
}
const subjNow = (c, it, env) => isRef(c.on) ? `${vname(c.on)} (${dval(c.on, env)})` : T(`اللفة ${lapOf(c, it)}`, `lap ${lapOf(c, it)}`);
const rndWords = x => T(`🎲 عدد عشوائي من ${nf(x.r[0])} إلى ${nf(x.r[1])}`, `🎲 a random number from ${nf(x.r[0])} to ${nf(x.r[1])}`);
const fmt = (x, env) => isRnd(x) ? rndWords(x) : isRef(x) ? (env ? `${vname(x)} (${dval(x, env)})` : vname(x)) : isTxt(x) ? `«${txtOf(x)}»` : isFl(x) ? nf(new Flt(x.f)) : nf(x);   // a number, or a variable's name (and its value now)
