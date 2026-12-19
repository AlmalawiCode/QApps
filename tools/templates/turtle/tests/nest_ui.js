// Loops inside each other, up to 5 (owner, 19 Dec 2026: «allow 5 nested loops»; it was 2). Each check has an expected result:
//   build  — with the mouse (AR, EN) and on a phone: ＋ → «كرّر» five times, each inside the one before; the ＋ list inside
//            the 5th loop offers no loop command (no «كرّر», «كرّر دائمًا», «⏱ كل», «طالما», «نفّذ ثم كرّر»), but still «إذا»
//   labels — «حلقة خارجية», «حلقة داخلية», «حلقة داخلية 3/4/5»; each level has its own colour; no block is cut off on a phone
//   code   — the Python view uses i, j, k, m, n; the «إذا» lap list offers all 5 loops
//   python — programs with 3, 4 and 5 loops (repeat / while / do-while, laps of every level, a variable
//            counter): the page's printed lines = real Python 3 with the stub turtle
//   links  — a link with 5 loops opens whole; a link with 6 loops keeps 5 (the 6th loop is dropped, its blocks too)
//   names  — a variable cannot take the counters' names m or n
const { URL0, OUT, sleep, launch, link } = require('./lib');
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const STUB = path.join(__dirname, 'stub'), PYD = OUT + 'nest_py/'; fs.mkdirSync(PYD, { recursive: true });
const R = []; const ok = (name, cond, info = '') => { R.push((cond ? 'PASS ' : 'FAIL ') + name + (info && !cond ? ' — ' + String(info).slice(0, 400) : '')); return cond; };
const LOOPK = ['repeat', 'forever', 'timer', 'while', 'do'];

function runPy(name, code) {
  const f = PYD + name + '.py'; fs.writeFileSync(f, code);
  const r = spawnSync('python3', [path.join(STUB, 'run_one.py'), STUB, f], { encoding: 'utf8', timeout: 30000 });
  const lines = (r.stdout || '').split('\n'); if (lines[lines.length - 1] === '') lines.pop();
  return { out: lines.filter(l => !l.startsWith('STUB_OK') && !l.startsWith('@@')), ok: lines.some(l => l.startsWith('STUB_OK')), err: (r.stderr || '').trim().split('\n').pop() || '' };
}

// programs written with the page's own block makers (evaluated inside the page)
const PROGS = String.raw`[
 ["n3","3 loops, lap of each level",[],[R(2,R(2,R(3,IF("eq",3,[PRINT(TX("k3"))],[],0),IF("eq",2,[PRINT(TX("j2"))],[],1),IF("eq",1,[PRINT(TX("i1"))],[],2))))]],
 ["n4","4 loops and a counter",[["v1","العدد","count"]],[ASG("v1",0),R(2,R(3,R(2,R(2,ASG("v1","$v1","+",1),IF("eq",2,[PRINT(VL("$v1"))],[],3))))),PRINT(VL("$v1"))]],
 ["n5","5 loops of 2, laps of all five",[["v1","العدد","count"]],[ASG("v1",0),R(2,R(2,R(2,R(2,R(2,ASG("v1","$v1","+",1),IF("eq",2,[IF("eq",2,[IF("eq",2,[IF("eq",2,[IF("eq",2,[PRINT(TX("last"),VL("$v1"))],[],4)],[],3)],[],2)],[],1)],[],0),FD(3),TURN(5,"r")))))),PRINT(VL("$v1"))]],
 ["n5b","5 loops, odd laps of the outer",[["v1","العدد","count"]],[ASG("v1",0),R(3,R(2,R(2,R(2,R(2,IF("odd",0,[ASG("v1","$v1","+",1)],[],4)))))),PRINT(VL("$v1"))]],
 ["n5w","while and do-while inside 3 repeats",[["v1","أ","a"],["v2","ب","b"]],[ASG("v2",0),R(2,R(2,R(2,ASG("v1",0),{t:"loop",lp:"while",k:"lt",on:"$v1",n:3,lv:0,body:[ASG("v1","$v1","+",1),{t:"loop",lp:"do",k:"lt",on:"$v1",n:0,lv:0,body:[ASG("v2","$v2","+",1)]}]}))),PRINT(VL("$v2"))]],
 ["n5f","while inside 4 repeats (7 × 15 = 105)",[["v1","العدد","count"]],[ASG("v1",0),R(2,R(2,R(2,R(2,{t:"loop",lp:"while",k:"lt",on:"$v1",n:100,lv:0,body:[ASG("v1","$v1","+",7)]})))),PRINT(VL("$v1"))]]
]`;

(async () => {
  const b = await launch();
  const page = async (lang, mob, hash = '') => {
    const p = await b.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.setViewport(mob ? { width: 390, height: 844, isMobile: true, hasTouch: true } : { width: 1400, height: 1000 });
    await p.goto(`${URL0}?lang=${lang}${hash}`, { waitUntil: 'networkidle0' }); return p;
  };
  const codeTab = p => p.evaluate(() => { const t = [...document.querySelectorAll('button,[role=tab]')].find(e => /🧩/.test(e.textContent)); t && t.click(); });

  // build: five loops with the ＋ menu, one inside the other
  for (const [lang, mob, tag] of [['ar', false, 'ar'], ['en', false, 'en'], ['ar', true, 'phone']]) {
    const p = await page(lang, mob);
    await p.evaluate(() => { prog.length = 0; vars.length = 0; changed(); });
    if (mob) { await codeTab(p); await sleep(300); }
    let prefix = '';
    for (let lv = 0; lv < 5; lv++) {
      const add = `.add[data-list='${prefix}']`;
      const has = await p.evaluate(a => { const e = document.querySelector(a); if (!e) return null; e.querySelector('.addbtn').scrollIntoView({ block: 'center' }); return [...e.querySelectorAll('[data-add]')].map(x => x.dataset.add); }, add);
      ok(`build (${tag}): level ${lv + 1} — the ＋ list offers «كرّر»`, has && has.includes('repeat'), JSON.stringify(has));
      if (!has) break;
      await p.click(add + ' > .addbtn'); await sleep(250);
      await p.click(add + " > .addmenu [data-add='repeat']"); await sleep(300);
      prefix += (lv ? '' : '') + '0.';
    }
    // set every count to 2 so the run is small
    await p.evaluate(() => { const f = l => l.forEach(x => { if (x.t === 'repeat') { x.n = 2; f(x.body); } }); f(prog); changed(); });
    const inner = await p.evaluate(() => { const e = document.querySelector(".add[data-list='0.0.0.0.0.']"); return e ? [...e.querySelectorAll('[data-add]')].map(x => x.dataset.add) : null; });
    ok(`build (${tag}): inside the 5th loop the ＋ list has no loop command`, inner && !inner.some(k => LOOPK.includes(k)), JSON.stringify(inner));
    ok(`build (${tag}): inside the 5th loop «إذا» and «تقدّم» are still offered`, inner && inner.includes('if') && inner.includes('fd'), JSON.stringify(inner));
    // add «تقدّم» inside the 5th loop with the mouse
    const add5 = ".add[data-list='0.0.0.0.0.']";
    await p.evaluate(a => document.querySelector(a + ' > .addbtn').scrollIntoView({ block: 'center' }), add5);
    await p.click(add5 + ' > .addbtn'); await sleep(250); await p.click(add5 + " > .addmenu [data-add='fd']"); await sleep(300);
    const st = await p.evaluate(() => {
      const d = l => l.reduce((m, x) => Math.max(m, x.body ? 1 + d(x.body) : 0), 0);
      const blks = [...document.querySelectorAll('.blk.repeat')].map(e => [e.dataset.path, [...e.classList].find(c => /^lv\d$/.test(c)), e.querySelector(':scope > .hd .lvl')?.title || '', getComputedStyle(e).getPropertyValue('--k').trim(), parseFloat(getComputedStyle(e.querySelector(':scope > .body')).borderInlineStartWidth)]);
      const fd = document.querySelector(".blk[data-path='0.0.0.0.0.0']"), r = fd && fd.getBoundingClientRect(), pr = document.querySelector('#prog, .prog, #program')?.getBoundingClientRect();
      return { depth: d(prog), blks, fdW: r ? Math.round(r.width) : 0, fdIn: r && pr ? r.left >= pr.left - 1 && r.right <= pr.right + 1 : true, vw: innerWidth, sw: document.documentElement.scrollWidth };
    });
    ok(`build (${tag}): the program is 5 loops deep with «تقدّم» in the middle`, st.depth === 5 && st.blks.length === 5, JSON.stringify(st));
    ok(`build (${tag}): levels lv0…lv4`, JSON.stringify(st.blks.map(x => x[1])) === '["lv0","lv1","lv2","lv3","lv4"]', JSON.stringify(st.blks));
    const want = lang === 'ar' ? ['حلقة خارجية', 'حلقة داخلية', 'حلقة داخلية 3', 'حلقة داخلية 4', 'حلقة داخلية 5'] : ['outer loop', 'inner loop', 'inner loop 3', 'inner loop 4', 'inner loop 5'];
    ok(`build (${tag}): the labels`, JSON.stringify(st.blks.map(x => x[2])) === JSON.stringify(want), JSON.stringify(st.blks.map(x => x[2])));
    // the label is a small number 1…5; the words are its title and show in the bar of ▲▼✕ (owner chose 4-A, 19 Dec 2026)
    const nums = await p.evaluate(() => [...document.querySelectorAll('.blk.repeat > .hd .lvl')].map(e => e.textContent));
    ok(`build (${tag}): the label is the level number`, nums.join(',') === '1,2,3,4,5', nums.join(','));
    ok(`build (${tag}): five different colours`, new Set(st.blks.map(x => x[3])).size === 5, JSON.stringify(st.blks.map(x => x[3])));
    // owner, 19 Dec 2026: the side bar gets thinner with each level (computer 22 16 11 8 6, phone 14 10 7 5 4)
    const bw = st.blks.map(x => x[4]), wantBw = mob ? [14, 10, 7, 5, 4] : [22, 16, 11, 8, 6];
    ok(`build (${tag}): the side bar gets thinner with each level`, JSON.stringify(bw) === JSON.stringify(wantBw), JSON.stringify(bw));
    ok(`build (${tag}): the innermost block is wide enough to use (≥ 150 px) and inside the program`, st.fdW >= 150 && st.fdIn, JSON.stringify([st.fdW, st.fdIn]));
    if (mob) ok(`build (${tag}): no sideways scrolling on the phone`, st.sw <= st.vw + 1, JSON.stringify([st.sw, st.vw]));
    await p.evaluate(() => document.querySelector(".blk[data-path='0.0.0.0.0.0']").scrollIntoView({ block: 'center' }));
    await p.screenshot({ path: OUT + `nest_build_${tag}.png` });
    // the code view: counters only when a lap is asked; ask the lap of every level with «إذا» inside the 5th loop
    await p.evaluate(() => { const l5 = prog[0].body[0].body[0].body[0].body[0].body; for (let v = 0; v < 5; v++) l5.push(IF("eq", 1, [], [], v)); changed(); });
    const lapOpts = await p.evaluate(() => [...document.querySelectorAll(".blk[data-path='0.0.0.0.0.1'] select[data-k='lv'] option")].map(o => o.textContent));
    const wantOpts = lang === 'ar' ? ['الداخلية', 'رقم 4', 'رقم 3', 'رقم 2', 'الخارجية'] : ['inner', 'no. 4', 'no. 3', 'no. 2', 'outer'];
    ok(`code (${tag}): «إذا» lets you pick the lap of any of the 5 loops`, JSON.stringify(lapOpts) === JSON.stringify(wantOpts), JSON.stringify(lapOpts));
    const py = await p.evaluate(() => pyProgram());
    const fors = (py.match(/for (\w+) in range/g) || []).map(s => s.split(' ')[1]);
    ok(`code (${tag}): Python counters i, j, k, m, n`, JSON.stringify(fors) === '["i","j","k","m","n"]', JSON.stringify(fors) + '\n' + py);
    const ifs = (py.match(/if (\w+) == 1/g) || []).map(s => s.split(' ')[1]);
    ok(`code (${tag}): each «إذا» asks its own loop's counter`, JSON.stringify(ifs) === '["n","m","k","j","i"]', JSON.stringify(ifs));
    const pr = runPy('build_' + tag, py);
    ok(`code (${tag}): the Python runs`, pr.ok, pr.err);
    ok(`build (${tag}): no page errors`, !p.errs.length, p.errs.join(' | ')); await p.close();
  }

  // python: the page's printed lines = real Python
  { const p = await page('ar', false);
    const res = await p.evaluate(src => eval(src).map(([id, title, vs, pr]) => {
      vars = vs.map(([i, n, c]) => ({ id: i, name: n, code: c })); prog = JSON.parse(JSON.stringify(pr));
      const r = compile(prog, [], 1, vars);
      return { id, title, py: pyProgram(), err: r.err || '', out: r.out ? r.out.lines.map(l => l.s) : [], segs: r.segs.filter(s => !s[11]).length };
    }), PROGS);
    for (const c of res) {
      const py = runPy(c.id, c.py);
      ok(`python ${c.id} ${c.title}: the page runs it`, !c.err, c.err);
      ok(`python ${c.id} ${c.title}: page output = Python output (${py.out.length} lines)`, py.ok && py.out.length > 0 && JSON.stringify(py.out) === JSON.stringify(c.out), JSON.stringify({ page: c.out.slice(0, 12), py: py.out.slice(0, 12), err: py.err }));
    }
    const want = { n3: ['i1', 'j2', 'k3'], n4: null, n5: ['last 32', '32'], n5b: ['32'], n5w: null, n5f: ['105'] };
    for (const c of res) if (want[c.id]) {
      const o = c.id === 'n3' ? [...new Set(c.out)].sort() : c.out;
      ok(`python ${c.id}: expected lines ${JSON.stringify(want[c.id])}`, JSON.stringify(o) === JSON.stringify(want[c.id]), JSON.stringify(c.out));
    }
    ok('python n5: 32 lines drawn', res.find(c => c.id === 'n5').segs === 32, res.find(c => c.id === 'n5').segs);
    ok('python: no page errors', !p.errs.length, p.errs.join(' | ')); await p.close(); }

  // links: 5 loops open whole; a 6th loop is dropped
  { const nest = (n, inner) => n ? { t: 'repeat', n: 2, body: [nest(n - 1, inner)] } : inner;
    const fd = { t: 'fd', n: 10 };
    for (const [n, wantDepth, wantSegs] of [[5, 5, 32], [6, 5, 16]]) {
      const p = await page('ar', false, link({ p: [nest(n, fd)] }));
      await sleep(600);
      const st = await p.evaluate(() => { const d = l => l.reduce((m, x) => Math.max(m, x.body ? 1 + d(x.body) : 0), 0); const r = compile(prog, [], 1, vars); return { depth: d(prog), segs: r.segs.length, fd: JSON.stringify(prog).includes('"fd"') }; });
      ok(`links: a link with ${n} loops opens with ${wantDepth}`, st.depth === wantDepth, JSON.stringify(st));
      ok(`links: ${n} loops — ${n === 5 ? '«تقدّم» kept, 32 lines' : 'the 6th loop and what is in it dropped'}`, n === 5 ? st.fd && st.segs === wantSegs : !st.fd, JSON.stringify(st));
      ok(`links (${n}): no page errors`, !p.errs.length, p.errs.join(' | ')); await p.close();
    }
  }

  // names: m and n are taken by the counters
  { const p = await page('en', false);
    const r = await p.evaluate(() => ['m', 'n', 'i', 'k', 'mm', 'count'].map(c => [c, codeOk(c)]));
    ok('names: m, n, i, k are reserved; mm and count are allowed', JSON.stringify(r) === '[["m",false],["n",false],["i",false],["k",false],["mm",true],["count",true]]', JSON.stringify(r));
    await p.close(); }

  await b.close();
  console.log(R.join('\n')); console.log(R.filter(x => x.startsWith('PASS')).length, 'pass /', R.length);
  if (R.some(x => x.startsWith('FAIL'))) process.exit(1);
})().catch(e => { console.log(R.join('\n')); console.error('CRASH', e); process.exit(1); });
