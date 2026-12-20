/* © 2026 qeuapps.com (Q Apps) — جميع الحقوق محفوظة. All rights reserved. Copying or republishing without permission is not allowed. */
/* editor.js — «برنامجك»: the blocks on screen and every tap / change on them.
   Holds: blockHTML() (one block -> HTML, per kind), listHTML(), askHTML() (a question of «إذا» / «طالما»), numIn() / varSel()
   (number boxes and the variable menu, with the real-time values «🕒 الثانية الآن» when clocksOn), lpick() + switchLoop()
   (the «كرّر ▾» list that changes a loop's kind), addAsk() (a new «طالما» loop gets a question), listAt() / ownerOf(),
   render(), changed(), the ＋ menu (addHTML) and colour menus, bump() / stepKeys() (− / ＋ of the number window in cards.js: tap or hold), countBlocks(),
   itemHTML() (an item of «🖨️ اطبع» / «✍️ اكتب على الورقة»: a text in a dotted frame «…», or a value with the value menu of «=»
   plus «✎ نص»), and the item buttons: ＋ (add an item, up to LIMITS.items), ✕ (remove one), ▾ (text / number / variable / time).
   Depends on: core, blocks, state, engine, run (stale), vars.js (askVar), screen.js (screenOn), code.js (renderCode), share.js (saveHash).
   The «=» line (owner chose 1-A … 5-A, 19 Dec 2026): ONE box (.xbox, contenteditable) where the child types numbers, + − × ÷,
   brackets and texts «…»; a variable is never typed but chosen, and sits in the box as one piece (.vp). xboxHTML() draws it,
   readBox() reads it back (parseSrc / setSrc in blocks.js), the list of variables opens by right click, long press, a letter
   typed outside «…», or the keys under the box (.xkeys, seen while the box is in use). A line that cannot be read turns red
   after a short pause (xCheck), and «ارسم» then does not start (engine.js).
   Change here: how a block looks -> blockHTML(); what its fields change -> the "change" and "click" listeners. */
"use strict";

/* ---------------- block editor ---------------- */
const hasLoop = list => list.some(x => x.t === "repeat" || x.t === "loop" || (x.t === "if" && kidsOf(x).some(hasLoop)));
function opts(map, cur) { return Object.entries(map).map(([k, v]) => `<option value="${k}"${k === cur ? " selected" : ""}>${L === "ar" ? v.ar : v.en}</option>`).join(""); }
const STEP = { size: 10, n: 1, deg: 1, sec: 0.5, lo: 1, hi: 1 };  // forward moves by 10, repeat and turn by 1, seconds by 0.5
const COARSE = matchMedia("(pointer: coarse)").matches;           // a finger: no keyboard for numbers until «⌨»
const numW = v => `calc(${Math.max(2, String(v).length)}ch + 16px)`;   // the box is as wide as its number
const clockIds = () => clocksOn ? Object.keys(CLOCKS) : [];   // the real-time values offered in the menus
// item: the box is a value item of «اطبع» / «اكتب»: its ▾ menu is always there and starts with «✎ نص» (make it a text)
function numIn(key, v, lo, hi, step, item, noRnd) {
  step = step || STEP[key] || 1;
  const rok = !item && !noRnd;                       // 🎲 may go here (not in questions, items, the timer, or the range of 🎲 itself)
  if (isRnd(v)) {                                   // «🎲 [1] إلى [100] ▾»: two small number boxes; ▾ goes back to a number or a variable
    const one = i => `<input type="text" class="numbox" inputmode="${COARSE ? "none" : "numeric"}" data-im="numeric" autocomplete="off" spellcheck="false" data-k="${key}" data-ri="${i}" ` +
      `data-st="${step}" value="${v.r[i]}" min="${lo}" max="${hi}" style="width:${numW(v.r[i])}" aria-label="${i ? T("إلى: أكبر رقم يمكن أن يأتي", "to: the biggest number that can come") : T("من: أصغر رقم يمكن أن يأتي", "from: the smallest number that can come")}">`;
    return `<span class="nv"><span class="rndv" title="${T("عدد عشوائي: يتغيّر كل مرة يعمل هذا السطر", "A random number: it changes every time this line runs")}">🎲 ${one(0)} <i class="to">${T("إلى", "to")}</i> ${one(1)}</span>` +
      `<button type="button" class="vbtn" data-vopen aria-haspopup="true" aria-expanded="false" title="${T("رقم أو متغيّر أو عدد عشوائي", "A number, a variable or a random number")}">▾</button>${valMenu(key, v, lo, hi, item, rok)}</span>`;
  }
  const dec = key === "sec";                        // seconds keep one decimal (0.1 … 60)
  // a slim number box; touching it opens the number window (cards.js: − ＋, ready values, ⌨) — no − ＋ beside it (owner chose 3-A, 19 Dec 2026).
  // On a phone the keyboard stays closed (inputmode none) until «⌨» in that window is pressed.
  const box = isRef(v) ? "" : `<span class="num"><input type="text" class="numbox" inputmode="${COARSE ? "none" : dec ? "decimal" : "numeric"}" data-im="${dec ? "decimal" : "numeric"}" autocomplete="off" spellcheck="false" ` +
    `data-k="${key}" data-st="${step}" value="${v}" min="${lo}" max="${hi}"${rok ? ' data-rok="1"' : ""}${dec ? ` step="0.1" data-dec="1"` : ""} style="width:${numW(v)}" aria-label="${T("رقم: المسه لتغييره", "A number: touch it to change it")}"></span>`;
  if (!vars.length && !clocksOn && !isRef(v) && !item) return box;   // no variables yet: the plain number box, as before
  // a number box may hold a variable: a small ▾ (or the variable's pill) opens «رقم» + the variables (+ the real-time values)
  const open = isRef(v) ? `<button type="button" class="vpill${isClk(v) ? " clk" : ""}" data-vopen data-vk="${key}" aria-haspopup="true" aria-expanded="false">${esc(vname(v))}<span class="caret">▾</span></button>`
    : `<button type="button" class="vbtn" data-vopen aria-haspopup="true" aria-expanded="false" title="${T("رقم أو متغيّر", "A number or a variable")}">▾</button>`;
  const menu = valMenu(key, v, lo, hi, item, rok);
  return `<span class="nv">${box}${open}${menu}</span>`;
}
// the ▾ menu of a number box: «رقم», the variables, the real-time values (+ «✎ نص» first for an item; item = "text": it is a text now)
function valMenu(key, v, lo, hi, item, rok) {
  return `<span class="vmenu" role="menu" hidden>${item ? textOpt(item === "text") : ""}<button type="button" role="menuitem" class="${isRef(v) || isRnd(v) || item === "text" ? "" : "on"}" data-vset="" data-vk="${key}" data-lo="${lo}" data-hi="${hi}">${T("رقم", "a number")}</button>` +
    vars.map(x => `<button type="button" role="menuitem" class="v${v === "$" + x.id ? " on" : ""}" data-vset="$${x.id}" data-vk="${key}">${esc(x.name)}</button>`).join("") +
    clockIds().map(id => `<button type="button" role="menuitem" class="clk${v === "$" + id ? " on" : ""}" data-vset="$${id}" data-vk="${key}">🕒 ${T(CLOCKS[id].ar, CLOCKS[id].en)}</button>`).join("") +
    (rok ? `<button type="button" role="menuitem" class="rnd${isRnd(v) ? " on" : ""}" data-vset="@rnd" data-vk="${key}" data-lo="${lo}" data-hi="${hi}">🎲 ${T("عدد عشوائي", "a random number")}</button>` : "") + `</span>`;
}
// a number box becomes «🎲 from … to …»: a range that suits the box (forward 1–100, repeat 1–10, turn 1–360 …), inside its limits
function rndFor(b, k, lo, hi) {
  const d = k === "deg" ? [1, 360] : k === "w" ? [1, 10] : k === "sec" ? [1, 3] : k === "size" ? (b.t === "write" ? [12, 48] : [20, 150]) : b.t === "repeat" ? [1, 10] : [1, 100];
  const c = x => Math.min(hi, Math.max(Math.ceil(lo), x));
  return RND(c(d[0]), c(d[1]));
}
function toRandom(inp) { const b = ownerOf(inp), k = inp.dataset.k; b[k] = rndFor(b, k, +inp.min, +inp.max); changed(); }   // «🎲» in the number window
const textOpt = on => `<button type="button" role="menuitem" class="txt${on ? " on" : ""}" data-tset="1">✎ ${T("نص", "text")}</button>`;   // also a question's value (owner of the menu: no [data-item])
// one item of «اطبع» / «اكتب على الورقة» (k = its place). A text: «[typed text]» in a dotted frame, so it clearly differs from a
// variable (the lesson of «العمر» the word vs العمر the variable); a value: the number box / variable pill of «=». del: show ✕
function itemHTML(it, k, del) {
  const x = del ? `<button type="button" class="pdel" data-pdel="${k}" title="${T("احذف هذه الخانة", "Remove this item")}" aria-label="${T("احذف هذه الخانة", "Remove this item")}">✕</button>` : "";
  if (it.s == null) return `<span class="pit" data-item="${k}">${numIn("n", it.n, -VMAX, VMAX, 1, true)}${x}</span>`;
  // the ▾ of a text: the same menu as a value, with «✎ نص» chosen
  const menu = valMenu("n", null, -VMAX, VMAX, "text");
  return `<span class="pit txt" data-item="${k}"><span class="nv"><span class="ptxt" title="${T("نص يُكتب كما هو", "A text, printed as it is")}">«<input type="text" data-k="txt" maxlength="${LIMITS.text}" dir="auto" autocomplete="off" spellcheck="false" value="${esc(it.s)}" aria-label="${T("النص", "the text")}">»</span>` +
    `<button type="button" class="vbtn" data-vopen aria-haspopup="true" aria-expanded="false" title="${T("نص أو رقم أو متغيّر", "A text, a number or a variable")}">▾</button>${menu}</span>${x}</span>`;
}
/* ---------------- the «=» line: one box (owner chose 1-A … 5-A, 19 Dec 2026) ---------------- */
const xvName = id => CLOCKS[id] ? `🕒 ${T(CLOCKS[id].ar, CLOCKS[id].en)}` : vname("$" + id);
const pieceHTML = id => `<span class="vp${CLOCKS[id] ? " clk" : ""}" contenteditable="false" data-pv="${esc(id)}">${esc(xvName(id))}</span>`;
const srcHTML = src => src.map(t => typeof t === "string" ? esc(t) : pieceHTML(t.v)).join("");
const badText = b => b.bad ? `⚠ ${T(b.bad.err[0], b.bad.err[1])}${pyName(b.bad.py)}` : "";
function xboxHTML(b) {
  const keys = vars.map(x => `<button type="button" class="vk" data-xk-v="${x.id}">${esc(x.name)}</button>`).join("") +
    clockIds().map(id => `<button type="button" class="vk clk" data-xk-v="${id}">${xvName(id)}</button>`).join("") +
    ["+", "−", "×", "÷", "%", "(", ")"].map(c => `<button type="button" class="ok" data-xk="${c}">${c}</button>`).join("") +
    `<button type="button" class="tk" data-xk-t>«${T("نص", "text")}»</button>`;
  return `<span class="xline">${varSel(b)} <b class="eq">=</b> <span class="xbox${b.bad ? " bad" : ""}" ${matchMedia("(pointer: coarse)").matches ? 'tabindex="0" data-xpad' : 'contenteditable="true"'} dir="${T("rtl", "ltr")}" spellcheck="false" autocorrect="off" autocapitalize="off" ` +
    `role="textbox" aria-label="${T("الجهة اليمنى من =: أرقام ورموز، والمتغيّر يُختار بالزر الأيمن", "The right side of =: numbers and signs; choose a variable with a right click")}" ` +
    `title="${T("اكتب أرقامًا و + − × ÷ % ( ). المتغيّر: الزر الأيمن أو ضغطة طويلة", "Type numbers and + − × ÷ % ( ). A variable: right click or long press")}">${srcHTML(srcOf(b))}</span></span>` +
    `<span class="xkeys" aria-label="${T("أزرار", "keys")}">${keys}</span><span class="xerr" role="alert"${b.bad ? "" : " hidden"}>${esc(badText(b))}</span>`;
}
// the box read back: typed text, and { v: id } for each piece (a <br> or a <div> a browser may add is read as its text)
function readBox(box) {
  const out = [];
  const add = t => { if (typeof t === "string") { if (typeof out[out.length - 1] === "string") out[out.length - 1] += t; else if (t) out.push(t); } else out.push(t); };
  const walk = n => n.childNodes.forEach(c => {
    if (c.nodeType === 3) add(c.nodeValue.replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, ""));
    else if (c.dataset && c.dataset.pv) add({ v: c.dataset.pv });
    else if (c.nodeType === 1) walk(c);
  });
  walk(box); return out;
}
let xSaved = null, xTimer = null;
const boxOf = el => el && el.closest && el.closest(".xbox");
const xRange = box => {                              // the caret in this box (kept when a key or the list takes the focus)
  const sel = getSelection();
  if (sel.rangeCount && box.contains(sel.getRangeAt(0).startContainer)) return sel.getRangeAt(0);
  if (xSaved && box.contains(xSaved.startContainer)) return xSaved;
  const r = document.createRange(); r.selectNodeContents(box); r.collapse(false); return r;
};
function xKeep() { const sel = getSelection(); if (sel.rangeCount && boxOf(sel.getRangeAt(0).startContainer.parentElement || sel.getRangeAt(0).startContainer)) xSaved = sel.getRangeAt(0).cloneRange(); }
// is the caret inside «…» or "…"? (letters are typed there; outside, a letter opens the list of variables)
function inQuotes(box) {
  const r = xRange(box), pre = document.createRange(); pre.selectNodeContents(box); pre.setEnd(r.startContainer, r.startOffset);
  const d = document.createElement("div"); d.appendChild(pre.cloneContents()); d.querySelectorAll("[data-pv]").forEach(p => p.remove());
  let open = null; for (const c of d.textContent) { if (!open && QUOTES[c]) open = QUOTES[c]; else if (open && (c === open || (open === '"' && c === "”"))) open = null; }
  return !!open;
}
// put text or a piece at the caret; caretIn: the caret goes inside the new text, after its first character («|»)
function xPut(box, node, caretIn) {
  const r = xRange(box).cloneRange();                // read the caret first: giving the box the focus may move it to the start
  box.focus({ preventScroll: true }); r.deleteContents();
  const frag = document.createDocumentFragment(), nodes = Array.isArray(node) ? node : [node]; nodes.forEach(n => frag.appendChild(n));
  const last = nodes[nodes.length - 1]; r.insertNode(frag);
  const nr = document.createRange(); if (caretIn) nr.setStart(caretIn, 1); else nr.setStartAfter(last); nr.collapse(true);
  const sel = getSelection(); sel.removeAllRanges(); sel.addRange(nr); xSaved = nr.cloneRange();
  xInput(box);
}
function xAddVar(box, id) {
  const tmp = document.createElement("span"); tmp.innerHTML = pieceHTML(id);
  xPut(box, [document.createTextNode(" "), tmp.firstChild, document.createTextNode(" ")]);
}
function xAddText(box) { const t = document.createTextNode("«»"); xPut(box, t, t); }
// the list of variables, at the caret (right click, long press, or a letter typed outside «…»)
function xMenuOpen(box, x, y, why) {
  let m = $("xvmenu");
  if (!m) { m = document.createElement("div"); m.id = "xvmenu"; m.className = "xvmenu"; m.setAttribute("role", "menu"); document.body.appendChild(m); }
  m.innerHTML = (why ? `<div class="why">${esc(why)}</div>` : "") + `<div class="hd">${T("اختر المتغيّر:", "Choose the variable:")}</div>` +
    vars.map(v => `<button type="button" role="menuitem" data-mv="${v.id}">${esc(v.name)}</button>`).join("") +
    clockIds().map(id => `<button type="button" role="menuitem" class="clk" data-mv="${id}">${xvName(id)}</button>`).join("") +
    `<button type="button" role="menuitem" class="t" data-mt>«${T("نص", "text")}»</button>` +
    `<button type="button" role="menuitem" class="nw" data-mnew>${T("＋ متغيّر جديد…", "＋ New variable…")}</button>`;
  m.hidden = false; m.box = box;
  const w = m.offsetWidth, h = m.offsetHeight;
  m.style.left = Math.max(6, Math.min(innerWidth - w - 6, x - w / 2)) + "px";
  m.style.top = (y + 10 + h > innerHeight - 6 ? Math.max(6, y - h - 30) : y + 10) + "px";
  m.querySelector("button").focus({ preventScroll: true });
}
function xMenuClose(back) { const m = $("xvmenu"); if (!m || m.hidden) return; m.hidden = true; if (back && m.box) { m.box.focus({ preventScroll: true }); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(xRange(m.box)); } }
document.addEventListener("click", e => {
  const m = $("xvmenu"); if (!m || m.hidden) return;
  const b = e.target.closest("#xvmenu button");
  if (!b) { if (!m.contains(e.target)) xMenuClose(); return; }
  const box = m.box; m.hidden = true;
  if (!box || !box.isConnected) return;
  if (b.dataset.mv) xAddVar(box, b.dataset.mv);
  else if (b.dataset.mt != null) xAddText(box);
  else if (b.dataset.mnew != null) askVar(id => { if (!id) return; xAddVar(box, id); render(); });   // the new variable, put where the caret was
});
document.addEventListener("keydown", e => { if (e.key === "Escape") xMenuClose(true); }, true);
const caretAt = (box, x, y) => {
  const r = document.caretRangeFromPoint ? document.caretRangeFromPoint(x, y) : document.caretPositionFromPoint ? (p => { const q = document.createRange(); q.setStart(p.offsetNode, p.offset); return q; })(document.caretPositionFromPoint(x, y)) : null;
  if (r && box.contains(r.startContainer)) { const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); xSaved = r.cloneRange(); }
};
const caretXY = box => { const r = xRange(box).getBoundingClientRect(), b = box.getBoundingClientRect(); return r.bottom ? [r.left, r.bottom] : [b.left + b.width / 2, b.bottom]; };
const LETTER_WHY = () => T("الحروف لا تُكتب هنا: اختر المتغيّر، أو «نص» إن أردت كلمة.", "Letters are not typed here: choose the variable, or “text” for a word.");
// letters typed outside «…» (a phone keyboard may not let beforeinput stop them): a whole variable name becomes its piece,
// anything else is removed; then the list opens
function xClean(box) {
  let open = null, removed = false;
  const names = new Map(vars.map(v => [v.name, v.id]));
  [...box.childNodes].forEach(n => {
    if (n.nodeType !== 3) return;
    let o = "", run = "";
    const flush = () => { if (!run) return; if (names.has(run)) { o += "\uE000" + names.get(run) + "\uE001"; } else removed = true; run = ""; };
    for (const c of n.nodeValue) {
      if (!open && /[\p{L}\p{M}_]/u.test(c)) { run += c; continue; }
      flush();
      if (!open && QUOTES[c]) open = QUOTES[c]; else if (open && (c === open || (open === '"' && c === "”"))) open = null;
      o += c;
    }
    flush();
    if (o === n.nodeValue) return;
    const parts = o.split(/\uE000|\uE001/), frag = document.createDocumentFragment();
    parts.forEach((p, i) => { if (i % 2) { const t = document.createElement("span"); t.innerHTML = pieceHTML(p); frag.appendChild(t.firstChild); } else if (p) frag.appendChild(document.createTextNode(p)); });
    const last = frag.lastChild; n.replaceWith(frag);
    if (last) { const r = document.createRange(); last.nodeType === 3 ? r.setStart(last, last.length) : r.setStartAfter(last); r.collapse(true); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); xSaved = r.cloneRange(); }
  });
  return removed;
}
// what is typed is read at once (the code view follows); the red message waits for a short pause in the typing (4-A)
function xInput(box, now) {
  if (box.hasAttribute("data-xpad")) return;        // a touch screen: the keypad (xpad.js) writes the line, the box is only shown
  const el = box.closest(".blk"); if (!el) return;
  const b = blockAt(el.dataset.path);
  box.querySelectorAll("br").forEach(n => n.remove());   // a browser adds <br> to an emptied box
  if (xClean(box)) { const [x, y] = caretXY(box); xMenuOpen(box, x, y, LETTER_WHY()); }
  let src = readBox(box), len = 0;
  src = src.map(t => typeof t === "string" ? (t = t.slice(0, Math.max(0, LIMITS.srcMax - len)), len += t.length, t) : t).filter(t => t !== "");
  // nothing changed (the box only lost the focus): nothing is redone. Redoing it would redraw «ارسم» while it is being pressed,
  // and that press would be lost
  if (JSON.stringify(src) !== JSON.stringify(srcOf(b))) { setSrc(b, src); renderCode(); stale(); saveHash(); }
  clearTimeout(xTimer);
  const show = () => { if (!box.isConnected) return; box.classList.toggle("bad", !!b.bad); const er = el.querySelector(":scope > .xerr, .xerr"); if (er) { er.hidden = !b.bad; er.textContent = badText(b); } };
  if (!b.bad || now) show(); else xTimer = setTimeout(show, 900);
}
// the character just before the caret (the caret may sit after a variable piece, outside any text)
const prevCh = box => { const r = xRange(box), pre = document.createRange(); pre.selectNodeContents(box); pre.setEnd(r.startContainer, r.startOffset); const t = pre.toString(); return t[t.length - 1] || ""; };
$("prog").addEventListener("beforeinput", e => {
  const box = boxOf(e.target); if (!box) return;
  if (e.inputType === "insertParagraph" || e.inputType === "insertLineBreak") { e.preventDefault(); box.blur(); return; }   // one line
  if (e.inputType === "insertFromDrop") { e.preventDefault(); return; }
  // + − / typed right next to a number would join it into one left-to-right piece («2+3» shows as 2+3 even on the
  // Arabic page): an operation is put in with a space on each side, so the line reads right to left, sign by sign
  if (e.inputType === "insertText" && e.data === " " && !inQuotes(box)) {   // one space is enough (the page already put one after a sign)
    if (prevCh(box) === " ") { e.preventDefault(); return; }
  }
  if (e.inputType === "insertText" && e.data && /^[+\-−–\/*×÷]$/.test(e.data) && !inQuotes(box)) {
    e.preventDefault();
    xPut(box, document.createTextNode(`${prevCh(box) === " " ? "" : " "}${e.data} `)); return;
  }
  if (e.data && /[\p{L}\p{M}_]/u.test(e.data) && !inQuotes(box) && e.inputType === "insertText") {
    e.preventDefault(); const [x, y] = caretXY(box); xMenuOpen(box, x, y, LETTER_WHY());
  }
});
const spaceOps = t => t.split(/(«[^»]*»|"[^"]*")/).map((p, i) => i % 2 ? p : p.replace(/\s*([+\-−–\/*×÷])\s*/g, " $1 ")).join("");
$("prog").addEventListener("paste", e => {             // pasted: plain text only (a variable's whole name becomes its piece)
  const box = boxOf(e.target); if (!box) return;
  e.preventDefault(); const t = spaceOps(cleanText((e.clipboardData || window.clipboardData).getData("text")));
  if (t) xPut(box, document.createTextNode(t));
});
$("prog").addEventListener("input", e => { const box = boxOf(e.target); if (box) xInput(box); });
["keyup", "mouseup", "focusin"].forEach(k => $("prog").addEventListener(k, e => { if (boxOf(e.target)) xKeep(); }));
$("prog").addEventListener("focusout", e => { const box = boxOf(e.target); if (box && !box.contains(e.relatedTarget)) { const m = $("xvmenu"); if (!m || m.hidden || m.box !== box) xInput(box, true); } });
$("prog").addEventListener("contextmenu", e => {        // right click in the box: the list of variables, where the mouse is
  const box = boxOf(e.target); if (!box) return;
  e.preventDefault(); caretAt(box, e.clientX, e.clientY); xMenuOpen(box, e.clientX, e.clientY);
});
let xLp = null, xLpDone = false;                       // long press (a phone has no right click)
$("prog").addEventListener("touchstart", e => {
  const box = boxOf(e.target); if (!box || box.hasAttribute("data-xpad")) return;   // a touch screen: a tap opens the keypad (xpad.js)
  const t = e.touches[0]; xLpDone = false; clearTimeout(xLp);
  xLp = setTimeout(() => { xLpDone = true; caretAt(box, t.clientX, t.clientY); xMenuOpen(box, t.clientX, t.clientY); }, 550);
}, { passive: true });
$("prog").addEventListener("touchend", e => { clearTimeout(xLp); if (xLpDone && boxOf(e.target)) { e.preventDefault(); xLpDone = false; } });
["touchmove", "touchcancel"].forEach(k => $("prog").addEventListener(k, () => clearTimeout(xLp), { passive: true }));
// the keys under the box: they do not take the caret away from it
$("prog").addEventListener("mousedown", e => { if (e.target.closest(".xkeys")) e.preventDefault(); });
$("prog").addEventListener("click", e => {
  const k = e.target.closest(".xkeys button"); if (!k) return;
  const box = k.closest(".blk").querySelector(".xbox"); if (!box) return;
  e.stopPropagation();
  if (k.dataset.xkV) xAddVar(box, k.dataset.xkV);
  else if (k.dataset.xkT != null) xAddText(box);
  else xPut(box, document.createTextNode(` ${k.dataset.xk} `));
}, true);
// a value as a plain number again (from a text «5»): its number, else 1
const toNum = t => typeof t === "number" ? t : isTxt(t) && readNum(txtOf(t)) !== null ? Math.max(-NMAX, Math.min(NMAX, readNum(txtOf(t)))) : 1;   // «٥» -> 5
// «X has no value yet»: one tap adds «X = 0» at the start of the program and draws again (owner chose 1-A, 19 Dec 2026)
// the line that stopped the program (owner, 20 Dec 2026: «highlight the line that caused the problem»): it gets a red frame
// in «برنامجك», and the message gets «📍 أرني السطر», which opens the program (its own tab on a phone) and shows that line
let errAt = null;
function markErr(path) {
  errAt = path; paintErr();
  if (path == null || !errBlk()) return;
  const b = document.createElement("button");
  b.type = "button"; b.className = "errgo"; b.textContent = T("📍 أرني السطر", "📍 Show me the line");
  b.onclick = () => {
    const tab = document.querySelector('#tabbar [data-tab="code"]');   // a phone: the program is in its own tab (phone.js)
    if (tab && tab.offsetParent !== null) tab.click();
    requestAnimationFrame(() => {
      const el = errBlk(); if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.remove("errflash"); void el.offsetWidth; el.classList.add("errflash");
    });
  };
  $("info").prepend(b, " ");                       // first: on a phone the message is cut at two lines
}
const errBlk = () => errAt == null ? null : document.querySelector(`#prog .blk[data-path="${errAt}"]`);
function paintErr() { document.querySelectorAll("#prog .blk.errblk").forEach(e => e.classList.remove("errblk")); const el = errBlk(); if (el) el.classList.add("errblk"); }
function needFix(id) {
  if (!id || !vars.some(v => v.id === id)) return;
  const name = vname("$" + id), b = document.createElement("button");
  b.type = "button"; b.className = "fixbtn"; b.textContent = T(`أضف «${name} = 0» في أول البرنامج`, `Add “${name} = 0” at the start`);
  b.onclick = () => {
    if (countBlocks(prog) >= LIMITS.blocks) { toast(T("وصلت إلى أقصى عدد من الأوامر", "Command limit reached")); return; }
    b.disabled = true; prog.unshift(ASG(id, 0)); changed(); start();   // start() shows its spinner at once
  };
  $("info").append(" ", b);
}
function varSel(b) {                                // «[العمر ▾] =»: the variables, and «＋ متغيّر جديد…»
  return `<select data-k="v" class="vsel">${vars.map(x => `<option value="${x.id}"${x.id === b.v ? " selected" : ""}>${esc(x.name)}</option>`).join("")}` +
    `<option value="+new">${T("＋ متغيّر جديد…", "＋ New variable…")}</option></select>`;
}
// one question of «إذا» / «وإلا إذا» / «طالما»: [what it asks about ▾] [test ▾] [number]
function askHTML(c, depth) {
  const word = t => T(isRef(c.on) && t.arv ? t.arv : t.ar, t.en);   // > < == show as symbols; the words stay in the tooltip
  const testSel = `<select data-k="k" class="testsel${TESTS[c.k].sym ? " sym" : ""}" dir="ltr" title="${esc(word(TESTS[c.k]))}" aria-label="${esc(word(TESTS[c.k]))}">${Object.entries(TESTS).map(([k, t]) => `<option value="${k}"${k === c.k ? " selected" : ""}${t.sym ? ` title="${esc(word(t))}"` : ""}>${t.sym ? symOf(t) : word(t)}</option>`).join("")}</select>`;
  // «يساوي / أكبر من / أصغر من» may compare with a text («الاسم يساوي «سارة»»), once there are variables (19 Dec 2026)
  const cmp = (c.k === "eq" || c.k === "gt" || c.k === "lt") && vars.length > 0, lo = c.k === "eq" || c.k === "gt" || c.k === "lt" ? -1000 : 1;
  const n = !TESTS[c.k].num ? "" : isTxt(c.n)
    ? `<span class="nv"><span class="ptxt" title="${T("نص", "A text")}">«<input type="text" data-k="qtxt" maxlength="${LIMITS.text}" dir="auto" autocomplete="off" spellcheck="false" value="${esc(txtOf(c.n))}" aria-label="${T("النص", "the text")}">»</span>` +
      `<button type="button" class="vbtn" data-vopen aria-haspopup="true" aria-expanded="false">▾</button>${valMenu("n", null, lo, 1000, "text")}</span>`
    : numIn("n", c.n, lo, 1000, null, cmp ? "q" : false, true);
  const ring = (v, d) => { const dd = d - 1 - v; return dd === 0 ? T("الخارجية", "outer") : v === 0 ? T("الداخلية", "inner") : d <= 3 ? T("الوسطى", "middle") : T(`رقم ${dd + 1}`, `no. ${dd + 1}`); };   // 4–5 loops: the middle ones by number, counted from the outer one
  if (!vars.length && !clocksOn) {                  // no variables: the question is about the lap (the page as before)
    const lvl = depth > 1                            // more than one loop around: which loop's lap?
      ? `${T("لفّة الحلقة", "the lap of the")} <select data-k="lv">${Array.from({ length: depth }, (_, v) => `<option value="${v}"${v === (c.lv || 0) ? " selected" : ""}>${ring(v, depth)}</option>`).join("")}</select>${T("", " loop")}`
      : T("اللفة", "the lap");
    return `${T("كانت", "")} ${lvl} ${T("", "is")} ${testSel} ${n}`;
  }
  // with variables: one list — the lap(s) of the loops around, then every variable (a new variable appears here at once)
  const laps = Array.from({ length: depth }, (_, v) => `<option value="lap${v}"${!isRef(c.on) && v === (c.lv || 0) ? " selected" : ""}>${depth > 1 ? T(`لفّة ${ring(v, depth)}`, `${ring(v, depth)} lap`) : T("اللفة", "the lap")}</option>`).join("");
  const vs = vars.map(x => `<option value="$${x.id}"${c.on === "$" + x.id ? " selected" : ""}>${esc(x.name)}</option>`).join("") +
    clockIds().map(id => `<option value="$${id}" class="clk"${c.on === "$" + id ? " selected" : ""}>🕒 ${T(CLOCKS[id].ar, CLOCKS[id].en)}</option>`).join("");
  return `<select data-k="on" class="subj">${laps}${vs}</select> ${T("", "is")} ${testSel} ${n}`;
}

// a loop's first word is a small list: it changes the loop's kind (count, forever, timer, while, do-while)
function lpick(b, word) {
  const cur = b.t === "repeat" ? "count" : b.lp;
  return `<span class="lpick"><button type="button" class="lbtn" data-lopen aria-haspopup="true" aria-expanded="false" title="${T("نوع التكرار", "Kind of loop")}">${word}<span class="caret">▾</span></button>` +
    `<span class="lmenu" role="menu" hidden>${Object.entries(LOOPS).map(([k, v]) => `<button type="button" role="menuitem" class="${k === cur ? "on" : ""}" data-lset="${k}"><span class="ico">${v.icon}</span>${T(v.ar, v.en)}</button>`).join("")}</span></span>`;
}
function blockHTML(b, path, depth) {
  // ⠿ : drag the command from here, with everything inside it (drag.js, owner 19 Dec 2026)
  const grip = `<button type="button" class="grip" data-grip title="${T("اسحب لتنقل الأمر", "Drag to move the command")}" aria-label="${T("اسحب لتنقل الأمر", "Drag to move the command")}">⠿</button>`;
  const ctl = `<span class="ctl"><button type="button" data-act="up" title="${T("أعلى", "Up")}">▲</button><button type="button" data-act="down" title="${T("أسفل", "Down")}">▼</button><button type="button" data-act="del" title="${T("احذف", "Delete")}">✕</button></span>`;
  let inner = "";
  if (b.t === "shape") inner = `${T("ارسم", "Draw")} <select data-k="shape">${opts(SHAPES, b.shape)}</select> ${T("بطول", "size")} ${numIn("size", b.size, 5, LIMITS.size)}`;
  else if (b.t === "fd") inner = `${T("تقدّم", "Forward")} ${numIn("n", b.n, -LIMITS.fd, LIMITS.fd, 10)}`;
  else if (b.t === "bk") inner = `${T("ارجع", "Back")} ${numIn("n", b.n, 0, LIMITS.fd, 10)}`;
  else if (b.t === "turn") inner = `${T("استدر", "Turn")} <select data-k="dir"><option value="r"${b.dir === "r" ? " selected" : ""}>${T("يمينًا", "right")}</option><option value="l"${b.dir === "l" ? " selected" : ""}>${T("يسارًا", "left")}</option></select> ${numIn("deg", b.deg, 0, 360)} ${T("درجة", "°")}`;
  else if (b.t === "asg") {                        // ONE line, read right to left, the same as the Python line (owner, 19 Dec 2026)
    if (!Array.isArray(b.x)) { b.x = xOf(b); delete b.a; delete b.op; delete b.b; }
    inner = xboxHTML(b);
  }
  else if (b.t === "color") {                       // colour squares, 🎲, and a picker for any colour
    const sw = Object.entries(COLORS).filter(([k]) => k !== "random").map(([k, v]) =>
      `<button type="button" class="sw${b.c === k ? " on" : ""}" data-c="${k}" style="background:${swatchBg(k)}" title="${T(v.ar, v.en)}" aria-label="${T(v.ar, v.en)}"></button>`).join("");
    // closed: one small button with the chosen colour; the squares open only when it is pressed (owner, 18 Dec 2026)
    const cur = b.c === "random" ? `<i class="dot rnd">🎲</i>${T("عشوائي", "random")}` : `<i class="dot" style="background:${swatchBg(b.c)}"></i>${colName(b.c)}`;
    inner = `${T("اللون", "Colour")} <span class="cpick"><button type="button" class="cbtn" data-copen aria-haspopup="true" aria-expanded="false">${cur}<span class="caret">▾</span></button>` +
      `<span class="swatches" role="menu" hidden>${sw}<button type="button" class="sw rnd${b.c === "random" ? " on" : ""}" data-c="random" title="${T("لون عشوائي", "a random colour")}" aria-label="${T("لون عشوائي", "a random colour")}">🎲</button>` +
      `<label class="sw pick${isHex(b.c) ? " on" : ""}" title="${T("اختر أي لون", "Pick any colour")}"${isHex(b.c) ? ` style="background:${b.c}"` : ""}><input type="color" data-k="c" value="${colVal(b.c)}" aria-label="${T("اختر أي لون", "Pick any colour")}"></label></span></span>`;
  }
  else if (b.t === "pen") inner = `${T("القلم", "Pen")} <select data-k="p">${opts(PENS, b.p)}</select> ${T("السُمك", "size")} ${numIn("w", b.w || 1, 1, 10, 1)} ${T("النوع", "line")} <select data-k="s">${opts(STYLES, b.s || "solid")}</select>`;
  else if (b.t === "if") {                         // compact (owner chose 5-A, 19 Dec 2026): no «✔ نفّذ» line; «وإلا» shows only when it
    const fs = b.elifs || [], hasElse = b.alt.length > 0;   // holds a command; «＋ وإلا إذا» and «＋ وإلا» sit in the tail with the last ＋
    const lastF = hasElse ? -2 : fs.length - 1;            // the last part shown: its ＋ goes into the tail (-1 = the «then» part)
    inner = `<div class="hd">${T("إذا", "If")} ${askHTML(b, depth)}${ctl}</div>` +
      `<div class="branch yes"><div class="body">${listHTML(b.body, path + ".", depth, T("أضف ما يُنفَّذ إذا تحقّق الشرط", "Add what to do when it is true"), lastF === -1)}</div></div>` +
      fs.map((f, k) => `<div class="branch elif"><div class="bar" data-f="${k}"><span class="blab">${T("وإلا إذا", "else if")}</span> ${askHTML(f, depth)}<button type="button" class="delf" data-delf="${k}" title="${T("احذف «وإلا إذا»", "Remove «else if»")}" aria-label="${T("احذف «وإلا إذا»", "Remove «else if»")}">✕</button></div>` +
        `<div class="body">${listHTML(f.body, path + ".f" + k + ".", depth, T("أضف ما يُنفَّذ إذا تحقّق هذا الشرط", "Add what to do when this is true"), lastF === k)}</div></div>`).join("") +
      (hasElse ? `<div class="branch no"><div class="bar"><span class="blab">✘ ${T("وإلا", "else")}</span></div><div class="body">${listHTML(b.alt, path + ".e.", depth, "", true)}</div></div>` : "") +
      `<div class="ft">` + (fs.length < MAXELIF ? `<button type="button" class="addf" data-addf title="${T("سؤال آخر قبل «وإلا»", "Another question before «else»")}">＋ ${T("وإلا إذا", "else if")}</button>` : "") +
      (hasElse ? "" : addHTML(path + ".e.", depth, `＋ ${T("وإلا", "else")}`, T("ما يُنفَّذ إذا لم يتحقّق الشرط", "What to do when it is not true"))) + `</div>`;
  }
  else if (b.t === "rnd") inner = `<span class="xline">${varSel(b)} <b class="eq">=</b> <span class="rndv" title="${T("عدد عشوائي: يتغيّر كل مرة يعمل هذا السطر", "A random number: it changes every time this line runs")}">🎲 ` +
    `${numIn("lo", b.lo, -1000, 1000, 1, false, true)} <i class="to">${T("إلى", "to")}</i> ${numIn("hi", b.hi, -1000, 1000, 1, false, true)}</span></span>`;   // «🎲 الطول = عدد عشوائي من 1 إلى 100» (owner, 20 Dec 2026)
  else if (b.t === "wait") inner = `⏳ ${T("انتظر", "Wait")} ${numIn("sec", b.sec, LIMITS.secMin, LIMITS.secMax)} ${T("ثانية", "s")}`;
  else if (b.t === "clear") inner = `🧽 ${T("امسح الورقة", "Clear the paper")}`;
  else if (b.t === "brk") inner = `⛔ ${T("اكسر الحلقة", "Break the loop")} <small class="brkw">${T("اخرج من الحلقة الآن", "leave the loop now")}</small>`;
  else if (b.t === "print") inner = `🖨️ ${T("اطبع", "Print")} <span class="pitems">${b.items.map((it, k) => itemHTML(it, k, b.items.length > 1)).join("")}` +
    (b.items.length < LIMITS.items ? `<button type="button" class="padd" data-padd title="${T("أضف خانة: نص أو قيمة", "Add an item: a text or a value")}" aria-label="${T("أضف خانة", "Add an item")}">＋</button>` : "") + `</span>`;
  else if (b.t === "write") inner = `✍️ ${T("اكتب على الورقة", "Write on the paper")} ${itemHTML(b.item, 0, false)} ${T("بحجم", "size")} ${numIn("size", b.size, LIMITS.wsMin, LIMITS.wsMax, 2)} ` +
    `<select data-k="rot" class="rotsel" aria-label="${T("اتجاه الكتابة", "Direction of the text")}">${opts(ROTS, b.rot)}</select>`;
  else if (b.t === "repeat" || b.t === "loop") {   // every loop: the same open box; the first word («كرّر ▾») changes its kind
    // the level: a small number; its words («حلقة داخلية 3») show in the bar of ▲▼✕ when the card is touched (owner chose 4-A, 19 Dec 2026)
    const lw = !depth ? T("حلقة خارجية", "outer loop") : depth === 1 ? T("حلقة داخلية", "inner loop") : T(`حلقة داخلية ${depth + 1}`, `inner loop ${depth + 1}`);
    const lvl = hasLoop(b.body) || depth ? `<span class="lvl" title="${lw}" aria-label="${lw}"><b>${depth + 1}</b></span>` : "";
    const lctl = lvl ? ctl.replace('<span class="ctl">', `<span class="ctl"><span class="ctlw">${lw}</span>`) : ctl;   // the words, in the bar of ▲▼✕
    const head = b.t === "repeat" ? `${lpick(b, T("كرّر", "Repeat"))} ${numIn("n", b.n, 1, LIMITS.repeat)} ${T("مرة", "times")}`
      : b.lp === "forever" ? lpick(b, T("كرّر دائمًا ∞", "Repeat forever ∞"))
      : b.lp === "timer" ? `${lpick(b, T("⏱ كل", "⏱ Every"))} ${numIn("sec", b.sec, LIMITS.secMin, LIMITS.secMax, null, false, true)} ${T("ثانية، كرّر", "s, repeat")}`
      : b.lp === "while" ? `${lpick(b, T("كرّر طالما", "Repeat while"))} ${askHTML(b, depth)}`
      : lpick(b, T("نفّذ", "Do"));
    // «نفّذ … ثم كرّر طالما»: the question sits in the FOOT, because it is asked after the body
    const foot = b.lp === "do" ? `<div class="ft ask">${T("ثم كرّر طالما", "then repeat while")} ${askHTML(b, depth)}</div>` : `<div class="ft" aria-hidden="true">↻</div>`;
    inner = `<div class="hd">${head}${lvl}${lctl}</div><div class="body">${listHTML(b.body, path + ".", depth + 1, "", true)}</div>${foot}`;
  }
  const cls = b.t === "if" ? "cond" : b.t === "loop" ? "repeat loop " + b.lp : b.t;
  const box = b.t === "repeat" || b.t === "if" || b.t === "loop";
  return `<div class="blk ${cls}${b.t === "repeat" || b.t === "loop" ? " lv" + depth : ""}" data-path="${path}">${box ? inner.replace('<div class="hd">', '<div class="hd">' + grip) : grip + inner}${box ? "" : ctl}</div>`;
}
// one ＋ that opens the list of commands for the list «prefix». label: a word on it («＋ وإلا»); inFt: it sits in the tail of its box
function addHTML(prefix, depth, label, title, inFt) {
  // «إذا» needs a loop around it, unless there is a variable to ask about. The ＋ opens a short list of the commands as
  // small coloured blocks (owner, 18 Dec 2026: "a list to choose")
  const kinds = Object.entries(KIND).filter(([k]) => (!LOOPKINDS.has(k) || depth < LIMITS.depth) && (k !== "if" || depth > 0 || vars.length || clocksOn));
  // «اكسر الحلقة» works inside a loop only. Outside one it is still listed, greyed (owner, 20 Dec 2026: he could not find it
  // on his iPhone): a tap says where it goes, instead of hiding it
  return `<div class="add${inFt ? " inft" : ""}${label ? " lab" : ""}" data-list="${prefix}" data-d="${depth}"><button type="button" class="addbtn" data-open aria-haspopup="true" aria-expanded="false" title="${title || T("أضف أمرًا", "Add a command")}">` +
    (label ? `<span class="addlab">${label}</span>` : `<span class="plus">＋</span>${depth ? "" : `<span class="addlab">${T("أضف أمرًا", "Add a command")}</span>`}`) + `</button>` +
    `<div class="addmenu" role="menu" hidden>${kinds.map(([k, v]) => `<button type="button" role="menuitem" class="mi ${k}${k === "brk" && !depth ? " off" : ""}" data-add="${k}"${k === "brk" && !depth ? ' aria-disabled="true"' : ""}><span class="ico">${KICON[k]}</span>${L === "ar" ? v.ar : v.en}</button>`).join("")}</div></div>`;
}
function listHTML(list, prefix, depth, emptyText, inFt) {
  const items = list.map((b, i) => blockHTML(b, prefix + i, depth)).join("");
  const add = addHTML(prefix, depth, "", "", inFt);
  const empty = !list.length ? `<div class="empty">${emptyText ? emptyText : depth ? T("فارغ: أضف أمرًا داخل التكرار", "Empty: add a command inside the repeat") : T("أضف أول أمر:", "Add your first command:")}</div>` : "";
  return empty + items + add;
}
function listAt(prefix) {                          // "" = the program; "0.1." = inside block 0.1; "0.1.e." = its «وإلا»; "0.1.f0." = its first «وإلا إذا»
  if (!prefix) return prog;
  const parts = prefix.slice(0, -1).split("."), last = parts[parts.length - 1];
  if (last === "e") return blockAt(parts.slice(0, -1).join(".")).alt;
  if (/^f\d+$/.test(last)) return blockAt(parts.slice(0, -1).join(".")).elifs[+last.slice(1)].body;
  return blockAt(parts.join(".")).body;
}
function render() { pruneVars(); clocksOn = isLive(prog) || usesClock(prog); $("prog").innerHTML = listHTML(prog, "", 0); paintErr(); renderCode(); showVars(null); screenOn(); document.dispatchEvent(new Event("turtle:rendered")); }
const changed = () => { render(); stale(); saveHash(); };
// the block (or the «وإلا إذا» of an «if», or an item of «اطبع» / «اكتب») that a field belongs to
function ownerOf(el) {
  const b = blockAt(el.closest(".blk").dataset.path), f = el.closest("[data-f]"), it = el.closest("[data-item]");
  if (it && it.closest(".blk") === el.closest(".blk")) return itemsOf(b)[+it.dataset.item];
  return f && f.closest(".blk") === el.closest(".blk") && b.elifs ? b.elifs[+f.dataset.f] : b;
}

$("prog").addEventListener("change", e => {
  const el = e.target;
  const k = el.dataset.k; if (!k) return;
  const b = ownerOf(el);
  if (k === "txt") { b.s = cleanText(el.value); el.value = b.s; renderCode(); stale(); saveHash(); return; }   // a text item: one safe line
  if (k === "qtxt") { b.n = TX(cleanText(el.value)); el.value = b.n.s; renderCode(); stale(); saveHash(); return; }   // a question's text
  if (el.type === "color") { b.c = el.value.toLowerCase(); changed(); return; }
  if (k === "v") {                                  // «[variable ▾] =»
    if (el.value === "+new") { askVar(id => { if (id) b.v = id; changed(); }); return; }
    b.v = el.value; changed(); return;
  }
  if (k === "on") {                                 // what «إذا» asks about: a lap, or a variable
    if (el.value.startsWith("lap")) { delete b.on; b.lv = +el.value.slice(3); } else { b.on = el.value; b.lv = 0; }
    changed(); return;
  }
  if (el.dataset.ri != null && isRnd(b[k])) {        // «🎲 [from] إلى [to]»: whole numbers inside the box's limits (from above to = a clear message when it runs)
    const i = +el.dataset.ri, r = readNum(el.value);
    if (r === null) { badNum(); el.value = b[k].r[i]; return; }
    b[k].r[i] = Math.min(+el.max, Math.max(+el.min, Math.round(r))); el.value = b[k].r[i]; renderCode(); stale(); saveHash(); return;
  }
  if (el.tagName === "SELECT") { b[k] = k === "lv" ? +el.value : el.value; if (el.closest(".blk.cond, .blk.loop") === el.closest(".blk")) { changed(); return; } }
  else { const lo = +el.min, hi = +el.max, r = readNum(el.value);   // digits of any language (١٢، १२، １２ …); not a number: the old value stays
    if (r === null) { badNum(); el.value = isRef(b[k]) ? lo : b[k]; return; }
    const v = el.dataset.dec ? Math.round(r * 10) / 10 : Math.round(r); b[k] = Math.min(hi, Math.max(lo, v)); el.value = b[k]; }
  renderCode(); stale(); saveHash();
});
function closeMenus(except) {
  document.querySelectorAll(".addmenu:not([hidden]), .swatches:not([hidden]), .vmenu:not([hidden]), .lmenu:not([hidden])").forEach(m => { if (m !== except) { m.hidden = true; m.previousElementSibling.setAttribute("aria-expanded", "false"); } });
}
document.addEventListener("click", e => { if (!e.target.closest(".add, .cpick, .nv, .lpick")) closeMenus(); });
// typing in a text item: the code view follows each letter (the drawing waits for «ارسم»)
$("prog").addEventListener("input", e => {
  const el = e.target;
  if (el.dataset.k !== "txt") return; ownerOf(el).s = cleanText(el.value); renderCode(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeMenus(); });
$("prog").addEventListener("click", e => {
  const open = e.target.closest("[data-open], [data-copen], [data-vopen], [data-lopen]");
  if (open) {
    const m = open.nextElementSibling; closeMenus(m); m.hidden = !m.hidden; open.setAttribute("aria-expanded", String(!m.hidden));
    if (!m.hidden) {
      // keep the list inside the program's width: a ＋ in a tail can be far to one side, and a list that sticks out would
      // slide the whole program sideways (owner, 19 Dec 2026)
      m.style.translate = ""; m.style.width = ""; m.classList.remove("fit");
      // the part of the program that can be seen: a wide program scrolls sideways inside its panel (owner chose 8-A)
      const pg = $("prog").getBoundingClientRect(), pan = $("prog").closest(".panel"), pv = pan ? pan.getBoundingClientRect() : pg;
      const pl = Math.max(pg.left, pv.left + (pan ? pan.clientLeft : 0)), prr = Math.min(pg.right, pan ? pv.left + pan.clientLeft + pan.clientWidth : pg.right);
      const pr = { left: pl, right: prr, width: prr - pl };
      if (m.getBoundingClientRect().width > pr.width) { m.classList.add("fit"); m.style.width = Math.floor(pr.width) + "px"; }   // longer words (English) wrap inside their button
      const r = m.getBoundingClientRect();
      const dx = r.left < pr.left ? pr.left - r.left : r.right > pr.right ? pr.right - r.right : 0;
      if (dx) m.style.translate = Math.round(dx) + "px 0";
      m.querySelector("button").focus({ preventScroll: true }); m.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
    }
    return;
  }
  const lset = e.target.closest("[data-lset]");
  if (lset) { closeMenus(); switchLoop(lset.closest(".blk"), lset.dataset.lset); return; }
  const sw = e.target.closest("button[data-c]");
  if (sw) { blockAt(sw.closest(".blk").dataset.path).c = sw.dataset.c; changed(); return; }
  const tset = e.target.closest("[data-tset]");
  if (tset) {                                       // an item becomes a text: a variable gives its name («العمر» the word), a number its digits
    const it = ownerOf(tset); closeMenus();
    if (!tset.closest("[data-item]")) { if (!isTxt(it.n)) { it.n = TX(cleanText(isRef(it.n) ? vname(it.n) : nf(it.n))); changed(); } return; }   // a question's value becomes a text
    if (it.s == null) { it.s = cleanText(isRef(it.n) ? vname(it.n) : String(nf(it.n))); delete it.n; changed(); }
    return;
  }
  const vset = e.target.closest("[data-vset]");
  if (vset && vset.closest("[data-item]")) {        // an item becomes a number (1, or the number it held) or a variable
    const it = ownerOf(vset), to = vset.dataset.vset;
    const n = to || (it.s == null && !isRef(it.n) ? it.n : Number.isFinite(+it.s) && it.s.trim() !== "" ? Math.max(-VMAX, Math.min(VMAX, +it.s)) : 1);
    delete it.s; it.n = n; changed(); return;
  }
  if (vset) {                                       // a number box: «رقم» or a variable
    const b = ownerOf(vset), k = vset.dataset.vk, to = vset.dataset.vset;
    if (to === "@rnd") { if (!isRnd(b[k])) b[k] = rndFor(b, k, +vset.dataset.lo, +vset.dataset.hi); }
    else if (to) b[k] = to;
    else if (isRnd(b[k])) b[k] = b[k].r[1];          // «رقم» after 🎲: the biggest number of the range
    else if (isTxt(b[k])) b[k] = toNum(b[k]);
    else if (isRef(b[k])) { const lo = +vset.dataset.lo, hi = +vset.dataset.hi; b[k] = Math.min(hi, Math.max(lo, k === "w" || k === "a" || k === "b" || k === "sec" || k === "lo" ? 1 : k === "hi" ? 100 : k === "size" ? (b.t === "write" ? 18 : 100) : 10)); }
    changed(); return;
  }
  const padd = e.target.closest("[data-padd]");
  if (padd) {                                       // «＋» of «اطبع»: after a text comes a value (the first variable), after a value a text
    const b = blockAt(padd.closest(".blk").dataset.path); if (b.items.length >= LIMITS.items) return;
    const last = b.items[b.items.length - 1];
    b.items.push(last.s != null ? VL(vars.length ? "$" + vars[0].id : 1) : TX(T("كلمة", "word"))); changed(); return;
  }
  const pdel = e.target.closest("[data-pdel]");
  if (pdel) { const b = blockAt(pdel.closest(".blk").dataset.path); if (b.items.length > 1) { b.items.splice(+pdel.dataset.pdel, 1); changed(); } return; }
  const addf = e.target.closest("[data-addf]");
  if (addf) {                                       // «＋ وإلا إذا»: a new question, asked after the ones above
    const b = blockAt(addf.closest(".blk").dataset.path); b.elifs = b.elifs || [];
    if (b.elifs.length >= MAXELIF) return;
    const last = b.elifs.length ? b.elifs[b.elifs.length - 1] : b;
    b.elifs.push(isRef(last.on) ? Q("lt", 10, last.on) : Object.assign(Q(last.k === "even" ? "odd" : "even"), { lv: last.lv || 0 }));
    b.elifs[b.elifs.length - 1].body = [];
    changed(); return;
  }
  const delf = e.target.closest("[data-delf]");
  if (delf) {
    const b = blockAt(delf.closest(".blk").dataset.path); b.elifs.splice(+delf.dataset.delf, 1);
    if (!b.elifs.length) delete b.elifs;
    changed(); return;
  }
  const add = e.target.closest("[data-add]"), act = e.target.closest("[data-act]");
  if (add) {
    const box = add.closest(".add"), list = listAt(box.dataset.list), kind = add.dataset.add;
    if (kind === "brk" && +box.dataset.d === 0) {   // outside a loop: say where it goes (it is not added)
      closeMenus();                                 // (the open menu would cover the message)
      toast(hasLoop(prog) ? T("«اكسر الحلقة» يعمل داخل حلقة فقط: افتح ＋ الذي داخل «كرّر»", "“Break the loop” works only inside a loop: open the ＋ inside your «Repeat»")
        : T("«اكسر الحلقة» يعمل داخل حلقة فقط: أضف «كرّر» أولًا، ثم افتح ＋ الذي داخله", "“Break the loop” works only inside a loop: add a «Repeat» first, then open the ＋ inside it"));
      return;
    }
    if (countBlocks(prog) >= LIMITS.blocks) { toast(T("وصلت إلى أقصى عدد من الأوامر", "Command limit reached")); return; }
    closeMenus();
    if (kind === "asg") {                           // «متغيّر =» needs a variable: none yet → make one first (only its name)
      const pre = box.dataset.list || "";            // a touch screen: the new line opens its keypad at once (xpad.js)
      const opened = () => { if (typeof xpOpenAt === "function") xpOpenAt(pre + (list.length - 1)); };
      if (vars.length) { list.push(KIND[kind].make(vars[0].id)); changed(); opened(); }
      else askVar(id => { if (id) { list.push(KIND[kind].make(id)); changed(); opened(); } });
      return;
    }
    if (kind === "rnd") {                           // «🎲 متغيّر = عدد عشوائي» needs a variable too: none yet → make one first
      if (vars.length) { list.push(KIND[kind].make(vars[0].id)); changed(); }
      else askVar(id => { if (id) { list.push(KIND[kind].make(id)); changed(); } });
      return;
    }
    if (kind === "while" || kind === "do") { addAsk(kind, list, list.length, +box.dataset.d); return; }
    const b = KIND[kind].make();
    if (kind === "if" && +box.dataset.d === 0) { b.on = vars.length ? "$" + vars[0].id : "$@sec"; b.k = "lt"; b.n = vars.length ? 10 : 30; }   // outside loops: it asks about a variable (or the time)
    list.push(b); changed(); return;
  }
  if (act) {
    const path = act.closest(".blk").dataset.path, parts = path.split("."), i = +parts.pop();
    const list = listAt(parts.length ? parts.join(".") + "." : "");
    if (act.dataset.act === "del") list.splice(i, 1);
    else { const j = act.dataset.act === "up" ? i - 1 : i + 1; if (j < 0 || j >= list.length) return; [list[i], list[j]] = [list[j], list[i]]; }
    changed();
  }
});
const badNum = () => toast(T("اكتب رقمًا فقط: أرقام ونقطة عشرية واحدة، مثل 2.5 أو ٢٫٥", "Type a number only: digits and one decimal point, like 2.5"));
/* − / ＋ : tap = one step; hold = keeps stepping, faster after a moment. They live in the number window (cards.js), and step
   the number box that window belongs to (numFor) */
function bump(btn) {
  const inp = numFor(btn); if (!inp || !inp.isConnected) return false;
  const lo = +inp.min, hi = +inp.max;
  const r = inp.dataset.dec ? x => Math.round(x * 10) / 10 : Math.round;   // seconds: one decimal
  const v = Math.min(hi, Math.max(lo, r((r(readNum(inp.value) ?? 0) || 0) + +btn.dataset.step)));
  if (String(v) === inp.value) return false;
  inp.value = v; inp.dispatchEvent(new Event("change", { bubbles: true })); return true;
}
let holdT = null, held = false;
function stopHold() { clearTimeout(holdT); holdT = null; }
function stepKeys(root) {
  root.addEventListener("pointerdown", e => {
    const btn = e.target.closest("[data-step]"); if (!btn) return;
    held = false; stopHold();
    let n = 0;
    const tick = () => { held = true; if (!bump(btn)) return stopHold(); n++; holdT = setTimeout(tick, n > 8 ? 40 : 110); };
    holdT = setTimeout(tick, 450);
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach(ev => root.addEventListener(ev, stopHold));
  root.addEventListener("click", e => {
    const btn = e.target.closest("[data-step]"); if (!btn) return;
    e.stopPropagation();
    if (held) { held = false; return; }             // the hold already stepped
    bump(btn);
  }, true);
  root.addEventListener("contextmenu", e => { if (e.target.closest("[data-step]")) e.preventDefault(); });
}
function countBlocks(list) { return list.reduce((n, b) => n + 1 + kidsOf(b).reduce((m, l) => m + countBlocks(l), 0), 0); }
// a new «كرّر طالما» / «نفّذ ثم كرّر طالما» needs a question that can change: it asks about the first variable and adds
// «X = X + 1» inside, so it ends by itself (the child changes it). No variable yet: «متغيّر جديد» first, then «X = 0» before the loop.
function addAsk(kind, list, at, depth, body) {   // body: switching an existing loop (it replaces list[at] and keeps its body)
  const inc = id => ASG(id, "$" + id, "+", 1);
  const make = (id, more) => (kind === "while" ? WHILE : DOWHILE)(Q("lt", 10, "$" + id), ...(body ? body.concat(more ? [inc(id)] : []) : [inc(id)]));
  const adds = body ? (vars.length ? 0 : 2) : (vars.length ? 2 : 3);   // blocks this adds to the program
  if (countBlocks(prog) + adds > LIMITS.blocks) { toast(T("وصلت إلى أقصى عدد من الأوامر", "Command limit reached")); return; }
  if (vars.length) { list.splice(at, body ? 1 : 0, make(vars[0].id, false)); changed(); return; }
  askVar(id => { if (id) list.splice(at, body ? 1 : 0, ASG(id, 0), make(id, true)); changed(); });
}
// «كرّر ▾»: change a loop's kind; its body stays. A question is kept, or made (as addAsk) when the new kind needs one.
function switchLoop(el, to) {
  const path = el.dataset.path, parts = path.split("."), i = +parts.pop(), list = listAt(parts.length ? parts.join(".") + "." : ""), b = list[i];
  if ((b.t === "repeat" ? "count" : b.lp) === to) return;
  let depth = 0; for (let n = el.parentElement.closest(".blk.repeat"); n; n = n.parentElement.closest(".blk.repeat")) depth++;   // loops around it
  const body = b.body;
  if (to === "count") list[i] = R(10, ...body);
  else if (to === "forever") list[i] = FOREVER(...body);
  else if (to === "timer") list[i] = EVERY(b.sec != null ? b.sec : 1, ...body);
  else {
    const q = isAsk(b) ? Object.assign(Q(b.k, b.n), { lv: b.lv || 0 }, isRef(b.on) ? { on: b.on } : {})   // keep the question
      : vars.length ? Q("lt", 10, "$" + vars[0].id) : depth ? Q("lt", 10) : null;
    if (!q) { addAsk(to, list, i, 0, body); return; }   // nothing to ask about yet: make a variable first
    list[i] = (to === "while" ? WHILE : DOWHILE)(q, ...body);
  }
  changed();
}
