/* אברך — חובות הלימוד: צלצול ונעילת המחשב דרך ״אחת שאלתי״ (#187, #188). כבוי עד שמפעילים בהגדרות.
   a:conf.enf = { seder, plan, goal, at:'20:00', end:'23:00', ring:{on,after,every,vol}, lock:{on,after} }
   x:bridge = { t: מפתח הצימוד, g: הרשאת הנעילה } — מחוץ ל-a:, ולכן לא נכנס לגיבוי ולקובץ שמורידים.
   הגשר משחרר לבד נעילה שלא הוארכה 15 דקות, ולא נועל בשבת וביום טוב. */
'use strict';

var EN = (function () {
  var MAXT = 120000, SYS = ['com.chadbedera.systemsettings'], PORTS = [47917, 47918, 47919, 47920, 47921], port = 0, busy = false, soon = null, held = false, bg = false;
  function conf() { return Object.assign({ seder: true, plan: false, goal: false, at: '20:00', end: '23:00' }, (A.peek('a:conf') || {}).enf); }
  function ring() { return Object.assign({ on: false, after: 10, every: 5, vol: 60 }, conf().ring); }
  function lock() { return Object.assign({ on: false, after: 30 }, conf().lock); }
  function wake() { return Object.assign({ on: false, after: 15 }, conf().wake); }
  function active() { return !window.AVRECH_STANDALONE && A.has() && (ring().on || lock().on || wake().on); }

  // ------------------------------------------------------------ הגשר
  function err(code, msg) { var e = new Error(msg || code); e.code = code; return e; }
  async function keys() { return (await A.get('x:bridge', {})) || {}; }
  async function http(p, path, body, ms) {
    var k = await keys(), h = { 'X-Otzaria-Bridge': '1', 'Content-Type': 'application/json' }; if (k.t) h['X-Otzaria-Token'] = k.t;
    var q = { url: 'http://127.0.0.1:' + p + path, method: body ? 'POST' : 'GET', headers: h, timeoutMs: Math.min(ms || 8000, MAXT) }; if (body) q.body = JSON.stringify(body);
    var t = '', t0 = Date.now(), it;
    // מגבלת הקצב של אוצריא: הבקשה לא יצאה כלל, ולכן מנסים שוב
    for (var i = 0; ; i++) {
      try { it = Otzaria.call('network.fetchStream', q); if (it && typeof it.then === 'function') it = await it; if (!it || it.success === false || !it[Symbol.asyncIterator]) throw (it && it.error) || {}; t = ''; for await (var c of it) if (c && c.type === 'data' && typeof c.body === 'string') t += c.body; break; }
      catch (e) { var z = DG.kind(e); if (z === 'limit' && i < 4) { await new Promise(function (r) { setTimeout(r, 150 * (i + 1)); }); continue; } var x = err('offline', String((e && e.message) || '')); x.kind = z; x.ms = Date.now() - t0; throw x; }
    }
    var j = null; try { j = JSON.parse(t); } catch (e) {} if (!j) throw Object.assign(err('offline'), { kind: 'bad_response', ms: Date.now() - t0 }); if (!j.ok) throw err((j.error || {}).code || 'internal', (j.error || {}).message); return j.data;
  }
  // קודם הפורט שכבר עבד
  async function find() { var l = last ? [last].concat(PORTS.filter(function (p) { return p !== last; })) : PORTS; for (var i = 0; i < l.length; i++) { try { var d = await http(l[i], '/health', null, 2500); if (d.name === 'otzaria-bridge') { port = last = l[i]; bad = 0; ver = d.version || ver; DG.ok(d, function (p, b) { return http(port, p, b || {}, 5000); }).catch(function () {}); return d; } } catch (e) {} } port = 0; throw err('offline', '״אחת שאלתי״ אינה פועלת במחשב הזה'); }
  // כשל בודד אינו ניתוק: בקשה שרק קוראת מצב חוזרת על עצמה, והפורט נשכח רק אחרי שלושה כשלים ברצף
  var last = 0, bad = 0, ver = '', READ = /(?:\/status|\/health|\/devices|\/events|\/check|\/apps|radios\/get)$/;
  async function call(path, body, ms) {
    if (!port) await find();
    for (var i = 0; ; i++) {
      try { var d = await http(port, path, body || {}, ms); if (bad) { bad = 0; find().catch(function () {}); } return d; }
      catch (e) { if (e.code !== 'offline') { bad = 0; throw e; } DG.fail(path, e.ms || 0, e.kind || 'transport'); if (++bad >= 3) { port = 0; bad = 0; } if (i || !READ.test(path) || e.kind === 'timeout') throw e; await new Promise(function (r) { setTimeout(r, 700); }); if (!port) await find(); }
    }
  }
  async function pair() { await find(); var d = await http(port, '/pair/request', { client: 'avrech', name: 'אברך' }, 120000), k = await keys(); k.t = d.token; await A.set('x:bridge', k); }
  // מצומד, ואם לא — מבקש אישור. רק מתוך לחיצה של המשתמש
  async function ensure() { var d = await find(); if (!d.paired) await pair(); }
  async function grant() { await ensure(); var s = await call('/study/status', { grant: (await keys()).g }); if (s.granted) return s; var d = await call('/study/grant', { client: 'avrech', name: 'אברך' }, 120000), k = await keys(); k.g = d.grant; await A.set('x:bridge', k); return d; }
  function why(e) { return { offline: '״אחת שאלתי״ אינה פועלת במחשב הזה. מתקינים או מפעילים אותה, ומנסים שוב', not_found: 'צריך לעדכן את ״אחת שאלתי״ לגרסה 1.0.12 ומעלה', forbidden: 'הבקשה לא אושרה', unpaired: 'החיבור ל״אחת שאלתי״ לא אושר' }[e && e.code] || (e && e.message) || 'הפעולה לא הצליחה'; }

  // פתיחת מחשב שנעול: סיסמת הנעילה, הסיסמה הזמנית או קוד השחזור. הבדיקה כולה בגשר, והסיסמה אינה נשמרת כאן (#242)
  async function unlock() {
    var s; try { await ensure(); s = await call('/kiosk/status', {}, 15000); } catch (e) { return A.toast(why(e), 'error'); } var t = s.tempUnlock || {};
    if (!s.active) { A.toast(t.active ? 'המחשב פתוח זמנית, והנעילה תחזור מעצמה' : 'המחשב אינו נעול', ''); return; }
    var r = await A.dialog('פתיחת המחשב הנעול', '<div class="a-form"><label>סיסמת הנעילה, או קוד השחזור <input type="password" id="en-pw" autocomplete="off"></label>' + (t.usable ? '<label class="sd-inl"><input type="checkbox" class="sw" id="en-tmp"> זו הסיסמה לפתיחה זמנית (' + t.minutes + ' דקות)</label>' : '') + '<p class="muted">הסיסמה נקבעת בתוסף ״הגדרות מערכת״, ושם גם מגדירים את הנעילה. ' + AW.plugLink(SYS[0], 'פתיחת ״הגדרות מערכת״ או התקנה') + '</p></div>', [['ביטול', ''], ['פתיחה', 'ok']], function (b) { b.addEventListener('click', AW.plugClick); }); if (r.v !== 'ok') return;
    var p = r.box.querySelector('#en-pw').value, tmp = r.box.querySelector('#en-tmp'); if (!p) return A.toast('לא הוקלדה סיסמה', 'error');
    try { await call(tmp && tmp.checked ? '/kiosk/temp-unlock' : '/kiosk/disable', { password: p }, 60000); A.toast('המחשב נפתח', 'ok'); } catch (e) { A.toast(e.code === 'wrong_password' ? 'הסיסמה שגויה' : e.message || why(e), 'error'); }
  }
  async function ringNow(sec, vol) { var k = await keys(); if (!k.t) return; return call('/study/ring', { seconds: sec || 10, volume: vol == null ? 60 : vol }); }

  // ------------------------------------------------------------ החובות
  // שבת, חג, וערבם מ-12:00. הגשר בודק זאת גם בעצמו
  function holy(k) { var x = HD.info(k); return A.wd(k) === 6 || !!(x && x.t === 'yt'); }
  function quiet() { var d = new Date(), k = A.keyOf(d); return holy(k) && d.getHours() < 21 || holy(A.add(k, 1)) && d.getHours() >= 12; }
  // [{ id, text, m: דקות מאז שהחובה חלה }]
  async function debts() {
    var c = conf(), k = A.today(), n = A.nowMin(), o = [], at = A.toMin(c.at), end = A.toMin(c.end), late = at != null && n >= at && (end == null || end <= at || n < end); await SD.load([k]);
    if (c.seder) { var L = ((A.peek('a:conf') || {}).late || {}).grace || 0; SD.on(k).map(function (s) { return SD.eff(k, s); }).forEach(function (s) { var a = A.toMin(s.from), b = A.toMin(s.to), r = SD.rec(k, s.id); if (s.kind === 'flex' || a == null || b == null || r.in || r.abs || r.min) return; if (b < a) b += 1440; var x = n < a && b > 1440 ? n + 1440 : n; if (x > a + L && x < b) o.push({ id: 's' + s.id, text: s.name + ' התחיל ב־' + s.from + ', ועוד לא נרשמה כניסה', m: x - a }); }); }
    if (c.plan && late) (await A.get('a:plan', [])).forEach(function (p) { if (ST.isDay(p, k) && !(p.log || {})[k] && ST.state(p).done < (+p.total || 0)) o.push({ id: 'p' + p.id, text: 'לא סומן הלימוד של היום: ' + p.name + ' (' + ST.todayText(p) + ')', m: n - at }); });
    if (c.les && late) (await A.get('a:tasks', [])).forEach(function (x) { if (x.les && !x.done && x.due && x.due <= k) o.push({ id: 't' + x.id, text: 'השיעור עוד לא נשמע: ' + x.t, m: n - at }); });
    if (c.goal && late) { await A.get('a:tl:' + A.ym(k), {}); var g = SD.goalOf(k), m = SD.goalMin(k), r = await A.get('a:run', null); if (r) m += Math.floor(TM.elapsed(r) / 6e4); if (g > m) o.push({ id: 'goal', text: 'ליעד היומי חסרות ' + A.dur(g - m) + ' שעות לימוד', m: n - at }); }
    return o;
  }

  // הדלקת המחשב לחובות שבשבעת הימים הקרובים. חובה שמולאה יוצאת מהרשימה, ולכן המחשב לא יידלק בגללה
  async function wakes() {
    var c = conf(), W = wake(), t = A.today(), n = Date.now() + 6e4, o = [], d0 = A.keyOf(new Date()), at = function (k, m, text) { var x = new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8), 0, m); if (+x > n) o.push({ x: +x, at: A.keyOf(x) + 'T' + A.pad(x.getHours()) + ':' + A.pad(x.getMinutes()) + ':00', text: 'אברך: ' + text, seconds: 20, volume: ring().vol }); };
    if (!active() || !W.on) return al(o); await SD.load(A.range(t, A.add(d0, 6))); var plans = c.plan ? await A.get('a:plan', []) : [];
    A.range(t, A.add(d0, 6)).forEach(function (k) { if (holy(k)) return;
      if (c.seder) SD.on(k).map(function (s) { return SD.eff(k, s); }).forEach(function (s) { var a = A.toMin(s.from), r = SD.rec(k, s.id); if (s.kind === 'flex' || a == null || r.in || r.abs || r.min) return; at(k, a + W.after, s.name + ' התחיל ב־' + s.from + ', ועוד לא נרשמה כניסה'); });
      var e = A.toMin(c.at); if (e == null) return; if (plans.some(function (p) { return ST.isDay(p, k) && !(p.log || {})[k] && ST.state(p).done < (+p.total || 0); })) at(k, e, 'הלימוד של היום בתכנון עוד לא סומן'); else if (c.goal && SD.goalOf(k) && SD.goalMin(k) < SD.goalOf(k)) at(k, e, 'היעד היומי עוד לא הושלם'); });
    return al(o);
  }
  function al(o) { return o.concat(window.AL ? AL.wakes(Date.now() + 6e4) : []).sort(function (a, b) { return a.x - b.x; }).slice(0, 20).map(function (x) { delete x.x; return x; });
  }
  async function syncWake(st) { var l = await wakes(), g = JSON.stringify(l); if (g === (st.wake || '[]')) return; try { await call('/study/wake', { items: l }); st.wake = g; } catch (e) {} }

  async function tick(force) {
    if (busy) return; busy = true;
    try {
      if (bg) A.fresh(); await A.get('a:conf', {}); if (!A.has() || window.AVRECH_STANDALONE) return;
      var st = (await A.call('storage.get', { key: 'x:enf' })) || {}, now = Date.now(); held = !!st.locked; await A.get('a:al', []); if (!active() && !st.locked && !(st.wake && st.wake !== '[]') && !(window.AL && AL.needs())) return;
      if (!force && now - (st.t || 0) < 40000) return; st.t = now; // העמוד ומופע הרקע רצים יחד: רק אחד פועל בכל דקה
      var k = await keys(), l = active() && !quiet() ? await debts() : [], R = ring(), K = lock(), rq = R.on ? l.filter(function (d) { return d.m >= R.after; }) : [], lq = K.on && k.g ? l.filter(function (d) { return d.m >= K.after; }) : [];
      if (!k.t) return; await syncWake(st);
      try {
        if (lq.length) { var s = await call('/study/lock', { grant: k.g, minutes: 15, reason: lq[0].text }); if (s.byStudy && !st.locked) A.raw('notifications.showInApp', { message: 'אברך: המחשב נעול. ' + lq[0].text, type: 'info', tapOpenPlugin: true }); st.locked = !!s.byStudy; }
        else if (st.locked) { await call('/study/unlock', { grant: k.g }); st.locked = false; await call('/study/ring/stop'); A.raw('notifications.showInApp', { message: 'אברך: הושלם. המחשב נפתח', type: 'info' }); }
      } catch (e) { if (/^(no_grant|skipped|quiet)$/.test(e.code)) st.locked = false; }
      if (rq.length && now - (st.ring || 0) >= R.every * 6e4 - 5000) { try { await call('/study/ring', { seconds: 6, volume: R.vol }); st.ring = now; A.raw('notifications.showInApp', { message: 'אברך: ' + rq[0].text, type: 'info', tapOpenPlugin: true }); } catch (e) {} }
      else if (!rq.length && st.ring) { st.ring = 0; try { await call('/study/ring/stop'); } catch (e) {} }
      held = !!st.locked; await A.call('storage.set', { key: 'x:enf', value: st });
    } finally { busy = false; }
  }
  // רישום שמשלים חובה פותח את המחשב מיד, בלי לחכות לדקה הבאה
  function later() { clearTimeout(soon); soon = setTimeout(function () { tick(true).catch(function () {}); }, 800); }
  function wakeNow() { later(); }
  function start(inBg) { bg = !!inBg; A.onSet(function (k) { if (/^a:(d:|plan$|tasks$|tl:|run$|conf$|al$)/.test(k)) later(); }); setInterval(function () { tick().catch(function () {}); }, 60000); setTimeout(function () { tick().catch(function () {}); }, 5000); }

  // ------------------------------------------------------------ הגדרות
  function html() {
    if (window.AVRECH_STANDALONE) return '<p class="muted" id="set-enf">צלצול ונעילה פועלים רק בתוסף שבתוך אוצריא, במחשב עם ״אחת שאלתי״.</p>';
    var c = conf(), R = ring(), K = lock(), W = wake(), ck = function (id, on, t) { return '<label class="sd-inl"><input type="checkbox" class="sw" id="' + id + '"' + (on ? ' checked' : '') + '> ' + t + '</label><br>'; }, nm = function (id, v, a, b) { return '<input type="number" id="' + id + '" min="' + a + '" max="' + b + '" value="' + v + '">'; };
    return '<div id="set-enf"><p class="muted">פועל דרך התוכנה ״אחת שאלתי״ (גרסה 1.0.12 ומעלה; הדלקת המחשב מ־1.0.13). <button type="button" class="a-link" data-en="get">הורדת ״אחת שאלתי״</button> אין צלצול ואין נעילה בשבת, ביום טוב ובערבם מ־12:00.</p><p><b>מה נחשב חובה</b></p>' + ck('en-s', c.seder, 'סדר שהתחיל ולא נרשמה בו כניסה') + ck('en-p', c.plan, 'הלימוד של היום בתכנון לא סומן') + ck('en-ls', c.les, 'משימה עם שיעור לשמיעה, שהגיע התאריך שלה ולא סומנה') + ck('en-g', c.goal, 'היעד היומי בשעות לא הושלם (כולל הטיימר)') +
      '<label>תכנון ויעד נבדקים משעה <input type="time" id="en-at" value="' + A.esc(c.at) + '"> עד <input type="time" id="en-end" value="' + A.esc(c.end) + '"></label>' +
      '<p><b>צלצול</b></p>' + ck('en-r', R.on, 'לצלצל') + '<label>אחרי ' + nm('en-ra', R.after, 0, 240) + ' דקות, וחוזר כל ' + nm('en-re', R.every, 1, 120) + ' דקות · עוצמה ' + nm('en-rv', R.vol, 0, 100) + '%</label><p><button type="button" class="a-btn is-s" data-en="ring">צלצול לדוגמה</button></p>' +
      '<p><b>הדלקת המחשב</b></p>' + ck('en-w', W.on, 'להדליק את המחשב ולצלצל כשהחובה לא מולאה') + '<label>אחרי ' + nm('en-wa', W.after, 0, 240) + ' דקות מתחילת הסדר. תכנון ויעד: בשעה שלמעלה</label><p class="muted">המחשב מתעורר ממצב שינה או ממצב תרדמת. מחשב שכובה לגמרי אינו יכול להידלק מעצמו. ״אחת שאלתי״ צריכה לפעול, וב־Windows צריך לאפשר ״טיימרים להתעוררות״ באפשרויות החשמל.</p><p id="en-ws" class="muted"></p>' +
      '<p><b>נעילת המחשב</b></p>' + ck('en-l', K.on, 'לנעול את המחשב על אוצריא עד להשלמה') + '<label>אחרי ' + nm('en-la', K.after, 1, 240) + ' דקות</label><p class="muted">בהפעלה הראשונה נפתח חלון של ״אחת שאלתי״ לאישור בסיסמת הנעילה. סיסמה או קוד השחזור פותחים תמיד, ואז הנעילה חוזרת רק למחרת. לחיצה ארוכה על כפתור ההפעלה מכבה את המחשב, ואי אפשר למנוע זאת.</p><p><button type="button" class="a-btn is-s" data-en="unlock">פתיחת מחשב נעול</button></p><p class="muted">לפני שמפעילים נעילה: את סיסמת הנעילה ואת קוד השחזור קובעים בתוסף ״הגדרות מערכת״, ולכן צריך להתקין גם אותו. ' + AW.plugLink(SYS[0], 'פתיחת ״הגדרות מערכת״ או התקנה') + '</p><p id="en-st" class="muted"></p></div>';
  }
  function save(c, el) {
    var g = function (i) { return el.querySelector('#' + i); }, n = function (i, a, b, d) { var v = parseInt(g(i).value, 10); return isNaN(v) ? d : Math.min(b, Math.max(a, v)); }; if (!g('en-s')) return; if (held) return A.toast('המחשב נעול לפי חובות הלימוד, ולכן ההגדרות האלה לא ישתנו עד להשלמה. אפשר לפתוח בסיסמת הנעילה', 'error');
    c.enf = { seder: g('en-s').checked, plan: g('en-p').checked, goal: g('en-g').checked, les: g('en-ls').checked, at: g('en-at').value || '20:00', end: g('en-end').value || '23:00', ring: { on: g('en-r').checked, after: n('en-ra', 0, 240, 10), every: n('en-re', 1, 120, 5), vol: n('en-rv', 0, 100, 60) }, lock: { on: g('en-l').checked, after: n('en-la', 1, 240, 30) }, wake: { on: g('en-w').checked, after: n('en-wa', 0, 240, 15) } };
  }
  function note(t) { var e = A.$('en-st'); if (e) e.textContent = t; }
  // הפעלת מתג: קודם אישור בגשר. בלי אישור המתג חוזר לכבוי
  async function onSwitch(e) {
    var t = e.target; if (!t || !/^en-(r|l|w)$/.test(t.id) || !t.checked) return; note('ממתין לאישור בחלון של ״אחת שאלתי״…');
    try { if (t.id === 'en-l') await grant(); else await ensure(); if (t.id === 'en-w') { var ws = await call('/study/wake/status', {}); if (ws.supported === false) throw err('nowake', 'המחשב הזה אינו תומך בהתעוררות לפי שעה'); } else await call('/study/status', {}); note('מחובר ל״אחת שאלתי״'); later(); }
    catch (x) { t.checked = false; t.dispatchEvent(new Event('change', { bubbles: true })); note(why(x)); A.toast(why(x), 'error'); }
  }
  async function onClick(e) { var b = e.target.closest && e.target.closest('[data-en]'); if (!b) return; if (b.dataset.en === 'get') return DL.get('achat'); if (b.dataset.en === 'unlock') return unlock(); try { await ensure(); await call('/study/ring', { seconds: 3, volume: +A.$('en-rv').value || 60 }); note('מצלצל'); } catch (x) { note(why(x)); A.toast(why(x), 'error'); } }
  if (typeof document !== 'undefined') { document.addEventListener('change', onSwitch); document.addEventListener('click', onClick); }
  return { up: function () { return !!port; }, version: function () { return ver; }, find: find, unlock: unlock, ring: ringNow, wakeNow: wakeNow, call: call, ensure: ensure, why: why, wakes: wakes, start: start, tick: tick, debts: debts, quiet: quiet, html: html, save: save, conf: conf };
})();
