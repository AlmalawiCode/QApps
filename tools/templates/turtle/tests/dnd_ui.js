// Drag and drop in «برنامجك» (drag.js; owner, 19 Dec 2026: proposal choices 1-A … 5-A). Each check has an expected result.
// Mouse on a computer (AR and EN), a finger on a phone (390 × 844, touch). After every move: the program is what was
// asked, the Python view follows it, and that Python runs with the stub turtle (real Python 3).
//   move     — a loop with its body goes out of its loop / into another; «تقدّم» goes into a loop, to the top, to the end
//   if       — «إذا» moves with ALL its branches (نفّذ / وإلا إذا / وإلا); a command lands inside «وإلا» and «وإلا إذا»
//   refused  — into itself; a 6th loop inside each other; a lap question left without its loop: red line, note, nothing changes
//   cancel   — Esc; letting go outside the program; a tap on ⠿ without moving (only a hint)
//   var      — a variable chip onto a number box, a «=» box (as a piece, where it was dropped), an item of «اطبع», the question of «إذا»
//   undo     — «↶ تراجع» after a move, ✕, ＋, ▲▼, a variable drop, «ابدأ من الصفر», an example; disabled when there is nothing
//   phone    — a finger on ⠿ moves a loop with its body; a finger elsewhere scrolls, nothing moves; the page scrolls by itself near the edge
//   keep     — ▲ ▼ ✕ still work; no page errors
const { URL0, OUT, sleep, launch } = require('./lib');
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const STUB = path.join(__dirname, 'stub'), PYD = OUT + 'dnd_py/'; fs.mkdirSync(PYD, { recursive: true });
const R = []; const ok = (name, cond, info = '') => { R.push((cond ? 'PASS ' : 'FAIL ') + name + (info && !cond ? ' — ' + String(info).slice(0, 500) : '')); return cond; };
let pyN = 0;
function pyRuns(code) {
  const f = PYD + 'p' + (++pyN) + '.py'; fs.writeFileSync(f, code);
  const r = spawnSync('python3', [path.join(STUB, 'run_one.py'), STUB, f], { encoding: 'utf8', timeout: 30000 });
  return { ok: (r.stdout || '').includes('STUB_OK'), err: (r.stderr || '').trim().split('\n').pop() || '' };
}
// shapes of a program, short: R4[fd,turn] …
const SHAPE = `(function shape(l){return l.map(b=>b.t==='repeat'?'R'+b.n+'['+shape(b.body)+']':b.t==='loop'?b.lp+'['+shape(b.body)+']':b.t==='if'?'IF['+shape(b.body)+(b.elifs?'|'+b.elifs.map(f=>shape(f.body)).join('|'):'')+'/'+shape(b.alt)+']':b.t==='fd'?'fd'+(typeof b.n==='string'?b.n:b.n):b.t==='turn'?'turn':b.t==='color'?'col':b.t==='asg'?'asg':b.t==='print'?'print':b.t).join(',')})(prog)`;

(async () => {
  const b = await launch();
  const page = async (lang, mob) => {
    const p = await b.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.setViewport(mob ? { width: 390, height: 844, isMobile: true, hasTouch: true } : { width: 1400, height: 1500 });
    await p.goto(`${URL0}?lang=${lang}`, { waitUntil: 'networkidle0' });
    if (mob) await p.evaluate(() => { const t = [...document.querySelectorAll('button,[role=tab]')].find(e => /🧩/.test(e.textContent)); t && t.click(); });
    await sleep(200); return p;
  };
  // load a program written with the page's block makers
  const load = (p, src, vs = []) => p.evaluate((src, vs) => { prog = eval(src); vars = vs; undoStack = []; changed(); undoBtn(); }, src, vs);
  const shape = p => p.evaluate(SHAPE);
  const json = p => p.evaluate(() => JSON.stringify(prog));
  // where to press: the grip of a block; where to let go: before block i of a list, or at the end of a list
  const gripAt = (p, path) => p.evaluate(path => {
    const el = document.querySelector(`#prog .blk[data-path="${path}"]`), g = el && (el.querySelector(':scope > .grip') || el.querySelector(':scope > .hd > .grip'));
    if (!g) return null; g.scrollIntoView({ block: 'center' }); const r = g.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, path);
  const slotAt = (p, prefix, i) => p.evaluate((prefix, i) => {
    const add = document.querySelector(`#prog .add[data-list="${prefix}"]`); if (!add) return null;
    const box = add.parentElement, items = [...box.children].filter(c => c.classList.contains('blk')), r = box.getBoundingClientRect();
    const x = r.left + r.width / 2;
    if (i < items.length) return { x, y: items[i].getBoundingClientRect().top - 1 };
    const q = add.getBoundingClientRect(); return { x, y: q.top + 2 };
  }, prefix, i);
  // a mouse drag; mid(): checks while the pointer is still down
  async function mouseDrag(p, from, to, mid) {
    await p.mouse.move(from.x, from.y); await p.mouse.down();
    await p.mouse.move(from.x + 4, from.y + 4, { steps: 2 });
    await p.mouse.move(to.x, to.y, { steps: 14 }); await sleep(80);
    const seen = mid ? await mid() : null;
    await p.mouse.up(); await sleep(150); return seen;
  }
  const during = p => p.evaluate(() => {
    const l = document.querySelector('.dropline'), n = document.querySelector('.dragnote');
    return { line: !!l && !l.hidden, bad: !!l && l.classList.contains('bad'), note: n && !n.hidden ? n.textContent : '', ghost: !!document.querySelector('.dragghost'), faded: !!document.querySelector('.blk.dragging') };
  });
  const pyOk = async (p, tag) => { const py = await p.evaluate(() => pyProgram()); const r = pyRuns(py); ok(`${tag}: the Python of the new program runs`, r.ok, r.err + '\n' + py); return py; };
  const toastText = p => p.evaluate(() => document.getElementById('toast').textContent);
  const undoClick = async p => { await p.evaluate(() => document.getElementById('undo').click()); await sleep(120); };

  for (const lang of ['ar', 'en']) {
    const p = await page(lang, false), L = lang.toUpperCase();
    const EX6 = 'R(8, COL("random"), R(12, S("pent", 50), TURN(30, "r")), FD(130), TURN(45, "r"))';
    await load(p, `[${EX6}]`);
    ok(`undo ${L}: «↶» is disabled when there is nothing to undo`, await p.evaluate(() => document.getElementById('undo').disabled));
    const start = await json(p), py0 = await p.evaluate(() => pyProgram());
    // move: the inner loop (with its 2 commands) out, to the end of the program
    let mid = await mouseDrag(p, await gripAt(p, '0.1'), await slotAt(p, '', 1), () => during(p));
    ok(`move ${L}: while dragging, a copy follows the pointer, the block is faded, a blue line shows`, mid.ghost && mid.faded && mid.line && !mid.bad, JSON.stringify(mid));
    ok(`move ${L}: the note says it carries 2 commands`, lang === 'ar' ? /أمران/.test(mid.note) : /2 commands/.test(mid.note), mid.note);
    ok(`move ${L}: the inner loop left its loop with both its commands`, await shape(p) === 'R8[col,fd130,turn],R12[shape,turn]', await shape(p));
    ok(`move ${L}: after letting go nothing of the drag is left on screen`, await p.evaluate(() => !document.querySelector('.dragghost, .blk.dragging') && document.querySelector('.dropline').hidden && document.querySelector('.dragnote').hidden));
    const py1 = await pyOk(p, `move ${L}`);
    ok(`move ${L}: the Python view changed with it`, py1 !== py0 && /\nfor _ in range\(12\):/.test(py1) && !/\n    for _ in range\(12\)/.test(py1), py1);
    ok(`undo ${L}: «↶» is enabled after a move`, await p.evaluate(() => !document.getElementById('undo').disabled));
    await undoClick(p);
    ok(`undo ${L}: «↶» brings the program back exactly`, await json(p) === start, await shape(p));
    // move: «تقدّم 130» into the inner loop, at its end
    await mouseDrag(p, await gripAt(p, '0.2'), await slotAt(p, '0.1.', 2));
    ok(`move ${L}: «تقدّم» went into the inner loop, at its end`, await shape(p) === 'R8[col,R12[shape,turn,fd130],turn]', await shape(p));
    await pyOk(p, `move ${L} fd`);
    // move: «تقدّم» from the inner loop to the very top of the program
    await mouseDrag(p, await gripAt(p, '0.1.2'), await slotAt(p, '', 0));
    ok(`move ${L}: «تقدّم» went to the top of the program`, await shape(p) === 'fd130,R8[col,R12[shape,turn],turn]', await shape(p));
    // move: a block onto its own place changes nothing (and leaves no undo step)
    const before = await json(p), undoN = await p.evaluate(() => undoStack.length);
    await mouseDrag(p, await gripAt(p, '0'), await slotAt(p, '', 1));
    ok(`move ${L}: let go where it already is: nothing changes`, await json(p) === before && await p.evaluate(() => undoStack.length) === undoN);
    // refused: a loop into itself
    await load(p, `[${EX6}]`);
    mid = await mouseDrag(p, await gripAt(p, '0'), await slotAt(p, '0.1.', 1), () => during(p));
    ok(`refused ${L}: a loop into itself — the line is red with the reason`, mid.line && mid.bad && (lang === 'ar' ? /داخل نفسه/.test(mid.note) : /inside itself/.test(mid.note)), JSON.stringify(mid));
    ok(`refused ${L}: …and nothing changed`, await json(p) === start);
    ok(`refused ${L}: …the message stays after letting go`, lang === 'ar' ? /لم يُنقل/.test(await toastText(p)) : /Not moved/.test(await toastText(p)), await toastText(p));
    ok(`refused ${L}: …and there is nothing to undo`, await p.evaluate(() => document.getElementById('undo').disabled));
    // refused: 6 loops inside each other
    await load(p, '[R(2, R(2, R(2, R(2, R(2, FD(5)))))), R(3, TURN(10, "r"))]');
    const five = await json(p);
    mid = await mouseDrag(p, await gripAt(p, '1'), await slotAt(p, '0.0.0.0.0.', 1), () => during(p));
    ok(`refused ${L}: a 6th loop inside each other — red, with the limit 5`, mid.bad && /5/.test(mid.note), JSON.stringify(mid));
    ok(`refused ${L}: …nothing changed`, await json(p) === five);
    await mouseDrag(p, await gripAt(p, '1'), await slotAt(p, '0.0.0.0.', 1));
    ok(`move ${L}: the same loop as the 5th one is allowed`, await shape(p) === 'R2[R2[R2[R2[R2[fd5],R3[turn]]]]]', await shape(p));
    await pyOk(p, `move ${L} 5 deep`);
    // refused: «إذا» about the lap, out of its loop
    await load(p, '[R(4, IF("even", 2, [FD(10)], [TURN(90, "r")])), FD(20)]');
    const lap = await json(p);
    mid = await mouseDrag(p, await gripAt(p, '0.0'), await slotAt(p, '', 2), () => during(p));
    ok(`refused ${L}: «إذا» about «اللفة» outside every loop — red, says why`, mid.bad && (lang === 'ar' ? /اللفة/.test(mid.note) : /lap/.test(mid.note)), JSON.stringify(mid));
    ok(`refused ${L}: …nothing changed`, await json(p) === lap);
    // if: «إذا» with all its branches moves as one; commands land inside «وإلا» and «وإلا إذا»
    const V = [{ id: 'v1', name: lang === 'ar' ? 'العدد' : 'count', code: 'count' }];
    await load(p, '[ASG("v1", 0), R(3, ASG("v1", "$v1", "+", 1), FD(15)), Object.assign(IFX(Q("lt", 2, "$v1"), [FD(10)], [[Q("eq", 3, "$v1"), [TURN(30, "r")]]], [FD(40)]), {}), FD(77)]', V);
    await mouseDrag(p, await gripAt(p, '2'), await slotAt(p, '1.', 2));
    ok(`if ${L}: «إذا» moved into the loop with its 3 branches`, await shape(p) === 'asg,R3[asg,fd15,IF[fd10|turn/fd40]],fd77', await shape(p));
    await pyOk(p, `if ${L}`);
    await mouseDrag(p, await gripAt(p, '2'), await slotAt(p, '1.2.e.', 1));
    ok(`if ${L}: «تقدّم 77» went into «وإلا»`, await shape(p) === 'asg,R3[asg,fd15,IF[fd10|turn/fd40,fd77]]', await shape(p));
    await mouseDrag(p, await gripAt(p, '1.1'), await slotAt(p, '1.2.f0.', 0));
    ok(`if ${L}: «تقدّم 15» went into «وإلا إذا», first`, await shape(p) === 'asg,R3[asg,IF[fd10|fd15,turn/fd40,fd77]]', await shape(p));
    await pyOk(p, `if ${L} branches`);
    // cancel: Esc in the middle of a drag
    await load(p, `[${EX6}]`);
    { const g = await gripAt(p, '0.1'), s = await slotAt(p, '', 1);
      await p.mouse.move(g.x, g.y); await p.mouse.down(); await p.mouse.move(s.x, s.y, { steps: 10 }); await p.keyboard.press('Escape'); await p.mouse.up(); await sleep(120); }
    ok(`cancel ${L}: Esc while dragging — nothing changed, no line left`, await json(p) === start && await p.evaluate(() => !document.querySelector('.dragghost') && document.querySelector('.dropline').hidden));
    // cancel: let go over the drawing
    { const c = await p.evaluate(() => { const r = document.getElementById('ink').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      await mouseDrag(p, await gripAt(p, '0.1'), c); }
    ok(`cancel ${L}: let go over the drawing — nothing changed`, await json(p) === start);
    // a tap on ⠿ (no movement): a hint, nothing changes
    { const g = await gripAt(p, '0.1'); await p.mouse.click(g.x, g.y); await sleep(100); }
    ok(`cancel ${L}: a tap on ⠿ shows how to drag, nothing changes`, await json(p) === start && /⠿/.test(await toastText(p)), await toastText(p));
    // keep: ▲ ▼ ✕ still work, and «↶» undoes them
    await p.evaluate(() => document.querySelector('#prog .blk[data-path="0.2"] [data-act="up"]').click()); await sleep(80);
    ok(`keep ${L}: ▲ still works`, await shape(p) === 'R8[col,fd130,R12[shape,turn],turn]', await shape(p));
    await p.evaluate(() => document.querySelector('#prog .blk[data-path="0.2"] > .hd [data-act="del"]').click()); await sleep(80);
    ok(`keep ${L}: ✕ still deletes a loop with what is inside it`, await shape(p) === 'R8[col,fd130,turn]', await shape(p));
    await undoClick(p);
    ok(`undo ${L}: «↶» brings back the deleted loop with its commands`, await shape(p) === 'R8[col,fd130,R12[shape,turn],turn]', await shape(p));
    await undoClick(p);
    ok(`undo ${L}: «↶» again undoes ▲`, await json(p) === start, await shape(p));
    // undo: ＋ (a new command)
    await p.evaluate(() => { const a = document.querySelector('#prog .add[data-list=""]'); a.querySelector('.addbtn').click(); a.querySelector('[data-add="fd"]').click(); }); await sleep(80);
    ok(`undo ${L}: ＋ added «تقدّم»`, await shape(p) === 'R8[col,R12[shape,turn],fd130,turn],fd200', await shape(p));
    await undoClick(p);
    ok(`undo ${L}: «↶» takes the new command away`, await json(p) === start);
    // undo: «ابدأ من الصفر» and an example
    await p.evaluate(() => document.getElementById('blank').click()); await sleep(150);
    ok(`undo ${L}: «ابدأ من الصفر» emptied the program`, await json(p) === '[]');
    await undoClick(p);
    ok(`undo ${L}: «↶» brings the program back after «ابدأ من الصفر»`, await json(p) === start);
    await p.evaluate(() => document.querySelector('[data-ex="0"]').click()); await sleep(400);
    await undoClick(p);
    ok(`undo ${L}: «↶» brings your program back after opening an example`, await json(p) === start);
    // var: the strip of variables, and drops
    await load(p, '[ASG("v1", 30), ASG("v2", 1, "+", 2), R(4, FD(50), TURN(90, "r")), PRINT(TX("x")), IF("lt", 5, [FD(10)], [], 0)]',
      [{ id: 'v1', name: lang === 'ar' ? 'الطول' : 'size', code: 'size' }, { id: 'v2', name: lang === 'ar' ? 'س' : 'x', code: 'x' }]);
    await p.evaluate(() => { prog[4] = Object.assign(prog[4], { on: '$v2', k: 'lt', n: 5, lv: 0 }); changed(); undoStack = []; undoBtn(); });
    const chips = await p.evaluate(() => [...document.querySelectorAll('#vchips .vchip')].map(c => c.dataset.dv));
    ok(`var ${L}: a chip for each variable above the program`, JSON.stringify(chips) === '["v1","v2"]', JSON.stringify(chips));
    const chipAt = id => p.evaluate(id => { const c = document.querySelector(`#vchips .vchip[data-dv="${id}"]`); c.scrollIntoView({ block: 'center' }); const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, id);
    const centre = sel => p.evaluate(sel => { const e = document.querySelector(sel); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
    // onto «تقدّم 50» (keep the chip and the target on screen together: both are near the top)
    mid = await mouseDrag(p, await chipAt('v1'), await centre('#prog .blk[data-path="2.0"] input.numbox'), () => p.evaluate(() => [!!document.querySelector('.vdrop'), document.querySelector('.dragnote').textContent]));
    ok(`var ${L}: the box under the pointer is outlined while dragging`, mid[0], JSON.stringify(mid));
    ok(`var ${L}: «الطول» dropped on «تقدّم 50» — it moves by the variable now`, await p.evaluate(() => prog[2].body[0].n) === '$v1', await json(p));
    await pyOk(p, `var ${L} fd`);
    await undoClick(p);
    ok(`var ${L}: «↶» puts 50 back`, await p.evaluate(() => prog[2].body[0].n) === 50);
    // onto the «=» box of the last line, at its end
    { const t = await p.evaluate(() => { const e = document.querySelector('#prog .blk[data-path="1"] .xbox'); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: document.documentElement.dir === 'rtl' ? r.left + 4 : r.right - 4, y: r.top + r.height / 2 }; });
      await mouseDrag(p, await chipAt('v1'), t); }
    const src = await p.evaluate(() => JSON.stringify(prog[1].src || prog[1].x));
    ok(`var ${L}: «الطول» dropped into the «=» box — it sits there as a piece, where it was let go (after «1 + 2»)`, /^\["1 \+ 2 ?",\{"v":"v1"\}/.test(src), src);
    ok(`var ${L}: the «=» box shows the variable as one piece`, await p.evaluate(() => !!document.querySelector('#prog .blk[data-path="1"] .xbox [data-pv="v1"]')));
    // onto the item of «اطبع»
    await mouseDrag(p, await chipAt('v1'), await centre('#prog .blk[data-path="3"] .pit'));
    ok(`var ${L}: dropped on the text of «اطبع» — it prints the variable now`, await p.evaluate(() => prog[3].items[0].n === '$v1' && prog[3].items[0].s == null), await json(p));
    // onto the question of «إذا»
    await mouseDrag(p, await chipAt('v1'), await centre('#prog .blk[data-path="4"] select[data-k="on"]'));
    ok(`var ${L}: dropped on the question of «إذا» — it asks about «الطول»`, await p.evaluate(() => prog[4].on) === '$v1', await json(p));
    ok(`var ${L}: «1 + 2 الطول» needs an operation: the line turns red, as when it is typed`, await p.evaluate(() => !!prog[1].bad));
    await p.evaluate(() => { const box = document.querySelector('#prog .blk[data-path="1"] .xbox'); setSrc(prog[1], ["1 + 2 + ", { v: "v1" }]); changed(); });
    await pyOk(p, `var ${L} all`);
    // dropped on nothing
    const vb = await json(p);
    await mouseDrag(p, await chipAt('v2'), await p.evaluate(() => { const r = document.getElementById('ink').getBoundingClientRect(); return { x: r.left + 30, y: r.top + 30 }; }));
    ok(`var ${L}: let go on the drawing — nothing changes`, await json(p) === vb);
    // symbols in the questions (owner, 19 Dec 2026): > < == instead of words; on the Arabic page the wide side faces the bigger value
    await load(p, '[ASG("v1", 0), WHILE(Q("lt", 10, "$v1"), ASG("v1", "$v1", "+", 1), IFX(Q("gt", 5, "$v1"), [FD(10)], [[Q("eq", 3, "$v1"), [TURN(30, "r")]]], [FD(20)]))]', V);
    const sy = await p.evaluate(() => [...document.querySelectorAll('#prog select[data-k="k"]')].map(s => [s.options[s.selectedIndex].textContent, s.dir, s.title]));
    const wantSy = lang === 'ar' ? [['>', 'ltr', 'أصغر من'], ['<', 'ltr', 'أكبر من'], ['==', 'ltr', 'يساوي']] : [['<', 'ltr', 'less than'], ['>', 'ltr', 'greater than'], ['==', 'ltr', 'equal to']];
    ok(`symbols ${L}: «طالما» / «إذا» / «وإلا إذا» show ${wantSy.map(x => x[0]).join(' ')} (the words in the tooltip)`, JSON.stringify(sy) === JSON.stringify(wantSy), JSON.stringify(sy));
    const opts = await p.evaluate(() => [...document.querySelector('#prog select[data-k="k"]').options].map(o => o.textContent));
    ok(`symbols ${L}: the list still has the words for even / odd / multiple`, opts.length === 6 && opts.filter(o => /^[<>=]+$/.test(o)).length === 3, JSON.stringify(opts));
    const pys = await p.evaluate(() => pyProgram().split('\n').filter(l => /while|if|elif/.test(l)).map(l => l.trim()).join(' | '));
    ok(`symbols ${L}: the Python is unchanged: while count < 10 / if count > 5 / elif count == 3`, pys === 'while count < 10: | if count > 5: | elif count == 3:', pys);
    await pyOk(p, `symbols ${L}`);
    ok(`all ${L}: no page errors`, !p.errs.length, p.errs.join(' | '));
    await p.screenshot({ path: OUT + `dnd_${lang}.png` });
    await p.close();
  }

  // phone: a finger
  { const p = await page('ar', true);
    await load(p, '[R(8, COL("random"), R(12, S("pent", 50), TURN(30, "r")), FD(130), TURN(45, "r"))]');
    const start = await json(p);
    const touchDrag = async (from, to, mid) => {
      await p.touchscreen.touchStart(from.x, from.y);
      for (let k = 1; k <= 12; k++) { await p.touchscreen.touchMove(from.x + (to.x - from.x) * k / 12, from.y + (to.y - from.y) * k / 12); await sleep(16); }
      await sleep(80); const seen = mid ? await mid() : null; await p.touchscreen.touchEnd(); await sleep(150); return seen;
    };
    await p.evaluate(() => { document.querySelector('.panel').scrollTop = 0; });
    const gp = await p.evaluate(() => { const r = document.querySelector('#prog .blk[data-path="0.1"] > .hd > .grip').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    const mid = await touchDrag(gp, await slotAt(p, '', 0), () => during(p));
    ok('phone: a finger on ⠿ drags — copy, faded block, blue line', mid.ghost && mid.faded && mid.line && !mid.bad, JSON.stringify(mid));
    ok('phone: the inner loop moved out, to the top, with its 2 commands', await shape(p) === 'R12[shape,turn],R8[col,fd130,turn]', await shape(p));
    await pyOk(p, 'phone');
    await p.evaluate(() => document.getElementById('undo').click()); await sleep(100);
    ok('phone: «↶ تراجع» brings it back', await json(p) === start);
    ok('phone: «↶ تراجع» shows its name on the phone', await p.evaluate(() => getComputedStyle(document.querySelector('#undo span[data-ar]')).display !== 'none'));
    // a finger elsewhere on a block scrolls the program; nothing moves
    await load(p, '[' + Array.from({ length: 14 }, (_, k) => `FD(${k + 1})`).join(',') + ']');
    const many = await json(p);
    const sc0 = await p.evaluate(() => document.querySelector('.panel').scrollTop);
    { const r = await p.evaluate(() => { const e = document.querySelector('#prog .blk[data-path="6"]'); e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(); return { x: q.left + q.width * 0.55, y: q.top + q.height - 6 }; });
      const ta = await p.evaluate(() => [getComputedStyle(document.querySelector('#prog .blk[data-path="6"]')).touchAction, getComputedStyle(document.querySelector('#prog .blk[data-path="6"] > .grip')).touchAction]);
      ok('phone: a block lets the finger scroll the page (touch-action auto); only ⠿ keeps the finger for dragging (none)', ta[0] === 'auto' && ta[1] === 'none', JSON.stringify(ta));
      await p.touchscreen.touchStart(r.x, r.y);
      for (let k = 1; k <= 10; k++) { await p.touchscreen.touchMove(r.x, r.y - 25 * k); await sleep(16); }
      const dragged = await p.evaluate(() => !!document.querySelector('.dragghost, .blk.dragging'));
      await p.touchscreen.touchEnd(); await sleep(200);
      ok('phone: a finger moving on a block (not on ⠿) starts no drag', !dragged);
      ok('phone: …and nothing moved', await json(p) === many); }
    // the page scrolls by itself when the finger is near the bottom edge; the block lands at the end
    { await p.evaluate(() => { document.querySelector('.panel').scrollTop = 0; }); await sleep(100);
      const g = await gripAt(p, '0'); const sc1 = await p.evaluate(() => document.querySelector('.panel').scrollTop);
      const edge = await p.evaluate(() => { const r = document.querySelector('.panel').getBoundingClientRect(); return r.bottom - 20; });
      await p.touchscreen.touchStart(g.x, g.y);
      for (let k = 1; k <= 10; k++) { await p.touchscreen.touchMove(g.x, g.y + (edge - g.y) * k / 10); await sleep(16); }
      await sleep(2500);                                  // held near the edge: the program scrolls to its end
      const sc2 = await p.evaluate(() => document.querySelector('.panel').scrollTop);
      const s = await slotAt(p, '', 14);
      for (let k = 1; k <= 6; k++) { await p.touchscreen.touchMove(g.x, edge + (s.y - edge) * k / 6); await sleep(30); }
      await sleep(100); await p.touchscreen.touchEnd(); await sleep(150);
      ok('phone: near the bottom edge the program scrolls by itself', sc2 > sc1 + 200, JSON.stringify([sc1, sc2]));
      const sh = await shape(p);
      ok('phone: «تقدّم 1» went from the top to the end', sh.startsWith('fd2,') && sh.endsWith(',fd1'), sh); }
    // a variable with a finger onto a number box
    await load(p, '[ASG("v1", 30), FD(50)]', [{ id: 'v1', name: 'الطول', code: 'size' }]);
    { const c = await p.evaluate(() => { const e = document.querySelector('#vchips .vchip'); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      const t = await p.evaluate(() => { const e = document.querySelector('#prog .blk[data-path="1"] input.numbox'); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      await touchDrag(c, t); }
    ok('phone: a finger drops «الطول» on «تقدّم»', await p.evaluate(() => prog[1].n) === '$v1', await json(p));
    ok('phone: no sideways scrolling with the grips', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    ok('phone: no page errors', !p.errs.length, p.errs.join(' | '));
    await p.screenshot({ path: OUT + 'dnd_phone.png' });
    await p.close(); }

  await b.close();
  console.log(R.join('\n')); console.log(R.filter(x => x.startsWith('PASS')).length, 'pass /', R.length);
  if (R.some(x => x.startsWith('FAIL'))) process.exit(1);
})().catch(e => { console.log(R.join('\n')); console.error('CRASH', e); process.exit(1); });
