/* © 2026 qeuapps.com (Q Apps) — جميع الحقوق محفوظة. All rights reserved. Copying or republishing without permission is not allowed. */
/* state.js — the program being edited and its variables.
   Holds: prog (the blocks in «برنامجك»), vars (its variables), variable helpers (isRef, varOf, vname, exVars, codeOk,
   RESERVED names), refsIn() / pruneVars() (a variable no block uses is dropped), clocksOn / usedClocks (the real-time values:
   offered in the menus of programs that work with time, listed in «📦» when used).
   Depends on: core.js, blocks.js, examples.js (prog starts as example 0). */
"use strict";

/* ---------------- program state ---------------- */
let prog = JSON.parse(JSON.stringify(EXAMPLES[0].p));
let progName = "";                                 // the program's name (💾 file.js); "" = no name yet
let vars = [];                                     // the program's variables: [{ id, name, code }] (name = what the child typed)
const MAXVARS = 6, VMAX = 1000000;
const isRef = x => typeof x === "string" && x[0] === "$";
const varOf = x => isClk(x) ? clockVar(x.slice(1)) : isRef(x) ? (VCTX || vars).find(v => v.id === x.slice(1)) : null;
const clockVar = id => ({ id, name: T(CLOCKS[id].ar, CLOCKS[id].en), code: CLOCKS[id].py, clock: true });   // «الثانية الآن» acts as a variable you cannot set
let VCTX = null;                                   // while drawing an example card: that example's variables
const vname = x => { const v = varOf(x); return v ? v.name : "?"; };
const exVars = x => (x.v || []).map(v => ({ id: v.id, name: L === "ar" ? v.ar : v.en, code: v.code }));
// names that would break the code view (Python keywords, our own helpers, loop counters)
const RESERVED = new Set(("False None True and as assert async await break class continue def del elif else except finally for from global if import in is " +
  "lambda nonlocal not or pass raise return try while with yield print range len int str list max min sum abs round type input " +
  "t turtle random polygon star circle_shape forward dash COLORS i j k m n lap write_turned written").split(" "));
const codeOk = c => /^[A-Za-z_][A-Za-z0-9_]{0,19}$/.test(c) && !RESERVED.has(c);
function refsIn(list, out = new Set()) {           // ids of the variables a list of blocks uses
  for (const b of list) {
    for (const k of ["n", "size", "deg", "w", "a", "sec", "lo", "hi"]) if (isRef(b[k])) out.add(b[k].slice(1));
    if (b.t === "asg") xVals(xOf(b), t => { if (isRef(t)) out.add(t.slice(1)); });   // every value of a «=» line
    if (b.t === "asg" && Array.isArray(b.src)) b.src.forEach(t => { if (t && typeof t === "object" && t.v) out.add(t.v); });   // and every piece in its box (also while it is being typed)
    if (b.v) out.add(b.v);
    for (const i of itemsOf(b)) if (isRef(i.n)) out.add(i.n.slice(1));   // «اطبع» / «اكتب على الورقة»: a value item
    for (const c of [b, ...(b.elifs || [])]) { if ((b.t === "if" || isAsk(b)) && isRef(c.on)) out.add(c.on.slice(1)); if ((b.t === "if" || isAsk(b)) && isRef(c.n)) out.add(c.n.slice(1)); }
    kidsOf(b).forEach(l => refsIn(l, out));
  }
  return out;
}
function pruneVars() { const u = refsIn(prog); vars = vars.filter(v => u.has(v.id)); usedClocks = Object.keys(CLOCKS).filter(id => u.has(id)); }   // a variable no block uses is dropped
// the real-time values appear in the ▾ menus once the program works with time (a new loop kind, «انتظر» or «امسح») or
// already uses one; other programs keep their menus as before. Set by render() (editor.js).
let clocksOn = false, usedClocks = [];
