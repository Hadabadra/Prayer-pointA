// בדיקת הלימוד משני מחשבים, עם אוצריא מדומה וגשר מדומה: node tools/test-chavruta.js [תמונה.png]
// צריך playwright ו-Chrome (CHROME=נתיב). בודק מתי מנוע הסנכרון רץ, ומה קורה כשמכבים אותו.
const path = require('path'), { chromium } = require('playwright'), src = 'file://' + path.resolve(__dirname, '../src');
function stub(o) {
  const P = [], H = {}, S = window.__S = o.store || {}; window.__calls = []; window.__http = []; window.__co = Object.assign({ app: 'chavruta-companion', paired: false, deviceName: 'המחשב שלי', peers: [], remote: null, remoteSequence: 0, syncLocation: true, closePolicy: 'ask', deskCount: 0, lanBound: true, links: [{ sending: true }], datagramsReceived: 5 }, o.co);
  const ok = d => ({ success: true, data: d }), ws = { id: '1', name: 'ראשי' };
  window.Otzaria = {
    on: (e, f) => (H[e] = H[e] || []).push(f), off: (e, f) => { H[e] = (H[e] || []).filter(x => x !== f); },
    call: (m, p) => {
      if (m === 'network.fetchStream') return (async function* () {
        const u = new URL(p.url), c = window.__co, b = p.body ? JSON.parse(p.body) : null; window.__http.push([u.port, u.pathname, b]);
        if (o.noBridge || u.port !== '45871') throw new Error('connection refused');
        if (u.pathname === '/room') { c.paired = !!b.code; }
        let r = Object.assign({}, c); if (u.pathname === '/events') { const own = u.searchParams.get('instance'), since = +u.searchParams.get('since'); window.__inst = own; await new Promise(z => setTimeout(z, since < 0 ? 5 : 150)); r = Object.assign({}, c, { engineMine: true, hasUpdate: c.remoteSequence > since && !!c.remote, desk: { open: [], close: [] } }); }
        if (u.pathname === '/startup') r = { supported: true, enabled: true };
        yield { type: 'response', ok: true, status: 200 }; yield { type: 'data', body: JSON.stringify(r) };
      })();
      return (async () => {
        window.__calls.push([m, p]);
        if (m === 'storage.get') return ok(p.key in S ? JSON.parse(JSON.stringify(S[p.key])) : null); if (m === 'storage.set') { S[p.key] = p.value; return ok(true); } if (m === 'storage.remove') { delete S[p.key]; return ok(true); } if (m === 'storage.list') return ok(Object.keys(S));
        if (m === 'plugin.listInstalled') return o.listFail ? { success: false, error: 'x' } : ok(o.plugins || []); if (m === 'app.getGrantedPermissions') return ok({ permissions: o.perms });
        if (m === 'workspace.getActive') return ok(ws); if (m === 'workspace.create') { ws.name = p.name; return ok(ws); } if (m === 'workspace.list') return ok([ws]);
        if (m === 'reader.getCurrentState') return ok({ openTabs: ws.name === 'ראשי' ? [{ type: 'text', bookId: 'ברכות', index: 3 }] : [] }); if (m === 'reader.getCurrentRef') return ok({ currentBookId: 'ברכות', currentIndex: 3 }); if (/^(reader|ui|notifications|publishedData|plugin)\./.test(m)) return ok(true);
        return { success: false, error: 'not_supported' };
      })();
    }
  };
  window.__fire = (e, d) => (H[e] || []).forEach(f => f(d));
}
const BASE = ['network.localhost', 'reader.open', 'navigation.write', 'workspace.read', 'workspace.manage', 'events.subscribe:reader.current_ref_changed'], KEEP = ['app.run_on_startup', 'app.background_keep_alive'], ORIG = [{ pluginId: 'io.github.yehudazakesh.chavruta', enabled: true }];
const conf = x => Object.assign({ v: 6, sedarim: [{ id: 's1', name: 'סדר א׳', from: '09:00', to: '13:00', days: [0, 1, 2, 3, 4] }], wizardDone: true, migrated: true, cats: [], goals: [], nav: 'side', show: { splash: false } }, x);
(async () => {
  const br = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' }), errs = []; let bad = 0;
  const t = (n, v) => { if (!v) bad++; console.log((v ? 'ok   ' : 'FAIL ') + n); };
  async function open(page, o, lang) { const c = await br.newContext({ viewport: { width: 1200, height: 1500 } }), p = await c.newPage(); p.on('pageerror', e => errs.push(o.n + ': ' + e.message)); if (lang) await p.addInitScript(l => { try { localStorage.setItem('avrech-lang', l); } catch (e) {} }, lang);
    await p.addInitScript(stub, Object.assign({}, o, { store: Object.assign({ 'a:conf': conf(o.conf), 'a:exp': 1, 'x:ver': '0.21.0', 'x:vern': '0.21.0' }, o.store) })); await p.goto(src + '/' + page); await p.evaluate(b => window.__fire('plugin.boot', { app: { runMode: b ? 'background' : 'foreground' }, theme: null }), page === 'background.html'); await p.waitForTimeout(1300); await p.evaluate(() => document.querySelectorAll('.a-dlg-bg').forEach(d => d.remove())); return p; }
  const run = p => p.evaluate(() => [ZR.why(), SyncEngine.running]), chav = async p => { await p.evaluate(() => A.go('chav')); await p.waitForTimeout(700); };
  let p = await open('background.html', { n: 'idle', perms: BASE.concat(KEEP) }); t('רקע, בלי כניסה לחברותא: לא רץ, ואין פנייה לגשר', (await run(p)) + '' === 'idle,false' && !(await p.evaluate(() => __http.length)));
  p = await open('background.html', { n: 'bg-off', perms: BASE.concat(KEEP), conf: { zkOff: true }, store: { 'x:zkOn': true } }); t('רקע, המתג כבוי: לא רץ, ואין פנייה לגשר', (await run(p)) + '' === 'off,false' && !(await p.evaluate(() => __http.length)));
  p = await open('background.html', { n: 'bg-nokeep', perms: BASE.concat(KEEP[0]), store: { 'x:zkOn': true }, co: { paired: true } }); t('רקע, בלי הרשאת הרקע: לא רץ', (await run(p)) + '' === 'bg,false' && !(await p.evaluate(() => __http.length)));
  p = await open('background.html', { n: 'bg-run', perms: BASE.concat(KEEP), store: { 'x:zkOn': true }, co: { paired: true } }); t('רקע, עם ההרשאה: רץ, במזהה משלו', (await run(p)) + '' === 'run,true' && (await p.evaluate(() => __inst)) === 'background:avrech');
  p = await open('background.html', { n: 'bg-orig', perms: BASE.concat(KEEP), store: { 'x:zkOn': true }, co: { paired: true }, plugins: ORIG }); t('התוסף המקורי מותקן: לא רץ', (await run(p)) + '' === 'other,false');
  p = await open('background.html', { n: 'bg-disabled', perms: BASE.concat(KEEP), store: { 'x:zkOn': true }, co: { paired: true }, plugins: [Object.assign({}, ORIG[0], { enabled: false })] }); t('התוסף המקורי מותקן אבל כבוי: רץ', (await run(p)) + '' === 'run,true');
  p = await open('background.html', { n: 'bg-unknown', perms: BASE.concat(KEEP), store: { 'x:zkOn': true }, listFail: true }); t('לא ידוע אם המקורי מותקן: לא רץ', (await run(p)) + '' === 'unknown,false');
  p = await open('index.html', { n: 'off', perms: BASE, conf: { zkOff: true } }); await chav(p); t('עמוד, המתג כבוי: אין כרטיס ואין פנייה לגשר', !(await p.$('#ch-zk')) && !(await p.evaluate(() => __http.length)));
  p = await open('index.html', { n: 'mig', perms: BASE, conf: { show: { splash: false, chZaksh: false } } }); t('מי שהסתיר את הכרטיס בגרסה הקודמת: כבוי', await p.evaluate(() => A.peek('a:conf').zkOff === true));
  p = await open('index.html', { n: 'join', perms: BASE }); await chav(p); const box = await p.textContent('#zk-b'); t('בלי הרשאת הרקע: העמוד עובד ויש הסבר', /בלי הרשאת הרקע/.test(box));
  await p.click('[data-zk="code"]'); await p.fill('#zk-c', 'שלום לכם'); await p.click('.a-dlg-f [data-v="ok"]'); await p.waitForTimeout(700); t('כניסה עם קוד: רץ בעמוד', (await run(p)) + '' === 'run,true' && (await p.evaluate(() => __http.some(x => x[1] === '/room' && x[2].code === 'שלום לכם'))));
  t('בלי חברותא מחובר לא עוברים שולחן', !(await p.evaluate(() => __calls.some(c => c[0] === 'workspace.create'))));
  await p.evaluate(() => { __co.peers = [{ id: 'p', name: 'משה', lastSeenMs: Date.now() }]; __co.remote = { fromId: 'p', location: { bookId: 'שבת', index: 7, ref: 'שבת ב, א' } }; __co.remoteSequence = 1; }); await p.waitForTimeout(1500);
  t('החברותא התחבר: נפתח השולחן המשותף', await p.evaluate(() => __calls.some(c => c[0] === 'workspace.create' && c[1].name === 'חברותא'))); t('החברותא זז: אברך פותח את המקום שלו', await p.evaluate(() => __calls.some(c => c[0] === 'reader.openBook' && c[1].bookId === 'שבת' && c[1].index === 7)));
  await p.waitForTimeout(3500); const tx = await p.textContent('#zk-b'); t('הכרטיס מציג מי מחובר, איפה הוא, והצעת העברה', /משה/.test(tx) && /שבת ב, א/.test(tx) && /ברכות/.test(tx)); if (process.argv[2]) await (await p.$('#ch-zk')).screenshot({ path: process.argv[2] });
  await p.evaluate(() => __fire('ui.messageClicked', { payload: { deskCloses: ['שבת'] } })); await p.waitForTimeout(600); t('בקשת סגירה מוצגת', /החברותא סגר ספר/.test(await p.textContent('#zk-b')));
  await p.evaluate(() => A.go('settings')); await p.waitForTimeout(400); await p.uncheck('#s-zk'); await p.waitForTimeout(900); const n = await p.evaluate(() => __http.length); await p.waitForTimeout(1200);
  t('כיבוי בהגדרות: נעצר, יוצאים מהקוד, ואין יותר פניות', (await run(p)) + '' === 'off,false' && (await p.evaluate(() => __co.paired)) === false && (await p.evaluate(() => __http.length)) === n);
  const day = new Date(), key = [day.getFullYear(), String(day.getMonth() + 1).padStart(2, '0'), String(day.getDate()).padStart(2, '0')].join('-');
  p = await open('index.html', { n: 'seder', perms: BASE, store: { ['a:d:' + key.slice(0, 7)]: { [key]: { s: { s1: { in: '09:05', out: '13:00' } } } } } }); await p.evaluate(() => A.go('settings')); await p.waitForTimeout(300); t('״שמירת סדרים״ עוד לא תומכת: אין כפתור', !(await p.$('[data-s="ys-push"]')));
  await p.evaluate(() => __fire('plugin.page_opened', { param: { view: 'settings', seder: { v: 1, sedarim: { a: { label: 'סדר א׳', start: '09:00', end: '13:00' } } } } })); await p.waitForTimeout(700); await p.click('[data-s="ys-push"]'); await p.waitForTimeout(500);
  t('״שמירת סדרים״ תומכת: הרישום נשלח במבנה שלה', await p.evaluate(k => __calls.some(c => c[0] === 'plugin.openOther' && c[1].pluginId === 'com.otzaria.seder-tracker' && c[1].param.seder.months[k.slice(0, 7)][k].a.events.map(e => e.k + e.t).join() === 'in09:05,out13:00'), key));
  p = await open('index.html', { n: 'orig', perms: BASE.concat(KEEP), plugins: ORIG, co: { paired: true } }); await chav(p); t('המקורי מותקן: כתוב מי מסנכרן', /ולא ״אברך״/.test(await p.textContent('#zk-b')));
  p = await open('index.html', { n: 'nobridge', perms: BASE, noBridge: true }); await chav(p); await p.waitForTimeout(800); t('בלי גשר: העמוד עובד ומוצעת הורדה', /הורדת הגשר/.test(await p.textContent('#zk-b')));
  p = await open('index.html', { n: 'en', perms: BASE, co: { paired: true } }, 'en'); await chav(p); let en = await p.evaluate(() => { const e = A.$('ch-zk').cloneNode(true); e.querySelectorAll('[data-i18n-skip],input').forEach(x => x.remove()); return e.textContent; }); await p.evaluate(() => A.go('settings')); await p.waitForTimeout(500); en += await p.evaluate(() => A.$('set-zk').parentNode.textContent); t('באנגלית הכול מתורגם', !/[א-ת]/.test(en)); if (/[א-ת]/.test(en)) console.log(en.match(/[^\n.]*[א-ת][^\n.]*/g).slice(0, 6));
  p = await open('index.html', { n: 'lnk', perms: BASE }); await chav(p); await p.click('#ch-zk [data-zk="dl"]'); await p.click('#ch-zk [data-zk="topic"]'); await p.evaluate(() => A.go('settings')); await p.waitForTimeout(500); if (process.argv[3]) await (await p.$('[data-set="zk"]')).screenshot({ path: process.argv[3] }); await p.click('[data-s="zk-dl"]'); await p.click('[data-s="zk-topic"]'); await p.waitForTimeout(400);
  const urls = await p.evaluate(() => __calls.filter(c => /openUrl/i.test(c[0])).map(c => c[1].url)); t('לימוד מרחוק: הקישורים לתוסף המלא נפתחים מהכרטיס ומההגדרות', urls.length === 4 && urls[0] === urls[2] && urls[1] === urls[3] && /yeuda-zaksh\/chavruta/.test(urls[0]) && /otzaria\.org\/forum/.test(urls[1])); if (urls.length !== 4) console.log(urls);
  const cl = await p.evaluate(() => { const J = 'URL CHARSET=UTF-8'; return [J, 'URL;CHARSET=UTF-8:', 'URL CHAR\u05d0\u05d9\u05e6\u05d4\u0000', J + ' כהן', 'דוד לוי', 'URBAN', 'URL Shop', ''].map(CT.clean).join('|'); }); t('שארית של שדה טכני אינה מוצגת כשם', cl === '||איצה|כהן|דוד לוי|URBAN|URL Shop|'); if (cl !== '||איצה|כהן|דוד לוי|URBAN|URL Shop|') console.log(cl);
  p = await open('index.html', { n: 'calls', perms: BASE, store: { 'x:cont': { list: [['משה', '035161444']], calls: [{ name: 'URL CHARSET=UTF-8', number: '035161444', kind: 'received', time: '' }, { name: 'URL CHARאיצה', number: '1700077720', kind: 'dialed', time: '' }] } } }); await p.evaluate(() => A.go('phone')); await p.waitForTimeout(700); const pc = await p.textContent('#ph-calls'); t('השיחות השמורות מתוקנות, והשם בא מאנשי הקשר', /משה/.test(pc) && /איצה/.test(pc) && !/URL|CHAR/.test(pc));
  p = await open('index.html', { n: 'recs', perms: BASE, store: { 'a:events': [{ id: 'e1', kind: 'chav', who: 'דוד', title: 'דוד', date: '2026-12-01', rep: 'days', days: [0], phone: '0501111111' }], 'a:rec': [{ id: 'r1', ev: 'e1', who: 'דוד-חברותא', k: '2026-12-30', t: '10:00', sec: 60 }, { id: 'r2', who: 'הבנק', k: '2026-12-30', t: '11:00', sec: 60 }] } });
  const rt = async g => { await p.evaluate(x => { A.go(x); }, g); await p.waitForTimeout(700); return p.textContent('#ch-recs'); }, rc = await rt('chav'), rp = await rt('phone'); t('הקלטות: חברותא בעמוד החברותא, שאר השיחות בעמוד הטלפון', /דוד-חברותא/.test(rc) && !/הבנק/.test(rc) && /הבנק/.test(rp) && !/דוד-חברותא/.test(rp) && !!(await p.$('#ch-rset [data-ch="rec"]'))); if (process.argv[4]) await (await p.$('#ch-recs')).screenshot({ path: process.argv[4] });
  p = await open('index.html', { n: 'kol', perms: BASE, store: { 'a:kol': [{ id: 'k1', name: 'מקום א', kind: 'ישיבה', groups: 'חבורת בוקר | שבת | הרב כהן | 9:00\nחבורת ערב' }] } }); await p.evaluate(() => { A.go('kolel'); }); await p.waitForTimeout(600);
  const ks = (await p.$$('.ko-s .ch-r')).length; await p.selectOption('#ko-k', 'k'); await p.waitForTimeout(500); const kk = await p.textContent('body'); await p.selectOption('#ko-k', 'y'); await p.waitForTimeout(500); const names = await p.$$eval('.ko-c .fr-h b', l => l.map(x => x.textContent).join()); if (process.argv[5]) await p.screenshot({ path: process.argv[5], fullPage: true }); await p.click('[data-ko="frame"][data-g="0"]'); await p.waitForTimeout(500); const fr = await p.evaluate(async () => (await A.get('a:frames', []))[0]);
  t('כוללים: סינון ישיבות וכוללים, וחבורה נוספת למסגרות', ks === 2 && !/מקום א/.test(kk) && /גרטלר/.test(kk) && names === 'מקום א,מיר' && fr.name === 'מקום א, חבורת בוקר' && fr.head === 'הרב כהן'); if (names !== 'מקום א,מיר') console.log(names, ks, fr);
  t('אין שגיאות JavaScript', !errs.length); errs.forEach(e => console.log('  ' + e)); await br.close(); process.exit(bad ? 1 : 0);
})();
