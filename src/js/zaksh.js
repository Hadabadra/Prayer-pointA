/* אברך — לימוד משני מחשבים, לפי התוסף ״חברותא״ מאת יהודה זקש (MIT, https://github.com/yeuda-zaksh/chavruta).
   chavruta/companion.js — הפנייה לגשר שלו; chavruta/sync-engine.js — הסנכרון; zkrun.js — מתי מותר לו לרוץ. כאן: הכרטיס שבעמוד החברותא.
   אם התוסף שלו מותקן ופעיל, הוא מסנכרן, וכאן נשארים רק הקוד והמצב. a:conf.zkOff מכבה הכול. x:zkOn = נכנסנו לחברותא. x:zkCarry = ספרים שהוצעו להעברה. */
'use strict';

var ZK = (function () {
  var URL0 = 'https://otzaria.org/forum/topic/2412', DL = 'https://github.com/yeuda-zaksh/chavruta/releases/latest', st = null, oth = null, kind = '', closes = [], wait = 0, tm = null, last = '', was = null, boot = null, busy = false;
  function app() { return A.has() && !window.AVRECH_STANDALONE; }
  function off() { return !!(A.peek('a:conf') || {}).zkOff; }
  async function hello(force) { try { if (force) Companion.forget(); st = await Companion.hello(); kind = ''; } catch (e) { st = null; kind = e.kind || 'notFound'; } return st; }
  function peers() { return (st && Array.isArray(st.peers) && st.peers) || []; }
  function spot(l) { return !l || typeof l.bookId !== 'string' ? '' : l.ref || l.bookId; }
  // למה אין אף אחד, לפי מה שהגשר קלט. מקוצר מתוך diagnoseEmptyWait של ״חברותא״
  function diag() {
    var L = st.links; if (st.lanBound === false || Array.isArray(L) && !L.some(function (x) { return x.sending !== false; })) return 'אין קישור בין המחשבים. מחברים את שניהם לאותה רשת, או ב־Bluetooth: לחיצה ימנית על סמל ה־Bluetooth, ״הצטרפות לרשת אישית״.';
    if (st.datagramsReceived === 0) return 'הגשר לא קולט כלום. בדרך כלל חומת האש של Windows חוסמת אותו (UDP 45870).';
    if (st.datagramsClockRejected > 0 || typeof st.clockSkewMinutes === 'number') return 'החברותא נמצא, אבל השעונים בשני המחשבים לא מתאימים. מתקנים את השעה במחשב שטועה.';
    if (st.datagramsRejected > 0) return 'מגיעות הודעות ממחשב אחר, אבל הקוד שלו שונה. הקוד צריך להיות זהה בדיוק.';
    return 'עוד לא הגיעה הודעה מהמחשב השני. בודקים שהוא באותה רשת, ושהגשר ואוצריא פתוחים בו.';
  }
  function text() {
    if (!st) return kind === 'permission' ? 'חסרה לאברך ההרשאה ״גישה לשירותים מקומיים״.' : 'הגשר של ״חברותא״ לא פועל במחשב הזה.';
    if (!st.paired) return 'הגשר פועל. עוד לא נכנסתם לחברותא.'; if (peers().length) return ''; return wait && Date.now() - wait > 45000 ? diag() : 'נכנסתם. מחכה שהחברותא תיכנס עם אותו קוד.';
  }
  function btn(a, t, pri, d) { return '<button type="button" class="a-btn is-s' + (pri ? ' is-pri' : '') + '" data-zk="' + a + '"' + (d ? ' data-v="' + A.esc(d) + '"' : '') + '>' + t + '</button> '; }
  function html(ap) {
    if (off()) return '';
    return '<section class="a-card" id="ch-zk"><h3>לימוד משני מחשבים</h3><p>שניכם פותחים את אותם ספרים, וכשאחד עובר דף, השני עובר איתו. בעריכת החברותא רושמים קוד, ומכאן נכנסים בלחיצה.</p><div id="zk-b">' + (ap ? '<p class="muted">בודק…</p>' : '<p class="muted">פועל רק בתוך אוצריא.</p>') + '</div><p class="muted"><b>לומדים מרחוק?</b> <span>לחברותא במקום אחר, דרך האינטרנט, צריך את התוסף המלא ״חברותא״ של יהודה זקש, אצל שניכם. ב״אברך״ החיבור הוא רק בין מחשבים שמחוברים זה לזה, ברשת או ב־Bluetooth.</span> <button type="button" class="a-link" data-zk="dl">הורדת ״חברותא״</button> · <button type="button" class="a-link" data-zk="topic">הסבר בפורום</button></p><p class="muted">המנוע והגשר מאת יהודה זקש. <button type="button" class="a-link" data-zk="src">המקור</button> · <button type="button" class="a-link" data-zk="set">כיבוי והגדרות</button></p></section>';
  }
  async function body() {
    var p = peers(), on = !!(await A.get('x:zkOn', false)), pr = st && st.paired, r = st && st.remote, h = '', sync = on && pr && oth === false, desk = sync && p.length && SyncEngine.deskSupported !== false ? await SyncEngine.inDesk().catch(function () { return true; }) : true;
    h += '<p id="zk-st" role="status">' + (p.length ? '<b class="ap-ok">מחובר:</b> <span data-i18n-skip>' + A.esc(p.map(function (x) { return x.name || x.deviceName || '?'; }).join(', ')) + '</span>' : '<span class="muted">' + A.esc(text()) + '</span>') + '</p>';
    if (oth) h += '<p class="muted">התוסף ״חברותא״ מותקן, ולכן הוא מסנכרן, ולא ״אברך״.</p>'; else if (oth === null) h += '<p class="muted">לא הצלחנו לבדוק אם התוסף ״חברותא״ מותקן, ולכן ״אברך״ לא מסנכרן כרגע.</p>';
    if (pr && !on && oth === false) h += '<p class="muted">הגשר מחובר לקוד מפעם קודמת. כדי ש״אברך״ יסנכרן, נכנסים עם הקוד.</p>';
    if (p.length && r && spot(r.location)) h += '<p><span>החברותא נמצא ב:</span> <b data-i18n-skip>' + A.esc(spot(r.location)) + '</b> ' + btn('goto', 'לעבור לשם') + '</p>';
    h += '<p class="f-src">' + btn('code', pr ? 'החלפת קוד' : 'כניסה עם קוד', !pr && st) + (pr ? btn('out', 'יציאה') : '') + (desk ? '' : btn('desk', 'מעבר לשולחן המשותף', 1)) + (st ? '' : btn('open', 'לפתוח את הגשר') + btn('dl', 'הורדת הגשר')) + (oth ? btn('plug', 'פתיחת ״חברותא״') : '') + '</p>';
    var cr = sync ? await A.call('storage.get', { key: 'x:zkCarry' }) : null; if (Array.isArray(cr) && cr.length && desk && p.length) h += '<div class="zk-q"><b>להעביר ספרים לשולחן המשותף?</b><p class="muted">אלה הספרים שהיו פתוחים אצלכם. מה שמעבירים נפתח גם אצל החברותא.</p>' + cr.map(function (x, i) { return '<label class="sd-inl"><input type="checkbox" data-zc="' + i + '" checked> <span data-i18n-skip>' + A.esc(x.b) + '</span></label>'; }).join('') + '<p class="f-src">' + btn('carry', 'להעביר את המסומנים', 1) + btn('nocarry', 'לא להעביר') + '</p></div>';
    closes.forEach(function (n) { h += '<div class="zk-q"><p><span>החברותא סגר ספר:</span> <b data-i18n-skip>' + A.esc(n) + '</b></p><p class="f-src">' + btn('close', 'לסגור גם כאן', 1, n) + btn('keep', 'להשאיר פתוח', 0, n) + '</p></div>'; });
    if (oth === false) {
      var miss = ZR.lacks(ZR.NEED), bg = ZR.lacks(ZR.KEEP);
      if (miss.length) h += '<p class="zk-n">כדי שהסנכרון יעבוד במלואו צריך לאשר לאברך את ההרשאות לקורא, לניווט, לשולחנות העבודה ולשירותים מקומיים: הגדרות אוצריא ← כלים ← ניהול תוספים ← אברך.</p>';
      if (bg.length) h += '<p class="zk-n"><b>בלי הרשאת הרקע</b> <span>הסנכרון פועל רק כשהעמוד הזה פתוח לפניכם, ונעצר כשעוברים לספר. כדי שיימשך גם בזמן הקריאה, מאשרים ״טעינה אוטומטית ברקע״ ו״מניעת כיבוי התוסף ברקע״: הגדרות אוצריא ← כלים ← ניהול תוספים ← אברך. זו רשות: כל שאר ״אברך״ עובד גם בלעדיה.</span></p>';
    }
    if (st && oth === false) h += '<details class="zk-s"' + (A.$('zk-b') && A.$('zk-b').querySelector('.zk-s[open]') ? ' open' : '') + '><summary>הגדרות הסנכרון</summary><label class="sd-inl"><input type="checkbox" class="sw" data-zs="loc"' + (st.syncLocation === false ? '' : ' checked') + '> כשאחד עובר דף, השני עובר איתו</label><label>כשהחברותא סוגר ספר <select data-zs="close">' + [['ask', 'לשאול אותי'], ['always', 'לסגור גם כאן'], ['never', 'לא לסגור']].map(function (x) { return '<option value="' + x[0] + '"' + (st.closePolicy === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label><label>השם שהחברותא רואה <input type="text" data-zs="name" maxlength="40" value="' + A.esc(st.deviceName || '') + '"></label>' + (boot && boot.supported ? '<label class="sd-inl"><input type="checkbox" class="sw" data-zs="boot"' + (boot.enabled ? ' checked' : '') + '> הגשר נפתח עם המחשב</label>' : '') + '</details>';
    return h;
  }
  async function paint() {
    if (!app() || off() || !A.$('zk-b') || busy) return; busy = true;
    try {
      await hello(); oth = await ZR.other(); await ZR.granted(); if (st && !boot) boot = await Companion.startup().catch(function () { return { supported: false }; });
      if (st && st.paired && !peers().length) wait = wait || Date.now(); else wait = 0;
      var h = await body(), b = A.$('zk-b'); if (b && (h !== last || b.dataset.on !== '1') && !(b.dataset.on === '1' && b.contains(document.activeElement) && /^(?:INPUT|SELECT)$/.test(document.activeElement.tagName))) { b.innerHTML = last = h; b.dataset.on = '1'; }
    } finally { busy = false; }
    if (!tm) tm = setInterval(function () { if (!A.$('zk-b')) { clearInterval(tm); tm = null; return; } if (!document.hidden) paint().catch(function () {}); }, 4000);
  }
  function again() { last = ''; var b = A.$('zk-b'); if (b) b.dataset.on = ''; if (document.activeElement && b && b.contains(document.activeElement)) document.activeElement.blur(); return paint(); }
  function plug() { return AW.openPlug(ZR.ID, URL0); }
  async function enter(code) {
    if (off()) return A.toast('לימוד משני מחשבים כבוי בהגדרות', 'error');
    if (!(await hello(true))) { var r = await A.dialog('לימוד משני מחשבים', '<p>הגשר של ״חברותא״ לא פועל במחשב הזה. צריך להתקין אותו בשני המחשבים. בסוף ההתקנה מוצע גם התוסף ״חברותא״: אין בו צורך כשמסנכרנים מתוך ״אברך״.</p>', [['סגירה', ''], ['הורדה', 'dl'], ['לפתוח את הגשר', 'open']]); if (r.v === 'dl') A.openUrl(DL); if (r.v === 'open') await AP.open('chavruta'); return; }
    try { await Companion.setRoom(code || ''); } catch (e) { return A.toast('הגשר של ״חברותא״ לא קיבל את הקוד', 'error'); }
    wait = 0; closes = []; if (!code) { await ZR.set(false); await A.del('x:zkCarry'); A.toast('יצאתם מהחברותא', 'ok'); return again(); }
    if (await ZR.other()) { A.toast('נכנסתם. החברותא נכנסת עם אותו קוד', 'ok'); await again(); return plug(); }
    if (await A.get('x:zkOn', false)) await ZR.set(false); var w = await ZR.set(true); A.toast(w === 'run' ? 'נכנסתם. השולחן המשותף ייפתח כשהחברותא תתחבר' : 'הקוד התקבל, אבל הסנכרון לא התחיל. הסיבה כתובה בכרטיס', w === 'run' ? 'ok' : 'error'); return again();
  }
  async function ask(v) { var r = await A.dialog('הקוד של החברותא', '<div class="a-form"><label>קוד <input type="text" id="zk-c" maxlength="60" value="' + A.esc(v || '') + '"></label></div><p class="muted">בוחרים מילים שרק שניכם יודעים. אצל שניכם צריך להיות אותו קוד בדיוק.</p>', [['ביטול', ''], ['כניסה', 'ok']]); return r.v === 'ok' ? PL.val(r.box, '#zk-c') : ''; }
  async function carry(all) {
    var l = await A.call('storage.get', { key: 'x:zkCarry' }), pick = all && Array.isArray(l) ? [].slice.call(A.$('zk-b').querySelectorAll('[data-zc]:checked')).map(function (x) { return l[+x.dataset.zc]; }).filter(Boolean) : []; await A.del('x:zkCarry');
    for (var i = 0; i < pick.length; i++) await A.raw('reader.openBook', { bookId: pick[i].b, index: pick[i].i || 0 }); if (pick.length) { await SyncEngine.rescanDesk(); await A.raw('plugin.openSelf', { param: { view: 'chav' } }); } return again();
  }
  async function click(e) {
    var b = e.target.closest('[data-zk]'); if (!b) return false; var a = b.dataset.zk, v = b.dataset.v;
    try {
      if (a === 'plug') await plug(); if (a === 'dl') A.openUrl(DL); if (a === 'topic') A.openUrl(URL0); if (a === 'src') A.openUrl('https://github.com/yeuda-zaksh/chavruta'); if (a === 'set') await A.go('settings', { focus: '#set-zk' }); if (a === 'open') { await AP.open('chavruta'); setTimeout(function () { Companion.forget(); again().catch(function () {}); }, 3000); }
      if (a === 'out') await enter(''); if (a === 'code') { var c = await ask(); if (c) await enter(c); } if (a === 'carry' || a === 'nocarry') await carry(a === 'carry');
      if (a === 'desk') { b.disabled = true; if (!(await SyncEngine.enterDesk())) A.toast('השולחן המשותף לא נפתח', 'error'); await again(); }
      if (a === 'goto') { var l = st && st.remote && st.remote.location; if (l) { var r = await A.raw('reader.openBook', { bookId: l.bookId, index: l.index || 0, navigateToPositionIfReused: true }); if (!r.ok || r.data === false) A.toast(r.ok ? 'הספר לא נמצא בספרייה שלכם' : 'הספר לא נפתח', 'error'); } }
      if (a === 'close' || a === 'keep') { if (a === 'close') { if (!(await SyncEngine.closeBooksByName([v]))) return true; } else await Companion.dismissClose(v); closes = closes.filter(function (x) { return x !== v; }); await again(); }
      if (a === 'in') { var L = await A.get('a:events', []), ev = L.filter(function (x) { return x.id === b.dataset.id; })[0]; if (!ev) return true; if (!ev.zk) { var z = await ask(); if (!z) return true; ev.zk = z; await A.set('a:events', L); } await enter(ev.zk); }
    } catch (x) { ER.log(x); A.toast('הפעולה לא הצליחה', 'error'); } return true;
  }
  async function change(e) {
    var k = e.target.dataset.zs; if (!k) return false; var v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    try { if (k === 'loc') await Companion.setSettings({ syncLocation: v }); if (k === 'close') await Companion.setSettings({ closePolicy: v }); if (k === 'name' && v.trim()) await Companion.setName(v.trim()); if (k === 'boot') boot = await Companion.setStartup(v); A.toast('נשמר', 'ok'); } catch (x) { A.toast('הגשר לא קיבל את השינוי', 'error'); } await again(); return true;
  }
  // המתג שבהגדרות. כיבוי: יוצאים מהחברותא, והמנוע נעצר גם ברקע
  async function toggled() {
    var o = off(); if (o === was) return; was = o; if (o && (await A.get('x:zkOn', false))) { if ((await ZR.other()) === false) await Companion.setRoom('').catch(function () {}); await A.set('x:zkOn', false); await A.del('x:zkCarry'); } closes = []; ZR.poke(); await ZR.apply();
  }
  function start() {
    if (!app()) return; was = off(); A.onSet(function (k) { if (k === 'a:conf') toggled().catch(ER.log); }); ZR.start(false).catch(ER.log);
    A.on('ui.messageClicked', function (d) { var n = d && d.payload && d.payload.deskCloses; if (!Array.isArray(n) || off()) return; n.forEach(function (x) { if (closes.indexOf(x) < 0) closes.push(x); }); if (A.cur() === 'chav') again().catch(ER.log); else A.go('chav', { focus: '#ch-zk' }); });
  }
  return { DL: DL, URL0: URL0, html: html, paint: paint, click: click, change: change, start: start, off: off };
})();
