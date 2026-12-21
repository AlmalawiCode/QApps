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
  if (!PHONE.matches) { c.style.width = "1px"; side.style.width = out.style.width = ""; }   // measure the place with the paper out of the way (a wide paper would squeeze the program)
  let w = PHONE.matches ? st.clientWidth                                                     // phone: the whole screen width
    : st.parentNode.getBoundingClientRect().width - st.previousElementSibling.getBoundingClientRect().width - 32;   // computer: the grid column
  if (!PHONE.matches) {                                                                     // computer: what is left beside the program (the bar between them can be moved)
    const pan = document.querySelector(".panel"), wr = getComputedStyle(st.parentNode);
    w = Math.floor(st.parentNode.clientWidth - parseFloat(wr.paddingLeft) - parseFloat(wr.paddingRight) - pan.getBoundingClientRect().width - parseFloat(wr.columnGap || 0));
  }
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
  const pw = !PHONE.matches && !row ? Math.max(size, full) : size;   // computer: the paper is as wide as its place (the drawing stays a square in its middle)
  c.style.width = pw + "px"; c.style.height = size + "px";
  if (tb && !row && !wide) tb.style.width = pw + "px";
  side.style.width = row ? "" : (wide ? full : pw) + "px";
  out.style.width = row ? "" : pw + "px";
  placeSplit();
}

/* ---------------- the movable bar between the program and the drawing (computers) ----------------
   Owner, 21 Dec 2026: «the barrier between the code and the area of drawing to be movable», so a long command gets room.
   Drag it, or use the arrow keys on it; a double click puts it back. The width is remembered on this computer. */
const SPLITKEY = "turtle.panelw";
function panelRoom() { const wr = $("canvases").closest(".stagecard").parentNode; return [300, Math.max(300, wr.clientWidth - 420)]; }   // the drawing keeps 400 px at least
function setPanelW(px, keep) {
  const wr = $("canvases").closest(".stagecard").parentNode;
  if (px == null) wr.style.removeProperty("--panelw");
  else { const [lo, hi] = panelRoom(); px = Math.round(Math.min(hi, Math.max(lo, px))); wr.style.setProperty("--panelw", px + "px"); }
  if (keep) try { px == null ? localStorage.removeItem(SPLITKEY) : localStorage.setItem(SPLITKEY, String(Math.round(px))); } catch (e) {}
  fitStage();
}
function placeSplit() {
  const sp = $("split"); if (!sp) return;
  const pan = document.querySelector(".panel"), wr = pan.parentNode, r = pan.getBoundingClientRect(), w = wr.getBoundingClientRect();
  if (PHONE.matches || !pan.offsetParent) { sp.hidden = true; return; }
  sp.hidden = false; const rtl = getComputedStyle(wr).direction === "rtl", gap = parseFloat(getComputedStyle(wr).columnGap || 14);
  sp.style.left = ((rtl ? r.left - gap / 2 : r.right + gap / 2) - w.left - 7) + "px"; sp.style.top = (r.top - w.top) + "px"; sp.style.height = r.height + "px";
  sp.setAttribute("aria-valuenow", Math.round(r.width));
}
(function () {
  const pan = document.querySelector(".panel"), wr = pan.parentNode, sp = document.createElement("div");
  sp.id = "split"; sp.className = "split"; sp.tabIndex = 0; sp.setAttribute("role", "separator"); sp.setAttribute("aria-orientation", "vertical");
  sp.title = sp.ariaLabel = T("اسحب لتوسيع البرنامج أو تضييقه (نقرتان: يعود كما كان)", "Drag to make the program wider or narrower (double click: back)");
  wr.appendChild(sp);
  const widthAt = x => { const w = wr.getBoundingClientRect(), cs = getComputedStyle(wr), gap = parseFloat(cs.columnGap || 14) / 2;
    return cs.direction === "rtl" ? w.right - parseFloat(cs.paddingRight) - x - gap : x - w.left - parseFloat(cs.paddingLeft) - gap; };
  let drag = false;
  sp.addEventListener("pointerdown", e => { drag = true; sp.setPointerCapture(e.pointerId); sp.classList.add("on"); document.body.classList.add("splitting"); e.preventDefault(); });
  sp.addEventListener("pointermove", e => { if (drag) setPanelW(widthAt(e.clientX)); });
  const end = e => { if (!drag) return; drag = false; sp.classList.remove("on"); document.body.classList.remove("splitting"); setPanelW(widthAt(e.clientX), true); };
  sp.addEventListener("pointerup", end); sp.addEventListener("pointercancel", end);
  sp.addEventListener("dblclick", () => setPanelW(null, true));
  sp.addEventListener("keydown", e => { const k = e.key; if (k !== "ArrowLeft" && k !== "ArrowRight" && k !== "Home") return; e.preventDefault();
    if (k === "Home") return setPanelW(null, true);
    const rtl = getComputedStyle(wr).direction === "rtl", d = (k === "ArrowLeft") === rtl ? 24 : -24; setPanelW(pan.getBoundingClientRect().width + d, true); });
  let saved = null; try { saved = +localStorage.getItem(SPLITKEY) || null; } catch (e) {}
  if (saved && !PHONE.matches) wr.style.setProperty("--panelw", Math.round(Math.min(panelRoom()[1], Math.max(300, saved))) + "px");
})();
addEventListener("resize", () => { const wr = document.querySelector(".panel").parentNode, v = parseFloat(wr.style.getPropertyValue("--panelw")); if (v) { const [lo, hi] = panelRoom(); wr.style.setProperty("--panelw", Math.min(hi, Math.max(lo, v)) + "px"); } fitStage(); });

PHONE.addEventListener("change", fitStage);

// speed: the button shows the number; a tap opens ten big numbers and a long slider (owner, 21 Dec 2026).
// #speed stays the one real value (draw.js and live.js read it); computers keep it on the bar as well.
(function () {
  const sl = $("speed"), bt = $("spbtn"); if (!sl || !bt) return;
  const pn = document.createElement("div"); pn.className = "sppanel"; pn.id = "sppanel"; pn.hidden = true;
  pn.innerHTML = '<div class="spgrid"></div><div class="spends"><span>🐢</span><span>🐇</span></div><input type="range" id="speed2" min="1" max="10">';
  document.body.appendChild(pn);
  const grid = pn.firstChild, s2 = pn.querySelector("input");
  s2.setAttribute("aria-label", T("السرعة", "Speed")); bt.title = T("السرعة: اختر رقمًا", "Speed: pick a number"); bt.setAttribute("aria-label", bt.title);
  for (let i = 1; i <= 10; i++) { const b = document.createElement("button"); b.type = "button"; b.textContent = i; b.dataset.sp = i; grid.appendChild(b); }
  const show = () => { const v = +sl.value; $("spn").textContent = v; s2.value = v; bt.querySelector(".ic").textContent = v > 5 ? "🐇" : "🐢";
    grid.querySelectorAll("button").forEach(b => b.classList.toggle("on", +b.dataset.sp === v)); };
  const set = v => { sl.value = v; sl.dispatchEvent(new Event("input", { bubbles: true })); };
  const close = () => { pn.hidden = true; bt.setAttribute("aria-expanded", "false"); };
  const open = () => { pn.hidden = false; show(); const r = bt.getBoundingClientRect(), w = pn.offsetWidth, h = pn.offsetHeight;
    let y = r.top - h - 8; if (y < 8) y = Math.max(8, Math.min(innerHeight - h - 8, r.bottom + 8));
    pn.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + "px"; pn.style.top = y + "px"; bt.setAttribute("aria-expanded", "true"); };
  bt.addEventListener("click", () => pn.hidden ? open() : close());
  grid.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { set(+b.dataset.sp); close(); } });
  s2.addEventListener("input", () => set(+s2.value));
  sl.addEventListener("input", show);
  document.addEventListener("pointerdown", e => { if (!pn.hidden && !pn.contains(e.target) && !bt.contains(e.target)) close(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
  addEventListener("resize", close);
  show();
})();

// the grid button on the paper (draw.js: setGrid, drawGrid); the choice is remembered on this device
(function () { const b = $("gridBtn"); if (!b) return; b.addEventListener("click", e => { e.stopPropagation(); setGrid(!gridOn); }); setGrid(gridOn); })();
// the chip on the paper: «bigger than the paper» zooms out until it all shows; «zoomed out» goes back to the big size (draw.js: setZoom)
(function () { const n = $("fitNote"); if (!n) return; n.addEventListener("click", e => { e.stopPropagation();
  setZoom(n.dataset.mode === "out" ? zoomFor((job && job.fit && job.fit.reach) || 1) : STEP0); }); })();
