// 🎲 the random number (owner, 20 Dec 2026), each case with its expected result:
//   engine   «🎲 X = عدد عشوائي من 20 إلى 150» in «كرّر 200»: every value 20…150, both ends can come, several different values;
//            the same seed gives the same numbers (step by step = drawing); another seed other numbers
//   box      «تقدّم 🎲 10…60» in «كرّر 300»: every line 10…60 long, a new length per lap; «كرّر 🎲 3…3» = 3 laps exactly
//   errors   from 9 to 2 → a ValueError message naming both numbers; a variable with 2.5 → a TypeError message
//   step     the «🎲 X =» step shows «اختار» and the value; a box step lists the number it picked
//   code     Python: import random + random.randint(20, 150) / t.forward(random.randint(10, 60)); Logo: 20 + RANDOM 131, (10 + RANDOM 51)
//   link     a program with both kinds goes through #p=… unchanged; an old link with no «=» line still gets its start lines
//   editor   ＋ menu «متغيّر = عدد عشوائي» (no variable yet → the name window first); the number window «🎲 عشوائي» turns a box into
//            «🎲 [10] إلى [100]»; typing in the two boxes changes the range; ▾ «رقم» goes back to one number; questions, the timer and
//            «اطبع» have no 🎲; computer + phone, screenshots in tests/out/
// Exit 1 if anything fails.
const { URL0, OUT, sleep, launch, link } = require('./lib');
(async () => {
  const br = await launch(); let fails = 0, n = 0; const errs = [];
  const ok = (c, m) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
  for (const dev of ['pc', 'phone', 'tablet']) {
    const mob = dev !== 'pc';
    const pg = await br.newPage(); pg.on('pageerror', e => errs.push(e.message));
    await pg.setViewport(dev === 'phone' ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : dev === 'tablet' ? { width: 820, height: 1180, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1400, height: 1000 });
    await pg.goto(URL0 + '?lang=ar', { waitUntil: 'load' }); await sleep(700);
    const progTab = () => pg.evaluate(() => { const t = [...document.querySelectorAll('button,[role=tab]')].find(e => /🧩/.test(e.textContent)); t && t.click(); });
    const tap = async s => { await pg.$eval(s, el => el.scrollIntoView({ block: 'center' })); await sleep(80); if (mob) await pg.tap(s); else await pg.click(s); await sleep(250); };
    if (dev === 'pc') {
      const r = await pg.evaluate(() => {
        const V1 = [{ id: "v1", name: "الطول", code: "size" }], o = {};
        const p1 = [{ t: "repeat", n: 200, body: [RNDSET("v1", 20, 150), PRINT(VL("$v1"))] }];
        const a = compile(p1, null, 77, V1), b = compile(p1, null, 77, V1), c = compile(p1, null, 78, V1);
        const nums = j => j.out.lines.map(l => +String(l.s || l).trim());
        o.vals = nums(a); o.same = JSON.stringify(nums(a)) === JSON.stringify(nums(b)); o.other = JSON.stringify(nums(a)) !== JSON.stringify(nums(c));
        const p2 = [{ t: "repeat", n: 300, body: [FD(RND(10, 60)), TURN(90)] }], j2 = compile(p2, null, 5);
        o.lens = j2.segs.map(s => Math.round(Math.hypot(s[2] - s[0], s[3] - s[1]) * 1000) / 1000);
        o.ends = [...new Set(compile([R(200, RNDSET("v1", 1, 3), PRINT(VL("$v1")))], null, 3, V1).out.lines.map(l => +String(l.s || l).trim()))].sort();
        o.laps3 = compile([R(RND(3, 3), FD(10))], null, 1).segs.length;
        o.bad = compile([RNDSET("v1", 9, 2)], null, 1, V1).err || "";
        o.frac = compile([ASG("v1", 2.5), RNDSET("v1", "$v1", 9)], null, 1, V1).err || "";
        vars = V1; const tr = []; compile([R(3, RNDSET("v1", 1, 6), FD(RND(10, 20)))], tr, 9, V1);
        o.stepR = tr.filter(e => e.kind === "rnd").map(e => stepText(e)); o.stepF = tr.filter(e => e.kind === "fd").map(e => e.rv);
        prog = [R(5, RNDSET("v1", 20, 150), FD(RND(10, 60)), S("sq", "$v1"))]; vars = V1; render();
        codeKind = "python"; renderCode(); o.py = $("code").textContent; codeKind = "logo"; renderCode(); o.logo = $("code").textContent;
        saveHash(); o.hash = location.hash; const before = JSON.stringify(prog);
        prog = []; vars = []; loadHash(); o.round = JSON.stringify(prog) === before;
        return o;
      });
      ok(r.vals.length === 200 && r.vals.every(v => Number.isInteger(v) && v >= 20 && v <= 150), `200 picks, all whole numbers 20…150 (min ${Math.min(...r.vals)}, max ${Math.max(...r.vals)})`);
      ok(new Set(r.vals).size > 50, `many different values (${new Set(r.vals).size})`);
      ok(JSON.stringify(r.ends) === '[1,2,3]', `1…3: both ends come (${r.ends})`);
      ok(r.same && r.other, 'same seed = same numbers; another seed = other numbers');
      ok(r.lens.length === 300 && r.lens.every(v => Number.isInteger(v) && v >= 10 && v <= 60) && new Set(r.lens).size > 20, `«تقدّم 🎲 10…60»: 300 lines, all 10…60, ${new Set(r.lens).size} different lengths`);
      ok(r.laps3 === 3, `«كرّر 🎲 3…3» = 3 laps (${r.laps3})`);
      ok(/9/.test(r.bad) && /2/.test(r.bad) && /ValueError/.test(r.bad), `from 9 to 2: «${r.bad}»`);
      ok(/TypeError/.test(r.frac), `2.5 as a limit: «${r.frac}»`);
      ok(r.stepR.length === 3 && r.stepR.every(s => /اختار/.test(s) && /الآن/.test(s)), `«🎲 X =» step: «${r.stepR[0].replace(/<[^>]+>/g, " ")}»`);
      ok(r.stepF.length === 3 && r.stepF.every(v => Array.isArray(v) && v.length === 1 && v[0] >= 10 && v[0] <= 20), `box step keeps its number: ${JSON.stringify(r.stepF)}`);
      ok(/^import random/m.test(r.py) && /size = random\.randint\(20, 150\)/.test(r.py) && /t\.forward\(random\.randint\(10, 60\)\)/.test(r.py), 'Python: import random, randint in the line and in the box');
      ok(/MAKE "size 20 \+ RANDOM 131/.test(r.logo) && /FD \(10 \+ RANDOM 51\)/.test(r.logo), 'Logo: 20 + RANDOM 131, FD (10 + RANDOM 51)');
      ok(r.round, 'share link keeps both kinds unchanged');
      // an old link (variables, no «=» line) still gets its start line; a new one with only 🎲 does not get «X = 0» added
      const old = await pg.evaluate(l => { location.hash = l; loadHash(); return prog.map(b => b.t).join(","); }, link({ v: [{ id: "v1", name: "س", code: "x" }], p: [{ t: "fd", n: "$v1" }] }));
      ok(old.startsWith("asg"), `old link: start line added (${old})`);
      const neu = await pg.evaluate(l => { location.hash = l; loadHash(); return prog.map(b => b.t).join(","); }, link({ v: [{ id: "v1", name: "س", code: "x" }], p: [{ t: "rnd", v: "v1", lo: 1, hi: 9 }, { t: "fd", n: "$v1" }] }));
      ok(neu === "rnd,fd", `new link with 🎲: nothing added (${neu})`);
      const bad = await pg.evaluate(l => { location.hash = l; loadHash(); return JSON.stringify(prog); }, link({ p: [{ t: "fd", n: { r: [-99999, "x"] } }] }));
      ok(bad === JSON.stringify([{ t: "fd", n: { r: [-1000, 1000] } }]), `a wild 🎲 in a link is made safe (forward limits ±1000): ${bad}`);
    }
    // ---- the editor: start empty, add «تقدّم», turn it into 🎲 with the number window
    await pg.evaluate(() => { prog = []; vars = []; render(); }); if (mob) { await progTab(); await sleep(300); }
    await tap(".add > .addbtn"); await tap(".add > .addmenu [data-add='fd']");
    await tap(".blk[data-path='0'] input.numbox");
    const hasR = await pg.$('#numpop:not([hidden]) [data-prnd]');
    ok(!!hasR, `${dev}: the number window has «🎲 عشوائي»`);
    await pg.screenshot({ path: OUT + `random_pop_${dev}.png` });
    await tap('#numpop [data-prnd]');
    let st = await pg.evaluate(() => JSON.stringify(prog[0].n));
    ok(st === '{"r":[1,100]}', `«تقدّم» became 🎲 1…100 (${st})`);
    await pg.evaluate(() => { const i = document.querySelector(".blk[data-path='0'] input[data-ri='1']"); i.value = "250"; i.dispatchEvent(new Event("change", { bubbles: true })); });
    st = await pg.evaluate(() => JSON.stringify(prog[0].n));
    ok(st === '{"r":[1,250]}', `typing 250 in «إلى» (${st})`);
    // ＋ «متغيّر = عدد عشوائي» with no variable: the name window first
    await tap(".add.lab > .addbtn, .add > .addbtn"); await tap(".addmenu:not([hidden]) [data-add='rnd']");
    const dlg = await pg.evaluate(() => $("varDlg").open);
    ok(dlg, 'no variable yet: the name window opens');
    await pg.type('#varName', 'الطول'); await pg.evaluate(() => varDone(true)); await sleep(300);
    st = await pg.evaluate(() => JSON.stringify(prog[1]));
    ok(st === '{"t":"rnd","v":"v1","lo":1,"hi":100}', `new line: ${st}`);
    // ▾ of the 🎲 box: «رقم» goes back to one number (the biggest of the range)
    await tap(".blk[data-path='0'] [data-vopen]"); await tap(".blk[data-path='0'] .vmenu [data-vset='']");
    st = await pg.evaluate(() => JSON.stringify(prog[0].n));
    ok(st === '250', `▾ «رقم» → ${st}`);
    // no 🎲 in a question, the timer or «اطبع»
    await pg.evaluate(() => { prog = [RNDSET("v1", 1, 6), Object.assign(IF("lt", 3, [], []), { on: "$v1" }), EVERY(1), PRINT(VL("$v1"))]; render(); });
    const no = await pg.evaluate(() => [".blk.cond", ".blk.loop", ".blk.print"].map(s => document.querySelectorAll(s + " [data-vset='@rnd']").length));
    ok(no.every(x => x === 0), `no 🎲 in question / timer / print (${no})`);
    // the gallery examples draw, and the screen looks right
    for (const k of [85, 86, 87, 88, 89, 90, 91, 92]) {
      await pg.evaluate(k => { const x = EXAMPLES[k]; vars = (x.v || []).map(v => ({ id: v.id, name: L === "ar" ? v.ar : v.en, code: v.code })); prog = JSON.parse(JSON.stringify(x.p)); render(); start(); }, k);
      await sleep(2500);
      const j = await pg.evaluate(() => ({ segs: job && job.segs.length, err: job && job.err }));
      ok(j.segs >= (k >= 88 && k <= 90 ? 1 : 10) && !j.err, `${dev}: example ${k} draws ${j.segs} lines, no error`);
      await pg.screenshot({ path: OUT + `random_ex${k}_${dev}.png` });
      if (mob) {                                     // the note above never covers «📦 اسحب متغيّرًا» (a wide program squeezed it, 20 Dec 2026)
        const g = await pg.evaluate(() => { const f = document.querySelector('.panel > .from'), v = $('vchips'); return !f || v.hidden ? null : [f.getBoundingClientRect().bottom, v.getBoundingClientRect().top, f.scrollHeight, f.clientHeight]; });
        ok(!g || (g[0] <= g[1] + 0.5 && g[2] <= g[3] + 1), `${dev}: example ${k}: the note ends above the variable row ${JSON.stringify(g)}`);
      }
    }
    await pg.close();
  }
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  console.log(`${n - fails} pass / ${n}`); await br.close(); process.exit(fails ? 1 : 0);
})();
