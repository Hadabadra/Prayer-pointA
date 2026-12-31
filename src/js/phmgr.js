/* אברך — ניהול הטלפון וה-Bluetooth: הטלפונים המשויכים, ברירת המחדל, חיבור ושחרור, הדלקת Bluetooth, שיוך מכשיר חדש, ובדיקה של כל חיבור בנפרד.
   הכול ב״אחת שאלתי״: /phone/devices, /phone/line/*, /phone/check (1.0.21), ומסך ה-Bluetooth של ״הגדרות מערכת״ (/sys/radios/*, /sys/bluetooth/*).
   וגם מה שהיא ממשיכה לעשות כשאוצריא סגורה: חלונית מעל כל התוכנות והעברה לשקט (/phone/watch/*, 1.0.21). */
'use strict';

var PM = (function () {
  var s = { dev: null, radio: '', line: {}, found: null, err: '', chk: null, busy: '' };
  function app() { return A.has() && !window.AVRECH_STANDALONE; }
  function b(a, t, id, cl) { return '<button type="button" class="' + (cl || 'a-btn is-s') + '" data-pm="' + a + '"' + (id != null ? ' data-id="' + A.esc(id) + '"' : '') + (s.busy ? ' disabled' : '') + '>' + t + '</button>'; }
  function old(e) { return e && e.code === 'not_found'; }
  function why(e) { return old(e) ? 'לפעולה הזאת צריך ״אחת שאלתי״ 1.0.21' : /^(?:offline|unpaired|forbidden)$/.test(e && e.code) ? EN.why(e) : (e && e.message) || EN.why(e); }
  function html() { return app() ? '<details class="a-card need-br" id="ph-bt"><summary><b>הטלפון וה־Bluetooth</b> <span class="muted" id="pm-sum"></span></summary><div id="pm-b">' + body() + '</div></details>' : ''; }
  var NEED = { not_paired: 'עוד לא שויך טלפון למחשב. לוחצים ״חיפוש מכשיר חדש״', choose: 'בוחרים טלפון כברירת מחדל', phone_far: 'הטלפון כבוי, רחוק, או שה־Bluetooth שלו כבוי', connect: 'לוחצים ״חיבור״', released: 'הטלפון שוחרר לתוכנה אחרת. לוחצים ״חיבור״ כדי להחזיר', windows: 'לשיחות ישירות צריך Windows 11', windows_bug: 'צריך לעדכן את Windows', devmode: 'צריך להפעיל ב־Windows ״מצב מפתח״. החיוג הראשון מוביל לשם', setup: 'רכיב השיחות עוד לא הותקן. הוא מותקן בחיוג הראשון', in_call: 'נבדק רק בזמן שיחה', on_phone: 'הקול בטלפון. מעבירים בכפתור ״העברה לרמקול המחשב״', privacy: 'צריך לאשר בטלפון גישה לאנשי הקשר', phone_refused: 'צריך לאשר בטלפון את העברת הנתונים', phone_cut: 'החיבור נקטע באמצע הקריאה האחרונה. מנסים שוב' };
  function checkHtml() {
    var c = s.chk; if (!c) return ''; var row = function (n, x) { var st = x.state; return '<li class="pm-' + (st === 'ok' ? 'ok' : st === 'unknown' ? 'un' : 'no') + '"><b>' + n + ':</b> <span>' + (st === 'ok' ? 'עובד' : st === 'unknown' ? (x.need === 'in_call' ? NEED.in_call : 'עוד לא נבדק. הבדיקה היא בקריאה מהטלפון') : 'לא מחובר. ' + (NEED[x.need] || 'סיבה: ' + A.esc(x.need || 'לא ידועה'))) + '</span></li>'; };
    return '<div class="pm-c" role="status"><p><b data-i18n-skip>' + A.esc(c.phone || 'טלפון') + '</b> ' + (c.need ? '<span>' + (NEED[c.need] || A.esc(c.need)) + '</span>' : c.connected ? '<span>נמצא בטווח</span>' : '') + '</p><ul>' + row('שיחות', c.calls || {}) + row('אנשי קשר', c.contacts || {}) + row('קול', c.sound || {}) + '</ul></div>';
  }
  function body() {
    var L = s.line || {}, def = ((A.peek('x:cont') || {}).phone || {}).id;
    if (s.err) return '<p>' + A.esc(s.err) + '</p><p class="f-src">' + b('load', 'ניסיון נוסף') + '</p>'; if (!s.dev) return '<p class="muted">קורא את מצב החיבור…</p>';
    return '<label class="sd-inl"><input type="checkbox" class="sw" data-pm-radio="1"' + (s.radio === 'on' ? ' checked' : '') + (s.radio === '' || s.busy ? ' disabled' : '') + '> Bluetooth במחשב' + (s.radio === '' ? ' <span class="muted">(Windows לא מסר את המצב)</span>' : '') + '</label>' +
      '<h4>הטלפונים</h4>' + (s.dev.map(function (d) { var on = L.connected && (d.line || L.phone === d.name); return '<div class="ch-r"><span class="ch-i pm-i' + (on || d.connected ? ' is-on' : '') + '">' + IC('phone') + '</span><div class="kb-m"><b data-i18n-skip>' + A.esc(d.name) + '</b>' + (def === d.id ? ' <small class="sd-chip">ברירת המחדל</small>' : '') + '<small class="muted">' + (on ? 'מחובר לשיחות' : d.connected ? 'מחובר למחשב, לא לשיחות' : 'לא מחובר') + '</small></div><span class="ch-b">' + (on ? b('release', 'ניתוק') : b('conn', 'חיבור', d.id, 'a-btn is-s is-pri')) + (def === d.id ? '' : b('def', 'לברירת מחדל', d.id, 'a-link')) + (d.btId ? b('unpair', 'הסרה', d.id, 'a-link') : '') + '</span></div>'; }).join('') || '<p class="muted">לא נמצא טלפון שמשויך למחשב.</p>') +
      '<p class="f-src">' + b('check', 'בדיקת חיבור') + ' ' + b('scan', 'חיפוש מכשיר חדש') + ' ' + b('win', 'הגדרות Bluetooth של Windows', null, 'a-link') + '</p>' + (s.busy ? '<p class="muted" role="status">' + s.busy + '</p>' : '') + checkHtml() +
      (s.found ? '<h4>מכשירים שנמצאו</h4>' + (s.found.map(function (d) { return '<div class="ch-r"><div class="kb-m"><b data-i18n-skip>' + A.esc(d.name) + '</b></div><span class="ch-b">' + b('pair', 'שיוך', d.id) + '</span></div>'; }).join('') || '<p class="muted">לא נמצא מכשיר חדש. בטלפון: פותחים את מסך ה־Bluetooth, ומשאירים אותו פתוח בזמן החיפוש.</p>') : '') +
      '<h4>תוכנת טלפון אחרת</h4><p class="muted">טלפון מוסר את השיחות לתוכנה אחת בכל פעם. אם ״הטלפון במחשב״, ״דיבורית״ או תוכנה אחרת לא מצליחה להתחבר, ייתכן ש״אחת שאלתי״ מחזיקה את הטלפון. אחרי השחרור היא לא תתחבר מעצמה, עד שתלחצו כאן ״חיבור״ או תחייגו מכאן.</p><p class="f-src">' + (L.released ? '<b>הטלפון משוחרר.</b>' : b('release', 'לשחרר את הטלפון לתוכנה אחרת')) + '</p>';
  }
  function paint() { var x = A.$('pm-b'), q = A.$('pm-sum'); if (x) x.innerHTML = body(); if (q) q.textContent = s.line.released ? 'משוחרר לתוכנה אחרת' : s.line.connected ? 'מחובר: ' + (s.line.phone || '') : s.dev ? 'לא מחובר לשיחות' : ''; }
  async function load() {
    try { s.err = ''; await CT.load(); s.dev = (await EN.call('/phone/devices', {}, 20000)).devices || []; try { s.line = await EN.call('/phone/line/status', {}, 10000); } catch (e) { s.line = {}; } try { var r = ((await EN.call('/sys/radios/get', {}, 10000)).radios || []).filter(function (x) { return x.kind === 'bluetooth'; })[0]; s.radio = r ? (/^on$/i.test(r.state) ? 'on' : 'off') : ''; } catch (e) { s.radio = ''; } }
    catch (e) { s.err = why(e); } paint();
  }
  async function act(t, f) { if (s.busy) return; s.busy = t; paint(); try { await f(); } catch (e) { DG.fault('ניהול הטלפון: ' + (e.code || 'שגיאה')); A.toast(why(e), 'error'); } finally { s.busy = ''; } await load(); }
  async function setDef(d) { var c = await CT.load(); c.phone = { id: d.id, name: d.name }; await A.set('x:cont', c); }
  async function click(e) {
    var q = e.target.closest('[data-pm]'); if (!q) return false; var a = q.dataset.pm, d = (s.dev || []).filter(function (x) { return x.id === q.dataset.id; })[0];
    if (a === 'goto') { await A.go('phone', { focus: '#ph-bt' }); return true; } try { await EN.ensure(); } catch (x) { A.toast(why(x), 'error'); return true; }
    if (a === 'load') await load();
    if (a === 'conn') await act('מתחבר לטלפון…', async function () { if ((await CH.ready()) !== true) return; await EN.call('/phone/line/connect', { id: d.id }, 100000); if (!((A.peek('x:cont') || {}).phone)) await setDef(d); A.toast('הטלפון מחובר', 'ok'); });
    if (a === 'def') { await setDef(d); paint(); A.toast('נבחר כברירת מחדל', 'ok'); push().catch(function () {}); }
    if (a === 'release') await act('משחרר את הטלפון…', async function () { await EN.call('/phone/line/release', {}, 30000); A.toast('הטלפון שוחרר, ותוכנה אחרת יכולה להתחבר אליו', 'ok'); });
    if (a === 'check') await act('בודק…', async function () { var p = (A.peek('x:cont') || {}).phone; s.chk = await EN.call('/phone/check', p ? { id: p.id } : {}, 30000); });
    if (a === 'scan') await act('מחפש מכשירים. זה נמשך עד חצי דקה…', async function () { s.found = ((await EN.call('/sys/bluetooth/devices', { scan: true }, 60000)).devices || []).filter(function (x) { return !x.paired && x.kind !== 'le'; }); });
    if (a === 'pair') { var nid = q.dataset.id; await act('משייך. ייתכן שצריך לאשר בטלפון…', async function () { await EN.call('/sys/bluetooth/pair', { id: nid }, 90000); s.found = null; A.toast('המכשיר שויך', 'ok'); }); }
    if (a === 'unpair' && (await A.confirm('הסרת הטלפון', 'להסיר את ״' + d.name + '״ מהמחשב? כדי לחזור ולהשתמש בו צריך לשייך אותו מחדש.'))) await act('מסיר…', async function () { await EN.call('/sys/bluetooth/unpair', { id: d.btId }, 60000); var c = await CT.load(); if (c.phone && c.phone.id === d.id) { delete c.phone; await A.set('x:cont', c); } });
    if (a === 'win') try { await EN.call('/phone/line/settings', { page: 'bluetooth' }, 15000); } catch (x) { A.toast(why(x), 'error'); }
    return true;
  }
  async function change(e) { if (!e.target.dataset.pmRadio) return false; var on = e.target.checked; try { await EN.ensure(); } catch (x) { A.toast(why(x), 'error'); e.target.checked = !on; return true; } await act(on ? 'מדליק…' : 'מכבה…', function () { return EN.call('/sys/radios/set', { kind: 'bluetooth', on: on }, 30000); }); return true; }

  // ------------------------------------------------------------ כשאוצריא סגורה (/phone/watch/*)
  // שעות לשקט: בלי שבת וחג, וערבם אחר הצהריים
  function silent() { return PH.windows().filter(function (w) { var d = new Date(w[0] * 60000), k = A.keyOf(d), hol = function (x) { var h = HD.info(x); return A.wd(x) === 6 || !!(h && h.t === 'yt'); }; return !hol(k) && !(hol(A.add(k, 1)) && w[1] * 60000 > new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).getTime()); }); }
  var sent = '', namesSent = '';
  // נשלח רק כשמשהו השתנה. חלונית: כשהשיחות של הטלפון מוצגות במחשב. שקט: רק כשנבחר ״בשעות הסדרים״, כי כניסה לסדר נרשמת באוצריא
  async function push() {
    if (!app()) return; var c = A.peek('a:conf') || {}, on = c.br !== false && c.chIn === 'on' && c.chTop !== 'no', mode = c.br !== false && c.chPf && !c.chPfW ? c.chPf : ''; if (!on && !mode && !(await A.get('x:pw', 0))) return;
    await CT.load(); await SD.load(A.range(A.today(), A.add(A.today(), 7))); var d = A.peek('x:cont') || {}, W = PH.windows(), loud = (d.list || []).filter(function (x) { return CT.ringOf(x[1]).how === 'ring'; }).map(function (x) { return x[1]; }).slice(0, 500), b = { on: on, popup: c.chPop === 'quiet' ? 'quiet' : c.chPop === 'no' ? 'no' : 'always', quiet: W, loud: loud, mode: mode, silent: mode ? silent() : [], phone: (d.phone || {}).id || '' }, k = JSON.stringify(b);
    if (k !== sent) { await EN.call('/phone/watch/set', b, 15000); sent = k; await A.set('x:pw', on || mode ? 1 : 0); }
    var rich = PH.newer(EN.version(), '1.0.22'), l = on ? (d.list || []).map(function (x) { var y = [x[0], x[1]], a = rich ? CT.ctx(x[1]) : '', b = rich ? CT.lastNote(x[1]) : ''; return a || b ? y.concat([a, b]) : y; }) : []; if (on && rich) (await A.get('a:events', [])).forEach(function (e) { if (e.kind === 'chav' && e.who) String(e.phone || '').split(/[,;]/).forEach(function (p) { p = CT.num(p); if (p.length > 2 && !CT.nameOf(p)) l.push([e.who, p, CT.ctx(p), CT.lastNote(p)]); }); }); var js = JSON.stringify(l), n = rich + '|' + l.length + '|' + (d.at || '') + '|' + js.length + '|' + js.split('').reduce(function (h, c) { return (h * 31 + c.charCodeAt(0)) | 0; }, 7); if (n !== namesSent) { await EN.call('/phone/watch/names', { list: l }, 30000); namesSent = n; }
  }
  // מה שנרשם בחלונית שמעל התוכנות בזמן שאברך היה סגור: הערות, מי לחזור אליו והקלטות (/phone/inbox, 1.0.22)
  var pulling = false;
  async function inbox() {
    var c = A.peek('a:conf') || {}; if (pulling || !app() || c.br === false || c.chIn !== 'on') return; pulling = true;
    try {
      if (!EN.version()) await EN.find(); if (!PH.newer(EN.version(), '1.0.22')) return; var L = (await EN.call('/phone/inbox', {}, 10000)).items || []; if (!L.length) return; var had = (await A.get('x:inb', [])) || [], T = await A.get('a:tasks', []), n0 = T.length, R = (await A.get('a:rec', [])) || [], r0 = R.length; await CT.load();
      for (var i = 0; i < L.length; i++) { var x = L[i], w = x.name || CT.nameOf(x.number) || x.number || 'מספר חסוי', k = x.time.slice(0, 10), t = x.time.slice(11, 16); if (had.indexOf(x.id) >= 0) continue; had.push(x.id); if (x.type === 'note') await CT.addNote(x.number, w, x.text, k, t); if (x.type === 'later') T.push({ id: A.uid('t'), t: 'לחזור אל ' + w + (x.number && w !== x.number ? ', ' + x.number : ''), due: A.today() }); if (x.type === 'rec') R.unshift({ id: A.uid('r'), who: w, k: k, t: t, sec: x.sec, file: x.file, name: String(x.file).split(/[\\/]/).pop(), n: x.number }); }
      if (T.length > n0) await A.set('a:tasks', T); if (R.length > r0) await A.set('a:rec', R); await A.set('x:inb', had.slice(-300)); await EN.call('/phone/inbox/done', { ids: L.map(function (x) { return x.id; }) }, 10000); if (/^(?:phone|tasks|mem|home)$/.test(A.cur())) A.refresh();
    } finally { pulling = false; }
  }
  function start() { if (!app()) return; var f = function () { push().catch(function () {}); inbox().catch(function () {}); }; setTimeout(f, 12000); setInterval(f, 3e5); A.onSet(function (k) { if (/^(?:a:conf|x:cont)$/.test(k)) { clearTimeout(start.t); start.t = setTimeout(f, 3000); } }); }
  function wire(el) { var x = el.querySelector('#ph-bt'); if (!x) return; var go = function () { if (x.open && (!s.dev || s.err)) load().catch(ER.log); else if (x.open) paint(); }; x.addEventListener('toggle', go); if (x.open) setTimeout(go, 80); }
  document.addEventListener('click', function (e) { var g = e.target.closest && e.target.closest('[data-pm=goto]'); if (g && A.cur() !== 'phone') { var bg = g.closest('.a-dlg-bg'); if (bg) bg.remove(); A.go('phone', { focus: '#ph-bt' }); } });
  return { inbox: inbox, html: html, click: click, change: change, wire: wire, load: load, push: push, start: start, silent: silent, body: body, st: s };
})();
