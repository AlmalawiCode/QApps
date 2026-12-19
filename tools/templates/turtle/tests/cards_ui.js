// The slim one-line cards (cards.js; owner chose 1-A … 6-A, 19 Dec 2026, proposal «Compact Cards»). Each check has an
// expected result. Mouse on a computer (AR and EN), a finger on a phone (390 × 844, touch).
//   rows     — every command is ONE row (no second row of buttons); a loop's head is one row; the level is a number 1…5
//   touch    — ▲▼✕ are hidden until a card is touched; then only that card shows them, as a bar above it; ▲ / ▼ keep the
//              same card marked (so «أرفعه بالسهم مرة… ومرة ثانية» works); ✕ removes it; a tap outside or Esc unmarks;
//              ⠿ does not mark (it is for dragging); a loop's words «حلقة داخلية» show in that bar, and nothing on the page moves
//   number   — touching a number opens the number window: −big − [n] ＋ ＋big, ready values for its kind, ✓; hold ＋ keeps
//              going; on a phone no keyboard until «⌨»; on a computer typing works at once; Esc / ✓ close it
//   tail     — a loop's ＋ sits in its tail and adds inside the loop; «إذا» has no «✔ نفّذ» line, «وإلا» shows only when it
//              holds a command, «＋ وإلا» and «＋ وإلا إذا» are in its tail
//   bars     — a small program: no sideways bar (English words are longer: the header wraps), at 1400 and 1000 px
//   wide     — a program wider than its panel (8-A): every row stays one row, the panel scrolls sideways, the title stays
//   size     — on a phone: the square program ≤ 300 px (was 505), 5 loops + «إذا» ≤ 760 px (was 1703); no sideways scrolling
//   python   — after the changes the Python view runs with the stub turtle; no page errors
const { URL0, OUT, sleep, launch } = require('./lib');
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const STUB = path.join(__dirname, 'stub'), PYD = OUT + 'cards_py/'; fs.mkdirSync(PYD, { recursive: true });
const R = []; const ok = (name, cond, info = '') => { R.push((cond ? 'PASS ' : 'FAIL ') + name + (info && !cond ? ' — ' + String(info).slice(0, 500) : '')); return cond; };
let pyN = 0;
function pyRuns(code) {
  const f = PYD + 'p' + (++pyN) + '.py'; fs.writeFileSync(f, code);
  const r = spawnSync('python3', [path.join(STUB, 'run_one.py'), STUB, f], { encoding: 'utf8', timeout: 30000 });
  return { ok: (r.stdout || '').includes('STUB_OK'), err: (r.stderr || '').trim().split('\n').pop() || '' };
}
const SQUARE = '[COL("red"), R(4, FD(100), TURN(90, "r"), R(2, FD(5), IF("eq", 1, [], [], 0)))]';
const DEEP = '[R(2, R(2, R(2, R(2, R(2, FD(10), IF("eq", 1, [TURN(90, "r")], [], 0))))))]';

(async () => {
  const b = await launch();
  for (const [lang, mob] of [['ar', false], ['en', false], ['ar', true]]) {
    const tag = mob ? 'phone' : lang;
    const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.setViewport(mob ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1400, height: 1100 });
    await p.goto(`${URL0}?lang=${lang}`, { waitUntil: 'networkidle0' });
    await p.evaluate(() => { const t = [...document.querySelectorAll('button,[role=tab]')].find(e => /🧩/.test(e.textContent)); t && t.click(); });
    const load = src => p.evaluate(src => { prog = eval(src); vars = []; changed(); }, src);
    const body = () => p.evaluate(() => prog[1].body.map(x => x.t).join(','));
    const sel = () => p.evaluate(() => [...document.querySelectorAll('#prog .blk.sel')].map(e => e.dataset.path).join(','));
    const shownBars = () => p.evaluate(() => [...document.querySelectorAll('#prog .ctl')].filter(e => getComputedStyle(e).display !== 'none').map(e => e.closest('.blk').dataset.path).join(','));
    const press = async (x, y) => { if (mob) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); await sleep(180); };
    // touch an element: the middle, or a free spot near the END of the row (left in Arabic, right in English)
    const tap = async (s, end) => {
      const r = await p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top, h: q.height, w: q.width }; }, s);
      if (!r) throw new Error('no element ' + s);
      const x = end ? (lang === 'ar' ? r.l + 12 : r.r - 12) : r.l + r.w / 2;
      await press(x, r.t + (end ? Math.min(r.h, 38) / 2 : r.h / 2));
    };
    await load(SQUARE); await sleep(250);

    // rows
    const rows = await p.evaluate(() => [...document.querySelectorAll('#prog .blk:not(.repeat):not(.cond), #prog .blk.repeat > .hd')].map(e => Math.round(e.getBoundingClientRect().height)));
    ok(`rows (${tag}): every command and every loop head is one row (≤ 48 px)`, rows.every(h => h <= 48), JSON.stringify(rows));
    const lv = await p.evaluate(() => [...document.querySelectorAll('#prog .blk.repeat > .hd .lvl')].map(e => e.textContent + ':' + e.title));
    ok(`rows (${tag}): the loop level is a small number with its words as a title`, lv.length === 2 && /^1:\S/.test(lv[0]) && /^2:\S/.test(lv[1]), JSON.stringify(lv));
    ok(`rows (${tag}): no − ＋ beside the numbers`, await p.evaluate(() => !document.querySelector('#prog [data-step]')));

    // no sideways bar anywhere (owner, 19 Dec 2026: «in English there is a horizontal bar, in Arabic not»): the program
    // header wraps when the English words are longer
    const sideBars = () => p.evaluate(() => [...document.querySelectorAll('*')].filter(e => { const c = getComputedStyle(e); return (c.overflowX === 'auto' || c.overflowX === 'scroll') && e.scrollWidth > e.clientWidth + 1; }).map(e => (e.id || e.className || e.tagName) + ' ' + e.scrollWidth + '>' + e.clientWidth));
    await load('[COL("red"), R(4, FD(100), TURN(90, "r"))]'); await sleep(200);   // a small program
    ok(`rows (${tag}): a small program: no sideways scroll bar in the program panel`, (await sideBars()).length === 0, JSON.stringify(await sideBars()));
    if (!mob) {
      await p.setViewport({ width: 1000, height: 1100 }); await sleep(250);
      ok(`rows (${tag}): a small program: no sideways scroll bar in a narrower window (1000 px) either`, (await sideBars()).length === 0, JSON.stringify(await sideBars()));
      await p.setViewport({ width: 1400, height: 1100 }); await sleep(250);
    }
    await load(SQUARE); await sleep(200);
    // touch
    ok(`touch (${tag}): ▲▼✕ are hidden until a card is touched`, (await shownBars()) === '', await shownBars());
    await tap(".blk[data-path='1.1']", true);
    ok(`touch (${tag}): touching «استدر» marks it and shows only its ▲▼✕`, (await sel()) === '1.1' && (await shownBars()) === '1.1', (await sel()) + ' / ' + (await shownBars()));
    const barUp = await p.evaluate(() => { const c = document.querySelector(".blk[data-path='1.1'] > .ctl").getBoundingClientRect(), k = document.querySelector(".blk[data-path='1.1']").getBoundingClientRect(); return c.top < k.top; });
    ok(`touch (${tag}): the bar sits above the card`, barUp);
    await tap(".blk.sel > .ctl [data-act=down]");
    ok(`touch (${tag}): ▼ moves it down and it stays marked`, (await body()) === 'fd,repeat,turn' && (await sel()) === '1.2', (await body()) + ' / ' + (await sel()));
    await tap(".blk.sel > .ctl [data-act=up]"); await tap(".blk.sel > .ctl [data-act=up]");
    ok(`touch (${tag}): ▲ twice in a row moves it up twice («بالسهم مرة… ومرة ثانية»)`, (await body()) === 'turn,fd,repeat' && (await sel()) === '1.0', (await body()) + ' / ' + (await sel()));
    await tap(".blk.sel > .ctl [data-act=down]");
    await press(mob ? 380 : 8, mob ? 70 : 1090);   // outside the program
    ok(`touch (${tag}): a tap outside the program unmarks it`, (await sel()) === '' && (await shownBars()) === '', await sel());
    await tap(".blk[data-path='1.0']", true);
    await p.keyboard.press('Escape'); await sleep(80);
    ok(`touch (${tag}): Esc unmarks it`, (await sel()) === '', await sel());
    await tap(".blk[data-path='1.0'] > .grip"); await sleep(250);
    ok(`touch (${tag}): a tap on ⠿ does not mark the card (⠿ is for dragging)`, (await sel()) === '', await sel());
    const h0 = await p.evaluate(() => document.getElementById('prog').getBoundingClientRect().height);
    await tap(".blk[data-path='1.2'] > .hd", true);
    const words = await p.evaluate(() => { const w = document.querySelector(".blk[data-path='1.2'] > .hd > .ctl .ctlw"); return w && getComputedStyle(w.parentNode).display !== 'none' ? w.textContent : ''; });
    const h1 = await p.evaluate(() => document.getElementById('prog').getBoundingClientRect().height);
    ok(`touch (${tag}): a loop shows its words in the bar («${lang === 'ar' ? 'حلقة داخلية' : 'inner loop'}»)`, words === (lang === 'ar' ? 'حلقة داخلية' : 'inner loop'), words);
    ok(`touch (${tag}): touching a card moves nothing on the page`, Math.abs(h1 - h0) < 1, [h0, h1]);
    await p.keyboard.press('Escape');
    await load(SQUARE); await sleep(150);
    await tap(".blk[data-path='1.1']", true); await tap(".blk.sel > .ctl [data-act=del]");
    ok(`touch (${tag}): ✕ removes the touched card, and no card stays marked`, (await body()) === 'fd,repeat' && (await sel()) === '', (await body()) + ' / ' + (await sel()));

    // number
    await load(SQUARE); await sleep(150);
    await tap(".blk[data-path='1.0'] input.numbox");
    const pop = await p.evaluate(() => { const w = document.getElementById('numpop'); return { open: !w.hidden, quick: [...w.querySelectorAll('[data-pq]')].map(x => x.textContent).join(' '), keys: [...w.querySelectorAll('.nrow [data-step]')].map(x => x.dataset.step).join(' '), type: !!w.querySelector('[data-ptype]'), im: document.querySelector(".blk[data-path='1.0'] input.numbox").inputMode }; });
    ok(`number (${tag}): touching «100» opens the number window: −50 −10 [100] ＋10 ＋50`, pop.open && pop.keys === '-50 -10 10 50', JSON.stringify(pop));
    ok(`number (${tag}): ready values for «تقدّم»: 10 50 100 150 200`, pop.quick === '10 50 100 150 200', pop.quick);
    ok(`number (${tag}): ${mob ? 'no keyboard on a phone, and a «⌨» button' : 'a computer types at once (no «⌨» button)'}`, mob ? pop.im === 'none' && pop.type : pop.im !== 'none' && !pop.type, JSON.stringify(pop));
    await tap("#numpop [data-step='10']"); await tap("#numpop [data-step='50']"); await tap("#numpop [data-step='-10']");
    ok(`number (${tag}): ＋10, ＋50, −10 → 150, and the window shows it`, await p.evaluate(() => prog[1].body[0].n === 150 && document.querySelector('#numpop .nval').textContent === '150'), await p.evaluate(() => prog[1].body[0].n));
    await tap("#numpop [data-pq='50']");
    ok(`number (${tag}): the ready value 50 → 50 in the block and in Python`, await p.evaluate(() => prog[1].body[0].n === 50 && /forward\(50\)/.test(pyProgram())));
    if (!mob) {                                     // hold ＋: it keeps going
      const k = await p.$("#numpop [data-step='10']"), q = await k.boundingBox();
      await p.mouse.move(q.x + q.width / 2, q.y + q.height / 2); await p.mouse.down(); await sleep(1300); await p.mouse.up(); await sleep(120);
      const v = await p.evaluate(() => prog[1].body[0].n);
      ok(`number (${tag}): holding ＋ keeps adding (50 → more than 100)`, v > 100, v);
    }
    await tap("#numpop [data-pok]");
    ok(`number (${tag}): ✓ closes the window`, await p.evaluate(() => document.getElementById('numpop').hidden));
    await tap(".blk[data-path='1.1'] input.numbox");
    ok(`number (${tag}): «استدر» offers angles (90 among them)`, await p.evaluate(() => [...document.querySelectorAll('#numpop [data-pq]')].map(x => x.textContent).join(' ') === '30 45 60 72 90 120 144 180'));
    await p.keyboard.press('Escape'); await sleep(80);
    ok(`number (${tag}): Esc closes the window`, await p.evaluate(() => document.getElementById('numpop').hidden));
    await tap(".blk[data-path='1'] > .hd input.numbox");
    ok(`number (${tag}): «كرّر» offers counts (4, 36 among them)`, await p.evaluate(() => { const q = [...document.querySelectorAll('#numpop [data-pq]')].map(x => +x.textContent); return q.includes(4) && q.includes(36); }));
    if (mob) {
      await tap("#numpop [data-ptype]");
      const t = await p.evaluate(() => { const i = document.querySelector(".blk[data-path='1'] > .hd input.numbox"); return { im: i.inputMode, focus: document.activeElement === i, hidden: document.getElementById('numpop').hidden }; });
      ok('number (phone): «⌨» opens the keyboard (numeric) and the window steps aside', t.im === 'numeric' && t.focus && t.hidden, JSON.stringify(t));
      await p.evaluate(() => document.activeElement.blur()); await sleep(80);
      ok('number (phone): after leaving the box the keyboard is off again for the next touch', await p.evaluate(() => document.querySelector(".blk[data-path='1'] > .hd input.numbox").inputMode === 'none'));
    } else {
      await p.keyboard.press('Escape');
      await p.click(".blk[data-path='1'] > .hd input.numbox", { clickCount: 3 }); await p.keyboard.type('6'); await sleep(80);
      const t1 = await p.evaluate(() => document.getElementById('numpop').hidden);
      await p.keyboard.press('Enter'); await sleep(120);
      ok(`number (${tag}): typing 6 + Enter: the window steps aside, «كرّر 6»`, t1 && await p.evaluate(() => prog[1].n === 6), await p.evaluate(() => prog[1].n));
    }

    // tail
    await load(SQUARE); await sleep(150);
    const inft = await p.evaluate(() => { const a = document.querySelector(".add.inft[data-list='1.'] > .addbtn").getBoundingClientRect(), f = document.querySelector(".blk[data-path='1'] > .ft").getBoundingClientRect(); return a.top >= f.top - 4 && a.bottom <= f.bottom + 4; });
    ok(`tail (${tag}): the loop's ＋ sits in its tail`, inft);
    // the ＋ list from a tail looks like the main one (owner, 19 Dec 2026: «the list of commands very bad look»), stays inside
    // the program, and nothing slides sideways
    const menuLook = async s => {
      // only what OPENING the list moves: earlier steps may have scrolled the (now wide) program on purpose
      const s0 = await p.evaluate(s => { const pan = document.querySelector('.panel'); pan.scrollLeft = 0; document.querySelector(s + ' > .addbtn').scrollIntoView({ block: 'center' }); return pan.scrollLeft; }, s);
      await tap(s + ' > .addbtn'); await sleep(350);
      const r = await p.evaluate((s, s0) => {
        const m = document.querySelector(s + ' > .addmenu'), g = document.getElementById('prog').getBoundingClientRect(), q = m.getBoundingClientRect();
        const pv = document.querySelector('.panel'), vb = pv.getBoundingClientRect(), vl = vb.left + pv.clientLeft;   // the part of the program in view
        const pr = { left: Math.max(g.left, vl), right: Math.min(g.right, vl + pv.clientWidth) };
        const hs = [...m.querySelectorAll('.mi')].map(x => Math.round(x.getBoundingClientRect().height));
        const pan = document.querySelector('.panel'), slid = Math.abs(pan.scrollLeft - s0), who = [s0, pan.scrollLeft];
        const inside = q.left >= pr.left - 1 && q.right <= pr.right + 1;   // inside the part of the program in view
        return { open: !m.hidden, minH: Math.min(...hs), inside, slid, who, w: [Math.round(q.left), Math.round(q.right), Math.round(pr.left), Math.round(pr.right)] };
      }, s, s0);
      await p.keyboard.press('Escape'); await p.evaluate(() => closeMenus()); await sleep(100);
      return r;
    };
    for (const [w, s] of [['a loop tail', ".add.inft[data-list='1.']"], ['the «إذا» tail («＋ وإلا»)', ".blk[data-path='1.2.1'] > .ft .add.lab"], ['the main «＋ أضف أمرًا»', '#prog > .add']]) {
      const r = await menuLook(s);
      ok(`tail (${tag}): the ＋ list from ${w}: full-size commands (≥ 40 px), inside the part of the program in view, nothing slid sideways`, r.open && r.minH >= 40 && r.inside && r.slid === 0, JSON.stringify(r));
    }
    const pills = await p.evaluate(() => [...document.querySelectorAll(".blk[data-path='1.2.1'] > .ft > .addf, .blk[data-path='1.2.1'] > .ft .add.lab > .addbtn")].map(x => { const c = getComputedStyle(x); return [Math.round(x.getBoundingClientRect().height), c.backgroundColor, c.borderTopStyle]; }));
    ok(`tail (${tag}): «＋ وإلا إذا» and «＋ وإلا» are white pills without a dashed frame`, pills.length === 2 && pills.every(([h, bg, bd]) => h >= 20 && bg === 'rgb(255, 255, 255)' && bd === 'none'), JSON.stringify(pills));
    await tap(".add.inft[data-list='1.'] > .addbtn"); await tap(".add.inft[data-list='1.'] [data-add='bk']");
    ok(`tail (${tag}): that ＋ adds inside the loop, at its end`, (await body()) === 'fd,turn,repeat,bk', await body());
    const ifs = await p.evaluate(() => { const c = document.querySelector(".blk[data-path='1.2.1']"); return { yesBar: !!c.querySelector(':scope > .branch.yes > .bar'), no: !!c.querySelector(':scope > .branch.no'), ft: [...c.querySelectorAll(':scope > .ft > button, :scope > .ft > .add > .addbtn')].map(x => x.textContent.trim()).join('|') }; });
    ok(`tail (${tag}): «إذا» has no «✔ نفّذ» line and no empty «وإلا»`, !ifs.yesBar && !ifs.no, JSON.stringify(ifs));
    ok(`tail (${tag}): «＋ وإلا إذا» and «＋ وإلا» are in the tail of «إذا»`, lang === 'ar' ? /＋ وإلا إذا/.test(ifs.ft) && /＋ وإلا$/.test(ifs.ft) : /＋ else if/.test(ifs.ft) && /＋ else$/.test(ifs.ft), ifs.ft);
    await tap(".blk[data-path='1.2.1'] > .ft .add.lab > .addbtn"); await tap(".blk[data-path='1.2.1'] > .ft .add.lab [data-add='fd']");
    const el = await p.evaluate(() => ({ alt: prog[1].body[2].body[1].alt.map(x => x.t).join(','), no: !!document.querySelector(".blk[data-path='1.2.1'] > .branch.no"), lab: !!document.querySelector(".blk[data-path='1.2.1'] > .ft .add.lab") }));
    ok(`tail (${tag}): «＋ وإلا» → «تقدّم»: it goes into «وإلا», which now shows (and «＋ وإلا» leaves the tail)`, el.alt === 'fd' && el.no && !el.lab, JSON.stringify(el));
    await tap(".blk[data-path='1.2.1.e.0']", true); await tap(".blk.sel > .ctl [data-act=del]");
    ok(`tail (${tag}): ✕ on that command: «وإلا» is empty, so it hides again`, await p.evaluate(() => !prog[1].body[2].body[1].alt.length && !document.querySelector(".blk[data-path='1.2.1'] > .branch.no") && !!document.querySelector(".blk[data-path='1.2.1'] > .ft .add.lab")));
    await tap(".blk[data-path='1.2.1'] > .ft [data-addf]");
    ok(`tail (${tag}): «＋ وإلا إذا» adds a question bar`, await p.evaluate(() => (prog[1].body[2].body[1].elifs || []).length === 1 && !!document.querySelector(".blk[data-path='1.2.1'] > .branch.elif > .bar")));
    const py = await p.evaluate(() => pyProgram()), pr = pyRuns(py);
    ok(`python (${tag}): the Python of the changed program runs`, pr.ok, pr.err + '\n' + py);

    // size
    if (mob) {
      await load(SQUARE.replace(', R(2, FD(5), IF("eq", 1, [], [], 0))', '')); await sleep(200);
      const hs = await p.evaluate(() => Math.round(document.getElementById('prog').getBoundingClientRect().height));
      ok('size (phone): the square program (4 commands) is at most 300 px tall (it was 505)', hs <= 300, hs);
      await load(DEEP); await sleep(200);
      const hd = await p.evaluate(() => Math.round(document.getElementById('prog').getBoundingClientRect().height));
      ok('size (phone): 5 loops + «إذا» (8 commands) are at most 760 px tall (it was 1703)', hd <= 760, hd);
      ok('size (phone): the page itself never scrolls sideways', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await p.evaluate(() => document.getElementById('prog').scrollIntoView());
      await p.screenshot({ path: OUT + 'cards_phone.png' });
    } else await p.screenshot({ path: OUT + `cards_${lang}.png` });
    // wide (owner chose 8-A, 19 Dec 2026): a program wider than its panel keeps every row whole and the panel scrolls
    // sideways; the title, its buttons and the note stay where they are; the page itself does not scroll sideways
    await load(DEEP); await sleep(250);
    const w0 = await p.evaluate(() => {
      const pan = document.querySelector('.panel'); pan.scrollLeft = 0; const q = pan.getBoundingClientRect(), g = document.querySelector('#prog .blk .grip').getBoundingClientRect();
      const rows = [...document.querySelectorAll('#prog .blk:not(.repeat):not(.cond), #prog .blk > .hd')].map(e => Math.round(e.getBoundingClientRect().height));
      return { bar: pan.scrollWidth > pan.clientWidth + 1, maxRow: Math.max(...rows), gripIn: g.left >= q.left && g.right <= q.right };
    });
    ok(`wide (${tag}): 5 loops + «إذا»: every row stays one row (the «إذا» question too)`, w0.maxRow <= 56, JSON.stringify(w0));
    ok(`wide (${tag}): the panel gets a sideways bar, and it starts at the start of the lines (⠿ in view)`, w0.bar && w0.gripIn, JSON.stringify(w0));
    const w1 = await p.evaluate(rtl => {
      const pan = document.querySelector('.panel'); pan.scrollLeft = rtl ? -9999 : 9999;
      const q = pan.getBoundingClientRect(), inV = s => { const r = document.querySelector(s).getBoundingClientRect(); return r.left >= q.left - 1 && r.right <= q.right + 1; };
      return { moved: Math.abs(pan.scrollLeft) > 10, head: inV('.proghead'), title: inV('#progTitle'), page: document.documentElement.scrollWidth <= innerWidth + 1 };
    }, lang === 'ar');
    ok(`wide (${tag}): scrolled to the end, the title and its buttons stay in view; the page itself does not scroll sideways`, w1.moved && w1.head && w1.title && w1.page, JSON.stringify(w1));
    await p.evaluate(() => { document.querySelector('.panel').scrollLeft = 0; });
    ok(`python (${tag}): no page errors`, !errs.length, errs.join(' | '));
    await p.close();
  }
  await b.close();
  console.log(R.join('\n')); console.log(R.filter(x => x.startsWith('PASS')).length, 'pass /', R.length);
  if (R.some(x => x.startsWith('FAIL'))) process.exit(1);
})().catch(e => { console.log(R.join('\n')); console.error('CRASH', e); process.exit(1); });
