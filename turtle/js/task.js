/* © 2026 qeuapps.com (Q Apps) — جميع الحقوق محفوظة. All rights reserved. Copying or republishing without permission is not allowed. */
/* task.js — «سلّم الحل»: the task mode (/turtle/?task=seed-05-2) and the link to one example (/turtle/?ex=N).
   Holds: TASK (the task now open, or null), linkStart() (called by main.js at start-up: ?task= / ?ex=),
   the banner above the paper (title, request, «✅ سلّم الحل», «↩ إلى الدرس», the answer), the target drawn faintly
   UNDER the drawing (the ghost canvas: taskGhost(); taskBox() widens the zoom so target and drawing both fit),
   taskJudge() (the automatic check: the program's rules + its drawing compared with the target's drawing),
   the hand-in (a spinner from the first tap), the marks on the paper (red = missing, orange = extra, purple = colour),
   and the solved list: localStorage "qapps-learn-tasks" = JSON array of task ids (nothing is sent anywhere;
   the lesson pages read the same key to show ✓).
   The comparison: only pen-down ink (and written texts); points every few steps along each line; the drawings are
   lined up by their boxes (so the start point, the order, the direction of each line and of each turn do not matter);
   every target point must have student ink near it (else «missing»), and every student point target ink (else «extra»).
   Depends on: core, blocks, examples, state, engine (compile), draw (N, fitBox, segsBox, clearInk, drawSegs, drawTop,
   paintText, X, Y), live (liveStop), run (setRun, start, unhighlight), step (stepEnd), vars (showVars), screen (showOut),
   gallery (exProg), share (saveHash), tasks.js (TASKS).
   Called from: main.js (linkStart), draw.js (taskBox() in fitOf, taskGhost() in clearInk), live.js (taskBox() in liveFit),
   run.js (taskHint() for an empty program), page.js (fitStage() places #taskBar).
   Change here: how strict the check is -> TOL; the names of the blocks in the answers -> KNAME; the answers -> taskJudge(). */
"use strict";

const SOLVED_KEY = "qapps-learn-tasks";
// tolerance: a point counts as drawn when ink is within rel × the target's diagonal steps (at least min, at most max);
// points are taken every (diagonal / step) steps; up to `slack` of the points may miss (rounding at line ends)
const TOL = { rel: 0.02, min: 3, max: 8, step: 160, slack: 0.005, colour: 0.02, seed: 7 };
const KNAME = { fd: ["تقدّم", "Forward"], bk: ["ارجع", "Back"], turn: ["استدر", "Turn"], shape: ["ارسم شكلًا", "Draw a shape"],
  repeat: ["كرّر", "Repeat"], color: ["لون", "Colour"], pen: ["القلم", "Pen"], if: ["إذا", "If"], asg: ["=", "="], rnd: ["عدد عشوائي", "Random number"],
  forever: ["كرّر دائمًا", "Repeat forever"], timer: ["كل N ثانية", "Every N seconds"], while: ["كرّر طالما", "Repeat while"],
  do: ["نفّذ ثم كرّر طالما", "Do, then repeat while"], wait: ["انتظر", "Wait"], clear: ["امسح الورقة", "Clear the paper"],
  print: ["اطبع", "Print"], write: ["اكتب على الورقة", "Write on the paper"] };
let TASK = null, TASKSEGS = [], TASKBOX = null;   // the open task, the target's segments, its box [l, t, r, b]
let ghostCtx = null, marksCtx = null;

/* ---------------- the solved list (this device only) ---------------- */
function solvedList() {
  try { const a = JSON.parse(localStorage.getItem(SOLVED_KEY) || "[]"); return Array.isArray(a) ? a.filter(x => typeof x === "string") : []; }
  catch (e) { return []; }
}
function markSolved(id) { const a = solvedList(); if (!a.includes(id)) a.push(id); try { localStorage.setItem(SOLVED_KEY, JSON.stringify(a)); } catch (e) {} }

/* ---------------- start-up: ?task= and ?ex= ---------------- */
const copy = o => JSON.parse(JSON.stringify(o));
const both = (ar, en) => `<span data-ar>${esc(ar)}</span><span data-en>${esc(en)}</span>`;   // both languages: the page's CSS shows one
// main.js: has = a program came from the link (#p=…). Returns true when it set the program.
function linkStart(has) {
  const q = new URLSearchParams(location.search), id = q.get("task"), ex = q.get("ex");
  if (id !== null) {
    const t = typeof TASKS === "object" && Object.prototype.hasOwnProperty.call(TASKS, id) ? TASKS[id] : null;
    if (!t) { taskBanner(null, id); return false; }                                // unknown task: a friendly note, the normal lab
    openTask(t);
    if (!has) { prog = copy(t.start || []); vars = exVars({ v: t.vars }); chosen = null; }
    return true;
  }
  if (ex !== null && /^\d{1,3}$/.test(ex) && +ex < EXAMPLES.length && !has) {     // the lesson's «جرّبه بنفسك»: example N, as if chosen
    chosen = +ex; prog = exProg(EXAMPLES[chosen]); vars = exVars(EXAMPLES[chosen]); return true;
  }
  return false;
}
function openTask(t) {
  TASK = t;
  const c = compile(t.target, null, TOL.seed, exVars({ v: t.vars }));
  TASKSEGS = c.segs; TASKBOX = c.segs.length ? segsBox(c.segs) : null;
  const cv = $("canvases"), mk = (id, before) => { const e = document.createElement("canvas"); e.id = id; e.width = e.height = N; cv.insertBefore(e, before); return e.getContext("2d"); };
  ghostCtx = mk("ghost", $("ink")); marksCtx = mk("marks", $("top").nextSibling);
  taskBanner(t);
}
// the banner above the paper (computers and phones; on a phone held sideways fitStage() moves it beside the paper)
function taskBanner(t, badId) {
  const bar = document.createElement("section"); bar.className = "taskbar"; bar.id = "taskBar";
  if (!t) {
    bar.classList.add("unknown");
    bar.innerHTML = `<p class="task-ask">🤔 ${both(`لم نجد التمرين «${String(badId).slice(0, 40)}». هذه صفحة الرسم العادية: ارسم ما تحب!`,
      `We could not find the task “${String(badId).slice(0, 40)}”. This is the normal drawing page: draw anything you like!`)}</p>`;
  } else {
    const ee = String(t.ep).padStart(2, "0"), done = solvedList().includes(t.id);
    bar.innerHTML = `<div class="thead"><span class="tk${t.k === 3 ? " ch" : ""}">${t.k === 3 ? "🏆 " + both("تحدٍّ", "Challenge") : "✏️ " + both("ارسم", "Draw this")}</span>
      <b class="tt">${both(t.title[1], t.title[0])}</b><span class="tdone"${done ? "" : " hidden"}>✓ ${both("حللته", "Solved")}</span></div>
      <p class="task-ask">${both(t.ask[1], t.ask[0])}</p>
      <div class="tacts"><button class="btn primary" id="handIn" type="button">${handInLabel()}</button>
        <a class="small tback" href="/learn/programming/seed/ep-${ee}/">${both("↩ إلى الدرس", "↩ Back to the lesson")}</a>
        <span class="tleg"><i></i>${both("الرسمة الباهتة هي المطلوبة", "The faint drawing is the goal")}</span></div>
      <p class="tfb" id="taskFb" role="status" aria-live="polite"></p>`;
  }
  const st = document.querySelector(".stagecard"); st.insertBefore(bar, $("canvases"));
  if (t) { $("handIn").onclick = handInClick; $("blank").addEventListener("click", taskRestart); }
}
const handInLabel = () => `<span class="ic">✅</span><span class="tl">${both("سلّم الحل", "Hand in")}</span>`;
// «ابدأ من الصفر» in a task: back to the task's own start (empty, or its «start» blocks), the target still shown
function taskRestart() { prog = copy(TASK.start || []); vars = exVars({ v: TASK.vars }); render(); saveHash(); setFb(""); start(); }
const taskHint = () => T("ابنِ برنامجًا يرسم مثل الرسمة الباهتة، ثم اضغط «✅ سلّم الحل».", "Build a program that draws like the faint drawing, then press “✅ Hand in”.");

/* ---------------- the zoom and the ghost ---------------- */
function taskBox() { return TASKBOX; }                    // draw.js fitOf() and live.js liveFit() widen the zoom to it
function taskGhost() {                                    // called by clearInk(): the target, faint, in the zoom of the drawing
  if (!ghostCtx) return;
  const g = ghostCtx; g.clearRect(0, 0, N, N); marksCtx.clearRect(0, 0, N, N);
  const f = (job && job.fit) || fitOf([]), coloured = colourRule(TASK) && !hasRandom(TASK.target), groups = new Map();
  for (const s of TASKSEGS) {
    if (!s[4] || s[4] === ERASE) continue;
    if (s[11]) { paintText(g, s, f, .3); continue; }
    const c = coloured ? s[4] : "#8a94a6"; if (!groups.has(c)) groups.set(c, []); groups.get(c).push(s);
  }
  g.save(); g.lineCap = g.lineJoin = "round"; g.lineWidth = 9; g.globalAlpha = coloured ? .3 : .38;
  for (const [c, list] of groups) {                       // one path per colour: crossings do not get darker
    g.strokeStyle = c; g.beginPath();
    for (const s of list) { g.moveTo(X(f, s[0]), Y(f, s[1])); g.lineTo(X(f, s[2]), Y(f, s[3])); }
    g.stroke();
  }
  g.restore();
}
const colourRule = t => !!(t && t.rules && t.rules.colours);
const hasRandom = list => someBlock(list, b => b.t === "color" && b.c === "random");

/* ---------------- the check ---------------- */
const kindOf = b => b.t === "loop" ? b.lp : b.t;
function countKinds(list, m = new Map()) { for (const b of list) { m.set(kindOf(b), (m.get(kindOf(b)) || 0) + 1); kidsOf(b).forEach(l => countKinds(l, m)); } return m; }
function loopDepth(list) {                                 // 1 = a loop, 2 = a loop inside a loop …
  let d = 0;
  for (const b of list) { const own = b.t === "repeat" || b.t === "loop" ? 1 : 0; d = Math.max(d, own + Math.max(0, ...kidsOf(b).map(loopDepth))); }
  return d;
}
const colourWords = c => COLORS[c] ? [COLORS[c].ar, COLORS[c].en] : [c, c];
// ink of a drawing: lines (pen down, length > 0) and written texts
function inkOf(segs) {
  const lines = [], texts = [];
  for (const s of segs) {
    if (!s[4] || s[4] === ERASE) continue;
    if (s[11]) texts.push({ s: String(s[11].s).trim(), x: s[0], y: s[1], c: s[4] });
    else if (s[0] !== s[2] || s[1] !== s[3]) lines.push([s[0], s[1], s[2], s[3], s[4]]);
  }
  return { lines, texts };
}
function inkBox(k) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const l of k.lines) { a = Math.min(a, l[0], l[2]); b = Math.min(b, l[1], l[3]); c = Math.max(c, l[0], l[2]); d = Math.max(d, l[1], l[3]); }
  for (const t of k.texts) { a = Math.min(a, t.x); b = Math.min(b, t.y); c = Math.max(c, t.x); d = Math.max(d, t.y); }
  return [a, b, c, d];
}
function samplesOf(lines, step) {                          // points every `step` along each line (both ends included)
  const out = [];
  for (const l of lines) {
    const n = Math.max(1, Math.ceil(Math.hypot(l[2] - l[0], l[3] - l[1]) / step));
    for (let i = 0; i <= n; i++) out.push([l[0] + (l[2] - l[0]) * i / n, l[1] + (l[3] - l[1]) * i / n, l[4]]);
  }
  return out;
}
function gridOf(lines, cell, tol) {                        // which lines pass near each square of the paper
  const m = new Map();
  lines.forEach((l, i) => {
    const x0 = Math.floor((Math.min(l[0], l[2]) - tol) / cell), x1 = Math.floor((Math.max(l[0], l[2]) + tol) / cell);
    const y0 = Math.floor((Math.min(l[1], l[3]) - tol) / cell), y1 = Math.floor((Math.max(l[1], l[3]) + tol) / cell);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { const k = x + "," + y; if (!m.has(k)) m.set(k, []); m.get(k).push(i); }
  });
  return { m, cell, lines };
}
function segDist(px, py, l) {
  const dx = l[2] - l[0], dy = l[3] - l[1], L2 = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((px - l[0]) * dx + (py - l[1]) * dy) / L2));
  return Math.hypot(px - l[0] - u * dx, py - l[1] - u * dy);
}
const rgbOf = h => { const n = parseInt(String(h).slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const sameColour = (a, b) => { if (a === b) return true; const x = rgbOf(a), y = rgbOf(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) < 90; };
function near(G, x, y, tol, col) {                         // is there ink (of this colour, when col is given) within tol of (x, y)?
  const ids = G.m.get(Math.floor(x / G.cell) + "," + Math.floor(y / G.cell)); if (!ids) return false;
  for (const i of ids) { const l = G.lines[i]; if ((!col || sameColour(col, l[4])) && segDist(x, y, l) <= tol) return true; }
  return false;
}
// a few places for the marks (at most 12), spread over the whole drawing: each new mark is the point farthest from the
// marks already chosen, until every point is within r of a mark
function clusters(pts, r) {
  if (!pts.length) return [];
  const out = [pts[0]], d = pts.map(p => Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]));
  while (out.length < 12) {
    let k = 0; for (let i = 1; i < d.length; i++) if (d[i] > d[k]) k = i;
    if (d[k] < r) break;
    const q = pts[k]; out.push(q); pts.forEach((p, i) => { d[i] = Math.min(d[i], Math.hypot(p[0] - q[0], p[1] - q[1])); });
  }
  return out;
}
const say = (ar, en) => ({ ar, en });
/* taskJudge(task, program, variables): the whole check, without touching the page.
   Returns { ok, why, msg: { ar, en }, c (the student's run), miss, extra, col (mark places, in the student's steps) }.
   why: "empty" "live" "error" "over" "out" "nothing" "missing" "extra" "both" "colour" "use" "forbid" "maxBlocks"
        "minCount" "nest" "colours" "ok" */
function taskJudge(t, p, vs) {
  const rules = t.rules || {}, res = { ok: false, why: "", msg: null, c: null, miss: [], extra: [], col: [] };
  const fail = (why, msg) => Object.assign(res, { why, msg });
  if (!p.length) return fail("empty", say("برنامجك فارغ. أضف أوامر ترسم مثل الرسمة الباهتة.", "Your program is empty. Add commands that draw like the faint drawing."));
  if (isLive(p) && !rules.live) return fail("live", say("هذا التمرين يحتاج برنامجًا ينتهي وحده: لا تستعمل «كرّر دائمًا» ولا «انتظر» هنا.",
    "This task needs a program that ends by itself: do not use “repeat forever” or “wait” here."));
  const c = res.c = compile(p, null, TOL.seed, vs);
  if (c.err) return fail("error", say(c.err, c.err));
  if (c.over) return fail("over", say(overText(), overText()));
  if (rules.out) {                                         // printed lines, only when the task asks for them
    const want = rules.out.map(x => Array.isArray(x) ? x[L === "ar" ? 1 : 0] : String(x)), got = c.out.lines.map(l => l.s.trim());
    if (want.length !== got.length || want.some((w, i) => w.trim() !== got[i]))
      return fail("out", say("ما طبعه برنامجك في «🖥️ الشاشة» مختلف عن المطلوب.", "What your program printed on the “🖥️ Screen” is not what the task asks for."));
  }
  const tk = inkOf(targetSegs(t)), sk0 = inkOf(c.segs);
  if (tk.lines.length || tk.texts.length) {
    if (!sk0.lines.length && !sk0.texts.length) return fail("nothing", say("برنامجك لم يرسم شيئًا بعد. هل القلم مرفوع؟", "Your program has not drawn anything yet. Is the pen up?"));
    const TB = inkBox(tk), diag = Math.hypot(TB[2] - TB[0], TB[3] - TB[1]) || 1;
    const tol = Math.min(TOL.max, Math.max(TOL.min, TOL.rel * diag)), step = Math.max(1, diag / TOL.step), cell = Math.max(tol * 2, diag / 25);
    const tS = samplesOf(tk.lines, step), tG = gridOf(tk.lines, cell, tol);
    // the student's drawing, and its mirror image (left <-> right: the same shape drawn turning left instead of right),
    // unless the task says the side matters (rules.mirror === false, e.g. the letter L)
    let best = null;
    for (const flip of rules.mirror === false ? [1] : [1, -1]) {
      if (best && best.score === 0) break;
      const sk = flip === 1 ? sk0 : { lines: sk0.lines.map(l => [-l[0], l[1], -l[2], l[3], l[4]]), texts: sk0.texts.map(x => Object.assign({}, x, { x: -x.x })) };
      const SB = inkBox(sk), sS = samplesOf(sk.lines, step), sG = gridOf(sk.lines, cell, tol);
      // line up the two drawings: centres of the boxes, or one of their edges (when one side has an extra line), or the start
      const xs = [(TB[0] + TB[2]) / 2 - (SB[0] + SB[2]) / 2, TB[0] - SB[0], TB[2] - SB[2], 0];
      const ys = [(TB[1] + TB[3]) / 2 - (SB[1] + SB[3]) / 2, TB[1] - SB[1], TB[3] - SB[3], 0];
      for (const dx of xs) for (const dy of ys) {
        if (best && best.score === 0) break;
        const miss = tS.filter(q => !near(sG, q[0] - dx, q[1] - dy, tol)), extra = sS.filter(q => !near(tG, q[0] + dx, q[1] + dy, tol));
        const tm = tk.texts.filter(a => !sk.texts.some(b => b.s === a.s && Math.hypot(b.x + dx - a.x, b.y + dy - a.y) <= tol * 4));
        const te = sk.texts.filter(b => !tk.texts.some(a => b.s === a.s && Math.hypot(b.x + dx - a.x, b.y + dy - a.y) <= tol * 4));
        const score = miss.length / (tS.length || 1) + extra.length / (sS.length || 1) + tm.length + te.length;
        if (!best || score < best.score) best = { flip, sk, SB, sS, sG, dx, dy, miss, extra, tm, te, score };
      }
    }
    const { dx, dy, flip, SB } = best, r = Math.max(tol * 3, diag / 7), own = q => [flip * q[0], q[1]];   // own: back to the student's own steps
    const missN = best.miss.length > Math.floor(TOL.slack * tS.length) || best.tm.length, extraN = best.extra.length > Math.floor(TOL.slack * best.sS.length) || best.te.length;
    if (missN || extraN) {
      res.miss = missN ? clusters(best.miss.map(q => own([q[0] - dx, q[1] - dy])).concat(best.tm.map(a => own([a.x - dx, a.y - dy]))), r) : [];
      res.extra = extraN ? clusters(best.extra.map(own).concat(best.te.map(b => own([b.x, b.y]))), r) : [];
      const tw = Math.max(TB[2] - TB[0], TB[3] - TB[1]), sw = Math.max(SB[2] - SB[0], SB[3] - SB[1]), k = sw / (tw || 1);
      // the size note only when the drawing is the right shape at the wrong size: scaled by 1/k, it matches
      const sameShape = () => {
        const z = 1 / k, sl = best.sk.lines.map(l => [l[0] * z, l[1] * z, l[2] * z, l[3] * z, l[4]]), gx = (TB[0] + TB[2] - z * (SB[0] + SB[2])) / 2, gy = (TB[1] + TB[3] - z * (SB[1] + SB[3])) / 2;
        const g2 = gridOf(sl, cell, tol), s2 = samplesOf(sl, step);
        return tS.filter(q => !near(g2, q[0] - gx, q[1] - gy, tol)).length <= Math.max(2, 0.02 * tS.length) && s2.filter(q => !near(tG, q[0] + gx, q[1] + gy, tol)).length <= Math.max(2, 0.02 * s2.length);
      };
      const size = !(missN && extraN) || (k <= 1.12 && k >= 0.88) || !sameShape() ? say("", "") : k > 1.12 ?
        say(" رسمتك أكبر من المطلوب: راجع الأطوال.", " Your drawing is bigger than the goal: check the lengths.")
        : k < 0.88 ? say(" رسمتك أصغر من المطلوب: راجع الأطوال.", " Your drawing is smaller than the goal: check the lengths.") : say("", "");
      if (missN && extraN) return fail("both", say("ينقص جزء (الدوائر الحمراء)، وفي رسمتك خطوط زائدة (الدوائر البرتقالية)." + size.ar,
        "A part is missing (red circles) and there are extra lines (orange circles)." + size.en));
      if (missN) return fail("missing", say("ينقص جزء من الرسمة: انظر الدوائر الحمراء." + size.ar, "A part of the drawing is missing: look at the red circles." + size.en));
      return fail("extra", say("في رسمتك خطوط زائدة: انظر الدوائر البرتقالية." + size.ar, "Your drawing has extra lines: look at the orange circles." + size.en));
    }
    if (colourRule(t) && !hasRandom(t.target)) {             // the colours, only when the task asks for them: ink of the same
      const tolC = Math.min(tol, Math.max(1.5, tol / 4));     // colour must lie (almost) on each point of the target
      const bad = tS.filter(q => !near(best.sG, q[0] - dx, q[1] - dy, tolC, q[2]));
      if (bad.length > Math.floor(TOL.colour * tS.length)) {
        res.col = clusters(bad.map(q => own([q[0] - dx, q[1] - dy])), r);
        return fail("colour", say("الشكل صحيح 👍 لكن اللون مختلف في الدوائر البنفسجية. انظر ألوان الرسمة الباهتة.",
          "The shape is right 👍 but the colour is different in the purple circles. Look at the colours of the faint drawing."));
      }
    }
  }
  // the rules about the program itself
  const kinds = countKinds(p), n = [...kinds.values()].reduce((a, b) => a + b, 0), kn = k => KNAME[k] || [k, k];
  const good = say("الرسمة صحيحة 👍 ", "The drawing is right 👍 ");
  for (const k of rules.use || []) if (!kinds.has(k)) return fail("use", say(`${good.ar}لكن استعمل «${kn(k)[0]}» في برنامجك.`, `${good.en}but use “${kn(k)[1]}” in your program.`));
  for (const k of rules.forbid || []) if (kinds.has(k)) return fail("forbid", say(`${good.ar}لكن هذا التمرين بلا «${kn(k)[0]}»: ارسمها بالأوامر التي تعلّمتها.`,
    `${good.en}but this task is without “${kn(k)[1]}”: draw it with the commands you learned.`));
  if (rules.maxBlocks && n > rules.maxBlocks) return fail("maxBlocks", say(`${good.ar}لكن برنامجك فيه ${n} أوامر. حاول بـ ${rules.maxBlocks} أوامر أو أقل.`,
    `${good.en}but your program has ${n} commands. Try with ${rules.maxBlocks} or fewer.`));
  for (const [k, m] of Object.entries(rules.minCount || {})) if ((kinds.get(k) || 0) < m)
    return fail("minCount", say(`${good.ar}لكن استعمل «${kn(k)[0]}» ${m} مرات على الأقل.`, `${good.en}but use “${kn(k)[1]}” at least ${m} times.`));
  if (rules.nest && loopDepth(p) < rules.nest) return fail("nest", say(`${good.ar}لكن ضع «كرّر» داخل «كرّر».`, `${good.en}but put a “Repeat” inside a “Repeat”.`));
  if (Array.isArray(rules.colours)) for (const cn of rules.colours) if (!someBlock(p, b => b.t === "color" && b.c === cn))
    return fail("colours", say(`${good.ar}لكن استعمل اللون «${colourWords(cn)[0]}».`, `${good.en}but use the colour “${colourWords(cn)[1]}”.`));
  return Object.assign(res, { ok: true, why: "ok", msg: say("أحسنت! حللت التمرين. 🎉", "Well done! You solved the task. 🎉") });
}
// the target's drawing (kept for the open task; computed for any other task, e.g. in the tests)
function targetSegs(t) { return t === TASK ? TASKSEGS : compile(t.target, null, TOL.seed, exVars({ v: t.vars })).segs; }

/* ---------------- hand in ---------------- */
function setFb(html, cls) { const f = $("taskFb"); if (!f) return; f.innerHTML = html; f.className = "tfb" + (cls ? " " + cls : ""); }
function handInClick() {
  const b = $("handIn"); if (!b || b.disabled) return;         // repeat taps do nothing while checking
  b.disabled = true; b.classList.add("busy");
  b.innerHTML = `<span class="spin"></span><span class="tl">${both("يفحص…", "Checking…")}</span>`;
  setFb("");
  const t0 = performance.now();
  requestAnimationFrame(() => setTimeout(() => {                // let the spinner paint first
    let res = null;
    try { res = taskJudge(TASK, prog, vars); showHandIn(res); }
    catch (e) { setFb("⚠️ " + both("حدث خطأ أثناء الفحص. جرّب مرة أخرى.", "Something went wrong while checking. Try again."), "no"); }
    setTimeout(() => { b.disabled = false; b.classList.remove("busy"); b.innerHTML = handInLabel(); }, Math.max(0, 350 - (performance.now() - t0)));
  }, 0));
}
// show the result: the student's drawing at once (with the ghost under it), the marks, the answer
function showHandIn(res) {
  const c = res.c;
  if (c) {
    stepEnd(); if (job && job.live && !job.ended) liveStop(true);
    pick = null; unhighlight(); showInfo("");
    const pts = res.miss.concat(res.extra, res.col), B = segsBox(c.segs), T0 = TASKBOX || B;
    let a = Math.min(B[0], T0[0]), bb = Math.min(B[1], T0[1]), cc = Math.max(B[2], T0[2]), d = Math.max(B[3], T0[3]);
    for (const q of pts) { a = Math.min(a, q[0]); bb = Math.min(bb, q[1]); cc = Math.max(cc, q[0]); d = Math.max(d, q[1]); }
    if (!isFinite(a)) { a = bb = -1; cc = d = 1; }
    job = { segs: c.segs, over: c.over, end: c.end, env: c.env, err: c.err, fit: fitBox(a, bb, cc, d), done: c.segs.length, paused: false,
      seed: TOL.seed, key: JSON.stringify([prog, vars]), out: c.out };
    clearInk(); drawSegs(0, c.segs.length); drawTop(); showVars(c.env); showOut(); setRun("again");
    drawMarks(res, job.fit);
  }
  setFb((res.ok ? "✔ " : "✘ ") + both(res.msg.ar, res.msg.en), res.ok ? "ok" : "no");
  const bar = $("taskBar");
  if (res.ok) {
    // solved: hide the faint target. A shape drawn turning the other way is right, but sits beside the target,
    // and «أحسنت» next to an uncovered target confused (owner review, 18 Dec 2026). It comes back on the next run.
    if (ghostCtx) ghostCtx.clearRect(0, 0, N, N);
    markSolved(TASK.id); bar.classList.add("solved"); bar.querySelector(".tdone").hidden = false; celebrate();
  } else bar.classList.remove("solved");
  fitStage();                                                    // the answer may add a line to the banner
}
function drawMarks(res, f) {
  const g = marksCtx; if (!g) return; g.clearRect(0, 0, N, N);
  const ring = (pts, color) => pts.forEach(q => {
    g.beginPath(); g.arc(X(f, q[0]), Y(f, q[1]), 22, 0, Math.PI * 2); g.fillStyle = color + "22"; g.fill();
    g.lineWidth = 6; g.strokeStyle = color; g.setLineDash([]); g.stroke();
  });
  ring(res.miss, "#d62828"); ring(res.extra, "#ff7f11"); ring(res.col, "#7c3aed");
}
function celebrate() {                                           // a small burst of stars over the paper
  const cv = $("canvases");
  for (let i = 0; i < 14; i++) {
    const s = document.createElement("span"); s.className = "tconf"; s.textContent = ["⭐", "🎉", "✨", "🐢"][i % 4];
    s.style.left = (8 + Math.random() * 84) + "%"; s.style.animationDelay = (Math.random() * .35) + "s";
    cv.appendChild(s); setTimeout(() => s.remove(), 1900);
  }
  toast(T("✔ أحسنت! حُفظ أنك حللت هذا التمرين.", "✔ Well done! Saved as solved."));
}
