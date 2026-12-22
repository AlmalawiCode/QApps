// UI test of «🖨 اطبع», «🖥 الشاشة» and «✍ اكتب على الورقة» (owner chose 1-A 2-A 3-A, 19 Dec 2026), each with an expected result:
//   output   — the lines each new example prints, AR and EN; Python prints the SAME lines (run with the stub turtle)
//   cap      — a timer that prints 60 lines a tick: the screen keeps the last 200 lines + a «…» note; memory stays bounded;
//              «دائمًا» printing with no wait keeps the page answering
//   step     — step by step lights the line just printed; going back shows the screen as it was
//   copy     — «نسخ» copies the lines on the screen (and shows a toast)
//   hidden   — no «اطبع»: no screen and the drawing keeps its size; adding / removing «اطبع» shows / hides it
//   items    — ＋ adds items (3 at most), ✕ removes one, ▾ «✎ نص» turns a value into a text, typing updates the code
//   rotate   — a written word: facing up it is taller than wide, at 45° its pixels lie on a diagonal, «أفقي دائمًا» wider than tall;
//              Python puts every text at the same place and angle as the page (stub dump)
//   languages— Arabic (joined), English, Chinese, Hindi, Russian, Urdu, Hebrew, Japanese, emoji, mixed lines: each line takes its own
//              direction («عمري 9 سنوات» right to left in natural order, "70 = 7 × 10" left to right); every text has pixels
//   links    — bidi overrides and control characters are removed from shared texts, 60 characters at most; old links load
//   python   — a text with " \ and ' gives valid Python that prints it exactly; Logo with spaces/brackets is valid UCBLogo
//   pages    — AR, EN and phone 390×844 (and held sideways); no page errors. Screenshots out/print_*.png (checked by eye)
// Exit 1 if anything fails.
const { URL0, OUT, sleep, launch, link } = require('./lib');
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const R = []; const ok = (name, cond, info = '') => R.push((cond ? 'PASS ' : 'FAIL ') + name + (info ? ' — ' + String(info).slice(0, 300) : ''));
const STUB = path.join(__dirname, 'stub'), PYD = OUT + 'print_py/'; fs.mkdirSync(PYD, { recursive: true });
const HELLO = 52, WORDVAR = 53, TABLE = 54, DEBUG = 55, CLOCKNUM = 56, TURNING = 57, LANGS = 58;
// the later print/write examples (19 Dec 2026): print + if, a total printed once, print + else-if; and the ones that only write
const EVENODD = 59, SUM = 60, DECIDE = 70, WRITERS = [62, 63, 64, 65, 66, 69];
// run a Python program with the stub turtle (stub folder FIRST on sys.path: no window opens); returns { out: printed lines, last, dump }
function runPy(name, code) {
  const f = PYD + name + '.py', dump = PYD + name + '.json'; fs.writeFileSync(f, code); try { fs.unlinkSync(dump); } catch (e) {}
  const r = spawnSync('python3', [path.join(STUB, 'run_one.py'), STUB, f], { encoding: 'utf8', timeout: 60000, env: Object.assign({}, process.env, { STUB_DUMP: dump }) });
  const lines = (r.stdout || '').split('\n').filter((l, i, a) => i < a.length - 1 || l);
  return { out: lines.filter(l => !l.startsWith('STUB_OK')), last: lines[lines.length - 1] || r.stderr, err: r.stderr, dump: fs.existsSync(dump) ? JSON.parse(fs.readFileSync(dump, 'utf8')) : null };
}
(async () => {
  const b = await launch();
  const page = async (lang, mob, hash = '', vp) => {
    const p = await b.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') p.errs.push('console: ' + m.text()); });
    await p.setViewport(vp || (mob ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1400, height: 1000 }));
    await p.goto(`${URL0}?lang=${lang}${hash}`, { waitUntil: 'networkidle0' }); return p;
  };
  const speed = (p, v) => p.evaluate(v => { const s = document.getElementById('speed'); s.value = v; s.dispatchEvent(new Event('input')); }, v);
  const waitFor = async (p, f, ms = 8000, arg) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(f, arg)) return true; await sleep(40); } return false; };
  const pick = async (p, i) => { await p.evaluate(i => { window.__old = job; document.querySelector(`[data-ex="${i}"]`).click(); }, i); return waitFor(p, () => !!job && job !== window.__old && /من جديد|again/i.test(document.getElementById('run').textContent)); };
  const restart = async p => { await p.evaluate(() => { window.__old = job; start(); }); };
  const lines = p => p.$$eval('#outLines .ol', x => x.map(l => l.textContent));
  const code = (p, k) => p.evaluate(k => { document.querySelector(`[data-code="${k}"]`).click(); return document.getElementById('code').textContent; }, k);
  const info = p => p.$eval('#info', x => x.textContent);
  const rect = (p, sel) => p.$eval(sel, e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom, r: r.right }; });
  const shot = async (p, sel, f, pad = 0) => { const r = await rect(p, sel); await p.screenshot({ path: OUT + f, clip: { x: Math.max(0, r.x - pad), y: Math.max(0, r.y - pad), width: r.w + 2 * pad, height: r.h + 2 * pad } }); };
  // the ink pixels of the drawing: bounding box and the correlation of x and y (a diagonal line of text: |corr| near 1)
  const inkStats = p => p.evaluate(() => { const c = document.getElementById('ink'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 60) { n++; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const vx = sxx / n - (sx / n) ** 2, vy = syy / n - (sy / n) ** 2, cxy = sxy / n - sx * sy / n / n;
    return { n, w: x1 - x0 + 1, h: y1 - y0 + 1, corr: cxy / Math.sqrt(vx * vy) }; });
  const W = (s, size = 40, rot = 'head') => ({ t: 'write', item: { s }, size, rot });
  const P = (...items) => ({ t: 'print', items });

  // ---------- output: every new example, AR and EN; Python prints the same ----------
  const want = {
    ar: { [HELLO]: ['مرحبًا يا عالم'], [WORDVAR]: ['العمر', '9', 'عمري 9 سنوات'],
      [TABLE]: Array.from({ length: 10 }, (_, i) => `${i + 1} مضروبًا في 7 يساوي ${7 * (i + 1)}`), [DEBUG]: Array.from({ length: 16 }, (_, i) => `الطول الآن ${80 + 40 * i}`),
      [EVENODD]: Array.from({ length: 10 }, (_, i) => `${i + 1} ${(i + 1) % 2 ? 'فردي' : 'زوجي'}`), [SUM]: ['مجموع الأعداد من 1 إلى 10 هو 55'], [DECIDE]: ['عمرك 9', 'أنت طفل'] },
    en: { [HELLO]: ['Hello, world'], [WORDVAR]: ['age', '9', 'I am 9 years old'],
      [TABLE]: Array.from({ length: 10 }, (_, i) => `${i + 1} times 7 is ${7 * (i + 1)}`), [DEBUG]: Array.from({ length: 16 }, (_, i) => `size now ${80 + 40 * i}`),
      [EVENODD]: Array.from({ length: 10 }, (_, i) => `${i + 1} ${(i + 1) % 2 ? 'is odd' : 'is even'}`), [SUM]: ['The sum of the numbers from 1 to 10 is 55'], [DECIDE]: ['Your age is 9', 'You are a child'] },
  };
  for (const lang of ['ar', 'en']) {
    const p = await page(lang, false); await speed(p, 10);
    for (const i of [HELLO, WORDVAR, TABLE, DEBUG, EVENODD, SUM, DECIDE]) {
      const done = await pick(p, i), got = await lines(p), w = want[lang][i];
      ok(`${lang}: example ${i} prints its lines`, done && JSON.stringify(got) === JSON.stringify(w), JSON.stringify(got).slice(0, 200));
      const py = runPy(`${lang}_ex${i}`, await code(p, 'py'));
      ok(`${lang}: example ${i}: Python prints the same lines`, JSON.stringify(py.out) === JSON.stringify(w) && /^STUB_OK/.test(py.last), JSON.stringify(py.out).slice(0, 200) + ' ' + py.err.slice(-200));
      if (i === TABLE || i === HELLO) ok(`${lang}: example ${i} draws nothing and says where the output is`, /الشاشة|Screen/.test(await info(p)) && !(await p.$eval('#info', x => x.classList.contains('warn'))), await info(p));
    }
    for (const i of [CLOCKNUM, TURNING, LANGS, ...WRITERS]) { await pick(p, i); ok(`${lang}: example ${i} (no «اطبع»): no screen`, await p.$eval('#outBox', x => x.hidden)); }
    await pick(p, WORDVAR);
    const logo = await code(p, 'logo');
    ok(`${lang}: Logo of «${lang === 'ar' ? 'عمري العمر سنوات' : 'I am age years old'}»`, logo.includes(lang === 'ar' ? '(PRINT [عمري] :age [سنوات])' : '(PRINT [I am] :age [years old])'), logo);
    const py = await code(p, 'py');
    ok(`${lang}: Python print("…", age, "…") and print("العمر") vs print(age)`, py.includes(lang === 'ar' ? 'print("عمري", age, "سنوات")' : 'print("I am", age, "years old")') && py.includes(lang === 'ar' ? 'print("العمر")' : 'print("age")') && py.includes('print(age)'), py);
    // each line takes its own direction (the page language does not matter)
    await pick(p, TABLE);
    const dirs = await p.$$eval('#outLines .ol', x => x.map(l => getComputedStyle(l).direction));
    ok(`${lang}: the table's lines are ${lang === 'ar' ? 'rtl' : 'ltr'} (their first letter)`, dirs.every(d => d === (lang === 'ar' ? 'rtl' : 'ltr')), dirs.join(','));
    if (lang === 'ar') { await p.evaluate(() => { const l = document.querySelector('#outLines'); l.scrollTop = 0; }); await shot(p, '#outBox', 'print_screen_desktop_ar.png', 4); await p.screenshot({ path: OUT + 'print_desktop_table_ar.png' }); }
    // the print block, as the child sees it
    await pick(p, WORDVAR);
    await p.evaluate(() => { [...document.querySelectorAll('#prog .blk.print')].pop().id = 'lastPrint'; });
    await shot(p, '#lastPrint', `print_block_${lang}.png`, 6);
    // language switch: an example's texts follow the language (the program was not changed)
    await p.click('#lang'); await sleep(200);
    const other = lang === 'ar' ? 'en' : 'ar';
    const t2 = await p.evaluate(() => prog.filter(b => b.t === 'print').map(b => b.items.map(i => i.s != null ? i.s : '#').join(' ')));
    ok(`${lang}→${other}: the example's texts switch language`, JSON.stringify(t2) === JSON.stringify(other === 'en' ? ['age', '#', 'I am # years old'] : ['العمر', '#', 'عمري # سنوات']), JSON.stringify(t2));
    ok(`${lang}: no page errors`, p.errs.length === 0, p.errs.join(' | '));
    await p.close();
  }

  // ---------- cap: 200 lines on the screen, memory bounded ----------
  {
    const prog = { p: [{ t: 'asg', v: 'v1', a: 0, op: null, b: 1 }, { t: 'loop', lp: 'timer', sec: 0.1, body: [{ t: 'repeat', n: 60, body: [{ t: 'asg', v: 'v1', a: '$v1', op: '+', b: 1 }, P({ s: 'سطر' }, { n: '$v1' })] }] }], v: [{ id: 'v1', name: 'العدد', code: 'count' }] };
    const p = await page('ar', false, link(prog)); await speed(p, 10);
    const got = await waitFor(p, () => job && job.live && job.M.out.n >= 400, 15000);
    const r = await p.evaluate(() => ({ n: document.querySelectorAll('#outLines .ol').length, more: (document.querySelector('#outLines .omore') || {}).textContent || '', last: [...document.querySelectorAll('#outLines .ol')].pop().textContent,
      kept: job.M.out.lines.length, run: document.getElementById('run').textContent, upto: outNow().upto }));
    ok('cap: the timer printed 400+ lines and still runs (⏹)', got && /أوقف/.test(r.run), JSON.stringify(r));
    ok('cap: the screen shows exactly the last 200 lines', r.n === 200 && r.last === `سطر ${r.upto}`, JSON.stringify(r));
    ok('cap: a «…» note counts the older lines', r.more.includes(String(r.upto - 200)) && r.more.includes('200'), r.more);
    await p.click('#run'); await sleep(200);
    ok('cap: ⏹ stops it; the lines stay', /من جديد/.test(await p.$eval('#run', x => x.textContent)) && (await lines(p)).length === 200);
    // «دائمًا» printing with no wait: the page keeps answering, and only the last lines stay in memory
    await p.goto('about:blank');
    await p.goto(URL0 + '?lang=ar' + link({ p: [{ t: 'asg', v: 'v1', a: 0, op: null, b: 1 }, { t: 'loop', lp: 'forever', body: [{ t: 'asg', v: 'v1', a: '$v1', op: '+', b: 1 }, P({ n: '$v1' })] }], v: [{ id: 'v1', name: 'ن', code: 'n' }] }), { waitUntil: 'networkidle0' });
    await sleep(2500);
    const t0 = Date.now(); const f = await p.evaluate(() => ({ n: job.M.out.n, kept: job.M.out.lines.length, shown: document.querySelectorAll('#outLines .ol').length })); const dt = Date.now() - t0;
    ok('cap: «دائمًا» with print and no wait: the page answers, memory bounded', dt < 500 && f.n > 1000 && f.kept <= 10500 && f.shown === 200, JSON.stringify(f) + ' ' + dt + ' ms');
    await p.click('#run'); await sleep(150);
    ok('cap: no page errors', p.errs.length === 0, p.errs.join(' | '));
    await p.close();
  }

  // ---------- step: the line just printed is lit; going back shows the screen as it was ----------
  {
    const p = await page('ar', false); await speed(p, 10); await pick(p, TABLE);
    await p.click('#step'); await waitFor(p, () => !document.getElementById('stepbar').hidden);
    const st = () => p.evaluate(() => ({ kind: step.trace[step.i].kind, n: document.querySelectorAll('#outLines .ol').length, hi: (document.querySelector('#outLines .ol.hi') || {}).textContent || '', chip: document.getElementById('stepChip').textContent }));
    const next = async kind => { for (let k = 0; k < 40; k++) { await p.click('#stepNext'); if ((await st()).kind === kind) return st(); } return st(); };
    const s0 = await st();
    ok('step: at the start the screen is empty', s0.n === 0, JSON.stringify(s0));
    const s1 = await next('print');
    ok('step: the first «اطبع» shows its line, lit', s1.n === 1 && s1.hi === '1 مضروبًا في 7 يساوي 7' && /اطبع/.test(s1.chip), JSON.stringify(s1));
    await shot(p, '.stagecard', 'print_step_ar.png');
    await p.click('#stepNext'); const s1b = await st();
    ok('step: the next step keeps the line, not lit', s1b.n === 1 && s1b.hi === '', JSON.stringify(s1b));
    const s2 = await next('print');
    ok('step: the second «اطبع»: two lines, the new one lit', s2.n === 2 && s2.hi === '2 مضروبًا في 7 يساوي 14', JSON.stringify(s2));
    let back = s2; for (let k = 0; k < 4; k++) { await p.click('#stepPrev'); back = await st(); }
    ok('step: going back: the screen as it was (one line)', back.n === 1, JSON.stringify(back));
    for (let k = 0; k < 40 && (await st()).kind !== 'print'; k++) await p.click('#stepPrev');
    const s3 = await st();
    ok('step: back at the first «اطبع»: its line is lit again', s3.n === 1 && s3.hi === '1 مضروبًا في 7 يساوي 7', JSON.stringify(s3));
    await p.click('#stepExit'); await sleep(100);
    ok('step: closing step by step keeps the screen of that step', (await lines(p)).length === 1);
    await p.click('#run'); await waitFor(p, () => /من جديد/.test(document.getElementById('run').textContent));
    ok('step: ▶ finishes: all 10 lines', (await lines(p)).length === 10);
    ok('step: no page errors', p.errs.length === 0, p.errs.join(' | '));
    await p.close();
  }

  // ---------- copy ----------
  {
    const p = await page('ar', false); await speed(p, 10); await pick(p, WORDVAR);
    await p.evaluate(() => { window.__copied = null; navigator.clipboard.writeText = t => { window.__copied = t; return Promise.resolve(); }; });
    await p.click('#outCopy'); await sleep(150);
    const r = await p.evaluate(() => ({ c: window.__copied, toast: document.getElementById('toast').textContent, show: document.getElementById('toast').classList.contains('show') }));
    ok('copy: «نسخ» copies the screen lines', r.c === 'العمر\n9\nعمري 9 سنوات' && r.show && /نسخ/.test(r.toast), JSON.stringify(r));
    // the old way, when the clipboard API is refused
    await p.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('denied')); document.execCommand = () => true; });
    await p.click('#outCopy'); await sleep(150);
    ok('copy: works without the clipboard API too (toast)', /✓/.test(await p.$eval('#toast', x => x.textContent)));
    await p.close();
  }

  // ---------- hidden: no «اطبع», no screen; add / remove «اطبع» ----------
  {
    const p = await page('ar', false); await speed(p, 10);
    await pick(p, 0);
    const r0 = await rect(p, '#canvases'), w0 = r0.w, h0 = r0.h;   // a computer's paper is as wide as its place: the screen strip makes it less TALL
    ok('hidden: example 0 has no «اطبع»: no screen', await p.$eval('#outBox', x => x.hidden));
    await pick(p, DEBUG);
    const c = await rect(p, '#canvases'), o = await rect(p, '#outBox'), t = await rect(p, '.side .tools');
    ok('hidden: with «اطبع» the screen shows under the drawing, the drawing a little smaller', !(await p.$eval('#outBox', x => x.hidden)) && c.h < h0 && c.h > h0 * 0.7 && c.b <= o.y + 1 && o.b <= t.y + 1 && Math.abs(o.w - c.w) < 2, JSON.stringify({ w0, h0, c, o, t }));
    // a message on the paper stays above the screen
    await p.evaluate(() => showInfo('اختبار رسالة طويلة قليلًا فوق الرسمة'));
    const inf = await rect(p, '#info');
    ok('hidden: the floating message does not cover the screen', inf.b <= o.y + 1, JSON.stringify({ inf, o }));
    await p.evaluate(() => showInfo(''));
    await p.screenshot({ path: OUT + 'print_desktop_debug_ar.png' });
    // start from scratch, add «اطبع» with the ＋ menu, then remove it
    await p.click('#blank'); await sleep(100);
    ok('hidden: an empty program: no screen', await p.$eval('#outBox', x => x.hidden));
    const items = await p.$$eval('#prog > .add .addmenu [data-add]', x => x.map(b => b.dataset.add));
    ok('hidden: the ＋ menu has «اطبع» and «اكتب على الورقة»', items.includes('print') && items.includes('write'), items.join(','));
    await p.click('#prog > .add [data-open]'); await sleep(80); await p.click('#prog > .add [data-add="print"]'); await sleep(150);
    ok('hidden: ＋ «اطبع»: the screen appears', !(await p.$eval('#outBox', x => x.hidden)) && (await rect(p, '#canvases')).h < h0);
    // ---------- items ----------
    await p.click('#prog .blk.print [data-padd]'); await sleep(80);
    await p.click('#prog .blk.print [data-padd]'); await sleep(80);
    const its = await p.evaluate(() => prog[0].items);
    ok('items: ＋ adds a value after a text, then a text: 3 items', JSON.stringify(its) === JSON.stringify([{ s: 'مرحبًا يا عالم' }, { n: 1 }, { s: 'كلمة' }]), JSON.stringify(its));
    ok('items: no ＋ at 3 items', (await p.$$('#prog .blk.print [data-padd]')).length === 0);
    ok('items: a text has a dotted frame «…», a value has none', (await p.$$('#prog .blk.print .pit.txt .ptxt')).length === 2 && (await p.$$('#prog .blk.print .pit:not(.txt) .ptxt')).length === 0);
    await p.click('#prog .blk.print [data-item="1"] [data-vopen]'); await sleep(80);
    await p.click('#prog .blk.print [data-item="1"] [data-tset]'); await sleep(80);
    ok('items: ▾ «✎ نص» turns the number 1 into the text «1»', JSON.stringify(await p.evaluate(() => prog[0].items[1])) === '{"s":"1"}');
    await p.click('#prog .blk.print [data-pdel="2"]'); await sleep(80);
    ok('items: ✕ removes an item', (await p.evaluate(() => prog[0].items.length)) === 2);
    const inp = await p.$('#prog .blk.print [data-item="0"] input');
    await inp.click({ clickCount: 3 }); await p.keyboard.type('Score: 10');
    ok('items: typing a text updates the Python at once', (await code(p, 'py')).includes('print("Score: 10", "1")'), await code(p, 'py'));
    await p.keyboard.press('Tab'); await sleep(100);
    await restart(p); await waitFor(p, () => /من جديد/.test(document.getElementById('run').textContent));
    ok('items: «ارسم» prints «Score: 10 1» (left to right)', JSON.stringify(await lines(p)) === '["Score: 10 1"]' && (await p.$eval('#outLines .ol', l => getComputedStyle(l).direction)) === 'ltr', JSON.stringify(await lines(p)));
    await p.click('#prog .blk.print [data-act="del"]'); await sleep(150);
    ok('hidden: deleting «اطبع» hides the screen; the drawing gets its size back', (await p.$eval('#outBox', x => x.hidden)) && Math.abs((await rect(p, '#canvases')).w - w0) < 2);
    ok('hidden/items: no page errors', p.errs.length === 0, p.errs.join(' | '));
    await p.close();
  }

  // ---------- rotate: the direction of a written word ----------
  {
    const p = await page('ar', false); await speed(p, 10);
    const draw = async prog => { await p.goto('about:blank'); await p.goto(URL0 + '?lang=ar' + link(prog), { waitUntil: 'networkidle0' }); await speed(p, 10);
      await waitFor(p, () => /من جديد/.test(document.getElementById('run').textContent)); return inkStats(p); };
    const up = await draw([W('WWWWWWWW')]);
    ok('rotate: facing up, along the heading: taller than wide (reads bottom to top)', up.h > 2.5 * up.w, JSON.stringify(up));
    const flat = await draw([W('WWWWWWWW', 40, 'flat')]);
    ok('rotate: «أفقي دائمًا»: wider than tall', flat.w > 2.5 * flat.h, JSON.stringify(flat));
    const d45 = await draw([{ t: 'turn', dir: 'r', deg: 45 }, W('WWWWWWWW')]);
    ok('rotate: after «استدر يمينًا 45»: a diagonal from bottom-left to top-right', d45.corr < -0.85 && d45.w / d45.h > 0.7 && d45.w / d45.h < 1.4, JSON.stringify(d45));
    const right = await draw([{ t: 'turn', dir: 'r', deg: 90 }, W('مرحبا بالعالم')]);
    ok('rotate: facing right: normal horizontal text', right.w > 2.5 * right.h, JSON.stringify(right));
    await p.goto('about:blank'); await p.goto(URL0 + '?lang=ar', { waitUntil: 'networkidle0' }); await speed(p, 10);
    // Python puts each text at the page's place and angle (Tk: angle counter-clockwise, y down = the page's y)
    for (const [i, name] of [[TURNING, 'turning'], [CLOCKNUM, 'clock'], [LANGS, 'langs']]) {
      await pick(p, i);
      const pg = await p.evaluate(() => job.segs.filter(s => s[11]).map(s => [s[0], s[1], s[11].a, s[11].s, s[11].a === 0 && prog.some(b => b.t === 'write' && b.rot === 'flat')]));
      const py = runPy('angle_' + name, await code(p, 'py'));
      const same = py.dump && py.dump.length === pg.length && py.dump.every((t, k) => Math.abs(t[0] - pg[k][0]) < 0.01 && Math.abs(t[1] - pg[k][1]) < 0.01 &&
        (((t[2] + pg[k][2]) % 360) + 360) % 360 < 0.01 && t[3] === pg[k][3]);
      ok(`rotate: Python ${name}: every text at the page's place and angle (${pg.length} texts)`, same && /^STUB_OK/.test(py.last), JSON.stringify(py.dump && py.dump.slice(0, 3)) + ' vs ' + JSON.stringify(pg.slice(0, 3)) + ' ' + py.err.slice(-300));
      if (i === CLOCKNUM) await shot(p, '#canvases', 'print_clock_ar.png');
      if (i === TURNING) await shot(p, '#canvases', 'print_turning_ar.png');
      if (i === LANGS) {
        await shot(p, '#canvases', 'print_languages_ar.png');
        // zoom: the whole paper at 3×, to check Arabic is joined and Hindi / Chinese render
        const c = await rect(p, '#canvases');
        await p.setViewport({ width: 1400, height: 1000, deviceScaleFactor: 3 }); await sleep(200);
        await p.screenshot({ path: OUT + 'print_languages_zoom.png', clip: { x: c.x, y: c.y, width: c.w, height: c.h } });
        await p.setViewport({ width: 1400, height: 1000 }); await sleep(100);
      }
    }
    // tap a written text in a stopped drawing: it names its block
    await pick(p, CLOCKNUM);
    const at = await p.evaluate(() => { const s = job.segs.find(s => s[11] && s[11].s === '12'), r = document.getElementById('canvases').getBoundingClientRect();
      return { x: r.left + (job.fit.ox + job.fit.k * s[0]) * r.width / N, y: r.top + (job.fit.oy + job.fit.k * s[1]) * r.height / N }; });
    await p.mouse.click(at.x + 4, at.y + 3); await sleep(150);
    ok('rotate: tapping the written «12» names its block', /هذه الكتابة كتبها/.test(await info(p)) && /اكتب على الورقة الرقم \(12\)/.test(await info(p)), await info(p));
    ok('rotate: no page errors', p.errs.length === 0, p.errs.join(' | '));
    await p.close();
  }

  // ---------- languages: every script, its own direction, natural order of mixed lines ----------
  const LANG = ['مرحبًا بالعالم', 'Hello world', '你好，世界', 'नमस्ते दुनिया', 'Привет, мир', 'اردو میں خوش آمدید', 'שלום עולם', 'こんにちは世界', 'Bonjour 🐢😀', 'عمري 9 سنوات', 'Score: 10', '70 = 7 × 10'];
  const RTL = new Set(['مرحبًا بالعالم', 'اردو میں خوش آمدید', 'שלום עולם', 'عمري 9 سنوات']);
  for (const lang of ['ar', 'en']) {
    const prog = [{ t: 'pen', p: 'up', w: 1, s: 'solid' }].concat(...LANG.map((s, k) => [P({ s }), W(s, 16, 'flat'), { t: 'fd', n: -24 }]));
    const p = await page(lang, false, link(prog)); await speed(p, 10);
    await waitFor(p, () => /من جديد|again/.test(document.getElementById('run').textContent));
    const got = await p.$$eval('#outLines .ol', x => x.map(l => [l.textContent, getComputedStyle(l).direction]));
    ok(`languages ${lang}: every line prints exactly`, JSON.stringify(got.map(g => g[0])) === JSON.stringify(LANG), JSON.stringify(got.map(g => g[0])));
    const badDir = got.filter(([s, d]) => d !== (RTL.has(s) ? 'rtl' : 'ltr'));
    ok(`languages ${lang}: each line takes its own direction`, badDir.length === 0, JSON.stringify(badDir));
    // natural order: «عمري 9 سنوات» right to left (عمري at the right, then 9, then سنوات); "70 = 7 × 10" left to right
    const order = await p.evaluate(() => { const pos = (txt, part) => { const l = [...document.querySelectorAll('#outLines .ol')].find(x => x.textContent === txt), n = l.firstChild, i = txt.indexOf(part), r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + part.length); return r.getBoundingClientRect().left; };
      return { ar: [pos('عمري 9 سنوات', 'عمري'), pos('عمري 9 سنوات', '9'), pos('عمري 9 سنوات', 'سنوات')], num: [pos('70 = 7 × 10', '70'), pos('70 = 7 × 10', '×'), pos('70 = 7 × 10', '10')] }; });
    ok(`languages ${lang}: «عمري 9 سنوات» reads right to left in natural order`, order.ar[0] > order.ar[1] && order.ar[1] > order.ar[2], JSON.stringify(order.ar));
    ok(`languages ${lang}: "70 = 7 × 10" is not reversed`, order.num[0] < order.num[1] && order.num[1] < order.num[2], JSON.stringify(order.num));
    // on the paper: every text has pixels; Arabic is shaped (joined letters are not the width of separated ones); canvas direction per text
    const cv = await p.evaluate(list => list.map(s => { const c = document.createElement('canvas'); c.width = 400; c.height = 80; const g = c.getContext('2d');
      paintText(g, [0, 0, 0, 0, '#000', '0', [], 1, null, 0, null, { s, size: 30, a: 0, h: 0, w: 1, hh: 1 }], { k: 1, ox: 200, oy: 40 });
      const d = g.getImageData(0, 0, 400, 80).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 60) n++; return [s, n, rtlText(s)]; }), LANG);
    ok(`languages ${lang}: every text is drawn on the paper (pixels)`, cv.every(x => x[1] > 150), JSON.stringify(cv.filter(x => x[1] <= 150)));
    ok(`languages ${lang}: canvas direction rtl only for Arabic, Urdu, Hebrew`, cv.every(x => x[2] === RTL.has(x[0])), JSON.stringify(cv.map(x => x[2])));
    const joined = await p.evaluate(() => { const g = document.createElement('canvas').getContext('2d'); g.font = `600 30px ${TEXTFONT}`; return [g.measureText('مرحبا').width, g.measureText('م\u200cر\u200cح\u200cب\u200cا').width]; });
    ok(`languages ${lang}: Arabic letters are joined on the canvas (shaped width ≠ separated width)`, Math.abs(joined[0] - joined[1]) > 3, JSON.stringify(joined));
    const py = runPy('languages_' + lang, await code(p, 'py'));
    ok(`languages ${lang}: Python prints every line exactly`, JSON.stringify(py.out) === JSON.stringify(LANG) && /^STUB_OK/.test(py.last), JSON.stringify(py.out) + py.err.slice(-200));
    if (lang === 'ar') { await shot(p, '#outBox', 'print_languages_screen.png', 4); await p.screenshot({ path: OUT + 'print_languages_page_ar.png' }); }
    ok(`languages ${lang}: no page errors`, p.errs.length === 0, p.errs.join(' | '));
    await p.close();
  }

  // ---------- links: Unicode texts arrive safe ----------
  {
    const evil = 'A\u202Eevil\u2066x\u2069\u0007y\nz\u200Fok' + 'و'.repeat(80);
    const prog = [P({ s: evil }, { n: 5 }, { s: 'ثلاثة' }, { s: 'رابع: يُحذف' }), W(evil, 500, 'sideways'), { t: 'print', items: 'bad' }, { t: 'print', items: [{ q: 1 }] }, { t: 'write', item: null }];
    const p = await page('ar', false, link(prog)); await speed(p, 10);
    await waitFor(p, () => /من جديد/.test(document.getElementById('run').textContent));
    const r = await p.evaluate(() => JSON.parse(JSON.stringify(prog)));
    const s0 = r[0] && r[0].items[0].s;
    ok('links: overrides, isolates and control characters removed; joiners and marks kept', typeof s0 === 'string' && !/[\u202a-\u202e\u2066-\u2069\u0000-\u001f]/.test(s0) && s0.startsWith('Aevilxy zz\u200Fok'.replace('zz', 'z')) , JSON.stringify(s0));
    ok('links: a text keeps 60 characters at most', Array.from(s0).length === 60, Array.from(s0).length);
    ok('links: «اطبع» keeps 3 items at most', r[0].items.length === 3, JSON.stringify(r[0].items.map(i => i.s || i.n)));
    ok('links: «اكتب» size clamped to 200, a bad direction becomes «مع الاتجاه»', r[1] && r[1].t === 'write' && r[1].size === 200 && r[1].rot === 'head', JSON.stringify(r[1]).slice(0, 120));
    ok('links: bad «اطبع» / «اكتب» blocks are dropped', r.length === 2, r.length);
    ok('links: the screen line has no override character', !/[\u202a-\u202e\u2066-\u2069]/.test((await lines(p)).join('')));
    // old links still load: a plain list (before variables) and a link with variables
    await p.goto('about:blank'); await p.goto(URL0 + '?lang=ar' + link([{ t: 'repeat', n: 36, body: [{ t: 'shape', shape: 'sq', size: 150 }, { t: 'turn', dir: 'r', deg: 10 }] }]), { waitUntil: 'networkidle0' });
    ok('links: an old link (plain list) still loads, with no screen', (await p.evaluate(() => prog.length === 1 && prog[0].t === 'repeat')) && await p.$eval('#outBox', x => x.hidden));
    // the link of a program with «اطبع» round-trips (saveHash → loadHash)
    await p.evaluate(() => document.querySelector('[data-ex="53"]').click()); await sleep(300);
    const h = await p.evaluate(() => location.hash);
    await p.goto('about:blank'); await p.goto(URL0 + '?lang=ar' + h, { waitUntil: 'networkidle0' }); await speed(p, 10);
    await waitFor(p, () => /من جديد/.test(document.getElementById('run').textContent));
    ok('links: a shared «الكلمة والمتغيّر» opens with the same lines', JSON.stringify(await lines(p)) === JSON.stringify(['العمر', '9', 'عمري 9 سنوات']), JSON.stringify(await lines(p)));
    ok('links: no page errors', p.errs.length === 0, p.errs.join(' | '));
    await p.close();
  }

  // ---------- python / logo: any text gives valid code ----------
  {
    const tricky = 'say "hi" \\ C:\\new\\table \'x\' {y} [z]; |w| ~ (v)', spaces = 'a  b';
    const prog = [P({ s: tricky }), P({ s: spaces }, { n: 7 }), W(tricky, 18, 'head'), W('واحد "اثنان"', 18, 'flat'), { t: 'clear' }, W('بعد المسح', 18, 'head')];
    const p = await page('ar', false, link(prog)); await speed(p, 10);
    await waitFor(p, () => /من جديد/.test(document.getElementById('run').textContent));
    const py = await code(p, 'py'), res = runPy('tricky', py);
    ok('python: " \\ and \' in a text: valid Python that prints it exactly', JSON.stringify(res.out) === JSON.stringify([tricky, 'a  b 7']) && /^STUB_OK/.test(res.last), JSON.stringify(res.out) + ' ' + res.err.slice(-400));
    ok('python: the turned texts use write_turned (Tk canvas), the horizontal one t.write; «امسح الورقة» removes the turned ones', /def write_turned\(text, size\):/.test(py) && /create_text\(x, -y, text=str\(text\), angle=t\.heading\(\)/.test(py) && /t\.write\("واحد \\"اثنان\\"", align="center", font=\("Arial", 18, "normal"\)\)/.test(py) && /for item in written:/.test(py), py);
    ok('python: a short note about Arabic on the turtle window', /قد تظهر منفصلة/.test(py));
    ok('python: the canvas texts are written (2) and one was deleted by «امسح الورقة»', res.dump && res.dump.filter(t => t[4] === 'canvas').length === 2, JSON.stringify(res.dump));
    const logo = await code(p, 'logo');
    ok('logo: a text with brackets / bars / spaces becomes one |word| with \\ escapes', logo.includes('PRINT [|say "hi" \\\\ C:\\\\new\\\\table \'x\' {y} [z]; \\|w\\| ~ (v)|]') && logo.includes('(PRINT [|a  b|] 7)'), logo);
    ok('logo: LABEL with an honest comment', /LABEL \[\|/.test(logo) && /LABEL \[واحد "اثنان"\]   ; /.test(logo) && /UCBLogo/.test(logo), logo);
    ok('python/logo: no page errors', p.errs.length === 0, p.errs.join(' | '));
    await p.close();
  }

  // ---------- pages: EN, phone 390×844, phone sideways; examples section ----------
  {
    const p = await page('en', false); await speed(p, 10); await pick(p, TABLE);
    await shot(p, '#outBox', 'print_screen_desktop_en.png', 4);
    await p.click('#exOpen'); await sleep(300);
    await p.evaluate(() => [...document.querySelectorAll('.exsec')].find(x => /Print and write/.test(x.textContent)).scrollIntoView());
    await sleep(200); await p.screenshot({ path: OUT + 'print_examples_section_en.png' });
    ok('pages en: the section «Print and write» comes after «Variables», with 16 cards', await p.evaluate(() => { const hs = [...document.querySelectorAll('.exsec')].map(h => h.textContent);
      const i = hs.findIndex(h => /Print and write/.test(h)); return i > 0 && /Variables/.test(hs[i - 1]) && document.querySelectorAll('.exsec')[i].nextElementSibling.querySelectorAll('.excard').length === 16; }));
    ok('pages en: no page errors', p.errs.length === 0, p.errs.join(' | ')); await p.close();
    const a = await page('ar', false); await a.click('#exOpen'); await sleep(300);
    await a.evaluate(() => [...document.querySelectorAll('.exsec')].find(x => /اطبع واكتب/.test(x.textContent)).scrollIntoView());
    await sleep(200); await a.screenshot({ path: OUT + 'print_examples_section_ar.png' });
    ok('pages ar: the cards of examples that only print show a small screen with their lines', await a.evaluate(() => { const c = document.querySelector('[data-ex="54"] canvas'), d = c.getContext('2d').getImageData(20, 60, 1, 1).data; return d[0] === 15 && d[1] === 27 && d[2] === 45; }));
    await a.close();
    // phone
    const m = await page('ar', true); await speed(m, 10);
    await m.evaluate(i => document.querySelector(`[data-ex="${i}"]`).click(), DEBUG);
    await waitFor(m, () => /من جديد/.test(document.getElementById('run').textContent)); await sleep(300);
    const c = await rect(m, '#canvases'), o = await rect(m, '#outBox'), sd = await rect(m, '.side'), tb = await rect(m, '#tabbar');
    ok('phone: the screen is a strip under the drawing, above the buttons, all on screen', !(await m.$eval('#outBox', x => x.hidden)) && c.b <= o.y + 1 && o.b <= sd.y + 1 && sd.b <= tb.y + 1 && o.h >= 60 && o.h <= 90 && c.w > 250, JSON.stringify({ c, o, sd, tb }));
    await m.screenshot({ path: OUT + 'print_phone_ar.png' });
    await m.evaluate(() => document.querySelector('#tabbar [data-tab="code"]').click()); await sleep(200);
    await m.evaluate(() => document.querySelector('#prog .blk.print').scrollIntoView({ block: 'center' })); await sleep(100);
    await m.screenshot({ path: OUT + 'print_phone_block_ar.png' });
    ok('phone: no page errors', m.errs.length === 0, m.errs.join(' | ')); await m.close();
    const s = await page('ar', true, '', { width: 844, height: 390, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); await speed(s, 10);
    await s.evaluate(i => document.querySelector(`[data-ex="${i}"]`).click(), TABLE);
    await waitFor(s, () => /من جديد/.test(document.getElementById('run').textContent)); await sleep(300);
    const sc = await rect(s, '#canvases'), so = await rect(s, '#outBox');
    ok('phone sideways: the screen sits in the button column beside the drawing', (await s.$eval('#outBox', x => x.parentNode.classList.contains('side'))) && (so.x >= sc.r - 1 || so.r <= sc.x + 1) && so.b <= 390, JSON.stringify({ sc, so }));
    await s.screenshot({ path: OUT + 'print_phone_sideways_ar.png' });
    ok('phone sideways: no page errors', s.errs.length === 0, s.errs.join(' | ')); await s.close();
  }

  await b.close();
  const pass = R.filter(r => r.startsWith('PASS')).length;
  console.log(R.join('\n')); console.log(`${pass} pass / ${R.length}`);
  process.exit(pass === R.length ? 0 : 1);
})().catch(e => { console.error('CRASH', e); process.exit(1); });
