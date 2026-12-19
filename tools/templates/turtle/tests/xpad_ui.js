// The «=» line keypad on a touch screen (owner chose 1-A + 2-A, 20 Dec 2026), each with an expected result:
//   open    — a tap on the box opens the keypad; the box is not a typing box (no iPhone keyboard), nothing is focused for typing
//   10 → 9  — tap the piece «10», then 9, then ✓: the line is «المبلغ + 9» (his case)
//   ready   — «= المبلغ + 1», then 1 0: «المبلغ + 10»; «= 0»: 0
//   keys    — ⌫ empties it, then ( المبلغ + 5 ) × 2 built from keys: the same line as typed text would give
//   empty   — an empty line says what is missing in the keypad
//   text    — «نص» then «سارة» ✓: a text piece
//   outside — a tap outside the keypad keeps the line; ↶ «تراجع» brings back the line before
//   new     — ＋ «متغيّر =» on a phone opens the keypad at once; «= المبلغ + 1» in one tap
//   pc      — the computer keeps the typing box (no keypad)
// Exit 1 if anything fails.
const { URL0, sleep, launch, link } = require('./lib');
const R = []; const ok = (name, cond, info = '') => R.push((cond ? 'PASS ' : 'FAIL ') + name + (info ? ' — ' + String(info).slice(0, 220) : ''));
const PROG = { p: [{ t: 'asg', v: 'v1', x: [0] }, { t: 'repeat', n: 5, body: [{ t: 'asg', v: 'v1', x: ['$v1', '+', 10] }, { t: 'print', items: ['$v1'] }] }],
  v: [{ id: 'v1', name: 'المبلغ', code: 'amount' }] };
(async () => {
  const b = await launch();
  const p = await b.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await p.goto(URL0 + '?lang=ar' + link(PROG), { waitUntil: 'networkidle0' }); await sleep(1000);
  await p.evaluate(() => document.querySelector('[data-tab="code"]').click()); await sleep(300);
  const X = () => p.evaluate(() => JSON.stringify(blockAt('1.0').x));
  const tapBox = async () => { const r = await p.$eval('#prog .blk[data-path="1.0"] .xbox', e => { e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; });
    await p.touchscreen.tap(r.x, r.y); await sleep(250); };
  const key = async k => { await p.evaluate(k => document.querySelector(`#xpad [data-xpk="${k}"]`).click(), k); await sleep(40); };
  const pc = async sel => { await p.evaluate(s => document.querySelector('#xpad ' + s).click(), sel); await sleep(40); };

  await tapBox();
  const o = await p.evaluate(() => ({ open: document.getElementById('xpad').open, editable: !!document.querySelector('#prog .xbox[contenteditable]'), typing: !!(document.activeElement && (document.activeElement.isContentEditable || document.activeElement.tagName === 'INPUT')) }));
  ok('open: a tap opens the keypad; no typing box; nothing takes the keyboard', o.open && !o.editable && !o.typing, JSON.stringify(o));
  await pc('.xpp.num'); await key('9'); await key('done');
  ok('10 → 9: tap «10», then 9, then ✓ gives «المبلغ + 9»', (await X()) === '["$v1","+",9]', await X());
  ok('the keypad closes after ✓', await p.evaluate(() => !document.getElementById('xpad').open));

  await tapBox(); await pc('[data-xpq="1"]'); await key('1'); await key('0'); await key('done');
  ok('ready: «= المبلغ + 1», then 1 0 gives «المبلغ + 10»', (await X()) === '["$v1","+",10]', await X());
  await tapBox(); await pc('[data-xpq="0"]'); await key('done');
  ok('ready: «= 0» gives 0', (await X()) === '[0]', await X());

  await tapBox(); for (let i = 0; i < 4; i++) await key('back');
  ok('empty: the keypad says what is missing', await p.evaluate(() => /فارغ/.test(document.querySelector('#xpad .xperr').textContent)));
  await key('('); await pc('[data-xpv="v1"]'); for (const k of ['+', '5', ')', '*', '2']) await key(k); await key('done');
  ok('keys: ( المبلغ + 5 ) × 2', (await X()) === '[{"p":["$v1","+",5]},"*",2]', await X());

  await tapBox(); for (let i = 0; i < 9; i++) await key('back');
  await key('txt'); await p.type('#xpTxt', 'سارة'); await key('txtok'); await key('done');
  ok('text: «نص» then «سارة» gives a text piece', (await X()) === '[{"s":"سارة"}]' || /سارة/.test(await X()), await X());

  await tapBox(); for (let i = 0; i < 3; i++) await key('back'); await key('7');
  await p.evaluate(() => { const d = document.getElementById('xpad'); d.dispatchEvent(new MouseEvent('click', { bubbles: true })); }); await sleep(250);
  ok('outside: a tap outside keeps the line (7) and closes', (await X()) === '[7]' && await p.evaluate(() => !document.getElementById('xpad').open), await X());
  await p.evaluate(() => document.getElementById('undo').click()); await sleep(200);
  ok('undo: «تراجع» brings back the line before', /سارة/.test(await X()), await X());
  // a new «متغيّر =» line from ＋: its keypad opens at once; a ready counter in three taps
  await p.evaluate(() => { const a = document.querySelector('.add[data-list=""] .addbtn'); a.click(); }); await sleep(200);
  await p.evaluate(() => document.querySelector('.add[data-list=""] [data-add="asg"]').click()); await sleep(300);
  const nw = await p.evaluate(() => ({ open: document.getElementById('xpad').open, n: prog.length }));
  ok('new line: ＋ «متغيّر =» opens its keypad at once', nw.open && nw.n === 3, JSON.stringify(nw));
  await pc('[data-xpq="1"]'); await key('done');
  ok('new line: «= المبلغ + 1» in one tap', await p.evaluate(() => JSON.stringify(prog[2].x)) === '["$v1","+",1]', await p.evaluate(() => JSON.stringify(prog[2].x)));
  ok('phone: no page errors', !p.errs.length, p.errs.join(' | '));
  await p.close();

  const q = await b.newPage(); q.errs = []; q.on('pageerror', e => q.errs.push(e.message));
  await q.setViewport({ width: 1280, height: 800 });
  await q.goto(URL0 + '?lang=ar' + link(PROG), { waitUntil: 'networkidle0' }); await sleep(800);
  await q.click('#prog .blk[data-path="1.0"] .xbox'); await sleep(200);
  ok('pc: the typing box stays (no keypad)', await q.evaluate(() => !document.getElementById('xpad').open && !!document.querySelector('#prog .xbox[contenteditable="true"]')));
  ok('pc: no page errors', !q.errs.length, q.errs.join(' | '));
  await b.close();
  console.log(R.join('\n')); console.log(R.filter(x => x.startsWith('PASS')).length, 'pass /', R.length);
  if (R.some(x => x.startsWith('FAIL'))) process.exit(1);
})().catch(e => { console.log(R.join('\n')); console.error('CRASH', e); process.exit(1); });
