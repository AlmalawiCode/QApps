/* © 2026 qeuapps.com (Q Apps) — جميع الحقوق محفوظة. All rights reserved. Copying or republishing without permission is not allowed. */
/* live.js — the live runner, for programs that work with time: «كرّر دائمًا ∞», «⏱ كل N ثانية، كرّر», «كرّر طالما»,
   «نفّذ … ثم كرّر طالما», «⏳ انتظر» and «🧽 امسح الورقة» (owner chose 1-A 2-A 3-A 4-A, 18 Dec 2026).
   A normal program is computed first (compile) and then animated (tick in draw.js). A live program may never end, so here
   the machine of engine.js runs a little in every animation frame and the drawing follows it:
     1. the machine runs ahead of the drawing (at most LIMITS.ahead lines, and a few milliseconds per frame, so the page
        never freezes), and stops at a wait or before «امسح الورقة»;
     2. the lines are drawn at the chosen speed (advanceDraw in draw.js); «فوري» draws everything up to the next wait at once;
     3. when the drawing has caught up: a wait starts its REAL seconds (at every speed: a clock must be honest),
        «امسح الورقة» clears the paper (and the old lines leave memory), the end of the program ends the run.
   Endless programs keep a fixed scale with the start in the middle (their size cannot be known); a live program that
   ends is fitted like a normal one, from a quick dry run.
   Holds: LIVEFIT, liveFit(), liveStart(), liveFrame(), liveStep(), liveDone(), liveStop() (⏹), livePause() / liveResume().
   «🖥️ الشاشة» (screen.js) follows the drawing: a printed line shows when the drawing reaches it (job.epoch counts the
   «امسح الورقة» already drawn, because the segments start again from 0 after each one).
   Depends on: core, blocks, state, engine (machine), draw (ink, drawSegs, drawTop, advanceDraw), run (setRun), vars (showVars), screen (showOut).
   Change here: the fixed scale -> LIVEFIT; how much is computed per frame -> BUDGET and LIMITS.ahead. */
"use strict";

const LIVEFIT = { k: 2, ox: N / 2, oy: N / 2 };     // endless programs: 1 step = 2 px of the 1000 px paper, so ±250 steps fit (the clock's 156 with room)
const BUDGET = 10;                                  // milliseconds of computing per animation frame
const liveEndless = () => T("هذا البرنامج يعمل بلا نهاية. اضغط «⏹ أوقف» لإيقافه.", "This program runs forever. Press “⏹ Stop” to stop it.");

// the zoom of a live drawing: fixed for an endless program; for one that ends, fitted to a dry run (no waits, a time limit)
function liveFit(p, seed) {
  if (isEndless(p)) return Object.assign({}, LIVEFIT);
  const M = machine(p, { seed, vs: vars, box: true }), t0 = performance.now();
  for (let r = M.gen.next(), n = 1; !r.done; r = M.gen.next(), n++) if (n % 64 === 0 && performance.now() - t0 > 80) return Object.assign({}, LIVEFIT);
  const B = M.box[0] === Infinity ? [-1, -1, 1, 1] : M.box.slice(), t = taskBox();   // task mode: the target fits too
  if (t) { B[0] = Math.min(B[0], t[0]); B[1] = Math.min(B[1], t[1]); B[2] = Math.max(B[2], t[2]); B[3] = Math.max(B[3], t[3]); }
  return fitBox(B[0], B[1], B[2], B[3]);
}
// start a live run. o.seed: the same random colours as step by step; o.skip: «ارسم الباقي» after step by step — the first
// o.skip commands run at once (no waits, drawn instantly), then the program goes on live
function liveStart(o = {}) {
  const seed = o.seed != null ? o.seed : newSeed();
  const M = machine(prog, { seed, vs: vars, live: true });
  job = { live: true, M, segs: M.segs, fit: liveFit(prog, seed), done: 0, frac: 0, paused: false, ended: false, fin: false, pend: null,
    seed, key: JSON.stringify([prog, vars]), endless: isEndless(prog), skip: o.skip || 0, end: M.pose(), env: M.env, over: false, err: null, out: M.out, epoch: 0 };
  clearInk(); drawTop(); showOut();
  setRun(job.endless ? "stop" : "pause");
  showInfo(job.endless ? liveEndless() : "");
  liveNext(job);
}
const liveNext = j => requestAnimationFrame(() => liveFrame(j));
// one step of the machine (up to its next stop); notes what it is waiting for
function liveStep(j) {
  const r = j.M.gen.next();
  if (j.segs !== j.M.segs) { j.segs = j.M.segs; j.done = 0; j.frac = 0; j.epoch = j.M.clears; ink.clearRect(0, 0, N, N); }   // «امسح الورقة» happened
  if (r.done) { j.fin = true; return; }
  if (r.value.t === "wait") j.pend = { t: "wait", sec: r.value.sec };
  else if (r.value.t === "clear") j.pend = { t: "clear" };
}
// one animation frame of a live run
function liveFrame(j) {
  if (j !== job || j.paused || j.ended) return;    // a new run, a pause or ⏹ ends this chain of frames
  const t0 = performance.now(), lv = +$("speed").value, skipping = () => j.M.notes < j.skip;
  for (;;) {
    if (j.pend && j.pend.until) { if (performance.now() < j.pend.until) break; j.pend = null; }   // a wait in progress
    while (!j.pend && !j.fin && j.segs.length - j.done < LIMITS.ahead && performance.now() - t0 < BUDGET) liveStep(j);
    const instant = lv >= RATE.length || skipping();
    if (instant) { drawSegs(j.done, j.segs.length); j.done = j.segs.length; j.frac = 0; } else advanceDraw(lv);
    if (j.done < j.segs.length) break;              // still drawing: go on in the next frame
    // the drawing has caught up with the machine
    if (j.pend && j.pend.t === "clear") { j.pend = null; if (performance.now() - t0 < BUDGET) continue; break; }
    if (j.pend && j.pend.t === "wait") {
      if (skipping()) { j.pend = null; continue; }
      j.pend.until = performance.now() + j.pend.sec * 1000; break;   // real seconds start now
    }
    if (j.fin) { liveDone(j); return; }
    if (!instant || performance.now() - t0 >= BUDGET) break;
  }
  if (j.done >= j.segs.length) j.end = j.M.pose();  // caught up: the turtle stands where the machine is
  drawTop();
  const s = j.done < j.segs.length && j.segs[j.done - 1]; showVars(s ? s[10] : j.M.env);   // the values at the line being drawn
  showOut();
  liveNext(j);
}
// the program has ended by itself
function liveDone(j) {
  const M = j.M; j.ended = true; j.end = M.pose(); j.env = Object.assign({}, M.env); j.over = M.over; j.err = M.err; j.errPath = M.err ? M.errPath : null; j.need = M.err ? M.need : null;
  drawTop(); setRun("again"); showVars(j.env); showOut();
  if (M.err) { showInfo(M.err, true); needFix(j.need); markErr(j.errPath); }
  else if (M.over) showInfo(overText(), true);
  else if (M.why) showInfo(M.why);                 // «طالما» that never ran, or «نفّذ» that ran once: say why
  else if (!M.inked && M.out.n) showInfo(printOnly());   // it only prints: the lines are on «🖥️ الشاشة»
  else if (!M.inked) showInfo(T("البرنامج لا يرسم شيئًا بعد: أضف «ارسم شكلًا» أو «تقدّم».", "Nothing to draw yet: add “draw a shape” or “forward”."), true);
  else showInfo("");
}
// ⏹ «أوقف»: the run ends here; what is on the paper stays (tap a line to see its command). quiet: the program was changed
function liveStop(quiet) {
  const j = job; if (!j || !j.live || j.ended) return;
  j.ended = true; j.paused = false;
  if (j.done < j.segs.length || j.frac) {           // lines computed but not drawn yet are dropped; the turtle stays on the last drawn one
    j.segs.length = j.done; j.frac = 0; const s = j.segs[j.done - 1];
    if (s) j.end = { x: s[2], y: s[3], h: segHead(s) };
  } else j.end = j.M.pose();
  j.env = Object.assign({}, j.M.env); drawTop(); showVars(j.env); showOut();
  if (!quiet) { setRun("again"); showInfo(T("⏹ توقّف البرنامج. اضغط على أي خط لترى الأمر الذي رسمه.", "⏹ The program stopped. Tap any line to see the command that drew it.")); }
}
// ⏸ / ▶ for a live program that ends by itself (an endless one has ⏹ instead): a wait keeps the seconds it has left
function livePause() { const p = job.pend; if (p && p.until) { p.left = Math.max(0, p.until - performance.now()); p.until = 0; } }
function liveResume() { const p = job.pend; if (p && p.left != null) { p.until = performance.now() + p.left; delete p.left; } liveNext(job); }
