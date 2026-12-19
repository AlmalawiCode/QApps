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
  const info = () => pg.$eval('#info', i => { const c = i.cloneNode(true); c.querySelectorAll('.errgo').forEach(b => b.remove()); return c.textContent.trimStart(); });   // (without «📍 أرني السطر»)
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
  ok('step text with ÷: «… ← 360 ÷ 7 ← الزاوية الآن 51.42857142857143» (as Python prints it, 2-A)', chip.replace(/\s+/g, ' ').trim() === 'الزاوية = 360 ÷ الأضلاع ← 360 ÷ 7 ← الزاوية الآن 51.42857142857143', chip);
  ok('panel shows the value as Python prints it', /الزاوية = 51\.42857142857143/.test(await vbox()), await vbox());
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
  // the «=» box (owner chose 1-A … 5-A, 19 Dec 2026): typed numbers and signs; a variable is CHOSEN, never typed
  const BX = sel => sel + ' .xbox';
  const toEnd = sel => pg.$eval(BX(sel), e => { e.focus(); const r = document.createRange(); r.selectNodeContents(e); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); });
  const clear = async sel => { await toEnd(sel); await pg.keyboard.down('Control'); await pg.keyboard.press('a'); await pg.keyboard.up('Control'); await pg.keyboard.press('Backspace'); };
  const menuOpen = () => pg.evaluate(() => { const m = document.getElementById('xvmenu'); return !!m && !m.hidden; });
  const menuItems = () => pg.$$eval('#xvmenu button', x => x.map(b => b.textContent).join('|'));
  const pick = async id => { await pg.click(`#xvmenu button[data-mv="${id}"]`); await sleep(40); };
  const boxState = sel => pg.$eval(BX(sel), e => ({ text: e.textContent, pieces: [...e.querySelectorAll('.vp')].map(p => p.dataset.pv).join(','), red: e.classList.contains('bad'),
    err: (e.closest('.blk').querySelector('.xerr') || {}).hidden === false ? e.closest('.blk').querySelector('.xerr').textContent : '' }));
  const blur = sel => pg.$eval(BX(sel), e => e.blur());
  ok('«العمر = 1» added: one box with «1», no menus', (await pg.$$('#prog .blk.asg')).length === 1 && (await pg.$eval(BX('#prog .blk.asg'), e => e.textContent)) === '1' &&
    (await pg.$$('#prog .blk.asg .xnum, #prog .blk.asg .xadd, #prog .blk.asg .vbtn')).length === 0);
  ok('panel shows «العمر = ؟» before a run', /العمر = ؟/.test(await vbox()), await vbox());
  // repeat 3 [ العمر = العمر + 1 ], forward العمر
  await pg.click('#prog > .add [data-open]'); await pg.click('#prog > .add [data-add="repeat"]'); await sleep(80);
  await pg.$eval('#prog .blk.repeat input[data-k="n"]', i => { i.value = 3; i.dispatchEvent(new Event('change', { bubbles: true })); });
  await pg.click('#prog .blk.repeat > .body > .add [data-open]'); await pg.click('#prog .blk.repeat > .body > .add [data-add="asg"]'); await sleep(80);
  ok('second «=» added without the dialog', !(await pg.$eval('#varDlg', d => d.open)) && (await pg.$$('#prog .blk.asg')).length === 2);
  const inner = '#prog .blk.repeat .blk.asg';
  await clear(inner);
  ok('the keys under the box show while it is in use', await pg.$eval(inner + ' .xkeys', k => getComputedStyle(k).display === 'flex') &&
    (await pg.$$eval(inner + ' .xkeys button', x => x.map(b => b.textContent).join('|'))) === 'العمر|+|−|×|÷|%|(|)|«نص»', await pg.$$eval(inner + ' .xkeys button', x => x.map(b => b.textContent).join('|')));
  ok('the keys are hidden when the box is not in use', await pg.$eval('#prog > .blk.asg .xkeys', k => getComputedStyle(k).display === 'none'));
  // 3) a letter typed outside «»: it is NOT written; the list opens, with a short reason
  await pg.keyboard.type('ع'); await sleep(60);
  ok('a typed letter is not written, the list opens with the reason', (await boxState(inner)).text === '' && await menuOpen() &&
    /الحروف لا تُكتب هنا/.test(await pg.$eval('#xvmenu', m => m.textContent)), JSON.stringify(await boxState(inner)));
  ok('the list: the variables, «نص», «＋ متغيّر جديد…»', (await menuItems()) === 'العمر|«نص»|＋ متغيّر جديد…', await menuItems());
  await pick('v1'); await pg.keyboard.type('+ 1'); await blur(inner);
  ok('chosen: the variable is one orange piece, then «+ 1» typed', (await boxState(inner)).pieces === 'v1' && /العمر\s*\+ 1/.test((await boxState(inner)).text) && !(await boxState(inner)).red, JSON.stringify(await boxState(inner)));
  await pg.keyboard.press('Escape');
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
  const hashKeep = await pg.evaluate(() => location.hash);
  // 1) right click in the box: the list opens where the mouse is
  const r0 = await pg.$eval(BX(inner), e => { const r = e.getBoundingClientRect(); return { x: r.left + 6, y: r.top + r.height / 2 }; });
  await pg.mouse.click(r0.x, r0.y, { button: 'right' }); await sleep(80);
  const mpos = await pg.$eval('#xvmenu', m => { const r = m.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width }; });
  ok('right click: the list opens next to the mouse', await menuOpen() && Math.abs(mpos.y - r0.y) < 80 && r0.x >= mpos.x - 10 && r0.x <= mpos.x + mpos.w + 10, JSON.stringify([r0, mpos]));
  await pg.screenshot({ path: D + 'asg_rightclick_ar.png', clip: await pg.$eval(inner, e => { const r = e.getBoundingClientRect(); return { x: r.x - 20, y: r.y - 10, width: r.width + 40, height: r.height + 230 }; }) });
  await pg.keyboard.press('Escape'); await sleep(40);
  ok('Escape closes the list', !(await menuOpen()));
  // Backspace removes a whole variable piece, never half a name
  await clear(inner); await pg.click(inner + ' .xkeys [data-xk-v="v1"]'); await sleep(40);
  ok('the variable key puts the piece in the box', (await boxState(inner)).pieces === 'v1');
  await pg.keyboard.press('Backspace'); await pg.keyboard.press('Backspace'); await sleep(40);
  ok('Backspace removes the whole piece', (await boxState(inner)).pieces === '' && !/[ء-ي]/.test((await boxState(inner)).text), JSON.stringify(await boxState(inner)));
  // keys only: (العمر + 2) × 3 ; then a decimal
  for (const k of ['(', 'v1', '+']) await pg.click(inner + (k === 'v1' ? ' .xkeys [data-xk-v="v1"]' : ` .xkeys [data-xk="${k}"]`));
  await pg.keyboard.type('2'); await pg.click(inner + ' .xkeys [data-xk=")"]'); await pg.click(inner + ' .xkeys [data-xk="×"]'); await pg.keyboard.type('3'); await blur(inner);
  ok('keys + digits: Python age = (age + 2) * 3', /^    age = \(age \+ 2\) \* 3$/m.test(await code('py')), (await code('py')).split('\n').slice(-4).join(' / '));
  await clear(inner); await pg.click(inner + ' .xkeys [data-xk-v="v1"]'); await pg.keyboard.type('+ 2.5'); await blur(inner);
  ok('typing 2.5 keeps 2.5 (Python)', /^    age = age \+ 2\.5$/m.test(await code('py')), (await code('py')).split('\n').slice(-4).join(' / '));
  // 4-A: while typing «age +» the red waits for a pause; «ارسم» then does not start, and says why
  await clear(inner); await pg.click(inner + ' .xkeys [data-xk-v="v1"]'); await pg.keyboard.type('+');
  const early = await boxState(inner); await sleep(1200); const late = await boxState(inner);
  ok('not red at once while typing; red after a short pause, with a kind message naming SyntaxError', !early.red && late.red && /بعد «\+» يجب أن يأتي رقم أو متغيّر/.test(late.err) && /SyntaxError/.test(late.err), JSON.stringify([early, late]));
  await pg.click('#run'); for (let i = 0; i < 60 && !(await info()); i++) await sleep(50);
  ok('«ارسم» with that line: nothing runs, the message names the line', /لم يبدأ البرنامج/.test(await info()) && /SyntaxError/.test(await info()) && (await inkCount()) === 0, await info());
  await pg.screenshot({ path: D + 'asg_syntax_err_ar.png' });
  await toEnd(inner); await pg.keyboard.type(' 1'); await sleep(60);
  ok('fixed: the red goes at once', !(await boxState(inner)).red && (await boxState(inner)).err === '');
  // brackets typed by hand, and their mistakes
  await clear(inner); await pg.keyboard.type('(2 + 3) × 4'); await blur(inner);
  ok('typed brackets: Python age = (2 + 3) * 4', /^    age = \(2 \+ 3\) \* 4$/m.test(await code('py')), (await code('py')).split('\n').slice(-4).join(' / '));
  // the box reads RIGHT TO LEFT on the Arabic page, whatever the line starts with (owner, 19 Dec 2026): each sign typed later
  // stands further left on the screen, measured character by character; «6/2» typed without spaces gets them
  const order = sel => pg.$eval(BX(sel), e => {
    const xs = []; const w = n => n.childNodes.forEach(c => { if (c.nodeType === 3) { for (let i = 0; i < c.length; i++) { if (/\s/.test(c.nodeValue[i])) continue; const r = document.createRange(); r.setStart(c, i); r.setEnd(c, i + 1); const b = r.getBoundingClientRect(); xs.push([c.nodeValue[i], Math.round(b.left + b.width / 2)]); } } else if (c.dataset && c.dataset.pv) { const b = c.getBoundingClientRect(); xs.push(['[' + c.dataset.pv + ']', Math.round(b.left + b.width / 2)]); } else w(c); });
    w(e); return xs; });
  const rtlOk = xs => xs.length > 1 && xs.every((p, i) => !i || p[1] < xs[i - 1][1]);
  for (const t of ['2 + 3', '6/2', '(5 + 1) × 2', '12 - 4', '٣ × ٤']) {
    await clear(inner); await pg.keyboard.type(t); await blur(inner);
    const xs = await order(inner);
    if (t === '6/2') ok('«6/2» typed: the box shows «6 / 2», Python age = 6 / 2', (await pg.$eval(BX(inner), e => e.textContent.trim())) === '6 / 2' && /^    age = 6 \/ 2$/m.test(await code('py')), await pg.$eval(BX(inner), e => JSON.stringify(e.textContent)));
    ok(`right to left: «${t}» — each sign further left than the one before`, rtlOk(xs.reduce((o, p) => { const l = o[o.length - 1]; if (l && /[0-9٠-٩]/.test(l[0]) && /[0-9٠-٩]/.test(p[0])) return o; o.push(p); return o; }, [])), JSON.stringify(xs));
  }
  await clear(inner); await pg.click(inner + ' .xkeys [data-xk-v="v1"]'); await pg.keyboard.type('+5'); await blur(inner);
  const xv = await order(inner);
  ok('right to left with a variable first: «العمر + 5»', xv.length === 3 && xv[0][0] === '[v1]' && xv[0][1] > xv[1][1] && xv[1][1] > xv[2][1], JSON.stringify(xv));
  await pg.screenshot({ path: D + 'asg_rtl_ar.png', clip: await pg.$eval(inner, e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }) });
  for (const [t, re] of [['(2 + 3 × 4', /قوس فتحته ولم تغلقه/], ['2 + 3)', /قوس إغلاق زائد/], ['2 3', /تنقص عملية/], ['× 2', /قبل «×» يجب أن يأتي رقم/], ['', /اكتب قيمة بعد «=»/]]) {
    await clear(inner); if (t) await pg.keyboard.type(t); await blur(inner);
    const st = await boxState(inner);
    ok(`mistake «${t}»: red, kind message`, st.red && re.test(st.err) && /SyntaxError/.test(st.err), JSON.stringify(st));
  }
  await clear(inner); await pg.keyboard.type(Array.from({ length: 13 }, () => '1').join(' + ')); await blur(inner);
  ok('at most 12 values: a kind message', /السطر طويل: 12/.test((await boxState(inner)).err), JSON.stringify(await boxState(inner)));
  // a new variable from the list: the window, then its piece goes where the caret was
  await clear(inner); await pg.keyboard.type('2 × '); await pg.keyboard.type('x'); await sleep(40);
  await pg.click('#xvmenu [data-mnew]'); await sleep(100);
  await pg.type('#varName', 'الطول'); await pg.click('#varOk'); await sleep(150);
  ok('«＋ متغيّر جديد…» in the list: the new variable goes into the box', /^    age = 2 \* size$/m.test(await code('py')), (await code('py')).split('\n').slice(-4).join(' / '));
  // a variable's name pasted: it becomes its piece; other letters are not kept
  await clear(inner);
  await pg.$eval(BX(inner), e => { const d = new DataTransfer(); d.setData('text/plain', 'العمر + 1abc'); e.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }); await sleep(60);
  await pg.keyboard.press('Escape'); await blur(inner);
  ok('paste «العمر + 1abc»: the name becomes its piece, «abc» is removed', (await boxState(inner)).pieces === 'v1' && !/abc/.test((await boxState(inner)).text) && /^    age = age \+ 1$/m.test(await code('py')), JSON.stringify(await boxState(inner)));
  await toEnd(inner); await pg.keyboard.press('Enter'); await sleep(40);
  ok('Enter adds no second line', !(await pg.$eval(BX(inner), e => /\n/.test(e.innerText.trim()) || !!e.querySelector('div, br'))), await pg.$eval(BX(inner), e => JSON.stringify(e.innerHTML)));
  // the piece keeps the variable itself: a new name shows in every line and in Python
  await pg.evaluate(() => { vars[0].name = 'السنّ'; vars[0].code = 'years'; render(); });
  ok('a renamed variable: every piece shows the new name, Python follows', (await pg.$$eval('#prog .xbox .vp[data-pv="v1"]', x => x.map(p => p.textContent))).every(t => t === 'السنّ') && /years = years/.test(await code('py')),
    (await pg.$$eval('#prog .xbox .vp', x => x.map(p => p.textContent))).join(','));
  await pg.evaluate(() => { vars[0].name = 'العمر'; vars[0].code = 'age'; render(); });
  // a text: the «نص» key puts «» with the caret inside; letters are typed there
  await go('?lang=ar' + link({ p: [{ t: 'asg', v: 'v1', x: [1] }, { t: 'print', items: [{ n: '$v1' }] }], v: [{ id: 'v1', name: 'الاسم', code: 'name' }] }));
  const L = '#prog .blk.asg';
  await clear(L); await pg.click(L + ' .xkeys [data-xk-t]'); await pg.keyboard.type('سارة'); await blur(L);
  ok('«نص» key: «سارة» typed between the marks, Python name = "سارة"', /^name = "سارة"/m.test(await code('py')) && (await boxState(L)).text === '«سارة»', (await code('py')).split('\n').slice(-3).join(' / '));
  await pg.click('#run'); await waitDone();
  ok('text: panel «الاسم = «سارة»», screen prints سارة', /الاسم = «سارة»/.test(await vbox()) && (await pg.$eval('#outLines', s => s.innerText).catch(() => '')).includes('سارة'), await vbox());
  await (await pg.$('.panel')).screenshot({ path: D + 'asg_text_ar.png' });
  await toEnd(L); await pg.keyboard.type(' + 1'); await blur(L); await pg.click('#run'); await waitDone();
  ok('text + 1: kind message naming TypeError', /لا أستطيع أن أجمع نصًّا/.test(await info()) && /TypeError/.test(await info()), await info());
  await pg.screenshot({ path: D + 'asg_text_err_ar.png' });
  await clear(L); await pg.keyboard.type('"علي" * 2'); await blur(L);
  ok('Python marks and * also work: name = "علي" * 2', /^name = "علي" \* 2/m.test(await code('py')), (await code('py')).split('\n').slice(-3).join(' / '));
  // a question that compares with a text
  await go('?lang=ar' + link({ p: [{ t: 'asg', v: 'v1', x: [{ s: 'سارة' }] }, { t: 'if', k: 'eq', on: '$v1', n: 1, body: [{ t: 'print', items: [{ s: 'أهلًا' }] }], alt: [] }], v: [{ id: 'v1', name: 'الاسم', code: 'name' }] }));
  await pg.evaluate(() => { document.querySelector('#prog .blk.cond [data-tset]').click(); }); await sleep(80);
  await pg.$eval('#prog .blk.cond input[data-k="qtxt"]', i => { i.value = 'سارة'; i.dispatchEvent(new Event('change', { bubbles: true })); }); await sleep(60);
  ok('«إذا الاسم يساوي «سارة»»: Python name == "سارة"', /^if name == "سارة":/m.test(await code('py')), (await code('py')).split('\n').slice(-3).join(' / '));
  await pg.click('#run'); await waitDone();
  ok('the text question answers yes', (await pg.$eval('#outLines', s => s.innerText).catch(() => '')).includes('أهلًا'));
  // English: the list and a typing mistake
  await go('?lang=en' + link({ p: [{ t: 'asg', v: 'v1', x: [1] }], v: [{ id: 'v1', name: 'size', code: 'size' }] }));
  await clear(L); await pg.keyboard.type('2 +'); await sleep(1200);
  ok('English: «2 +» -> “After “+” a number or a variable must come.” (SyntaxError)', /After “\+” a number or a variable must come/.test((await boxState(L)).err) && /SyntaxError/.test((await boxState(L)).err), (await boxState(L)).err);
  await pg.keyboard.type('s'); await sleep(40);
  ok('English: a letter opens “Choose the variable:”', await menuOpen() && /Choose the variable/.test(await pg.$eval('#xvmenu', m => m.textContent)));
  await pick('v1'); await blur(L);
  const xe = await pg.$eval(BX(L), e => { const xs = []; e.childNodes.forEach(c => { if (c.nodeType === 3) { for (let i = 0; i < c.length; i++) if (!/\s/.test(c.nodeValue[i])) { const r = document.createRange(); r.setStart(c, i); r.setEnd(c, i + 1); xs.push(r.getBoundingClientRect().left); } } else if (c.dataset && c.dataset.pv) xs.push(c.getBoundingClientRect().left); }); return xs; });
  ok('English: the box reads left to right («2 + size»)', xe.length === 3 && xe[0] < xe[1] && xe[1] < xe[2], JSON.stringify(xe));
  ok('English: chosen: size = 2 + size', /^size = 2 \+ size/m.test(await code('py')), (await code('py')).split('\n').slice(-2).join(' / '));
  await go('?lang=ar' + hashKeep);
  // 6. share link round trip
  const hash = await pg.evaluate(() => location.hash);
  const pyBefore = await code('py'), blocksBefore = await pg.$eval('#prog', p => p.innerText);
  await go('?lang=ar' + hash);
  ok('share link round trip: same Python and blocks', (await code('py')) === pyBefore && (await pg.$eval('#prog', p => p.innerText)) === blocksBefore, hash.slice(0, 50));
  // 7. errors
  await go('?lang=ar' + link({ p: [{ t: 'fd', n: 40 }, { t: 'fd', n: '$v1' }, { t: 'asg', v: 'v1', a: 1, op: null, b: 1 }], v: [{ id: 'v1', name: 'العمر', code: 'age' }] }));
  await waitDone();
  ok('error: variable with no value yet (says why, offers «= 0»)', (await info()).startsWith('المتغيّر «العمر» ليس فيه قيمة بعد: لم يعطه أي سطر قبله أول قيمة. أضف قبله سطرًا مثل: العمر = 0 (في Python اسم هذا الخطأ: NameError)') && await pg.$eval('#info', i => i.classList.contains('warn')), await info());
  await pg.screenshot({ path: D + 'asg_err_unset.png' });
  await go('?lang=ar' + link({ p: [{ t: 'fd', n: 40 }, { t: 'asg', v: 'v1', a: 0, op: null, b: 1 }, { t: 'asg', v: 'v2', a: 360, op: '/', b: '$v1' }, { t: 'turn', dir: 'r', deg: '$v2' }], v: [{ id: 'v1', name: 'الأضلاع', code: 'sides' }, { id: 'v2', name: 'الزاوية', code: 'angle' }] }));
  await waitDone();
  ok('error: division by zero', (await info()) === 'لا يمكن القسمة على صفر: قيمة الأضلاع الآن 0 (في Python اسم هذا الخطأ: ZeroDivisionError)', await info());
  await pg.click('#step'); await sleep(300);
  for (let i = 0; i < 6; i++) await pg.evaluate(() => document.getElementById('stepNext').click());
  await sleep(100);
  ok('step mode: last step shows the error, then the message', (await pg.$eval('#stepChip', x => x.className)).includes('err') || /صفر/.test(await info()), (await pg.$eval('#stepChip', x => x.innerText)) + ' / ' + await info());
  await go('?lang=en' + link({ p: [{ t: 'fd', n: 40 }, { t: 'fd', n: '$v1' }, { t: 'asg', v: 'v1', a: 1, op: null, b: 1 }], v: [{ id: 'v1', name: 'age', code: 'age' }] }));
  await waitDone();
  ok('English error: no value yet', /The variable “age” has no value yet: no line before it gave it a first value\. Add a line before it, such as: age = 0/.test(await info()), await info());
  // the owner's own program (19 Dec 2026): «عمر = عمر + 10» as the FIRST line, then «كرّر 10: اكتب عمر». Python stops on line 1
  // (NameError); the page names the line, says why, and one tap on the button adds «عمر = 0» first and draws again
  await go('?lang=ar' + link({ p: [{ t: 'asg', v: 'v1', x: ['$v1', '+', 10] }, { t: 'repeat', n: 10, body: [{ t: 'write', item: { n: '$v1' }, size: 18 }] }], v: [{ id: 'v1', name: 'عمر', code: 'age' }] }));
  await pg.click('#run'); for (let i = 0; i < 60 && !(await info()); i++) await sleep(50);
  ok('«عمر = عمر + 10» first: the message names the line and says why (NameError)', /^السطر «عمر = عمر \+ 10» يحتاج قيمة «عمر» الآن، لكن «عمر» ليس له قيمة بعد: لم يعطه أي سطر قبله أول قيمة\. أضف قبله سطرًا مثل: عمر = 0/.test(await info()) && /NameError/.test(await info()), await info());
  ok('a button «أضف «عمر = 0» في أول البرنامج» is offered', (await pg.$eval('#info', i => (i.querySelector('.fixbtn') || {}).textContent || '')) === 'أضف «عمر = 0» في أول البرنامج');
  await pg.screenshot({ path: D + 'asg_need_fix_ar.png' });
  await pg.click('#info .fixbtn'); await waitDone();
  ok('one tap: «عمر = 0» is the first line, the program runs, عمر = 10, no error', /^age = 0/m.test(await code('py')) && /^age = age \+ 10/m.test(await code('py')) && /عمر = 10/.test(await vbox()) && !/لم يعطه/.test(await info()), (await code('py')).split('\n').slice(-8).join(' / ') + ' | ' + await vbox() + ' | ' + await info());
  await go('?lang=en' + link({ p: [{ t: 'asg', v: 'v1', x: ['$v1', '+', 10] }, { t: 'fd', n: '$v1' }], v: [{ id: 'v1', name: 'age', code: 'age' }] }));
  await pg.click('#run'); for (let i = 0; i < 60 && !(await info()); i++) await sleep(50);
  ok('English: the line is named, and the button «Add “age = 0” at the start»', /^The line “age = age \+ 10” needs the value of “age” now/.test(await info()) && (await pg.$eval('#info .fixbtn', b => b.textContent)) === 'Add “age = 0” at the start', await info());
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
  await ph.evaluate(() => document.querySelector('[data-tab="prog"]') && document.querySelector('[data-tab="prog"]').click()); await sleep(200);
  const pb = await ph.$eval('#prog .blk.asg .xbox', e => { e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + 12, y: r.top + r.height / 2 }; });
  await ph.touchscreen.touchStart(pb.x, pb.y); await sleep(800); await ph.touchscreen.touchEnd(); await sleep(100);
  ok('phone: a long press in the box opens the list of variables', await ph.evaluate(() => { const m = document.getElementById('xvmenu'); return !!m && !m.hidden && m.getBoundingClientRect().right <= 391 && m.getBoundingClientRect().left >= 0; }));
  await ph.screenshot({ path: D + 'asg_phone_longpress.png' });
  await ph.evaluate(() => { document.getElementById('xvmenu').querySelector('[data-mv]').click(); });  await sleep(100);
  const over2 = await ph.evaluate(() => [...document.querySelectorAll('#prog .blk.asg .xkeys button, #prog .blk.asg .xbox')].filter(e => e.getBoundingClientRect().right > 391 || e.getBoundingClientRect().left < -1).length);
  ok('phone: the box and its keys fit the screen', over2 === 0, over2);
  await ph.screenshot({ path: D + 'asg_phone_keys.png' });
  ok('no page errors', errs.length === 0, errs.join(' | '));
  console.log(R.join('\n'));
  console.log(R.filter(x => x.startsWith('PASS')).length, 'pass /', R.length);
  await br.close();
  if (R.some(x => x.startsWith('FAIL'))) process.exit(1);
})().catch(e => { console.log(R.join('\n')); console.error('CRASH', e); process.exit(1); });
