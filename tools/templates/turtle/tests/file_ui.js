// «💾 احفظ / افتح» (owner, 20 Dec 2026), each with an expected result; computer + phone:
//   save   — a name is typed, «💾 احفظ في جهازي» gives the file "<name>.turtle" holding the name and the program; the link holds the name
//   blank  — «ابدأ من الصفر» clears the name and the program; saving an empty program says what is missing (no file)
//   open   — the saved file opens: same program, the name beside «برنامجك», the window closes, it is drawn (phone: the 🎨 tab)
//   spin   — while a file is read, «📂» shows its spinner at once
//   undo   — «↶ تراجع» after opening brings back the program that was there
//   wrong  — a file that is not a turtle program: a clear message, the program is unchanged
// Exit 1 if anything fails.
const { URL0, OUT, sleep, launch } = require('./lib');
const fs = require('fs');
const R = []; const ok = (name, cond, info = '') => R.push((cond ? 'PASS ' : 'FAIL ') + name + (info ? ' — ' + String(info).slice(0, 220) : ''));
(async () => {
  const b = await launch();
  for (const [tag, vp] of [['pc', { width: 1280, height: 800 }], ['phone', { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]]) {
    const p = await b.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.setViewport(vp);
    await p.evaluateOnNewDocument(() => {               // catch the download: keep its name and its text
      const c = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () { if (this.download) { window.__dl = { name: this.download, href: this.href }; return; } return c.call(this); };
    });
    await p.goto(URL0 + '?lang=ar', { waitUntil: 'networkidle0' }); await sleep(1200);
    if (tag === 'phone') { await p.tap('[data-tab=code]'); await sleep(300); }
    const prog0 = await p.evaluate(() => JSON.stringify(prog));
    await p.click('#fileOpen'); await sleep(300);
    await p.type('#fName', 'بيت سارة');
    await p.click('#fSave'); await sleep(500);
    const dl = await p.evaluate(async () => window.__dl && { name: window.__dl.name, text: await (await fetch(window.__dl.href)).text() });
    let d = {}; try { d = JSON.parse(dl.text); } catch (e) {}
    ok(`${tag} save: the file «بيت سارة.turtle» holds the name and the program`, dl && dl.name === 'بيت سارة.turtle' && d.app === 'qeuapps.com/turtle' && d.name === 'بيت سارة' && JSON.stringify(d.p) === prog0, dl && dl.name);
    const fileP = OUT + `saved_${tag}.turtle`; fs.writeFileSync(fileP, dl ? dl.text : '');
    const hashName = await p.evaluate(() => { try { return dec(location.hash.match(/p=([A-Za-z0-9_-]+)/)[1]).n; } catch (e) { return null; } });
    ok(`${tag} save: the 🔗 link carries the name`, hashName === 'بيت سارة', hashName);
    ok(`${tag} save: the name shows beside «برنامجك»`, await p.$eval('#pname', e => !e.hidden && e.textContent.includes('بيت سارة')));
    await p.click('#fClose'); await sleep(200);

    await p.click('#blank'); await sleep(300);
    ok(`${tag} blank: no program, no name`, await p.evaluate(() => prog.length === 0 && progName === '' && document.getElementById('pname').hidden));
    await p.click('#fileOpen'); await sleep(300);
    await p.evaluate(() => { window.__dl = null; }); await p.click('#fSave'); await sleep(300);
    ok(`${tag} empty: says what is missing, no file`, await p.evaluate(() => !window.__dl && /فارغ/.test(document.getElementById('fErr').textContent)));

    // open the saved file (reading is slowed a little so the spinner can be seen)
    await p.evaluate(() => { const t = File.prototype.text; File.prototype.text = function () { return new Promise(r => setTimeout(() => r(t.call(this)), 600)); }; });
    const [ch] = await Promise.all([p.waitForFileChooser(), p.click('#fOpen')]);
    await ch.accept([fileP]); await sleep(200);
    ok(`${tag} spin: «📂» shows its spinner at once`, await p.evaluate(() => !!document.querySelector('#fOpen .spin') && document.getElementById('fOpen').disabled));
    await sleep(1500);
    const st = await p.evaluate(() => ({ same: JSON.stringify(prog), name: progName, open: document.getElementById('fileDlg').open, tab: document.body.dataset.tab || '', drawn: !!(job && job.segs && job.segs.length) }));
    ok(`${tag} open: the same program and its name; the window closes; it is drawn` + (tag === 'phone' ? ' (🎨 tab)' : ''),
      st.same === prog0 && st.name === 'بيت سارة' && !st.open && st.drawn && (tag !== 'phone' || st.tab === 'draw'), JSON.stringify(Object.assign({}, st, { same: st.same === prog0 })));
    if (tag === 'phone') { await p.tap('[data-tab=code]'); await sleep(300); }
    await p.click('#undo'); await sleep(300);
    ok(`${tag} undo: «تراجع» brings back the empty program from before`, await p.evaluate(() => prog.length === 0));

    // a wrong file
    const badP = OUT + 'not_a_program.turtle'; fs.writeFileSync(badP, 'hello, this is not JSON');
    await p.click('#fileOpen'); await sleep(300);
    const before = await p.evaluate(() => JSON.stringify(prog));
    const [ch2] = await Promise.all([p.waitForFileChooser(), p.click('#fOpen')]);
    await ch2.accept([badP]); await sleep(1200);
    const w = await p.evaluate(() => ({ msg: document.getElementById('fErr').textContent, same: JSON.stringify(prog), open: document.getElementById('fileDlg').open, busy: !!document.querySelector('#fOpen .spin') }));
    ok(`${tag} wrong: a clear message, the program unchanged, the spinner gone`, /ليس برنامج سلحفاة/.test(w.msg) && w.same === before && w.open && !w.busy, w.msg);
    await p.screenshot({ path: OUT + `file_${tag}.png` });
    ok(`${tag}: no page errors`, !p.errs.length, p.errs.join(' | ')); await p.close();
  }
  await b.close();
  console.log(R.join('\n')); console.log(R.filter(x => x.startsWith('PASS')).length, 'pass /', R.length);
  if (R.some(x => x.startsWith('FAIL'))) process.exit(1);
})().catch(e => { console.log(R.join('\n')); console.error('CRASH', e); process.exit(1); });
