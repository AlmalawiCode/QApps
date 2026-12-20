// «كرّر» limit (owner, 20 Dec 2026: «raise it to 10,000»; it was 360), each with an expected result:
//   360, 1000, 10000 laps — every lap runs (one line per lap)
//   10001 laps            — no drawing; a message names the limit and the count; the «كرّر» line is the error line
//   a variable = 20000    — the same message with 20000 (never cut silently)
//   -3 laps               — no laps, no error (as Python range(-3))
//   the number box        — its max is 10000
// Exit 1 if anything fails.
const { URL0, sleep, launch } = require('./lib');
(async () => {
  const br = await launch(); const pg = await br.newPage(); const errs = []; let fails = 0, n = 0;
  pg.on('pageerror', e => errs.push(e.message));
  const ok = (c, m) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
  await pg.goto(URL0 + '?lang=ar', { waitUntil: 'load' }); await sleep(600);
  const r = await pg.evaluate(() => {
    const mk = k => [{ t: "repeat", n: k, body: [{ t: "fd", n: 1 }, { t: "turn", dir: "r", deg: 1 }] }];
    const out = {};
    for (const k of [360, 1000, 10000, 10001, -3]) { const j = compile(mk(k)); out[k] = { segs: j.segs.length, err: j.err || "", path: j.errPath }; }
    const j = compile([{ t: "asg", v: "v1", x: [20000] }, { t: "repeat", n: "$v1", body: [{ t: "fd", n: 1 }] }], false, 1, [{ id: "v1", name: "ن", code: "n" }]);
    out.var = { err: j.err || "", path: j.errPath };
    return { out, lim: LIMITS.repeat };
  });
  const o = r.out;
  ok(r.lim === 10000, `LIMITS.repeat is 10000 (${r.lim})`);
  for (const k of [360, 1000, 10000]) ok(o[k].segs === k && !o[k].err, `${k} laps: ${o[k].segs} lines, no error`);
  ok(o[10001].segs === 0 && /10000/.test(o[10001].err) && /10001/.test(o[10001].err) && o[10001].path === "0", `10001 laps: message «${o[10001].err}», line ${o[10001].path}`);
  ok(/10000/.test(o.var.err) && /20000/.test(o.var.err) && o.var.path === "1", `variable 20000: message «${o.var.err}», line ${o.var.path}`);
  ok(o[-3].segs === 0 && !o[-3].err, '-3 laps: nothing, no error');
  await pg.evaluate(() => { prog = [{ t: "repeat", n: 4, body: [] }]; render(); });
  const mx = await pg.$eval('#prog .blk input[data-k="n"]', el => el.max).catch(() => null);
  ok(mx === "10000", `the count box max is 10000 (${mx})`);
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  console.log(`${n - fails} pass / ${n}`); await br.close(); process.exit(fails ? 1 : 0);
})();
