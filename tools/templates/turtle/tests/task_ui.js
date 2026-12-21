// Task mode («سلّم الحل», task.js + tasks.js) and the ?ex=N link. Checks, each with an expected result:
//   data     — tasks.js: the part between /*JSON*/ and /*END*/ is strict JSON (Python reads it); 20 ids seed-01-2 … seed-10-3;
//              every task uses only the blocks taught up to its episode
//   judge    — for EVERY task: the target passes; a correct solution drawn another way (other order / start / turn
//              direction) passes; the same shape from another start point passes; at least two wrong solutions fail
//              with the expected reason (missing / extra / colour / a rule); an endless program is refused kindly
//   ui       — banner + ghost + hint; the spinner shows on the FIRST tap and blocks repeat taps, then the button returns;
//              empty program; red marks on the paper after a wrong answer; ✔ + localStorage "qapps-learn-tasks" + «حللته»
//              after a right one (and after a reload); «ابدأ من الصفر»; the lesson link; EN; a program in the link (#p=)
//   phone    — 390×844 (banner above the paper, everything on screen, hand in works) and 844×390 (banner beside the paper)
//   links    — ?ex=N opens example N as if chosen; ?ex=999 and an unknown ?task= keep the normal lab (friendly note)
//   errors   — no page errors anywhere
// Screenshots go to out/task_*.png. Exit 1 if anything fails.
const { URL0, OUT, sleep, launch, link } = require('./lib');
const fs = require('fs'), path = require('path');
const R = []; const ok = (name, cond, info = '') => R.push((cond ? 'PASS ' : 'FAIL ') + name + (info ? ' — ' + String(info).slice(0, 300) : ''));

// ---- solutions, written with the page's own block makers (evaluated in the page) ----
// alt: correct, drawn another way; wrong: [program, expected reason(s)]
const SOL = {
  'seed-01-2': { alt: ['[BK(200)]'], wrong: [['[FD(100)]', 'missing'], ['[FD(200), TURN(90), FD(50)]', 'extra']] },
  'seed-01-3': { alt: ['[FD(150), FD(100), FD(50)]'], wrong: [['[FD(300)]', 'minCount'], ['[FD(100), FD(100)]', 'missing']] },
  'seed-02-2': { alt: ['[TURN(90), FD(100), BK(100), TURN(90, "l"), FD(200)]', '[PEN("up"), FD(200), PEN("down"), BK(200), TURN(90), FD(100)]'],
    wrong: [['[FD(200), TURN(90, "l"), FD(100)]', 'missing|extra|both'], ['[FD(200), BK(200), TURN(90), FD(200)]', 'extra|both'],
      ['[FD(200), BK(200), TURN(90, "l"), FD(100)]', 'missing|extra|both']] },   // the mirror image «⅃»: the side matters here (mirror: false)
  'seed-02-3': { alt: ['[PEN("up"), FD(150), TURN(90), FD(150), PEN("down"), TURN(180), FD(50), TURN(90, "l"), FD(50), TURN(90), FD(50), TURN(90, "l"), FD(50), TURN(90), FD(50), TURN(90, "l"), FD(50)]'],
    wrong: [['[FD(50), TURN(90), FD(50), TURN(90, "l"), FD(50), TURN(90), FD(50), TURN(90, "l")]', 'missing|both'],
      ['[FD(50), TURN(90, "l"), FD(50), TURN(90), FD(50), TURN(90, "l"), FD(50), TURN(90), FD(50), TURN(90, "l"), FD(50), TURN(90)]', 'missing|extra|both']] },
  'seed-03-2': { alt: ['[FD(100), TURN(90, "l"), FD(100), TURN(90, "l"), FD(100), TURN(90, "l"), FD(100), TURN(90, "l")]', '[R(4, FD(100), TURN(90))]'],
    wrong: [['[FD(100), TURN(90), FD(100), TURN(90), FD(100), TURN(90)]', 'missing'], ['[S("sq", 100)]', 'forbid'], ['[R(4, FD(120), TURN(90))]', 'missing|extra|both']] },
  'seed-03-3': { alt: ['[TURN(90), FD(100), TURN(90, "l"), FD(200), TURN(90, "l"), FD(100), TURN(90, "l"), FD(200)]'],
    wrong: [['[FD(100), TURN(90), FD(200), TURN(90), FD(100), TURN(90), FD(200), TURN(90)]', 'missing|extra|both'], ['[R(4, FD(200), TURN(90))]', 'extra|both']] },
  'seed-04-2': { alt: ['[R(3, FD(150), TURN(120, "l"))]'],
    wrong: [['[R(3, FD(150), TURN(90))]', 'missing|extra|both'], ['[S("tri", 150)]', 'use|forbid'], ['[FD(150), TURN(120), FD(150), TURN(120), FD(150), TURN(120)]', 'use']] },
  'seed-04-3': { alt: ['[R(5, FD(100), TURN(72, "l"))]'],
    wrong: [['[R(5, FD(100), TURN(60))]', 'missing|extra|both'], ['[R(5, FD(100), TURN(72)), FD(0)]', 'maxBlocks'], ['[R(5, S("pent", 100))]', 'forbid|extra|both']] },
  'seed-05-2': { alt: ['[R(36, TURN(10, "l"), S("sq", 100))]', '[R(36, R(4, FD(100), TURN(90)), TURN(10))]'],
    wrong: [['[R(36, S("sq", 100), TURN(20))]', 'missing'], ['[R(36, S("sq", 120), TURN(10))]', 'missing|extra|both']] },
  'seed-05-3': { alt: ['[R(12, TURN(30, "l"), S("star", 150))]'],
    wrong: [['[R(12, S("star", 150), TURN(20))]', 'missing|both'], ['[R(12, R(5, FD(150), TURN(144)), TURN(30))]', 'maxBlocks']] },
  'seed-06-2': { alt: ['[R(4, R(4, FD(80), TURN(90, "l")), TURN(90, "l"))]'],
    wrong: [['[R(4, S("sq", 80), TURN(90))]', 'forbid|nest'], ['[R(3, R(4, FD(80), TURN(90)), TURN(90))]', 'missing']] },
  'seed-06-3': { alt: ['[R(8, TURN(45, "l"), R(3, FD(120), TURN(120)))]'],
    wrong: [['[R(8, R(3, FD(120), TURN(120)), TURN(30))]', 'missing|both'], ['[R(8, R(3, FD(120), TURN(120)), TURN(45)), TURN(0)]', 'maxBlocks']] },
  'seed-07-2': { alt: ['[COL("blue"), R(12, TURN(30, "l"), S("sq", 120))]'],
    wrong: [['[R(12, S("sq", 120), TURN(30))]', 'colour'], ['[COL("blue"), R(12, S("sq", 120), TURN(45))]', 'missing|extra|both']] },
  'seed-07-3': { alt: ['[PEN("up"), TURN(90), FD(120), TURN(90, "l"), PEN("down"), COL("green"), S("sq", 100), PEN("up"), TURN(90, "l"), FD(120), TURN(90), PEN("down"), COL("red"), S("sq", 100)]'],
    wrong: [['[COL("green"), S("sq", 100), PEN("up"), TURN(90), FD(120), TURN(90, "l"), PEN("down"), COL("red"), S("sq", 100)]', 'colour'],
      ['[COL("red"), S("sq", 100), PEN("up"), TURN(90), FD(100), TURN(90, "l"), PEN("down"), COL("green"), S("sq", 100)]', 'missing|extra|both']] },
  'seed-08-2': { alt: ['[R(12, IF("odd", 2, [COL("blue")], [COL("red")]), S("sq", 120), TURN(30))]'],
    wrong: [['[R(12, IF("even", 2, [COL("blue")], [COL("red")]), S("sq", 120), TURN(30))]', 'colour'],
      ['[R(6, COL("blue"), S("sq", 120), TURN(30), COL("red"), S("sq", 120), TURN(30))]', 'use']] },
  'seed-08-3': { alt: ['[R(12, IF("odd", 2, [COL("blue"), S("tri", 90)], [COL("red"), S("sq", 90)]), TURN(30))]'],
    // even/odd swapped: its mirror image has the target's shape, so the colours are what is wrong
    wrong: [['[R(12, IF("even", 2, [COL("blue"), S("tri", 90)], [COL("red"), S("sq", 90)]), TURN(30))]', 'colour|missing|extra|both'],
      ['[R(12, IF("even", 2, [COL("red"), S("sq", 90)], [COL("blue"), S("tri", 120)]), TURN(30))]', 'missing|extra|both'],
      ['[R(6, COL("blue"), S("tri", 90), TURN(30), COL("red"), S("sq", 90), TURN(30))]', 'use']] },
  'seed-09-2': { alt: ['[R(36, IF("lt", 19, [COL("blue")], [COL("red")]), S("sq", 120), TURN(10))]'],
    wrong: [['[R(36, IF("gt", 9, [COL("red")], [COL("blue")]), S("sq", 120), TURN(10))]', 'colour'],
      ['[R(36, IF("gt", 18, [COL("red")], [COL("blue")]), S("sq", 100), TURN(10))]', 'missing|extra|both']] },
  'seed-09-3': { alt: ['[R(12, IF("odd", 2, [COL("blue")], [COL("red")]), IF("mult", 3, [S("star", 180)], [S("sq", 90)]), TURN(30))]'],
    wrong: [['[R(12, IF("even", 2, [COL("red")], [COL("blue")]), IF("mult", 2, [S("star", 180)], [S("sq", 90)]), TURN(30))]', 'missing|extra|both'],
      ['[R(12, IF("even", 2, [COL("red")], [COL("blue")]), S("sq", 90), TURN(30))]', 'missing|both']] },
  'seed-10-2': { alt: ['[PEN("up"), TURN(90), FD(500), TURN(90, "l"), PEN("down"), R(3, COL("green"), BK(150), FD(150), R(12, IF("even", 2, [COL("red")], [COL("purple")]), S("circ", 60), TURN(30)), PEN("up"), TURN(90, "l"), FD(250), TURN(90), PEN("down"))]'],
    wrong: [['[R(3, COL("green"), BK(150), FD(150), R(12, IF("even", 2, [COL("red")], [COL("purple")]), S("circ", 60), TURN(30)), PEN("up"), TURN(90), FD(200), TURN(90, "l"), PEN("down"))]', 'missing|extra|both'],
      ['[R(3, COL("green"), BK(150), FD(150), R(12, IF("even", 2, [COL("purple")], [COL("red")]), S("circ", 60), TURN(30)), PEN("up"), TURN(90), FD(250), TURN(90, "l"), PEN("down"))]', 'colour']] },
  'seed-10-3': { alt: ['[PEN("up"), TURN(90), FD(260), TURN(90, "l"), PEN("down"), R(3, COL("blue"), S("sq", 100), FD(100), TURN(30), IF("even", 2, [COL("green")], [COL("red")]), S("tri", 100), TURN(150), FD(100), TURN(90), PEN("up"), FD(130), PEN("down"), TURN(90))]'],
    wrong: [['[R(3, COL("blue"), S("sq", 100), FD(100), TURN(30), COL("red"), S("tri", 100), TURN(150), FD(100), TURN(90, "l"), PEN("up"), FD(130), PEN("down"), TURN(90, "l"))]', 'colour'],
      ['[R(3, COL("blue"), S("sq", 100), FD(100), TURN(30), IF("even", 2, [COL("green")], [COL("red")]), S("tri", 100), TURN(150), FD(100), TURN(90, "l"), PEN("up"), FD(150), PEN("down"), TURN(90, "l"))]', 'missing|extra|both']] },
};
// the same drawing from another start point: move first with the pen up
const SHIFT = 'PEN("up"), FD(37), TURN(90), FD(23), TURN(90, "l"), PEN("down")';
// blocks taught up to each episode (from the episodes' narration: 1 forward; 2 back, turn, pen; 4 repeat; 5 draw a shape;
// 7 colour; 8 if (even/odd); 9 multiple of / greater than / less than)
const TAUGHT = { 1: ['fd'], 2: ['fd', 'bk', 'turn', 'pen'], 4: ['repeat'], 5: ['shape'], 7: ['color'], 8: ['if'] };
const TESTS_TAUGHT = { 8: ['even', 'odd'], 9: ['mult', 'gt', 'lt'] };

(async () => {
  // ---- data: strict JSON, ids, blocks taught
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'tasks.js'), 'utf8');
  const m = src.match(/\/\*JSON\*\/([\s\S]*?)\/\*END\*\//); let TASKS = null;
  try { TASKS = JSON.parse(m[1]); } catch (e) {}
  ok('data: the part between /*JSON*/ and /*END*/ is strict JSON', !!TASKS);
  const ids = []; for (let e = 1; e <= 10; e++) for (const k of [2, 3]) ids.push(`seed-${String(e).padStart(2, '0')}-${k}`);
  ok('data: the 20 ids seed-01-2 … seed-10-3, each with id/ep/k/title/ask/target/rules', TASKS && JSON.stringify(Object.keys(TASKS)) === JSON.stringify(ids) &&
    ids.every(id => { const t = TASKS[id]; return t.id === id && t.ep === +id.slice(5, 7) && t.k === +id.slice(-1) && t.title.length === 2 && t.ask.length === 2 && t.target.length && t.rules; }));
  for (const id of ids) {
    const t = TASKS[id], kinds = new Set(), tests = new Set();
    const walk = l => l.forEach(b => { kinds.add(b.t); if (b.t === 'if') tests.add(b.k); [b.body, b.alt].forEach(x => Array.isArray(x) && walk(x)); });
    walk(t.target); (t.start ? walk(t.start) : 0);
    const allowK = new Set(Object.entries(TAUGHT).filter(([e]) => +e <= t.ep).flatMap(([, v]) => v));
    const allowT = new Set(Object.entries(TESTS_TAUGHT).filter(([e]) => +e <= t.ep).flatMap(([, v]) => v));
    ok(`data ${id}: only blocks taught up to episode ${t.ep}`, [...kinds].every(k => allowK.has(k)) && [...tests].every(k => allowT.has(k)), [...kinds, ...tests].join(','));
  }
  const SOLKEYS = Object.keys(SOL);
  ok('data: every task has solutions in this test (and only those tasks)', JSON.stringify(SOLKEYS) === JSON.stringify(ids));

  const b = await launch();
  const page = async (q, mob, hash = '', fresh = true) => {
    const p = await b.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.setViewport(mob === 1 ? { width: 390, height: 844, isMobile: true, hasTouch: true } : mob === 2 ? { width: 844, height: 390, isMobile: true, hasTouch: true } : { width: 1400, height: 1000 });
    if (fresh) await p.evaluateOnNewDocument(() => { if (!sessionStorage.getItem('kept')) { localStorage.removeItem('qapps-learn-tasks'); sessionStorage.setItem('kept', '1'); } });   // start with nothing solved
    await p.goto(`${URL0}${q}${hash}`, { waitUntil: 'networkidle0' });
    await sleep(500); return p;
  };
  const errs = p => ok(`no page errors (${p.url().replace(/^.*\/turtle\//, '/turtle/').slice(0, 60)})`, !p.errs.length, p.errs.join(' | '));

  // ---- judge: every task, in the page (pure check, no clicks)
  { const p = await page('?lang=ar', 0);
    for (const id of ids) {
      const s = SOL[id];
      const r = await p.evaluate((id, s, SHIFT) => {
        const t = TASKS[id], vs = exVars({ v: t.vars }), run = code => { const r = taskJudge(t, eval(code), vs); return r.why; };
        return { ref: taskJudge(t, JSON.parse(JSON.stringify(t.target)), vs).why, shift: run(`[${SHIFT}, ...${JSON.stringify(t.target)}]`),
          alt: s.alt.map(run), wrong: s.wrong.map(([c]) => run(c)) };
      }, id, s, SHIFT);
      ok(`judge ${id}: the target itself passes`, r.ref === 'ok', r.ref);
      // (a task with «at most N commands» answers maxBlocks: the extra moves are commands too, but the drawing was accepted)
      ok(`judge ${id}: the same drawing from another start point passes`, r.shift === (TASKS[id].rules.maxBlocks ? 'maxBlocks' : 'ok'), r.shift);
      r.alt.forEach((w, i) => ok(`judge ${id}: correct, drawn another way #${i + 1} passes`, w === 'ok', w));
      r.wrong.forEach((w, i) => ok(`judge ${id}: wrong #${i + 1} fails (${s.wrong[i][1]})`, new RegExp(`^(${s.wrong[i][1]})$`).test(w), w));
      ok(`judge ${id}: at least two wrong solutions`, s.wrong.length >= 2);
    }
    const live = await p.evaluate(() => [taskJudge(TASKS['seed-04-2'], [FOREVER(FD(10), TURN(10))], []).why, taskJudge(TASKS['seed-04-2'], [R(3, FD(150), TURN(120), WAIT(0.1))], []).why,
      taskJudge(TASKS['seed-04-2'], [], []).why, taskJudge(TASKS['seed-04-2'], [PEN('up'), R(3, FD(150), TURN(120))], []).why]);
    ok('judge: endless / waiting program refused kindly, empty program, nothing drawn', JSON.stringify(live) === '["live","live","empty","nothing"]', JSON.stringify(live));
    const sz = await p.evaluate(() => { const a = taskJudge(TASKS['seed-03-2'], [R(4, FD(130), TURN(90))], []), b = taskJudge(TASKS['seed-03-2'], [R(4, FD(70), TURN(90))], []);
      const c = taskJudge(TASKS['seed-09-3'], [R(12, IF('even', 2, [COL('red')], [COL('blue')]), S('sq', 90), TURN(30))], []); return [a.msg.en, b.msg.en, c.msg.en]; });
    ok('judge: «bigger / smaller than the goal» only for the right shape at another size', /bigger/.test(sz[0]) && /smaller/.test(sz[1]) && !/bigger|smaller/.test(sz[2]), JSON.stringify(sz));
    const tim = await p.evaluate(() => { const t0 = performance.now(); taskJudge(TASKS['seed-10-2'], JSON.parse(JSON.stringify(TASKS['seed-05-2'].target)), []); return performance.now() - t0; });
    ok('judge: a heavy wrong check takes < 400 ms', tim < 400, Math.round(tim) + ' ms');
    errs(p); await p.close(); }

  // ---- ui: desktop, Arabic
  { const p = await page('?task=seed-05-2&lang=ar', 0);
    const st = await p.evaluate(() => {
      const g = document.getElementById('ghost').getContext('2d').getImageData(0, 0, 1000, 1000).data; let ink = 0; for (let i = 3; i < g.length; i += 4) if (g[i] > 0) ink++;
      const bar = document.getElementById('taskBar'), r1 = bar.getBoundingClientRect(), r2 = document.getElementById('canvases').getBoundingClientRect();
      return { title: bar.querySelector('.tt').innerText, ask: bar.querySelector('.task-ask').innerText, ghost: ink, prog: prog.length, info: document.getElementById('info').textContent,
        above: r1.bottom <= r2.top + 1 && r1.width > 300, back: bar.querySelector('.tback').getAttribute('href'), order: [...document.getElementById('canvases').children].map(e => e.id).join(',') };
    });
    ok('ui: banner with title and request (AR)', st.title === 'وردة المربعات' && /36 مرة/.test(st.ask), st.title + ' / ' + st.ask);
    ok('ui: banner above the paper', st.above);
    ok('ui: ghost drawn (target, faint) under the drawing', st.ghost > 3000 && st.order.startsWith('grid,ghost,ink,top,marks'), st.ghost + ' px; ' + st.order);
    ok('ui: the program starts empty, with the task hint', st.prog === 0 && /الرسمة الباهتة/.test(st.info), st.info);
    ok('ui: «إلى الدرس» links to the lesson of episode 05', st.back === '/learn/programming/seed/ep-05/', st.back);
    await p.screenshot({ path: OUT + 'task_desktop_ar_start.png' });
    // empty program handed in
    await p.click('#handIn'); await sleep(700);
    const e1 = await p.evaluate(() => [document.getElementById('taskFb').className, document.getElementById('taskFb').innerText]);
    ok('ui: hand in an empty program → a kind answer', e1[0] === 'tfb no' && /فارغ/.test(e1[1]), e1.join(' / '));
    // the spinner from the first tap, repeat taps blocked
    await p.evaluate(() => { prog = [R(36, S('sq', 100), TURN(20))]; render(); window.__n = 0; const j = taskJudge; taskJudge = (...a) => { window.__n++; return j(...a); }; });
    const sp = await p.evaluate(() => { const b = document.getElementById('handIn'); b.click(); const r = [b.disabled, !!b.querySelector('.spin'), /يفحص/.test(b.innerText)]; b.click(); b.click(); return r; });
    ok('ui: hand in shows the spinner at once (first tap), button blocked', sp.join() === 'true,true,true', sp.join());
    await sleep(900);
    const after = await p.evaluate(() => { const b = document.getElementById('handIn'); return [window.__n, b.disabled, !!b.querySelector('.spin'), document.getElementById('taskFb').className, document.getElementById('taskFb').innerText]; });
    ok('ui: repeat taps did nothing (one check), the button came back', after[0] === 1 && !after[1] && !after[2], JSON.stringify(after));
    ok('ui: wrong answer → «ينقص جزء»', after[3] === 'tfb no' && /ينقص جزء/.test(after[4]), after[4]);
    const red = await p.evaluate(() => { const d = document.getElementById('marks').getContext('2d').getImageData(0, 0, 1000, 1000).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] > 180 && d[i + 1] < 80 && d[i + 2] < 80) n++; return n; });
    ok('ui: red marks drawn on the paper at the missing places', red > 500, red + ' red px');
    const saved0 = await p.evaluate(() => localStorage.getItem('qapps-learn-tasks'));
    ok('ui: a wrong answer is not saved', saved0 === null, saved0);
    await p.screenshot({ path: OUT + 'task_desktop_ar_fail.png' });
    // a right answer
    await p.evaluate(() => { prog = [R(36, TURN(10, 'l'), S('sq', 100))]; render(); }); await p.click('#handIn'); await sleep(900);
    const good = await p.evaluate(() => [document.getElementById('taskFb').className, document.getElementById('taskFb').innerText, localStorage.getItem('qapps-learn-tasks'),
      document.getElementById('taskBar').className, document.querySelector('#taskBar .tdone').hidden]);
    ok('ui: right answer → ✔, saved in localStorage "qapps-learn-tasks", «حللته» shown', good[0] === 'tfb ok' && /أحسنت/.test(good[1]) && good[2] === '["seed-05-2"]' && /solved/.test(good[3]) && good[4] === false, JSON.stringify(good));
    await sleep(300); await p.screenshot({ path: OUT + 'task_desktop_ar_ok.png' });
    // «ابدأ من الصفر»: back to the task's start, ghost still there
    await p.click('#blank'); await sleep(600);
    const bl = await p.evaluate(() => { const g = document.getElementById('ghost').getContext('2d').getImageData(0, 0, 1000, 1000).data; let ink = 0; for (let i = 3; i < g.length; i += 4) if (g[i] > 0) ink++; return [prog.length, ink]; });
    ok('ui: «ابدأ من الصفر» empties the program, the ghost stays', bl[0] === 0 && bl[1] > 3000, JSON.stringify(bl));
    errs(p); await p.close();
    // the solved mark after a reload (same browser profile)
    const p2 = await page('?task=seed-05-2&lang=ar', 0, '', false);
    ok('ui: after a reload the task shows «✓ حللته»', await p2.evaluate(() => !document.querySelector('#taskBar .tdone').hidden));
    await p2.evaluate(() => localStorage.removeItem('qapps-learn-tasks')); errs(p2); await p2.close(); }

  // ---- ui: English, a colour task, a program in the link
  { const p = await page('?task=seed-07-3&lang=en', 0, link([{ t: 'color', c: 'green' }, { t: 'shape', shape: 'sq', size: 100 }]));
    const st = await p.evaluate(() => [document.querySelector('#taskBar .tt').innerText, document.querySelector('#taskBar .tk').innerText, document.getElementById('handIn').innerText, prog.length]);
    ok('ui (EN): banner in English, «Challenge», «Hand in»; the program from the link (#p=) is kept', st[0] === 'A flag in two colours' && /Challenge/.test(st[1]) && /Hand in/.test(st[2]) && st[3] === 2, JSON.stringify(st));
    await p.click('#handIn'); await sleep(900);
    const fb = await p.evaluate(() => document.getElementById('taskFb').innerText);
    ok('ui (EN): half the flag → «missing»', /missing/.test(fb), fb);
    await p.screenshot({ path: OUT + 'task_desktop_en_fail.png' });
    await p.evaluate(() => { prog = [COL('red'), S('sq', 100), PEN('up'), TURN(90), FD(120), TURN(90, 'l'), PEN('down'), COL('blue'), S('sq', 100)]; render(); });
    await p.click('#handIn'); await sleep(900);
    const fc = await p.evaluate(() => { const d = document.getElementById('marks').getContext('2d').getImageData(0, 0, 1000, 1000).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i + 2] > 180 && d[i + 1] < 90) n++; return [document.getElementById('taskFb').innerText, n]; });
    ok('ui (EN): wrong colour → «colour» answer + purple marks', /colour/.test(fc[0]) && fc[1] > 300, JSON.stringify(fc));
    await p.evaluate(() => { prog = JSON.parse(JSON.stringify(TASK.target)); render(); }); await p.click('#handIn'); await sleep(900);
    ok('ui (EN): right answer → «Well done»', /Well done/.test(await p.evaluate(() => document.getElementById('taskFb').innerText)));
    await sleep(300); await p.screenshot({ path: OUT + 'task_desktop_en_ok.png' });
    errs(p); await p.close(); }

  // ---- phone upright and sideways
  for (const [mob, tag] of [[1, 'phone'], [2, 'phone_side']]) {
    const p = await page('?task=seed-04-2&lang=ar', mob);
    const st = await p.evaluate(() => {
      const r = id => document.getElementById(id).getBoundingClientRect(), bar = r('taskBar'), cv = r('canvases'), H = innerHeight, W = innerWidth;
      const inside = q => q.top >= 0 && q.left >= 0 && q.bottom <= H + 1 && q.right <= W + 1;
      return { bar: inside(bar) && bar.height > 30, cv: inside(cv), above: bar.bottom <= cv.top + 1, beside: bar.left >= cv.right - 1 || bar.right <= cv.left + 1,
        handIn: inside(r('handIn')), side: document.getElementById('taskBar').parentNode.className };
    });
    ok(`${tag}: banner, paper and «سلّم الحل» all on screen`, st.bar && st.cv && st.handIn, JSON.stringify(st));
    ok(`${tag}: banner ${mob === 1 ? 'above' : 'beside'} the paper`, mob === 1 ? st.above : st.beside && st.side === 'side', JSON.stringify(st));
    await p.screenshot({ path: OUT + `task_${tag}_start.png` });
    await p.evaluate(() => { prog = [R(3, FD(150), TURN(90))]; render(); }); await p.tap('#handIn'); await sleep(900);
    const f = await p.evaluate(() => document.getElementById('taskFb').innerText);
    ok(`${tag}: wrong answer shown`, /ينقص|زائدة/.test(f), f);
    await p.screenshot({ path: OUT + `task_${tag}_fail.png` });
    await p.evaluate(() => { prog = [R(3, FD(150), TURN(120, 'l'))]; render(); }); await p.tap('#handIn'); await sleep(900);
    const g = await p.evaluate(() => [document.getElementById('taskFb').innerText, localStorage.getItem('qapps-learn-tasks')]);
    ok(`${tag}: right answer → ✔ saved`, /أحسنت/.test(g[0]) && g[1] === '["seed-04-2"]', JSON.stringify(g));
    await sleep(300); await p.screenshot({ path: OUT + `task_${tag}_ok.png` });
    errs(p); await p.close();
  }

  // ---- links: ?ex=N, bad ?ex, unknown task
  { const p = await page('?ex=3&lang=ar', 0);
    const st = await p.evaluate(() => [chosen, JSON.stringify(prog) === JSON.stringify(exProg(EXAMPLES[3])), document.querySelector('.excard.on')?.dataset.ex, document.getElementById('from').textContent, !!document.getElementById('taskBar')]);
    ok('links: ?ex=3 opens example 3 as if chosen (program, card, «نسخة من المثال»), no banner', st[0] === 3 && st[1] && st[2] === '3' && /دوائر متداخلة/.test(st[3]) && !st[4], JSON.stringify(st));
    await sleep(1500);
    ok('links: ?ex=3 draws it', await p.evaluate(() => job && job.segs.length > 1000 && job.done === job.segs.length));
    errs(p); await p.close(); }
  { const p = await page('?ex=21&lang=en', 0);
    ok('links: ?ex=21 (a later example, EN)', await p.evaluate(() => chosen === 21 && JSON.stringify(prog) === JSON.stringify(exProg(EXAMPLES[21]))));
    errs(p); await p.close(); }
  { const p = await page('?ex=999&lang=ar', 0);
    ok('links: ?ex=999 → the normal lab (example 0)', await p.evaluate(() => chosen === 0));
    errs(p); await p.close(); }
  { const p = await page('?task=nope-99&lang=ar', 0);
    const st = await p.evaluate(() => [document.getElementById('taskBar')?.className, document.getElementById('taskBar')?.innerText, !!document.getElementById('handIn'), chosen, !!document.getElementById('ghost')]);
    ok('links: unknown task → a friendly note, the normal lab (no hand in, no ghost, example 0)', st[0] === 'taskbar unknown' && /لم نجد التمرين/.test(st[1]) && !st[2] && st[3] === 0 && !st[4], JSON.stringify(st));
    await p.screenshot({ path: OUT + 'task_unknown.png' });
    errs(p); await p.close(); }
  { const p = await page('?lang=ar', 0);   // the normal page has no task parts
    ok('links: the normal page has no banner, ghost or marks', await p.evaluate(() => !document.getElementById('taskBar') && !document.getElementById('ghost') && !document.getElementById('marks') && TASK === null));
    errs(p); await p.close(); }

  await b.close();
  console.log(R.join('\n')); console.log(R.filter(x => x.startsWith('PASS')).length, 'pass /', R.length);
  if (R.some(x => x.startsWith('FAIL'))) process.exit(1);
})().catch(e => { console.log(R.join('\n')); console.error('CRASH', e); process.exit(1); });
