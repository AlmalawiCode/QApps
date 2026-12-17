(() => {
"use strict";
const $ = id => document.getElementById(id);
// the same rule as the <link media> of phone.css / desktop.css: phones, tablets held upright, phones held sideways
const PHONE = matchMedia("(max-width: 900px), (max-height: 500px)");
const html = document.documentElement;
// language: ?lang=en|ar in the link, else the visitor's saved choice, else the phone/browser language
// (English video viewers land on English, Arabic phones on Arabic)
let L = /^ar\b/i.test(navigator.language || "ar") ? "ar" : "en";
try { const s = localStorage.getItem("qapps-lang"); if (s === "en" || s === "ar") L = s; } catch (e) {}
try { const q = new URLSearchParams(location.search).get("lang"); if (q === "en" || q === "ar") L = q; } catch (e) {}
const T = (ar, en) => L === "ar" ? ar : en;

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
  random: { ar: "لون عشوائي 🎲", en: "a random colour 🎲", v: null },
};
// a colour block holds a name from COLORS, "random", or any colour the child picks ("#rrggbb"; owner 18 Dec 2026: colour squares + a colour picker)
const isHex = c => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c);
const colVal = c => COLORS[c] ? COLORS[c].v : isHex(c) ? c.toLowerCase() : COLORS.ink.v;
const colName = c => COLORS[c] ? T(COLORS[c].ar, COLORS[c].en) : T("لون من اختيارك", "your own colour");
const rgbList = h => "[" + [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(" ") + "]";
// colours for "random": clearly different from each other; two shapes in a row never share one
const PALETTE = ["#d62828", "#2f6fde", "#2e8b57", "#7c3aed", "#f4c20d", "#d6336c", "#0f9fb5", "#8d5524", "#1f2328", "#ff7f11"];
const LIMITS = { repeat: 360, size: 400, fd: 400, depth: 3, blocks: 40, segments: 250000 };

/* ---------------- examples (all original) ---------------- */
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
const BASEW = 1.6;                                  // screen pixels of a size-1 line
function lineStyle(g, s, lw, k) {                   // thickness + dashes for one segment; the dash pattern continues along the path
  g.lineWidth = lw * (s[7] || 1);
  if (s[8] === "dash") { const w = g.lineWidth; g.setLineDash([Math.max(7, 4 * w), Math.max(5, 2.6 * w)]); g.lineDashOffset = -s[9] * k; }
  else if (s[8] === "dot") { const w = g.lineWidth; g.setLineDash([0.01, Math.max(5, 2.8 * w)]); g.lineDashOffset = -s[9] * k; }
  else g.setLineDash([]);
}
const IF = (k, n, then, alt = [], lv = 0) => ({ t: "if", k, n, lv, body: then, alt });
const TESTS = {                                      // questions about the lap number (laps count from 1)
  even: { ar: "زوجية", en: "even", py: v => `${v} % 2 == 0`, logo: v => `(REMAINDER ${v} 2) = 0`, ok: (x) => x % 2 === 0 },
  odd:  { ar: "فردية", en: "odd", py: v => `${v} % 2 == 1`, logo: v => `(REMAINDER ${v} 2) = 1`, ok: (x) => x % 2 === 1 },
  mult: { ar: "من مضاعفات", en: "a multiple of", num: true, py: (v, n) => `${v} % ${n} == 0`, logo: (v, n) => `(REMAINDER ${v} ${n}) = 0`, ok: (x, n) => x % n === 0 },
  gt:   { ar: "أكبر من", en: "greater than", num: true, py: (v, n) => `${v} > ${n}`, logo: (v, n) => `${v} > ${n}`, ok: (x, n) => x > n },
  lt:   { ar: "أصغر من", en: "less than", num: true, py: (v, n) => `${v} < ${n}`, logo: (v, n) => `${v} < ${n}`, ok: (x, n) => x < n },
};
const VARS = ["i", "j", "k"];                         // loop counters in the code view: outer i, then j, then k
const EXAMPLES = [
  { ar: "وردة المثلثات", en: "Triangle rose", p: [R(180, S("tri", 160), TURN(2))] },
  { ar: "مثلث ودائرة", en: "Triangle & circle", p: [R(60, S("tri", 130), S("circ", 90), FD(12), TURN(6))] },
  { ar: "زهرة المربعات", en: "Square flower", p: [R(36, COL("random"), S("sq", 150), TURN(10))] },
  { ar: "دوائر متداخلة", en: "Circle ring", p: [COL("blue"), R(36, S("circ", 170), TURN(10))] },
  { ar: "نجوم دوّارة", en: "Spinning stars", p: [COL("purple"), R(24, S("star", 220), TURN(15))] },
  { ar: "سداسيات", en: "Hexagons", p: [COL("green"), R(18, S("hex", 90), TURN(20))] },
  { ar: "شبكة خماسية", en: "Pentagon web", p: [R(8, COL("random"), R(12, S("pent", 50), TURN(30)), FD(130), TURN(45))] },
  { ar: "دائرة المربعات", en: "Ring of squares", p: [COL("red"), R(120, S("sq", 60), FD(5), TURN(3))] },
  { ar: "زهرة بلونين (إذا)", en: "Two-colour flower (if)", p: [R(36, IF("even", 2, [COL("red")], [COL("blue")]), S("sq", 150), TURN(10))] },
  { ar: "نجمة كل ثالثة (إذا)", en: "Star every third (if)", p: [COL("purple"), R(24, IF("mult", 3, [S("star", 220)], [S("tri", 90)]), TURN(15))] },
  { ar: "دائرة تتغيّر (إذا)", en: "Ring that changes (if)", p: [R(120, IF("gt", 60, [COL("red")], [COL("blue")]), S("sq", 60), FD(5), TURN(3))] },   // ONE full turn (120 × 3° = 360°): blue half, then red half — they never draw over each other (owner 18 Dec 2026: 9° made 3 loops, red then blue on top),
  { ar: "مربع متقطّع (بالتكرار)", en: "Dashed square (with repeat)", p: [COL("blue"), R(4, R(10, PEN("down"), FD(12), PEN("up"), FD(8)), TURN(90))] },   // the pen goes down and up inside «كرّر» (owner chose 2-A, 18 Dec 2026)
];

/* ---------------- program state ---------------- */
let prog = JSON.parse(JSON.stringify(EXAMPLES[0].p));

function sanitize(list, depth = 0, nest = 0) {   // accept only known blocks and safe numbers (shared links)
  if (!Array.isArray(list) || depth > LIMITS.depth || nest > 8) return [];
  const num = (v, lo, hi, d) => { v = Math.round(+v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
  const out = [];
  for (const b of list.slice(0, LIMITS.blocks)) {
    if (!b || typeof b !== "object") continue;
    if (b.t === "shape" && SHAPES[b.shape]) out.push(S(b.shape, num(b.size, 5, LIMITS.size, 100)));
    else if (b.t === "fd") out.push(FD(num(b.n, -LIMITS.fd, LIMITS.fd, 50)));
    else if (b.t === "bk") out.push(BK(num(b.n, 0, LIMITS.fd, 50)));
    else if (b.t === "turn") out.push(TURN(num(b.deg, 0, 360, 10), b.dir === "l" ? "l" : "r"));
    else if (b.t === "color" && (COLORS[b.c] || b.c === "rainbow" || isHex(b.c))) out.push(COL(b.c === "rainbow" ? "random" : isHex(b.c) ? b.c.toLowerCase() : b.c));
    else if (b.t === "pen") out.push(PEN(b.p === "down" ? "down" : "up", num(b.w, 1, 10, 1), STYLES[b.s] ? b.s : "solid"));
    else if (b.t === "repeat") out.push(R(num(b.n, 1, LIMITS.repeat, 10), ...sanitize(b.body, depth + 1, nest + 1)));
    else if (b.t === "if" && TESTS[b.k] && depth > 0)          // «if» lives inside a repeat only
      out.push(IF(b.k, num(b.n, 1, LIMITS.repeat, 2), sanitize(b.body, depth, nest + 1), sanitize(b.alt, depth, nest + 1), num(b.lv, 0, depth - 1, 0)));
  }
  return out;
}

/* ---------------- run the program -> line segments ---------------- */
// each segment: [x1, y1, x2, y2, color, path, iters]  (path = block id "0.1", iters = loop counters)
// trace (step by step): one entry per command run: { b, kind, path, it, ns, s0, s1, x, y, h, yes }
const MAXTRACE = 5000;
// seed: «ألوان عشوائية» picks the same colours again for the same seed, so step by step matches the drawing on screen
function seeded(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const newSeed = () => Math.floor(Math.random() * 4294967296);
function compile(p, trace, seed) {
  const rand = seed == null ? Math.random : seeded(seed);
  const segs = []; let x = 0, y = 0, h = -90, color = COLORS.ink.v, over = false, penUp = false, penRnd = false, penW = 1, penS = null, dist = 0;
  const note = (b, kind, path, it, ns, s0, extra) => {
    if (!trace) return;
    if (trace.length >= MAXTRACE) { trace.cut = true; return; }
    trace.push(Object.assign({ b, kind, path, it, ns, s0, s1: segs.length, x, y, h, pen: color, rnd: penRnd, up: penUp }, extra));
  };
  const walk = (n, path, it) => {
    const r = h * Math.PI / 180, nx = x + n * Math.cos(r), ny = y + n * Math.sin(r);
    if (segs.length >= LIMITS.segments) { over = true; return; }
    segs.push([x, y, nx, ny, penUp ? null : color, path, it, penW, penS, dist]); dist += Math.abs(n); x = nx; y = ny;
  };
  const run = (list, prefix, it, ns = []) => {
    list.forEach((b, i) => {
      if (over) return;
      const path = prefix + i, s0 = segs.length;
      if (b.t === "shape") {
        const s = SHAPES[b.shape];
        if (s.circle) { const k = 36, side = Math.PI * b.size / k; for (let j = 0; j < k; j++) { walk(side, path, it); h += 360 / k; } }
        else if (s.star) { for (let j = 0; j < 5; j++) { walk(b.size, path, it); h += 144; } }
        else for (let j = 0; j < s.n; j++) { walk(b.size, path, it); h += 360 / s.n; }
        note(b, "shape", path, it, ns, s0);
      } else if (b.t === "fd") { walk(b.n, path, it); note(b, "fd", path, it, ns, s0); }
      else if (b.t === "bk") { walk(-b.n, path, it); note(b, "bk", path, it, ns, s0); }
      else if (b.t === "turn") { h += b.dir === "l" ? -b.deg : b.deg; note(b, "turn", path, it, ns, s0); }
      else if (b.t === "color") {   // a random colour is picked ONCE, when this block runs (owner 18 Dec 2026: outside «كرّر» it gives one colour;
        // inside «كرّر» it runs every lap, so every lap gets a new colour)
        if (b.c === "random") { const pool = PALETTE.filter(c => c !== color && !lookAlike(c, color)); color = pool[Math.floor(rand() * pool.length)]; penRnd = true; } else { color = colVal(b.c); penRnd = false; }
        note(b, "color", path, it, ns, s0); }
      else if (b.t === "pen") { penUp = b.p === "up"; penW = b.w || 1; penS = b.s && b.s !== "solid" ? b.s : null; note(b, "pen", path, it, ns, s0); }
      else if (b.t === "repeat") for (let k = 0; k < b.n && !over; k++) {
        note(b, "lap", path, it.concat(k + 1), ns.concat(b.n), segs.length);
        run(b.body, path + ".", it.concat(k + 1), ns.concat(b.n));
      }
      else if (b.t === "if" && it.length) {
        const yes = passes(b, it); note(b, "if", path, it, ns, s0, { yes });
        if (yes) run(b.body, path + ".", it, ns); else run(b.alt, path + ".e.", it, ns);
      }
    });
  };
  run(p, "", []);
  return { segs, over, end: { x, y, h } };
}

function lapOf(b, it) { return it[Math.max(0, it.length - 1 - (b.lv || 0))]; }   // lv 0 = the nearest loop
function passes(b, it) { return TESTS[b.k].ok(lapOf(b, it), b.n); }
function condText(b, yes = true) {                // «اللفة 4 زوجية» / «اللفة 4 ليست زوجية»
  const t = TESTS[b.k], n = t.num ? " " + b.n : "";
  return T(`${yes ? "" : "ليست "}${t.ar}${n}`, `${yes ? "is" : "is not"} ${t.en}${n}`);
}

/* ---------------- drawing ---------------- */
const ink = $("ink").getContext("2d"), top = $("top").getContext("2d"), N = 1000;
let job = null;               // { segs, fit, done, paused, end }
let pick = null;              // highlighted segment index

function fitOf(segs) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const s of segs) { a = Math.min(a, s[0], s[2]); b = Math.min(b, s[1], s[3]); c = Math.max(c, s[0], s[2]); d = Math.max(d, s[1], s[3]); }
  if (!segs.length) { a = b = -1; c = d = 1; }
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
function clearInk() { ink.clearRect(0, 0, N, N); top.clearRect(0, 0, N, N); drawTurtle(N / 2, N / 2, -90); }   // an empty paper still shows the turtle, in the middle, facing up (18 Dec 2026)
function drawSegs(from, to) {
  const { segs, fit } = job;
  const lw = segs.length > 20000 ? 1 : BASEW; ink.lineCap = "round"; ink.globalAlpha = segs.length > 20000 ? .7 : .9;
  for (let i = from; i < to; i++) {
    const s = segs[i]; if (!s[4]) continue; ink.strokeStyle = s[4]; lineStyle(ink, s, lw, fit.k);
    ink.beginPath(); ink.moveTo(X(fit, s[0]), Y(fit, s[1])); ink.lineTo(X(fit, s[2]), Y(fit, s[3])); ink.stroke();
  }
  ink.globalAlpha = 1; ink.setLineDash([]);
}
function drawTurtle(x, y, headDeg) {
  top.save(); top.translate(x, y); top.rotate((headDeg + 90) * Math.PI / 180);
  top.fillStyle = "#2e8b57"; top.strokeStyle = "#0F1B2D"; top.lineWidth = 2.5;
  for (const [lx, ly] of [[-13, -8], [13, -8], [-13, 10], [13, 10]]) { top.beginPath(); top.ellipse(lx, ly, 6, 4.5, 0, 0, 7); top.fill(); top.stroke(); }
  top.beginPath(); top.ellipse(0, -21, 7, 8, 0, 0, 7); top.fill(); top.stroke();
  top.beginPath(); top.ellipse(0, 0, 14, 18, 0, 0, 7); top.fillStyle = "#3aa36b"; top.fill(); top.stroke();
  top.restore();
}
function drawTop() {
  top.clearRect(0, 0, N, N); if (!job) return;
  const { segs, fit } = job;
  if (pick !== null) {
    top.strokeStyle = "#FF5B2E"; top.lineWidth = 7; top.lineCap = "round";
    const s = segs[pick]; top.beginPath(); top.moveTo(X(fit, s[0]), Y(fit, s[1])); top.lineTo(X(fit, s[2]), Y(fit, s[3])); top.stroke();
    top.fillStyle = "#FF5B2E"; top.beginPath(); top.arc(X(fit, (s[0] + s[2]) / 2), Y(fit, (s[1] + s[3]) / 2), 9, 0, 7); top.fill();
  }
  if (job.pose) {                                  // step by step: the turtle where this command left it
    if (job.cur && job.cur[1] > job.cur[0]) {
      top.lineCap = "round"; top.strokeStyle = "rgba(15,27,45,.16)"; top.lineWidth = 12; top.beginPath();   // a soft grey halo (not yellow: yellow made red look orange, 18 Dec 2026)…
      for (let i = job.cur[0]; i < job.cur[1]; i++) { const s = segs[i]; if (!s[4]) continue; top.moveTo(X(fit, s[0]), Y(fit, s[1])); top.lineTo(X(fit, s[2]), Y(fit, s[3])); }
      top.stroke(); top.lineWidth = 5;                                                                       // …and the line in its own colour, thick
      for (let i = job.cur[0]; i < job.cur[1]; i++) { const s = segs[i]; if (!s[4]) continue; top.strokeStyle = s[4]; lineStyle(top, s, BASEW, fit.k); top.lineWidth = Math.max(5, top.lineWidth); top.beginPath(); top.moveTo(X(fit, s[0]), Y(fit, s[1])); top.lineTo(X(fit, s[2]), Y(fit, s[3])); top.stroke(); }
      top.setLineDash([]);
    }
    drawTurtle(X(fit, job.pose.x), Y(fit, job.pose.y), job.pose.h); return;
  }
  if (job.frac && job.done < segs.length) {        // half way along a line (slow speeds)
    const s = segs[job.done], f = job.frac, px = s[0] + (s[2] - s[0]) * f, py = s[1] + (s[3] - s[1]) * f;
    if (s[4]) { top.strokeStyle = s[4]; lineStyle(top, s, BASEW, fit.k); top.lineCap = "round"; top.beginPath(); top.moveTo(X(fit, s[0]), Y(fit, s[1])); top.lineTo(X(fit, px), Y(fit, py)); top.stroke(); top.setLineDash([]); }
    drawTurtle(X(fit, px), Y(fit, py), Math.atan2(s[3] - s[1], s[2] - s[0]) * 180 / Math.PI); return;
  }
  if (job.done < segs.length) {
    const s = segs[Math.max(0, job.done - 1)] || segs[0];
    if (s) drawTurtle(X(fit, s[2]), Y(fit, s[3]), Math.atan2(s[3] - s[1], s[2] - s[0]) * 180 / Math.PI);
  } else drawTurtle(X(fit, job.end.x), Y(fit, job.end.y), job.end.h);
}
const RATE = [1, 2, 4, 8, 16, 40, 100, 300, 1200, Infinity];
const WALK = [4, 9];                                // speeds 1 and 2: screen pixels the turtle walks in one frame
function tick() {
  if (!job || job.paused) return;
  const lv = +$("speed").value;
  if (lv <= WALK.length) {                         // slow: the turtle walks along each line, so you see it draw it
    let px = WALK[lv - 1];
    while (px > 0 && job.done < job.segs.length) {
      const s = job.segs[job.done], len = Math.hypot(s[2] - s[0], s[3] - s[1]) * job.fit.k, rest = len * (1 - (job.frac || 0));
      if (rest <= px) { px -= rest; job.frac = 0; drawSegs(job.done, job.done + 1); job.done++; }
      else { job.frac = (job.frac || 0) + px / len; px = 0; }
    }
  } else { const n = Math.min(job.segs.length, job.done + RATE[lv - 1]); drawSegs(job.done, n); job.done = n; job.frac = 0; }
  drawTop();
  if (job.done < job.segs.length) requestAnimationFrame(tick);
  else { setRun("again"); showInfo(job.over ? T("توقّفت السلحفاة: الرسم أكبر من الحدّ المسموح. قلّل عدد التكرار.", "The turtle stopped: the drawing is too big. Use fewer repeats.") : "", job.over); }
}

/* ---------------- run button (busy state from the first tap) ---------------- */
let runState = "draw";
function setRun(state) {
  runState = state; const b = $("run"); b.disabled = state === "busy";
  const ic = state === "pause" ? "⏸" : state === "resume" ? "▶" : state === "again" ? "↻" : "▶";
  const lb = state === "busy" ? T("يجهّز…", "Preparing…") : state === "pause" ? T("إيقاف", "Pause") : state === "resume" ? T("أكمل", "Resume")
    : state === "again" ? T("ارسم من جديد", "Draw again") : T("ارسم", "Draw");
  b.innerHTML = (state === "busy" ? `<span class="spin"></span>` : `<span class="ic">${ic}</span>`) + `<span class="lbl">${lb}</span>`;
  tips();
}
function start() {
  stepEnd(); setRun("busy"); showInfo(""); pick = null; unhighlight();
  setTimeout(() => {                               // let the spinner paint before the heavy work
    const seed = newSeed(), c = compile(prog, null, seed);
    job = { segs: c.segs, over: c.over, end: c.end, fit: fitOf(c.segs), done: 0, paused: false, seed, key: JSON.stringify(prog) };
    clearInk();
    if (!c.segs.length) { setRun("draw"); showInfo(T("البرنامج لا يرسم شيئًا بعد: أضف «ارسم شكلًا» أو «تقدّم».", "Nothing to draw yet: add “draw a shape” or “forward”."), true); drawTop(); return; }
    setRun("pause"); requestAnimationFrame(tick);
  }, 30);
}
$("run").onclick = () => {
  if (runState === "busy") return;
  if (runState === "pause") { job.paused = true; setRun("resume"); showInfo(T("الرسم متوقّف. اضغط على أي خط لترى الأمر الذي رسمه.", "Paused. Tap any line to see the command that drew it.")); return; }
  if (runState === "resume") { stepEnd(); job.paused = false; pick = null; unhighlight(); showInfo(""); setRun("pause"); requestAnimationFrame(tick); return; }
  start();
};
function stale() {                               // the program changed: offer a fresh drawing
  if (step) { stepEnd(); job = null; clearInk(); }
  if (job && !job.paused && job.done < job.segs.length) job.paused = true;
  if (runState !== "busy") setRun("draw");
  if (prog.length && $("info").textContent === T("ابدأ بإضافة أمر: «ارسم شكلًا» مثلًا.", "Start by adding a command, e.g. “Draw a shape”."))
    showInfo(T("اضغط «ارسم» لترى ما يرسمه برنامجك.", "Press “Draw” to see what your program draws."));   // the start hint is out of date now (18 Dec 2026)
}

/* ---------------- step by step ---------------- */
let step = null;                                   // { trace, i }
function stepEnd() {
  if (!step) return;
  step = null; $("stepbar").hidden = true; unhighlight();
  if (job) { job.pose = null; job.cur = null; drawTop(); }
}
function loopsText(it, ns) {
  if (!it.length) return "";
  const nm = d => it.length === 1 ? T("اللفة", "Lap") : d === 0 ? T("الخارجية", "Outer") : d === it.length - 1 ? T("الداخلية", "Inner") : T("الوسطى", "Middle");
  return it.map((k, d) => `${nm(d)} ${k} ${T("من", "of")} ${ns[d]}`).join(" · ");
}
function stepText(e) {
  const b = e.b;
  if (e.kind === "lap") return T(`كرّر: بداية اللفة ${e.it[e.it.length - 1]} من ${b.n}`, `Repeat: lap ${e.it[e.it.length - 1]} of ${b.n} starts`);
  if (e.kind === "if") { const t = TESTS[b.k], n = t.num ? " " + b.n : "", lap = lapOf(b, e.it);
    return T(`إذا: هل اللفة ${lap} ${t.ar}${n}؟ ${e.yes ? "نعم ← نفّذ" : "لا ← وإلا"}`, `If: is lap ${lap} ${t.en}${n}? ${e.yes ? "Yes → then" : "No → else"}`); }
  if (e.kind === "turn") return T(`استدر ${b.dir === "l" ? "يسارًا" : "يمينًا"} ${b.deg} درجة`, `Turn ${b.dir === "l" ? "left" : "right"} ${b.deg}°`);
  if (e.kind === "pen") return b.p === "up"
    ? T(`ارفع القلم${penExtra(b)}<small>السلحفاة تمشي بعده بلا رسم، حتى «أنزل القلم».</small>`, `Pen up${penExtra(b)}<small>The turtle moves without drawing until «pen down».</small>`)
    : T(`أنزل القلم${penExtra(b)}<small>السلحفاة ترسم من جديد وهي تمشي.</small>`, `Pen down${penExtra(b)}<small>The turtle draws again as it moves.</small>`);
  if (e.kind === "color") return b.c === "random"
    ? T(`غيّر اللون: ${COLORS[b.c].ar}<small>الكمبيوتر يختار لونًا واحدًا الآن. داخل «كرّر» يختار لونًا جديدًا في كل لفة.</small>`, `Change colour: ${COLORS[b.c].en}<small>The computer picks one colour now. Inside «repeat» it picks a new one every lap.</small>`)
    : T(`غيّر اللون: ${colName(b.c)}<small>يظهر في ما يُرسم بعده، لا في ما رُسم قبله.</small>`, `Change colour: ${colName(b.c)}<small>It shows on what is drawn next, not on what was drawn before.</small>`);
  return blockText(b);
}
function stepShow() {
  const e = step.trace[step.i];
  if (e.s1 < job.done) { clearInk(); drawSegs(0, e.s1); } else drawSegs(job.done, e.s1);   // forward: only the new lines
  job.done = e.s1; job.frac = 0;
  job.pose = { x: e.x, y: e.y, h: e.h }; job.cur = [e.s0, e.s1]; pick = null; drawTop();
  $("stepN").textContent = T(`الخطوة ${step.i + 1} من ${step.trace.length}${step.trace.cut ? "+" : ""}`, `Step ${step.i + 1} of ${step.trace.length}${step.trace.cut ? "+" : ""}`);
  $("stepLoops").textContent = loopsText(e.it, e.ns);
  $("stepChip").className = "stepchip " + e.kind; $("stepChip").innerHTML = stepText(e);   // texts are ours (names, numbers)
  // «لون القلم الآن»: the pen after this step (it changes before anything is drawn with it)
  const named = Object.values(COLORS).find(c => c.v === e.pen), pen = $("stepPen");
  pen.innerHTML = `${T("لون القلم الآن:", "Pen colour now:")} <i style="background:${e.pen}"></i>` +
    (named ? T(named.ar, named.en) + (e.rnd ? T(" · اختاره الكمبيوتر 🎲", " · picked at random 🎲") : "") : e.rnd ? T("اختاره الكمبيوتر 🎲", "picked at random 🎲") : T("لون من اختيارك", "your own colour")) + (e.up ? T(" · ✋ القلم مرفوع", " · ✋ pen up") : "");
  pen.classList.remove("changed");
  if (e.kind === "color") { void pen.offsetWidth; pen.classList.add("changed"); }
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
      stepEnd(); showInfo(""); unhighlight();
      const key = JSON.stringify(prog), seed = job && job.key === key ? job.seed : newSeed();   // same program: same colours
      const trace = [], c = compile(prog, trace, seed);
      if (!trace.length) { showInfo(T("البرنامج فارغ: أضف أمرًا أولًا.", "The program is empty: add a command first."), true); return; }
      job = { segs: c.segs, over: c.over, end: c.end, fit: fitOf(c.segs), done: 0, paused: true, seed, key }; clearInk();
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
    stepEnd(); drawSegs(job.done, job.segs.length); job.done = job.segs.length; job.frac = 0; drawTop(); setRun("again");
    showInfo(T("✓ انتهى البرنامج.", "✓ The program has finished.")); return false;
  }
  step.i = i; stepShow(); return true;
}
$("stepPrev").onclick = () => stepGo(-1);
$("stepExit").onclick = () => { stepEnd(); showInfo(T(runState === "resume" ? "الرسم متوقّف. اضغط ▶ لتكمله، أو اضغط على خط لتعرف من رسمه." : "اضغط على خط لتعرف من رسمه.", runState === "resume" ? "Paused. Press ▶ to finish it, or tap a line to see what drew it." : "Tap a line to see what drew it.")); }   // name the icon the button really shows (18 Dec 2026);
$("stepRest").onclick = () => { stepEnd(); if (!job) return; job.paused = false; setRun("pause"); requestAnimationFrame(tick); };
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

/* ---------------- pause and point ---------------- */
$("canvases").addEventListener("click", e => {
  if (!job || (!job.paused && job.done < job.segs.length)) {
    if (job && job.done < job.segs.length) showInfo(T("أوقف الرسم أولًا، ثم اضغط على خط.", "Pause first, then tap a line."));
    return;
  }
  const r = $("canvases").getBoundingClientRect(), px = (e.clientX - r.left) * N / r.width, py = (e.clientY - r.top) * N / r.height;
  const { segs, fit } = job; let best = -1, bd = 14 * N / r.width;
  for (let i = job.done - 1; i >= 0; i--) {
    const s = segs[i]; if (!s[4]) continue; const ax = X(fit, s[0]), ay = Y(fit, s[1]), bx = X(fit, s[2]), by = Y(fit, s[3]);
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
  showInfo(`👉 ${T("هذا الخط رسمه:", "This line was drawn by:")} «${blockText(b)}»${loops}${whyText(s[5], s[6])}`);
});
function unhighlight() { document.querySelectorAll(".blk.hl").forEach(x => x.classList.remove("hl")); }
// a path is block indexes joined by "."; "e" steps into the «وإلا» (else) list of an «if»: "0.1.e.0"
function blockAt(path) {
  let list = prog, b = null;
  for (const i of path.split(".")) { if (i === "e") { list = b && b.alt; continue; } b = list && list[+i]; list = b && b.body; }
  return b;
}
function whyText(path, it) {                      // why each «if» on the way chose its branch
  const parts = path.split("."), out = []; let list = prog, before = [];
  for (let x = 0; x < parts.length; x++) {
    const i = +parts[x], b = list && list[i]; if (!b) break;
    before.push(...list.slice(0, i).filter(o => o.t === "if"));   // «if» blocks that ran earlier in this lap
    if (b.t === "repeat") before = [];
    if (b.t === "if") {
      const yes = parts[x + 1] !== "e", lap = lapOf(b, it);
      out.push(T(`اللفة ${lap} ${condText(b, yes)}`, `lap ${lap} ${condText(b, yes)}`));
      if (!yes) { list = b.alt; x++; continue; }
    }
    list = b.body;
  }
  const prev = before.slice(-2).map(o => { const yes = passes(o, it);
    return T(`قبله «إذا»: اللفة ${lapOf(o, it)} ${condText(o, yes)} ← ${yes ? "نفّذ" : "وإلا"}`, `the «if» before it: lap ${lapOf(o, it)} ${condText(o, yes)} → ${yes ? "then" : "else"}`); });
  return (out.length ? T(" — لأن ", " — because ") + out.join(T(" و", " and ")) : "") + prev.map(s => " — " + s).join("");
}
const penExtra = b => (b.w || 1) !== 1 || (b.s && b.s !== "solid") ? T(` · سُمك ${b.w || 1} · ${STYLES[b.s || "solid"].word[0]}`, ` · size ${b.w || 1} · ${STYLES[b.s || "solid"].word[1]}`) : "";
function blockText(b) {
  if (!b) return "";
  if (b.t === "shape") return T(`ارسم ${SHAPES[b.shape].ar} بطول ${b.size}`, `draw ${SHAPES[b.shape].en} size ${b.size}`);
  if (b.t === "fd") return T(`تقدّم ${b.n}`, `forward ${b.n}`);
  if (b.t === "bk") return T(`ارجع ${b.n}`, `back ${b.n}`);
  if (b.t === "pen") return (b.p === "up" ? T("ارفع القلم", "pen up") : T("أنزل القلم", "pen down")) + penExtra(b);
  return "";
}

/* ---------------- block editor ---------------- */
const KIND = {
  shape: { ar: "ارسم شكلًا", en: "Draw a shape", make: () => S("tri", 100) },
  fd: { ar: "تقدّم", en: "Forward", make: () => FD(50) },
  bk: { ar: "ارجع", en: "Back", make: () => BK(50) },
  turn: { ar: "استدر", en: "Turn", make: () => TURN(10) },
  repeat: { ar: "كرّر", en: "Repeat", make: () => R(10) },
  color: { ar: "لون", en: "Colour", make: () => COL("red") },
  pen: { ar: "القلم", en: "Pen", make: () => PEN("up") },
  if: { ar: "إذا", en: "If", make: () => IF("even", 2, [], []) },
};
const KICON = { shape: "⬟", fd: "⬆", bk: "⬇", turn: "↪", repeat: "🔁", color: "🎨", pen: "✏️", if: "❓" };
const hasLoop = list => list.some(x => x.t === "repeat" || (x.t === "if" && (hasLoop(x.body) || hasLoop(x.alt))));
function opts(map, cur) { return Object.entries(map).map(([k, v]) => `<option value="${k}"${k === cur ? " selected" : ""}>${L === "ar" ? v.ar : v.en}</option>`).join(""); }
const STEP = { size: 10, n: 1, deg: 1 };            // forward moves by 10, repeat and turn by 1
function numIn(key, v, lo, hi, step) {
  step = step || STEP[key] || 1;
  return `<span class="num"><button type="button" data-step="${-step}" aria-label="${T("أنقص", "Less")}">−</button>` +
    `<input type="number" inputmode="numeric" data-k="${key}" value="${v}" min="${lo}" max="${hi}">` +
    `<button type="button" data-step="${step}" aria-label="${T("زِد", "More")}">＋</button></span>`;
}

function blockHTML(b, path, depth) {
  const ctl = `<span class="ctl"><button type="button" data-act="up" title="${T("أعلى", "Up")}">▲</button><button type="button" data-act="down" title="${T("أسفل", "Down")}">▼</button><button type="button" data-act="del" title="${T("احذف", "Delete")}">✕</button></span>`;
  let inner = "";
  if (b.t === "shape") inner = `${T("ارسم", "Draw")} <select data-k="shape">${opts(SHAPES, b.shape)}</select> ${T("بطول", "size")} ${numIn("size", b.size, 5, LIMITS.size)}`;
  else if (b.t === "fd") inner = `${T("تقدّم", "Forward")} ${numIn("n", b.n, -LIMITS.fd, LIMITS.fd, 10)}`;
  else if (b.t === "bk") inner = `${T("ارجع", "Back")} ${numIn("n", b.n, 0, LIMITS.fd, 10)}`;
  else if (b.t === "turn") inner = `${T("استدر", "Turn")} <select data-k="dir"><option value="r"${b.dir === "r" ? " selected" : ""}>${T("يمينًا", "right")}</option><option value="l"${b.dir === "l" ? " selected" : ""}>${T("يسارًا", "left")}</option></select> ${numIn("deg", b.deg, 0, 360)} ${T("درجة", "°")}`;
  else if (b.t === "color") {                       // colour squares, 🎲, and a picker for any colour
    const sw = Object.entries(COLORS).filter(([k]) => k !== "random").map(([k, v]) =>
      `<button type="button" class="sw${b.c === k ? " on" : ""}" data-c="${k}" style="background:${v.v}" title="${T(v.ar, v.en)}" aria-label="${T(v.ar, v.en)}"></button>`).join("");
    // closed: one small button with the chosen colour; the squares open only when it is pressed (owner, 18 Dec 2026)
    const cur = b.c === "random" ? `<i class="dot rnd">🎲</i>${T("عشوائي", "random")}` : `<i class="dot" style="background:${colVal(b.c)}"></i>${colName(b.c)}`;
    inner = `${T("اللون", "Colour")} <span class="cpick"><button type="button" class="cbtn" data-copen aria-haspopup="true" aria-expanded="false">${cur}<span class="caret">▾</span></button>` +
      `<span class="swatches" role="menu" hidden>${sw}<button type="button" class="sw rnd${b.c === "random" ? " on" : ""}" data-c="random" title="${T("لون عشوائي", "a random colour")}" aria-label="${T("لون عشوائي", "a random colour")}">🎲</button>` +
      `<label class="sw pick${isHex(b.c) ? " on" : ""}" title="${T("اختر أي لون", "Pick any colour")}"${isHex(b.c) ? ` style="background:${b.c}"` : ""}><input type="color" data-k="c" value="${colVal(b.c)}" aria-label="${T("اختر أي لون", "Pick any colour")}"></label></span></span>`;
  }
  else if (b.t === "pen") inner = `${T("القلم", "Pen")} <select data-k="p">${opts(PENS, b.p)}</select> ${T("السُمك", "size")} ${numIn("w", b.w || 1, 1, 10, 1)} ${T("النوع", "line")} <select data-k="s">${opts(STYLES, b.s || "solid")}</select>`;
  else if (b.t === "if") {
    const t = TESTS[b.k], lvl = depth > 1                // more than one loop around: which loop's lap?
      ? `${T("لفّة الحلقة", "the lap of the")} <select data-k="lv">${Array.from({ length: depth }, (_, v) => {
          const d = depth - 1 - v, nm = d === 0 ? T("الخارجية", "outer") : v === 0 ? T("الداخلية", "inner") : T("الوسطى", "middle");
          return `<option value="${v}"${v === (b.lv || 0) ? " selected" : ""}>${nm}</option>`; }).join("")}</select>${T("", " loop")}`
      : T("اللفة", "the lap");
    inner = `<div class="hd">${T("إذا كانت", "If")} ${lvl} ${T("", "is")} <select data-k="k">${opts(TESTS, b.k)}</select> ${t.num ? numIn("n", b.n, 1, LIMITS.repeat) : ""}${ctl}</div>` +
      `<div class="branch yes"><div class="bar"><span class="blab">✔ ${T("نفّذ", "then do")}</span></div><div class="body">${listHTML(b.body, path + ".", depth, T("أضف ما يُنفَّذ إذا تحقّق الشرط", "Add what to do when it is true"))}</div></div>` +
      `<div class="branch no"><div class="bar"><span class="blab">✘ ${T("وإلا", "else")}</span></div><div class="body">${listHTML(b.alt, path + ".e.", depth, T("اختياري: ما يُنفَّذ إذا لم يتحقّق", "Optional: what to do otherwise"))}</div></div><div class="ft" aria-hidden="true"></div>`;
  }
  else if (b.t === "repeat") inner = `<div class="hd">${hasLoop(b.body) || depth ? `<span class="lvl">${depth ? T("حلقة داخلية", "inner loop") : T("حلقة خارجية", "outer loop")}</span>` : ""}${T("كرّر", "Repeat")} ${numIn("n", b.n, 1, LIMITS.repeat)} ${T("مرة", "times")}${ctl}</div><div class="body">${listHTML(b.body, path + ".", depth + 1)}</div><div class="ft" aria-hidden="true">↻</div>`;
  return `<div class="blk ${b.t === "if" ? "cond" : b.t}${b.t === "repeat" ? " lv" + depth : ""}" data-path="${path}">${inner}${b.t === "repeat" || b.t === "if" ? "" : ctl}</div>`;
}
function listHTML(list, prefix, depth, emptyText) {
  const items = list.map((b, i) => blockHTML(b, prefix + i, depth)).join("");
  const kinds = Object.entries(KIND).filter(([k]) => (k !== "repeat" || depth < LIMITS.depth - 1) && (k !== "if" || depth > 0));
  // one ＋ mark; it opens a short list of the commands as small coloured blocks (owner, 18 Dec 2026: "a list to choose")
  const add = `<div class="add" data-list="${prefix}"><button type="button" class="addbtn" data-open aria-haspopup="true" aria-expanded="false" title="${T("أضف أمرًا", "Add a command")}"><span class="plus">＋</span>${depth ? "" : `<span class="addlab">${T("أضف أمرًا", "Add a command")}</span>`}</button>` +
    `<div class="addmenu" role="menu" hidden>${kinds.map(([k, v]) => `<button type="button" role="menuitem" class="mi ${k}" data-add="${k}"><span class="ico">${KICON[k]}</span>${L === "ar" ? v.ar : v.en}</button>`).join("")}</div></div>`;
  const empty = !list.length ? `<div class="empty">${emptyText ? emptyText : depth ? T("فارغ: أضف أمرًا داخل التكرار", "Empty: add a command inside the repeat") : T("أضف أول أمر:", "Add your first command:")}</div>` : "";
  return empty + items + add;
}
function listAt(prefix) {
  if (!prefix) return prog;
  if (prefix.endsWith(".e.")) return blockAt(prefix.slice(0, -3)).alt;
  return blockAt(prefix.slice(0, -1)).body;
}
function render() { $("prog").innerHTML = listHTML(prog, "", 0); renderCode(); }

$("prog").addEventListener("change", e => {
  const el = e.target, k = el.dataset.k; if (!k) return;
  const b = blockAt(el.closest(".blk").dataset.path);
  if (el.type === "color") { b.c = el.value.toLowerCase(); render(); stale(); saveHash(); return; }
  if (el.tagName === "SELECT") { b[k] = k === "lv" ? +el.value : el.value; if (b.t === "if") { render(); stale(); saveHash(); return; } }
  else { const lo = +el.min, hi = +el.max; let v = Math.round(+el.value); if (!Number.isFinite(v)) v = lo; b[k] = Math.min(hi, Math.max(lo, v)); el.value = b[k]; }
  renderCode(); stale(); saveHash();
});
function closeMenus(except) {
  document.querySelectorAll(".addmenu:not([hidden]), .swatches:not([hidden])").forEach(m => { if (m !== except) { m.hidden = true; m.previousElementSibling.setAttribute("aria-expanded", "false"); } });
}
document.addEventListener("click", e => { if (!e.target.closest(".add, .cpick")) closeMenus(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeMenus(); });
$("prog").addEventListener("click", e => {
  const open = e.target.closest("[data-open], [data-copen]");
  if (open) {
    const m = open.nextElementSibling; closeMenus(m); m.hidden = !m.hidden; open.setAttribute("aria-expanded", String(!m.hidden));
    if (!m.hidden) { m.querySelector("button").focus({ preventScroll: true }); m.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
    return;
  }
  const sw = e.target.closest("button[data-c]");
  if (sw) { blockAt(sw.closest(".blk").dataset.path).c = sw.dataset.c; render(); stale(); saveHash(); return; }
  const add = e.target.closest("[data-add]"), act = e.target.closest("[data-act]");
  if (add) {
    const list = listAt(add.closest(".add").dataset.list);
    if (countBlocks(prog) >= LIMITS.blocks) { toast(T("وصلت إلى أقصى عدد من الأوامر", "Command limit reached")); return; }
    list.push(KIND[add.dataset.add].make()); render(); stale(); saveHash(); return;
  }
  if (act) {
    const path = act.closest(".blk").dataset.path, parts = path.split("."), i = +parts.pop();
    const list = listAt(parts.length ? parts.join(".") + "." : "");
    if (act.dataset.act === "del") list.splice(i, 1);
    else { const j = act.dataset.act === "up" ? i - 1 : i + 1; if (j < 0 || j >= list.length) return; [list[i], list[j]] = [list[j], list[i]]; }
    render(); stale(); saveHash();
  }
});
/* − / ＋ : tap = one step; hold = keeps stepping, faster after a moment */
function bump(btn) {
  const inp = btn.parentNode.querySelector("input"), lo = +inp.min, hi = +inp.max;
  const v = Math.min(hi, Math.max(lo, (Math.round(+inp.value) || 0) + +btn.dataset.step));
  if (String(v) === inp.value) return false;
  inp.value = v; inp.dispatchEvent(new Event("change", { bubbles: true })); return true;
}
let holdT = null, held = false;
function stopHold() { clearTimeout(holdT); holdT = null; }
$("prog").addEventListener("pointerdown", e => {
  const btn = e.target.closest("[data-step]"); if (!btn) return;
  held = false; stopHold();
  let delay = 450, n = 0;
  const tick = () => { held = true; if (!bump(btn)) return stopHold(); n++; holdT = setTimeout(tick, n > 8 ? 40 : 110); };
  holdT = setTimeout(tick, delay);
});
["pointerup", "pointercancel", "pointerleave"].forEach(ev => $("prog").addEventListener(ev, stopHold));
$("prog").addEventListener("click", e => {
  const btn = e.target.closest("[data-step]"); if (!btn) return;
  e.stopPropagation();
  if (held) { held = false; return; }               // the hold already stepped
  bump(btn);
}, true);
$("prog").addEventListener("contextmenu", e => { if (e.target.closest("[data-step]")) e.preventDefault(); });
function countBlocks(list) { return list.reduce((n, b) => n + 1 + (b.body ? countBlocks(b.body) : 0) + (b.alt ? countBlocks(b.alt) : 0), 0); }
// does this loop's lap get asked by an «if» inside it? (then the code view names its counter)
function lapUsed(list, up) {
  return list.some(b => (b.t === "if" && ((b.lv || 0) === up || lapUsed(b.body, up) || lapUsed(b.alt, up))) || (b.t === "repeat" && lapUsed(b.body, up + 1)));
}

/* ---------------- code view ---------------- */
let codeKind = "logo";
function logoCode(list, ind, depth = 0) {
  return list.map(b => {
    if (b.t === "shape") return logoShape(b, ind);
    const p = " ".repeat(ind);
    if (b.t === "color" && b.c === "random") return `${p}SETPENCOLOR 1 + RANDOM 15   ; ${T("لون عشوائي واحد", "one random colour")}`;
    if (b.t === "fd") return `${p}FD ${b.n}`;
    if (b.t === "bk") return `${p}BK ${b.n}`;
    if (b.t === "pen") return `${p}${b.p === "up" ? "PU" : "PD"}` + ((b.w || 1) !== 1 || (b.s && b.s !== "solid") ? `\n${p}SETPENSIZE ${b.w || 1}` : "") +
      (b.s && b.s !== "solid" ? `   ; ${T(`${STYLES[b.s].word[0]}: لا يوجد أمر له في Logo، يظهر في الصفحة فقط`, `${STYLES[b.s].word[1]}: Logo has no command for it; shown on the page only`)}` : "");
    if (b.t === "turn") return `${p}${b.dir === "l" ? "LT" : "RT"} ${b.deg}`;
    if (b.t === "color") return `${p}SETPENCOLOR ${COLORS[b.c] ? (COLORS[b.c].logo || '"' + COLORS[b.c].en) : rgbList(colVal(b.c))}`;
    if (b.t === "repeat") return `${p}REPEAT ${b.n} [\n${lapUsed(b.body, 0) ? `${p}  MAKE "${VARS[depth]} REPCOUNT\n` : ""}${logoCode(b.body, ind + 2, depth + 1)}\n${p}]`;
    if (b.t === "if") {
      const v = ":" + VARS[Math.max(0, depth - 1 - (b.lv || 0))], c = TESTS[b.k].logo(v, b.n);
      const then = `[\n${logoCode(b.body, ind + 2, depth)}\n${p}]`;
      return b.alt.length ? `${p}IFELSE ${c} ${then} [\n${logoCode(b.alt, ind + 2, depth)}\n${p}]` : `${p}IF ${c} ${then}`;
    }
  }).join("\n");
}
function logoShape(b, ind) {
  const p = " ".repeat(ind), s = SHAPES[b.shape];
  if (s.circle) return `${p}REPEAT 36 [FD ${(Math.PI * b.size / 36).toFixed(2)} RT 10]`;
  if (s.star) return `${p}REPEAT 5 [FD ${b.size} RT 144]`;
  return `${p}REPEAT ${s.n} [FD ${b.size} RT ${+(360 / s.n).toFixed(2)}]`;
}
function pyCode(list, ind, depth = 0) {
  return list.map(b => {
    const p = " ".repeat(ind);
    if (b.t === "shape") { const s = SHAPES[b.shape];
      if (s.circle) return `${p}circle_shape(${b.size})`;
      if (s.star) return `${p}star(${b.size})`;
      return `${p}polygon(${s.n}, ${b.size})`; }
    if (b.t === "fd") return `${p}t.forward(${b.n})`;
    if (b.t === "bk") return `${p}t.backward(${b.n})`;
    if (b.t === "pen") return `${p}t.${b.p === "up" ? "penup" : "pendown"}()` + ((b.w || 1) !== 1 || (b.s && b.s !== "solid") ? `\n${p}t.pensize(${b.w || 1})` : "") +
      (penStyled ? `\n${p}dash = ${b.s && b.s !== "solid" ? STYLES[b.s].py : "None"}` : "");
    if (b.t === "turn") return `${p}t.${b.dir === "l" ? "left" : "right"}(${b.deg})`;
    if (b.t === "color") return b.c === "random" ? `${p}t.pencolor(random.choice(COLORS))   # ${T("لون عشوائي واحد", "one random colour")}` : `${p}t.pencolor("${COLORS[b.c] ? (COLORS[b.c].py || COLORS[b.c].en) : colVal(b.c)}")`;
    if (b.t === "repeat") {                         // laps count from 1, as on the page
      const head = lapUsed(b.body, 0) ? `${p}for ${VARS[depth]} in range(1, ${b.n + 1}):` : `${p}for _ in range(${b.n}):`;
      return `${head}\n${b.body.length ? pyCode(b.body, ind + 4, depth + 1) : p + "    pass"}`;
    }
    if (b.t === "if") {
      const v = VARS[Math.max(0, depth - 1 - (b.lv || 0))];
      return `${p}if ${TESTS[b.k].py(v, b.n)}:\n${b.body.length ? pyCode(b.body, ind + 4, depth) : p + "    pass"}` +
        (b.alt.length ? `\n${p}else:\n${pyCode(b.alt, ind + 4, depth)}` : "");
    }
  }).join("\n");
}
function renderCode() {

  $("code").textContent = codeKind === "logo" ? (logoCode(prog, 0) || "; " + T("فارغ", "empty"))
    : pyProgram();
}
let penStyled = false;                              // the program uses dashed or dotted lines: Python gets a small helper for them
const anyStyle = list => list.some(b => (b.t === "pen" && b.s && b.s !== "solid") || (b.body && anyStyle(b.body)) || (b.alt && anyStyle(b.alt)));
function pyProgram() {                            // only the helpers this program uses (18 Dec 2026)
  penStyled = anyStyle(prog);
  let body = pyCode(prog, 0); const use = w => body.includes(w + "(");
  const head = [(body.includes("random.") ? "import random\n" : "") + "import turtle\nt = turtle.Turtle()\nt.speed(0)"];
  if (body.includes("COLORS")) head.push(`COLORS = ${JSON.stringify(PALETTE).replace(/,/g, ", ")}`);
  if (use("polygon")) head.push("def polygon(n, size):\n    for _ in range(n):\n        t.forward(size)\n        t.right(360 / n)");
  if (use("star")) head.push("def star(size):\n    for _ in range(5):\n        t.forward(size)\n        t.right(144)");
  if (use("circle_shape")) head.push("def circle_shape(d):\n    for _ in range(36):\n        t.forward(3.14159 * d / 36)\n        t.right(10)");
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

/* ---------------- examples ---------------- */
let chosen = null;                                // index of the example now in "Your program"
function summary(list) {                          // one short line, e.g. «كرّر 36: مربع 150، استدر 10°»
  return list.map(b => {
    if (b.t === "shape") return `${T(SHAPES[b.shape].ar, SHAPES[b.shape].en)} ${b.size}`;
    if (b.t === "fd") return `${T("تقدّم", "forward")} ${b.n}`;
    if (b.t === "bk") return `${T("ارجع", "back")} ${b.n}`;
    if (b.t === "pen") return (b.p === "up" ? T("ارفع القلم", "pen up") : T("أنزل القلم", "pen down")) + penExtra(b);
    if (b.t === "turn") return T(`استدر ${b.deg}`, `turn ${b.deg}°`);
    if (b.t === "color") return `${T("لون", "colour")}: ${b.c === "random" ? T(COLORS.random.ar, COLORS.random.en) : colName(b.c)}`;
    if (b.t === "repeat") return `${T("كرّر", "repeat")} ${b.n}: ${summary(b.body)}`;
    if (b.t === "if") return T(`إذا اللفة ${condText(b)} (${summary(b.body)})`, `if the lap ${condText(b)} (${summary(b.body)})`) +
      (b.alt.length ? T(` وإلا (${summary(b.alt)})`, ` else (${summary(b.alt)})`) : "");
  }).join(T("، ", ", "));
}
function thumb(cv, p) {
  const g = cv.getContext("2d"), n = cv.width, c = compile(p), segs = c.segs;
  let a = Infinity, b = Infinity, cc = -Infinity, d = -Infinity;
  for (const s of segs) { a = Math.min(a, s[0], s[2]); b = Math.min(b, s[1], s[3]); cc = Math.max(cc, s[0], s[2]); d = Math.max(d, s[1], s[3]); }
  const k = (n - 16) / Math.max(cc - a, d - b, 1), ox = n / 2 - k * (a + cc) / 2, oy = n / 2 - k * (b + d) / 2;
  g.clearRect(0, 0, n, n); const lw = segs.length > 5000 ? .5 : .8; g.globalAlpha = .85;
  for (const s of segs) { if (!s[4]) continue; g.strokeStyle = s[4]; lineStyle(g, s, lw, k); g.beginPath(); g.moveTo(ox + k * s[0], oy + k * s[1]); g.lineTo(ox + k * s[2], oy + k * s[3]); g.stroke(); }
}
function renderExamples() {
  $("examples").innerHTML = EXAMPLES.map((x, i) => `<button type="button" class="excard${i === chosen ? " on" : ""}" data-ex="${i}">
    <canvas width="240" height="240"></canvas><b>${L === "ar" ? x.ar : x.en}</b><small>${summary(x.p)}</small></button>`).join("");
  document.querySelectorAll(".excard canvas").forEach((cv, i) => thumb(cv, EXAMPLES[i].p));
  renderFrom();
}
function renderFrom() {
  $("from").textContent = chosen === null ? "" : T(`نسخة من المثال «${EXAMPLES[chosen].ar}»: غيّر الأرقام وجرّب، فالمثال الأصلي لا يتغيّر.`,
    `A copy of the example “${EXAMPLES[chosen].en}”: change the numbers and try; the example itself stays as it is.`);
}
$("examples").addEventListener("click", e => {
  const b = e.target.closest("[data-ex]"); if (!b) return;
  chosen = +b.dataset.ex; prog = JSON.parse(JSON.stringify(EXAMPLES[chosen].p));
  document.querySelectorAll(".excard").forEach(x => x.classList.toggle("on", x === b));
  render(); renderFrom(); saveHash(); if ($("exDlg").open) $("exDlg").close();
  document.dispatchEvent(new CustomEvent("turtle:drawing"));                                     // phone: go to the 🎨 tab (phone.js)
  document.querySelector(".panel").scrollTo({ top: 0 });
  start();
});
$("exOpen").onclick = () => $("exDlg").showModal();
$("exClose").onclick = () => $("exDlg").close();
$("exDlg").addEventListener("click", e => { const r = $("exDlg").getBoundingClientRect();         // tap outside = close
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) $("exDlg").close(); });
$("blank").onclick = () => {
  chosen = null; prog = []; document.querySelectorAll(".excard.on").forEach(x => x.classList.remove("on"));
  render(); renderFrom(); saveHash(); stale(); clearInk(); job = null; showInfo(T("ابدأ بإضافة أمر: «ارسم شكلًا» مثلًا.", "Start by adding a command, e.g. “Draw a shape”."));
};

/* ---------------- share, image, link ---------------- */
const enc = o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const dec = s => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/")))));
function saveHash() { history.replaceState(null, "", "#p=" + enc(prog)); }
function loadHash() {
  const m = location.hash.match(/p=([A-Za-z0-9_-]+)/); if (!m) return false;
  try { const p = sanitize(dec(m[1])); if (p.length) { prog = p; return true; } } catch (e) {}
  return false;
}
$("share").onclick = async () => {
  const b = $("share"); if (b.disabled) return; b.disabled = true;
  saveHash(); const url = location.href;
  try {
    if (navigator.share && matchMedia("(pointer:coarse)").matches) await navigator.share({ title: document.title, text: T("انظر ماذا رسمت السلحفاة!", "See what the turtle drew!"), url });
    else { await navigator.clipboard.writeText(url); toast(T("تم نسخ الرابط ✓", "Link copied ✓")); }
  } catch (e) { if (e && e.name !== "AbortError") toast(T("انسخ الرابط من شريط العنوان", "Copy the link from the address bar")); }
  b.disabled = false;
};
$("save").onclick = () => {
  if (!job || !job.done) { toast(T("ارسم أولًا", "Draw first")); return; }
  const b = $("save"); if (b.disabled) return; b.disabled = true;
  const c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, N, N); g.drawImage($("ink"), 0, 0);
  g.font = "700 26px Tajawal, Arial, sans-serif"; g.fillStyle = "rgba(15,27,45,.55)"; g.textAlign = "left"; g.fillText("qeuapps.com/turtle", 24, N - 26);
  c.toBlob(blob => {
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "turtle-qeuapps.png"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000); b.disabled = false;
  }, "image/png");
};

/* ---------------- share to vote: a picture card for a WhatsApp group ---------------- */
// WhatsApp cannot be told to create a poll by a website, so the card carries the way to vote (a 👍 reaction).
// The picture is made here, on the device, and shared alone (iPhone may drop a picture sent together with text).
const VKEY = "qapps-turtle-vote";
let cardFont = null;
function loadCardFont() {
  if (!cardFont) cardFont = Promise.all([["800", "Tajawal-ExtraBold"], ["700", "Tajawal-Bold"]].map(([w, f]) =>
    new FontFace("TajawalCard", `url(/assets/fonts/tajawal/${f}.ttf)`, { weight: w }).load().then(ff => document.fonts.add(ff)))).catch(() => {});
  return cardFont;
}
let cardLogo = null;
function loadLogo() {
  if (!cardLogo) cardLogo = new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = "/assets/img/brand/logo.svg"; });
  return cardLogo;
}
function fitText(g, s, maxW) { if (g.measureText(s).width <= maxW) return s; while (s.length > 1 && g.measureText(s + "…").width > maxW) s = s.slice(0, -1); return s + "…"; }
async function makeCard(name, num) {
  await loadCardFont(); const logo = await loadLogo();
  const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  const F = (w, px) => `${w} ${px}px TajawalCard, Tajawal, "Noto Sans Arabic", Arial, sans-serif`, rtl = L === "ar";
  g.fillStyle = "#f7f3ea"; g.fillRect(0, 0, W, H); g.direction = rtl ? "rtl" : "ltr"; g.textBaseline = "middle";
  // number pill and name
  g.font = F(800, 54); const pill = T(`رقم ${num}`, `No. ${num}`), pw = g.measureText(pill).width + 64;
  const px = rtl ? 60 : W - 60 - pw;
  g.fillStyle = "#e4572e"; g.beginPath(); g.roundRect(px, 46, pw, 88, 44); g.fill();
  g.fillStyle = "#fff"; g.textAlign = "center"; g.fillText(pill, px + pw / 2, 92);
  g.fillStyle = "#1f2328"; g.font = F(800, 46); g.textAlign = rtl ? "right" : "left";
  const who = name ? T(`رسمة: ${name}`, `Drawing by ${name}`) : T("رسمتي", "My drawing");
  g.fillText(fitText(g, who, W - 120 - pw - 30), rtl ? W - 60 : 60, 92);
  // the drawing on a white panel (same segments and colours as on screen)
  const P = 900, x0 = 90, y0 = 170;
  g.save(); g.shadowColor = "rgba(31,35,40,.25)"; g.shadowBlur = 40; g.shadowOffsetY = 16; g.fillStyle = "#fff";
  g.beginPath(); g.roundRect(x0, y0, P, P, 36); g.fill(); g.restore();
  const segs = job && job.segs.length ? job.segs : compile(prog).segs;
  let a = Infinity, b = Infinity, cc = -Infinity, d = -Infinity;
  for (const s of segs) { a = Math.min(a, s[0], s[2]); b = Math.min(b, s[1], s[3]); cc = Math.max(cc, s[0], s[2]); d = Math.max(d, s[1], s[3]); }
  const k = Math.min(3 * P / N, (P - 90) / Math.max(cc - a, d - b, 1)), ox = x0 + P / 2 - k * (a + cc) / 2, oy = y0 + P / 2 - k * (b + d) / 2;
  g.lineCap = "round"; const lw = segs.length > 20000 ? 1.2 : 2.2; g.globalAlpha = segs.length > 20000 ? .75 : .92;
  for (const s of segs) { if (!s[4]) continue; g.strokeStyle = s[4]; lineStyle(g, s, lw, k); g.beginPath(); g.moveTo(ox + k * s[0], oy + k * s[1]); g.lineTo(ox + k * s[2], oy + k * s[3]); g.stroke(); }
  g.globalAlpha = 1;
  // program, way to vote, brand
  g.textAlign = "center"; g.fillStyle = "#5b6470"; g.font = F(700, 34); g.fillText(fitText(g, summary(prog), W - 140), W / 2, 1122);
  g.fillStyle = "#0F1B2D"; g.font = F(800, 50); g.fillText(T("أعجبتك؟ صوّت بتفاعل 👍", "Like it? Vote with a 👍 reaction"), W / 2, 1200);
  g.font = F(800, 32); g.direction = "ltr";
  g.fillStyle = "#4f46e5"; g.textAlign = "right"; g.fillText("qeuapps.com/turtle 🐢", W - 60, 1296);
  g.fillStyle = "#1f2328"; g.textAlign = "left";
  if (logo) g.drawImage(logo, 60, 1274, 44, 44);
  g.fillText("Q Apps", logo ? 116 : 60, 1296);
  return new Promise(ok => c.toBlob(ok, "image/png"));
}
let voteBusy = false, prevUrl = null, prevT = null;
function setBusy(btn, on, label) {
  btn.disabled = on;
  if (on) { btn.dataset.html = btn.innerHTML; btn.innerHTML = `<span class="spin"></span>${label}`; }
  else if (btn.dataset.html) btn.innerHTML = btn.dataset.html;
}
function readVote() {
  const n = Math.min(99, Math.max(1, Math.round(+$("voteNum").value) || 1));
  return { name: $("voteName").value.trim().slice(0, 24), num: n };
}
async function refreshPreview() {
  const { name, num } = readVote(), blob = await makeCard(name, num);
  if (prevUrl) URL.revokeObjectURL(prevUrl); prevUrl = URL.createObjectURL(blob); $("votePrev").src = prevUrl;
  return blob;
}
$("vote").onclick = async () => {
  const b = $("vote"); if (voteBusy) return;
  if (!(job && job.segs.length) && !compile(prog).segs.length) { toast(T("ارسم شيئًا أولًا", "Draw something first")); return; }
  voteBusy = true; setBusy(b, true, T("يجهّز الصورة…", "Preparing the picture…"));
  try {
    let saved = {}; try { saved = JSON.parse(localStorage.getItem(VKEY) || "{}"); } catch (e) {}
    $("voteName").value = saved.name || ""; $("voteNum").value = saved.next || 1;
    await refreshPreview();
    $("voteDlg").showModal();
  } finally { voteBusy = false; setBusy(b, false); }
};
["input", "change"].forEach(ev => $("voteForm").addEventListener(ev, e => {
  if (e.target.id !== "voteName" && e.target.id !== "voteNum") return;
  clearTimeout(prevT); prevT = setTimeout(refreshPreview, 250);
}));
$("voteCancel").onclick = () => $("voteDlg").close();
$("voteGo").onclick = async () => {
  const b = $("voteGo"); if (b.disabled) return;
  setBusy(b, true, T("يجهّز…", "Preparing…"));
  const { name, num } = readVote();
  try {
    const blob = await makeCard(name, num);
    const file = new File([blob], `turtle-${num}.png`, { type: "image/png" });
    let shared = false;
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); shared = true; }
      catch (e) { if (e && e.name === "AbortError") { setBusy(b, false); return; } }
    }
    if (!shared) {                                   // no picture sharing here (e.g. Firefox, Linux): save it instead
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      toast(T("حُفظت الصورة: أرسلها إلى الجروب من واتساب", "Picture saved: send it to the group from WhatsApp"));
    }
    try { localStorage.setItem(VKEY, JSON.stringify({ name, next: Math.min(99, num + 1) })); } catch (e) {}
    $("voteDlg").close();
  } finally { setBusy(b, false); }
};

/* ---------------- language ---------------- */
function applyLang() {
  html.lang = L; html.dir = L === "ar" ? "rtl" : "ltr"; html.dataset.lang = L;
  render(); renderExamples(); setRun(runState === "busy" ? "draw" : runState); tips();
}
// computers: the buttons under the drawing show only icons; the name appears when the mouse is over one
function tips() {
  document.querySelectorAll(".side .lbl").forEach(l => {
    const own = l.querySelector(L === "ar" ? "[data-ar]" : "[data-en]"), host = l.closest("button, label");
    if (host) host.dataset.tip = (own || l).textContent.trim();
  });
}
$("lang").onclick = () => { L = L === "ar" ? "en" : "ar"; try { localStorage.setItem("qapps-lang", L); } catch (e) {} applyLang(); };

/* ---------------- misc ---------------- */
function showInfo(s, warn) { $("info").textContent = s; $("info").classList.toggle("warn", !!warn); }
let tt; function toast(s) { const el = $("toast"); el.textContent = s; el.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("show"), 2200); }

// 🎨 themes (owner, 17 Dec 2026): the visitor picks the colours they like; kept on this device only
const THEMES = [
  { k: "classic", ar: "كلاسيكي", en: "Classic", bar: "#0F1B2D", bg: "#f7f3ea" },
  { k: "night",   ar: "ليلي",    en: "Night",   bar: "#0b1220", bg: "#111827" },
  { k: "sky",     ar: "سماء",    en: "Sky",     bar: "#1e4e8c", bg: "#e8f3ff" },
  { k: "candy",   ar: "حلوى",    en: "Candy",   bar: "#7c3aed", bg: "#fff0f7" },
  { k: "forest",  ar: "غابة",    en: "Forest",  bar: "#1f5135", bg: "#eef6ee" },
];
function setTheme(k) {
  const t = THEMES.find(x => x.k === k) || THEMES[0];
  if (t.k === "classic") delete html.dataset.theme; else html.dataset.theme = t.k;
  try { localStorage.setItem("qapps-turtle-theme", t.k); } catch (e) {}
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = t.bar;
  renderThemes();
}
function renderThemes() {
  const cur = html.dataset.theme || "classic";
  $("themes").innerHTML = THEMES.map(t => `<button type="button" class="theme${t.k === cur ? " on" : ""}" data-theme="${t.k}">
    <i style="background:${t.bg};--tb:${t.bar}"></i>${L === "ar" ? t.ar : t.en}</button>`).join("");
}
$("themeBtn").onclick = () => { renderThemes(); $("themeDlg").showModal(); };
$("themeClose").onclick = () => $("themeDlg").close();
$("themes").addEventListener("click", e => { const b = e.target.closest("[data-theme]"); if (b) setTheme(b.dataset.theme); });
$("themeDlg").addEventListener("click", e => { const r = $("themeDlg").getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) $("themeDlg").close(); });
{ const t = THEMES.find(x => x.k === (html.dataset.theme || "classic")); const m = document.querySelector('meta[name="theme-color"]'); if (t && m) m.content = t.bar; }

// «?»: what the buttons mean (computers and phones)
$("help").onclick = () => $("helpDlg").showModal();
$("helpClose").onclick = () => $("helpDlg").close();
$("helpDlg").addEventListener("click", e => { const r = $("helpDlg").getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) $("helpDlg").close(); });

// the biggest drawing the screen allows (owner, 17 Dec 2026), with the strip of buttons under it — or beside it on a
// phone held sideways. Sizes are fixed while you work, so nothing moves.
function fitStage() {
  const c = $("canvases"), st = c.closest(".stagecard"), side = st.querySelector(".side");
  if (!st.offsetParent) return;                                  // phone, another tab is open: fit when it comes back
  const row = getComputedStyle(st).flexDirection.startsWith("row"), cs = getComputedStyle(st);
  const padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + 4, padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + 4;
  let w = PHONE.matches ? st.clientWidth                                                     // phone: the whole screen width
    : st.parentNode.getBoundingClientRect().width - st.previousElementSibling.getBoundingClientRect().width - 32;   // computer: the grid column
  let h = st.clientHeight;
  if (row) w -= side.offsetWidth + 10; else h -= side.offsetHeight + 8;
  const size = Math.floor(Math.max(200, Math.min(w - padX, h - padY)));
  c.style.width = size + "px";
  side.style.width = row ? "" : size + "px";
}
addEventListener("resize", fitStage);
PHONE.addEventListener("change", fitStage);
window.Turtle = { start, fit: fitStage, busy: () => runState === "busy" };   // used by phone.js
if (!loadHash()) chosen = 0;
applyLang();
fitStage();
start();
})();
