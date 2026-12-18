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
const Y_LAP = { t: "lap" }, Y_ENDLESS = { t: "lap", endless: true }, Y_CLEAR = { t: "clear" };

/* machine(p, o): the interpreter. o = { trace, seed, vs (variables), live (stop after every lap of every loop, so
   the live runner can share the work between animation frames), box (keep the drawing's bounds in M.box) }.
   Returns M: { gen (call gen.next() to run on), segs, over, err, env, pose(), notes, waits, inked, why, box }.
   gen yields { t: "wait", sec } at «انتظر» and at the end of each timer lap, Y_CLEAR before «امسح الورقة», and
   Y_LAP / Y_ENDLESS at the end of loop laps. Normal programs never yield (compile() runs them in one go). */
function machine(p, o = {}) {
  const trace = o.trace || null, vs = o.vs, rand = o.seed == null ? Math.random : seeded(o.seed);
  const M = { segs: [], over: false, err: null, env: {}, notes: 0, waits: 0, c0: 0, inked: 0, why: null, box: o.box ? [Infinity, Infinity, -Infinity, -Infinity] : null,
    out: { lines: [], n: 0 }, clears: 0 };
  let x = 0, y = 0, h = -90, color = COLORS.ink.v, penUp = false, penRnd = false, penW = 1, penS = null, dist = 0;
  M.pose = () => ({ x, y, h });
  // variables: a variable has no value until a «=» line gives it one; a number box that holds a variable is read when its block runs
  const ids = new Set((vs || []).map(v => v.id)), nm = id => { const v = (vs || []).find(o => o.id === id); return v ? v.name : "?"; };
  const env = M.env;
  let snap = ids.size ? {} : null;                 // the values now, shared by the segments drawn until the next change
  const val = v => {                               // reading a variable before any «=» gave it a value stops the program (Python: NameError)
    if (!isRef(v)) return v;
    const id = v.slice(1);
    if (CLOCKS[id]) { const n = clockNow(id); if (env[id] !== n) { env[id] = n; snap = Object.assign({}, env); } return n; }   // «الثانية الآن»: read now
    if (id in env) return env[id];
    throw { err: T(`المتغيّر «${nm(id)}» ليس فيه قيمة بعد. أضف قبله سطرًا مثل: ${nm(id)} = 1`, `The variable “${nm(id)}” has no value yet. Add a line before it, such as: ${nm(id)} = 1`) };
  };
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : 0));
  const note = (b, kind, path, it, ns, s0, extra) => {
    M.notes++;                                     // counted always: «ارسم الباقي» after step by step skips this many
    if (!trace) return;
    if (trace.length >= MAXTRACE) { trace.cut = true; return; }
    trace.push(Object.assign({ b, kind, path, it, ns, s0, s1: M.segs.length, c0: M.c0, x, y, h, pen: color, rnd: penRnd, up: penUp, env: snap, o: M.out.n }, extra));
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
  const itemText = i => i.s != null ? String(txtOf(i)) : String(nf(val(i.n)));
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
      catch (e) { if (e && e.err && !e.noted) { e.noted = true; M.err = e.err; note(b, "err", path, it, ns, s0, { msg: e.err }); } throw e; }   // step by step ends on the error
    }
  }
  function* one(b, path, it, ns, s0) {
      if (b.t === "shape") {
        const s = SHAPES[b.shape], size = clamp(val(b.size), 5, LIMITS.size);
        if (s.circle) { const k = 36, side = Math.PI * size / k; for (let j = 0; j < k; j++) { walk(side, path, it); h += 360 / k; } }
        else if (s.star) { for (let j = 0; j < 5; j++) { walk(size, path, it); h += 144; } }
        else for (let j = 0; j < s.n; j++) { walk(size, path, it); h += 360 / s.n; }
        note(b, "shape", path, it, ns, s0);
      } else if (b.t === "fd") { walk(clamp(val(b.n), -LIMITS.fd, LIMITS.fd), path, it); note(b, "fd", path, it, ns, s0); }
      else if (b.t === "bk") { walk(-clamp(val(b.n), -LIMITS.fd, LIMITS.fd), path, it); note(b, "bk", path, it, ns, s0); }
      else if (b.t === "turn") { const d = clamp(val(b.deg), -VMAX, VMAX); h += b.dir === "l" ? -d : d; note(b, "turn", path, it, ns, s0); }
      else if (b.t === "color") {   // a random colour is picked ONCE, when this block runs (owner 18 Dec 2026: outside «كرّر» it gives one colour;
        // inside «كرّر» it runs every lap, so every lap gets a new colour)
        if (b.c === "random") { const pool = PALETTE.filter(c => c !== color && !lookAlike(c, color)); color = pool[Math.floor(rand() * pool.length)]; penRnd = true; } else { color = colVal(b.c); penRnd = false; }
        note(b, "color", path, it, ns, s0); }
      else if (b.t === "pen") { penUp = b.p === "up"; penW = Math.round(clamp(val(b.w || 1), 1, 10)); penS = b.s && b.s !== "solid" ? b.s : null; note(b, "pen", path, it, ns, s0); }
      else if (b.t === "asg" && ids.has(b.v)) {     // the right side first, then the result goes into the box on the left
        const x = val(b.a), y = b.op ? val(b.b) : null;
        if (b.op === "/" && y === 0) throw { err: isRef(b.b) ? T(`لا يمكن القسمة على صفر: قيمة ${nm(b.b.slice(1))} الآن 0`, `You cannot divide by zero: ${nm(b.b.slice(1))} is 0 now`) : T("لا يمكن القسمة على صفر.", "You cannot divide by zero.") };
        const r = !b.op ? x : b.op === "+" ? x + y : b.op === "-" ? x - y : b.op === "*" ? x * y : x / y;   // ÷ gives decimals, as in Python
        env[b.v] = clamp(r, -VMAX, VMAX); snap = Object.assign({}, env); note(b, "asg", path, it, ns, s0, { av: x, bv: y });
      }
      else if (b.t === "repeat") { const n = Math.trunc(clamp(val(b.n), 0, LIMITS.repeat));   // the count is read once, when the loop starts; a whole number ≥ 0, as Python int()
        for (let k = 0; k < n && !M.over; k++) {
          note(b, "lap", path, it.concat(k + 1), ns.concat(n), M.segs.length);
          yield* run(b.body, path + ".", it.concat(k + 1), ns.concat(n));
          if (o.live) yield Y_LAP;
        } }
      else if (b.t === "if" && (it.length || isRef(b.on))) {
        const cs = condsOf(b); let br = -1;           // asked top to bottom; each question reads its variables only when it is asked
        for (let q = 0; q < cs.length; q++) { val(cs[q].on || 0); if (TESTS[cs[q].k].num) val(cs[q].n); if (passes(cs[q], it, env)) { br = q; break; } }
        note(b, "if", path, it, ns, s0, { yes: br === 0, br });
        if (br === 0) yield* run(b.body, path + ".", it, ns);
        else if (br > 0) yield* run(b.elifs[br - 1].body, path + ".f" + (br - 1) + ".", it, ns);
        else yield* run(b.alt, path + ".e.", it, ns);
      }
      else if (b.t === "loop") yield* loop(b, path, it, ns);
      else if (b.t === "wait") {                    // «انتظر»: a real wait in the live runner; step by step only shows it
        const sec = secOf(val(b.sec)); note(b, "wait", path, it, ns, s0, { sec }); M.waits++; yield { t: "wait", sec };
      }
      else if (b.t === "print") {                   // «🖨️ اطبع»: the items joined by ONE space, as Python's print(a, b, c)
        const line = b.items.map(itemText).join(" "); print(line, path); note(b, "print", path, it, ns, s0, { line });
      }
      else if (b.t === "write") {                   // «✍️ اكتب على الورقة»: at the turtle, in the pen colour, pen up or down (as turtle.write)
        const s = itemText(b.item); write(s, Math.round(clamp(val(b.size), LIMITS.wsMin, LIMITS.wsMax)), b.rot, path, it); note(b, "write", path, it, ns, s0, { line: s });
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
    const answer = () => { val(b.on || 0); if (TESTS[b.k].num) val(b.n); return passes(b, it, env); };   // the question is asked outside the lap
    const why = () => `${subjNow(b, it, env)} ${condText(b, false, env)}`;
    let k = 0, laps = 0, w0 = M.waits;
    for (;;) {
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
      if (lp === "timer") { const sec = secOf(val(b.sec)); note(b, "tick", path, it.concat(k), ns.concat(null), M.segs.length, { sec }); M.waits++; yield { t: "wait", sec }; }
      if (lp === "do") {                            // «نفّذ … ثم كرّر طالما»: asked AFTER every lap, so it runs at least once
        const yes = answer(); note(b, "dowhile", path, it, ns, M.segs.length, { yes, lap: k });
        if (!yes) { if (k === 1 && !M.why) M.why = T(`«نفّذ» عمل مرة واحدة، ثم سأل: ${why()}، فتوقّف.`, `“Do” ran once, then asked: ${why()}, so it stopped.`); return; }
      }
      yield lp === "forever" || lp === "timer" ? Y_ENDLESS : Y_LAP;
    }
  }
  M.gen = (function* () { try { yield* run(p, "", []); } catch (e) { if (!(e && e.err)) throw e; } })();
  return M;
}
// run a program to its end at once. A live program stops early: an endless one after its first lap (thumbnails, the
// picture for «شارك للتصويت»), or, in step by step, when the trace is full. Waits are not waited here.
function compile(p, trace, seed, vs = vars) {
  const M = machine(p, { trace, seed, vs }), live = isLive(p);
  for (let r = M.gen.next(); !r.done; r = M.gen.next()) if (live && (trace ? trace.cut : r.value.endless)) break;
  return { segs: M.segs, over: M.over, end: M.pose(), env: Object.assign({}, M.env), err: M.err, why: M.why, out: M.out };
}

function lapOf(b, it) { return it[Math.max(0, it.length - 1 - (b.lv || 0))]; }   // lv 0 = the nearest loop
const valIn = (v, env) => isClk(v) && !(env && v.slice(1) in env) ? clockNow(v.slice(1)) : isRef(v) ? ((env && env[v.slice(1)]) || 0) : v;   // a clock not read yet: the time now
const nf = x => typeof x === "number" ? String(+x.toFixed(2)) : x;   // at most 2 decimals on the page
const dval = (v, env) => isRef(v) ? (env && v.slice(1) in env ? nf(env[v.slice(1)]) : T("؟", "?")) : nf(v);   // «؟» = no value yet
const subjOf = (c, it, env) => isRef(c.on) ? valIn(c.on, env) : lapOf(c, it);       // what the question asks about: a lap or a variable
function passes(c, it, env) { return !!TESTS[c.k].ok(subjOf(c, it, env), valIn(c.n, env)); }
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
const fmt = (x, env) => isRef(x) ? (env ? `${vname(x)} (${dval(x, env)})` : vname(x)) : nf(x);   // a number, or a variable's name (and its value now)
