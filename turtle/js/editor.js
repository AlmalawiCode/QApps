/* editor.js — «برنامجك»: the blocks on screen and every tap / change on them.
   Holds: blockHTML() (one block -> HTML, per kind), listHTML(), askHTML() (a question of «إذا» / «طالما»), numIn() / varSel()
   (number boxes and the variable menu, with the real-time values «🕒 الثانية الآن» when clocksOn), lpick() + switchLoop()
   (the «كرّر ▾» list that changes a loop's kind), addAsk() (a new «طالما» loop gets a question), listAt() / ownerOf(),
   render(), changed(), the ＋ menu and colour menus, the − / ＋ buttons (tap or hold), countBlocks(),
   itemHTML() (an item of «🖨️ اطبع» / «✍️ اكتب على الورقة»: a text in a dotted frame «…», or a value with the value menu of «=»
   plus «✎ نص»), and the item buttons: ＋ (add an item, up to LIMITS.items), ✕ (remove one), ▾ (text / number / variable / time).
   Depends on: core, blocks, state, engine, run (stale), vars.js (askVar), screen.js (screenOn), code.js (renderCode), share.js (saveHash).
   Change here: how a block looks -> blockHTML(); what its fields change -> the "change" and "click" listeners. */
"use strict";

/* ---------------- block editor ---------------- */
const hasLoop = list => list.some(x => x.t === "repeat" || x.t === "loop" || (x.t === "if" && kidsOf(x).some(hasLoop)));
function opts(map, cur) { return Object.entries(map).map(([k, v]) => `<option value="${k}"${k === cur ? " selected" : ""}>${L === "ar" ? v.ar : v.en}</option>`).join(""); }
const STEP = { size: 10, n: 1, deg: 1, sec: 0.5 };  // forward moves by 10, repeat and turn by 1, seconds by 0.5
const clockIds = () => clocksOn ? Object.keys(CLOCKS) : [];   // the real-time values offered in the menus
// item: the box is a value item of «اطبع» / «اكتب»: its ▾ menu is always there and starts with «✎ نص» (make it a text)
function numIn(key, v, lo, hi, step, item) {
  step = step || STEP[key] || 1;
  const dec = key === "sec";                        // seconds keep one decimal (0.1 … 60)
  const box = isRef(v) ? "" : `<span class="num"><button type="button" data-step="${-step}" aria-label="${T("أنقص", "Less")}">−</button>` +
    `<input type="number" inputmode="${dec ? "decimal" : "numeric"}" data-k="${key}" value="${v}" min="${lo}" max="${hi}"${dec ? ` step="0.1" data-dec="1"` : ""}>` +
    `<button type="button" data-step="${step}" aria-label="${T("زِد", "More")}">＋</button></span>`;
  if (!vars.length && !clocksOn && !isRef(v) && !item) return box;   // no variables yet: the plain number box, as before
  // a number box may hold a variable: a small ▾ (or the variable's pill) opens «رقم» + the variables (+ the real-time values)
  const open = isRef(v) ? `<button type="button" class="vpill${isClk(v) ? " clk" : ""}" data-vopen data-vk="${key}" aria-haspopup="true" aria-expanded="false">${esc(vname(v))}<span class="caret">▾</span></button>`
    : `<button type="button" class="vbtn" data-vopen aria-haspopup="true" aria-expanded="false" title="${T("رقم أو متغيّر", "A number or a variable")}">▾</button>`;
  const menu = valMenu(key, v, lo, hi, item);
  return `<span class="nv">${box}${open}${menu}</span>`;
}
// the ▾ menu of a number box: «رقم», the variables, the real-time values (+ «✎ نص» first for an item; item = "text": it is a text now)
function valMenu(key, v, lo, hi, item) {
  return `<span class="vmenu" role="menu" hidden>${item ? textOpt(item === "text") : ""}<button type="button" role="menuitem" class="${isRef(v) || item === "text" ? "" : "on"}" data-vset="" data-vk="${key}" data-lo="${lo}" data-hi="${hi}">${T("رقم", "a number")}</button>` +
    vars.map(x => `<button type="button" role="menuitem" class="v${v === "$" + x.id ? " on" : ""}" data-vset="$${x.id}" data-vk="${key}">${esc(x.name)}</button>`).join("") +
    clockIds().map(id => `<button type="button" role="menuitem" class="clk${v === "$" + id ? " on" : ""}" data-vset="$${id}" data-vk="${key}">🕒 ${T(CLOCKS[id].ar, CLOCKS[id].en)}</button>`).join("") + `</span>`;
}
const textOpt = on => `<button type="button" role="menuitem" class="txt${on ? " on" : ""}" data-tset="1">✎ ${T("نص", "text")}</button>`;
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
function varSel(b) {                                // «[العمر ▾] =»: the variables, and «＋ متغيّر جديد…»
  return `<select data-k="v" class="vsel">${vars.map(x => `<option value="${x.id}"${x.id === b.v ? " selected" : ""}>${esc(x.name)}</option>`).join("")}` +
    `<option value="+new">${T("＋ متغيّر جديد…", "＋ New variable…")}</option></select>`;
}
// one question of «إذا» / «وإلا إذا» / «طالما»: [what it asks about ▾] [test ▾] [number]
function askHTML(c, depth) {
  const testSel = `<select data-k="k">${Object.entries(TESTS).map(([k, t]) => `<option value="${k}"${k === c.k ? " selected" : ""}>${T(isRef(c.on) && t.arv ? t.arv : t.ar, t.en)}</option>`).join("")}</select>`;
  const n = TESTS[c.k].num ? numIn("n", c.n, c.k === "eq" || c.k === "gt" || c.k === "lt" ? -1000 : 1, 1000) : "";
  const ring = (v, d) => { const dd = d - 1 - v; return dd === 0 ? T("الخارجية", "outer") : v === 0 ? T("الداخلية", "inner") : T("الوسطى", "middle"); };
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
  const ctl = `<span class="ctl"><button type="button" data-act="up" title="${T("أعلى", "Up")}">▲</button><button type="button" data-act="down" title="${T("أسفل", "Down")}">▼</button><button type="button" data-act="del" title="${T("احذف", "Delete")}">✕</button></span>`;
  let inner = "";
  if (b.t === "shape") inner = `${T("ارسم", "Draw")} <select data-k="shape">${opts(SHAPES, b.shape)}</select> ${T("بطول", "size")} ${numIn("size", b.size, 5, LIMITS.size)}`;
  else if (b.t === "fd") inner = `${T("تقدّم", "Forward")} ${numIn("n", b.n, -LIMITS.fd, LIMITS.fd, 10)}`;
  else if (b.t === "bk") inner = `${T("ارجع", "Back")} ${numIn("n", b.n, 0, LIMITS.fd, 10)}`;
  else if (b.t === "turn") inner = `${T("استدر", "Turn")} <select data-k="dir"><option value="r"${b.dir === "r" ? " selected" : ""}>${T("يمينًا", "right")}</option><option value="l"${b.dir === "l" ? " selected" : ""}>${T("يسارًا", "left")}</option></select> ${numIn("deg", b.deg, 0, 360)} ${T("درجة", "°")}`;
  else if (b.t === "asg") inner = `${varSel(b)} <b class="eq">=</b> ${numIn("a", b.a, -1000, 1000)} <select data-k="op" class="opsel" aria-label="${T("العملية", "operation")}">` +
    `<option value=""${b.op ? "" : " selected"}>${T("بدون عملية", "no operation")}</option>${Object.entries(OPS).map(([k, o]) => `<option value="${k}"${k === b.op ? " selected" : ""}>${o.s}</option>`).join("")}</select>` +
    (b.op ? ` ${numIn("b", b.b, -1000, 1000)}` : "");   // no operation: the second value is hidden
  else if (b.t === "color") {                       // colour squares, 🎲, and a picker for any colour
    const sw = Object.entries(COLORS).filter(([k]) => k !== "random").map(([k, v]) =>
      `<button type="button" class="sw${b.c === k ? " on" : ""}" data-c="${k}" style="background:${v.v}" title="${T(v.ar, v.en)}" aria-label="${T(v.ar, v.en)}"></button>`).join("");
    // closed: one small button with the chosen colour; the squares open only when it is pressed (owner, 18 Dec 2026)
    const cur = b.c === "random" ? `<i class="dot rnd">🎲</i>${T("عشوائي", "random")}` : `<i class="dot" style="background:${colVal(b.c)}"></i>${colName(b.c)}`;
    inner = `${T("اللون", "Colour")} <span class="cpick"><button type="button" class="cbtn" data-copen aria-haspopup="true" aria-expanded="false">${cur}<span class="caret">▾</span></button>` +
      `<span class="swatches" role="menu" hidden>${sw}<button type="button" class="sw rnd${b.c === "random" ? " on" : ""}" data-c="random" title="${T("لون عشوائي", "a random colour")}" aria-label="${T("لون عشوائي", "a random colour")}">🎲</button>` +
      `<label class="sw pick${isHex(b.c) ? " on" : ""}" title="${T("اختر أي لون", "Pick any colour")}"${isHex(b.c) ? ` style="background:${b.c}"` : ""}><input type="color" data-k="c" value="${colVal(b.c)}" aria-label="${T("اختر أي لون", "Pick any colour")}"></label></span></span>`;
  }
  else if (b.t === "pen") inner = `${T("القلم", "Pen")} <select data-k="p">${opts(PENS, b.p)}</select> ${T("السُمك", "size")} ${numIn("w", b.w || 1, 1, 10, 1)} ${T("النوع", "line")} <select data-k="s">${opts(STYLES, b.s || "solid")}</select>`;
  else if (b.t === "if") {
    const fs = b.elifs || [];
    inner = `<div class="hd">${T("إذا", "If")} ${askHTML(b, depth)}${ctl}</div>` +
      `<div class="branch yes"><div class="bar"><span class="blab">✔ ${T("نفّذ", "then do")}</span></div><div class="body">${listHTML(b.body, path + ".", depth, T("أضف ما يُنفَّذ إذا تحقّق الشرط", "Add what to do when it is true"))}</div></div>` +
      fs.map((f, k) => `<div class="branch elif"><div class="bar" data-f="${k}"><span class="blab">${T("وإلا إذا", "else if")}</span> ${askHTML(f, depth)}<button type="button" class="delf" data-delf="${k}" title="${T("احذف «وإلا إذا»", "Remove «else if»")}" aria-label="${T("احذف «وإلا إذا»", "Remove «else if»")}">✕</button></div>` +
        `<div class="body">${listHTML(f.body, path + ".f" + k + ".", depth, T("أضف ما يُنفَّذ إذا تحقّق هذا الشرط", "Add what to do when this is true"))}</div></div>`).join("") +
      (fs.length < MAXELIF ? `<div class="addf"><button type="button" data-addf title="${T("سؤال آخر قبل «وإلا»", "Another question before «else»")}">＋ ${T("وإلا إذا", "else if")}</button></div>` : "") +
      `<div class="branch no"><div class="bar"><span class="blab">✘ ${T("وإلا", "else")}</span></div><div class="body">${listHTML(b.alt, path + ".e.", depth, T("اختياري: ما يُنفَّذ إذا لم يتحقّق", "Optional: what to do otherwise"))}</div></div><div class="ft" aria-hidden="true"></div>`;
  }
  else if (b.t === "wait") inner = `⏳ ${T("انتظر", "Wait")} ${numIn("sec", b.sec, LIMITS.secMin, LIMITS.secMax)} ${T("ثانية", "s")}`;
  else if (b.t === "clear") inner = `🧽 ${T("امسح الورقة", "Clear the paper")}`;
  else if (b.t === "print") inner = `🖨️ ${T("اطبع", "Print")} <span class="pitems">${b.items.map((it, k) => itemHTML(it, k, b.items.length > 1)).join("")}` +
    (b.items.length < LIMITS.items ? `<button type="button" class="padd" data-padd title="${T("أضف خانة: نص أو قيمة", "Add an item: a text or a value")}" aria-label="${T("أضف خانة", "Add an item")}">＋</button>` : "") + `</span>`;
  else if (b.t === "write") inner = `✍️ ${T("اكتب على الورقة", "Write on the paper")} ${itemHTML(b.item, 0, false)} ${T("بحجم", "size")} ${numIn("size", b.size, LIMITS.wsMin, LIMITS.wsMax, 2)} ` +
    `<select data-k="rot" class="rotsel" aria-label="${T("اتجاه الكتابة", "Direction of the text")}">${opts(ROTS, b.rot)}</select>`;
  else if (b.t === "repeat" || b.t === "loop") {   // every loop: the same open box; the first word («كرّر ▾») changes its kind
    const lvl = hasLoop(b.body) || depth ? `<span class="lvl">${depth ? T("حلقة داخلية", "inner loop") : T("حلقة خارجية", "outer loop")}</span>` : "";
    const head = b.t === "repeat" ? `${lpick(b, T("كرّر", "Repeat"))} ${numIn("n", b.n, 1, LIMITS.repeat)} ${T("مرة", "times")}`
      : b.lp === "forever" ? lpick(b, T("كرّر دائمًا ∞", "Repeat forever ∞"))
      : b.lp === "timer" ? `${lpick(b, T("⏱ كل", "⏱ Every"))} ${numIn("sec", b.sec, LIMITS.secMin, LIMITS.secMax)} ${T("ثانية، كرّر", "s, repeat")}`
      : b.lp === "while" ? `${lpick(b, T("كرّر طالما", "Repeat while"))} ${askHTML(b, depth)}`
      : lpick(b, T("نفّذ", "Do"));
    // «نفّذ … ثم كرّر طالما»: the question sits in the FOOT, because it is asked after the body
    const foot = b.lp === "do" ? `<div class="ft ask">${T("ثم كرّر طالما", "then repeat while")} ${askHTML(b, depth)}</div>` : `<div class="ft" aria-hidden="true">↻</div>`;
    inner = `<div class="hd">${lvl}${head}${ctl}</div><div class="body">${listHTML(b.body, path + ".", depth + 1)}</div>${foot}`;
  }
  const cls = b.t === "if" ? "cond" : b.t === "loop" ? "repeat loop " + b.lp : b.t;
  return `<div class="blk ${cls}${b.t === "repeat" || b.t === "loop" ? " lv" + depth : ""}" data-path="${path}">${inner}${b.t === "repeat" || b.t === "if" || b.t === "loop" ? "" : ctl}</div>`;
}
function listHTML(list, prefix, depth, emptyText) {
  const items = list.map((b, i) => blockHTML(b, prefix + i, depth)).join("");
  // «إذا» needs a loop around it, unless there is a variable to ask about
  const kinds = Object.entries(KIND).filter(([k]) => (!LOOPKINDS.has(k) || depth < LIMITS.depth - 1) && (k !== "if" || depth > 0 || vars.length || clocksOn));
  // one ＋ mark; it opens a short list of the commands as small coloured blocks (owner, 18 Dec 2026: "a list to choose")
  const add = `<div class="add" data-list="${prefix}" data-d="${depth}"><button type="button" class="addbtn" data-open aria-haspopup="true" aria-expanded="false" title="${T("أضف أمرًا", "Add a command")}"><span class="plus">＋</span>${depth ? "" : `<span class="addlab">${T("أضف أمرًا", "Add a command")}</span>`}</button>` +
    `<div class="addmenu" role="menu" hidden>${kinds.map(([k, v]) => `<button type="button" role="menuitem" class="mi ${k}" data-add="${k}"><span class="ico">${KICON[k]}</span>${L === "ar" ? v.ar : v.en}</button>`).join("")}</div></div>`;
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
function render() { pruneVars(); clocksOn = isLive(prog) || usesClock(prog); $("prog").innerHTML = listHTML(prog, "", 0); renderCode(); showVars(null); screenOn(); }
const changed = () => { render(); stale(); saveHash(); };
// the block (or the «وإلا إذا» of an «if», or an item of «اطبع» / «اكتب») that a field belongs to
function ownerOf(el) {
  const b = blockAt(el.closest(".blk").dataset.path), f = el.closest("[data-f]"), it = el.closest("[data-item]");
  if (it && it.closest(".blk") === el.closest(".blk")) return itemsOf(b)[+it.dataset.item];
  return f && f.closest(".blk") === el.closest(".blk") && b.elifs ? b.elifs[+f.dataset.f] : b;
}

$("prog").addEventListener("change", e => {
  const el = e.target, k = el.dataset.k; if (!k) return;
  const b = ownerOf(el);
  if (k === "txt") { b.s = cleanText(el.value); el.value = b.s; renderCode(); stale(); saveHash(); return; }   // a text item: one safe line
  if (el.type === "color") { b.c = el.value.toLowerCase(); changed(); return; }
  if (k === "op") {                                 // «بدون عملية» hides the second value
    b.op = OPS[el.value] ? el.value : null;
    if (b.op && (b.b == null || (isRef(b.b) && !vars.some(v => "$" + v.id === b.b)))) b.b = 1;
    changed(); return;
  }
  if (k === "v") {                                  // «[variable ▾] =»
    if (el.value === "+new") { askVar(id => { if (id) b.v = id; changed(); }); return; }
    b.v = el.value; changed(); return;
  }
  if (k === "on") {                                 // what «إذا» asks about: a lap, or a variable
    if (el.value.startsWith("lap")) { delete b.on; b.lv = +el.value.slice(3); } else { b.on = el.value; b.lv = 0; }
    changed(); return;
  }
  if (el.tagName === "SELECT") { b[k] = k === "lv" ? +el.value : el.value; if (el.closest(".blk.cond, .blk.loop") === el.closest(".blk")) { changed(); return; } }
  else { const lo = +el.min, hi = +el.max; let v = el.dataset.dec ? Math.round(+el.value * 10) / 10 : Math.round(+el.value); if (!Number.isFinite(v)) v = lo; b[k] = Math.min(hi, Math.max(lo, v)); el.value = b[k]; }
  renderCode(); stale(); saveHash();
});
function closeMenus(except) {
  document.querySelectorAll(".addmenu:not([hidden]), .swatches:not([hidden]), .vmenu:not([hidden]), .lmenu:not([hidden])").forEach(m => { if (m !== except) { m.hidden = true; m.previousElementSibling.setAttribute("aria-expanded", "false"); } });
}
document.addEventListener("click", e => { if (!e.target.closest(".add, .cpick, .nv, .lpick")) closeMenus(); });
// typing in a text item: the code view follows each letter (the drawing waits for «ارسم»)
$("prog").addEventListener("input", e => { if (e.target.dataset.k !== "txt") return; ownerOf(e.target).s = cleanText(e.target.value); renderCode(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeMenus(); });
$("prog").addEventListener("click", e => {
  const open = e.target.closest("[data-open], [data-copen], [data-vopen], [data-lopen]");
  if (open) {
    const m = open.nextElementSibling; closeMenus(m); m.hidden = !m.hidden; open.setAttribute("aria-expanded", String(!m.hidden));
    if (!m.hidden) { m.querySelector("button").focus({ preventScroll: true }); m.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
    return;
  }
  const lset = e.target.closest("[data-lset]");
  if (lset) { closeMenus(); switchLoop(lset.closest(".blk"), lset.dataset.lset); return; }
  const sw = e.target.closest("button[data-c]");
  if (sw) { blockAt(sw.closest(".blk").dataset.path).c = sw.dataset.c; changed(); return; }
  const tset = e.target.closest("[data-tset]");
  if (tset) {                                       // an item becomes a text: a variable gives its name («العمر» the word), a number its digits
    const it = ownerOf(tset); closeMenus();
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
    if (to) b[k] = to;
    else if (isRef(b[k])) { const lo = +vset.dataset.lo, hi = +vset.dataset.hi; b[k] = Math.min(hi, Math.max(lo, k === "w" || k === "a" || k === "b" || k === "sec" ? 1 : k === "size" ? (b.t === "write" ? 18 : 100) : 10)); }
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
    if (countBlocks(prog) >= LIMITS.blocks) { toast(T("وصلت إلى أقصى عدد من الأوامر", "Command limit reached")); return; }
    closeMenus();
    if (kind === "asg") {                           // «متغيّر =» needs a variable: none yet → make one first (only its name)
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
/* − / ＋ : tap = one step; hold = keeps stepping, faster after a moment */
function bump(btn) {
  const inp = btn.parentNode.querySelector("input"), lo = +inp.min, hi = +inp.max;
  const r = inp.dataset.dec ? x => Math.round(x * 10) / 10 : Math.round;   // seconds: one decimal
  const v = Math.min(hi, Math.max(lo, r((r(+inp.value) || 0) + +btn.dataset.step)));
  if (String(v) === inp.value) return false;
  inp.value = v; inp.dispatchEvent(new Event("change", { bubbles: true })); return true;
}
let holdT = null, held = false;
function stopHold() { clearTimeout(holdT); holdT = null; }
$("prog").addEventListener("pointerdown", e => {
  const btn = e.target.closest("[data-step]"); if (!btn) return;
  held = false; stopHold();
  let delay = 450, n = 0;
  const tick = () => { held = true; if (!bump(btn)) return stopHold(); n++; holdT = setTimeout(tick, n > 8 ? 40 : 110); };
  holdT = setTimeout(tick, delay);
});
["pointerup", "pointercancel", "pointerleave"].forEach(ev => $("prog").addEventListener(ev, stopHold));
$("prog").addEventListener("click", e => {
  const btn = e.target.closest("[data-step]"); if (!btn) return;
  e.stopPropagation();
  if (held) { held = false; return; }               // the hold already stepped
  bump(btn);
}, true);
$("prog").addEventListener("contextmenu", e => { if (e.target.closest("[data-step]")) e.preventDefault(); });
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
