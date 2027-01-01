/* אברך — עמוד הבית, יעדים וטיימר, לימוד יומי ותקופות, אירועים, חשבון כספי, סיכום וגרפים. */
'use strict';

var PL = (function () {
  function conf() { return A.peek('a:conf') || {}; }
  function opts(l, v) { return l.map(function (o) { return '<option value="' + A.esc(o[0]) + '"' + (String(o[0]) === String(v == null ? '' : v) ? ' selected' : '') + '>' + A.esc(o[1]) + '</option>'; }).join(''); }
  function val(box, id) { var e = box.querySelector(id); return e ? (e.type === 'checkbox' ? e.checked : e.value.trim()) : ''; }
  function cnt(n, one, many) { return n === 1 ? one : n + ' ' + many; }
  function shek(n) { return Math.round(n || 0).toLocaleString('he-IL') + ' ₪'; }
  async function loadAll(keys) { await SD.load(keys); for (var i = 0, m = A.yms(keys); i < m.length; i++) { await A.get('a:tl:' + m[i], {}); await A.get('a:sl:' + m[i], {}); } }

  // בורר טווח אחיד לעמודים: חודש שלם עם ניווט, או מתאריך עד תאריך. st = { a: עוגן, k, f, t }
  function rg(st) {
    var o; if (st.k === 'custom' && st.f && st.t) { var ks = rangeKeys('custom', st.f, st.t), n = ks.length; o = { keys: ks, label: label(ks), next: A.add(ks[n - 1], 1), prev: A.add(ks[0], -1), n: n }; } else o = A.month(st.a = st.a || A.today(), conf().calendar);
    o.html = '<button type="button" class="a-btn is-i" data-rg="prev" title="הקודם">›</button><b class="a-mlabel">' + A.esc(o.label) + '</b><button type="button" class="a-btn is-i" data-rg="next" title="הבא">‹</button><select data-rgk="1" title="הטווח">' + opts([['month', 'חודש'], ['custom', 'טווח תאריכים…']], st.k || 'month') + '</select>' + (st.k === 'custom' ? '<input type="date" data-rgd="f" value="' + (st.f || '') + '" title="מתאריך"> <input type="date" data-rgd="t" value="' + (st.t || '') + '" title="עד תאריך">' : ''); return o;
  }
  function rgEvent(st, o, e) {
    var d = e.target.dataset || {}, b = e.target.closest('[data-rg]');
    if (e.type === 'click' && b) { var fw = b.dataset.rg === 'next'; if (o.n) { if (fw) { st.f = o.next; st.t = A.add(o.next, o.n - 1); } else { st.t = o.prev; st.f = A.add(o.prev, 1 - o.n); } } else st.a = o[b.dataset.rg]; }
    else if (e.type === 'change' && d.rgk) { st.k = e.target.value; if (st.k === 'custom' && !st.f) { st.f = o.keys[0]; st.t = o.keys[o.keys.length - 1]; } }
    else if (e.type === 'change' && d.rgd) { if (!e.target.value) return true; st[d.rgd] = e.target.value; if (st.f > st.t) { if (d.rgd === 'f') st.t = st.f; else st.f = st.t; } } else return false;
    A.refresh(); return true;
  }

  // ============================================================ אירועים
  var KINDS = [['test', 'מבחן'], ['simcha', 'שמחה / חתונה'], ['chav', 'חברותא / קביעות עיתים'], ['chab', 'חבורה / שיעור שאני מוסר'], ['write', 'כתיבה: סיכום, מאמר, חידושים'], ['learn', 'תזכורת לימוד'], ['other', 'אירוע אחר']];
  var REP = [['', 'חד־פעמי'], ['day', 'כל יום'], ['days', 'בימים קבועים בשבוע'], ['week', 'כל שבוע'], ['month', 'כל חודש (עברי)'], ['year', 'כל שנה (עברי)']];
  function kindName(k) { return (KINDS.filter(function (x) { return x[0] === k; })[0] || ['', 'אירוע אחר'])[1]; }
  // חודש עברי שאין בו ל׳ — האירוע חל ביום האחרון שלו (כ״ט)
  function sameHebDay(d, k) { var a = A.hebParts(d), b = A.hebParts(k); if (a.d === b.d) return true; return a.d === 30 && b.d === 29 && A.hebParts(A.add(k, 1)).d === 1; }
  function occurs(e, k) {
    if (k < e.date || (e.until && k > e.until)) return false;
    if (!e.rep) return k === e.date;
    if (e.rep === 'day') return true;
    if (e.rep === 'days') return (e.days || []).indexOf(A.wd(k)) >= 0;
    if (e.rep === 'week') return A.wd(k) === A.wd(e.date);
    if (!sameHebDay(e.date, k)) return false;
    if (e.rep === 'month') return true;
    var x = A.hebParts(e.date).m, y = A.hebParts(k).m; return x === y || (/^אדר/.test(x) && /^אדר/.test(y) && y !== 'אדר א׳' && !/א['׳]$/.test(y));
  }
  function next(e, from) { if (!e.rep) return e.date; for (var i = 0, k = from < e.date ? e.date : from; i < 400; i++, k = A.add(k, 1)) if (occurs(e, k)) return e.until && k > e.until ? null : k; return null; }
  function upcoming(evs, from, days) {
    var o = []; A.range(from, A.add(from, days)).forEach(function (k) { evs.forEach(function (e) { if (occurs(e, k)) o.push({ k: k, e: e }); if (e.submit === k) o.push({ k: k, e: e, sub: true }); }); }); return o;
  }
  function inDays(k) { var n = A.num(k) - A.num(A.today()); return n === 0 ? 'היום' : n === 1 ? 'מחר' : n === 2 ? 'מחרתיים' : n < 0 ? 'לפני ' + (-n) + ' ימים' : 'בעוד ' + n + ' ימים'; }

  var PAID = /^(?:test|chab|write|learn|other)$/;
  async function editEvent(e) {
    var frames = await A.get('a:frames', []), isNew = !e || !e.id, F = 'front'; await CT.load(); e = e || { kind: 'test', date: A.today(), remind: 3 }; var ref = e.ref;
    var b = '<div class="a-form"><label>סוג <select id="ev-k">' + opts(KINDS, e.kind) + '</select></label><label>שם <input type="text" id="ev-t" value="' + A.esc(e.title || '') + '" placeholder="מבחן חודשי, חתונת…"></label>' +
      '<label>תאריך <input type="date" id="ev-d" value="' + A.esc(e.date) + '"> <span class="muted" id="ev-h">' + A.esc(A.heb(e.date, true)) + '</span></label><label>שעה <input type="time" id="ev-tm" value="' + A.esc(e.time || '') + '"></label>' +
      '<label>חזרה <select id="ev-r">' + opts(REP, e.rep) + '</select></label><label>עד תאריך (בחוזר, לא חובה) <input type="date" id="ev-u" value="' + A.esc(e.until || '') + '"></label>' +
      '<div id="ev-days"' + (e.rep === 'days' ? '' : ' hidden') + '><span class="f-l">הימים</span><div class="chips">' + A.DOWS.map(function (d, i) { return '<label class="chip"><input type="checkbox" data-ed="' + i + '"' + ((e.days || [0, 1, 2, 3, 4]).indexOf(i) >= 0 ? ' checked' : '') + '>' + d + '</label>'; }).join('') + '</div></div>' +
      '<div class="ev-chav"' + (e.kind === 'chav' ? '' : ' hidden') + '><label>עם מי <input type="text" id="ev-w" autocomplete="off" value="' + A.esc(e.who || '') + '" placeholder="שם החברותא, לא חובה"></label><datalist id="ev-dl"></datalist><label>איך לומדים <select id="ev-md">' + opts(CH.MODES, e.mode || F) + '</select></label><label>עד שעה <input type="time" id="ev-to" value="' + A.esc(e.to || '') + '"></label><label>להזכיר <input type="number" min="0" max="180" id="ev-b" value="' + (e.bef == null ? 10 : e.bef) + '"> דקות לפני</label><label' + (ZK.off() ? ' hidden' : '') + '>קוד ללימוד משני מחשבים <input type="text" id="ev-zk" maxlength="60" value="' + A.esc(e.zk || '') + '" placeholder="אותו קוד אצל שניכם, לא חובה"></label></div>' +
      '<label>טלפון <input type="tel" class="ltr" id="ev-ph" maxlength="60" value="' + A.esc(e.phone || '') + '" placeholder="לא חובה. אפשר כמה, עם פסיק"></label><label>כתובת או מקום <input type="text" id="ev-pl" maxlength="200" value="' + A.esc(e.place || '') + '" placeholder="נפתחת במפה בלחיצה, לא חובה"></label><label>קישור <input type="url" class="ltr" id="ev-ln" maxlength="500" value="' + A.esc(e.link || '') + '" placeholder="https://"></label>' +
      '<p class="f-src"><button type="button" class="a-btn is-s" id="ev-bk">' + IC('daily') + 'הספר הנלמד, מאוצריא</button> <span id="ev-bn" class="muted">' + A.esc(BK.name(ref) || 'לא נבחר ספר') + '</span> <button type="button" class="a-link" id="ev-bx"' + (ref ? '' : ' hidden') + '>הסרה</button></p>' +
      '<div class="ev-test"' + (e.kind === 'test' ? '' : ' hidden') + '><label>החומר למבחן <textarea id="ev-m" rows="2">' + A.esc(e.material || '') + '</textarea></label><label>תאריך הגשה <input type="date" id="ev-s" value="' + A.esc(e.submit || '') + '"></label></div>' +
      '<div class="ev-pay"' + (PAID.test(e.kind) ? '' : ' hidden') + '><label>מלגה (₪, לא חובה) <input type="number" min="0" id="ev-py" value="' + (e.pay || '') + '"></label><p class="muted">נרשמת כהכנסה כשמסמנים ״בוצע״. באירוע ששייך למסגרת היא נכנסת לחישוב של המסגרת.</p></div>' +
      '<label>להזכיר בעמוד הבית <input type="number" min="0" max="60" id="ev-n" value="' + (e.remind == null ? 3 : e.remind) + '"> ימים לפני</label><label>תזכורות נוספות (ימים לפני, עם פסיקים) <input type="text" class="ltr" id="ev-mr" maxlength="30" value="' + A.esc((e.more || []).join(', ')) + '" placeholder="7, 1"></label>' +
      (frames.length ? '<label>מסגרת <select id="ev-f">' + opts([['', '—']].concat(frames.map(function (f) { return [f.id, f.name]; })), e.frame) + '</select></label>' : '') + (SD.list().length ? '<label>סדר <select id="ev-sd"></select></label>' : '') + '<label>שיעור לשמיעה <select id="ev-ls">' + (await LS.opts(e.les)) + '</select></label><label>הערה <input type="text" id="ev-o" value="' + A.esc(e.note || '') + '"></label></div>';
    var r = await A.dialog(isNew ? 'אירוע חדש' : 'עריכת אירוע', b, isNew ? [['ביטול', ''], ['הוספה', 'ok']] : [['מחיקה', 'del'], ['ביטול', ''], ['שמירה', 'ok']], function (box) {
      CT.complete(box.querySelector('#ev-w'), box.querySelector('#ev-dl'), box.querySelector('#ev-ph')); var q = function (s) { return box.querySelector(s); }, bk = function () { q('#ev-bn').textContent = BK.name(ref) || 'לא נבחר ספר'; q('#ev-bx').hidden = !ref; };
      q('#ev-k').onchange = function (x) { var ch = x.target.value === 'chav'; q('.ev-test').hidden = x.target.value !== 'test'; q('.ev-pay').hidden = !PAID.test(x.target.value); q('.ev-chav').hidden = !ch; if (ch && isNew && !q('#ev-r').value) { q('#ev-r').value = 'days'; q('#ev-r').dispatchEvent(new Event('change', { bubbles: true })); q('#ev-n').value = 0; } };
      q('#ev-r').addEventListener('change', function (x) { q('#ev-days').hidden = x.target.value !== 'days'; }); q('#ev-bk').onclick = async function () { var x = await BK.pick(); if (x) { ref = x; bk(); } }; q('#ev-bx').onclick = function () { ref = undefined; bk(); };
      var sd = q('#ev-sd'), fs = function () { if (!sd) return; var f = q('#ev-f') ? q('#ev-f').value : '', v = sd.value || e.sid || ''; sd.innerHTML = opts([['', '—']].concat(SD.list().filter(function (s) { return !f || s.frame === f; }).map(function (s) { return [s.id, s.name + (s.from && s.to ? ' (' + s.from + '–' + s.to + ')' : '')]; })), v); }; fs(); if (q('#ev-f')) q('#ev-f').addEventListener('change', fs);
      if (sd) sd.addEventListener('change', function () { var s = SD.byId(sd.value); if (!s) return; if (!q('#ev-tm').value && s.from) q('#ev-tm').value = s.from; if (!q('#ev-to').value && s.to) q('#ev-to').value = s.to; if (q('#ev-f') && s.frame) q('#ev-f').value = s.frame; });
      box.querySelector('#ev-d').onchange = function (x) { box.querySelector('#ev-h').textContent = x.target.value ? A.heb(x.target.value, true) : ''; }; });
    var l = await A.get('a:events', []);
    if (r.v === 'del') { if (!(await A.confirm('מחיקת אירוע', 'למחוק את ״' + e.title + '״?'))) return; await unpublish(e); await A.set('a:events', l.filter(function (x) { return x.id !== e.id; })); return A.refresh(); }
    if (r.v !== 'ok') return; var x = r.box;
    if (!val(x, '#ev-d')) { A.toast('צריך לבחור תאריך', 'error'); return; }
    var chv = val(x, '#ev-k') === 'chav', dys = [].slice.call(x.querySelectorAll('[data-ed]:checked')).map(function (q) { return +q.dataset.ed; }); if (val(x, '#ev-r') === 'days' && !dys.length) return A.toast('צריך לבחור לפחות יום אחד', 'error');
    var isP = PAID.test(val(x, '#ev-k')), more = val(x, '#ev-mr').split(/[^\d]+/).map(Number).filter(function (n, i, z) { return n > 0 && n <= 60 && z.indexOf(n) === i; });
    var o = { ref: ref, pay: isP && +val(x, '#ev-py') || undefined, more: more.length ? more : undefined, mode: chv ? val(x, '#ev-md') : undefined, phone: val(x, '#ev-ph') || undefined, place: val(x, '#ev-pl') || undefined, link: /^https?:\/\/\S+$/i.test(val(x, '#ev-ln')) ? val(x, '#ev-ln') : undefined, sid: val(x, '#ev-sd') || undefined, days: val(x, '#ev-r') === 'days' ? dys : undefined, who: chv && val(x, '#ev-w') || undefined, to: chv && val(x, '#ev-to') || undefined, bef: chv ? +val(x, '#ev-b') || 0 : undefined, zk: chv && val(x, '#ev-zk') || undefined, id: e.id || A.uid('e'), kind: val(x, '#ev-k'), title: val(x, '#ev-t') || (chv && val(x, '#ev-w') ? 'חברותא עם ' + val(x, '#ev-w') : chv ? 'קביעות עיתים' : kindName(val(x, '#ev-k'))), date: val(x, '#ev-d'), time: val(x, '#ev-tm') || undefined, rep: val(x, '#ev-r') || undefined, until: val(x, '#ev-u') || undefined, material: val(x, '#ev-m') || undefined,
      submit: val(x, '#ev-s') || undefined, remind: +val(x, '#ev-n') || 0, frame: val(x, '#ev-f') || undefined, note: val(x, '#ev-o') || undefined, les: val(x, '#ev-ls') || undefined, done: e.done || {}, pub: e.pub };
    var i = l.findIndex(function (q) { return q.id === o.id; }); if (i >= 0) l[i] = o; else l.push(o);
    await A.set('a:events', l); if (o.pub) { await unpublish(e); await publish(o); } A.refresh();
  }

  // שליחה ללוח השנה של אוצריא: עד 60 הימים הקרובים; בקובץ העצמאי — הורדת קובץ ICS
  function iso(k, t) { var p = k.split('-'), m = A.toMin(t || '08:00'); return new Date(+p[0], +p[1] - 1, +p[2], Math.floor(m / 60), m % 60).toISOString(); }
  async function publish(e) {
    var n = 0, keys = []; if (window.AVRECH_STANDALONE || !A.has()) { icsFile([e]); return -1; }
    var list = upcoming([e], A.today(), 60); if (!list.length && e.date > A.today()) list = [{ k: e.date, e: e }];
    for (var i = 0; i < list.length; i++) { var key = 'avrech:' + e.id + ':' + list[i].k + (list[i].sub ? ':s' : ''), ok = false;
      try { var r = await Otzaria.call('publishedData.upsert', { type: 'calendar.event', scope: 'global', key: key, payload: { title: (list[i].sub ? 'הגשה: ' : '') + e.title, startsAt: iso(list[i].k, e.time), source: 'אברך', importance: 'normal', description: [e.material, e.note].filter(Boolean).join(' · ') } }); ok = !!r && r.success !== false && !r.error; } catch (x) {}
      if (ok) { n++; keys.push(key); } }
    var l = await A.get('a:events', []), q = l.filter(function (x) { return x.id === e.id; })[0]; if (q) { q.pub = keys.length ? keys : undefined; await A.set('a:events', l); }
    return n;
  }
  async function unpublish(e) { if (!Array.isArray(e.pub) || window.AVRECH_STANDALONE || !A.has()) return; for (var i = 0; i < e.pub.length; i++) await A.call('publishedData.remove', { type: 'calendar.event', scope: 'global', key: e.pub[i] }); }
  function icsFile(evs) {
    var q = function (s) { return String(s || '').replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n'); }, out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Hadabadra//Avrech//HE'];
    upcoming(evs, A.add(A.today(), -30), 395).forEach(function (o) { var d = o.k.replace(/-/g, ''), t = o.e.time && !o.sub;
      out.push('BEGIN:VEVENT', 'UID:' + o.e.id + '-' + d + (o.sub ? 's' : '') + '@avrech', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), t ? 'DTSTART:' + d + 'T' + o.e.time.replace(':', '') + '00' : 'DTSTART;VALUE=DATE:' + d, 'SUMMARY:' + q((o.sub ? 'הגשה: ' : '') + o.e.title), 'DESCRIPTION:' + q([o.e.material, o.e.note, A.foot()].filter(Boolean).join('\n')), 'URL:' + A.LINKS[0][1]);
      if (o.e.remind) out.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + q(o.e.title), 'TRIGGER:-P' + o.e.remind + 'D', 'END:VALARM'); out.push('END:VEVENT'); });
    out.push('END:VCALENDAR'); A.download('אברך - אירועים.ics', out.join('\r\n'), 'text/calendar;charset=utf-8');
  }
  // ייבוא: קובץ ICS, או שורות ״תאריך שם״ (2026-12-31 או 31/12/2026)
  function parse(txt) {
    var o = []; if (/BEGIN:VEVENT/.test(txt)) { txt = txt.replace(/\r?\n[ \t]/g, '');
      txt.split('BEGIN:VEVENT').slice(1).forEach(function (b) { b = b.split('END:VEVENT')[0]; var d = b.match(/DTSTART[^:\n]*:(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})\d{2}(Z?))?/), s = b.match(/SUMMARY[^:\n]*:(.*)/); if (!d) return;
        var k = d[1] + '-' + d[2] + '-' + d[3], tm = d[4] ? d[4] + ':' + d[5] : undefined; if (d[6]) { var z = new Date(Date.UTC(+d[1], +d[2] - 1, +d[3], +d[4], +d[5])); k = A.keyOf(z); tm = A.pad(z.getHours()) + ':' + A.pad(z.getMinutes()); }
        o.push({ date: k, time: tm, title: s ? s[1].trim().replace(/\\([,;\\])/g, '$1').replace(/\\n/g, ' ') : 'אירוע' }); });
      return o; }
    txt.split(/\r?\n/).forEach(function (l) { var m = l.match(/(\d{4})-(\d{1,2})-(\d{1,2})/), k, t; if (m) k = m[1] + '-' + A.pad(m[2]) + '-' + A.pad(m[3]); else if ((m = l.match(/(\d{1,2})[\/.](\d{1,2})[\/.](\d{2,4})/))) k = (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + A.pad(m[2]) + '-' + A.pad(m[1]); else { var z = { s: FP.norm(l) }, hd = FP.date(z, 1); if (!hd || !hd.k) return; var c = FP.clock(z), n = FP.tidy(z.s); if (n) o.push({ date: hd.k, time: c ? A.hhmm(c.amb && c.m < 420 ? c.m + 720 : c.m) : undefined, title: n }); return; }
      if (isNaN(A.num(k)) || A.fromNum(A.num(k)) !== k) return; t = l.replace(m[0], '').replace(/^[\s,;:\-–|\t"]+|[\s,;:\-–|\t"]+$/g, ''); o.push({ date: k, title: t || 'אירוע' }); });
    return o;
  }
  async function importEvents() {
    var got = '', r = await A.dialog('ייבוא אירועים', '<div class="a-form"><p>מ״עיון ההלכה״, מיומן אחר או מרשימה: בוחרים קובץ לוח (ICS) או קובץ טקסט, או מדביקים שורות — תאריך ואחריו שם.</p><label>קובץ <input type="file" id="im-f" accept=".ics,.txt,.csv"></label><label>או הדבקה <textarea id="im-t" rows="5" placeholder="31/12/2026 מבחן בבבא בתרא"></textarea></label><label>סוג <select id="im-k">' + opts(KINDS, 'test') + '</select></label></div>', [['ביטול', ''], ['ייבוא', 'ok']], function (box) {
      box.querySelector('#im-f').onchange = async function (e) { if (e.target.files[0]) got = await e.target.files[0].text(); }; });
    if (r.v !== 'ok') return; var l = await A.get('a:events', []), k = val(r.box, '#im-k'), n = 0;
    parse(got + '\n' + val(r.box, '#im-t')).forEach(function (x) { if (l.some(function (y) { return y.date === x.date && y.title === x.title; })) return; l.push({ id: A.uid('e'), kind: k, title: x.title, date: x.date, time: x.time, remind: 3, done: {} }); n++; });
    await A.set('a:events', l); A.toast(n ? 'נוספו ' + n + ' אירועים' : 'לא נמצאו שורות עם תאריך', n ? 'ok' : 'error'); A.refresh();
  }
  async function toggleDone(id, k, on) { var l = await A.get('a:events', []), e = l.filter(function (x) { return x.id === id; })[0]; if (!e) return; e.done = e.done || {}; if (on) e.done[k] = 1; else delete e.done[k]; await A.set('a:events', l);
    if (e.pay && !e.frame) { var m = await A.get('a:money', []), mid = 'ev' + e.id + k, i = m.findIndex(function (x) { return x.id === mid; }); if (on && i < 0) { m.push({ id: mid, kind: 'in', date: k > A.today() ? A.today() : k, sum: e.pay, text: 'מלגה: ' + e.title }); await A.set('a:money', m); A.toast('המלגה נרשמה כהכנסה: ' + shek(e.pay), 'ok'); } else if (!on && i >= 0) { m.splice(i, 1); await A.set('a:money', m); } } }

  var evF = '';
  async function renderEvents(el) {
    var evs = await A.get('a:events', []), fr = await A.get('a:frames', []), t = A.today(), mo = A.month(t, conf().calendar), src = evs.filter(function (e) { return !evF || e.kind === evF; });
    var row = function (o) { var e = o.e, f = fr.filter(function (x) { return x.id === e.frame; })[0], d = e.done && e.done[o.k];
      return '<tr class="' + (d ? 'is-done' : '') + '" id="ev-' + e.id + '"><td><input type="checkbox" data-done="' + e.id + '" data-k="' + o.k + '"' + (d ? ' checked' : '') + (o.sub ? ' disabled' : '') + ' title="בוצע"></td><td><b>' + A.esc(A.heb(o.k)) + '</b> <small>' + A.greg(o.k) + '</small><br><small class="muted">' + inDays(o.k) + (e.time ? ' · ' + e.time + (e.to ? '–' + e.to : '') : '') + '</small></td>' +
        '<td>' + A.esc(o.sub ? 'הגשה' : kindName(e.kind)) + '</td><td><b>' + A.esc(e.title) + '</b>' + (e.material ? '<br><small>החומר: ' + A.esc(e.material) + '</small>' : '') + (e.pay ? '<br><small>מלגה: ' + shek(e.pay) + '</small>' : '') + (e.phone ? '<br><button type="button" class="a-link" data-ev="dial" data-id="' + e.id + '">חיוג</button>' : '') + (e.place ? '<br><button type="button" class="a-link" data-ev="map" data-id="' + e.id + '" title="פתיחה במפה">' + A.esc(e.place) + '</button>' : '') + (e.pub ? '<br><a class="a-link" href="otzaria://open/calendar">בלוח השנה של אוצריא</a>' : '') + (e.les ? '<br><button type="button" class="a-link" data-ev="les" data-id="' + e.id + '">לשמיעת השיעור</button>' : '') + (e.link ? '<br><button type="button" class="a-link" data-ev="link" data-id="' + e.id + '">פתיחת הקישור</button>' : '') + (e.note ? '<br><small>' + A.esc(e.note) + '</small>' : '') + (e.ref ? '<br><button type="button" class="a-link" data-ev="book" data-id="' + e.id + '">פתיחה באוצריא: ' + A.esc(BK.name(e.ref)) + '</button>' : '') + '</td><td>' + A.esc(f ? f.name : '') + '</td><td><button type="button" class="a-link" data-ev="edit" data-id="' + e.id + '">עריכה</button> · <button type="button" class="a-link" data-ev="pub" data-id="' + e.id + '">' + (e.pub ? 'בלוח ✓' : 'ללוח השנה') + '</button></td></tr>'; };
    var tbl = function (l, empty) { return l.length ? '<div class="a-tablewrap"><table class="a-table"><thead><tr><th>בוצע</th><th>מתי</th><th>סוג</th><th>אירוע</th><th>מסגרת</th><th></th></tr></thead><tbody>' + l.map(row).join('') + '</tbody></table></div>' : '<p class="muted">' + empty + '</p>'; };
    // חוזר יומי — רק המופע הקרוב, כדי לא להציף
    var daily = {}, up = upcoming(src, t, 120).filter(function (o) { if (o.e.rep !== 'day' && o.e.rep !== 'days') return true; if (daily[o.e.id]) return false; return (daily[o.e.id] = 1); });
    var past = upcoming(src.filter(function (e) { return e.rep !== 'day' && e.rep !== 'days'; }), A.add(t, -60), 59).reverse(), sim = upcoming(evs.filter(function (e) { return e.kind === 'simcha'; }), mo.keys[0], mo.keys.length - 1);
    el.innerHTML = '<div class="a-head"><h2>אירועים</h2><div class="a-tools"><button type="button" class="a-btn is-pri" data-ev="add" id="ev-add">אירוע חדש</button><button type="button" class="a-btn" data-ev="imp" id="ev-imp">ייבוא</button><button type="button" class="a-btn" data-ev="ics" title="קובץ לכל תוכנת לוח שנה">קובץ לוח (ICS)</button></div></div>' +
      '<p class="a-seg" id="ev-filter"><button type="button" data-ef="" class="' + (!evF ? 'is-on' : '') + '">הכול</button>' + KINDS.map(function (k) { return '<button type="button" data-ef="' + k[0] + '" class="' + (evF === k[0] ? 'is-on' : '') + '">' + k[1] + '</button>'; }).join('') + '</p>' +
      '<section class="a-card" id="ev-up"><h3>הקרובים</h3>' + tbl(up, 'אין אירועים קרובים. ״אירוע חדש״: מבחן, שמחה, או תזכורת לימוד יומית.') + '</section>' +
      '<section class="a-card" id="ev-sim"><h3>לוח שמחות — ' + A.esc(mo.label) + '</h3>' + (sim.length ? sim.map(function (o) { return '<p class="ev-s"><b>' + A.esc(A.heb(o.k)) + '</b>, יום ' + A.DOW[A.wd(o.k)] + (o.e.time ? ' ' + o.e.time : '') + ' — ' + A.esc(o.e.title) + (o.e.note ? ' · ' + A.esc(o.e.note) : '') + '</p>'; }).join('') : '<p class="muted">אין שמחות רשומות החודש.</p>') + '</section>' +
      (past.length ? '<details class="a-card"><summary><b>שהיו</b> <span class="muted">(60 הימים האחרונים)</span></summary>' + tbl(past, '') + '</details>' : '') +
      '<p class="muted">קשור: ' + [['com.maycode.haluach-hayehudi', 'הלוח היהודי'], ['com.chadbedera.iyun-halacha', 'עיון ההלכה'], ['zikaron-notes', 'פתקים ותזכורות']].map(function (x) { return AW.plugLink(x[0], x[1]); }).join(' · ') + '</p>';
    el.onclick = async function (e) {
      if (await AW.plugClick(e)) return; var f = e.target.closest('[data-ef]'); if (f) { evF = f.dataset.ef; return A.refresh(); }
      var b = e.target.closest('[data-ev]'); if (!b) return; var ev = evs.filter(function (x) { return x.id === b.dataset.id; })[0], a = b.dataset.ev;
      if (a === 'add') return editEvent(); if (a === 'book') return BK.open(ev.ref); if (a === 'dial') return CH.dial(ev.phone, { who: ev.who || ev.title, ev: ev.id }); if (a === 'map') return AP.map(ev.place); if (a === 'link') return A.openUrl(ev.link); if (a === 'edit') return editEvent(ev); if (a === 'imp') return importEvents(); if (a === 'ics') return evs.length ? icsFile(evs) : A.toast('אין אירועים לייצא', 'error');
      if (a === 'les') return LS.run(ev.les);
      if (a === 'pub') { if (ev.pub) { await unpublish(ev); ev.pub = undefined; await A.set('a:events', evs); A.toast('הוסר מלוח השנה'); } else { var n = await publish(ev); if (n >= 0) A.toast(n ? 'נוסף ללוח השנה של אוצריא' : 'אוצריא לא אישרה את ההוספה ללוח', n ? 'ok' : 'error'); } return A.refresh(); }
    };
    el.onchange = async function (e) { var d = e.target.closest('[data-done]'); if (d) { await toggleDone(d.dataset.done, d.dataset.k, d.checked); A.refresh(); } };
  }

  // ============================================================ לימוד יומי ותקופות
  function streak(id) { var n = 0, k = LK.day(), has = function (d) { var g = SD.day(d).g; return g && g[id]; }; if (!has(k)) k = A.add(k, -1); var g = (conf().goals || []).filter(function (x) { return x.id === id; })[0] || {}, S = g.bk && g.bk.sch, off = function (d) { return S && d >= S[0][0] && !DV.entry(g, d); }; for (var i = 0; i < 800 && n < 400; i++, k = A.add(k, -1)) { if (has(k)) n++; else if (!off(k)) break; } return n; }
  async function renderDaily(el) {
    await A.get('a:lk', {}); await A.get('a:bf', []); await LK.check(); await LK.sync(); var t = LK.day(), days = A.range(A.add(t, -13), t), gs = conf().goals || []; await SD.load(A.range(A.add(t, -92), A.add(t, 1))); await DY.load(gs); if (Object.keys(SD.day(A.add(t, 1)).g || {}).length) days = days.slice(1).concat([A.add(t, 1)]);
    var h = '<div class="a-head"><h2>לימוד יומי</h2><div class="a-tools"><button type="button" class="a-btn is-pri" data-dl="goal">קביעות חדשה</button><button type="button" class="a-btn" data-dl="div" id="dl-div">חלוקת ספר לימים</button></div></div><section class="a-card" id="dl-goals"><h3>הקביעויות היומיות</h3>';
    h += gs.length ? '<div class="a-tablewrap"><table class="a-table dl-t"><thead><tr><th>לימוד</th>' + days.map(function (k) { return '<th title="' + A.esc(A.dayTitle(k)) + '" class="' + (k === t ? 'is-now' : '') + '">' + A.DOWS[A.wd(k)] + '<br><small>' + A.gem(A.hebParts(k).d) + '</small></th>'; }).join('') + '<th>ברצף</th></tr></thead><tbody>' +
      gs.map(function (g) { return '<tr><th>' + A.esc(g.text) + (LK.title(g.lk, t) || DY.text(g, t) ? '<br><small class="muted">היום: ' + A.esc(LK.title(g.lk, t) || DY.text(g, t)) + '</small>' : '') + '<br>' + (DY.can(g) ? '<button type="button" class="a-link" data-dl="otz" data-id="' + g.id + '">פתיחה באוצריא</button> ' : '') + (g.bk && g.bk.sch ? '<button type="button" class="a-link" data-dl="sch" data-id="' + g.id + '">הלוח והייצוא</button> <button type="button" class="a-link" data-dl="read" data-id="' + g.id + '">הצגה כאן</button> ' + (DV.behind(g, t).length ? '<small class="is-warn">להשלים: ' + DV.behind(g, t).length + '</small> ' : '') : g.bk ? '<button type="button" class="a-link" data-dl="read" data-id="' + g.id + '">הצגה כאן</button> <button type="button" class="a-link" data-dl="ex" data-id="' + g.id + '">ייצוא הלוח</button> ' : '') + (g.lk ? '<button type="button" class="a-link" data-dl="lk" data-id="' + g.id + '">פתיחה ב״לשקוד״</button>' : '') + ' <button type="button" class="a-link" data-dl="edit" data-id="' + g.id + '">עריכה</button></th>' + days.map(function (k) { var d = SD.day(k); if (g.bk && g.bk.sch && !DV.entry(g, k) && !(d.g && d.g[g.id])) return '<td class="muted" title="אין לימוד ביום הזה">–</td>'; return '<td class="' + (k === t ? 'is-now' : '') + '"><input type="checkbox" data-dg="' + g.id + '" data-k="' + k + '"' + (d.g && d.g[g.id] ? ' checked' : '') + ' aria-label="' + A.esc(g.text + ' ' + A.heb(k)) + '"></td>'; }).join('') + '<td><b>' + streak(g.id) + '</b></td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="muted">אין עדיין קביעויות. למשל: דף יומי, הלכה יומית, משנה יומית.</p>';
    h += '<p><button type="button" class="a-btn" data-dl="goal">הוספת קביעות יומית</button> <button type="button" class="a-btn" data-dl="div">חלוקת ספר לימים</button> <button type="button" class="a-btn" data-dl="divf">לימוד מקובץ Word או PDF</button> <a class="a-btn" href="otzaria://open/daily_page">הדף היומי, צורת הדף באוצריא</a></p>' + LK.html();
    el.innerHTML = h + '</section>' + LS.reviews().replace('ls-rev', 'dl-rev');
    el.onclick = async function (e) { if (await AW.plugClick(e) || await LK.click(e)) return; var b = e.target.closest('[data-dl]'); if (!b) return; var a = b.dataset.dl;
      var go = gs.filter(function (q) { return q.id === b.dataset.id; })[0]; if (a === 'lk') return LK.open(go.lk); if (a === 'otz') return DY.open(go); if (a === 'div') return DV.create(); if (a === 'sch') return DV.show(go); if (a === 'read') return BF.show(go); if (a === 'ex') return DY.expDaily(go); if (a === 'divf') { var bf = await BF.pick(); return bf && DV.create(null, bf); } var bk = go && go.bk;
      var r = await A.dialog(go ? 'עריכת קביעות' : 'קביעות יומית', '<div class="a-form"><label>מה לומדים כל יום <input type="text" id="g-t" maxlength="60" value="' + A.esc(go ? go.text : '') + '"></label><label>חיבור ל״לשקוד״ <select id="g-lk">' + LK.opts(go && go.lk) + '</select></label><p class="muted">לימוד מחובר נפתח ישר ב״לשקוד״ (גרסה ' + LK.FROM + ' ומעלה). העברת הסימונים: ' + (LK.sup('done') ? 'פועלת' : A.esc(LK.wait())) + '.</p><p class="f-src"><button type="button" class="a-btn is-s" data-g-bk="1">ספר מאוצריא וקצב</button> <span class="muted" id="g-bn">' + A.esc(bk ? DY.text(go, t) : 'לא נבחר') + '</span> <button type="button" class="a-link" data-g-nb="1"' + (bk ? '' : ' hidden') + '>להסיר</button></p></div>', go ? [['מחיקה', 'del'], ['ביטול', ''], ['שמירה', 'ok']] : [['ביטול', ''], ['הוספה', 'ok']], function (box) { var f = box.querySelector('#g-t'), s = box.querySelector('#g-lk'); f.addEventListener('input', function () { if (!go && !s._u) s.value = LK.guess(f.value); }); s.addEventListener('change', function () { s._u = 1; }); box.addEventListener('click', async function (e) { if (e.target.closest('[data-g-bk]')) { var n = await DY.choose(go); if (!n) return; bk = n; if (!f.value.trim()) f.value = n.b; } else if (e.target.closest('[data-g-nb]')) bk = undefined; else return; box.querySelector('#g-bn').textContent = bk ? BF.name(bk.b) + (bk.u && bk.u.length > 1 ? ', ' + bk.n + ' ליום' : '') : 'לא נבחר'; box.querySelector('[data-g-nb]').hidden = !bk; }); }); if (!r.v) return;
      var c = await A.get('a:conf'); c.goals = c.goals || []; if (r.v === 'del') { if (!(await A.confirm('מחיקת קביעות', 'להסיר את ״' + go.text + '״? הימים שסומנו לא יוצגו יותר.'))) return; c.goals = c.goals.filter(function (q) { return q.id !== go.id; }); } else { var v = val(r.box, '#g-t'), lk = val(r.box, '#g-lk') || undefined; if (!v) return A.toast('צריך לכתוב מה לומדים', 'error'); if (go) c.goals.forEach(function (q) { if (q.id === go.id) { q.text = v; q.lk = lk; q.bk = bk; } }); else c.goals.push({ id: A.uid('g'), text: v, lk: lk, bk: bk, since: A.today() }); } await A.set('a:conf', c); A.refresh(); };
    el.onchange = async function (e) { var x = e.target, d = x.dataset;
      if (d.dg) await SD.edit(d.k, function (o) { o.g = o.g || {}; if (x.checked) o.g[d.dg] = 1; else delete o.g[d.dg]; });
      else return; A.refresh(); };
  }

  // ============================================================ יעדים וטיימר
  // לפי איזה יעד לחשב: נשאל כאן, וניתן לשינוי תמיד
  function modeCard(md, raw, one) {
    var L = (A.hidden('ol') ? [] : [['ol', 'מקבלי עול תורה']]).concat([['all', 'יעד אישי, כולל הסדרים'], ['out', 'יעד אישי, רק מחוץ לסדרים']]);
    return '<section class="a-card" id="gl-mode"><h3>לפי איזה יעד לחשב?</h3><span class="a-seg">' + L.map(function (x) { return '<button type="button" data-gm0="' + x[0] + '" class="' + (raw && md === x[0] ? 'is-on' : '') + '">' + x[1] + '</button>'; }).join('') + '</span>' + (raw ? '' : '<p class="muted">עוד לא נבחר. בינתיים נספר כל הלימוד.</p>') + (md === 'ol' ? '<p><label class="sd-inl"><input type="checkbox" class="sw" id="gl-one"' + (one ? ' checked' : '') + '> הכול בעמוד אחד: להציג כאן, מתחת לטיימר, גם את הטבלה של מקבלי עול תורה</label></p>' : '') + '</section>';
  }
  // לימוד בנסיעה, בהמתנה, בבית: בשעות מדויקות או רק כמות
  async function outside() {
    var t = A.today(), r = await A.dialog('לימוד מחוץ לסדרים', '<div class="a-form"><label>תאריך <input type="date" id="lo-d" value="' + t + '"></label><label>איפה <input type="text" id="lo-n" list="lo-l" maxlength="40" placeholder="נסיעה, המתנה, בבית, בשמחה"><datalist id="lo-l"><option value="נסיעה"><option value="המתנה"><option value="בבית"><option value="בשמחה"><option value="בית הכנסת"></datalist></label><label>כמה דקות <input type="number" min="1" max="900" id="lo-m"></label><div class="f-row"><label>או משעה <input type="time" id="lo-f"></label><label>עד <input type="time" id="lo-t"></label></div><label>מה למדתי (לא חובה) <input type="text" id="lo-w" maxlength="300"></label></div>', [['ביטול', ''], ['רישום', 'ok']]); if (r.v !== 'ok') return;
    var g = function (i) { return val(r.box, '#lo-' + i); }, k = g('d') || t, m = +g('m'), n = g('n') || 'לימוד מחוץ לסדרים'; if (k > t) return A.toast('אי אפשר לרשום יום שעוד לא היה', 'error');
    if (g('f') && g('t')) { var key = 'a:tl:' + A.ym(k), all = await A.get(key, {}), sp = A.span(g('f'), g('t')); if (!sp) return A.toast('השעות זהות', 'error'); (all[k] = all[k] || []).push({ s: g('f'), e: g('t'), m: sp, n: n }); await A.set(key, all); } else if (m) await SD.edit(k, function (x) { (x.ex = x.ex || []).push({ n: n, m: m, c: 1 }); }); else return A.toast('צריך לכתוב כמה דקות, או שעת התחלה וסיום', 'error');
    if (g('w')) await SD.edit(k, function (x) { x.w = x.w || {}; x.w['*'] = x.w['*'] ? x.w['*'] + '\n' + g('w') : g('w'); }); A.toast('נרשם', 'ok'); A.refresh();
  }
  async function renderGoals(el) {
    var t = A.today(), wk = A.range(A.add(t, -6), t), hist = A.range(A.add(t, -59), t).reverse(); await loadAll(hist); await A.get('a:run', null);
    var g = SD.goalOf(t), base = (conf().goal && conf().goal.daily) || 0, m = SD.goalMin(t), md = SD.goalMode(), raw = (conf().goal || {}).mode, one = md === 'ol' && (conf().goal || {}).one, rows = hist.filter(function (k) { return (((A.peek('a:tl:' + A.ym(k)) || {})[k]) || []).length; });
    el.innerHTML = '<div class="a-head"><h2>יעדים וטיימר</h2><div class="a-tools"><button type="button" class="a-btn" data-out="1" id="gl-out">לימוד מחוץ לסדרים</button></div></div>' + modeCard(md, raw, one) + '<div class="gl-2"><section class="a-card" id="gl-timer"><h3>טיימר לימוד</h3><p class="a-big" id="gl-clock"></p><p class="gl-btns">' + AW.timerBtns() + '</p><p class="muted">״שמירה וממשיך״ — שומר את הזמן עד עכשיו והטיימר ממשיך.</p></section>' +
      '<section class="a-card" id="gl-goal"><h3>היעד היומי</h3>' + (g ? '<p class="a-big">' + A.dur(m) + ' <small>מתוך ' + A.dur(g) + '</small></p><div class="dl-bar"><i style="width:' + Math.min(100, 100 * m / g) + '%"></i></div><p class="muted">' + (m >= g ? 'היעד של היום הושלם ✓' : 'נשארו ' + A.dur(g - m)) + '</p>' : '<p class="muted">עוד לא נקבע יעד.</p>') + SP.todayHtml() + '<label' + (md === 'ol' ? ' hidden' : '') + '>יעד (שעות ליום) <input type="number" min="0" max="24" step="0.5" id="gl-set" value="' + (base ? base / 60 : '') + '"></label><p class="muted">' + (md === 'ol' ? 'לפי המכסה של מקבלי עול תורה.' : md === 'out' ? 'נספר רק לימוד מחוץ לסדרים.' : 'נספר כל הלימוד, גם בסדרים.') + (md === 'ol' ? '' : ' יעד שונה לכל יום בשבוע: בהגדרות העמוד.') + '</p></section></div>' +
      '<section class="a-card"><h3>שבעת הימים האחרונים</h3>' + chart(wk.map(function (k) { return { l: A.DOWS[A.wd(k)], v: SD.goalMin(k), t: A.dayTitle(k) }; }), g) + '</section>' + SP.card() +
      '<section class="a-card" id="gl-hist"><h3>היסטוריית הטיימר <span class="muted">(60 ימים)</span></h3>' + (rows.length ? '<table class="a-table"><tr><th>יום</th><th>סה״כ</th><th>מדידות</th></tr>' + rows.map(function (k) { var l = A.peek('a:tl:' + A.ym(k))[k]; return '<tr><td>' + A.DOWS[A.wd(k)] + ' ' + A.esc(A.heb(k)) + '</td><td><b>' + A.dur(SD.timerMin(k)) + '</b></td><td>' + l.map(function (x, i) { return '<span class="sd-pill"><span class="ltr">' + A.esc(x.s + '–' + x.e) + '</span> ' + A.dur(x.m) + (x.n ? ' · ' + A.esc(x.n) : '') + ' <button type="button" class="a-link" data-tx="' + i + '" data-k="' + k + '" title="מחיקת המדידה">' + IC('x') + '</button></span>'; }).join(' ') + '</td></tr>'; }).join('') + '</table>' : '<p class="muted">עוד לא נשמרו מדידות.</p>') + '</section>';
    AW.tick(el); if (one) { var os = document.createElement('div'); os.className = 'a-sub'; os.id = 'gl-ol'; await OL.render(os, {}); el.querySelector('.gl-2').after(os); }
    el.onclick = async function (e) { if (await SP.click(e)) return; if (e.target.closest('[data-out]')) return outside(); var gm = e.target.closest('[data-gm0]'); if (gm) { var c0 = await A.get('a:conf'); c0.goal = Object.assign({ timerCounts: true }, c0.goal, { mode: gm.dataset.gm0 }); await A.set('a:conf', c0); if (gm.dataset.gm0 === 'ol' && !OL.cfg().on) await OL.save({ on: true }); return A.refresh(); } var b = e.target.closest('[data-tm]'); if (b) return AW.timer(b.dataset.tm); var x = e.target.closest('[data-tx]'); if (x && await A.confirm('מחיקת מדידה', 'למחוק את המדידה הזו?')) { var key = 'a:tl:' + A.ym(x.dataset.k), all = await A.get(key, {}); all[x.dataset.k].splice(+x.dataset.tx, 1); await A.set(key, all); A.refresh(); } };
    el.onchange = async function (e) { if (await SP.change(e)) return; if (e.target.id === 'gl-one') { var c1 = await A.get('a:conf'); c1.goal = Object.assign({}, c1.goal, { one: e.target.checked }); await A.set('a:conf', c1); return A.refresh(); } if (e.target.id !== 'gl-set') return; var c = await A.get('a:conf'); c.goal = Object.assign({ timerCounts: true }, c.goal, { daily: Math.round((+e.target.value || 0) * 60) }); await A.set('a:conf', c); A.refresh(); };
  }

  // ============================================================ גרפים
  // d: [{l תווית, v דקות, t כותרת}]; goal — קו יעד. קווים או עמודות לפי ההגדרה.
  function chart(d, goal) {
    var kind = (conf().chart || {}).kind || 'bar', W = 720, H = 190, L = 34, B = 24, T = 14, max = 60, n = d.length || 1;
    d.forEach(function (x) { max = Math.max(max, x.v); }); if (goal) max = Math.max(max, goal); var st = max <= 240 ? 60 : max <= 720 ? 120 : max <= 1500 ? 300 : Math.ceil(max / 300) * 60; max = Math.ceil(max / st) * st;
    var y = function (v) { return T + (H - T - B) * (1 - v / max); }, cw = (W - L - 6) / n, x = function (i) { return W - L - cw * (i + .5); }, s = '', ev = Math.ceil(n / 16); // מימין לשמאל
    for (var g = 0; g <= max; g += st) s += '<line x1="6" x2="' + (W - L) + '" y1="' + y(g) + '" y2="' + y(g) + '" class="ch-g"/><text x="' + (W - L + 6) + '" y="' + (y(g) + 4) + '" class="ch-t" text-anchor="start" direction="ltr">' + Math.round(g / 60) + '</text>';
    if (goal) s += '<line x1="6" x2="' + (W - L) + '" y1="' + y(goal) + '" y2="' + y(goal) + '" class="ch-goal"/>';
    if (kind === 'line') s += '<polyline class="ch-l" points="' + d.map(function (p, i) { return x(i) + ',' + y(p.v); }).join(' ') + '"/>';
    d.forEach(function (p, i) { var tt = '<title>' + A.esc((p.t || p.l) + ' — ' + A.dur(p.v)) + '</title>', bw = Math.min(38, cw * .66);
      s += kind === 'line' ? '<circle cx="' + x(i) + '" cy="' + y(p.v) + '" r="3.5" class="ch-p">' + tt + '</circle>' : '<rect x="' + (x(i) - bw / 2) + '" width="' + bw + '" y="' + y(p.v) + '" height="' + Math.max(0, H - B - y(p.v)) + '" class="ch-b">' + tt + '</rect>';
      if (n <= 14 && p.v) s += '<text x="' + x(i) + '" y="' + (y(p.v) - 5) + '" class="ch-t" text-anchor="middle">' + A.dur(p.v) + '</text>';
      if (i % ev === 0) s += '<text x="' + x(i) + '" y="' + (H - 7) + '" class="ch-t" text-anchor="middle">' + A.esc(p.l) + '</text>'; });
    return '<svg class="ch" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="שעות לימוד">' + s + '</svg>';
  }
  function bars(l) { var max = 1; l.forEach(function (x) { max = Math.max(max, x.v); }); return '<div class="ch-h">' + l.map(function (x) { return '<span>' + A.esc(x.l) + '</span><i><b style="width:' + (100 * x.v / max) + '%' + (x.c ? ';background:' + x.c : '') + '"></b></i><span>' + A.esc(x.s || A.dur(x.v)) + '</span>'; }).join('') + '</div>'; }
  var PARTS = [['nums', 'מספרים'], ['days', 'שעות לימוד לפי ימים'], ['seder', 'זמן לכל סדר'], ['state', 'מלא / איחור / חלקי / חיסור'], ['cats', 'בואו חשבון לפי קטגוריות'], ['goals', 'קביעויות יומיות'], ['frames', 'מסגרות ומלגות'], ['heat', 'מפת השנה']];
  function partsOn() { var p = (conf().chart || {}).parts; return PARTS.filter(function (x) { return !p || p[x[0]] !== false; }).map(function (x) { return x[0]; }); }
  function rangeKeys(kind, from, to) {
    var t = A.today(); if (kind === 'day') return [t]; if (kind === 'week') { var s = A.add(t, -A.wd(t)); return A.range(s, A.add(s, 6)); }
    if (kind === 'year') { var y = A.hebParts(t).y, a = t, b = t; while (A.hebParts(A.add(a, -1)).y === y) a = A.add(a, -1); while (A.hebParts(A.add(b, 1)).y === y) b = A.add(b, 1); if (conf().calendar === 'greg') { a = t.slice(0, 4) + '-01-01'; b = t.slice(0, 4) + '-12-31'; } return A.range(a, b); }
    if (kind === 'custom' && from && to) return A.range(from < to ? from : to, from < to ? to : from); return A.month(t, conf().calendar).keys;
  }
  function label(keys) { return keys.length === 1 ? A.dayTitle(keys[0]) : A.heb(keys[0]) + ' – ' + A.heb(keys[keys.length - 1], true); }
  function daySeries(keys) {
    if (keys.length <= 62) return keys.filter(function (k) { return k <= A.today(); }).map(function (k) { return { l: A.gem(A.hebParts(k).d), v: SD.dayMin(k), t: A.dayTitle(k) }; });
    var o = [], m = {}; keys.forEach(function (k) { if (k > A.today()) return; var n = A.hebParts(k).m; if (!m[n + A.hebParts(k).y]) o.push(m[n + A.hebParts(k).y] = { l: n, v: 0, t: n }); m[n + A.hebParts(k).y].v += SD.dayMin(k); }); return o;
  }
  function graphParts(keys, on, sids) {
    if (sids) on = on.filter(function (x) { return x !== 'days' && x !== 'heat'; }); var SL = SD.list().filter(function (s) { return !sids || sids.indexOf(s.id) >= 0; }), o = SD.summary(keys, sids || null), past = keys.filter(function (k) { return k <= A.today(); }), h = '', sec = function (t, b) { return '<section class="a-card"><h3>' + t + '</h3>' + b + '</section>'; };
    if (on.indexOf('nums') >= 0) h += SD.sumRow(o, keys);
    if (on.indexOf('days') >= 0) h += sec('שעות לימוד', chart(daySeries(keys), keys.length <= 62 ? (conf().goal || {}).daily : 0));
    if (on.indexOf('seder') >= 0 && SL.length) h += sec('זמן לכל סדר', bars(SL.map(function (s) { return { l: s.name, v: past.reduce(function (n, k) { return n + (SD.on(k).indexOf(s) >= 0 ? SD.minutes(k, s) + (sids ? 0 : SD.over(k, s)) : 0); }, 0) }; })));
    if (on.indexOf('state') >= 0) h += sec('מצב הסדרים', bars([{ l: 'מלא', v: o.full, s: String(o.full), c: 'var(--color-tertiary)' }, { l: 'איחור', v: o.late, s: String(o.late), c: 'var(--color-warn)' }, { l: 'חלקי', v: o.part, s: String(o.part), c: 'var(--color-outline)' }, { l: 'חיסור', v: o.abs, s: String(o.abs), c: 'var(--color-error)' }]));
    if (on.indexOf('cats') >= 0) { var t = {}; past.forEach(function (k) { var x = HS.totals(k); Object.keys(x).forEach(function (c) { t[c] = (t[c] || 0) + x[c]; }); }); var l = HS.cats().filter(function (c) { return t[c.id]; }).map(function (c) { return { l: c.name, v: t[c.id], c: c.color }; }); if (l.length) h += sec('בואו חשבון', bars(l)); }
    if (on.indexOf('goals') >= 0 && (conf().goals || []).length) h += sec('קביעויות יומיות', bars(conf().goals.map(function (g) { var due = past.filter(function (k) { return SD.goalDue(g, k); }), n = due.filter(function (k) { return (SD.day(k).g || {})[g.id]; }).length; return { l: g.text, v: n, s: n + ' מתוך ' + due.length + ' ימים' }; })));
    if (on.indexOf('frames') >= 0) { var fr = A.peek('a:frames') || []; if (sids) fr = fr.filter(function (f) { return SL.some(function (s) { return s.frame === f.id; }); }); if (fr.length) h += sec('מסגרות', '<table class="a-table"><tr><th>מסגרת</th><th>לימוד</th><th>מלאים</th><th>איחורים</th><th>חיסורים</th><th>מבחנים</th><th>משוער</th></tr>' + fr.map(function (f) { var r = FR.calc(f, keys); return '<tr><td>' + A.esc(f.name) + '</td><td>' + A.dur(r.o.min) + '</td><td>' + r.o.full + '</td><td>' + r.o.late + '</td><td>' + r.o.abs + '</td><td>' + r.tests + '</td><td>' + shek(r.money) + '</td></tr>'; }).join('') + '</table>'); }
    if (on.indexOf('heat') >= 0 && keys.length <= 400 && keys.length > 31) h += sec('מפת השנה', heat(past));
    return h;
  }
  // ריבוע לכל יום, כהה יותר ככל שנלמד יותר
  function heat(ks) { if (!ks.length) return ''; var v = ks.map(SD.dayMin), max = Math.max.apply(null, v.concat([1])), c = 13, cols = Math.ceil((A.wd(ks[0]) + ks.length) / 7), s = '', lm = '';
    ks.forEach(function (k, i) { var n = A.wd(ks[0]) + i, x = (cols - 1 - Math.floor(n / 7)) * c, l = v[i] ? Math.ceil(4 * v[i] / max) : 0, m = A.hebParts(k).m; s += '<rect x="' + x + '" y="' + (14 + (n % 7) * c) + '" width="11" height="11" rx="2" class="ht-' + l + '"><title>' + A.esc(A.dayTitle(k) + ': ' + A.dur(v[i])) + '</title></rect>'; if (m !== lm && A.hebParts(k).d < 8) { s += '<text x="' + (x + 11) + '" y="9" class="ch-t">' + A.esc(m) + '</text>'; lm = m; } });
    return '<svg class="ht" viewBox="0 0 ' + Math.max(cols * c, 260) + ' 107" style="max-width:' + Math.max(cols * c, 260) * 1.35 + 'px" role="img" aria-label="שעות לימוד לכל יום">' + s + '</svg>'; }
  var gr = { kind: 'month', from: '', to: '' }, RANGES = [['week', 'השבוע'], ['month', 'החודש'], ['year', 'השנה'], ['custom', 'טווח…']];
  async function renderGraphs(el) {
    var keys = rangeKeys(gr.kind, gr.from, gr.to), cmp = MK.show('cmp') ? 1 : 0, kind = (conf().chart || {}).kind || 'bar'; await loadAll(keys); await A.get('a:frames', []); await A.get('a:events', []);
    var seg = function (attr, l, v) { return '<span class="a-seg">' + l.map(function (x) { return '<button type="button" data-' + attr + '="' + x[0] + '" class="' + (v === x[0] ? 'is-on' : '') + '">' + x[1] + '</button>'; }).join('') + '</span>'; };
    el.innerHTML = '<div class="a-head"><h2>סיכום וגרפים</h2><div class="a-tools">' + seg('gr', RANGES, gr.kind) + seg('gk', [['bar', 'עמודות'], ['line', 'קווים']], kind) + (MK.show('mail') ? '<button type="button" class="a-btn" id="gr-mail">' + IC('mail') + 'שליחה במייל</button>' : '') + '</div></div>' + (gr.kind === 'custom' ? '<p class="a-card">מתאריך <input type="date" id="gr-f" value="' + gr.from + '"> עד <input type="date" id="gr-t" value="' + gr.to + '"></p>' : '') + '<p class="muted">' + A.esc(label(keys)) + '. מה מופיע כאן: בהגדרות העמוד.</p>' + (cmp ? await XT.compare(keys) : '') + '<div id="gr-parts">' + graphParts(keys, partsOn()) + '</div>';
    el.onclick = async function (e) { if (e.target.closest('#gr-mail')) return XT.send(keys); var b = e.target.closest('[data-gr],[data-gk]'); if (!b) return; if (b.dataset.gr) gr.kind = b.dataset.gr; else { var c = await A.get('a:conf'); c.chart = Object.assign({}, c.chart, { kind: b.dataset.gk }); await A.set('a:conf', c); } A.refresh(); };
    el.onchange = function (e) { if (e.target.id === 'gr-f') gr.from = e.target.value; else if (e.target.id === 'gr-t') gr.to = e.target.value; else return; if (gr.from && gr.to) A.refresh(); };
  }

  // ============================================================ חשבון כספי
  var mR = {};
  async function editMoney(x) {
    var isNew = !x; x = x || { kind: 'in', date: A.today() }; var fr = await A.get('a:frames', []);
    var r = await A.dialog(isNew ? 'רישום חדש' : 'עריכת רישום', '<div class="a-form"><label>סוג <select id="mn-k">' + opts([['in', 'הכנסה'], ['out', 'הוצאה']], x.kind) + '</select></label><label>תאריך <input type="date" id="mn-d" value="' + x.date + '"></label><label>סכום (₪) <input type="number" min="0" step="any" id="mn-s" value="' + A.esc(x.sum || '') + '"></label><label>עבור מה <input type="text" id="mn-t" list="mn-l" value="' + A.esc(x.text || '') + '"><datalist id="mn-l">' + fr.map(function (f) { return '<option value="' + A.esc('מלגה — ' + f.name) + '">'; }).join('') + '</datalist></label></div>', isNew ? [['ביטול', ''], ['הוספה', 'ok']] : [['מחיקה', 'del'], ['ביטול', ''], ['שמירה', 'ok']]);
    var l = await A.get('a:money', []); if (r.v === 'del') { await A.set('a:money', l.filter(function (q) { return q.id !== x.id; })); return A.refresh(); } if (r.v !== 'ok') return;
    var o = { id: x.id || A.uid('m'), kind: val(r.box, '#mn-k'), date: val(r.box, '#mn-d'), sum: +val(r.box, '#mn-s') || 0, text: val(r.box, '#mn-t') }; if (!o.sum || !o.date) { A.toast('צריך סכום ותאריך', 'error'); return; }
    var i = l.findIndex(function (q) { return q.id === o.id; }); if (i >= 0) l[i] = o; else l.push(o); await A.set('a:money', l); A.refresh();
  }
  function moneySum(l) { var o = { in: 0, out: 0 }; l.forEach(function (x) { o[x.kind] += +x.sum || 0; }); return o; }
  async function renderMoney(el) {
    var mo = rg(mR), all = await A.get('a:money', []), l = all.filter(function (x) { return x.date >= mo.keys[0] && x.date <= mo.keys[mo.keys.length - 1]; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }), s = moneySum(l), fr = await A.get('a:frames', []); await SD.load(mo.keys); await A.get('a:events', []);
    var exp = fr.map(function (f) { return [f, FR.calc(f, mo.keys).money]; }).filter(function (x) { return x[1]; });
    el.innerHTML = '<div class="a-head"><h2>חשבון כספי</h2><div class="a-tools">' + mo.html + '<button type="button" class="a-btn is-pri" data-mn="add" id="mn-add">רישום חדש</button></div></div>' +
      '<div class="sd-sums" id="mn-sums"><div class="sd-sum is-full"><b>' + shek(s.in) + '</b><span>הכנסות</span></div><div class="sd-sum is-abs"><b>' + shek(s.out) + '</b><span>הוצאות</span></div><div class="sd-sum"><b>' + shek(s.in - s.out) + '</b><span>יתרה</span></div></div>' +
      (exp.length ? '<section class="a-card"><h3>מלגות משוערות לפי הסדרים</h3>' + exp.map(function (x) { return '<p>' + A.esc(x[0].name) + ' — <b>' + shek(x[1]) + '</b> <button type="button" class="a-btn is-s" data-mn="got" data-s="' + x[1] + '" data-t="' + A.esc('מלגה — ' + x[0].name) + '">התקבלה — לרשום</button></p>'; }).join('') + '</section>' : '') +
      (l.length ? '<div class="a-tablewrap"><table class="a-table"><thead><tr><th>תאריך</th><th>עבור</th><th>הכנסה</th><th>הוצאה</th><th></th></tr></thead><tbody>' + l.map(function (x) { return '<tr><td>' + A.esc(A.heb(x.date)) + ' <small>' + A.greg(x.date) + '</small></td><td>' + A.esc(x.text || '') + '</td><td>' + (x.kind === 'in' ? shek(x.sum) : '') + '</td><td>' + (x.kind === 'out' ? shek(x.sum) : '') + '</td><td><button type="button" class="a-link" data-mn="edit" data-id="' + x.id + '">עריכה</button></td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="a-card a-empty">אין רישומים בטווח הזה.</div>') +
      '<p class="muted">נשמר רק במחשב הזה. למעשרות — ' + AW.plugLink('maaser-manager', 'התוסף ״מעשר כספים״') + '</p>';
    el.onchange = function (e) { rgEvent(mR, mo, e); };
    el.onclick = async function (e) { if (await AW.plugClick(e)) return; if (rgEvent(mR, mo, e)) return; var b = e.target.closest('[data-mn]'); if (!b) return; var a = b.dataset.mn; if (a === 'add') return editMoney(); if (a === 'edit') return editMoney(all.filter(function (x) { return x.id === b.dataset.id; })[0]);
      if (a === 'got') { if (l.some(function (x) { return x.text === b.dataset.t; }) && !(await A.confirm('מלגה', 'כבר נרשמה בטווח הזה מלגה מהמסגרת הזו. לרשום שוב?'))) return; all.push({ id: A.uid('m'), kind: 'in', date: mo.keys.indexOf(A.today()) >= 0 ? A.today() : mo.keys[mo.keys.length - 1], sum: +b.dataset.s, text: b.dataset.t }); await A.set('a:money', all); A.refresh(); } };
  }

  // ============================================================ עמוד הבית
  async function alerts() {
    var t = A.today(), evs = await A.get('a:events', []), plan = await A.get('a:plan', []), hid = await A.get('a:hide', {}), o = [];
    evs.forEach(function (e) { var k = e.submit && e.submit >= t && !(e.done && e.done[e.date]) && A.num(e.submit) - A.num(t) <= (e.remind || 0) ? e.submit : null; if (k) o.push({ id: 's' + e.id, go: 'events', f: '#ev-' + e.id, h: 'הגשה ' + inDays(k) + ': <b>' + A.esc(e.title) + '</b>' });
      var n = next(e, t); if (n && n >= t && !(e.done && e.done[n]) && A.num(n) - A.num(t) <= (e.rep === 'day' || e.rep === 'days' ? 0 : Math.max.apply(null, [e.remind || 0].concat(e.more || [])))) o.push({ ref: e.ref, id: e.id, go: 'events', f: '#ev-' + e.id, h: inDays(n) + (e.time ? ' ב־' + e.time : '') + ': <b>' + A.esc(e.title) + '</b>' + (e.material ? ' — ' + A.esc(e.material) : ''), done: [e.id, n] }); });
    plan.forEach(function (p) { if (ST.behind(p)) o.push({ id: p.id, go: 'plan', f: '#pl-' + p.id, h: '<b>' + A.esc(p.name) + '</b>: ' + A.esc(ST.text(p)) }); });
    if (MK.show('tkHome') && !A.hidden('tasks')) XT.due(await A.get('a:tasks', [])).forEach(function (x) { o.push({ id: x.id, go: 'tasks', f: '#tk-' + x.id, h: 'משימה, ' + XT.when(x.due) + ': <b>' + A.esc(x.t) + '</b>' }); });
    o = (await SD.notices()).concat(o);
    var kb = await KB.alert(); if (kb) o.unshift(kb); var hn = await HN.alert(); if (hn) o.unshift(hn); var od = OL.due(); if (od) o.unshift(od); var sp = await SP.alert(); if (sp) o.unshift(sp);
    return o.filter(function (x) { return hid[x.id] !== t; });
  }
  function hi(me) { var h = new Date().getHours(); return (h < 4 || h >= 17 ? 'ערב טוב' : h < 12 ? 'בוקר טוב' : 'צהריים טובים') + (me.name ? ', ' + A.esc(me.name) : ''); }
  async function hmClick(e, al) { var b = e.target.closest('[data-hclean],[data-hbk],[data-hrb]'); if (!b) return false; if (b.dataset.hrb) { await OT.run({ op: 'book', q: b.dataset.hrb + (b.dataset.r ? ' ' + b.dataset.r : '') }); return true; } if (b.dataset.hbk) { await BK.open(al.filter(function (x) { return x.id === b.dataset.hbk; })[0].ref); return true; } var c = await A.get('a:conf'); c.homeClean = b.dataset.hclean === '1'; await A.set('a:conf', c); await A.refresh(); return true; }
  // המראה הנקי: ברכה, תיבת הכתיבה, והתזכורות מקופלות
  function cleanHome(el, me, al, t, rcn) {
    el.innerHTML = '<div class="hm-cl"><div class="hm-cs">' + ART.svg('art') + (A.hidden('ol') ? '' : '<img src="icon/ol.png" alt="מקבלי עול תורה">') + '<span class="bk-a" role="img" aria-label="אוצריא"></span></div><h2>' + hi(me) + '</h2><p class="muted">' + A.esc(A.dayTitle(A.hday())) + '</p>' + SP.todayHtml() + FT.boxHtml('hm-q', true) + (rcn || '') +
      (al.length ? '<details class="hm-cd"><summary>' + cnt(al.length, 'תזכורת אחת', 'תזכורות') + '</summary>' + al.map(function (x) { return '<div class="hm-al"><button type="button" class="a-link" data-hf="' + x.f + '" data-hg="' + x.go + '">' + x.h + '</button></div>'; }).join('') + '</details>' : '') + '<p><button type="button" class="a-link" data-hclean="0">להציג את כל העמוד</button></p></div>';
    FT.attach(el.querySelector('#hm-q'), el.querySelector('#hm-q-p'));
    el.onclick = async function (e) { if (await hmClick(e, al)) return; var g = e.target.closest('[data-hg]'); if (g) A.go(g.dataset.hg, { focus: g.dataset.hf }); };
  }
  // הספרים האחרונים שנפתחו באוצריא, לחזרה בלחיצה למקום שבו עצרו
  async function recentHtml() {
    if (!FL.can() || !MK.show('recent')) return ''; var r = await A.raw('library.listRecentBooks'), seen = {}, l = (r.ok && Array.isArray(r.data) ? r.data : []).filter(function (x) { var k = x && (x.bookId || x.title); if (!k || seen[k]) return false; return (seen[k] = 1); }).slice(0, 4); if (!l.length) return '';
    return '<p class="f-src hm-rc" id="hm-recent"><b>להמשיך ללמוד:</b> ' + l.map(function (x) { var t = x.title || x.bookId, f = x.ref ? String(x.ref).replace(t, '').replace(/^[\s,]+/, '') : ''; return '<button type="button" class="a-btn is-s" data-i18n-skip data-hrb="' + A.esc(t) + '" data-r="' + A.esc(f) + '">' + A.esc(t + (f ? ', ' + f : '')) + '</button>'; }).join(' ') + '</p>';
  }
  async function renderHome(el) {
    var t = A.today(), mo = A.month(t, conf().calendar), me = await A.get('a:me', {}), al = await alerts(), sk = MK.show('streak') ? await XT.streak() : 0, tks = await A.get('a:tasks', []), pls = (await A.get('a:plan', [])).filter(function (p) { return p.from <= t && p.to >= t; }); await loadAll(mo.keys.concat(A.add(t, 1))); await A.get('a:run', null);
    var rcn = await recentHtml(); if (conf().homeClean !== false) return cleanHome(el, me, al, t, rcn);
    var olc = await OL.homeCard(), o = SD.summary(mo.keys), tile = function (id, s) { return A.hidden(id) ? '' : '<button type="button" class="hm-t" data-hg="' + id + '">' + (id === 'ol' ? '<img class="ic" src="icon/ol.png" alt="">' : IC(id)) + '<b>' + A.esc(A.titleOf(id)) + '</b><small>' + s + '</small></button>'; }, up = upcoming((await A.get('a:events', [])).filter(function (e) { return e.rep !== 'day' && e.rep !== 'days'; }), t, 30).slice(0, 4), hour = new Date().getHours();
    el.innerHTML = '<div class="a-head hm-head"><h2>בית</h2></div><div class="hm-top">' + ART.svg('art hm-art') + (A.hidden('ol') ? '' : '<button type="button" class="hm-ol" data-hg="ol" title="מקבלי עול תורה"><img src="icon/ol.png" alt="מקבלי עול תורה"></button>') + '<span class="bk-a hm-otz" role="img" aria-label="אוצריא"></span>' + '<div class="hm-hi"><h2>' + (hour < 4 || hour >= 17 ? 'ערב טוב' : hour < 12 ? 'בוקר טוב' : 'צהריים טובים') + (me.name ? ', ' + A.esc(me.name) : '') + '</h2><p>' + A.esc(A.dayTitle(A.hday())) + (sk > 1 ? ' · <span id="hm-streak" title="ימים רצופים עם לימוד. יום שאין בו סדר לא שובר את הרצף">רצף של ' + sk + ' ימי לימוד</span>' : '') + '</p>' +
      al.map(function (x) { return '<div class="hm-al">' + (x.done ? '<input type="checkbox" data-hdone="' + x.done[0] + '" data-k="' + x.done[1] + '" title="בוצע">' : '') + '<button type="button" class="a-link" data-hf="' + x.f + '" data-hg="' + x.go + '">' + x.h + '</button>' + (x.ref ? '<button type="button" class="a-btn is-s" data-hbk="' + x.id + '" title="' + A.esc(BK.name(x.ref)) + '">פתיחת הספר</button>' : '') + '<button type="button" class="a-x" data-hx="' + x.id + '" title="לסגור עד מחר">' + IC('x') + '</button></div>'; }).join('') + '</div></div>' + SP.todayHtml() + rcn + olc + (MK.show('today') ? SD.todayBar() : '') +
      '<div class="hm-tiles">' + tile('hesbon', 'סדר היום במשבצות') + tile('ol', 'הטבלה, האקסל והדיווח') + tile('sedarim', A.dur(o.min) + ' החודש · ' + o.full + ' סדרים מלאים') + tile('goals', AW.running() ? 'הטיימר פועל' : 'טיימר והיעד היומי') + tile('done', 'סיכום קצר, עם הספרים') + tile('kab', 'סימון היום והצעות') + tile('chav', 'חיוג, הקלטה ותמלול') + tile('plan', pls.length ? A.esc(pls[0].name + ': ' + ST.todayText(pls[0])) : cnt((conf().goals || []).length, 'קביעות אחת', 'קביעויות יומיות')) + tile('tasks', cnt(tks.filter(function (x) { return !x.done; }).length, 'משימה פתוחה אחת', 'משימות פתוחות') + (up.length ? ' · ' + A.esc(up[0].e.title) + ' ' + inDays(up[0].k) : '')) + tile('frames', cnt((A.peek('a:frames') || []).length, 'מסגרת אחת', 'מסגרות')) + tile('money', 'הכנסות והוצאות') + tile('graphs', 'סיכום החודש') + '</div>' +
      '<p class="muted hm-f">תוסף ניסיוני — <button type="button" class="a-link" data-fb="1">לשלוח תגובה: מה מיותר ומה חסר</button> · <button type="button" class="a-link" data-hclean="1">מראה נקי: רק תיבת הכתיבה</button></p>';
    el.onclick = async function (e) { if (await hmClick(e, al)) return; var x = e.target.closest('[data-hx]'); if (x) { var h = await A.get('a:hide', {}); h[x.dataset.hx] = t; await A.set('a:hide', h); return A.refresh(); } var g = e.target.closest('[data-hg]'); if (g) return A.go(g.dataset.hg, { focus: g.dataset.hf }); if (await OL.homeClick(e)) return; if (e.target.closest('[data-fb]')) return AW.feedback(); if (e.target.closest('[data-act="wizard"]')) return AW.wizard(); await SD.todayClick(e); };
    el.onchange = async function (e) { var d = e.target.dataset; if (d.hdone) await toggleDone(d.hdone, d.k, e.target.checked); else if (d.mk) { await SD.markChange(e); return; } else if (d.goal) await SD.edit(SD.gday(), function (x) { x.g = x.g || {}; if (e.target.checked) x.g[d.goal] = 1; else delete x.g[d.goal]; }); else return; A.refresh(); };
  }

  A.page({ id: 'home', title: 'בית', set: ['ui', 'cal', 'view', 'lock'], render: renderHome });
  A.page({ id: 'goals', title: 'יעדים וטיימר', set: ['goal'], exp: ['timer'], render: renderGoals });
  A.page({ id: 'plan', title: 'לימוד יומי ותכנון', set: ['goal'], exp: ['daily', 'plan'], render: A.combo('plan', [renderDaily, ST.render]) });
  A.page({ id: 'money', title: 'חשבון כספי', exp: ['money'], render: renderMoney });
  A.page({ id: 'graphs', title: 'סיכום וגרפים', set: ['chart'], exp: ['graphs'], render: renderGraphs });
  return { cnt: cnt, toggleDone: toggleDone, outside: outside, renderEvents: renderEvents, rg: rg, rgEvent: rgEvent, PARTS: PARTS, partsOn: partsOn, graphParts: graphParts, rangeKeys: rangeKeys, label: label, loadAll: loadAll, occurs: occurs, upcoming: upcoming, kindName: kindName, parse: parse, moneySum: moneySum, shek: shek, opts: opts, val: val, editEvent: editEvent, editMoney: editMoney };
})();
