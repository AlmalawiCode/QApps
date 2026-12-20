/* © 2026 qeuapps.com (Q Apps) — جميع الحقوق محفوظة. All rights reserved. Copying or republishing without permission is not allowed. */
/* step.js — «خطوة بخطوة»: run the program one command at a time.
   Holds: step (the trace and where we are), stepText() (the sentence for one command), stepShow(), stepGo(),
   and the bar's buttons (next = tap or hold, previous, the rest, exit).
   A live program (live.js) steps through its first MAXTRACE commands; «انتظر» is a step that does not really wait, the laps of
   an endless loop are numbered, and ⏩ «ارسم الباقي» goes on live from the step reached.
   Depends on: core, blocks, state, engine, draw, run, live.
   «🖨️ اطبع»: «🖥️ الشاشة» shows the lines printed up to this step (going back shows it as it was), the new line lit.
   Change here: the words shown for each kind of command -> stepText() (the new loops: loopStepText()). */
"use strict";

/* ---------------- step by step ---------------- */
let step = null;                                   // { trace, i }
function stepEnd() {
  if (!step) return;
  if (job) { job.stepAt = step.i + 1; job.outAt = step.trace[step.i] ? step.trace[step.i].o : null; }   // ▶ after closing step by step: a live program goes on from here; «🖥️ الشاشة» stays as at this step
  step = null; $("stepbar").hidden = true; unhighlight();
  if (job) { job.pose = null; job.cur = null; drawTop(); }
}
function loopsText(it, ns) {
  if (!it.length) return "";
  const nm = d => it.length === 1 ? T("اللفة", "Lap") : d === 0 ? T("الخارجية", "Outer") : d === it.length - 1 ? T("الداخلية", "Inner") : T("الوسطى", "Middle");
  return it.map((k, d) => ns[d] == null ? `${nm(d)} ${k}` : `${nm(d)} ${k} ${T("من", "of")} ${ns[d]}`).join(" · ");   // an endless loop: no «of N»
}
function stepText(e) {
  const b = e.b;
  const env = e.env, ns = e.ns[e.ns.length - 1];
  if (e.kind === "brk") return T("⛔ اكسر الحلقة<small>نخرج من الحلقة الآن، ولا نكمل لفّاتها. البرنامج يكمل بالسطر الذي بعدها.</small>",
    "⛔ Break the loop<small>We leave the loop now, with no more laps. The program goes on with the line after it.</small>");
  if (b.t === "loop" || e.kind === "wait" || e.kind === "clear") return loopStepText(e);
  if (e.kind === "lap") return T(`كرّر: بداية اللفة ${e.it[e.it.length - 1]} من ${ns}`, `Repeat: lap ${e.it[e.it.length - 1]} of ${ns} starts`);
  if (e.kind === "if") {                           // every question asked, top to bottom, until the first «yes»
    const cs = condsOf(b), last = e.br < 0 ? cs.length - 1 : e.br;
    return cs.slice(0, last + 1).map((c, i) => {
      const t = TESTS[c.k], n = t.num ? " " + fmt(c.n, env) : "", yes = i === e.br;
      const q = T(`${i ? "وإلا إذا" : "إذا"}: هل ${subjNow(c, e.it, env)} ${testWord(c)}${n}؟ `, `${i ? "Else if" : "If"}: is ${subjNow(c, e.it, env)} ${t.en}${n}? `);
      return q + (yes ? T("نعم ← نفّذ", "Yes → then") : i < last ? T("لا.", "No.") : T("لا ← وإلا", "No → else"));
    }).join(" ");
  }
  if (e.kind === "err") return "⚠ " + esc(e.msg);
  // the child's own text: always through esc() (the step chip is HTML)
  if (e.kind === "print") return T(`اطبع: <bdi>${esc(e.line)}</bdi><small>يظهر سطرًا في «🖥️ الشاشة».</small>`, `Print: <bdi>${esc(e.line)}</bdi><small>It shows as a line on the “🖥️ Screen”.</small>`);
  if (e.kind === "write") return T(`اكتب على الورقة: <bdi>${esc(e.line)}</bdi><small>في مكان السلحفاة وبلون القلم. السلحفاة لا تتحرّك.</small>`, `Write on the paper: <bdi>${esc(e.line)}</bdi><small>At the turtle, in the pen colour. The turtle does not move.</small>`);
  if (e.kind === "asg") {                          // «العمر = العمر + 1 ← 5 + 1 ← 6 ← العمر الآن 6»: the values put in, then one operation at a time
    const nmv = vname("$" + b.v), ar = T(" ← ", " → "), x = xOf(b), st = e.steps || [];
    let refs = false; xVals(x, t => { if (isRef(t)) refs = true; });
    const mid = st.slice(refs ? 0 : 1, -1);        // the first line is the block itself when it has no variables; the last is «الآن»
    const calc = mid.length ? ar + mid.map(esc).join(ar) : "";
    return esc(blockText(b)) + calc + ar + esc(T(`${nmv} الآن ${shownV(env[b.v])}`, `${nmv} is now ${shownV(env[b.v])}`));   // «الآن», not «صار»: right for every name (owner, 18 Dec 2026)
  }
  if (e.kind === "rnd") {                          // «الطول = عدد عشوائي من 1 إلى 100 ← الكمبيوتر اختار 37 ← الطول الآن 37»
    const nmv = vname("$" + b.v), ar = T(" ← ", " → ");
    return esc(blockText(b, env)) + ar + T(`الكمبيوتر اختار ${shownV(env[b.v])} 🎲`, `the computer picked ${shownV(env[b.v])} 🎲`) + ar + esc(T(`${nmv} الآن ${shownV(env[b.v])}`, `${nmv} is now ${shownV(env[b.v])}`)) +
      T("<small>داخل «كرّر» يختار عددًا جديدًا في كل لفة.</small>", "<small>Inside «Repeat» it picks a new number on every lap.</small>");
  }
  if (e.kind === "turn") return T(`استدر ${b.dir === "l" ? "يسارًا" : "يمينًا"} ${fmt(b.deg, env)} درجة`, `Turn ${b.dir === "l" ? "left" : "right"} ${fmt(b.deg, env)}°`);
  if (e.kind === "pen") return b.p === "up"
    ? T(`ارفع القلم${penExtra(b, env)}<small>السلحفاة تمشي بعده بلا رسم، حتى «أنزل القلم».</small>`, `Pen up${penExtra(b, env)}<small>The turtle moves without drawing until «pen down».</small>`)
    : T(`أنزل القلم${penExtra(b, env)}<small>السلحفاة ترسم من جديد وهي تمشي.</small>`, `Pen down${penExtra(b, env)}<small>The turtle draws again as it moves.</small>`);
  if (e.kind === "color") return b.c === "random"
    ? T(`غيّر اللون: ${COLORS[b.c].ar}<small>الكمبيوتر يختار لونًا واحدًا الآن. داخل «كرّر» يختار لونًا جديدًا في كل لفة.</small>`, `Change colour: ${COLORS[b.c].en}<small>The computer picks one colour now. Inside «repeat» it picks a new one every lap.</small>`)
    : T(`غيّر اللون: ${colName(b.c)}<small>يظهر في ما يُرسم بعده، لا في ما رُسم قبله.</small>`, `Change colour: ${colName(b.c)}<small>It shows on what is drawn next, not on what was drawn before.</small>`);
  return blockText(b, env);
}
// «ثانية واحدة / ثانيتين / 3 ثوانٍ / 15 ثانية / 0.5 ثانية»
const secWords = n => T(n === 1 ? "ثانية واحدة" : n === 2 ? "ثانيتين" : Number.isInteger(n) && n >= 3 && n <= 10 ? `${n} ثوانٍ` : `${nf(n)} ثانية`, n === 1 ? "1 second" : `${nf(n)} seconds`);
// the steps of the new loops, «انتظر» and «امسح الورقة»
function loopStepText(e) {
  const b = e.b, env = e.env, lap = e.it[e.it.length - 1];
  const ask = () => { const t = TESTS[b.k], n = t.num ? " " + fmt(b.n, env) : "";
    return T(`هل ${subjNow(b, e.it, env)} ${testWord(b)}${n}؟ `, `is ${subjNow(b, e.it, env)} ${t.en}${n}? `); };
  const noWait = T("<small>في «خطوة بخطوة» لا تنتظر حقًّا.</small>", "<small>In step by step it does not really wait.</small>");
  if (e.kind === "wait") return T(`تنتظر السلحفاة ${secWords(e.sec)}`, `The turtle waits ${secWords(e.sec)}`) + noWait;
  if (e.kind === "tick") return T(`⏱ تنتظر السلحفاة ${secWords(e.sec)}، ثم لفّة جديدة`, `⏱ The turtle waits ${secWords(e.sec)}, then a new lap`) + noWait;
  if (e.kind === "clear") return T("امسح الورقة<small>ورقة نظيفة، والسلحفاة في الوسط متّجهة إلى الأعلى. اللون والقلم والمتغيّرات كما هي.</small>",
    "Clear the paper<small>A clean paper; the turtle is back in the middle, facing up. Colour, pen and variables stay.</small>");
  if (e.kind === "while") return T("كرّر طالما: ", "Repeat while: ") + ask() + (e.yes ? T(`نعم ← اللفة ${e.lap}`, `Yes → lap ${e.lap}`) : T("لا ← انتهى التكرار", "No → the loop ends"));
  if (e.kind === "dowhile") return T("ثم كرّر طالما: ", "Then repeat while: ") + ask() + (e.yes ? T("نعم ← لفّة أخرى", "Yes → another lap") : T("لا ← انتهى التكرار", "No → the loop ends"));
  if (b.lp === "forever") return T(`كرّر دائمًا: بداية اللفة ${lap}`, `Repeat forever: lap ${lap} starts`);
  if (b.lp === "timer") return T(`⏱ كل ${secWords(secOf(valIn(b.sec, env)))}: بداية اللفة ${lap}`, `⏱ Every ${secWords(secOf(valIn(b.sec, env)))}: lap ${lap} starts`);
  return T(`نفّذ: بداية اللفة ${lap}<small>«نفّذ» يعمل أولًا، ثم يسأل في آخره.</small>`, `Do: lap ${lap} starts<small>“Do” runs first, and asks at its end.</small>`);
}
function stepShow() {
  const e = step.trace[step.i], c0 = e.c0 || 0;
  // forward: only the new lines; back, or after «امسح الورقة»: the paper again from where it starts
  if (e.s1 < job.done || c0 !== (job.c0 || 0)) { clearInk(); drawSegs(c0, e.s1); } else drawSegs(job.done, e.s1);
  job.done = e.s1; job.frac = 0; job.c0 = c0;
  job.pose = { x: e.x, y: e.y, h: e.h }; job.cur = [e.s0, e.s1]; pick = null; drawTop();
  $("stepN").textContent = T(`الخطوة ${step.i + 1} من ${step.trace.length}${step.trace.cut ? "+" : ""}`, `Step ${step.i + 1} of ${step.trace.length}${step.trace.cut ? "+" : ""}`);
  $("stepLoops").textContent = loopsText(e.it, e.ns);
  $("stepChip").className = "stepchip " + e.kind; $("stepChip").innerHTML = stepText(e) +   // 🎲 in a number box: the number it gave this time
    (e.rv && e.kind !== "rnd" ? T(`<small>🎲 الكمبيوتر اختار هذه المرة: ${e.rv.join("، ")}</small>`, `<small>🎲 The computer picked this time: ${e.rv.join(", ")}</small>`) : "");   // texts are ours (names, numbers)
  // «لون القلم الآن»: the pen after this step (it changes before anything is drawn with it)
  const named = Object.values(COLORS).find(c => c.v === e.pen), pen = $("stepPen");
  pen.innerHTML = `${T("لون القلم الآن:", "Pen colour now:")} <i style="background:${swatchBg(e.pen)}"></i>` +
    (named ? T(named.ar, named.en) + (e.rnd ? T(" · اختاره الكمبيوتر 🎲", " · picked at random 🎲") : "") : e.rnd ? T("اختاره الكمبيوتر 🎲", "picked at random 🎲") : T("لون من اختيارك", "your own colour")) + (e.up ? T(" · ✋ القلم مرفوع", " · ✋ pen up") : "");
  pen.classList.remove("changed");
  if (e.kind === "color") { void pen.offsetWidth; pen.classList.add("changed"); }
  showVars(e.env, e.kind === "asg" || e.kind === "rnd" ? e.b.v : null);   // the variables now, in the «📦» panel
  showOut();                                           // «🖥️ الشاشة» as it was at this step
  $("stepPrev").disabled = step.i === 0;
  unhighlight();
  const el = document.querySelector(`#prog [data-path="${e.path}"]`);
  if (el) { el.classList.add("hl"); if (!PHONE.matches) el.scrollIntoView({ block: "nearest" }); }
}
$("step").onclick = () => {
  const b = $("step"); if (b.disabled || runState === "busy") return;
  b.disabled = true; const html0 = b.innerHTML; b.innerHTML = `<span class="spin"></span><span class="lbl">${T("يجهّز…", "Preparing…")}</span>`;
  setTimeout(() => {                               // let the spinner paint before the work
    try {
      stepEnd(); if (job && job.live) liveStop(true); showInfo(""); unhighlight();
      const key = JSON.stringify([prog, vars]), seed = job && job.key === key ? job.seed : newSeed();   // same program: same colours
      const trace = [], c = compile(prog, trace, seed);
      if (!trace.length) { showInfo(T("البرنامج فارغ: أضف أمرًا أولًا.", "The program is empty: add a command first."), true); return; }
      const fit = isLive(prog) ? liveFit(prog, seed) : fitOf(c.segs);   // the same zoom as the live run
      job = { segs: c.segs, over: c.over, end: c.end, env: c.env, err: c.err, errPath: c.errPath, need: c.need, why: c.why, fit, done: 0, paused: true, seed, key, out: c.out }; clearInk();
      step = { trace, i: 0 }; $("stepbar").hidden = false; setRun("resume"); stepShow();
      // keep the drawing and the step bar in view together (phone: drawing on top, bar right under it)
    } finally { b.disabled = false; b.innerHTML = html0; }
  }, 30);
};
function stepGo(d) {
  if (!step) return false;
  const i = step.i + d;
  if (i < 0) return false;
  if (i >= step.trace.length) {
    if (step.trace.cut) { toast(T("خطوات كثيرة: اضغط «ارسم الباقي»", "Too many steps: press “Draw the rest”")); return false; }
    stepEnd(); job.outAt = null; drawSegs(job.done, job.segs.length); job.done = job.segs.length; job.frac = 0; drawTop(); setRun("again"); showVars(job.env); showOut();
    if (job.err) { showInfo(job.err, true); needFix(job.need); markErr(job.errPath); } else showInfo(T("✓ انتهى البرنامج.", "✓ The program has finished.") + (job.why ? " " + job.why : "")); return false;
  }
  step.i = i; stepShow(); return true;
}
$("stepPrev").onclick = () => stepGo(-1);
$("stepExit").onclick = () => { stepEnd(); showInfo(T(runState === "resume" ? "الرسم متوقّف. اضغط ▶ لتكمله، أو اضغط على خط لتعرف من رسمه." : "اضغط على خط لتعرف من رسمه.", runState === "resume" ? "Paused. Press ▶ to finish it, or tap a line to see what drew it." : "Tap a line to see what drew it.")); }   // name the icon the button really shows (18 Dec 2026);
$("stepRest").onclick = () => {
  if (step && job && isLive(prog)) { resumeJob(); return; }   // a live program: the rest runs live, with real waits
  stepEnd(); if (!job) return; job.outAt = null; job.paused = false; setRun("pause"); requestAnimationFrame(tick);
};
// «الخطوة التالية»: tap = one step; hold = keeps stepping
let stepHold = null, stepHeld = false;
$("stepNext").addEventListener("pointerdown", () => {
  stepHeld = false; clearTimeout(stepHold); let n = 0;
  const go = () => { stepHeld = true; if (!stepGo(1)) return; n++; stepHold = setTimeout(go, n > 10 ? 60 : 160); };
  stepHold = setTimeout(go, 450);
});
["pointerup", "pointercancel", "pointerleave"].forEach(ev => $("stepNext").addEventListener(ev, () => clearTimeout(stepHold)));
$("stepNext").addEventListener("click", () => { if (stepHeld) { stepHeld = false; return; } stepGo(1); });
$("stepNext").addEventListener("contextmenu", e => e.preventDefault());
