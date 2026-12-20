/* © 2026 qeuapps.com (Q Apps) — جميع الحقوق محفوظة. All rights reserved. Copying or republishing without permission is not allowed. */
/* cards.js — the slim one-line cards (owner chose 1-A … 6-A, 19 Dec 2026, proposal «Compact Cards»).
   Holds:
   - the touched card: touching a card (or tabbing into it) marks it .sel, and only then its ▲▼✕ show, as a small bar above
     it (2-A), with the words of its loop level («حلقة داخلية 3», 4-A), so nothing on the page moves. The mark follows the block itself, so after ▲ or ▼
     the same card stays marked and can be moved again; ✕ or «↶ تراجع» drop the mark.
   - the number window (3-A): touching a number opens a small window with −10 − [the number] ＋ ＋10 (hold = keeps going),
     ready-made values for that kind of number, and «⌨» to type. On a phone the keyboard stays closed until «⌨».
   Depends on: core ($, T, toast), run (blockAt), editor (stepKeys, numW, COARSE, closeMenus). */
"use strict";

/* ---------------- the touched card ---------------- */
let selB = null;                                    // the block (the object in prog) whose card is touched
function applySel() {
  document.querySelectorAll("#prog .blk.sel").forEach(e => e.classList.remove("sel"));
  if (!selB) return;
  for (const e of document.querySelectorAll("#prog .blk[data-path]")) if (blockAt(e.dataset.path) === selB) { e.classList.add("sel"); return; }
  selB = null;                                      // it is gone (✕, undo, a new program)
}
function selectCard(el) {
  const blk = el && el.closest && el.closest("#prog .blk[data-path]");
  const b = blk ? blockAt(blk.dataset.path) : null;
  if (b === selB) return;
  selB = b; applySel();
}
document.addEventListener("turtle:rendered", () => { applySel(); if (popInp && !popInp.isConnected) closePop(); });
$("prog").addEventListener("pointerdown", e => { if (!e.target.closest(".ctl, .grip")) selectCard(e.target); }, true);   // ⠿ is for dragging
$("prog").addEventListener("focusin", e => { if (!e.target.closest(".ctl")) selectCard(e.target); });
document.addEventListener("pointerdown", e => {
  if (e.target.closest("#prog .blk, #numpop, .dragghost")) return;
  if (selB) { selB = null; applySel(); }
});

/* ---------------- the number window ---------------- */
const pop = document.createElement("div");
pop.id = "numpop"; pop.className = "numpop"; pop.hidden = true; pop.setAttribute("role", "dialog");
document.body.appendChild(pop);
let popInp = null, typing = false;
const numFor = btn => btn.closest("#numpop") ? popInp : btn.parentNode.querySelector("input");
// ready-made values: what a child most often wants for that kind of number
function quickFor(inp) {
  const k = inp.dataset.k, blk = inp.closest(".blk");
  const is = c => blk && blk.classList.contains(c);
  let q;
  if (inp.closest("[data-item]") || inp.closest(".hd") && is("cond") || inp.closest(".branch.elif") || inp.closest(".ft.ask") || (is("loop") && is("while"))) q = [0, 1, 2, 5, 10];
  else if (k === "deg") q = [30, 45, 60, 72, 90, 120, 144, 180];
  else if (k === "sec") q = [0.5, 1, 2, 5];
  else if (k === "w") q = [1, 2, 3, 5, 8];
  else if (k === "size") q = is("write") ? [12, 18, 24, 36, 48] : [50, 100, 150, 200];
  else if (k === "n" && is("repeat")) q = [2, 3, 4, 5, 6, 8, 10, 12, 36];
  else if (k === "n") q = [10, 50, 100, 150, 200];
  else q = [];
  return q.filter(v => v >= +inp.min && v <= +inp.max);
}
function placePop() {
  if (pop.hidden || !popInp) return;
  const r = popInp.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
  if (r.bottom < 0 || r.top > innerHeight) { closePop(); return; }   // scrolled away
  const left = Math.min(innerWidth - w - 6, Math.max(6, r.left + r.width / 2 - w / 2));
  let top = r.bottom + 6; if (top + h > innerHeight - 6) top = Math.max(6, r.top - h - 6);
  pop.style.left = left + "px"; pop.style.top = top + "px";
}
function showVal() { if (popInp) { const o = pop.querySelector(".nval"); if (o) o.textContent = popInp.value; popInp.style.width = numW(popInp.value); } }
function openPop(inp) {
  if (typing) return;
  closeMenus();
  popInp = inp;
  const st = +inp.dataset.st || 1, big = st >= 10 ? 50 : st === 0.5 ? 5 : 10, f = v => String(v);
  const b = (d, txt, lab) => `<button type="button" data-step="${d}" aria-label="${lab}">${txt}</button>`;
  pop.setAttribute("aria-label", T("غيّر الرقم", "Change the number"));
  pop.innerHTML = `<div class="nrow">${b(-big, "−" + f(big), T(`أنقص ${big}`, `Less by ${big}`))}${b(-st, "−", T("أنقص", "Less"))}` +
    `<span class="nval" aria-live="polite">${inp.value}</span>${b(st, "＋", T("زِد", "More"))}${b(big, "＋" + f(big), T(`زِد ${big}`, `More by ${big}`))}</div>` +
    `<div class="nquick">${quickFor(inp).map(v => `<button type="button" data-pq="${v}">${v}</button>`).join("")}</div>` +
    `<div class="nfoot">${inp.dataset.rok ? `<button type="button" class="nrnd" data-prnd title="${T("رقم يختاره الكمبيوتر كل مرة يعمل هذا السطر", "A number the computer picks every time this line runs")}">🎲 ${T("عشوائي", "Random")}</button>` : ""}${COARSE ? `<button type="button" class="ntype" data-ptype>⌨ ${T("اكتب الرقم", "Type it")}</button>` : ""}<button type="button" class="nok" data-pok>✓ ${T("تم", "Done")}</button></div>`;
  pop.hidden = false; inp.classList.add("popon"); placePop();
}
function closePop() {
  if (popInp) popInp.classList.remove("popon");
  pop.hidden = true; popInp = null;
}
stepKeys(pop);
pop.addEventListener("click", e => {
  const q = e.target.closest("[data-pq]");
  if (q && popInp) { popInp.value = q.dataset.pq; popInp.dispatchEvent(new Event("change", { bubbles: true })); showVal(); return; }
  if (e.target.closest("[data-prnd]") && popInp) { const i = popInp; closePop(); toRandom(i); return; }   // «🎲»: the box becomes «🎲 from … to …»
  if (e.target.closest("[data-pok]")) { const i = popInp; closePop(); if (i) i.blur(); return; }
  if (e.target.closest("[data-ptype]") && popInp) {   // the keyboard, only when asked
    const i = popInp; closePop();
    i.inputMode = i.dataset.im; i.blur(); typing = true; i.focus(); i.select();
  }
});
pop.addEventListener("pointerup", showVal);         // after a hold
$("prog").addEventListener("change", e => { if (e.target === popInp) showVal(); });
$("prog").addEventListener("focusin", e => { const i = e.target.closest(".numbox"); if (i) openPop(i); });
$("prog").addEventListener("click", e => { const i = e.target.closest(".numbox"); if (i && pop.hidden) openPop(i); });
$("prog").addEventListener("input", e => { const i = e.target.closest(".numbox"); if (i) i.style.width = numW(i.value); });
$("prog").addEventListener("focusout", e => {
  const i = e.target.closest(".numbox"); if (!i) return;
  if (typing) { typing = false; if (COARSE) i.inputMode = "none"; }
});
$("prog").addEventListener("keydown", e => {
  const i = e.target.closest(".numbox"); if (!i) return;
  if (e.key === "Enter") { e.preventDefault(); closePop(); i.blur(); }
  else if (!pop.hidden && e.key.length === 1) closePop();   // typing on a computer: the window steps aside
});
document.addEventListener("pointerdown", e => { if (!pop.hidden && !e.target.closest("#numpop") && e.target !== popInp) closePop(); }, true);
document.addEventListener("keydown", e => { if (e.key === "Escape") { closePop(); if (selB) { selB = null; applySel(); } } });
addEventListener("scroll", placePop, true);
addEventListener("resize", placePop);
