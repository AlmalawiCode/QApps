// Small UI checks (from the earlier work on the page), each with an expected result:
//   step   — step by step on example 6 highlights the inner loop block (0.1)            (was cstep.js)
//   colour — the colour menu of a block opens, «أحمر» is chosen, the menu closes; computer + phone  (was csw2.js)
//   pen    — a program with pen size/dashes/dots: Logo text, Python saved for py_run.sh  (was pen.js)
//   add    — the ＋ menu inside a nested loop adds «تقدّم» at 0.1.2; AR, EN, phone          (was cmenu.js)
// Screenshots go to out/. Exit 1 if anything fails.
const { URL0, OUT, sleep, launch, link } = require('./lib');
const fs = require('fs');
const R = []; const ok = (name, cond, info = '') => R.push((cond ? 'PASS ' : 'FAIL ') + name + (info ? ' — ' + String(info).slice(0, 200) : ''));
const PY = OUT + 'py/'; fs.mkdirSync(PY, { recursive: true });
(async () => {
  const b = await launch();
  const page = async (lang, mob, hash = '') => {
    const p = await b.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.setViewport(mob ? { width: 390, height: 844, isMobile: true, hasTouch: true } : { width: 1400, height: 1000 });
    await p.goto(`${URL0}?lang=${lang}${hash}`, { waitUntil: 'networkidle0' }); return p;
  };
  const codeTab = p => p.evaluate(() => { const t = [...document.querySelectorAll('button,[role=tab]')].find(e => /🧩/.test(e.textContent)); t && t.click(); });

  // step: highlight while stepping
  { const p = await page('ar', false);
    await p.evaluate(() => document.querySelector('[data-ex="6"]').click()); await sleep(1200);
    await p.click('#step'); await sleep(400);
    for (let i = 0; i < 2; i++) { await p.click('#stepNext'); await sleep(300); }
    const hl = await p.evaluate(() => [...document.querySelectorAll('.blk.hl')].map(e => e.className + ' ' + e.dataset.path));
    ok('step: the inner loop is highlighted', JSON.stringify(hl) === JSON.stringify(['blk repeat lv1 hl 0.1']), JSON.stringify(hl));
    await p.screenshot({ path: OUT + 'small_step.png' });
    ok('step: no page errors', !p.errs.length, p.errs.join(' | ')); await p.close(); }

  // colour: the colour menu of a block
  for (const mob of [false, true]) {
    const tag = mob ? 'phone' : 'computer', p = await page('ar', mob);
    await p.evaluate(() => document.querySelector('[data-ex="2"]').click()); await sleep(1200);
    if (mob) await codeTab(p); await sleep(300);
    const blk = ".blk[data-path='0.0']";
    await p.click(`${blk} [data-copen]`); await sleep(300);
    const open = await p.evaluate(blk => !!document.querySelector(blk + ' .swatches:not([hidden])'), blk);
    await p.screenshot({ path: OUT + `small_colour_${tag}.png` });
    await p.click(`${blk} button[data-c='red']`); await sleep(300);
    const st = await p.evaluate(blk => [document.querySelector(blk + ' .cbtn').textContent, document.querySelectorAll('.swatches:not([hidden])').length], blk);
    ok(`colour (${tag}): menu opens, «أحمر» chosen, menu closes`, open && st[0] === 'أحمر▾' && st[1] === 0, JSON.stringify([open, st]));
    ok(`colour (${tag}): no page errors`, !p.errs.length, p.errs.join(' | ')); await p.close();
  }

  // pen: thickness and line types
  { const prog = [{ t: 'pen', p: 'down', w: 4, s: 'dash' }, { t: 'color', c: 'red' }, { t: 'shape', shape: 'circ', size: 200 }, { t: 'pen', p: 'down', w: 6, s: 'dot' },
      { t: 'color', c: 'blue' }, { t: 'shape', shape: 'sq', size: 150 }, { t: 'pen', p: 'down', w: 3, s: 'solid' }, { t: 'fd', n: 120 }];
    const p = await page('ar', false, link(prog)); await sleep(800);
    await p.evaluate(() => document.getElementById('speed').value = 10); await p.click('#run'); await sleep(2500);
    await p.screenshot({ path: OUT + 'small_pen.png' });
    await p.evaluate(() => { document.querySelector('#codebox').open = true; document.querySelector("[data-code='logo']").click(); });
    const logo = await p.evaluate(() => document.getElementById('code').textContent);
    ok('pen: Logo has the dashed circle, PD and SETPENSIZE 6 with the «dotted» note',
      logo.includes('REPEAT 36 [FD 17.45 RT 10]') && /^PD$/m.test(logo) && logo.includes('SETPENSIZE 6   ; منقّط: لا يوجد أمر له في Logo، يظهر في الصفحة فقط'), logo.split('\n').slice(0, 6).join(' / '));
    await p.evaluate(() => document.querySelector("[data-code='py']").click()); await sleep(200);
    fs.writeFileSync(PY + 'pen_prog.py', await p.evaluate(() => document.getElementById('code').textContent));
    ok('pen: no page errors', !p.errs.length, p.errs.join(' | ')); await p.close(); }

  // add: the ＋ menu inside a nested loop
  for (const [lang, mob, tag] of [['ar', false, 'ar'], ['en', false, 'en'], ['ar', true, 'phone']]) {
    const p = await page(lang, mob);
    await p.evaluate(() => document.querySelector('[data-ex="6"]').click()); await sleep(1000);
    if (mob) await codeTab(p); await sleep(400);
    const before = await p.evaluate(() => document.querySelectorAll('.blk').length);
    const add = ".blk[data-path='0.1'] > .body > .add";
    await p.evaluate(add => document.querySelector(add + ' > .addbtn').scrollIntoView({ block: 'center' }), add);
    await p.click(add + ' > .addbtn'); await sleep(400);
    await p.screenshot({ path: OUT + `small_add_${tag}.png` });
    await p.click(add + " > .addmenu [data-add='fd']"); await sleep(400);
    const after = await p.evaluate(() => [document.querySelectorAll('.blk').length, document.querySelectorAll('.addmenu:not([hidden])').length, document.querySelector(".blk[data-path='0.1.2']")?.className]);
    ok(`add (${tag}): 7 -> 8 blocks, menu closed, «forward» at 0.1.2`, before === 7 && after[0] === 8 && after[1] === 0 && after[2] === 'blk fd', JSON.stringify([before, after]));
    ok(`add (${tag}): no page errors`, !p.errs.length, p.errs.join(' | ')); await p.close();
  }
  await b.close();
  console.log(R.join('\n')); console.log(R.filter(x => x.startsWith('PASS')).length, 'pass /', R.length);
  if (R.some(x => x.startsWith('FAIL'))) process.exit(1);
})().catch(e => { console.log(R.join('\n')); console.error('CRASH', e); process.exit(1); });
