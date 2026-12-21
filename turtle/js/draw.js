/* © 2026 qeuapps.com (Q Apps) — جميع الحقوق محفوظة. All rights reserved. Copying or republishing without permission is not allowed. */
/* draw.js — the paper: the two canvases and the animation.
   Holds: ink (the drawing) and topCtx (the turtle + highlights on top), N (paper size 1000), job (the drawing now running),
   fitOf() / fitBox() (zoom to fit), line styles, drawSegs(), drawTurtle(), drawTop(), the speeds RATE/WALK,
   advanceDraw() (draw the next lines at the chosen speed; shared with live.js) and tick() (one frame of a normal program),
   the written texts of «✍️ اكتب على الورقة»: segsBox() (bounds incl. texts, shared by the zoom, the cards and the vote picture),
   paintText() (one text on any canvas: any language, its own direction, turned with the turtle), segHead(), textHit().
   Depends on: core.js, blocks.js, engine.js (job is filled by run.js, or by live.js for a live program).
   Task mode (task.js): fitOf() also fits the target (taskBox()), and clearInk() redraws it faintly (taskGhost()). */
"use strict";

const BASEW = 1.6;                                  // screen pixels of a size-1 line
function lineStyle(g, s, lw, k) {                   // thickness + dashes for one segment; the dash pattern continues along the path
  g.lineWidth = lw * (s[7] || 1) + (s[4] === ERASE ? 2 : 0);   // the eraser is a little wider: it takes the soft edge of the line too
  if (s[8] === "dash") { const w = g.lineWidth; g.setLineDash([Math.max(7, 4 * w), Math.max(5, 2.6 * w)]); g.lineDashOffset = -s[9] * k; }
  else if (s[8] === "dot") { const w = g.lineWidth; g.setLineDash([0.01, Math.max(5, 2.8 * w)]); g.lineDashOffset = -s[9] * k; }
  else g.setLineDash([]);
}
/* ---------------- drawing ---------------- */
const ink = $("ink").getContext("2d"), topCtx = $("top").getContext("2d"), N = 1000;
let job = null;               // { segs, fit, done, paused, end } (+ live: true and the machine, for a live program: see live.js)
let pick = null;              // highlighted segment index

// the box around the drawing [left, top, right, bottom] in steps; a written text counts with its (estimated) size
function segsBox(segs) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const s of segs) {
    if (s[11]) { const t = s[11]; a = Math.min(a, s[0] - t.ex); b = Math.min(b, s[1] - t.ey); c = Math.max(c, s[0] + t.ex); d = Math.max(d, s[1] + t.ey); continue; }
    a = Math.min(a, s[0], s[2]); b = Math.min(b, s[1], s[3]); c = Math.max(c, s[0], s[2]); d = Math.max(d, s[1], s[3]);
  }
  return [a, b, c, d];
}
function fitOf(segs) {
  let [a, b, c, d] = segsBox(segs);
  const t = taskBox();                              // task mode (task.js): the target drawn faintly must fit too
  if (!segs.length && !t) return homeFit();         // an empty paper keeps its zoom (and does not use up autoZoom)
  if (!segs.length) { a = b = -1; c = d = 1; }
  if (t) { a = Math.min(a, t[0]); b = Math.min(b, t[1]); c = Math.max(c, t[2]); d = Math.max(d, t[3]); }
  return fitBox(a, b, c, d);
}
/* ---------------- written texts («✍️ اكتب على الورقة») ---------------- */
// fonts for every script; the browser falls back to the system fonts for any letter they lack
const TEXTFONT = `"Tajawal", "Noto Sans Arabic", "Noto Sans", "Noto Sans CJK SC", "Noto Sans Devanagari", "Noto Sans Hebrew", "Segoe UI", "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", system-ui, Arial, sans-serif`;
// one text segment on a canvas g with the zoom f = { k, ox, oy }: centred on the turtle, letters as big as `size` steps,
// turned by its angle (0 = horizontal; facing up = reads from bottom to top), right to left when its first letter is
// Arabic, Hebrew…, joined letters (the canvas shapes Arabic itself)
// «ممحاة» (owner, 19 Dec 2026): set g up for segment s. The eraser removes ink («destination-out»), so the paper shows
// whatever its theme; on a canvas with its own background (bg: the share picture) it paints that background instead.
// Returns true for the eraser, which always works at full strength (a faint eraser would leave a ghost of the line).
function penFor(g, s, bg) {
  const e = s[4] === ERASE;
  g.globalCompositeOperation = e && !bg ? "destination-out" : "source-over";
  g.strokeStyle = g.fillStyle = e ? (bg || "#000") : s[4];
  return e;
}
const paperCss = () => getComputedStyle(document.documentElement).getPropertyValue("--paper").trim() || "#f7f3ea";
const cssCol = c => c === ERASE ? paperCss() : c;   // a colour on the top layer (highlights): the eraser shows as the paper
function paintText(g, s, f, alpha, bg) {
  const t = s[11], px = t.size * f.k; if (px < 1.5) return;
  g.save(); g.translate(f.ox + f.k * s[0], f.oy + f.k * s[1]); if (t.a) g.rotate(t.a * Math.PI / 180);
  g.font = `600 ${px}px ${TEXTFONT}`; g.direction = rtlText(t.s) ? "rtl" : "ltr"; g.textAlign = "center"; g.textBaseline = "middle";
  const e = penFor(g, s, bg); g.globalAlpha = e ? 1 : alpha || 1; g.fillText(t.s, 0, 0);
  if (e) { g.lineWidth = Math.max(2, px / 14); g.strokeText(t.s, 0, 0); }   // the eraser also takes the soft edge of the letters
  g.restore();
}
// the heading of the turtle after a segment (a text segment has length 0: it keeps the turtle's own heading)
const segHead = s => s[11] ? s[11].h : Math.atan2(s[3] - s[1], s[2] - s[0]) * 180 / Math.PI;
// a soft box around a written text (step by step: the text just written; a tap: the text it found)
function textHalo(g, s, f, color, lw) {
  const t = s[11]; g.save(); g.translate(f.ox + f.k * s[0], f.oy + f.k * s[1]); if (t.a) g.rotate(t.a * Math.PI / 180);
  const w = t.w * f.k / 2 + 6, hh = t.hh * f.k / 2 + 4; g.strokeStyle = color; g.lineWidth = lw; g.setLineDash([]);
  g.beginPath(); g.roundRect(-w, -hh, 2 * w, 2 * hh, Math.min(12, hh)); g.stroke(); g.restore();
}
// how far (in canvas pixels) the point (px, py) is from a written text's box: 0 inside it
function textHit(s, f, px, py) {
  const t = s[11], r = -(t.a || 0) * Math.PI / 180, dx = px - (f.ox + f.k * s[0]), dy = py - (f.oy + f.k * s[1]);
  const u = dx * Math.cos(r) - dy * Math.sin(r), v = dx * Math.sin(r) + dy * Math.cos(r);
  return Math.max(0, Math.abs(u) - t.w * f.k / 2, Math.abs(v) - t.hh * f.k / 2);
}
// One step is always the same size (owner, 21-22 Dec 2026). First every drawing was enlarged to fill the paper, so lines of 200 and
// 400 looked the same; then a drawing that grew was made smaller by itself, so «400» changed its size while he built his program.
// Now (owner, 22 Dec 2026: «the area has 1000, based on the unit»): the paper is 1000 steps wide, STEP0 = 1 px of the 1000 px paper
// for one step, so 500 steps reach from the middle to the edge; the turtle always starts in
// the middle, and NOTHING changes the size by itself. A drawing that leaves the paper is cut at the edge; the chip on the paper
// (fitNote) zooms the paper out so it all shows, or back to the big size, and the zoom stays where the learner put it.
// Only a ready example, a task or a link that was JUST OPENED chooses its zoom once (autoZoom), so it is seen whole.
const STEP0 = 1, ZOOMS = [1, .5, .25, .125, .0625, .03125, .015625, .0078125];
let paperK = STEP0, autoZoom = true;
const homeFit = () => ({ k: paperK, ox: N / 2, oy: N / 2, reach: 0, out: false });
const zoomFor = reach => ZOOMS.find(z => z * reach <= N / 2 - 20) || ZOOMS[ZOOMS.length - 1];
function fitBox(a, b, c, d) {
  const reach = Math.max(-a, c, -b, d, 1);
  if (autoZoom) { autoZoom = false; paperK = zoomFor(reach); }
  return { k: paperK, ox: N / 2, oy: N / 2, reach, out: paperK * reach > N / 2 + 1 };
}
function setZoom(k) {                                // the learner's own choice: redraw what is on the paper at the new size
  paperK = k; autoZoom = false;
  if (job) { job.fit = Object.assign({}, job.fit, { k, out: k * (job.fit.reach || 0) > N / 2 + 1 }); clearInk(); drawSegs(job.c0 || 0, job.done); drawTop(); }
  else clearInk();
}
/* ---------------- the grid (optional, very faint) and the «made smaller» note ---------------- */
// Squares of 50 steps with a slightly stronger line every 100 steps (10 across the 1000-step paper), through the turtle's starting
// point. It follows the paper's zoom, so it always measures real steps; zoomed out, the squares grow to 100, 500… steps.
const gridCtx = $("grid").getContext("2d"); let gridOn = false, gridKey = "";
try { gridOn = localStorage.getItem("turtle.grid") === "1"; } catch (e) {}
function gridStep(k) { for (const st of [50, 100, 500, 1000, 5000]) if (st * k >= 40) return st; return 10000; }
function drawGrid(f) {
  f = f || homeFit(); const key = gridOn + "|" + f.k + "|" + f.ox + "|" + f.oy + "|" + !!f.out; if (key === gridKey) return; gridKey = key;
  const note = $("fitNote"), small = f.k < STEP0 - 1e-6;
  if (note) { note.hidden = !(f.out || small); note.dataset.mode = f.out ? "out" : "small"; const pc = Math.round(100 * f.k / STEP0);
    note.textContent = f.out ? T("🔍 الرسمة أكبر من الورقة: اضغط لتراها كاملة", "🔍 The drawing is bigger than the paper: tap to see it all")
      : T("🔍 الورقة مصغّرة (" + pc + "٪): اضغط للحجم الكبير", "🔍 Paper zoomed out (" + pc + "%): tap for the big size"); }
  gridCtx.clearRect(0, 0, N, N); if (!gridOn) return;
  const st = gridStep(f.k), big = st < 100 ? 100 : st * 5;
  for (const [each, alpha] of [[st, .10], [big, .20]]) {
    gridCtx.beginPath(); gridCtx.strokeStyle = "rgba(100,116,139," + alpha + ")"; gridCtx.lineWidth = 1;
    for (let n = Math.ceil(-f.ox / (f.k * each)); f.ox + f.k * n * each <= N; n++) { const x = Math.round(f.ox + f.k * n * each) + .5; gridCtx.moveTo(x, 0); gridCtx.lineTo(x, N); }
    for (let n = Math.ceil(-f.oy / (f.k * each)); f.oy + f.k * n * each <= N; n++) { const y = Math.round(f.oy + f.k * n * each) + .5; gridCtx.moveTo(0, y); gridCtx.lineTo(N, y); }
    gridCtx.stroke();
  }
}
function setGrid(on) { gridOn = !!on; try { on ? localStorage.setItem("turtle.grid", "1") : localStorage.removeItem("turtle.grid"); } catch (e) {}
  const b = $("gridBtn"); if (b) { b.setAttribute("aria-pressed", gridOn ? "true" : "false"); b.title = gridOn ? T("أخفِ الشبكة", "Hide the grid") : T("أظهر الشبكة: كل مربع 50 خطوة", "Show the grid: each square is 50 steps"); b.setAttribute("aria-label", b.title); }
  drawGrid(job && job.fit); }
const X = (f, v) => f.ox + f.k * v, Y = (f, v) => f.oy + f.k * v;

function hueOf(hex) {                             // hue in degrees, or null for black / grey / white
  const n = parseInt(String(hex).slice(1), 16); if (isNaN(n)) return null;
  const r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (d < .15) return null;
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}
function lookAlike(a, b) {                         // a new random colour must look clearly different from the one before (blue ≠ teal, red ≠ pink; 18 Dec 2026)
  const x = hueOf(a), y = hueOf(b); if (x === null || y === null) return false;
  const dd = Math.abs(x - y); return Math.min(dd, 360 - dd) < 35;
}
function clearInk() { ink.clearRect(0, 0, N, N); topCtx.clearRect(0, 0, N, N); drawGrid(job && job.fit); drawTurtle(N / 2, N / 2, -90); taskGhost(); }   // an empty paper still shows the turtle, in the middle, facing up (18 Dec 2026); task mode: the target, faint (task.js)
function drawSegs(from, to) {
  const { segs, fit } = job;
  const many = !job.live && segs.length > 20000;   // a live drawing grows as it runs: it keeps one line width
  const lw = many ? 1 : BASEW, a0 = many ? .7 : .9; ink.lineCap = "round";
  for (let i = from; i < to; i++) {
    const s = segs[i]; if (!s[4]) continue;
    if (s[11]) { paintText(ink, s, fit); continue; }   // a written text
    ink.globalAlpha = penFor(ink, s) ? 1 : a0; lineStyle(ink, s, lw, fit.k);
    ink.beginPath(); ink.moveTo(X(fit, s[0]), Y(fit, s[1])); ink.lineTo(X(fit, s[2]), Y(fit, s[3])); ink.stroke();
  }
  ink.globalAlpha = 1; ink.globalCompositeOperation = "source-over"; ink.setLineDash([]);
}
function drawTurtle(x, y, headDeg) {
  topCtx.save(); topCtx.translate(x, y); topCtx.rotate((headDeg + 90) * Math.PI / 180);
  topCtx.fillStyle = "#2e8b57"; topCtx.strokeStyle = "#0F1B2D"; topCtx.lineWidth = 2.5;
  for (const [lx, ly] of [[-13, -8], [13, -8], [-13, 10], [13, 10]]) { topCtx.beginPath(); topCtx.ellipse(lx, ly, 6, 4.5, 0, 0, 7); topCtx.fill(); topCtx.stroke(); }
  topCtx.beginPath(); topCtx.ellipse(0, -21, 7, 8, 0, 0, 7); topCtx.fill(); topCtx.stroke();
  topCtx.beginPath(); topCtx.ellipse(0, 0, 14, 18, 0, 0, 7); topCtx.fillStyle = "#3aa36b"; topCtx.fill(); topCtx.stroke();
  topCtx.restore();
}
function drawTop() {
  topCtx.clearRect(0, 0, N, N); drawGrid(job && job.fit); if (!job) return;
  const { segs, fit } = job;
  if (pick !== null && segs[pick][11]) textHalo(topCtx, segs[pick], fit, "#FF5B2E", 4);   // a tapped text
  else if (pick !== null) {
    topCtx.strokeStyle = "#FF5B2E"; topCtx.lineWidth = 7; topCtx.lineCap = "round";
    const s = segs[pick]; topCtx.beginPath(); topCtx.moveTo(X(fit, s[0]), Y(fit, s[1])); topCtx.lineTo(X(fit, s[2]), Y(fit, s[3])); topCtx.stroke();
    topCtx.fillStyle = "#FF5B2E"; topCtx.beginPath(); topCtx.arc(X(fit, (s[0] + s[2]) / 2), Y(fit, (s[1] + s[3]) / 2), 9, 0, 7); topCtx.fill();
  }
  if (job.pose) {                                  // step by step: the turtle where this command left it
    if (job.cur && job.cur[1] > job.cur[0]) {
      topCtx.lineCap = "round"; topCtx.strokeStyle = "rgba(15,27,45,.16)"; topCtx.lineWidth = 12; topCtx.beginPath();   // a soft grey halo (not yellow: yellow made red look orange, 18 Dec 2026)…
      for (let i = job.cur[0]; i < job.cur[1]; i++) { const s = segs[i]; if (!s[4] || s[11]) continue; topCtx.moveTo(X(fit, s[0]), Y(fit, s[1])); topCtx.lineTo(X(fit, s[2]), Y(fit, s[3])); }
      topCtx.stroke(); topCtx.lineWidth = 5;                                                                       // …and the line in its own colour, thick
      for (let i = job.cur[0]; i < job.cur[1]; i++) { const s = segs[i]; if (s[11]) { textHalo(topCtx, s, fit, "rgba(15,27,45,.35)", 3); continue; } if (!s[4]) continue; topCtx.strokeStyle = cssCol(s[4]); lineStyle(topCtx, s, BASEW, fit.k); topCtx.lineWidth = Math.max(5, topCtx.lineWidth); topCtx.beginPath(); topCtx.moveTo(X(fit, s[0]), Y(fit, s[1])); topCtx.lineTo(X(fit, s[2]), Y(fit, s[3])); topCtx.stroke(); }
      topCtx.setLineDash([]);
    }
    drawTurtle(X(fit, job.pose.x), Y(fit, job.pose.y), job.pose.h); return;
  }
  if (job.frac && job.done < segs.length) {        // half way along a line (slow speeds)
    const s = segs[job.done], f = job.frac, px = s[0] + (s[2] - s[0]) * f, py = s[1] + (s[3] - s[1]) * f;
    if (s[4]) { topCtx.strokeStyle = cssCol(s[4]); lineStyle(topCtx, s, BASEW, fit.k); topCtx.lineCap = "round"; topCtx.beginPath(); topCtx.moveTo(X(fit, s[0]), Y(fit, s[1])); topCtx.lineTo(X(fit, px), Y(fit, py)); topCtx.stroke(); topCtx.setLineDash([]); }
    drawTurtle(X(fit, px), Y(fit, py), segHead(s)); return;
  }
  if (job.done < segs.length) {
    const s = segs[Math.max(0, job.done - 1)] || segs[0];
    if (s) drawTurtle(X(fit, s[2]), Y(fit, s[3]), segHead(s));
  } else drawTurtle(X(fit, job.end.x), Y(fit, job.end.y), job.end.h);
}
const RATE = [1, 2, 4, 8, 16, 40, 100, 300, 1200, Infinity];
const WALK = [4, 9];                                // speeds 1 and 2: screen pixels the turtle walks in one frame
const overText = () => T("توقّفت السلحفاة: الرسم أكبر من الحدّ المسموح. قلّل عدد التكرار.", "The turtle stopped: the drawing is too big. Use fewer repeats.");
function advanceDraw(lv) {                         // one frame of drawing: the next lines of job.segs, at speed lv (1 … 10)
  if (lv <= WALK.length) {                         // slow: the turtle walks along each line, so you see it draw it
    let px = WALK[lv - 1];
    while (px > 0 && job.done < job.segs.length) {
      const s = job.segs[job.done], len = Math.hypot(s[2] - s[0], s[3] - s[1]) * job.fit.k, rest = len * (1 - (job.frac || 0));
      if (rest <= px) { px -= rest; job.frac = 0; drawSegs(job.done, job.done + 1); job.done++; }
      else { job.frac = (job.frac || 0) + px / len; px = 0; }
    }
  } else { const n = Math.min(job.segs.length, job.done + RATE[lv - 1]); drawSegs(job.done, n); job.done = n; job.frac = 0; }
}
function tick() {                                  // a normal program: everything is computed; draw the next part, then the next frame
  if (!job || job.paused || job.live) return;
  advanceDraw(+$("speed").value);
  drawTop();
  if (job.done < job.segs.length) { if (vars.length) { const s = job.segs[job.done - 1]; showVars(s ? s[10] : {}); } requestAnimationFrame(tick); }   // the values at the line being drawn
  else { setRun("again"); showVars(job.env); showInfo(job.over ? overText() : job.err || "", job.over || !!job.err); if (!job.over) { needFix(job.need); if (job.err) markErr(job.errPath); } }
  showOut();                                       // «🖥️ الشاشة»: the lines printed up to the line being drawn
}

