// Hash of what compile() makes for every example (segments, with a fixed seed), straight from the page's globals.
// Also the printed lines («🖨 اطبع»: out) for examples that print.
// usage: node vhash.js <out.json> [compare-with.json]   (with a second file: exit 1 if any example differs)
const { URL0, launch } = require('./lib');
const fs = require('fs'), crypto = require('crypto');
const [out, ref] = process.argv.slice(2);
(async () => {
  const br = await launch();
  const pg = await br.newPage(); await pg.setViewport({ width: 1400, height: 1000 });
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.evaluateOnNewDocument(() => { window.TURTLE_TEST_TIME = [10, 10, 30]; });   // real-time values fixed at 10:10:30
  await pg.goto(URL0 + '?lang=ar', { waitUntil: 'networkidle0' });
  const res = await pg.evaluate(() => EXAMPLES.map(x => {           // EXAMPLES and compile are globals of the page scripts
    const c = x.v !== undefined ? compile(x.p, null, 12345, x.v) : compile(x.p, null, 12345);
    const r3 = v => typeof v === "number" ? Math.round(v * 1000) / 1000 : v;
    const extra = c.out && c.out.n ? { out: c.out.lines.map(l => l.s).join("\n") } : {};   // only examples that print (old entries stay the same)
    return Object.assign({ en: x.en, err: c.err || null, n: c.segs.length, ink: c.segs.filter(s => s[4]).length,
      // a written text («اكتب على الورقة») adds its text, size and angle (old examples have none, so their hashes stay)
      j: JSON.stringify(c.segs.map(s => [s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7], s[8]].concat(s[11] ? [s[11].s, s[11].size, s[11].a] : []).map(r3))),
      pj: JSON.stringify(c.segs.filter(s => s[4]).map(s => [s[0], s[1], s[2], s[3], s[4], s[7], s[8]].map(r3))) }, extra);
  }));
  for (const r of res) { r.h = crypto.createHash('sha1').update(r.j).digest('hex').slice(0, 12); r.ph = crypto.createHash('sha1').update(r.pj).digest('hex').slice(0, 12); delete r.j; delete r.pj; }
  fs.writeFileSync(out, JSON.stringify({ res, errs }, null, 1));
  console.log(res.length, 'examples; page errors:', errs.length ? errs : 'none');
  await br.close();
  if (ref) {
    const a = JSON.parse(fs.readFileSync(ref, 'utf8')).res;
    const same = res.filter((r, i) => JSON.stringify(r) === JSON.stringify(a[i])).length;
    console.log(`compile() identical for ${same} of ${Math.max(a.length, res.length)} examples`);
    if (same !== a.length || a.length !== res.length || errs.length) process.exit(1);
  }
})().catch(e => { console.error('CRASH', e); process.exit(1); });
