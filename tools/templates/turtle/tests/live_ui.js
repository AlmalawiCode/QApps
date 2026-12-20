// UI test of the live runner (time and endless loops, owner chose 1-A 2-A 3-A 4-A, 18 Dec 2026), each with an expected result:
//   clock   — the clock example runs live, the button shows ⏹, the second hand moves between two pictures 1.1 s apart
//   stop    — ⏹ stops it: the drawing stays still, the page answers at once
//   timer   — a 1-second timer: 3 ticks take 3 s ± 15 %
//   while   — the «طالما» spiral ends by itself (38 lines); the pair with 300: «طالما» 0 lines (and says why), «نفّذ» 1 line
//   guard   — a «طالما» whose question never changes stops after 10,000 laps with the message
//   limit   — «دائمًا» with no wait stops at the line limit, and the page never freezes (a 100 ms timer is never late by 200 ms)
//   step    — step by step through a wait (no real wait), lap numbers of an endless loop, ⏩ goes on live
//   share   — the clock as a share link: same blocks and Python; a bad link is cleaned
//   pages   — AR, EN and phone 390×844 with no page errors; screenshots in out/ (live_*.png); Python saved to out/py/
// Exit 1 if anything fails.
const { URL0, OUT, sleep, launch, link } = require('./lib');
const fs = require('fs');
const R = []; const ok = (name, cond, info = '') => R.push((cond ? 'PASS ' : 'FAIL ') + name + (info ? ' — ' + String(info).slice(0, 240) : ''));
const PY = OUT + 'py/'; fs.mkdirSync(PY, { recursive: true });
const CLOCK = 47, SPIRAL = 48, WHILE300 = 49, DO300 = 50, FULL = 51, SLOW = 43;
(async () => {
  const b = await launch();
  const page = async (lang, mob, hash = '') => {
    const p = await b.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') p.errs.push('console: ' + m.text()); });
    await p.setViewport(mob ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1400, height: 1000 });
    await p.goto(`${URL0}?lang=${lang}${hash}`, { waitUntil: 'networkidle0' }); return p;
  };
  const speed = (p, v) => p.evaluate(v => { const s = document.getElementById('speed'); s.value = v; s.dispatchEvent(new Event('input')); }, v);
  // pick / restart remember the job before, so the waits below look only at the NEW run (start() makes it 30 ms later)
  const pick = (p, i) => p.evaluate(i => { window.__old = job; document.querySelector(`[data-ex="${i}"]`).click(); }, i);
  const runText = p => p.$eval('#run', x => x.textContent);
  const info = p => p.$eval('#info', x => { const c = x.cloneNode(true); c.querySelectorAll('.errgo').forEach(b => b.remove()); return c.textContent.trimStart(); });   // (without «📍 أرني السطر»)
  const inkURL = p => p.evaluate(() => document.getElementById('ink').toDataURL());
  const waitFor = async (p, f, ms = 8000, arg) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(f, arg)) return true; await sleep(40); } return false; };
  const firstWait = p => waitFor(p, () => !!(job && job !== window.__old && job.live && job.pend && job.pend.until));
  const ended = p => waitFor(p, () => !!(job && job !== window.__old && job.ended), 20000);
  const restart = p => p.evaluate(() => { window.__old = job; start(); });   // a link page starts by itself; start() draws it again from the beginning
  // the times (ms) at which the machine reaches its first n waits (gives up after 15 s)
  // ts[k] = when the new run's machine reached its k-th wait (gives up after 15 s)
  const waitTimes = (p, n) => p.evaluate(n => new Promise(res => { const ts = [], t0 = performance.now();
    const look = () => { const j = job; if (j && j !== window.__old && j.live && j.M.waits && ts[j.M.waits] == null) ts[j.M.waits] = performance.now();
      if (ts[n] == null && performance.now() - t0 < 15000) requestAnimationFrame(look); else res(ts); }; look(); }), n);
  const code = (p, k) => p.evaluate(k => { document.querySelector(`[data-code="${k}"]`).click(); return document.getElementById('code').textContent; }, k);
  const canvasShot = async (p, f) => p.screenshot({ path: OUT + f, clip: await p.$eval('#canvases', c => { const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }) });
  // how late a 100 ms timer fires while the page works: the page must keep answering
  const lateness = (p, ms) => p.evaluate(ms => new Promise(res => { let worst = 0, last = performance.now(); const end = last + ms;
    const tick = () => { const now = performance.now(); worst = Math.max(worst, now - last - 100); last = now; if (now < end) setTimeout(tick, 100); else res(Math.round(worst)); }; setTimeout(tick, 100); }), ms);

  // clock: runs live, ⏹, the hand moves
  { const p = await page('ar', false); await speed(p, 10);
    await pick(p, CLOCK); ok('clock: first tick drawn, a real wait started', await firstWait(p));
    ok('clock: the button shows «⏹ أوقف»', /⏹\s*أوقف/.test(await runText(p)), await runText(p));
    const fits = await p.evaluate(() => { const f = job.fit, r = 156 * f.k; return [f.k, f.ox, f.oy, Math.round(r)]; });
    ok('clock: fixed scale, start in the middle, radius 156 fits with a margin', fits[1] === 500 && fits[2] === 500 && fits[3] <= 420, JSON.stringify(fits));
    const a = await inkURL(p); await canvasShot(p, 'live_clock_ar_1.png'); await sleep(1100);
    const c = await inkURL(p); await canvasShot(p, 'live_clock_ar_2.png');
    ok('clock: the hand moved between two pictures 1.1 s apart', a !== c);
    await p.screenshot({ path: OUT + 'live_clock_ar_desktop.png' });
    // stop
    await p.click('#run'); await sleep(100);
    const st = await p.evaluate(() => [job.ended, document.getElementById('run').textContent]);
    const s1 = await inkURL(p); const late = await lateness(p, 1300); const s2 = await inkURL(p);
    ok('stop: ⏹ ends the run, the drawing stays still, the button says «ارسم من جديد»', st[0] && /من جديد/.test(st[1]) && s1 === s2, JSON.stringify(st));
    ok('stop: the page answers at once (timer late by < 200 ms)', late < 200, late + ' ms');
    ok('stop: info line', /توقّف البرنامج/.test(await info(p)), await info(p));
    // tap a line after the stop
    await p.evaluate(() => { const r = document.getElementById('canvases').getBoundingClientRect(), s = job.segs.filter(s => s[4]).pop(), f = job.fit;
      const x = r.left + (f.ox + f.k * (s[0] + s[2]) / 2) * r.width / 1000, y = r.top + (f.oy + f.k * (s[1] + s[3]) / 2) * r.height / 1000;
      document.getElementById('canvases').dispatchEvent(new MouseEvent('click', { clientX: x, clientY: y, bubbles: true })); });
    ok('stop: tapping the hand names its command', /(تقدّم|ارجع) 120/.test(await info(p)), await info(p));
    // Python of the clock
    await p.evaluate(() => { document.querySelector('#codebox').open = true; });
    const py = await code(p, 'py'); fs.writeFileSync(PY + 'live_clock.py', py);
    // (19 Dec 2026: the clock no longer clears the paper; the eraser pen wipes the old hand: the screen's own colour)
    ok('clock Python: import time, while True, eraser = bgcolor(), tm_sec * 6, time.sleep(1)', /^import time$/m.test(py) && /^while True:/m.test(py) && /t\.pencolor\(t\.getscreen\(\)\.bgcolor\(\)\)/.test(py) && !/clear_paper\(\)/.test(py) && /time\.localtime\(\)\.tm_sec \* 6/.test(py) && /^    time\.sleep\(1\)$/m.test(py), py.split('\n').slice(-6).join(' / '));
    const lg = await code(p, 'logo');
    ok('clock Logo: the clock note, FOREVER, SETPENCOLOR BACKGROUND, WAIT 60, SECOND', /^; لا يوجد في Logo أمر قياسي للوقت/.test(lg) && /^FOREVER \[/m.test(lg) && /^  SETPENCOLOR BACKGROUND$/m.test(lg) && !/^  CS$/m.test(lg) && /^  WAIT 60$/m.test(lg) && /SECOND \* 6/.test(lg), lg.split('\n').slice(0, 3).join(' / '));
    await code(p, 'py'); await p.evaluate(() => document.getElementById('codebox').scrollIntoView()); await sleep(150);
    await (await p.$('#codebox')).screenshot({ path: OUT + 'live_python_clock.png' });
    ok('clock: no page errors', !p.errs.length, p.errs.join(' | ')); await p.close(); }

  // timer timing: 3 ticks of 1 s
  { const prog = [{ t: 'loop', lp: 'timer', sec: 1, body: [{ t: 'clear' }, { t: 'fd', n: 100 }, { t: 'turn', dir: 'r', deg: 30 }] }];
    const p = await page('ar', false, link(prog)); await speed(p, 10); await restart(p);
    const times = await waitTimes(p, 4);
    const span = times[4] - times[1];
    ok('timer: 3 ticks take 3 s ± 15 %', span > 2550 && span < 3450, Math.round(span) + ' ms');
    await p.click('#run'); ok('timer: no page errors', !p.errs.length, p.errs.join(' | ')); await p.close(); }

  // timer at a slow speed: the wait is still real seconds (speed changes only the drawing)
  { const prog = [{ t: 'loop', lp: 'timer', sec: 0.5, body: [{ t: 'turn', dir: 'r', deg: 30 }] }];
    const p = await page('en', false, link(prog)); await speed(p, 1); await restart(p);
    const times = await waitTimes(p, 3);
    const span = times[3] - times[1];
    ok('timer at speed 1: 2 ticks of 0.5 s take 1 s ± 15 %', span > 850 && span < 1150, Math.round(span) + ' ms');
    await p.click('#run'); await p.close(); }

  // while: the spiral ends by itself; the pair
  { const p = await page('ar', false); await speed(p, 10);
    await pick(p, SPIRAL); const e = await ended(p);
    const r = await p.evaluate(() => [job.segs.length, job.M.inked, document.getElementById('run').textContent]);
    ok('while: the spiral ends by itself (38 lines, «ارسم من جديد»)', e && r[0] === 38 && /من جديد/.test(r[2]), JSON.stringify(r));
    await p.click('#exOpen'); await sleep(200);
    await p.evaluate(() => [...document.querySelectorAll('.exsec')].find(x => /الوقت/.test(x.textContent)).scrollIntoView()); await sleep(200);
    await p.screenshot({ path: OUT + 'live_examples_section.png' }); await p.click('#exClose'); await sleep(100);
    await pick(p, WHILE300); await ended(p);
    const w = await p.evaluate(() => [job.M.inked, document.getElementById('info').textContent]);
    ok('while vs do-while: «طالما» with 300 draws 0 lines and says why', w[0] === 0 && w[1] === '«كرّر طالما» لم يدخل ولا مرة: سأل أولًا، والطول (300) ليس أصغر من 200.', JSON.stringify(w));
    const wb = await p.$('#prog .blk.loop.while'); await wb.screenshot({ path: OUT + 'live_while_block.png' });
    await pick(p, DO300); await ended(p);
    const d = await p.evaluate(() => [job.M.inked, document.getElementById('info').textContent, document.querySelector('#prog .blk.loop.do > .ft.ask') && document.querySelector('#prog .blk.loop.do > .ft.ask').innerText]);
    ok('while vs do-while: «نفّذ» with 300 draws 1 line', d[0] === 1 && /عمل مرة واحدة/.test(d[1]), JSON.stringify(d));
    ok('do-while: the question is in the foot bar', /ثم كرّر طالما/.test(d[2] || '') && !!(await p.$('#prog .blk.loop.do > .ft.ask select[data-k="on"]')), d[2]);
    await (await p.$('#prog .blk.loop.do')).screenshot({ path: OUT + 'live_dowhile_block.png' });
    const py = await code(p, 'py');
    ok('do-while Python: while True … if not (size < 200): break', /^while True:   # «نفّذ ثم كرّر طالما»/m.test(py) && /^    if not \(size < 200\): break$/m.test(py), py.split('\n').slice(-6).join(' / '));
    const lg = await code(p, 'logo');
    ok('do-while Logo: DO.WHILE [ … ] [:size < 200]', /^DO\.WHILE \[/m.test(lg) && /^\] \[:size < 200\]$/m.test(lg), lg.replace(/\n/g, ' / '));
    await pick(p, SPIRAL); await ended(p);
    ok('while Logo: WHILE [:size < 200] [', /^WHILE \[:size < 200\] \[$/m.test(await code(p, 'logo')));
    ok('while/do: no page errors', !p.errs.length, p.errs.join(' | ')); await p.close(); }

  // guard: 10,000 laps with no wait
  { const prog = { p: [{ t: 'asg', v: 'v1', a: 0, op: null, b: 1 }, { t: 'loop', lp: 'while', k: 'lt', n: 10, lv: 0, on: '$v1', body: [{ t: 'turn', dir: 'r', deg: 1 }] }], v: [{ id: 'v1', name: 'العدد', code: 'count' }] };
    for (const lang of ['ar', 'en']) {
      const p = await page(lang, false, link(prog)); await speed(p, 10);
      const t0 = Date.now(); await restart(p); const e = await ended(p);
      const msg = await info(p);
      ok(`guard (${lang}): the 10,000-lap message`, e && msg === (lang === 'ar' ? 'هذا التكرار لم ينتهِ بعد 10,000 لفّة: هل يتغيّر شيء داخله؟' : 'This loop has not ended after 10,000 laps: does anything change inside it?'), `${msg} (${Date.now() - t0} ms)`);
      await p.close();
    } }

  // limit: «دائمًا» with no wait and no clear
  { const prog = [{ t: 'loop', lp: 'forever', body: [{ t: 'fd', n: 3 }, { t: 'turn', dir: 'r', deg: 7 }] }];
    const p = await page('ar', false, link(prog)); await speed(p, 10);
    const t0 = Date.now(); await restart(p);
    const late = await lateness(p, 2500);
    const e = await ended(p); const r = await p.evaluate(() => [job.segs.length, job.M.over, document.getElementById('info').textContent]);
    ok('limit: «دائمًا» with no wait stops at LIMITS.segments with the message', e && r[0] === 250000 && r[1] && /أكبر من الحدّ المسموح/.test(r[2]), JSON.stringify(r) + ` (${Date.now() - t0} ms)`);
    ok('limit: the page never froze (100 ms timer late by < 200 ms)', late < 200, late + ' ms');
    // the same at speed 6: the page answers, ⏹ stops it
    await speed(p, 6); await p.click('#run'); await sleep(300);
    const late6 = await lateness(p, 1500); await p.click('#run'); await sleep(100);
    ok('limit at speed 6: answers (< 200 ms late), ⏹ stops it', late6 < 200 && await p.evaluate(() => job.ended), late6 + ' ms');
    // forever + clear with no wait: endless, never freezes
    await p.goto('about:blank'); await p.goto(URL0 + '?lang=ar' + link([{ t: 'loop', lp: 'forever', body: [{ t: 'clear' }, { t: 'shape', shape: 'sq', size: 100 }, { t: 'turn', dir: 'r', deg: 3 }] }]), { waitUntil: 'networkidle0' });
    await speed(p, 10); await restart(p); const late2 = await lateness(p, 1500);
    const r2 = await p.evaluate(() => [job.ended, job.segs.length, job.M.notes > 1000]);
    ok('forever + clear, no wait: keeps running, memory freed (≤ 4 lines kept), page answers', !r2[0] && r2[1] <= 4 && r2[2] && late2 < 200, JSON.stringify(r2) + ' late ' + late2 + ' ms');
    await p.click('#run'); ok('limit: no page errors', !p.errs.length, p.errs.join(' | ')); await p.close(); }

  // step by step
  { const p = await page('ar', false); await speed(p, 10);
    await pick(p, SLOW); await firstWait(p);
    await p.click('#step'); await sleep(300);
    let chip = '', n = 0;
    for (; n < 30; n++) { chip = await p.$eval('#stepChip', x => x.innerText); if (/تنتظر السلحفاة/.test(chip)) break; await p.click('#stepNext'); await sleep(20); }
    ok('step: «انتظر» is a step: «تنتظر السلحفاة 0.5 ثانية»', /^تنتظر السلحفاة 0.5 ثانية/.test(chip.trim()) && /لا تنتظر حقًّا/.test(chip), chip);
    const t0 = Date.now(); await p.click('#stepNext'); await sleep(20); const chip2 = await p.$eval('#stepChip', x => x.innerText);
    ok('step: the next step comes at once (no real wait)', Date.now() - t0 < 400 && chip2 !== chip, chip2);
    await (await p.$('.stagecard')).screenshot({ path: OUT + 'live_step_wait.png' });
    await p.evaluate(() => document.getElementById('stepExit').click());
    // the clock: laps of the endless timer are numbered; ⏩ goes on live
    // (the clock examples no longer clear the paper (19 Dec 2026): this small program keeps the old shape — a timer whose
    // lap clears the paper and repeats 60 marks — to test the lap numbers and «امسح الورقة» in step by step)
    await p.goto('about:blank'); await p.goto(URL0 + '?lang=ar' + link([{ t: 'loop', lp: 'timer', sec: 1, body: [{ t: 'clear' }, { t: 'repeat', n: 60, body: [{ t: 'turn', dir: 'r', deg: 6 }, { t: 'fd', n: 10 }, { t: 'bk', n: 10 }] }] }]), { waitUntil: 'networkidle0' });
    await firstWait(p);
    await p.click('#step'); await sleep(300);
    const first = await p.evaluate(() => [document.getElementById('stepChip').innerText, document.getElementById('stepLoops').textContent]);
    ok('step: the timer lap is numbered «اللفة 1» (no «من»)', /بداية اللفة 1/.test(first[0]) && first[1] === 'اللفة 1', JSON.stringify(first));
    for (let i = 0; i < 4; i++) { await p.click('#stepNext'); await sleep(20); }
    const inner = await p.$eval('#stepLoops', x => x.textContent);
    ok('step: inside the clock: «الخارجية 1 · الداخلية 1 من 60»', inner === 'الخارجية 1 · الداخلية 1 من 60', inner);
    await p.click('#stepRest'); await sleep(300);
    const rest = await p.evaluate(() => [job.live, job.ended, document.getElementById('run').textContent, document.getElementById('stepbar').hidden]);
    ok('step: ⏩ goes on live (⏹ shown, step bar closed)', rest[0] && !rest[1] && /أوقف/.test(rest[2]) && rest[3], JSON.stringify(rest));
    ok('step: live again after ⏩ (a real wait starts)', await firstWait(p));
    await p.click('#run');
    // «امسح الورقة» in step by step: the paper is cleared, going back draws the old lap again
    await p.goto('about:blank'); await p.goto(URL0 + '?lang=ar' + link([{ t: 'loop', lp: 'timer', sec: 0.2, body: [{ t: 'clear' }, { t: 'shape', shape: 'sq', size: 140 }, { t: 'turn', dir: 'r', deg: 10 }] }]), { waitUntil: 'networkidle0' });
    await firstWait(p); await p.click('#run');
    await p.click('#step'); await sleep(200);
    for (n = 0; n < 30; n++) { if (await p.evaluate(() => /clear/.test(document.getElementById('stepChip').className) && job.c0 > 0)) break; await p.click('#stepNext'); await sleep(20); }
    const clr = await p.evaluate(() => [document.getElementById('stepChip').innerText, job.c0, job.done]);
    ok('step: «امسح الورقة» step, the paper starts again after it', /^امسح الورقة/.test(clr[0]) && clr[1] > 0 && clr[1] === clr[2], JSON.stringify(clr));
    await p.evaluate(() => document.getElementById('stepExit').click());
    ok('step: no page errors', !p.errs.length, p.errs.join(' | ')); await p.close(); }

  // share links
  { const p = await page('ar', false); await pick(p, CLOCK); await firstWait(p); await p.click('#run');
    const hash = await p.evaluate(() => location.hash), py = await code(p, 'py'), blocks = await p.$eval('#prog', x => x.innerText);
    const q = await page('ar', false, hash); await speed(q, 10); await firstWait(q);
    ok('share: the clock link opens the same blocks and Python, and runs', (await code(q, 'py')) === py && (await q.$eval('#prog', x => x.innerText)) === blocks && await q.evaluate(() => job.live), hash.slice(0, 40));
    await q.click('#run'); await q.close();
    const bad = { p: [{ t: 'loop', lp: 'timer', sec: 1e9, body: [{ t: 'wait', sec: -5 }, { t: 'wait', sec: 'x' }, { t: 'loop', lp: 'evil', body: [] }, { t: 'fd', n: '$@sec' }, { t: 'fd', n: '$@nope' },
      { t: 'loop', lp: 'while', k: 'lt', n: 5, on: '$v9', body: [] }, { t: 'loop', lp: 'do', k: 'gt', n: 5, on: '$@min', body: [{ t: 'loop', lp: 'forever', body: [{ t: 'loop', lp: 'forever', body: [{ t: 'loop', lp: 'forever', body: [{ t: 'loop', lp: 'forever', body: [{ t: 'clear' }] }] }] }] }] }] }], v: [] };   // 6 loops: the 6th is dropped (5 allowed since 19 Dec 2026; it was 3 in a link)
    const s = await page('ar', false, link(bad)); await sleep(300);
    const got = await s.evaluate(() => JSON.stringify(prog));
    const want = JSON.stringify([{ t: 'loop', lp: 'timer', sec: 60, body: [{ t: 'wait', sec: 0.1 }, { t: 'wait', sec: 1 }, { t: 'fd', n: '$@sec' }, { t: 'fd', n: 50 },
      { t: 'loop', lp: 'do', k: 'gt', n: 5, lv: 0, on: '$@min', body: [{ t: 'loop', lp: 'forever', body: [{ t: 'loop', lp: 'forever', body: [{ t: 'loop', lp: 'forever', body: [] }] }] }] }] }]);
    ok('share: a bad link is cleaned (seconds 0.1–60, unknown kinds and variables dropped, a 6th loop dropped)', got === want, got);
    await s.evaluate(() => liveStop(true));
    ok('share: no page errors', !p.errs.length && !s.errs.length, p.errs.concat(s.errs).join(' | ')); await p.close(); await s.close(); }

  // the editor: ＋ menu, switching a loop's kind, clock values in the menus
  { const p = await page('ar', false); await p.click('#blank'); await sleep(100);
    await p.click('#prog > .add [data-open]'); await sleep(100);
    const items = await p.$$eval('#prog > .add .addmenu [data-add]', x => x.map(b => b.dataset.add));
    ok('＋ menu: the new kinds are there', ['repeat', 'forever', 'timer', 'while', 'do', 'wait', 'clear'].every(k => items.includes(k)), items.join(','));
    await (await p.$('.panel')).screenshot({ path: OUT + 'live_add_menu_ar.png' });
    await p.click('#prog > .add [data-add="timer"]'); await sleep(100);
    ok('timer added: «⏱ كل [1] ثانية، كرّر»', /⏱ كل/.test(await p.$eval('#prog .blk.loop.timer > .hd', x => x.innerText)) && (await p.$eval('#prog .blk.loop.timer input[data-k="sec"]', i => i.value)) === '1');
    // the number window (owner chose 3-A, 19 Dec 2026): touch the number, then − twice
    await p.click('#prog .blk.loop.timer input[data-k="sec"]'); await sleep(120);
    await p.click('#numpop button[data-step="-0.5"]'); await sleep(80);
    await p.click('#numpop button[data-step="-0.5"]'); await sleep(80);
    await p.keyboard.press('Escape'); await sleep(60);
    ok('timer seconds: − twice from 1 gives 0.1 (lowest), one decimal', (await p.$eval('#prog .blk.loop.timer input[data-k="sec"]', i => i.value)) === '0.1');
    // the number box of «تقدّم» inside offers the real-time values
    await p.click('#prog .blk.loop.timer > .body > .add [data-open]'); await p.click('#prog .blk.loop.timer > .body > .add [data-add="fd"]'); await sleep(80);
    await p.click('#prog .blk.loop.timer .blk.fd .vbtn'); await sleep(80);
    const vm = await p.$$eval('#prog .blk.loop.timer .blk.fd .vmenu button', x => x.map(b => b.textContent));
    ok('number ▾ offers «🕒 الثانية الآن / الدقيقة الآن / الساعة الآن»', vm.join('|') === 'رقم|🕒 الثانية الآن|🕒 الدقيقة الآن|🕒 الساعة الآن|🎲 عدد عشوائي', vm.join('|'));   // + 🎲 (20 Dec 2026)
    await p.click('#prog .blk.loop.timer .blk.fd .vmenu [data-vset="$@sec"]'); await sleep(80);
    ok('«تقدّم الثانية الآن»: a time-coloured pill', await p.$eval('#prog .blk.fd .vpill.clk', x => /الثانية الآن/.test(x.textContent)));
    // switch the timer to «طالما»: no variable yet → the «متغيّر جديد» window
    await p.click('#prog .blk.loop.timer .lbtn'); await sleep(80);
    const kinds = await p.$$eval('#prog .blk.loop .lmenu button', x => x.map(b => b.textContent));
    ok('the «كرّر ▾» list has the 5 loop kinds', kinds.length === 5, kinds.join('|'));
    await (await p.$('.panel')).screenshot({ path: OUT + 'live_loop_switch.png' });
    await p.click('#prog .blk.loop .lmenu [data-lset="while"]'); await sleep(150);
    const dlg = await p.$eval('#varDlg', d => d.open);
    if (dlg) { await p.type('#varName', 'العدد'); await p.click('#varOk'); await sleep(150); }
    const st = await p.evaluate(() => JSON.stringify(prog));
    ok('switch to «طالما»: asks for a variable, adds «العدد = 0» before and «العدد = العدد + 1» inside, keeps the body', dlg &&
      st === JSON.stringify([{ t: 'asg', v: 'v1', x: [0] }, { t: 'loop', lp: 'while', k: 'lt', n: 10, lv: 0, on: '$v1', body: [{ t: 'fd', n: '$@sec' }, { t: 'asg', v: 'v1', x: ['$v1', '+', 1] }] }]), st);
    const subj = await p.$$eval('#prog .blk.loop.while select[data-k="on"] option', x => x.map(o => o.textContent));
    ok('«طالما» asks about every variable and the real-time values', subj.join('|') === 'العدد|🕒 الثانية الآن|🕒 الدقيقة الآن|🕒 الساعة الآن', subj.join('|'));
    await p.click('#run'); await ended(p);
    ok('built program: «طالما العدد أصغر من 10» runs 10 laps and ends', await p.evaluate(() => job.ended && job.M.env.v1 === 10), await info(p));
    // switch it to do-while: the question moves to the foot
    await p.click('#prog .blk.loop.while .lbtn'); await p.click('#prog .blk.loop .lmenu [data-lset="do"]'); await sleep(100);
    ok('switch to «نفّذ»: the same question, now in the foot', await p.$eval('#prog .blk.loop.do > .ft.ask select[data-k="on"]', s => s.value === '$v1'));
    // English
    await p.click('#lang'); await sleep(200);
    ok('English: «Do» … «then repeat while»', /then repeat while/.test(await p.$eval('#prog .blk.loop.do > .ft.ask', x => x.innerText)));
    await p.click('#lang'); await sleep(100);
    ok('editor: no page errors', !p.errs.length, p.errs.join(' | ')); await p.close(); }

  // English and phone: the clock, the full clock
  { const p = await page('en', false); await speed(p, 10); await pick(p, FULL); await firstWait(p);
    ok('EN: the full clock runs, «⏹ Stop»', /Stop/.test(await runText(p)), await runText(p));
    await canvasShot(p, 'live_fullclock_en.png');
    const py = await code(p, 'py'); fs.writeFileSync(PY + 'live_fullclock_en.py', py);
    ok('EN: no page errors', !p.errs.length, p.errs.join(' | ')); await p.click('#run'); await p.close(); }
  { const p = await page('ar', true);
    await p.evaluate(() => document.querySelector('[data-tab="ex"]').click()); await sleep(150);
    await p.evaluate(() => [...document.querySelectorAll('.exsec')].find(x => /الوقت/.test(x.textContent)).scrollIntoView()); await sleep(200);
    await p.screenshot({ path: OUT + 'live_phone_examples.png' });
    await pick(p, CLOCK); await sleep(300); await speed(p, 10); await firstWait(p); await sleep(200);
    await p.screenshot({ path: OUT + 'live_clock_ar_phone.png' });
    const box = await p.$eval('#canvases', c => { const r = c.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), Math.round(r.left), Math.round(r.right)]; });
    ok('phone: the paper fits the screen (390 wide)', box[2] >= 0 && box[3] <= 390, JSON.stringify(box));
    await p.evaluate(() => document.querySelector('[data-tab="code"]').click()); await sleep(200);
    await p.screenshot({ path: OUT + 'live_phone_code.png' });
    // a long row (e.g. «القلم … السُمك … النوع …») stays one row and the program scrolls sideways inside its panel
    // (owner chose 8-A, 19 Dec 2026); the page itself never scrolls sideways
    const over = await p.evaluate(() => ({ page: document.documentElement.scrollWidth <= innerWidth + 1, inPanel: !!document.getElementById('prog').closest('.panel') }));
    ok('phone: the page itself never scrolls sideways (a wide program scrolls inside its panel)', over.page && over.inPanel, JSON.stringify(over));
    await p.evaluate(() => document.querySelector('[data-tab="draw"]').click()); await sleep(200);
    await p.evaluate(() => document.getElementById('run').click()); await sleep(100);
    ok('phone: ⏹ stops it', await p.evaluate(() => job.ended));
    ok('phone: no page errors', !p.errs.length, p.errs.join(' | ')); await p.close(); }
  await b.close();
  console.log(R.join('\n')); console.log(R.filter(x => x.startsWith('PASS')).length, 'pass /', R.length);
  if (R.some(x => x.startsWith('FAIL'))) process.exit(1);
})().catch(e => { console.log(R.join('\n')); console.error('CRASH', e); process.exit(1); });
