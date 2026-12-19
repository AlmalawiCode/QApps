/* © 2026 qeuapps.com (Q Apps) — جميع الحقوق محفوظة. All rights reserved. Copying or republishing without permission is not allowed. */
/* vars.js — the «متغيّر جديد» window and the «📦 المتغيّرات» panel.
   Holds: VDICT (Arabic name -> code name), codeFor(), askVar() / varDone() (the dialog), showVars() (each variable and its value,
   and the real-time values the program uses).
   Depends on: core, state, engine (dval), editor (changed). */
"use strict";

/* ---------------- variables: the «new variable» window ---------------- */
// the name the child types → a name for the code (English letters), from a small dictionary
const VDICT = { "العمر": "age", "الطول": "size", "الزاوية": "angle", "العدد": "count", "السرعة": "speed", "الحجم": "size2", "س": "x", "ص": "y", "النقاط": "points", "الدرجة": "step",
  "الأضلاع": "sides", "الخطوة": "step", "المسافة": "gap", "الحلقة": "ring", "الارتفاع": "height", "السماكة": "width", "المجموع": "total" };
function codeFor(name, taken) {
  const t = name.trim(), base = VDICT[t] || VDICT["ال" + t] || (codeOk(t) ? t : "");
  if (base && !taken.has(base)) return base;
  for (let i = base ? 2 : 1; ; i++) { const c = (base || "var") + i; if (codeOk(c) && !taken.has(c)) return c; }
}
let varCb = null, codeTouched = false;
function askVar(cb) {
  if (vars.length >= MAXVARS) { toast(T(`يكفي ${MAXVARS} متغيّرات`, `${MAXVARS} variables at most`)); cb(null); return; }
  varCb = cb; codeTouched = false;
  $("varName").value = ""; $("varCode").value = codeFor("", new Set(vars.map(v => v.code))); $("varErr").textContent = "";
  $("varDlg").showModal(); $("varName").focus();
}
$("varName").addEventListener("input", () => { if (!codeTouched) $("varCode").value = codeFor($("varName").value, new Set(vars.map(v => v.code))); $("varErr").textContent = ""; });
$("varCode").addEventListener("input", () => { codeTouched = true; $("varErr").textContent = ""; });
function varDone(ok) {
  const cb = varCb; varCb = null;
  if (!ok) { $("varDlg").close(); if (cb) cb(null); return; }
  const name = $("varName").value.replace(/[<>&"'`]/g, "").trim(), code = $("varCode").value.trim();
  const err = !name ? T("اكتب اسمًا للمتغيّر.", "Type a name for the variable.")
    : name.length > 16 ? T("الاسم طويل: 16 حرفًا على الأكثر.", "The name is long: 16 letters at most.")
    : vars.some(v => v.name === name) ? T("هذا الاسم موجود. اختر اسمًا آخر.", "This name is taken. Pick another.")
    : !/^[A-Za-z_][A-Za-z0-9_]*$/.test(code) ? T("الاسم في الكود: حروف إنجليزية وأرقام و _ فقط، ولا يبدأ برقم.", "Name in the code: English letters, digits and _ only, not starting with a digit.")
    : code.length > 20 || RESERVED.has(code) ? T("هذا الاسم محجوز في الكود. اختر غيره.", "This name is reserved in the code. Pick another.")
    : vars.some(v => v.code === code) ? T("هذا الاسم مستخدم في الكود. اختر غيره.", "This code name is taken. Pick another.") : "";
  if (err) { varCb = cb; $("varErr").textContent = err; return; }
  let n = 1; while (vars.some(v => v.id === "v" + n)) n++;
  const v = { id: "v" + n, name, code }; vars.push(v);
  $("varDlg").close(); if (cb) cb(v.id);
}
$("varForm").addEventListener("submit", e => { e.preventDefault(); varDone(true); });
$("varCancel").onclick = () => varDone(false);
$("varDlg").addEventListener("cancel", e => { e.preventDefault(); varDone(false); });   // Esc
/* ---------------- «📦 المتغيّرات»: each variable and its value now ---------------- */
// shown only when the program has variables; «؟» until a «=» line gives a value (owner chose 1-A, 19 Dec 2026)
// the real-time values the program uses are listed too («🕒 الثانية الآن = 30»), the value the program read last
function showVars(env, now) {
  const box = $("varsBox"); if (!box) return;
  box.hidden = !vars.length && !usedClocks.length; if (box.hidden) { box.innerHTML = ""; return; }
  box.innerHTML = `<b class="vt">📦 ${T("المتغيّرات", "Variables")}</b>` + vars.map(v =>
    `<span class="vrow${v.id === now ? " now" : ""}"><i>${esc(v.name)}</i> = <b>${dval("$" + v.id, env)}</b></span>`).join("") +
    usedClocks.map(id => `<span class="vrow clk"><i>🕒 ${T(CLOCKS[id].ar, CLOCKS[id].en)}</i> = <b>${dval("$" + id, env)}</b></span>`).join("");
}

