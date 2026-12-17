/* gallery.js — the examples window: cards with small drawings, choosing one, «صفحة فارغة».
   Holds: chosen (index of the example now in «برنامجك»), summary() (one line per program), thumb() (an endless program:
   its first lap only, at the fixed time 10:10:30), exCard(), renderExamples() (cards grouped by EXCATS, in each
   section's own order when it has one), renderFrom().
   Depends on: core, blocks, examples, state, engine, draw (lineStyle), run (start), editor (render), share (saveHash). */
"use strict";

/* ---------------- examples ---------------- */
let chosen = null;                                // index of the example now in "Your program"
function summary(list) {                          // one short line, e.g. «كرّر 36: مربع 150، استدر 10°»
  return list.map(b => {
    if (b.t === "shape") return `${T(SHAPES[b.shape].ar, SHAPES[b.shape].en)} ${fmt(b.size)}`;
    if (b.t === "fd") return `${T("تقدّم", "forward")} ${fmt(b.n)}`;
    if (b.t === "bk") return `${T("ارجع", "back")} ${fmt(b.n)}`;
    if (b.t === "pen") return (b.p === "up" ? T("ارفع القلم", "pen up") : T("أنزل القلم", "pen down")) + penExtra(b);
    if (b.t === "turn") return T(`استدر ${fmt(b.deg)}`, `turn ${fmt(b.deg)}°`);
    if (b.t === "asg") return blockText(b);
    if (b.t === "color") return `${T("لون", "colour")}: ${b.c === "random" ? T(COLORS.random.ar, COLORS.random.en) : colName(b.c)}`;
    if (b.t === "repeat") return `${T("كرّر", "repeat")} ${fmt(b.n)}: ${summary(b.body)}`;
    if (b.t === "loop") return b.lp === "do" ? `${T("نفّذ", "do")} (${summary(b.body)}) ${loopText(b).replace(/^.*?(ثم|then)/, "$1")}` : `${loopText(b)}: ${summary(b.body)}`;
    if (b.t === "wait" || b.t === "clear") return blockText(b);
    if (b.t === "if") return condsOf(b).map((c, i) => { const sub = isRef(c.on) ? vname(c.on) : T("اللفة", "the lap");
        return T(`${i ? " وإلا إذا" : "إذا"} ${sub} ${condText(c)} (${summary(c.body)})`, `${i ? " else if" : "if"} ${sub} ${condText(c)} (${summary(c.body)})`); }).join("") +
      (b.alt.length ? T(` وإلا (${summary(b.alt)})`, ` else (${summary(b.alt)})`) : "");
  }).join(T("، ", ", "));
}
function thumb(cv, p, vs) {
  // a live program's card is always the same picture: «الثانية الآن» = 10:10:30 and fixed random colours
  clockFix = THUMBTIME; let c; try { c = compile(p, null, isLive(p) ? 1 : null, vs); } finally { clockFix = null; }
  const g = cv.getContext("2d"), n = cv.width, segs = c.segs;
  let a = Infinity, b = Infinity, cc = -Infinity, d = -Infinity;
  for (const s of segs) { a = Math.min(a, s[0], s[2]); b = Math.min(b, s[1], s[3]); cc = Math.max(cc, s[0], s[2]); d = Math.max(d, s[1], s[3]); }
  const k = (n - 16) / Math.max(cc - a, d - b, 1), ox = n / 2 - k * (a + cc) / 2, oy = n / 2 - k * (b + d) / 2;
  g.clearRect(0, 0, n, n); g.lineCap = "round"; const lw = segs.length > 5000 ? .5 : .8; g.globalAlpha = .85;
  for (const s of segs) { if (!s[4]) continue; g.strokeStyle = s[4]; lineStyle(g, s, lw, k); g.beginPath(); g.moveTo(ox + k * s[0], oy + k * s[1]); g.lineTo(ox + k * s[2], oy + k * s[3]); g.stroke(); }
}
function exCard(x, i) {
  VCTX = exVars(x); const sm = summary(x.p); VCTX = null;   // the example's own variable names
  return `<button type="button" class="excard${i === chosen ? " on" : ""}" data-ex="${i}">
    <canvas width="240" height="240"></canvas><b>${L === "ar" ? x.ar : x.en}</b>${x.t ? `<i class="teach">${T("يعلّم: ", "Teaches: ")}${L === "ar" ? x.t[0] : x.t[1]}</i>` : ""}<small>${sm}</small></button>`;
}
function renderExamples() {
  $("examples").innerHTML = EXCATS.map(([c, ar, en, order], n) => {
    const ids = EXAMPLES.map((x, i) => i).filter(i => EXAMPLES[i].cat === c);
    if (order) ids.sort((a, b) => (order.indexOf(a) + 1 || 999) - (order.indexOf(b) + 1 || 999));   // a section may list its own order
    const cards = ids.map(i => exCard(EXAMPLES[i], i)).join("");
    return cards && `<h3 class="exsec"><span>${n + 1}</span>${T(ar, en)}</h3><div class="exgrid">${cards}</div>`;
  }).join("");
  [...document.querySelectorAll(".excard")].sort((a, b) => a.dataset.ex - b.dataset.ex)   // drawn in the order of EXAMPLES (random colours as before)
    .forEach(b => { const x = EXAMPLES[+b.dataset.ex]; thumb(b.querySelector("canvas"), x.p, exVars(x)); });
  renderFrom();
}
function renderFrom() {
  $("from").textContent = chosen === null ? "" : T(`نسخة من المثال «${EXAMPLES[chosen].ar}»: غيّر الأرقام وجرّب، فالمثال الأصلي لا يتغيّر.`,
    `A copy of the example “${EXAMPLES[chosen].en}”: change the numbers and try; the example itself stays as it is.`);
}
$("examples").addEventListener("click", e => {
  const b = e.target.closest("[data-ex]"); if (!b) return;
  chosen = +b.dataset.ex; prog = JSON.parse(JSON.stringify(EXAMPLES[chosen].p)); vars = exVars(EXAMPLES[chosen]);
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
  chosen = null; prog = []; vars = []; document.querySelectorAll(".excard.on").forEach(x => x.classList.remove("on"));
  render(); renderFrom(); saveHash(); stale(); clearInk(); job = null; showInfo(T("ابدأ بإضافة أمر: «ارسم شكلًا» مثلًا.", "Start by adding a command, e.g. “Draw a shape”."));
};

