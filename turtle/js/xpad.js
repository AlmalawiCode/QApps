/* © 2026 qeuapps.com (Q Apps) — جميع الحقوق محفوظة. All rights reserved. Copying or republishing without permission is not allowed. */
/* xpad.js — the «=» line on a phone or a tablet: a keypad like a calculator (owner chose 1-A + 2-A, 20 Dec 2026).
   Why: on an iPhone the typing box brought the letters keyboard, a caret that is hard to put beside «10», and two menus at
   once (the iPhone's Paste / Select and «اختر المتغيّر»). On a touch screen the box is no longer typed in: a tap opens this
   sheet. The line is shown as pieces (variable, sign, number, bracket, text); a tap on a piece chooses it (yellow) and the
   next key replaces it, so «10» becomes «9» with two taps. Ready lines for a counter at the top (2-A):
   «= 0», «= X + 1», «= X − 1», «= X × 2» (the number is chosen, so typing 10 makes «X + 10»).
   The line is written back as the same pieces the typing box makes (strings and { v: id }), then setSrc() reads it:
   the code, Python, links and examples are the same as before. The computer keeps the typing box.
   Only «نص» uses the phone's keyboard, in its own small field. Nothing waits here (every key is instant), so no spinner.
   Depends on: core, blocks (srcTokens, parseSrc, OPS, CLOCKS), state, editor (blockAt, xvName, clockIds, changed),
   drag (remember). */
"use strict";

const XPAD = () => matchMedia("(pointer: coarse)").matches;
const XSIGN = { "+": "+", "-": "−", "*": "×", "/": "÷", "%": "%" };
let xp = null;                                       // { path, toks, caret, sel, fresh, start }

function xpTokens(src) {                             // the line as pieces; an unreadable line starts from what can be read
  try {
    return srcTokens(src).map(t => t.k === "var" ? { k: "var", id: t.v.slice(1) }
      : t.k === "num" ? { k: "num", s: String(t.raw).replace(/[٫．]/g, ".") }
      : t.k === "txt" ? { k: "txt", s: t.v }
      : t.v === "(" || t.v === ")" ? { k: "par", c: t.v } : { k: "op", c: t.v });
  } catch (e) { return []; }
}
function xpSrc(toks) {                               // pieces -> what the typing box would hold
  const out = []; let s = "";
  for (const t of toks) {
    if (t.k === "var") { if (s) out.push(s); s = ""; out.push({ v: t.id }); continue; }
    const p = t.k === "num" ? t.s : t.k === "op" ? XSIGN[t.c] : t.k === "par" ? t.c : (t.s.includes("»") ? `"${t.s.replace(/"/g, "")}"` : `«${t.s}»`);
    s += (s || out.length ? " " : "") + p + " ";
  }
  if (s.trim()) out.push(s.replace(/\s+$/, ""));
  return out;
}
const xpName = id => xvName(id);
function xpPiece(t, i) {
  const on = xp.sel === i ? " on" : "";
  const txt = t.k === "var" ? esc(xpName(t.id)) : t.k === "num" ? esc(t.s || "…") : t.k === "op" ? XSIGN[t.c] : t.k === "par" ? t.c : "«" + esc(t.s) + "»";
  return `<button type="button" class="xpp ${t.k}${CLOCKS[t.id] ? " clk" : ""}${on}" data-xpi="${i}">${txt}</button>`;
}
function xpDraw() {
  const d = $("xpad"), b = blockAt(xp.path); if (!b) { d.close(); return; }
  const pcs = xp.toks.map(xpPiece);
  if (xp.sel < 0) pcs.splice(xp.caret, 0, `<i class="xpcaret" aria-hidden="true"></i>`);
  d.querySelector(".xpline").innerHTML = pcs.join("") || `<i class="xpcaret" aria-hidden="true"></i>`;
  d.querySelector(".xpvar").textContent = vname("$" + b.v);
  const r = xp.toks.length ? parseSrc(xpSrc(xp.toks)) : { err: ["السطر فارغ: اكتب رقمًا، أو اختر متغيّرًا.", "The line is empty: type a number, or choose a variable."] };
  const er = d.querySelector(".xperr"); er.textContent = r.err ? "⚠ " + T(r.err[0], r.err[1]) : ""; er.hidden = !r.err;
  const n = vname("$" + b.v);
  d.querySelector(".xpquick").innerHTML = [["0"], ["v", "+", "1"], ["v", "−", "1"], ["v", "×", "2"]].map((q, i) =>
    `<button type="button" data-xpq="${i}">= ${q.map(x => x === "v" ? esc(n) : x).join(" ")}</button>`).join("");
  d.querySelector(".xpvars").innerHTML = vars.map(v => `<button type="button" class="var" data-xpv="${v.id}">📦 ${esc(v.name)}</button>`).join("") +
    clockIds().map(id => `<button type="button" class="var clk" data-xpv="${id}">${xpName(id)}</button>`).join("");
  d.querySelector(".xptext").hidden = !xp.texting;
}
function xpOpen(box) {
  const el = box.closest(".blk"); if (!el) return;
  const b = blockAt(el.dataset.path); if (!b) return;
  const toks = xpTokens(srcOf(b));
  xp = { path: el.dataset.path, toks, caret: toks.length, sel: -1, fresh: false, start: JSON.stringify(toks), texting: false };
  xpDraw(); $("xpad").showModal();
}
function xpOpenAt(path) {                          // a new «=» line on a touch screen: its keypad opens at once
  if (!XPAD()) return;
  const box = document.querySelector(`#prog .blk[data-path="${path}"] .xbox`);
  if (box) { box.scrollIntoView({ block: "nearest" }); xpOpen(box); }
}
function xpDone() {                                  // the line is kept (also when the sheet is closed another way)
  if (!xp) return;
  const b = blockAt(xp.path), was = xp; xp = null;
  if ($("xpad").open) $("xpad").close();
  if (!b || JSON.stringify(was.toks) === was.start) return;
  remember(); setSrc(b, xpSrc(was.toks)); changed();
}
// one key: it replaces the chosen piece, or goes in at the caret
function xpPut(t) {
  const T0 = xp.toks;
  if (xp.sel >= 0) {
    const cur = T0[xp.sel];
    if (t.k === "op" && cur.k !== "op") { xp.caret = xp.sel + 1; xp.sel = -1; }   // a sign after a number or a variable
    else { T0[xp.sel] = t; xp.caret = xp.sel + 1; xp.fresh = false; if (t.k !== "num") xp.sel = -1; return; }
  }
  T0.splice(xp.caret, 0, t); xp.caret++;
}
function xpDigit(c) {
  const T0 = xp.toks;
  if (xp.sel >= 0 && T0[xp.sel].k === "num") {
    const t = T0[xp.sel];
    if (xp.fresh) { t.s = c === "." ? "0." : c; xp.fresh = false; }
    else if (t.s.length < 12 && !(c === "." && t.s.includes("."))) t.s = t.s === "0" && c !== "." ? c : t.s + c;
    return;
  }
  const prev = xp.sel < 0 && T0[xp.caret - 1];
  if (prev && prev.k === "num") { if (prev.s.length < 12 && !(c === "." && prev.s.includes("."))) prev.s = prev.s === "0" && c !== "." ? c : prev.s + c; return; }
  xpPut({ k: "num", s: c === "." ? "0." : c });
  if (xp.sel >= 0) xp.sel = -1;
}
function xpBack() {
  const T0 = xp.toks;
  if (xp.sel >= 0) {
    const t = T0[xp.sel];
    if (t.k === "num" && !xp.fresh && t.s.length > 1) { t.s = t.s.slice(0, -1); return; }
    T0.splice(xp.sel, 1); xp.caret = xp.sel; xp.sel = -1; return;
  }
  const t = T0[xp.caret - 1]; if (!t) return;
  if (t.k === "num" && t.s.length > 1) { t.s = t.s.slice(0, -1); return; }
  T0.splice(xp.caret - 1, 1); xp.caret--;
}

// the sheet, made once
(() => {
  const d = document.createElement("dialog"); d.id = "xpad"; d.className = "xpad"; d.setAttribute("aria-label", T("لوحة السطر «=»", "The «=» line keypad"));
  const k = (c, cls = "", lab = c) => `<button type="button" class="${cls}" data-xpk="${c}">${lab}</button>`;
  d.innerHTML = `<div class="xphead"><b class="xpvar"></b><b class="xpeq">=</b><div class="xpline" dir="${T("rtl", "ltr")}"></div></div>
    <p class="xperr" role="alert" hidden></p>
    <div class="xpquick" aria-label="${T("أسطر جاهزة", "Ready lines")}"></div>
    <div class="xpvars"></div>
    <div class="xptext" hidden><input id="xpTxt" maxlength="${LIMITS.text}" autocomplete="off" placeholder="${T("اكتب النص", "Type the text")}"><button type="button" class="ok" data-xpk="txtok">✓</button></div>
    <div class="xpkeys">
      ${k("7")}${k("8")}${k("9")}${k("back", "del", "⌫")}
      ${k("4")}${k("5")}${k("6")}${k("+", "o")}
      ${k("1")}${k("2")}${k("3")}${k("-", "o", "−")}
      ${k("0")}${k(".")}${k("*", "o", "×")}${k("/", "o", "÷")}
      ${k("(", "o")}${k(")", "o")}${k("%", "o")}${k("txt", "t", "«" + T("نص", "text") + "»")}
      ${k(T("next", "prev"), "mv", "◀")}${k(T("prev", "next"), "mv", "▶")}${k("done", "done", "✓ " + T("تمّ", "Done"))}
    </div>`;
  document.body.appendChild(d);
  d.addEventListener("close", () => { if (xp) xpDone(); });
  d.addEventListener("click", e => {
    if (!xp) return;
    if (e.target === d) { xpDone(); return; }                   // a tap outside the sheet: keep the line, close
    const pc = e.target.closest("[data-xpi]"), q = e.target.closest("[data-xpq]"), v = e.target.closest("[data-xpv]"), key = e.target.closest("[data-xpk]");
    const b = blockAt(xp.path); if (!b) return;
    if (pc) { const i = +pc.dataset.xpi; if (xp.sel === i) { xp.sel = -1; xp.caret = i + 1; } else { xp.sel = i; xp.fresh = xp.toks[i].k === "num"; } xp.texting = false; }
    else if (e.target.closest(".xpline")) { xp.sel = -1; xp.caret = xp.toks.length; }
    else if (q) {                                               // a ready line: its number is chosen, so typing replaces it
      const me = { k: "var", id: b.v };
      xp.toks = [[{ k: "num", s: "0" }], [me, { k: "op", c: "+" }, { k: "num", s: "1" }], [me, { k: "op", c: "-" }, { k: "num", s: "1" }], [me, { k: "op", c: "*" }, { k: "num", s: "2" }]][+q.dataset.xpq];
      xp.sel = xp.toks.length - 1; xp.fresh = true; xp.caret = xp.toks.length;
    }
    else if (v) xpPut({ k: "var", id: v.dataset.xpv });
    else if (key) {
      const c = key.dataset.xpk;
      if (c === "done") { xpDone(); return; }
      if (/^[0-9.]$/.test(c)) xpDigit(c);
      else if (c === "back") xpBack();
      else if (c === "next" || c === "prev") { xp.sel = -1; xp.caret = Math.max(0, Math.min(xp.toks.length, xp.caret + (c === "next" ? 1 : -1))); }
      else if (c === "(" || c === ")") xpPut({ k: "par", c });
      else if (c === "txt") { xp.texting = true; xpDraw(); const t = xp.sel >= 0 && xp.toks[xp.sel].k === "txt" ? xp.toks[xp.sel].s : ""; $("xpTxt").value = t; $("xpTxt").focus(); return; }
      else if (c === "txtok") {
        const s = cleanText($("xpTxt").value);
        if (!s) { $("xpTxt").focus(); toast(T("اكتب النص أولًا، ثم ✓", "Type the text first, then ✓")); return; }
        xpPut({ k: "txt", s }); xp.texting = false; if (xp.sel >= 0) xp.sel = -1;
      }
      else xpPut({ k: "op", c });
    }
    xpDraw();
  });
  $("xpTxt").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); d.querySelector('[data-xpk="txtok"]').click(); } });
})();

// a tap on the «=» box on a touch screen opens the sheet (the box itself is not typed in there: editor.js)
$("prog").addEventListener("click", e => {
  const box = e.target.closest(".xbox"); if (!box || !XPAD()) return;
  e.preventDefault(); e.stopPropagation(); xpOpen(box);
}, true);
$("prog").addEventListener("keydown", e => {
  const box = e.target.closest && e.target.closest(".xbox"); if (!box || !XPAD() || (e.key !== "Enter" && e.key !== " ")) return;
  e.preventDefault(); xpOpen(box);
});
