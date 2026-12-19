/* © 2026 qeuapps.com (Q Apps) — جميع الحقوق محفوظة. All rights reserved. Copying or republishing without permission is not allowed. */
/* page.js — the page around the program: language, themes, help, the size of the drawing.
   Holds: applyLang() and the AR/EN button, tips() (button names on hover), THEMES + setTheme(), the «?» window,
   fitStage() (the biggest drawing the screen allows, with «🖥️ الشاشة» under it when the program prints, and the task
   banner of task.js above it).
   Depends on: every file before it (applyLang re-renders everything). */
"use strict";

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
$("lang").onclick = () => {
  L = L === "ar" ? "en" : "ar"; try { localStorage.setItem("qapps-lang", L); } catch (e) {}
  const ex = chosen !== null && EXAMPLES[chosen].v;   // an example's variables follow the language, unless the child renamed them
  if (ex) vars.forEach(v => { const o = ex.find(x => x.id === v.id); if (o && v.name === (L === "ar" ? o.en : o.ar)) v.name = L === "ar" ? o.ar : o.en; });
  if (chosen !== null) {                            // …and so do its texts («اطبع» / «اكتب»), unless the child changed them
    const tr = new Map(), k = L === "ar" ? 0 : 1, walk = (list, f) => list.forEach(b => { textsOf(b).forEach(f); kidsOf(b).forEach(l => walk(l, f)); });
    walk(EXAMPLES[chosen].p, i => { if (Array.isArray(i.s)) tr.set(i.s[1 - k], i.s[k]); });
    walk(prog, i => { if (typeof i.s === "string" && tr.has(i.s)) i.s = tr.get(i.s); });
  }
  applyLang();
};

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
// «🖥️ الشاشة» (screen.js), when the program prints: a strip under the drawing (the drawing is a little smaller), or, on a phone
// held sideways, at the top of the button column (moved there here).
function fitStage() {
  const c = $("canvases"), st = c.closest(".stagecard"), side = st.querySelector(".side"), out = $("outBox"), tb = $("taskBar");
  if (!st.offsetParent) return;                                  // phone, another tab is open: fit when it comes back
  const row = getComputedStyle(st).flexDirection.startsWith("row"), cs = getComputedStyle(st);
  if (row && out.parentNode !== side) side.insertBefore(out, side.firstChild);
  else if (!row && out.parentNode !== st) st.insertBefore(out, side);
  if (tb && row && tb.parentNode !== side) side.insertBefore(tb, side.firstChild);   // task banner (task.js): beside the paper…
  else if (tb && !row && tb.parentNode !== st) st.insertBefore(tb, c);              // …or above it
  const padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + 4, padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + 4;
  let w = PHONE.matches ? st.clientWidth                                                     // phone: the whole screen width
    : st.parentNode.getBoundingClientRect().width - st.previousElementSibling.getBoundingClientRect().width - 32;   // computer: the grid column
  let h = st.clientHeight;
  if (row) w -= side.offsetWidth + 10; else h -= side.offsetHeight + 8 + (out.hidden ? 0 : out.offsetHeight + 8);
  let size = Math.floor(Math.max(200, Math.min(w - padX, h - padY)));
  // the task banner (task.js) above the paper: on a phone held upright it and the buttons take the whole width (a narrow banner
  // grows tall and pushes the paper away); on a computer it is as wide as the paper (its height depends on its width: measure twice)
  const full = Math.floor(w - padX), wide = !!tb && !row && PHONE.matches;
  if (wide) { tb.style.width = full + "px"; size = Math.floor(Math.max(200, Math.min(full, h - padY - tb.offsetHeight - 8))); }
  else if (tb && !row) for (let i = 0; i < 2; i++) {
    tb.style.width = size + "px"; size = Math.floor(Math.max(200, Math.min(w - padX, h - padY - tb.offsetHeight - 8)));
  }
  if (tb) tb.style.width = row ? "" : (wide ? full : size) + "px";
  c.style.width = size + "px";
  side.style.width = row ? "" : (wide ? full : size) + "px";
  out.style.width = row ? "" : size + "px";
}
addEventListener("resize", fitStage);
PHONE.addEventListener("change", fitStage);
