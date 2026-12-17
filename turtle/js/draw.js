/* draw.js — the paper: the two canvases and the animation.
   Holds: ink (the drawing) and topCtx (the turtle + highlights on top), N (paper size 1000), job (the drawing now running),
   fitOf() / fitBox() (zoom to fit), line styles, drawSegs(), drawTurtle(), drawTop(), the speeds RATE/WALK,
   advanceDraw() (draw the next lines at the chosen speed; shared with live.js) and tick() (one frame of a normal program).
   Depends on: core.js, blocks.js, engine.js (job is filled by run.js, or by live.js for a live program). */
"use strict";

const BASEW = 1.6;                                  // screen pixels of a size-1 line
function lineStyle(g, s, lw, k) {                   // thickness + dashes for one segment; the dash pattern continues along the path
  g.lineWidth = lw * (s[7] || 1);
  if (s[8] === "dash") { const w = g.lineWidth; g.setLineDash([Math.max(7, 4 * w), Math.max(5, 2.6 * w)]); g.lineDashOffset = -s[9] * k; }
  else if (s[8] === "dot") { const w = g.lineWidth; g.setLineDash([0.01, Math.max(5, 2.8 * w)]); g.lineDashOffset = -s[9] * k; }
  else g.setLineDash([]);
}
/* ---------------- drawing ---------------- */
const ink = $("ink").getContext("2d"), topCtx = $("top").getContext("2d"), N = 1000;
let job = null;               // { segs, fit, done, paused, end } (+ live: true and the machine, for a live program: see live.js)
let pick = null;              // highlighted segment index

function fitOf(segs) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const s of segs) { a = Math.min(a, s[0], s[2]); b = Math.min(b, s[1], s[3]); c = Math.max(c, s[0], s[2]); d = Math.max(d, s[1], s[3]); }
  if (!segs.length) { a = b = -1; c = d = 1; }
  return fitBox(a, b, c, d);
}
function fitBox(a, b, c, d) {                       // the zoom that shows the box (a, b)–(c, d) in the middle of the paper
  const w = Math.max(c - a, 1), hh = Math.max(d - b, 1), k = Math.min(3, (N - 120) / Math.max(w, hh));
  return { k, ox: N / 2 - k * (a + c) / 2, oy: N / 2 - k * (b + d) / 2 };
}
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
function clearInk() { ink.clearRect(0, 0, N, N); topCtx.clearRect(0, 0, N, N); drawTurtle(N / 2, N / 2, -90); }   // an empty paper still shows the turtle, in the middle, facing up (18 Dec 2026)
function drawSegs(from, to) {
  const { segs, fit } = job;
  const many = !job.live && segs.length > 20000;   // a live drawing grows as it runs: it keeps one line width
  const lw = many ? 1 : BASEW; ink.lineCap = "round"; ink.globalAlpha = many ? .7 : .9;
  for (let i = from; i < to; i++) {
    const s = segs[i]; if (!s[4]) continue; ink.strokeStyle = s[4]; lineStyle(ink, s, lw, fit.k);
    ink.beginPath(); ink.moveTo(X(fit, s[0]), Y(fit, s[1])); ink.lineTo(X(fit, s[2]), Y(fit, s[3])); ink.stroke();
  }
  ink.globalAlpha = 1; ink.setLineDash([]);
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
  topCtx.clearRect(0, 0, N, N); if (!job) return;
  const { segs, fit } = job;
  if (pick !== null) {
    topCtx.strokeStyle = "#FF5B2E"; topCtx.lineWidth = 7; topCtx.lineCap = "round";
    const s = segs[pick]; topCtx.beginPath(); topCtx.moveTo(X(fit, s[0]), Y(fit, s[1])); topCtx.lineTo(X(fit, s[2]), Y(fit, s[3])); topCtx.stroke();
    topCtx.fillStyle = "#FF5B2E"; topCtx.beginPath(); topCtx.arc(X(fit, (s[0] + s[2]) / 2), Y(fit, (s[1] + s[3]) / 2), 9, 0, 7); topCtx.fill();
  }
  if (job.pose) {                                  // step by step: the turtle where this command left it
    if (job.cur && job.cur[1] > job.cur[0]) {
      topCtx.lineCap = "round"; topCtx.strokeStyle = "rgba(15,27,45,.16)"; topCtx.lineWidth = 12; topCtx.beginPath();   // a soft grey halo (not yellow: yellow made red look orange, 18 Dec 2026)…
      for (let i = job.cur[0]; i < job.cur[1]; i++) { const s = segs[i]; if (!s[4]) continue; topCtx.moveTo(X(fit, s[0]), Y(fit, s[1])); topCtx.lineTo(X(fit, s[2]), Y(fit, s[3])); }
      topCtx.stroke(); topCtx.lineWidth = 5;                                                                       // …and the line in its own colour, thick
      for (let i = job.cur[0]; i < job.cur[1]; i++) { const s = segs[i]; if (!s[4]) continue; topCtx.strokeStyle = s[4]; lineStyle(topCtx, s, BASEW, fit.k); topCtx.lineWidth = Math.max(5, topCtx.lineWidth); topCtx.beginPath(); topCtx.moveTo(X(fit, s[0]), Y(fit, s[1])); topCtx.lineTo(X(fit, s[2]), Y(fit, s[3])); topCtx.stroke(); }
      topCtx.setLineDash([]);
    }
    drawTurtle(X(fit, job.pose.x), Y(fit, job.pose.y), job.pose.h); return;
  }
  if (job.frac && job.done < segs.length) {        // half way along a line (slow speeds)
    const s = segs[job.done], f = job.frac, px = s[0] + (s[2] - s[0]) * f, py = s[1] + (s[3] - s[1]) * f;
    if (s[4]) { topCtx.strokeStyle = s[4]; lineStyle(topCtx, s, BASEW, fit.k); topCtx.lineCap = "round"; topCtx.beginPath(); topCtx.moveTo(X(fit, s[0]), Y(fit, s[1])); topCtx.lineTo(X(fit, px), Y(fit, py)); topCtx.stroke(); topCtx.setLineDash([]); }
    drawTurtle(X(fit, px), Y(fit, py), Math.atan2(s[3] - s[1], s[2] - s[0]) * 180 / Math.PI); return;
  }
  if (job.done < segs.length) {
    const s = segs[Math.max(0, job.done - 1)] || segs[0];
    if (s) drawTurtle(X(fit, s[2]), Y(fit, s[3]), Math.atan2(s[3] - s[1], s[2] - s[0]) * 180 / Math.PI);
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
  else { setRun("again"); showVars(job.env); showInfo(job.over ? overText() : job.err || "", job.over || !!job.err); }
}

