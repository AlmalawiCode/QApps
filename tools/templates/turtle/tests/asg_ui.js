// UI test of the whole page: every example in AR and EN (draws, no error; Python + Logo saved to out/py/ for py_run.sh),
// the «=» variable line, the «new variable» window, step-by-step texts, errors, share links, old links, the phone layout.
const { URL0, OUT, sleep, launch, link } = require('./lib');
const fs = require('fs');
const D = OUT;
const PY = D + 'py/'; fs.mkdirSync(PY, { recursive: true });
const R = []; const ok = (name, cond, info = '') => { R.push((cond ? 'PASS ' : 'FAIL ') + name + (info ? ' — ' + String(info).slice(0, 300) : '')); };
(async () => {
  const br = await launch();
  const errs = [];
  const mk = async (w, h, mobile) => {
    const pg = await br.newPage(); pg.on('pageerror', e => errs.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
    await pg.setViewport(mobile ? { width: w, height: h, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: w, height: h }); return pg;
  };
  const pg = await mk(1400, 1000);
  const go = async (u) => { await pg.goto('about:blank'); await pg.goto(URL0 + u, { waitUntil: 'networkidle0' }); await setSpeedMax(); };
  const inkCount = () => pg.evaluate(() => { const c = document.getElementById('ink'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
  // a live example (time, endless loops) is ready when its first real wait starts, or when it ends; then it is stopped
  const waitReady = async () => { for (let i = 0; i < 300; i++) { const r = await pg.evaluate(() => /من جديد|again/i.test(document.getElementById('run').textContent) || !!(job && job.live && job.pend && job.pend.until)); if (r) return true; await sleep(50); } return false; };
  const waitDone = async () => { for (let i = 0; i < 300; i++) { const t = await pg.$eval('#run', b => b.textContent); if (/من جديد|again/i.test(t)) return true; await sleep(50); } return false; };
  const pickEx = async i => { await pg.evaluate(i => { document.querySelector(`[data-ex="${i}"]`).click(); }, i); await sleep(80); };
  const setSpeedMax = () => pg.evaluate(() => { const s = document.getElementById('speed'); s.value = s.max; s.dispatchEvent(new Event('input')); });
  const code = k => pg.evaluate(k => { document.querySelector(`[data-code="${k}"]`).click(); return document.getElementById('code').textContent; }, k);
  const info = () => pg.$eval('#info', i => i.textContent);
  const vbox = () => pg.$eval('#varsBox', b => b.hidden ? 'HIDDEN' : b.innerText.replace(/\s+/g, ' '));
  const shotCanvas = async f => pg.screenshot({ path: D + f, clip: await pg.$eval('#canvases', c => { const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }) });

  // 1. every example draws, AR and EN; Python + Logo saved
  for (const lang of ['ar', 'en']) {
    await go('?lang=' + lang);
    const nEx = await pg.$$eval('[data-ex]', x => x.length), nAll = await pg.evaluate(() => EXAMPLES.length);
    ok(`${lang}: one card per example (${nAll})`, nEx === nAll && nAll >= 52, nEx);
    let bad = [];
    for (let i = 0; i < nEx; i++) {
      await pickEx(i); const done = await waitReady(); const ink = await inkCount(), inf = await info();
      await pg.evaluate(() => liveStop(true));
      // «طالما تسأل أولًا» draws nothing on purpose, and its info line says why; so do the examples that only print («🖥 الشاشة»)
      if (!done || (ink < 50 && !/لم يدخل|never ran|الشاشة|Screen/.test(inf)) || /قيمة|value|صفر|zero|لفّة|laps/.test(inf)) bad.push(`${i}:${done}/${ink}/${inf}`);
      fs.writeFileSync(PY + `${lang}_ex${i}.py`, await code('py'));
      fs.writeFileSync(PY + `${lang}_ex${i}.logo`, await code('logo'));
      if (lang === 'ar' && i >= 41) await shotCanvas(`asg_ex${i}.png`);
    }
    ok(`${lang}: every example draws, no error message`, bad.length === 0, bad.join(' | '));
  }
  // 2. the variables section with the new cards (desktop dialog)
  await go('?lang=ar');
  await pg.click('#exOpen'); await sleep(300);
  await pg.evaluate(() => { const h = [...document.querySelectorAll('.exsec')].find(x => /المتغيّرات/.test(x.textContent)); h.scrollIntoView(); });
  await sleep(200); await pg.screenshot({ path: D + 'asg_varsection.png' });
  await pg.click('#exClose'); await sleep(100);

  // 3. panel after a normal run: «مربعات تتضاعف» ends at 6·2^5 = 192
  await pickEx(42); await waitDone();
  ok('panel after a run shows the final value (192)', /الطول = 192/.test(await vbox()), await vbox());
  await pg.screenshot({ path: D + 'asg_desktop_ar.png' });
  // 4. step mode: the calculation text + the panel
  await pickEx(12); await waitDone();
  await pg.click('#step'); await sleep(300);
  ok('step 1: panel shows «؟» before the first «=»', /الطول = ؟/.test(await vbox()), await vbox());
  let chip = '';
  for (let i = 0; i < 40; i++) { chip = await pg.$eval('#stepChip', x => x.innerText); if (/^الطول = الطول \+ 5/.test(chip)) break; await pg.evaluate(() => document.getElementById('stepNext').click()); await sleep(5); }
  ok('step text: «الطول = الطول + 5 ← 5 + 5 ← الطول الآن 10»', chip.replace(/\s+/g, ' ').trim() === 'الطول = الطول + 5 ← 5 + 5 ← الطول الآن 10', chip);
  ok('panel during step shows 10 and marks it', /الطول = 10/.test(await vbox()) && await pg.$eval('#varsBox .vrow.now', x => !!x).catch(() => false), await vbox());
  await (await pg.$('.stagecard')).screenshot({ path: D + 'asg_step_panel_ar.png' });
  await pg.evaluate(() => document.getElementById('stepExit').click());
  await pickEx(41); await waitDone();
  await pg.click('#step'); await sleep(300);
  for (let i = 0; i < 10; i++) { chip = await pg.$eval('#stepChip', x => x.innerText); if (/^الزاوية/.test(chip)) break; await pg.evaluate(() => document.getElementById('stepNext').click()); await sleep(5); }
  ok('step text with ÷: «… ← 360 ÷ 7 ← الزاوية الآن 51.43»', chip.replace(/\s+/g, ' ').trim() === 'الزاوية = 360 ÷ الأضلاع ← 360 ÷ 7 ← الزاوية الآن 51.43', chip);
  ok('panel shows 2 decimals', /الزاوية = 51.43/.test(await vbox()), await vbox());
  await (await pg.$('.stagecard')).screenshot({ path: D + 'asg_step_div_ar.png' });
  await pg.evaluate(() => document.getElementById('stepExit').click());

  // 5. building from scratch: one «متغيّر =» item, the dialog asks only for the name
  await pg.click('#blank'); await sleep(100);
  ok('panel hidden without variables', (await vbox()) === 'HIDDEN');
  await pg.click('#prog .add [data-open]'); await sleep(80);
  const kinds = await pg.$$eval('#prog > .add .addmenu [data-add]', x => x.map(b => b.dataset.add + ':' + b.textContent));
  ok('＋ menu: one «📦 متغيّر =» item, no set/chg', kinds.some(k => k === 'asg:📦متغيّر =') && !kinds.some(k => /^(set|chg):/.test(k)), kinds.join(','));
  await pg.click('#prog > .add [data-add="asg"]'); await sleep(200);
  ok('dialog opens; no value field', await pg.$eval('#varDlg', d => d.open) && (await pg.$$('#varDlg input')).length === 2);
  await pg.type('#varName', 'العمر'); await sleep(50);
  ok('code name from the dictionary', (await pg.$eval('#varCode', i => i.value)) === 'age');
  await (await pg.$('#varDlg')).screenshot({ path: D + 'asg_dialog.png' });
  await pg.click('#varOk'); await sleep(150);
  ok('«العمر = 1» added, no second value', (await pg.$$('#prog .blk.asg')).length === 1 && (await pg.$$('#prog .blk.asg input[data-k="b"]')).length === 0 && (await pg.$eval('#prog .blk.asg input[data-k="a"]', i => i.value)) === '1');
  ok('panel shows «العمر = ؟» before a run', /العمر = ؟/.test(await vbox()), await vbox());
  // repeat 3 [ العمر = العمر + 1 ], forward العمر
  await pg.click('#prog > .add [data-open]'); await pg.click('#prog > .add [data-add="repeat"]'); await sleep(80);
  await pg.$eval('#prog .blk.repeat input[data-k="n"]', i => { i.value = 3; i.dispatchEvent(new Event('change', { bubbles: true })); });
  await pg.click('#prog .blk.repeat > .body > .add [data-open]'); await pg.click('#prog .blk.repeat > .body > .add [data-add="asg"]'); await sleep(80);
  ok('second «=» added without the dialog', !(await pg.$eval('#varDlg', d => d.open)) && (await pg.$$('#prog .blk.asg')).length === 2);
  const inner = '#prog .blk.repeat .blk.asg';
  await pg.click(inner + ' .vbtn'); await sleep(60);
  ok('value ▾ lists «رقم» + the variable', (await pg.$$eval(inner + ' .vmenu button', x => x.map(b => b.textContent))).join('|') === 'رقم|العمر');
  await pg.click(inner + ' .vmenu [data-vset="$v1"]'); await sleep(60);
  ok('operator list: بدون عملية + − × ÷', (await pg.$$eval(inner + ' select[data-k="op"] option', x => x.map(o => o.textContent))).join('|') === 'بدون عملية|+|−|×|÷');
  await pg.select(inner + ' select[data-k="op"]', '+'); await sleep(80);
  ok('choosing + shows the second value', (await pg.$$(inner + ' input[data-k="b"]')).length === 1);
  await pg.click('#prog > .add [data-open]'); await pg.click('#prog > .add [data-add="fd"]'); await sleep(80);
  await pg.click('#prog > .blk.fd .vbtn'); await pg.click('#prog > .blk.fd .vmenu [data-vset="$v1"]'); await sleep(60);
  await (await pg.$('.panel')).screenshot({ path: D + 'asg_program_ar.png' });
  const py = await code('py');
  ok('Python: age = 1 / age = age + 1 / t.forward(age), never +=', /^age = 1   # العمر$/m.test(py) && /^    age = age \+ 1$/m.test(py) && /t\.forward\(age\)/.test(py) && !/\+=|-=/.test(py), py.split('\n').slice(-7).join(' / '));
  fs.writeFileSync(PY + 'built.py', py);
  const lg = await code('logo');
  ok('Logo: MAKE "age :age + 1', /MAKE "age :age \+ 1/.test(lg) && /MAKE "age 1/.test(lg), lg.replace(/\n/g, ' / '));
  await pg.click('#run'); await waitDone();
  ok('built program: panel shows العمر = 4', /العمر = 4/.test(await vbox()), await vbox());
  // op back to «بدون عملية» hides the second value
  await pg.select(inner + ' select[data-k="op"]', ''); await sleep(80);
  ok('«بدون عملية» hides the second value', (await pg.$$(inner + ' input[data-k="b"], ' + inner + ' .nv + .nv')).length === 0 && (await pg.$$eval(inner + ' .nv', x => x.length)) === 1);
  await pg.select(inner + ' select[data-k="op"]', '+'); await sleep(80);
  // 6. share link round trip
  const hash = await pg.evaluate(() => location.hash);
  const pyBefore = await code('py'), blocksBefore = await pg.$eval('#prog', p => p.innerText);
  await go('?lang=ar' + hash);
  ok('share link round trip: same Python and blocks', (await code('py')) === pyBefore && (await pg.$eval('#prog', p => p.innerText)) === blocksBefore, hash.slice(0, 50));
  // 7. errors
  await go('?lang=ar' + link({ p: [{ t: 'fd', n: 40 }, { t: 'fd', n: '$v1' }, { t: 'asg', v: 'v1', a: 1, op: null, b: 1 }], v: [{ id: 'v1', name: 'العمر', code: 'age' }] }));
  await waitDone();
  ok('error: variable with no value yet', (await info()) === 'المتغيّر «العمر» ليس فيه قيمة بعد. أضف قبله سطرًا مثل: العمر = 1' && await pg.$eval('#info', i => i.classList.contains('warn')), await info());
  await pg.screenshot({ path: D + 'asg_err_unset.png' });
  await go('?lang=ar' + link({ p: [{ t: 'fd', n: 40 }, { t: 'asg', v: 'v1', a: 0, op: null, b: 1 }, { t: 'asg', v: 'v2', a: 360, op: '/', b: '$v1' }, { t: 'turn', dir: 'r', deg: '$v2' }], v: [{ id: 'v1', name: 'الأضلاع', code: 'sides' }, { id: 'v2', name: 'الزاوية', code: 'angle' }] }));
  await waitDone();
  ok('error: division by zero', (await info()) === 'لا يمكن القسمة على صفر: قيمة الأضلاع الآن 0', await info());
  await pg.click('#step'); await sleep(300);
  for (let i = 0; i < 6; i++) await pg.evaluate(() => document.getElementById('stepNext').click());
  await sleep(100);
  ok('step mode: last step shows the error, then the message', (await pg.$eval('#stepChip', x => x.className)).includes('err') || /صفر/.test(await info()), (await pg.$eval('#stepChip', x => x.innerText)) + ' / ' + await info());
  await go('?lang=en' + link({ p: [{ t: 'fd', n: 40 }, { t: 'fd', n: '$v1' }, { t: 'asg', v: 'v1', a: 1, op: null, b: 1 }], v: [{ id: 'v1', name: 'age', code: 'age' }] }));
  await waitDone();
  ok('English error: no value yet', /The variable “age” has no value yet\. Add a line before it, such as: age = 1/.test(await info()), await info());
  // 8. old links
  await go('?lang=ar' + link({ p: [{ t: 'color', c: 'blue' }, { t: 'set', v: 'v1', n: 5 }, { t: 'repeat', n: 60, body: [{ t: 'fd', n: '$v1' }, { t: 'turn', dir: 'r', deg: 90 }, { t: 'chg', v: 'v1', n: 5 }] }], v: [{ id: 'v1', name: 'الطول', code: 'size' }] }));
  const oldPy = await code('py');
  ok('old link with set/chg loads as example 12', oldPy === fs.readFileSync(PY + 'ar_ex12.py', 'utf8'), oldPy.split('\n').slice(-7).join(' / '));
  await go('?lang=ar' + link({ p: [{ t: 'repeat', n: 5, body: [{ t: 'chg', v: 'v1', n: -3 }, { t: 'fd', n: '$v1' }, { t: 'turn', deg: 72, dir: 'r' }] }], v: [{ id: 'v1', name: 'العدد', code: 'count' }] }));
  const oldPy2 = await code('py'); await waitDone();
  ok('old link, change only: «count = 0» added first, «count = count - 3»', /^count = 0   # العدد\nfor _ in range\(5\):\n    count = count - 3$/m.test(oldPy2) && !/قيمة/.test(await info()), oldPy2.split('\n').slice(-6).join(' / '));
  fs.writeFileSync(PY + 'oldlink2.py', oldPy2);
  await go('?lang=ar' + link({ p: [{ t: 'repeat', n: 4, body: [{ t: 'fd', n: '$v1' }, { t: 'turn', deg: 90, dir: 'r' }] }], v: [{ id: 'v1', name: 'س', code: 'x', n: 70 }] }));
  const oldPy3 = await code('py');
  ok('old link with a starting value: «x = 70» line added', /^x = 70   # س$/m.test(oldPy3), oldPy3.split('\n').slice(-5).join(' / '));
  // 8b. a decimal from ÷ as a repeat count: whole number on the page, int() in Python
  await go('?lang=ar' + link({ p: [{ t: 'asg', v: 'v1', a: 7, op: '/', b: 2 }, { t: 'repeat', n: '$v1', body: [{ t: 'fd', n: 30 }, { t: 'turn', dir: 'r', deg: 90 }] }], v: [{ id: 'v1', name: 'العدد', code: 'count' }] }));
  await waitDone();
  const decPy = await code('py'); fs.writeFileSync(PY + 'decimal.py', decPy);
  const nseg = await pg.evaluate(() => document.querySelectorAll('#prog .blk').length);
  ok('÷ result 3.5 as repeat count: range(int(count)), panel 3.5', /range\(int\(count\)\)/.test(decPy) && /العدد = 3.5/.test(await vbox()), decPy.split('\n').slice(-6).join(' / ') + ' | ' + await vbox());
  // 9. «إذا» lists every variable
  await pickEx(41); await waitDone();
  await pg.click('#prog > .add [data-open]'); await pg.click('#prog > .add [data-add="if"]'); await sleep(80);
  ok('«إذا» lists every variable', (await pg.$$eval('#prog > .blk.cond > .hd select[data-k="on"] option', x => x.map(o => o.textContent))).join('|') === 'الأضلاع|الزاوية');
  // 10. English step text
  await go('?lang=en'); await pickEx(42); await waitDone();
  await pg.click('#step'); await sleep(300);
  for (let i = 0; i < 20; i++) { chip = await pg.$eval('#stepChip', x => x.innerText); if (/^size = size × 2/.test(chip)) break; await pg.evaluate(() => document.getElementById('stepNext').click()); await sleep(5); }
  ok('English step text: «size = size × 2 → 6 × 2 → size is now 12»', chip.replace(/\s+/g, ' ').trim() === 'size = size × 2 → 6 × 2 → size is now 12', chip);
  await (await pg.$('.stagecard')).screenshot({ path: D + 'asg_step_en.png' });
  await (await pg.$('.panel')).screenshot({ path: D + 'asg_program_en.png' });
  // 11. phone
  const ph = await mk(390, 844, true);
  await ph.goto(URL0 + '?lang=ar', { waitUntil: 'networkidle0' });
  await ph.evaluate(() => document.querySelector('[data-tab="ex"]').click()); await sleep(100);
  await ph.evaluate(() => document.querySelector('[data-ex="41"]').click()); await sleep(2500);
  await ph.screenshot({ path: D + 'asg_phone_draw.png' });
  await ph.evaluate(() => document.getElementById('step').click()); await sleep(300);
  for (let i = 0; i < 3; i++) { await ph.evaluate(() => document.getElementById('stepNext').click()); await sleep(80); }
  await ph.screenshot({ path: D + 'asg_phone_step.png' });
  await ph.evaluate(() => document.getElementById('stepExit').click());
  await ph.evaluate(() => document.querySelector('[data-tab="code"]').click()); await sleep(200);
  await ph.screenshot({ path: D + 'asg_phone_code.png' });
  const over = await ph.evaluate(() => [...document.querySelectorAll('#prog .blk, #prog .hd, #prog .bar')].filter(e => e.getBoundingClientRect().right > 391 || e.getBoundingClientRect().left < -1).map(e => e.className));
  ok('phone: no block wider than the screen', over.length === 0, over.join(','));
  ok('no page errors', errs.length === 0, errs.join(' | '));
  console.log(R.join('\n'));
  console.log(R.filter(x => x.startsWith('PASS')).length, 'pass /', R.length);
  await br.close();
  if (R.some(x => x.startsWith('FAIL'))) process.exit(1);
})().catch(e => { console.log(R.join('\n')); console.error('CRASH', e); process.exit(1); });
