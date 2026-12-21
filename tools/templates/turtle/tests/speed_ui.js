// The speed button and its panel of numbers (owner, 21 Dec 2026: the short slider was hard under a finger), each with an expected result:
//   touch   — phone, upright tablet, tablet on its side: the bar slider is hidden; the button shows the number 6
//   open    — a tap on the button opens the panel, whole inside the screen, the current number coloured
//   number  — a tap on a number sets the speed (#speed, the value the drawing reads), updates the button, closes the panel
//   slider  — the long slider in the panel sets the same value; the numbers follow it
//   outside — a tap outside closes the panel and changes nothing
//   bar     — the tools bar does not grow wider than the screen
//   pc      — the computer keeps the slider on the bar, and has the button too; both show the same value
// Exit 1 if anything fails.
const { URL0, OUT, sleep, launch } = require('./lib');
const R = []; const ok = (name, cond, info = '') => R.push((cond ? 'PASS ' : 'FAIL ') + name + (info ? ' — ' + String(info).slice(0, 220) : ''));
const vis = (p, s) => p.$eval(s, e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; });
const st = p => p.evaluate(() => { const pn = document.getElementById('sppanel'), r = pn.getBoundingClientRect(), on = pn.querySelector('.spgrid .on');
  return { speed: +document.getElementById('speed').value, btn: document.getElementById('spn').textContent, open: !pn.hidden, on: on ? on.textContent : '', s2: +document.getElementById('speed2').value,
    inside: pn.hidden || (r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight), bw: pn.hidden ? 0 : Math.round(pn.querySelector('.spgrid button').getBoundingClientRect().width) }; });
(async () => {
  const b = await launch();
  for (const [name, w, h, touch] of [['phone', 390, 844, true], ['tablet upright', 820, 1180, true], ['tablet on its side', 1180, 820, true], ['pc', 1366, 768, false]]) {
    const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch, deviceScaleFactor: touch ? 2 : 1 });
    await p.goto(URL0 + '?lang=ar', { waitUntil: 'networkidle0' }); await sleep(900);
    const hit = async sel => { const r = await p.$eval(sel, e => { const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; });
      if (touch) await p.touchscreen.tap(r.x, r.y); else await p.mouse.click(r.x, r.y); await sleep(200); };
    const slider = await vis(p, '#speed'), button = await vis(p, '#spbtn'); let s = await st(p);
    if (touch) ok(name + ': the bar slider is hidden, the button shows 6', !slider && button && s.btn === '6' && s.speed === 6, JSON.stringify({ slider, button, ...s }));
    else ok(name + ': the slider stays on the bar, and the button shows 6', slider && button && s.btn === '6', JSON.stringify({ slider, button, ...s }));
    await hit('#spbtn'); s = await st(p);
    ok(name + ': the button opens the panel, inside the screen, 6 coloured, numbers at least 44 px wide', s.open && s.inside && s.on === '6' && s.bw >= 44, JSON.stringify(s));
    await p.screenshot({ path: OUT + 'speed_' + name.replace(/ /g, '_') + '.png' });
    await hit('#sppanel [data-sp="3"]'); s = await st(p);
    ok(name + ': a number sets the speed, updates the button, closes the panel', s.speed === 3 && s.btn === '3' && !s.open, JSON.stringify(s));
    await hit('#spbtn'); await p.evaluate(() => { const e = document.getElementById('speed2'); e.value = 9; e.dispatchEvent(new Event('input', { bubbles: true })); }); s = await st(p);
    ok(name + ': the long slider sets the same value and the numbers follow', s.speed === 9 && s.btn === '9' && s.on === '9' && s.open, JSON.stringify(s));
    if (touch) await p.touchscreen.tap(w / 2, 60); else await p.mouse.click(w / 2, 300); await sleep(200); s = await st(p);
    ok(name + ': a tap outside closes the panel and changes nothing', !s.open && s.speed === 9, JSON.stringify(s));
    if (!touch) { await p.evaluate(() => { const e = document.getElementById('speed'); e.value = 2; e.dispatchEvent(new Event('input', { bubbles: true })); }); s = await st(p);
      ok(name + ': the bar slider and the button show the same value', s.btn === '2' && s.s2 === 2, JSON.stringify(s)); }
    const bar = await p.$eval('.tools', e => ({ sw: e.scrollWidth, cw: e.clientWidth, over: document.documentElement.scrollWidth - innerWidth }));
    ok(name + ': the tools bar is not wider than its place', bar.sw <= bar.cw + 1 && bar.over <= 0, JSON.stringify(bar));
    ok(name + ': no page errors', !errs.length, errs.join(' | ')); await p.close();
  }
  await b.close();
  console.log(R.join('\n')); console.log(R.filter(x => x.startsWith('PASS')).length, 'pass /', R.length);
  if (R.some(x => x.startsWith('FAIL'))) process.exit(1);
})().catch(e => { console.log(R.join('\n')); console.error('CRASH', e); process.exit(1); });
