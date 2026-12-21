/* © 2026 qeuapps.com (Q Apps) — جميع الحقوق محفوظة. All rights reserved. Copying or republishing without permission is not allowed. */
/* gallery.js — the examples window: cards with small drawings, choosing one, «صفحة فارغة».
   Holds: chosen (index of the example now in «برنامجك»), exProg() (a copy of an example, its texts in the page's language),
   summary() (one line per program), screenThumb() (the card of a program that only prints), thumb() (an endless program:
   its first lap only, at the fixed time 10:10:30), exCard(), renderExamples() (cards grouped by EXCATS, in each
   section's own order when it has one), renderFrom(). Written texts («اكتب على الورقة») show on the cards too (paintText).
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
    if (b.t === "asg" || b.t === "rnd") return blockText(b);
    if (b.t === "color") return `${T("لون", "colour")}: ${b.c === "random" ? T(COLORS.random.ar, COLORS.random.en) : colName(b.c)}`;
    if (b.t === "repeat") return `${T("كرّر", "repeat")} ${fmt(b.n)}: ${summary(b.body)}`;
    if (b.t === "loop") return b.lp === "do" ? `${T("نفّذ", "do")} (${summary(b.body)}) ${loopText(b).replace(/^.*?(ثم|then)/, "$1")}` : `${loopText(b)}: ${summary(b.body)}`;
    if (b.t === "wait" || b.t === "clear" || b.t === "brk" || b.t === "print" || b.t === "write") return blockText(b);
    if (b.t === "if") return condsOf(b).map((c, i) => { const sub = isRef(c.on) ? vname(c.on) : T("اللفة", "the lap");
        return T(`${i ? " وإلا إذا" : "إذا"} ${sub} ${condText(c)} (${summary(c.body)})`, `${i ? " else if" : "if"} ${sub} ${condText(c)} (${summary(c.body)})`); }).join("") +
      (b.alt.length ? T(` وإلا (${summary(b.alt)})`, ` else (${summary(b.alt)})`) : "");
  }).join(T("، ", ", "));
}
// a copy of an example's program for «برنامجك»: its texts ([arabic, english]) in the page's language
function exProg(x) {
  const p = JSON.parse(JSON.stringify(x.p));
  const fix = list => list.forEach(b => { textsOf(b).forEach(i => { if (Array.isArray(i.s)) i.s = txtOf(i); }); kidsOf(b).forEach(fix); });
  fix(p); return p;
}
// the card of a program that prints but draws nothing («جدول الضرب»): a small «🖥️ الشاشة» with its first lines
function screenThumb(g, n, lines) {
  g.fillStyle = "#0f1b2d"; g.beginPath(); g.roundRect(8, 30, n - 16, n - 60, 16); g.fill();
  g.font = `700 17px ${TEXTFONT}`; g.textBaseline = "middle"; g.fillStyle = "#e8f0ff";
  lines.slice(0, 7).forEach((l, i) => { const rtl = rtlText(l.s); g.direction = rtl ? "rtl" : "ltr"; g.textAlign = rtl ? "right" : "left";
    g.fillText(fitText(g, l.s, n - 48), rtl ? n - 22 : 22, 52 + i * 24); });
}
function thumb(cv, p, vs) {
  // a live program's card is always the same picture: «الثانية الآن» = 10:10:30 and fixed random colours
  clockFix = THUMBTIME; let c; try { c = compile(p, null, isLive(p) ? 1 : null, vs); } finally { clockFix = null; }
  const g = cv.getContext("2d"), n = cv.width, segs = c.segs;
  if (!segs.length && c.out.n) { g.clearRect(0, 0, n, n); screenThumb(g, n, c.out.lines); return; }
  const [a, b, cc, d] = segsBox(segs);              // (written texts count with their size)
  const k = (n - 16) / Math.max(cc - a, d - b, 1), ox = n / 2 - k * (a + cc) / 2, oy = n / 2 - k * (b + d) / 2;
  g.clearRect(0, 0, n, n); g.lineCap = "round"; const lw = segs.length > 5000 ? .5 : .8; g.globalAlpha = .85;
  for (const s of segs) { if (!s[4]) continue; if (s[11]) { paintText(g, s, { k, ox, oy }, .85); continue; } g.globalAlpha = penFor(g, s) ? 1 : .85; lineStyle(g, s, lw, k); g.beginPath(); g.moveTo(ox + k * s[0], oy + k * s[1]); g.lineTo(ox + k * s[2], oy + k * s[3]); g.stroke(); }
  g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
}
function exCard(x, i) {
  VCTX = exVars(x); const sm = summary(x.p); VCTX = null;   // the example's own variable names
  return `<button type="button" class="excard${i === chosen ? " on" : ""}" data-ex="${i}">
    <canvas width="240" height="240"></canvas><b>${L === "ar" ? x.ar : x.en}</b>${x.t ? `<i class="teach">${T("يعلّم: ", "Teaches: ")}${L === "ar" ? x.t[0] : x.t[1]}</i>` : ""}<small>${esc(sm)}</small></button>`;   // esc: texts of «اطبع» may hold < > &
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
  chosen = +b.dataset.ex; prog = exProg(EXAMPLES[chosen]); vars = exVars(EXAMPLES[chosen]); autoZoom = true;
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
  chosen = null; prog = []; vars = []; paperK = STEP0; autoZoom = false; document.querySelectorAll(".excard.on").forEach(x => x.classList.remove("on"));
  render(); renderFrom(); saveHash(); stale(); job = null; clearInk(); showInfo(T("ابدأ بإضافة أمر: «ارسم شكلًا» مثلًا.", "Start by adding a command, e.g. “Draw a shape”."));
};

