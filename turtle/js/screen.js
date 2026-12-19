/* © 2026 qeuapps.com (Q Apps) — جميع الحقوق محفوظة. All rights reserved. Copying or republishing without permission is not allowed. */
/* screen.js — «🖥️ الشاشة»: where «🖨️ اطبع» writes its lines (owner chose 1-A 2-A 3-A, 19 Dec 2026).
   Holds: screenOn() (the strip is shown ONLY when the program has «اطبع»; the drawing shrinks a little to make room,
   see fitStage() in page.js), outNow() (which printed lines are on the screen now), showOut() (the last LIMITS.outShow
   lines, a «…» note when older ones were dropped, the line of this step lit, scrolled to the end), the «نسخ» button.
   When a line shows:
     - a normal program: when the drawing reaches the place where it was printed (k = segments drawn before it);
     - a live program (live.js): the same, counting the «امسح الورقة» already drawn (e = job.epoch);
     - step by step: the lines printed up to this step, so going back shows the screen as it was (trace entry .o).
   It is cleared on every new run (each run has its own job.out).
   Languages: each line gets dir="auto" and unicode-bidi: plaintext (common.css), so it takes the direction of its own first
   letter: Arabic right to left, English left to right, and "70 = 7 × 10" in its natural order, whatever the page language.
   Depends on: core, blocks (usesPrint), state (prog), draw/run/live/step (job, step), page (fitStage).
   Change here: how many lines it shows -> LIMITS.outShow (core.js); its look -> .outbox in common.css (+ desktop/phone.css). */
"use strict";

let outKey = "", outJob = null, outShown = [];
// show the strip only for a program that prints; the drawing's size is computed again when it appears or goes
function screenOn() {
  const box = $("outBox"), on = usesPrint(prog);
  outKey = "";
  if (box.hidden === !on) { if (on) showOut(); return; }
  box.hidden = !on; if (on) showOut();
  fitStage();
}
// { base, end, hi, upto }: the kept lines job.out.lines[base … end) are printed by now; hi = the number of the line printed by
// this very step (step by step), upto = how many lines were printed by now in all (older ones may have left memory)
function outNow() {
  const j = job; if (!j || !j.out) return null;
  const O = j.out, ls = O.lines, first = ls.length ? ls[0].i : O.n;
  let upto, hi = -1;
  const e = step && step.trace[step.i];
  if (e) { upto = e.o; if (e.kind === "print") hi = e.o - 1; }
  else if (j.outAt != null) upto = j.outAt;                  // step by step was closed here: as it was at that step
  else {
    const seen = l => j.live ? l.e < j.epoch || (l.e === j.epoch && l.k <= j.done) : l.k <= j.done;
    let x = ls.length - 1; while (x >= 0 && !seen(ls[x])) x--;
    upto = x >= 0 ? ls[x].i + 1 : first;
  }
  const end = Math.max(0, Math.min(ls.length, upto - first));
  return { ls, base: Math.max(0, end - LIMITS.outShow), end, hi, upto };
}
function showOut() {
  const box = $("outBox"); if (!box || box.hidden) return;
  const r = outNow(), key = r ? `${r.base}:${r.end}:${r.hi}:${r.upto}:${L}` : "none:" + L;
  if (outJob === job && key === outKey) return;              // nothing new: keep the screen as it is (called every frame)
  outJob = job; outKey = key;
  const el = $("outLines"); outShown = r ? r.ls.slice(r.base, r.end) : [];
  const older = r ? r.upto - outShown.length : 0;
  $("outN").textContent = r && r.upto ? T(`الأسطر: ${r.upto}`, r.upto === 1 ? "1 line" : `${r.upto} lines`) : "";
  el.innerHTML = !outShown.length ? `<div class="oempty">${T("ما يطبعه «🖨️ اطبع» يظهر هنا.", "What “🖨️ Print” prints shows here.")}</div>`
    : (older > 0 ? `<div class="omore">… ${T(`أسطر أقدم لا تظهر: ${older} (تبقى آخر ${LIMITS.outShow} سطر)`, `${older} older lines are not shown (the last ${LIMITS.outShow} stay)`)}</div>` : "") +
      outShown.map(l => `<div class="ol${l.i === r.hi ? " hi" : ""}" dir="auto">${l.s ? esc(l.s) : "&nbsp;"}</div>`).join("");
  const lit = el.querySelector(".ol.hi");
  if (lit) el.scrollTop = lit.offsetTop - el.clientHeight / 2 + lit.offsetHeight / 2; else el.scrollTop = el.scrollHeight;   // the newest line, or this step's
}
// «نسخ»: copies the lines on the screen (busy from the first tap, as every button)
$("outCopy").onclick = async () => {
  const b = $("outCopy"); if (b.disabled) return;
  if (!outShown.length) { toast(T("الشاشة فارغة: اضغط «ارسم» أولًا", "The screen is empty: press “Draw” first")); return; }
  b.disabled = true; b.classList.add("busy");
  const text = outShown.map(l => l.s).join("\n");
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; }
  catch (e) {                                                // older browsers, or no clipboard permission: the old way
    const ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select(); try { ok = document.execCommand("copy"); } catch (e2) {} ta.remove();
  }
  toast(ok ? T("تم نسخ ما في الشاشة ✓", "Screen copied ✓") : T("لم أستطع النسخ: حدّد الأسطر وانسخها", "Could not copy: select the lines and copy them"));
  b.disabled = false; b.classList.remove("busy");
};
