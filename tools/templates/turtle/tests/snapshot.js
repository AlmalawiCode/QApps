// Snapshot of what the page shows for every example, in Arabic and English:
// the finished drawing (canvas pixels), the Python and Logo text, the blocks, the info line, each example card.
// Math.random is replaced by a fixed sequence, so «random colours» draw the same each time, and the real-time values
// («الثانية الآن» …) are fixed at 10:10:30 (window.TURTLE_TEST_TIME).
// Live examples (endless loops, «طالما», «انتظر») are captured when the first real wait starts, or when they end.
// The blocks are compared WITHOUT the ＋ menus (they list every kind, so a new kind changes them all) and with the small
// loop-kind switch («كرّر ▾») replaced by its word: everything else in the blocks must stay the same.
// usage: node snapshot.js <out.json> [compare-with.json]   (with a second file: prints the differences, exit 1 if any)
const { URL0, OUT, sleep, launch } = require('./lib');
const fs = require('fs'), crypto = require('crypto');
const [out, ref] = process.argv.slice(2);
const h = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 12);
(async () => {
  const br = await launch(), errs = [], res = {};
  for (const lang of ['ar', 'en']) {
    const pg = await br.newPage(); await pg.setViewport({ width: 1400, height: 1000 });
    pg.on('pageerror', e => errs.push(lang + ': ' + e)); pg.on('console', m => { if (m.type() === 'error') errs.push(lang + ' console: ' + m.text()); });
    await pg.evaluateOnNewDocument(() => { let a = 7; Math.random = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; window.TURTLE_TEST_TIME = [10, 10, 30]; });
    await pg.goto(URL0 + '?lang=' + lang, { waitUntil: 'networkidle0' });
    await pg.evaluate(() => { const s = document.getElementById('speed'); s.value = s.max; s.dispatchEvent(new Event('input')); });
    const cards = await pg.evaluate(() => [...document.querySelectorAll('.excard')].map(c => [c.dataset.ex, c.outerHTML + c.querySelector('canvas').toDataURL()]));
    for (const [i, s] of cards) res[`${lang}:card${i}`] = h(s);
    res[lang + ':sections'] = await pg.evaluate(() => [...document.querySelectorAll('.exsec')].map(s => s.textContent + ':' + [...s.nextElementSibling.querySelectorAll('[data-ex]')].map(c => c.dataset.ex).join(',')).join(' | '));
    const n = await pg.$$eval('[data-ex]', x => x.length);
    for (let i = 0; i < n; i++) {
      await pg.evaluate(i => document.querySelector(`[data-ex="${i}"]`).click(), i);
      let done = false;
      for (let k = 0; k < 400 && !done; k++) {
        await sleep(40);
        done = await pg.evaluate(() => /من جديد|again/i.test(document.getElementById('run').textContent) ? true
          : typeof job === 'object' && job && job.live && job.pend && job.pend.until ? 'wait' : false);
      }
      const r = await pg.evaluate(() => {
        const code = k => { document.querySelector(`[data-code="${k}"]`).click(); return document.getElementById('code').textContent; };
        const prog = document.getElementById('prog').cloneNode(true);
        prog.querySelectorAll('.addmenu').forEach(m => { m.innerHTML = ''; });
        prog.querySelectorAll('.lpick').forEach(p => p.replaceWith(document.createTextNode(p.querySelector('button').firstChild.textContent)));
        return { py: code('py'), logo: code('logo'), ink: document.getElementById('ink').toDataURL(), prog: prog.innerHTML,
          info: document.getElementById('info').textContent, vars: document.getElementById('varsBox').innerText, from: document.getElementById('from').textContent };
      });
      res[`${lang}:${i}`] = { done, py: h(r.py), logo: h(r.logo), ink: h(r.ink), prog: h(r.prog), info: r.info, vars: h(r.vars), from: h(r.from) };
      fs.writeFileSync(OUT + `snap_${lang}_ex${i}.py`, r.py);
      await pg.evaluate(() => { if (typeof liveStop === 'function') liveStop(true); });
    }
    await pg.close();
  }
  fs.writeFileSync(out, JSON.stringify({ res, errs }, null, 1));
  console.log(Object.keys(res).length, 'entries; page errors:', errs.length ? errs : 'none');
  await br.close();
  if (ref) {
    const a = JSON.parse(fs.readFileSync(ref, 'utf8')).res, diff = [];
    for (const k of new Set([...Object.keys(a), ...Object.keys(res)])) if (JSON.stringify(a[k]) !== JSON.stringify(res[k])) diff.push(k);
    console.log(diff.length ? 'DIFFERENT: ' + diff.join(', ') : `IDENTICAL to ${ref} (${Object.keys(res).length} entries)`);
    if (diff.length || errs.length) process.exit(1);
  }
})().catch(e => { console.error('CRASH', e); process.exit(1); });
