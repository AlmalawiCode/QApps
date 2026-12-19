/* © 2026 qeuapps.com (Q Apps) — جميع الحقوق محفوظة. All rights reserved. Copying or republishing without permission is not allowed. */
/* drag.js — drag and drop in «برنامجك» (owner, 19 Dec 2026: "complete the process of drag and drop"; proposal choices
   1-A … 5-A of proposals/2026-12-19_Drag_and_Drop_Proposal_AR.html):
   1-A  a whole command moves with everything inside it (a loop with its body, «إذا» with all its branches), and a
        variable is dragged onto a number box, a «=» box, an item of «اطبع» / «اكتب», or the question of «إذا» / «طالما»;
   2-A  a command is dragged ONLY from its grip ⠿, so scrolling with a finger and typing in the boxes work as before;
   3-A  ▲ ▼ stay (small steps, keyboard, screen readers);
   4-A  «↶ تراجع» undoes the last change: a move, ✕, ＋, ▲ ▼, a variable dropped, «ابدأ من الصفر», an example opened;
   5-A  a new command still comes from ＋, and is then dragged to its place.
   Mouse, finger and pen all use Pointer Events (HTML5 drag and drop does not work with a finger on phones).
   While dragging: a copy of the command follows the pointer, a BLUE line shows where it will land, a RED line and a
   note say why it may not land there (inside itself, more than LIMITS.depth loops inside each other, a question about
   «اللفة» that would be left without its loop). Esc, or letting go outside the program, cancels; nothing changes.
   Depends on: core (T, $, toast, LIMITS), blocks (kidsOf, isRef), state (prog, vars), editor (listAt, blockAt via
   state, render, changed, countBlocks, xAddVar, xSaved), vars.js (vname). Loaded after editor.js and vars.js. */
"use strict";

/* ---------------- ↶ undo (4-A) ---------------- */
const UNDO_MAX = 30;
let undoStack = [];
const snapNow = () => JSON.stringify({ p: prog, v: vars });
function remember() {                                // call BEFORE a change; the same state twice is kept once
  const s = snapNow();
  if (undoStack[undoStack.length - 1] !== s) undoStack.push(s);
  if (undoStack.length > UNDO_MAX) undoStack.shift();
  undoBtn();
}
function undoBtn() { const b = $("undo"); if (b) b.disabled = !undoStack.length; }
function undoLast() {
  const now = snapNow();
  while (undoStack.length && undoStack[undoStack.length - 1] === now) undoStack.pop();   // a change that was cancelled
  if (!undoStack.length) { undoBtn(); return; }
  const s = JSON.parse(undoStack.pop());
  prog = s.p; vars = s.v; changed(); undoBtn();
  toast(T("رجع البرنامج كما كان قبل آخر تغيير.", "The program is back as it was before the last change."));
}
if ($("undo")) $("undo").addEventListener("click", undoLast);
// the changes the editor and the examples make: remember the program first (capture: before their own handlers run)
$("prog").addEventListener("click", e => {
  if (e.target.closest("[data-add], [data-act], [data-delf], [data-addf], [data-lset]")) remember();
}, true);
document.addEventListener("click", e => { if (e.target.closest("#examples [data-ex], #blank")) remember(); }, true);

/* ---------------- where things are ---------------- */
const isLoopB = b => b && (b.t === "repeat" || b.t === "loop");
// loops inside each other in a block, itself included (a loop with a loop inside = 2)
const loopsIn = b => (isLoopB(b) ? 1 : 0) + Math.max(0, ...kidsOf(b).map(l => Math.max(0, ...l.map(loopsIn))));
const blocksIn = b => kidsOf(b).reduce((n, l) => n + l.reduce((m, x) => m + 1 + blocksIn(x), 0), 0);
const parentPrefix = path => { const p = path.split("."); p.pop(); return p.length ? p.join(".") + "." : ""; };
const listDepth = prefix => { const a = document.querySelector(`#prog .add[data-list="${prefix}"]`); return a ? +a.dataset.d : 0; };
// every question about «اللفة» in a block needs (its lv + 1) loops around it; how many loops are missing at a new place?
function lapNeed(b, around) {                         // around = loops around b at its new place
  let worst = 0;
  const ask = (c, n) => { if (c && !isRef(c.on)) worst = Math.max(worst, (c.lv || 0) + 1 - n); };
  const walk = (x, n) => {
    if (x.t === "if") { ask(x, n); (x.elifs || []).forEach(f => ask(f, n)); }
    if (x.t === "loop" && (x.lp === "while" || x.lp === "do")) ask(x, n);
    const inner = n + (isLoopB(x) ? 1 : 0);
    kidsOf(x).forEach(l => l.forEach(y => walk(y, inner)));
  };
  walk(b, around);
  return worst;                                       // > 0: that many loops are missing
}
const kindName = b => b.t === "repeat" || b.t === "loop" ? T("الحلقة", "the loop") : b.t === "if" ? T("«إذا»", "the «if»") : T("الأمر", "the command");
const carryText = b => { const n = blocksIn(b); return !n ? "" : T(` ومعها ${n === 1 ? "أمر واحد" : n === 2 ? "أمران" : n + " أوامر"} في داخلها`, ` with the ${n} command${n === 1 ? "" : "s"} inside it`); };

/* ---------------- the note and the line while dragging ---------------- */
let dragNote = null, dropLine = null;
function note(s, bad) {
  if (!dragNote) { dragNote = document.createElement("div"); dragNote.className = "dragnote"; dragNote.setAttribute("role", "status"); document.body.appendChild(dragNote); }
  dragNote.textContent = s; dragNote.classList.toggle("bad", !!bad); dragNote.hidden = !s;
}
function line(slot, bad) {
  if (!dropLine) { dropLine = document.createElement("div"); dropLine.className = "dropline"; document.body.appendChild(dropLine); }
  if (!slot) { dropLine.hidden = true; return; }
  dropLine.hidden = false; dropLine.classList.toggle("bad", !!bad);
  Object.assign(dropLine.style, { left: slot.x0 + "px", width: Math.max(40, slot.x1 - slot.x0) + "px", top: (slot.y - 3) + "px" });
}

/* ---------------- dragging a command (2-A: from ⠿ only) ---------------- */
let drag = null;
function slots() {                                    // every place a command may land: before each command, and at the end of each list
  const out = [];
  document.querySelectorAll("#prog .add[data-list]").forEach(add => {
    const box = add.parentElement, prefix = add.dataset.list;
    const items = [...box.children].filter(c => c.classList.contains("blk"));
    const r = box.getBoundingClientRect(), x0 = r.left + 4, x1 = r.right - 4;
    items.forEach((el, i) => { const q = el.getBoundingClientRect(); out.push({ prefix, i, y: q.top - 2, x0, x1, box }); });
    const last = items[items.length - 1], q = add.getBoundingClientRect();
    out.push({ prefix, i: items.length, y: last ? (last.getBoundingClientRect().bottom + q.top) / 2 : q.top, x0, x1, box, end: true });
  });
  return out;
}
function pickSlot(x, y) {
  let best = null, bd = Infinity;
  for (const s of slots()) {
    if (x < s.x0 - 24 || x > s.x1 + 24) continue;     // the pointer must be over that list (a list inside a loop is narrower)
    const d = Math.abs(y - s.y) - (s.prefix.split(".").length * 0.5);   // a tie: the deeper list wins
    if (d < bd) { bd = d; best = s; }
  }
  return bd < 90 ? best : null;
}
function why(slot, d) {                               // null = it may land here; else the reason it may not
  if (slot.prefix === d.path + "." || slot.prefix.startsWith(d.path + ".")) return T("لا تضع الأمر داخل نفسه.", "A command cannot go inside itself.");
  const around = listDepth(slot.prefix);
  if (around + loopsIn(d.b) > LIMITS.depth) return T(`هنا تصير الحلقات ${around + loopsIn(d.b)} داخل بعضها، والحدّ ${LIMITS.depth}.`, `Here there would be ${around + loopsIn(d.b)} loops inside each other; the limit is ${LIMITS.depth}.`);
  const miss = lapNeed(d.b, around);
  if (miss > 0) return T("فيه سؤال عن «اللفة»، فيجب أن يبقى داخل حلقة" + (miss > 1 || around ? " بعدد الحلقات التي حوله الآن." : "."),
    "It asks about «the lap», so it must stay inside " + (miss > 1 || around ? "as many loops as it has now." : "a loop."));
  return null;
}
const sameSpot = (slot, d) => slot.prefix === parentPrefix(d.path) && (slot.i === d.i || slot.i === d.i + 1);
function startDrag(e, grip) {
  const el = grip.closest(".blk"), path = el.dataset.path, i = +path.split(".").pop();
  const b = listAt(parentPrefix(path))[i];
  drag = { kind: "blk", path, i, b, el, pid: e.pointerId, x: e.clientX, y: e.clientY, moved: false, slot: null };
}
function beginMove() {                                // the pointer really moved: show the copy that follows it
  const d = drag; d.moved = true;
  document.querySelectorAll(".addmenu:not([hidden]), .vmenu:not([hidden]), .lmenu:not([hidden]), .swatches:not([hidden])").forEach(m => { m.hidden = true; });
  if (d.kind === "blk") {
    const g = d.el.cloneNode(true); g.classList.add("dragghost"); g.removeAttribute("data-path");
    g.querySelectorAll("[data-path]").forEach(x => x.removeAttribute("data-path"));
    g.querySelectorAll("[id]").forEach(x => x.removeAttribute("id"));
    g.style.width = Math.min(360, d.el.offsetWidth) + "px"; document.body.appendChild(g); d.g = g;
    d.el.classList.add("dragging"); document.body.classList.add("isdragging");
    note(T(`تسحب ${kindName(d.b)}${carryText(d.b)}. اتركها عند الخط الأزرق.`, `Dragging ${kindName(d.b)}${carryText(d.b)}. Let go at the blue line.`));
  } else {
    const g = document.createElement("span"); g.className = "vchip dragghost"; g.textContent = d.name; document.body.appendChild(g); d.g = g;
    document.body.classList.add("isdragging");
    note(T(`تسحب المتغيّر «${d.name}». أسقطه على صندوق رقم، أو صندوق «=»، أو سؤال «إذا».`, `Dragging the variable “${d.name}”. Drop it on a number box, a «=» box or the question of «if».`));
  }
}
function moveDrag(e) {
  const d = drag;
  if (!d.moved) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return; beginMove(); }
  d.px = e.clientX; d.py = e.clientY;
  const L = T(1, -1);                                 // the copy sits on the side the reader starts from
  d.g.style.top = (e.clientY - 16) + "px";
  d.g.style.left = (L > 0 ? e.clientX - d.g.offsetWidth + 28 : e.clientX - 28) + "px";
  autoScroll();
  d.kind === "blk" ? aimBlock(e.clientX, e.clientY) : aimVar(e.clientX, e.clientY);
}
function aimBlock(x, y) {
  const d = drag, s = pickSlot(x, y); d.slot = s;
  if (!s) { line(null); note(T("اتركها فوق البرنامج، عند خط أزرق.", "Let go over the program, at a blue line.")); return; }
  const w = why(s, d); line(s, !!w);
  note(w || T(`تسحب ${kindName(d.b)}${carryText(d.b)}. اتركها عند الخط الأزرق.`, `Dragging ${kindName(d.b)}${carryText(d.b)}. Let go at the blue line.`), !!w);
}
function endDrag(cancel) {
  const d = drag; drag = null; stopScroll();
  if (d.g) d.g.remove(); if (d.el) d.el.classList.remove("dragging"); document.body.classList.remove("isdragging");
  document.querySelectorAll(".vdrop").forEach(x => x.classList.remove("vdrop"));
  line(null); note("");
  if (!d.moved) { if (!cancel) toast(d.kind === "blk" ? T("اسحب ⠿ لتنقل الأمر بكل ما في داخله.", "Drag ⠿ to move the command with everything inside it.") : T("اسحب المتغيّر إلى صندوق رقم أو صندوق «=».", "Drag the variable onto a number box or a «=» box.")); return; }
  if (cancel) { toast(T("أُلغي السحب.", "Dragging cancelled.")); return; }
  d.kind === "blk" ? dropBlock(d) : dropVar(d);
}
function dropBlock(d) {
  const s = d.slot;
  if (!s) { toast(T("لم يُنقل: اتركه فوق البرنامج.", "Not moved: let go over the program.")); return; }
  const w = why(s, d); if (w) { toast(T("لم يُنقل: ", "Not moved: ") + w); return; }
  if (sameSpot(s, d)) return;                         // it is already there
  remember();
  const from = listAt(parentPrefix(d.path)), to = listAt(s.prefix);
  let at = s.i;
  if (to === from && d.i < at) at--;                  // it leaves its old place first
  from.splice(d.i, 1); to.splice(at, 0, d.b);
  changed();
  const el = document.querySelector(`#prog .blk[data-path="${s.prefix}${at}"]`);
  if (el) { el.classList.add("landed"); setTimeout(() => el.classList.remove("landed"), 900); }
}

/* ---------------- dragging a variable (1-A) ---------------- */
function startVar(e, chip) {
  drag = { kind: "var", id: chip.dataset.dv, name: chip.textContent.replace("⠿", "").trim(), pid: e.pointerId, x: e.clientX, y: e.clientY, moved: false, at: null };
}
// what a variable may be dropped on, under the pointer
function varTarget(x, y) {
  const el = document.elementFromPoint(x, y); if (!el || !el.closest("#prog")) return null;
  const box = el.closest(".xbox"); if (box) return { el: box, kind: "x" };
  const on = el.closest("select[data-k='on']"); if (on) return { el: on, kind: "on" };
  const nv = el.closest(".nv, .num"); if (nv) return { el: nv.closest(".nv") || nv, kind: "n" };
  const pit = el.closest(".pit"); if (pit) return { el: pit, kind: "n" };
  return null;
}
function aimVar(x, y) {
  const d = drag, t = varTarget(x, y);
  document.querySelectorAll(".vdrop").forEach(n => n.classList.remove("vdrop"));
  d.at = t; d.x2 = x; d.y2 = y;
  if (t) { t.el.classList.add("vdrop"); note(T(`اتركه هنا: يصير «${d.name}» في هذا المكان.`, `Let go: “${d.name}” goes here.`)); }
  else note(T(`تسحب المتغيّر «${d.name}». أسقطه على صندوق رقم، أو صندوق «=»، أو سؤال «إذا».`, `Dragging the variable “${d.name}”. Drop it on a number box, a «=» box or the question of «if».`));
}
function dropVar(d) {
  const t = d.at;
  if (!t || !t.el.isConnected) { toast(T("لم يتغيّر شيء: أسقطه على صندوق رقم أو صندوق «=».", "Nothing changed: drop it on a number box or a «=» box.")); return; }
  const ref = "$" + d.id;
  if (t.kind === "x") {                               // into the «=» box, where it was let go
    remember();
    const r = document.caretRangeFromPoint ? document.caretRangeFromPoint(d.x2, d.y2) : null;
    if (r && t.el.contains(r.startContainer) && !(r.startContainer.parentElement && r.startContainer.parentElement.closest("[data-pv]"))) xSaved = r;
    else { const q = document.createRange(); q.selectNodeContents(t.el); q.collapse(false); xSaved = q; }
    getSelection().removeAllRanges();
    xAddVar(t.el, d.id); t.el.blur();
    return;
  }
  const blk = t.el.closest(".blk"); if (!blk) return;
  if (t.kind === "on") {                              // the question asks about this variable
    remember(); const owner = ownerOf(t.el); owner.on = ref; owner.lv = 0; changed(); return;
  }
  const pit = t.el.closest("[data-item]");
  if (pit && pit.closest(".blk") === blk) {           // an item of «اطبع» / «اكتب»: it becomes this variable
    remember(); const it = ownerOf(pit); delete it.s; it.n = ref; changed(); return;
  }
  const inp = t.el.querySelector("input[data-k]") || t.el.querySelector("[data-vk]"), key = inp && (inp.dataset.k || inp.dataset.vk);
  if (!key) return;
  remember(); const owner = ownerOf(t.el); owner[key === "qtxt" ? "n" : key] = ref; changed();
}

/* ---------------- the strip of variables to drag, above the program ---------------- */
function renderVchips() {
  const u = $("undo"); if (u) { u.title = T("تراجع عن آخر تغيير", "Undo the last change"); u.setAttribute("aria-label", u.title); }
  const box = $("vchips"); if (!box) return;
  box.hidden = !vars.length;
  box.innerHTML = !vars.length ? "" : `<span class="vchl">📦 ${T("اسحب متغيّرًا:", "Drag a variable:")}</span>` +
    vars.map(v => `<span class="vchip" data-dv="${esc(v.id)}" title="${T("اسحبه إلى صندوق رقم أو صندوق «=»", "Drag it onto a number box or a «=» box")}"><i aria-hidden="true">⠿</i>${esc(v.name)}</span>`).join("");
}
document.addEventListener("turtle:rendered", renderVchips);

/* ---------------- moving the page while dragging near its edge ---------------- */
let scrollT = null;
function scroller() {                                 // the box that scrolls the program (the panel on a phone; else the page)
  for (let n = $("prog").parentElement; n && n !== document.body; n = n.parentElement) {
    const s = getComputedStyle(n).overflowY; if ((s === "auto" || s === "scroll") && n.scrollHeight > n.clientHeight + 2) return n;
  }
  return null;
}
function autoScroll() {
  if (scrollT) return;
  const step = () => {
    scrollT = null; if (!drag || !drag.moved) return;
    const sc = scroller(), r = sc ? sc.getBoundingClientRect() : { top: 0, bottom: innerHeight };
    const y = drag.py, edge = 56;
    const v = y < r.top + edge ? -Math.ceil((r.top + edge - y) / 4) : y > r.bottom - edge ? Math.ceil((y - (r.bottom - edge)) / 4) : 0;
    if (!v) return;
    if (sc) sc.scrollTop += v; else scrollBy(0, v);
    drag.kind === "blk" ? aimBlock(drag.px, drag.py) : aimVar(drag.px, drag.py);
    scrollT = requestAnimationFrame(step);
  };
  scrollT = requestAnimationFrame(step);
}
function stopScroll() { if (scrollT) cancelAnimationFrame(scrollT); scrollT = null; }

/* ---------------- the pointer ---------------- */
document.addEventListener("pointerdown", e => {
  if (drag || (e.pointerType === "mouse" && e.button !== 0)) return;
  const grip = e.target.closest("#prog [data-grip]"), chip = e.target.closest("#vchips .vchip");
  if (!grip && !chip) return;
  e.preventDefault();
  try { (grip || chip).setPointerCapture(e.pointerId); } catch (err) {}
  grip ? startDrag(e, grip) : startVar(e, chip);
});
document.addEventListener("pointermove", e => { if (drag && e.pointerId === drag.pid) { e.preventDefault(); moveDrag(e); } }, { passive: false });
document.addEventListener("pointerup", e => { if (drag && e.pointerId === drag.pid) endDrag(false); });
document.addEventListener("pointercancel", e => { if (drag && e.pointerId === drag.pid) endDrag(true); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && drag) { e.preventDefault(); e.stopPropagation(); endDrag(true); } }, true);
// a finger on ⠿ must not scroll the page or open the phone's menu
document.addEventListener("touchmove", e => { if (drag) e.preventDefault(); }, { passive: false });
document.addEventListener("contextmenu", e => { if (e.target.closest("#prog [data-grip], #vchips .vchip")) e.preventDefault(); });
renderVchips(); undoBtn();
