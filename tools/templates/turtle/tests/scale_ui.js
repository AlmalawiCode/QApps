// The paper is 1000 steps wide and one step is always the same size (owner, 21-22 Dec 2026: lines of 200 and 400 looked the same; then
// a program that grew made «400» smaller by itself). Each check with its expected result:
//   same size — «تقدّم 50 / 100 / 200 / 400» are 50 / 100 / 200 / 400 px tall on the 1000 px paper: 400 is exactly twice 200
//   middle    — the turtle always starts in the middle of the paper
//   grows     — «تقدّم 400», then the same program with a square of 400 added: the first line keeps its size
//   limit     — one command takes up to 1000 steps
//   too big   — 600 steps up leave the paper: cut at the edge, same size, the chip «الرسمة أكبر من الورقة» shows; a tap on it zooms
//               the paper out (50 %) so it all shows; the zoom then stays for the next run; a tap on «الورقة مصغّرة» goes back
//   examples  — a ready example just opened is shown whole (it chooses its zoom once)
//   grid      — off at first; the button shows very faint squares of 50 steps through the middle, remembers the choice, hides them again
//   devices   — the button is on the paper on phone, tablet and computer; no page errors
// Exit 1 if anything fails.
const { URL0, OUT, sleep, launch, link } = require('./lib');
const R = []; const ok = (name, cond, info = '') => R.push((cond ? 'PASS ' : 'FAIL ') + name + (info ? ' — ' + String(info).slice(0, 260) : ''));
const box = (p, id) => p.evaluate(id => { const c = document.getElementById(id), d = c.getContext('2d').getImageData(0, 0, 1000, 1000).data; let a = 1e9, b = 1e9, cc = -1, dd = -1, n = 0;
  for (let y = 0; y < 1000; y++) for (let x = 0; x < 1000; x++) if (d[(y * 1000 + x) * 4 + 3] > 40) { n++; if (x < a) a = x; if (x > cc) cc = x; if (y < b) b = y; if (y > dd) dd = y; }
  return { n, x0: a, y0: b, x1: cc, y1: dd, w: cc - a, h: dd - b }; }, id);
const done = async p => { await p.waitForFunction(() => window.runState !== 'busy' && typeof job !== 'undefined' && job && job.done >= job.segs.length, { timeout: 20000 }).catch(() => {}); await sleep(250); };
const state = async p => ({ ...(await box(p, 'ink')), k: await p.evaluate(() => job.fit.k), note: await p.$eval('#fitNote', e => e.hidden ? '' : e.dataset.mode) });
// a learner's own program: the page never chooses the zoom for it (mine = true keeps the zoom as it is)
const draw = async (p, prog, mine = true) => { await p.evaluate((l, mine) => { location.hash = l; loadHash(); if (mine) autoZoom = false; document.getElementById('speed').value = 10; document.getElementById('run').click(); }, link({ p: prog }), mine);
  await done(p); return state(p); };
const FD = n => ({ t: 'fd', n }), SQ = n => ({ t: 'shape', shape: 'sq', size: n });
(async () => {
  const b = await launch();
  const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.setViewport({ width: 1366, height: 768 });
  await p.goto(URL0 + '?lang=ar', { waitUntil: 'networkidle0' }); await sleep(800);
  await p.evaluate(() => { document.getElementById('blank').click(); });                 // «ابدأ من الصفر»: the big size
  const H = {}; for (const n of [50, 100, 200, 400]) H[n] = await draw(p, [FD(n)]);
  ok('same size: 50, 100, 200, 400 steps are 50, 100, 200, 400 px tall', [50, 100, 200, 400].every(n => Math.abs(H[n].h - n) <= 3), JSON.stringify(Object.fromEntries(Object.entries(H).map(([n, v]) => [n, v.h]))));
  ok('same size: 400 is twice 200', Math.abs(H[400].h / H[200].h - 2) < .03, H[400].h + ' / ' + H[200].h);
  ok('middle: the line starts from the middle of the paper', [200, 400].every(n => Math.abs(H[n].y1 - 500) <= 3 && Math.abs((H[n].x0 + H[n].x1) / 2 - 500) <= 3), JSON.stringify(H[400]));
  ok('no chip when the drawing is inside the paper', !H[200].note && !H[400].note);
  const g2 = await draw(p, [FD(400), { t: 'turn', dir: 'r', deg: 90 }, SQ(400)]);
  ok('grows: with a square of 400 added, the first line of 400 keeps its size and place', g2.k === 1 && g2.y0 <= 101 && g2.y0 >= 97 && Math.abs(g2.w - 400) <= 4 && !g2.note, JSON.stringify(g2));
  const sq = await draw(p, [FD(100), { t: 'turn', dir: 'r', deg: 90 }, FD(200)]);
  ok('same size: a corner of 100 and 200 is 100 px by 200 px', Math.abs(sq.h - 100) <= 3 && Math.abs(sq.w - 200) <= 3, JSON.stringify(sq));
  const far = await draw(p, [{ t: 'turn', dir: 'r', deg: 90 }, FD(1000)]);
  ok('limit: one command takes 1000 steps (it leaves the paper: the chip shows)', far.k === 1 && far.x1 >= 998 && far.note === 'out', JSON.stringify(far));
  await p.evaluate(() => setZoom(1));
  const big = await draw(p, [FD(400), FD(200)]);
  ok('too big: 600 steps keep their size, are cut at the edge, and the chip says so', big.k === 1 && big.y0 <= 1 && big.y1 >= 498 && big.note === 'out', JSON.stringify(big));
  await p.click('#fitNote'); await sleep(250); const z = await state(p);
  ok('too big: a tap on the chip zooms the paper out (50 %): all of it shows, the chip says «مصغّرة»', z.k === .5 && Math.abs(z.h - 300) <= 3 && z.y0 >= 195 && z.note === 'small', JSON.stringify(z));
  const z2 = await draw(p, [FD(400), FD(200), { t: 'turn', dir: 'r', deg: 90 }, FD(100)]);
  ok('too big: the zoom stays where the learner put it on the next run', z2.k === .5 && Math.abs(z2.h - 300) <= 3 && Math.abs(z2.w - 50) <= 3, JSON.stringify(z2));
  await p.click('#fitNote'); await sleep(250); const z3 = await state(p);
  ok('too big: a tap on «الورقة مصغّرة» goes back to the big size', z3.k === 1 && z3.note === 'out', JSON.stringify(z3));
  await p.evaluate(() => setZoom(1));
  const ex = await p.evaluate(() => { const bad = []; let zoomed = 0; EXAMPLES.forEach((x, i) => { const c = x.v !== undefined ? compile(x.p, null, 12345, x.v) : compile(x.p, null, 12345); if (!c.segs.length) return;
    autoZoom = true; const f = fitOf(c.segs), [a, bb, cc, d] = segsBox(c.segs); if (f.out || f.ox + f.k * a < 15 || f.ox + f.k * cc > 985 || f.oy + f.k * bb < 15 || f.oy + f.k * d > 985) bad.push(i); if (f.k < 1) zoomed++; });
    paperK = 1; autoZoom = false; return { bad, zoomed, n: EXAMPLES.length }; });
  ok('examples: every ready example just opened is shown whole', !ex.bad.length, JSON.stringify(ex));
  await p.evaluate(() => { document.querySelector('#examples [data-ex="0"]').click(); document.getElementById('speed').value = 10; document.getElementById('run').click(); }); await done(p);
  const e0 = await state(p); ok('examples: example 1 opened from the list is whole and at the big size', e0.k === 1 && e0.x0 > 15 && e0.x1 < 985 && !e0.note, JSON.stringify(e0));
  // ---- grid ----
  await draw(p, [FD(100)]);
  let g = await box(p, 'grid'); const pressed = () => p.$eval('#gridBtn', e => e.getAttribute('aria-pressed'));
  ok('grid: off at first', g.n === 0 && await pressed() === 'false', JSON.stringify(g));
  const before = await box(p, 'ink');
  const row = () => p.evaluate(() => { const g = document.getElementById('grid').getContext('2d'); let best = null;   // a row that is not itself a grid line
    for (let y = 3; y < 40; y++) { const d = g.getImageData(0, y, 1000, 1).data, on = []; let al = 0; for (let x = 0; x < 1000; x++) if (d[x * 4 + 3] > 0) { on.push(x); al = Math.max(al, d[x * 4 + 3]); } if (!best || on.length < best.on.length) best = { on, al }; }
    return { n: best.on.length, mid: best.on.includes(500), near: best.on.filter(x => x >= 500 && x <= 650), alpha: best.al }; });
  await p.click('#gridBtn'); await sleep(200); g = await box(p, 'grid'); let cols = await row();
  ok('grid: the button shows the squares; a line every 50 steps, one through the middle', g.n > 0 && await pressed() === 'true' && cols.mid && cols.near.join() === '500,550,600,650' && cols.n === 20, JSON.stringify(cols));
  ok('grid: very faint (never stronger than 30 %)', cols.alpha > 0 && cols.alpha <= 80, 'strongest alpha ' + cols.alpha + ' of 255');
  ok('grid: the drawing is not changed by it', JSON.stringify(await box(p, 'ink')) === JSON.stringify(before));
  await p.evaluate(() => setZoom(.125)); await sleep(150); cols = await row();
  ok('grid: on a zoomed-out paper the squares grow (never a grey mass)', cols.n > 0 && cols.n <= 25, 'lines ' + cols.n);
  await p.reload({ waitUntil: 'networkidle0' }); await sleep(800);
  ok('grid: the choice is remembered after a reload', await pressed() === 'true' && (await box(p, 'grid')).n > 0);
  await p.click('#gridBtn'); await sleep(200);
  ok('grid: the button hides it again, and that is remembered', (await box(p, 'grid')).n === 0 && await pressed() === 'false' && await p.evaluate(() => localStorage.getItem('turtle.grid')) === null);
  ok('pc: no page errors', !errs.length, errs.join(' | ')); await p.close();
  for (const [name, w, h] of [['phone', 390, 844], ['tablet', 820, 1180], ['tablet on its side', 1180, 820]]) {
    const q = await b.newPage(); const e2 = []; q.on('pageerror', e => e2.push(e.message));
    await q.setViewport({ width: w, height: h, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await q.goto(URL0 + '?lang=ar', { waitUntil: 'networkidle0' }); await q.evaluate(() => localStorage.removeItem('turtle.grid')); await q.reload({ waitUntil: 'networkidle0' }); await sleep(900);
    const r = await q.evaluate(() => { const bt = document.getElementById('gridBtn').getBoundingClientRect(), c = document.getElementById('canvases').getBoundingClientRect();
      return { w: Math.round(bt.width), h: Math.round(bt.height), inside: bt.left >= c.left && bt.right <= c.right && bt.top >= c.top && bt.bottom <= c.bottom, seen: bt.width > 0 && bt.top >= 0 && bt.bottom <= innerHeight }; });
    const tap = async sel => { await q.touchscreen.tap(...(await q.$eval(sel, e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }))); await sleep(250); };
    await tap('#gridBtn'); const on = await q.$eval('#gridBtn', e => e.getAttribute('aria-pressed')), gn = (await box(q, 'grid')).n;
    ok(name + ': the grid button is on the paper, at least 40 px, and a tap shows the grid', r.inside && r.seen && r.w >= 40 && r.h >= 40 && on === 'true' && gn > 0, JSON.stringify({ ...r, on, gn }));
    await q.evaluate(l => { location.hash = l; loadHash(); autoZoom = false; setZoom(1); document.getElementById('speed').value = 10; document.getElementById('run').click(); }, link({ p: [FD(400), FD(300)] })); await done(q);
    const c1 = await q.evaluate(() => { const n = document.getElementById('fitNote'), r = n.getBoundingClientRect(), c = document.getElementById('canvases').getBoundingClientRect(); return { mode: n.hidden ? '' : n.dataset.mode, h: Math.round(r.height), inside: r.left >= c.left - 1 && r.right <= c.right + 1 && r.bottom <= c.bottom + 1 }; });
    await q.screenshot({ path: OUT + 'grid_' + name.replace(/ /g, '_') + '.png' });
    await tap('#fitNote'); const k2 = await q.evaluate(() => job.fit.k);
    ok(name + ': the chip «أكبر من الورقة» is on the paper, at least 40 px tall, and a tap zooms out', c1.mode === 'out' && c1.inside && c1.h >= 40 && k2 === .5, JSON.stringify({ ...c1, k2 }));
    ok(name + ': no page errors', !e2.length, e2.join(' | ')); await q.close();
  }
  await b.close();
  console.log(R.join('\n')); console.log(R.filter(x => x.startsWith('PASS')).length, 'pass /', R.length);
  if (R.some(x => x.startsWith('FAIL'))) process.exit(1);
})().catch(e => { console.log(R.join('\n')); console.error('CRASH', e); process.exit(1); });
