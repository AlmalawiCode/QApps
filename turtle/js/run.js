/* © 2026 qeuapps.com (Q Apps) — جميع الحقوق محفوظة. All rights reserved. Copying or republishing without permission is not allowed. */
/* run.js — the «ارسم» button, pausing, and «tap a line to see its command».
   Holds: runState + setRun() (the button's busy / pause / resume / stop / again states), start() (compile + start drawing,
   or the live runner for a program that works with time), resumeJob() (▶ after a pause or after step by step),
   stale() (the program changed), drawingNow(), the tap on the paper (a line, or a written text), blockAt() (a block from its path),
   whyText() / blockText() / itemsText() (the sentences that explain a block), printOnly(). Depends on: core, blocks, state, engine, draw, live (liveStart, liveStop …).
   Change here: the button's states, or how a block is described in words -> blockText(). */
"use strict";

/* ---------------- run button (busy state from the first tap) ---------------- */
let runState = "draw";
function setRun(state) {
  runState = state; const b = $("run"); b.disabled = state === "busy";
  // «⏹ أوقف»: a program with an endless loop runs until it is stopped (it cannot be paused and resumed)
  const ic = state === "pause" ? "⏸" : state === "resume" ? "▶" : state === "again" ? "↻" : state === "stop" ? "⏹" : "▶";
  const lb = state === "busy" ? T("يجهّز…", "Preparing…") : state === "pause" ? T("إيقاف", "Pause") : state === "resume" ? T("أكمل", "Resume")
    : state === "stop" ? T("أوقف", "Stop")
    : state === "again" ? T("ارسم من جديد", "Draw again") : T("ارسم", "Draw");
  b.innerHTML = (state === "busy" ? `<span class="spin"></span>` : `<span class="ic">${ic}</span>`) + `<span class="lbl">${lb}</span>`;
  tips();
}
function start() {
  stepEnd(); if (job && job.live) job.ended = true; setRun("busy"); showInfo(""); pick = null; unhighlight(); errAt = null; paintErr();   // (a new run: the old red frame goes)
  setTimeout(() => {                               // let the spinner paint before the heavy work
    if (isLive(prog)) { liveStart(); return; }      // time, endless loops, «طالما»: computed while it draws (live.js)
    const seed = newSeed(), c = compile(prog, null, seed);
    job = { segs: c.segs, over: c.over, end: c.end, env: c.env, err: c.err, errPath: c.errPath, need: c.need, fit: fitOf(c.segs), done: 0, paused: false, seed, key: JSON.stringify([prog, vars]), out: c.out };
    clearInk(); showOut();
    if (!c.segs.length && c.out.n && !c.err) { setRun("again"); showVars(c.env); showInfo(printOnly()); drawTop(); return; }   // it only prints («جدول الضرب»)
    if (!c.segs.length) { setRun("draw"); showVars(c.env); showInfo(c.err || (TASK && !prog.length ? taskHint() : T("البرنامج لا يرسم شيئًا بعد: أضف «ارسم شكلًا» أو «تقدّم».", "Nothing to draw yet: add “draw a shape” or “forward”.")), !!c.err || !TASK || !!prog.length); needFix(c.need); drawTop(); return; }   // (task mode, empty program: the task's hint, task.js)
    setRun("pause"); requestAnimationFrame(tick);
  }, 30);
}
$("run").onclick = () => {
  if (runState === "busy") return;
  if (runState === "stop") { liveStop(); return; }
  if (runState === "pause") { job.paused = true; if (job.live) livePause(); setRun("resume"); showInfo(T("الرسم متوقّف. اضغط على أي خط لترى الأمر الذي رسمه.", "Paused. Tap any line to see the command that drew it.")); return; }
  if (runState === "resume") { resumeJob(); return; }
  start();
};
// ▶ «أكمل»: after a pause, or after step by step. A live program goes on live from the step it reached
// (the steps before it run again at once, with the same random colours), because step by step computed only a part of it.
function resumeJob() {
  const at = step ? step.i + 1 : job && job.stepAt;
  stepEnd(); pick = null; unhighlight(); showInfo("");
  if (!job) { start(); return; }
  if (!job.live && isLive(prog)) { liveStart({ seed: job.seed, skip: at || 0 }); return; }
  job.paused = false; job.outAt = null; setRun(job.live && job.endless ? "stop" : "pause");
  if (job.live) liveResume(); else requestAnimationFrame(tick);
}
function stale() {                               // the program changed: offer a fresh drawing
  if (errAt != null) { errAt = null; paintErr(); $("info").querySelectorAll(".errgo").forEach(b => b.remove()); }   // an edit: the red frame goes
  if (step) { stepEnd(); job = null; clearInk(); }
  if (job && job.live) liveStop(true);             // a live run ends: its program is not the one on screen any more
  if (job && !job.paused && job.done < job.segs.length) job.paused = true;
  if (runState !== "busy") setRun("draw");
  showVars(null);                                  // the values belong to the last run: «؟» until the next one
  if (prog.length && $("info").textContent === T("ابدأ بإضافة أمر: «ارسم شكلًا» مثلًا.", "Start by adding a command, e.g. “Draw a shape”."))
    showInfo(T("اضغط «ارسم» لترى ما يرسمه برنامجك.", "Press “Draw” to see what your program draws."));   // the start hint is out of date now (18 Dec 2026)
}
/* ---------------- pause and point ---------------- */
// is the turtle drawing right now? (a live program: until it ends or is stopped)
const drawingNow = () => !!job && !job.paused && (job.live ? !job.ended : job.done < job.segs.length);
$("canvases").addEventListener("click", e => {
  if (!job || drawingNow()) {
    if (drawingNow()) showInfo(job.endless ? T("اضغط «⏹ أوقف» أولًا، ثم اضغط على خط.", "Press “⏹ Stop” first, then tap a line.") : T("أوقف الرسم أولًا، ثم اضغط على خط.", "Pause first, then tap a line."));
    return;
  }
  const r = $("canvases").getBoundingClientRect(), px = (e.clientX - r.left) * N / r.width, py = (e.clientY - r.top) * N / r.height;
  const { segs, fit } = job; let best = -1, bd = 14 * N / r.width;
  for (let i = job.done - 1; i >= (job.c0 || 0); i--) {   // (step by step after «امسح الورقة»: only the lines on the paper)
    const s = segs[i]; if (!s[4] || s[4] === ERASE) continue;   // (an eraser line is not a line you can see)
    if (s[11]) { const d = textHit(s, fit, px, py); if (d < bd) { bd = d; best = i; } continue; }   // a written text: anywhere on it
    const ax = X(fit, s[0]), ay = Y(fit, s[1]), bx = X(fit, s[2]), by = Y(fit, s[3]);
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2));
    const d = Math.hypot(px - ax - u * dx, py - ay - u * dy); if (d < bd) { bd = d; best = i; }
  }
  unhighlight();
  if (best < 0) { pick = null; drawTop(); showInfo(T("لا يوجد خط هنا. اضغط على خط مرسوم.", "No line here. Tap a drawn line.")); return; }
  pick = best; drawTop();
  const s = segs[best], el = document.querySelector(`[data-path="${s[5]}"]`);
  if (el) { el.classList.add("hl"); el.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
  const b = blockAt(s[5]);
  const loops = s[6].length ? T(" — في التكرار ", " — in repeat ") + s[6].join(" ← ") : "";
  const what = s[11] ? T("هذه الكتابة كتبها:", "This text was written by:") : T("هذا الخط رسمه:", "This line was drawn by:");
  showInfo(`👉 ${what} «${blockText(b, s[10])}»${loops}${whyText(s[5], s[6], s[10])}`);
});
function unhighlight() { document.querySelectorAll(".blk.hl").forEach(x => x.classList.remove("hl")); }
// a path is block indexes joined by "."; "e" steps into the «وإلا» (else) list of an «if»: "0.1.e.0",
// and "f<k>" into the body of its «وإلا إذا» number k (from 0): "0.1.f0.2"
function blockAt(path) {
  let list = prog, b = null;
  for (const i of path.split(".")) {
    if (i === "e") { list = b && b.alt; continue; }
    if (i[0] === "f") { const f = b && b.elifs && b.elifs[+i.slice(1)]; list = f && f.body; continue; }
    b = list && list[+i]; list = b && b.body;
  }
  return b;
}
function whyText(path, it, env) {                 // why each «if» on the way chose its branch
  const parts = path.split("."), out = []; let list = prog, before = [];
  const says = (o, br) => { const cs = condsOf(o);   // the answer that decided: the «yes» one, or the last «no»
    return br >= 0 ? T(`${subjNow(cs[br], it, env)} ${condText(cs[br], true, env)}`, `${subjNow(cs[br], it, env)} ${condText(cs[br], true, env)}`)
      : cs.map(c => `${subjNow(c, it, env)} ${condText(c, false, env)}`).join(T(" و", " and ")); };
  for (let x = 0; x < parts.length; x++) {
    const i = +parts[x], b = list && list[i]; if (!b) break;
    before.push(...list.slice(0, i).filter(o => o.t === "if"));   // «if» blocks that ran earlier in this lap
    if (b.t === "repeat" || b.t === "loop") before = [];
    if (b.t === "if") {
      const nx = parts[x + 1] || "", br = nx === "e" ? -1 : nx[0] === "f" ? +nx.slice(1) + 1 : 0;
      out.push(says(b, br));
      if (br < 0) { list = b.alt; x++; continue; }
      if (br > 0) { list = b.elifs[br - 1].body; x++; continue; }
    }
    list = b.body;
  }
  const word = br => br === 0 ? T("نفّذ", "then") : br > 0 ? T("وإلا إذا", "else if") : T("وإلا", "else");
  const prev = before.slice(-2).map(o => { const br = branchOf(o, it, env);
    return T(`قبله «إذا»: ${says(o, br)} ← ${word(br)}`, `the «if» before it: ${says(o, br)} → ${word(br)}`); });
  return (out.length ? T(" — لأن ", " — because ") + out.join(T(" و", " and ")) : "") + prev.map(s => " — " + s).join("");
}
const penExtra = (b, env) => (b.w || 1) !== 1 || (b.s && b.s !== "solid") ? T(` · سُمك ${fmt(b.w || 1, env)} · ${STYLES[b.s || "solid"].word[0]}`, ` · size ${fmt(b.w || 1, env)} · ${STYLES[b.s || "solid"].word[1]}`) : "";
// a «=» line in words, as on the page: العمر = (العمر (7) + 3) × 4
const xText = (x, env) => x.map((t, i) => i % 2 ? OPS[t].s : t && typeof t === "object" && Array.isArray(t.p)
  ? (t.neg && t.p.length === 1 && !(t.p[0] && Array.isArray(t.p[0].p)) ? `−${fmt(t.p[0], env)}` : `${t.neg ? "−" : ""}(${xText(t.p, env)})`) : fmt(t, env)).join(" ");
function blockText(b, env) {
  if (!b) return "";
  if (b.t === "shape") return T(`ارسم ${SHAPES[b.shape].ar} بطول ${fmt(b.size, env)}`, `draw ${SHAPES[b.shape].en} size ${fmt(b.size, env)}`);
  if (b.t === "fd") return T(`تقدّم ${fmt(b.n, env)}`, `forward ${fmt(b.n, env)}`);
  if (b.t === "bk") return T(`ارجع ${fmt(b.n, env)}`, `back ${fmt(b.n, env)}`);
  if (b.t === "pen") return (b.p === "up" ? T("ارفع القلم", "pen up") : T("أنزل القلم", "pen down")) + penExtra(b, env);
  if (b.t === "asg") return `${vname("$" + b.v)} = ${xText(xOf(b), env)}`;
  if (b.t === "rnd") return T(`${vname("$" + b.v)} = عدد عشوائي من ${fmt(b.lo, env)} إلى ${fmt(b.hi, env)}`, `${vname("$" + b.v)} = a random number from ${fmt(b.lo, env)} to ${fmt(b.hi, env)}`);
  if (b.t === "wait") return T(`انتظر ${fmt(b.sec, env)} ثانية`, `wait ${fmt(b.sec, env)} s`);
  if (b.t === "clear") return T("امسح الورقة", "clear the paper");
  if (b.t === "brk") return T("اكسر الحلقة", "break the loop");
  if (b.t === "loop") return loopText(b, env);
  if (b.t === "print") return T("اطبع ", "print ") + itemsText(b.items, env);
  if (b.t === "write") return T(`اكتب على الورقة ${itemsText([b.item], env)} بحجم ${fmt(b.size, env)}`, `write on the paper ${itemsText([b.item], env)} size ${fmt(b.size, env)}`)
    + (b.rot === "flat" ? T(" أفقيًّا", ", horizontal") : "");
  return "";
}
// the items of «اطبع» / «اكتب» in words: a text between «», a value by its name (and its value now): «عمري» العمر (9) «سنوات»
const itemsText = (items, env) => items.map(i => i.s != null ? `«${txtOf(i)}»` : fmt(i.n, env)).join(" ");
// the info line of a program that prints but draws nothing (e.g. «جدول الضرب»)
const printOnly = () => T("هذا البرنامج لا يرسم: ما طبعه تجده في «🖥️ الشاشة».", "This program draws nothing: what it printed is on the “🖥️ Screen”.");

// a loop of a new kind in words: «كرّر دائمًا» / «كل 1 ثانية، كرّر» / «كرّر طالما الطول أصغر من 200» / «نفّذ … ثم كرّر طالما …»
function loopText(b, env) {
  const q = () => `${isRef(b.on) ? vname(b.on) : T("اللفة", "the lap")} ${condText(b, true, env)}`;
  if (b.lp === "forever") return T("كرّر دائمًا", "repeat forever");
  if (b.lp === "timer") return T(`كل ${fmt(b.sec, env)} ثانية، كرّر`, `every ${fmt(b.sec, env)} s, repeat`);
  if (b.lp === "while") return T(`كرّر طالما ${q()}`, `repeat while ${q()}`);
  return T(`نفّذ … ثم كرّر طالما ${q()}`, `do … then repeat while ${q()}`);
}
