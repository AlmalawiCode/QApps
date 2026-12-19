// The line that stopped the program (owner, 20 Dec 2026: «highlight the line that caused the problem»), each with an expected result:
//   a text compared with a number, inside «كرّر» → «إذا» (path 2.1) gets the red frame; the message offers «📍 أرني السطر»
//   the button opens the program (its own tab on a phone) and brings that line into view; computer + phone
//   an edit, or a new run, removes the red frame
// Exit 1 if anything fails.
const { URL0, sleep, launch, link } = require('./lib');
const R = []; const ok = (name, cond, info = '') => R.push((cond ? 'PASS ' : 'FAIL ') + name + (info ? ' — ' + String(info).slice(0, 200) : ''));
const BAD = { p: [{ t: 'asg', v: 'v1', x: [{ s: 'سارة' }] }, { t: 'fd', n: 50 }, { t: 'repeat', n: 3, body: [{ t: 'turn', dir: 'r', deg: 90 }, { t: 'if', k: 'lt', n: 5, on: '$v1', lv: 0, body: [{ t: 'fd', n: 20 }], alt: [] }] }],
  v: [{ id: 'v1', name: 'الاسم', code: 'name' }] };
(async () => {
  const b = await launch();
  for (const [tag, vp] of [['pc', { width: 1280, height: 800 }], ['phone', { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]]) {
    const p = await b.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.setViewport(vp);
    await p.goto(URL0 + '?lang=ar' + link(BAD), { waitUntil: 'networkidle0' }); await sleep(1500);
    const st = () => p.evaluate(() => { const e = document.querySelector('#prog .blk.errblk'), g = document.querySelector('#info .errgo');
      const r = e && e.getBoundingClientRect();
      return { path: e ? e.dataset.path : null, btn: g ? g.textContent : null, inView: !!r && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight, tab: document.body.dataset.tab || '' }; });
    const s1 = await st();
    ok(`${tag}: the «إذا» inside «كرّر» (2.1) is framed red; the message offers «📍 أرني السطر»`, s1.path === '2.1' && s1.btn === '📍 أرني السطر', JSON.stringify(s1));
    await p.click('#info .errgo'); await sleep(900);
    const s2 = await st();
    ok(`${tag}: the button shows that line` + (tag === 'phone' ? ' (in the 🧩 tab)' : ''), s2.inView && (tag !== 'phone' || s2.tab === 'code'), JSON.stringify(s2));
    await p.evaluate(() => { const i = document.querySelector('#prog .blk[data-path="1"] input'); i.value = '60'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); });
    await sleep(300);
    ok(`${tag}: an edit removes the red frame`, (await st()).path === null, JSON.stringify(await st()));
    ok(`${tag}: no page errors`, !p.errs.length, p.errs.join(' | ')); await p.close();
  }
  await b.close();
  console.log(R.join('\n')); console.log(R.filter(x => x.startsWith('PASS')).length, 'pass /', R.length);
  if (R.some(x => x.startsWith('FAIL'))) process.exit(1);
})().catch(e => { console.log(R.join('\n')); console.error('CRASH', e); process.exit(1); });
