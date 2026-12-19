/* © 2026 qeuapps.com (Q Apps) — جميع الحقوق محفوظة. All rights reserved. Copying or republishing without permission is not allowed. */
/* /turtle on a phone or an upright tablet: the three tabs at the bottom (owner chose 2-A and 4-A, 17 Dec 2026).
   🎨 drawing · 🧩 code · 📚 examples. The turtle itself lives in turtle.js (shared with the computer screen). */
(() => {
"use strict";
const $ = id => document.getElementById(id);
const PHONE = matchMedia("(max-width: 900px), (max-height: 500px)");

function showTab(t) {
  document.body.dataset.tab = t;
  document.querySelectorAll("#tabbar [data-tab]").forEach(b => b.classList.toggle("on", b.dataset.tab === t));
  if (t === "draw") requestAnimationFrame(() => window.Turtle && Turtle.fit());
}
$("tabbar").addEventListener("click", e => { const b = e.target.closest("[data-tab]"); if (b) showTab(b.dataset.tab); });

// 🧩 «▶ ارسم» at the bottom of the code: go to the drawing and draw at once (4-A); the ▶ button there shows the spinner
$("codeRun").onclick = () => { if (!window.Turtle || Turtle.busy()) return; showTab("draw"); requestAnimationFrame(() => Turtle.start()); };
// an example was picked (turtle.js): watch it drawn
document.addEventListener("turtle:drawing", () => { if (PHONE.matches) showTab("draw"); });

// the examples grid: its own tab on a phone, the «أمثلة جاهزة» window on a computer
function placeExamples() {
  const grid = $("examples"), cp = $("exCprt");    // (the © line goes with the grid, under it)
  if (PHONE.matches) { if (grid.parentNode !== $("exPanel")) $("exPanel").appendChild(grid); }
  else if (grid.parentNode !== $("exDlg")) $("exDlg").appendChild(grid);
  if (cp) grid.after(cp);
}
PHONE.addEventListener("change", () => { placeExamples(); showTab(document.body.dataset.tab || "draw"); });
placeExamples();
showTab("draw");
})();
