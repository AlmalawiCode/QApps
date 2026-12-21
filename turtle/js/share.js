/* © 2026 qeuapps.com (Q Apps) — جميع الحقوق محفوظة. All rights reserved. Copying or republishing without permission is not allowed. */
/* share.js — the program in the link (#p=...), «شارك» and «احفظ الصورة».
   Holds: enc() / dec(), saveHash(), loadHash() (also old links), sanitize() + sanVars() (a shared link may hold anything:
   keep only known blocks, safe numbers and safe names), rawHas() / needsStart().
   Depends on: core, blocks, examples, state, editor (render), gallery.
   The new blocks (18 Dec 2026): loops { t: "loop", lp, sec | question, body }, «انتظر» { t: "wait", sec }, «امسح» { t: "clear" },
   and the real-time values "$@sec" "$@min" "$@hour" in any number box or question.
   «🖨️ اطبع» { t: "print", items } and «✍️ اكتب على الورقة» { t: "write", item, size, rot } (19 Dec 2026): a text item is cleaned
   by cleanText() (core.js): one line, at most LIMITS.text characters, no control or bidi-override characters (no spoofing).
   Change here: a new block kind must be accepted in sanitize(), or shared links drop it. */
"use strict";

function sanVars(list) {                           // shared links: only safe names
  const out = [];
  if (!Array.isArray(list)) return out;
  for (const v of list.slice(0, MAXVARS)) {
    if (!v || typeof v !== "object" || !/^v\d{1,3}$/.test(v.id) || typeof v.name !== "string" || !codeOk(v.code)) continue;
    const name = v.name.replace(/[<>&"'`]/g, "").trim().slice(0, 16);
    if (!name || out.some(o => o.id === v.id || o.code === v.code || o.name === name)) continue;
    out.push({ id: v.id, name, code: v.code });
  }
  return out;
}
let known = new Set();                             // variable ids sanitize() may keep
function sanitize(list, depth = 0, nest = 0) {   // accept only known blocks and safe numbers (shared links)
  if (!Array.isArray(list) || depth > LIMITS.depth || nest > LIMITS.blocks) return [];
  const num0 = (v, lo, hi, d) => { v = Math.round(+v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
  // a number box may hold a known variable instead of a number (unknown variables fall back to a number)
  const num = (v, lo, hi, d) => isRef(v) ? (known.has(v.slice(1)) || isClk(v) ? v : d) : num0(v, lo, hi, d);
  // a box of a drawing command may also hold 🎲 { r: [from, to] }: two whole numbers inside the box's limits (not questions or items)
  const numR = (v, lo, hi, d) => isRnd(v) ? RND(num0(v.r[0], Math.ceil(lo), hi, Math.ceil(lo)), num0(v.r[1], Math.ceil(lo), hi, hi)) : num(v, lo, hi, d);
  const sec = v => isRnd(v) ? numR(v, 1, LIMITS.secMax, 1) : isRef(v) ? num(v, 0, 0, 1) : Number.isFinite(+v) && v !== null && v !== "" ? secOf(+v) : 1;   // seconds: 0.1 … 60, one decimal
  const cond = c => {                                // one question; null = not allowed here
    if (!c || typeof c !== "object" || !TESTS[c.k]) return null;
    const cmp = c.k === "eq" || c.k === "gt" || c.k === "lt";   // these may ask about a text: «الاسم يساوي «سارة»»
    const q = { k: c.k, n: cmp && c.n && typeof c.n === "object" && typeof c.n.s === "string" ? TX(cleanText(c.n.s)) : num(c.n, cmp ? -1000 : 1, 1000, 2), lv: num0(c.lv, 0, Math.max(0, depth - 1), 0) };
    if (isRef(c.on)) { if (!known.has(c.on.slice(1)) && !isClk(c.on)) return null; q.on = c.on; }
    else if (depth === 0) return null;                // a question about the lap needs a loop around it
    return q;
  };
  // a «=» line (19 Dec 2026): values and operations taking turns, brackets at most LIMITS.xdepth deep, at most LIMITS.xvals values.
  // A value: a number (with a fraction too), a known variable / real-time value, a text (cleanText), or brackets. null = drop it
  let nv = 0;
  const xval = (t, d) => {
    if (t && typeof t === "object" && Array.isArray(t.p)) { if (d >= LIMITS.xdepth) return null; const p = sanX(t.p, d + 1); return p ? Object.assign(PAR(...p), t.neg === true ? { neg: true } : {}) : null; }
    if (isFl(t)) return Number.isFinite(t.f) ? { f: Math.max(-NMAX, Math.min(NMAX, t.f)) } : null;
    if (t && typeof t === "object" && (typeof t.s === "string" || typeof t.s === "number")) return TX(cleanText(t.s));
    if (isRef(t)) return known.has(t.slice(1)) || isClk(t) ? t : null;
    const n = typeof t === "number" ? t : typeof t === "string" && t.trim() !== "" ? +t : NaN;
    return Number.isFinite(n) ? Math.max(-NMAX, Math.min(NMAX, n)) : null;
  };
  const sanX = (x, d = 0) => {
    if (!Array.isArray(x) || !(x.length % 2)) return null;
    if (d === 0) nv = 0;
    const out = [];
    for (let i = 0; i < x.length; i++) {
      if (i % 2) { if (!OPS[x[i]]) return null; out.push(x[i]); continue; }
      if (++nv > LIMITS.xvals) return null;
      const v = xval(x[i], d); if (v === null) return null; out.push(v);
    }
    return out.length ? out : null;
  };
  const item = i => !i || typeof i !== "object" ? null : typeof i.s === "string" || typeof i.s === "number" ? TX(cleanText(i.s))
    : "n" in i ? VL(num(i.n, -VMAX, VMAX, 0)) : null;   // an item of «اطبع» / «اكتب»: a text, or a value
  const out = [];
  for (const b of list.slice(0, LIMITS.blocks)) {
    if (!b || typeof b !== "object") continue;
    if (b.t === "shape" && SHAPES[b.shape]) out.push(S(b.shape, numR(b.size, 5, LIMITS.size, 100)));
    else if (b.t === "fd") out.push(FD(numR(b.n, -LIMITS.fd, LIMITS.fd, 50)));
    else if (b.t === "bk") out.push(BK(numR(b.n, 0, LIMITS.fd, 50)));
    else if (b.t === "turn") out.push(TURN(numR(b.deg, 0, 360, 10), b.dir === "l" ? "l" : "r"));
    else if (b.t === "color" && (COLORS[b.c] || b.c === "rainbow" || isHex(b.c))) out.push(COL(b.c === "rainbow" ? "random" : isHex(b.c) ? b.c.toLowerCase() : b.c));
    else if (b.t === "pen") out.push(PEN(b.p === "down" ? "down" : "up", numR(b.w, 1, 10, 1), STYLES[b.s] ? b.s : "solid"));
    else if ((b.t === "repeat" || b.t === "loop") && depth >= LIMITS.depth) continue;   // a 6th loop inside: dropped, as the editor allows 5
    else if (b.t === "repeat") out.push(R(numR(b.n, 1, LIMITS.repeat, 10), ...sanitize(b.body, depth + 1, nest + 1)));
    else if (b.t === "loop" && LOOPS[b.lp] && b.lp !== "count") {   // the new loops; one with a bad question is dropped, as «إذا»
      const body = sanitize(b.body, depth + 1, nest + 1);
      if (b.lp === "forever") out.push(FOREVER(...body));
      else if (b.lp === "timer") out.push(EVERY(sec(b.sec), ...body));
      else { const q = cond(b); if (!q) continue; out.push((b.lp === "while" ? WHILE : DOWHILE)(q, ...body)); }
    }
    else if (b.t === "wait") out.push(WAIT(sec(b.sec)));
    else if (b.t === "clear") out.push(CLS());
    else if (b.t === "brk" && depth > 0) out.push(BRK());   // «اكسر الحلقة»: only inside a loop (depth = loops around it)
    else if (b.t === "print") { const its = (Array.isArray(b.items) ? b.items.slice(0, LIMITS.items) : []).map(item).filter(Boolean); if (its.length) out.push(PRINT(...its)); }
    else if (b.t === "write") { const it = item(b.item); if (it) out.push(WRITE(it, numR(b.size, LIMITS.wsMin, LIMITS.wsMax, 18), b.rot === "flat" ? "flat" : "head")); }
    else if (b.t === "asg" && known.has(b.v)) {
      const x = sanX(Array.isArray(b.x) ? b.x : [b.a, ...(OPS[b.op] ? [b.op, b.b] : [])]), a = ASGX(b.v, ...(x || [0]));
      // what was typed in the box: texts (cleanText, LIMITS.srcMax in all) and chosen variables only; read again here
      if (Array.isArray(b.src) && b.src.length <= 4 * LIMITS.xvals + 8) {
        let len = 0; const src = [];
        for (const t of b.src) {
          if (typeof t === "string" || typeof t === "number") { const s = cleanText(t).slice(0, Math.max(0, LIMITS.srcMax - len)); len += s.length; if (s) src.push(s); }
          else if (t && typeof t === "object" && typeof t.v === "string" && (known.has(t.v) || CLOCKS[t.v])) src.push({ v: t.v });
        }
        setSrc(a, src);
      }
      out.push(a);
    }
    else if (b.t === "rnd" && known.has(b.v)) out.push(RNDSET(b.v, num(b.lo, -1000, 1000, 1), num(b.hi, -1000, 1000, 100)));   // «🎲 X = عدد عشوائي من … إلى …»
    // old links (before 19 Dec 2026): «اجعل X = n» → «X = n»; «غيّر X بمقدار n» → «X = X + n» (or «X = X − n» for a negative n)
    else if (b.t === "set" && known.has(b.v)) out.push(ASG(b.v, num(b.n, -1000, 1000, 0)));
    else if (b.t === "chg" && known.has(b.v)) { const n = num(b.n, -1000, 1000, 1); out.push(isRef(n) || n >= 0 ? ASG(b.v, "$" + b.v, "+", n) : ASG(b.v, "$" + b.v, "-", -n)); }
    else if (b.t === "if") {                          // «if» asks about the lap (inside a loop only) or about a variable (anywhere)
      const q = cond(b); if (!q) continue;
      const x = Object.assign({ t: "if" }, q, { body: sanitize(b.body, depth, nest + 1), alt: sanitize(b.alt, depth, nest + 1) });
      const fs = (Array.isArray(b.elifs) ? b.elifs.slice(0, MAXELIF) : []).map(f => { const c = cond(f); return c && Object.assign(c, { body: sanitize(f && f.body, depth, nest + 1) }); }).filter(Boolean);
      if (fs.length) x.elifs = fs;
      out.push(x);
    }
  }
  return out;
}
/* ---------------- share, image, link ---------------- */
const enc = o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const dec = s => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/")))));
// the link holds the program; with variables it holds { p: program, v: variables } (old links: a plain list of blocks)
// (and its name, when it has one: { p, v, n }; file.js)
function saveHash() { pruneVars(); history.replaceState(null, "", "#p=" + enc(vars.length || progName ? Object.assign({ p: prog, v: vars }, progName ? { n: progName } : {}) : prog)); }
function loadHash() {
  const m = location.hash.match(/p=([A-Za-z0-9_-]+)/); if (!m) return false;
  try { return loadData(dec(m[1])); } catch (e) { return false; }
}
// a program from a link or a saved file (anything may be in it: everything is checked as for a link)
function loadData(d) {
  try {
    autoZoom = true;                                 // a link or a saved file just opened: its first drawing chooses the zoom that shows it whole (draw.js)
    const vs = Array.isArray(d) ? [] : sanVars(d && d.v), raw = Array.isArray(d) ? d : d && d.p;
    known = new Set(vs.map(v => v.id));
    const p = sanitize(raw); known = new Set();
    if (vs.length && !rawHas(raw, "asg") && !rawHas(raw, "rnd")) {          // an old link: its variables started at 0 (or at a value from the window); a «=» line at the start keeps that
      const old = id => { const o = (d.v || []).find(x => x && x.id === id) || {}, n = Math.round(+(o.n ?? o.value ?? o.init ?? 0)); return Number.isFinite(n) ? Math.min(1000, Math.max(-1000, n)) : 0; };
      p.unshift(...vs.filter(v => needsStart(p, v.id) || old(v.id) !== 0).map(v => ASG(v.id, old(v.id))));
    }
    if (p.length) { prog = p; vars = vs; pruneVars(); progName = cleanName(d && !Array.isArray(d) && (d.n || d.name)); return true; }   // (a link: n, a file: name)
  } catch (e) {}
  return false;
}
function rawHas(list, t, n = 0) {                  // does a link's program (not yet checked) hold a block of this kind?
  return Array.isArray(list) && n < 10 && list.some(b => b && typeof b === "object" && (b.t === t || ["body", "alt"].some(k => rawHas(b[k], t, n + 1)) ||
    (Array.isArray(b.elifs) && b.elifs.some(f => f && rawHas(f.body, t, n + 1)))));
}
function needsStart(list, id) {                    // the first top-level line that uses the variable does not give it a value
  const first = list.find(b => refsIn([b]).has(id)), self = x => x === "$" + id;
  let selfRef = false; if (first && first.t === "asg") xVals(xOf(first), t => { if (self(t)) selfRef = true; });
  return !(first && first.t === "asg" && first.v === id && !selfRef);
}
$("share").onclick = async () => {
  const b = $("share"); if (b.disabled) return; b.disabled = true;
  saveHash(); const url = location.href;
  try {
    if (navigator.share && matchMedia("(pointer:coarse)").matches) await navigator.share({ title: document.title, text: T("انظر ماذا رسمت السلحفاة!", "See what the turtle drew!"), url });
    else { await navigator.clipboard.writeText(url); toast(T("تم نسخ الرابط ✓", "Link copied ✓")); }
  } catch (e) { if (e && e.name !== "AbortError") toast(T("انسخ الرابط من شريط العنوان", "Copy the link from the address bar")); }
  b.disabled = false;
};
$("save").onclick = () => {
  if (!job || !job.done) { toast(T("ارسم أولًا", "Draw first")); return; }
  const b = $("save"); if (b.disabled) return; b.disabled = true;
  const c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, N, N); g.drawImage($("ink"), 0, 0);
  g.font = "700 26px Tajawal, Arial, sans-serif"; g.fillStyle = "rgba(15,27,45,.55)"; g.textAlign = "left"; g.fillText("qeuapps.com/turtle", 24, N - 26);
  c.toBlob(blob => {
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "turtle-qeuapps.png"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000); b.disabled = false;
  }, "image/png");
};

