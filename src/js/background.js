/* אברך — מופע הרקע: עולה כשאוצריא נפתחת (app.startup), כשעוברים מסך, או בלחיצה על כפתור הטיימר בסרגל הקורא.
   בפתיחת אוצריא בזמן סדר נרשמת כניסה, ומופיעה הודעה שלחיצה עליה פותחת את ״אברך״ לאישור או לשינוי השעה. */
'use strict';

(function () {
  function msg(text, payload) { return A.raw('notifications.showInApp', { message: 'אברך: ' + text, type: 'info', tapOpenPlugin: true, tapPayload: payload }); }
  async function load() { A.fresh(); await A.get('a:conf', null); return A.peek('a:conf'); }

  async function startup() {
    var c = await load(); if (!c || !(c.sedarim || []).length) return;
    if ((await A.get('x:ver', '')) !== A.VERSION && (await A.get('x:vern', '')) !== A.VERSION) { await A.set('x:vern', A.VERSION); await msg('התוסף התעדכן לגרסה ' + A.VERSION + '. עכשיו אפשר לכתוב במילים שלכם, והתוסף רושם. לחיצה כאן לפרטים', {}); }
    var r = await SD.autoIn(true); if (r) return msg('נרשמה כניסה ל' + r.name + ' ב־' + r.t + '. התחלת קודם? לחיצה כאן לשינוי', { ask: 1 });
    await remind();
  }
  // סדר שהתחיל ועוד לא נרשמה בו כניסה — שואלים פעם אחת לכל סדר
  async function remind() {
    var c = await load(); if (!c || c.remind === false) return; var k = A.today(); await SD.load([k]);
    var s = SD.running(k); if (!s) return; var mark = k + '|' + s.id; if ((await A.get('a:asked', '')) === mark) return;
    await A.set('a:asked', mark); return msg(s.name + ' התחיל ב־' + s.from + '. לחיצה כאן לרישום הכניסה', { ask: 1 });
  }
  async function timer(act) {
    await load(); var x = await TM.op(act), t = { start: 'הטיימר פועל', pause: 'הטיימר הושהה', resume: 'הטיימר ממשיך' }[act] || (x.saved ? 'נשמרו ' + A.dur(x.saved) + ' לימוד' : 'פחות מדקה — לא נשמר');
    return A.raw('notifications.showInApp', { message: 'אברך: ' + t, type: 'info' });
  }
  async function enter() {
    await load(); var k = A.today(); await SD.load([k]); var s = SD.running(k); if (!s) return A.raw('notifications.showInApp', { message: 'אברך: אין עכשיו סדר שלא נרשמה בו כניסה', type: 'info' });
    var t = A.hhmm(A.nowMin()); await SD.enter(k, s.id, t); return msg('נרשמה כניסה ל' + s.name + ' ב־' + t, { ask: 1 });
  }

  // שיחה נכנסת כשהלשונית של אברך סגורה: הודעה של אוצריא. כשהיא פתוחה, העמוד מטפל ורושם x:inc
  var ring = '';
  async function calls() {
    A.fresh(); var c = (await A.get('a:conf', null)) || {}; if (c.chIn !== 'on' || c.br === false || c.chPop === 'no') return; var s; try { s = await EN.call('/phone/line/status', {}, 8000); } catch (e) { return; } if (s.call !== 'Incoming') { ring = ''; return; } if (ring) return; ring = '1';
    await new Promise(function (r) { setTimeout(r, 4500); }); if (Date.now() - ((await A.call('storage.get', { key: 'x:inc' })) || 0) < 20000) return; var x = (await A.get('x:cont', {})) || {}, n = String(s.number || '').replace(/[^\d+]/g, '').replace(/^(?:\+|00)972/, '0'), p = (x.list || []).filter(function (q) { return q[1] === n; })[0], i = p && (x.info || {})[p[0]] || {}, g = (x.grp || {})[i.g] || {}, k = A.today(); await SD.load([k]);
    if (c.chPop === 'quiet' && (i.how || g.how) !== 'ring' && SD.on(k).some(function (q) { q = SD.eff(k, q); var a = A.toMin(q.from), b = A.toMin(q.to), m = A.nowMin(); return q.kind !== 'flex' && a != null && b != null && m >= a && m < (b < a ? b + 1440 : b); })) return;
    var w = p ? p[0] : n || 'מספר חסוי'; A.raw('notifications.showInApp', { message: 'אברך: שיחה נכנסת, ' + w + '. לחיצה כאן לניהול השיחה', type: 'info', tapOpenPlugin: true, tapPayload: { call: 1 } }); A.raw('notifications.sendSystem', { title: 'שיחה נכנסת', body: w });
  }
  // המקום הפתוח בקורא כבר נלמד? לפי x:memhere אוצריא מציגה את הכפתור ״למדתם כאן״
  var hereT = null, hereV = null;
  function moved() { clearTimeout(hereT); hereT = setTimeout(function () { look().catch(function () {}); }, 1200); }
  async function look() {
    var c = await load(), v = false; if (c && c.memBar !== false && !A.hidden('mem')) { var r = await A.raw('reader.getCurrentRef'), d = r.ok && r.data, b = d && (d.currentBookId || d.currentBook); if (b) v = await MX.learned({ b: b, r: d.currentRef || '', i: d.currentIndex || 0 }); }
    if (v !== hereV) { hereV = v; await A.call('storage.set', { key: 'x:memhere', value: v }); }
  }
  Otzaria.on('reader.current_ref_changed', moved); load().then(US.bg, US.bg);
  Otzaria.on('plugin.boot', function (p) { if (p && p.app && p.app.runMode && p.app.runMode !== 'background') return; DG.start(true); startup().catch(function () {}); EN.start(true); AL.start(true); PF.start(true); setInterval(function () { calls().catch(function () {}); }, 4000); ZR.start(true).catch(function () {}); });
  Otzaria.on('navigation.changed', function () { remind().catch(function () {}); EN.tick().catch(function () {}); ZR.apply().catch(function () {}); });
  Otzaria.on('reader.toolbar_item_clicked', function (d) {
    var id = String((d && (d.id || d.itemId)) || ''), m = id.match(/^av-(start|pause|resume|stop)$/);
    if (m) timer(m[1]); else if (id === 'av-mem') A.raw('plugin.openSelf', { param: { view: 'mem', mem: 1, b: d.currentBookId || d.currentBook || '', r: d.currentRef || '', i: d.currentIndex || 0 } }); else if (id === 'av-chid') A.raw('plugin.openSelf', { param: { view: 'share', chid: 1 } }); else if (id === 'av-in') enter(); else if (id === 'av-free') A.raw('plugin.openSelf', { param: { view: 'home', free: 1, book: d.currentBook || '', bookId: d.currentBookId || '', ref: d.currentRef || '', i: d.currentIndex || 0 } }); else if (id === 'av-open' || id === 'av-timer') A.raw('plugin.openSelf', { param: { view: 'home' } });
  });
})();
