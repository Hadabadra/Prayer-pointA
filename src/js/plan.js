/* אברך — עמוד הבית, יעדים וטיימר, לימוד יומי ותקופות, אירועים, חשבון כספי, סיכום וגרפים. */
'use strict';

var PL = (function () {
  function conf() { return A.peek('a:conf') || {}; }
  function opts(l, v) { return l.map(function (o) { return '<option value="' + A.esc(o[0]) + '"' + (String(o[0]) === String(v == null ? '' : v) ? ' selected' : '') + '>' + A.esc(o[1]) + '</option>'; }).join(''); }
  function val(box, id) { var e = box.querySelector(id); return e ? (e.type === 'checkbox' ? e.checked : e.value.trim()) : ''; }
  function shek(n) { return Math.round(n || 0).toLocaleString('he-IL') + ' ₪'; }
  async function loadAll(keys) { await SD.load(keys); for (var i = 0, m = A.yms(keys); i < m.length; i++) { await A.get('a:tl:' + m[i], {}); await A.get('a:sl:' + m[i], {}); } }

  // ============================================================ אירועים
  var KINDS = [['test', 'מבחן'], ['simcha', 'שמחה / חתונה'], ['learn', 'תזכורת לימוד'], ['other', 'אירוע אחר']];
  var REP = [['', 'חד־פעמי'], ['day', 'כל יום'], ['week', 'כל שבוע'], ['month', 'כל חודש (עברי)'], ['year', 'כל שנה (עברי)']];
  function kindName(k) { return (KINDS.filter(function (x) { return x[0] === k; })[0] || KINDS[3])[1]; }
  // חודש עברי שאין בו ל׳ — האירוע חל ביום האחרון שלו (כ״ט)
  function sameHebDay(d, k) { var a = A.hebParts(d), b = A.hebParts(k); if (a.d === b.d) return true; return a.d === 30 && b.d === 29 && A.hebParts(A.add(k, 1)).d === 1; }
  function occurs(e, k) {
    if (k < e.date || (e.until && k > e.until)) return false;
    if (!e.rep) return k === e.date;
    if (e.rep === 'day') return true;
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

  async function editEvent(e) {
    var frames = await A.get('a:frames', []), isNew = !e || !e.id; e = e || { kind: 'test', date: A.today(), remind: 3 };
    var b = '<div class="a-form"><label>סוג <select id="ev-k">' + opts(KINDS, e.kind) + '</select></label><label>שם <input type="text" id="ev-t" value="' + A.esc(e.title || '') + '" placeholder="מבחן חודשי, חתונת…"></label>' +
      '<label>תאריך <input type="date" id="ev-d" value="' + A.esc(e.date) + '"> <span class="muted" id="ev-h">' + A.esc(A.heb(e.date, true)) + '</span></label><label>שעה <input type="time" id="ev-tm" value="' + A.esc(e.time || '') + '"></label>' +
      '<label>חזרה <select id="ev-r">' + opts(REP, e.rep) + '</select></label><label>עד תאריך (בחוזר, לא חובה) <input type="date" id="ev-u" value="' + A.esc(e.until || '') + '"></label>' +
      '<div class="ev-test"' + (e.kind === 'test' ? '' : ' hidden') + '><label>החומר למבחן <textarea id="ev-m" rows="2">' + A.esc(e.material || '') + '</textarea></label><label>תאריך הגשה <input type="date" id="ev-s" value="' + A.esc(e.submit || '') + '"></label></div>' +
      '<label>להזכיר בעמוד הבית <input type="number" min="0" max="60" id="ev-n" value="' + (e.remind == null ? 3 : e.remind) + '"> ימים לפני</label>' +
      (frames.length ? '<label>מסגרת <select id="ev-f">' + opts([['', '—']].concat(frames.map(function (f) { return [f.id, f.name]; })), e.frame) + '</select></label>' : '') + '<label>הערה <input type="text" id="ev-o" value="' + A.esc(e.note || '') + '"></label></div>';
    var r = await A.dialog(isNew ? 'אירוע חדש' : 'עריכת אירוע', b, isNew ? [['ביטול', ''], ['הוספה', 'ok']] : [['מחיקה', 'del'], ['ביטול', ''], ['שמירה', 'ok']], function (box) {
      box.querySelector('#ev-k').onchange = function (x) { box.querySelector('.ev-test').hidden = x.target.value !== 'test'; };
      box.querySelector('#ev-d').onchange = function (x) { box.querySelector('#ev-h').textContent = x.target.value ? A.heb(x.target.value, true) : ''; }; });
    var l = await A.get('a:events', []);
    if (r.v === 'del') { if (!(await A.confirm('מחיקת אירוע', 'למחוק את ״' + e.title + '״?'))) return; await unpublish(e); await A.set('a:events', l.filter(function (x) { return x.id !== e.id; })); return A.refresh(); }
    if (r.v !== 'ok') return; var x = r.box;
    if (!val(x, '#ev-d')) { A.toast('צריך לבחור תאריך', 'error'); return; }
    var o = { id: e.id || A.uid('e'), kind: val(x, '#ev-k'), title: val(x, '#ev-t') || kindName(val(x, '#ev-k')), date: val(x, '#ev-d'), time: val(x, '#ev-tm') || undefined, rep: val(x, '#ev-r') || undefined, until: val(x, '#ev-u') || undefined, material: val(x, '#ev-m') || undefined,
      submit: val(x, '#ev-s') || undefined, remind: +val(x, '#ev-n') || 0, frame: val(x, '#ev-f') || undefined, note: val(x, '#ev-o') || undefined, done: e.done || {}, pub: e.pub };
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
      out.push('BEGIN:VEVENT', 'UID:' + o.e.id + '-' + d + (o.sub ? 's' : '') + '@avrech', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), t ? 'DTSTART:' + d + 'T' + o.e.time.replace(':', '') + '00' : 'DTSTART;VALUE=DATE:' + d, 'SUMMARY:' + q((o.sub ? 'הגשה: ' : '') + o.e.title), 'DESCRIPTION:' + q([o.e.material, o.e.note, A.foot()].filter(Boolean).join('\n')));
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
    txt.split(/\r?\n/).forEach(function (l) { var m = l.match(/(\d{4})-(\d{1,2})-(\d{1,2})/), k, t; if (m) k = m[1] + '-' + A.pad(m[2]) + '-' + A.pad(m[3]); else if ((m = l.match(/(\d{1,2})[\/.](\d{1,2})[\/.](\d{2,4})/))) k = (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + A.pad(m[2]) + '-' + A.pad(m[1]); else return;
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
  async function toggleDone(id, k, on) { var l = await A.get('a:events', []), e = l.filter(function (x) { return x.id === id; })[0]; if (!e) return; e.done = e.done || {}; if (on) e.done[k] = 1; else delete e.done[k]; await A.set('a:events', l); }

  var evF = '';
  async function renderEvents(el) {
    var evs = await A.get('a:events', []), fr = await A.get('a:frames', []), t = A.today(), mo = A.month(t, conf().calendar), src = evs.filter(function (e) { return !evF || e.kind === evF; });
    var row = function (o) { var e = o.e, f = fr.filter(function (x) { return x.id === e.frame; })[0], d = e.done && e.done[o.k];
      return '<tr class="' + (d ? 'is-done' : '') + '" id="ev-' + e.id + '"><td><input type="checkbox" data-done="' + e.id + '" data-k="' + o.k + '"' + (d ? ' checked' : '') + (o.sub ? ' disabled' : '') + ' title="בוצע"></td><td><b>' + A.esc(A.heb(o.k)) + '</b> <small>' + A.greg(o.k) + '</small><br><small class="muted">' + inDays(o.k) + (e.time ? ' · ' + e.time : '') + '</small></td>' +
        '<td>' + A.esc(o.sub ? 'הגשה' : kindName(e.kind)) + '</td><td><b>' + A.esc(e.title) + '</b>' + (e.material ? '<br><small>החומר: ' + A.esc(e.material) + '</small>' : '') + (e.note ? '<br><small>' + A.esc(e.note) + '</small>' : '') + '</td><td>' + A.esc(f ? f.name : '') + '</td><td><button type="button" class="a-link" data-ev="edit" data-id="' + e.id + '">עריכה</button> · <button type="button" class="a-link" data-ev="pub" data-id="' + e.id + '">' + (e.pub ? 'בלוח ✓' : 'ללוח השנה') + '</button></td></tr>'; };
    var tbl = function (l, empty) { return l.length ? '<div class="a-tablewrap"><table class="a-table"><thead><tr><th>בוצע</th><th>מתי</th><th>סוג</th><th>אירוע</th><th>מסגרת</th><th></th></tr></thead><tbody>' + l.map(row).join('') + '</tbody></table></div>' : '<p class="muted">' + empty + '</p>'; };
    // חוזר יומי — רק המופע הקרוב, כדי לא להציף
    var daily = {}, up = upcoming(src, t, 120).filter(function (o) { if (o.e.rep !== 'day') return true; if (daily[o.e.id]) return false; return (daily[o.e.id] = 1); });
    var past = upcoming(src.filter(function (e) { return e.rep !== 'day'; }), A.add(t, -60), 59).reverse(), sim = upcoming(evs.filter(function (e) { return e.kind === 'simcha'; }), mo.keys[0], mo.keys.length - 1);
    el.innerHTML = '<div class="a-head"><h2>אירועים</h2><div class="a-tools"><button type="button" class="a-btn is-pri" data-ev="add" id="ev-add">＋ אירוע</button><button type="button" class="a-btn" data-ev="imp" id="ev-imp">ייבוא</button><button type="button" class="a-btn" data-ev="ics" title="קובץ לכל תוכנת לוח שנה">קובץ לוח (ICS)</button></div></div>' +
      '<p class="a-seg" id="ev-filter"><button type="button" data-ef="" class="' + (!evF ? 'is-on' : '') + '">הכול</button>' + KINDS.map(function (k) { return '<button type="button" data-ef="' + k[0] + '" class="' + (evF === k[0] ? 'is-on' : '') + '">' + k[1] + '</button>'; }).join('') + '</p>' +
      '<section class="a-card" id="ev-up"><h3>הקרובים</h3>' + tbl(up, 'אין אירועים קרובים. ״＋ אירוע״ — מבחן, שמחה, או תזכורת לימוד יומית.') + '</section>' +
      '<section class="a-card" id="ev-sim"><h3>לוח שמחות — ' + A.esc(mo.label) + '</h3>' + (sim.length ? sim.map(function (o) { return '<p class="ev-s"><b>' + A.esc(A.heb(o.k)) + '</b>, יום ' + A.DOW[A.wd(o.k)] + (o.e.time ? ' ' + o.e.time : '') + ' — ' + A.esc(o.e.title) + (o.e.note ? ' · ' + A.esc(o.e.note) : '') + '</p>'; }).join('') : '<p class="muted">אין שמחות רשומות החודש.</p>') + '</section>' +
      (past.length ? '<details class="a-card"><summary><b>שהיו</b> <span class="muted">(60 הימים האחרונים)</span></summary>' + tbl(past, '') + '</details>' : '') +
      '<p class="muted">קשור: ' + [['com.maycode.haluach-hayehudi', 'הלוח היהודי'], ['com.chadbedera.iyun-halacha', 'עיון ההלכה'], ['zikaron-notes', 'פתקים ותזכורות']].map(function (x) { return AW.plugLink(x[0], x[1]); }).join(' · ') + '</p>';
    el.onclick = async function (e) {
      if (await AW.plugClick(e)) return; var f = e.target.closest('[data-ef]'); if (f) { evF = f.dataset.ef; return A.refresh(); }
      var b = e.target.closest('[data-ev]'); if (!b) return; var ev = evs.filter(function (x) { return x.id === b.dataset.id; })[0], a = b.dataset.ev;
      if (a === 'add') return editEvent(); if (a === 'edit') return editEvent(ev); if (a === 'imp') return importEvents(); if (a === 'ics') return evs.length ? icsFile(evs) : A.toast('אין אירועים לייצא', 'error');
      if (a === 'pub') { if (ev.pub) { await unpublish(ev); ev.pub = undefined; await A.set('a:events', evs); A.toast('הוסר מלוח השנה'); } else { var n = await publish(ev); if (n >= 0) A.toast(n ? 'נוסף ללוח השנה של אוצריא' : 'אוצריא לא אישרה את ההוספה ללוח', n ? 'ok' : 'error'); } return A.refresh(); }
    };
    el.onchange = async function (e) { var d = e.target.closest('[data-done]'); if (d) { await toggleDone(d.dataset.done, d.dataset.k, d.checked); A.refresh(); } };
  }

  // ============================================================ לימוד יומי ותקופות
  function planState(p) {
    var today = A.today(), wds = p.days && p.days.length ? p.days : [0, 1, 2, 3, 4], all = A.range(p.from, p.to).filter(function (k) { return wds.indexOf(A.wd(k)) >= 0; }), done = 0;
    Object.keys(p.log || {}).forEach(function (k) { done += +p.log[k] || 0; });
    var past = all.filter(function (k) { return k <= today; }).length, left = all.length - past + (all.indexOf(today) >= 0 && !(p.log || {})[today] ? 1 : 0), total = +p.total || 0;
    return { done: done, total: total, due: all.length ? total * past / all.length : 0, pace: all.length ? total / all.length : 0, need: left ? Math.max(0, total - done) / left : 0, left: left, days: all.length };
  }
  function n1(x) { return (Math.round(x * 10) / 10).toLocaleString('he-IL'); }
  function planText(p) { var s = planState(p), d = s.done - s.due; if (s.done >= s.total) return 'הושלם ✓'; if (A.today() > p.to) return 'התקופה הסתיימה, נשארו ' + n1(s.total - s.done) + ' ' + p.unit; return Math.abs(d) < Math.max(.5, s.pace / 2) ? 'בקצב' : d > 0 ? 'מקדים ב־' + n1(d) + ' ' + p.unit : 'מאחר ב־' + n1(-d) + ' ' + p.unit; }
  function behind(p) { var s = planState(p); return p.alert !== false && A.today() >= p.from && A.today() <= p.to && s.done < s.total && s.due - s.done > Math.max(1, s.pace); }
  async function editPlan(p) {
    var isNew = !p; p = p || { from: A.today(), to: A.add(A.today(), 90), unit: 'דפים', days: [0, 1, 2, 3, 4], reviews: 2 };
    var r = await A.dialog(isNew ? 'תקופת לימוד חדשה' : 'עריכת תקופה', '<div class="a-form"><label>שם <input type="text" id="p-n" value="' + A.esc(p.name || '') + '" placeholder="זמן חורף, סדר א׳"></label><label>מה לומדים <input type="text" id="p-w" value="' + A.esc(p.what || '') + '"></label>' +
      '<label>מתאריך <input type="date" id="p-f" value="' + p.from + '"> עד <input type="date" id="p-t" value="' + p.to + '"></label><label>כמה ללמוד <input type="number" min="0" step="any" id="p-c" value="' + A.esc(p.total || '') + '"> <input type="text" id="p-u" value="' + A.esc(p.unit) + '" size="8" title="יחידה: דפים, סימנים, פרקים"></label>' +
      '<div class="sf-days">' + A.DOW.map(function (d, i) { return '<label class="sd-inl"><input type="checkbox" data-wd="' + i + '"' + (p.days.indexOf(i) >= 0 ? ' checked' : '') + '> ' + d + '</label>'; }).join('') + '</div><label>כמה חזרות מתכננים <input type="number" min="0" max="20" id="p-r" value="' + (p.reviews || 0) + '"></label>' +
      '<label class="sd-inl"><input type="checkbox" id="p-a"' + (p.alert !== false ? ' checked' : '') + '> התראה בעמוד הבית כשמפגרים אחרי הקצב</label></div>', isNew ? [['ביטול', ''], ['הוספה', 'ok']] : [['מחיקה', 'del'], ['ביטול', ''], ['שמירה', 'ok']]);
    var l = await A.get('a:plan', []);
    if (r.v === 'del') { if (await A.confirm('מחיקת תקופה', 'למחוק את ״' + p.name + '״ ואת הרישומים שלה?')) { await A.set('a:plan', l.filter(function (x) { return x.id !== p.id; })); A.refresh(); } return; }
    if (r.v !== 'ok') return; var x = r.box, f = val(x, '#p-f'), t = val(x, '#p-t'); if (!f || !t || t < f || !(+val(x, '#p-c'))) { A.toast('צריך תאריכים תקינים וכמות', 'error'); return; }
    var o = Object.assign({ id: A.uid('p'), log: {} }, p, { name: val(x, '#p-n') || val(x, '#p-w') || 'תקופה', what: val(x, '#p-w'), from: f, to: t, total: +val(x, '#p-c'), unit: val(x, '#p-u') || 'דפים', reviews: +val(x, '#p-r') || 0, alert: val(x, '#p-a'), days: [].slice.call(x.querySelectorAll('[data-wd]:checked')).map(function (q) { return +q.dataset.wd; }) });
    var i = l.findIndex(function (q) { return q.id === o.id; }); if (i >= 0) l[i] = o; else l.push(o); await A.set('a:plan', l); A.refresh();
  }
  function streak(id) { var n = 0, k = A.today(), has = function (d) { var g = SD.day(d).g; return g && g[id]; }; if (!has(k)) k = A.add(k, -1); while (n < 400 && has(k)) { n++; k = A.add(k, -1); } return n; }
  async function renderDaily(el) {
    var t = A.today(), days = A.range(A.add(t, -13), t), gs = conf().goals || [], plan = await A.get('a:plan', []); await SD.load(A.range(A.add(t, -92), t));
    var h = '<div class="a-head"><h2>לימוד יומי</h2><div class="a-tools"><button type="button" class="a-btn is-pri" data-dl="plan" id="dl-plan">＋ תקופה</button></div></div><section class="a-card" id="dl-goals"><h3>הקביעויות היומיות</h3>';
    h += gs.length ? '<div class="a-tablewrap"><table class="a-table dl-t"><thead><tr><th>לימוד</th>' + days.map(function (k) { return '<th title="' + A.esc(A.dayTitle(k)) + '" class="' + (k === t ? 'is-now' : '') + '">' + A.DOWS[A.wd(k)] + '<br><small>' + A.gem(A.hebParts(k).d) + '</small></th>'; }).join('') + '<th>ברצף</th></tr></thead><tbody>' +
      gs.map(function (g) { return '<tr><th>' + A.esc(g.text) + '</th>' + days.map(function (k) { var d = SD.day(k); return '<td class="' + (k === t ? 'is-now' : '') + '"><input type="checkbox" data-dg="' + g.id + '" data-k="' + k + '"' + (d.g && d.g[g.id] ? ' checked' : '') + ' aria-label="' + A.esc(g.text + ' ' + A.heb(k)) + '"></td>'; }).join('') + '<td><b>' + streak(g.id) + '</b></td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="muted">אין עדיין קביעויות. למשל: דף יומי, הלכה יומית, משנה יומית.</p>';
    h += '<p><button type="button" class="a-btn" data-dl="goal">＋ קביעות יומית</button> ' + AW.plugLink('app.lishkod.otzaria', 'פתיחת הלימוד היומי ב״לשקוד״', 'a-btn') + '</p></section><section id="dl-plans"><h3>תקופות לימוד</h3>';
    if (!plan.length) h += '<div class="a-card a-empty">תקופה = מה לומדים, כמה, ועד מתי. התוסף מחשב קצב יומי, מראה אם עומדים בו, ועוקב אחרי כתיבה, סיכום וחזרות.</div>';
    plan.forEach(function (p) { var s = planState(p), pc = s.total ? Math.min(100, 100 * s.done / s.total) : 0, du = s.total ? Math.min(100, 100 * s.due / s.total) : 0;
      h += '<div class="a-card dl-p" id="pl-' + p.id + '"><div class="fr-h"><b>' + A.esc(p.name) + '</b><span class="muted">' + A.esc(p.what || '') + ' · ' + A.esc(A.heb(p.from)) + ' – ' + A.esc(A.heb(p.to, true)) + '</span><button type="button" class="a-btn is-s" data-dl="edit" data-id="' + p.id + '">עריכה</button></div>' +
        '<div class="dl-bar" title="הקו — היכן צריך להיות היום"><i style="width:' + pc + '%"></i><u style="inset-inline-start:' + du + '%"></u></div><p><b>' + n1(s.done) + '</b> מתוך ' + n1(s.total) + ' ' + A.esc(p.unit) + ' · <b class="' + (behind(p) ? 'is-warn' : '') + '">' + A.esc(planText(p)) + '</b>' + (s.done < s.total && s.left ? ' · נדרש ' + n1(s.need) + ' ליום לימוד (' + s.left + ' ימים נשארו)' : '') + '</p>' +
        '<p class="dl-log">נלמד היום <input type="number" min="0" step="any" data-pl="' + p.id + '" value="' + A.esc((p.log || {})[t] || '') + '"> ' + A.esc(p.unit) + ' <label class="sd-inl"><input type="checkbox" data-pf="wrote" data-id="' + p.id + '"' + (p.wrote ? ' checked' : '') + '> כתיבה</label> <label class="sd-inl"><input type="checkbox" data-pf="summed" data-id="' + p.id + '"' + (p.summed ? ' checked' : '') + '> סיכום</label>' +
        (p.reviews ? ' <span>חזרות: ' + Array.apply(null, Array(p.reviews)).map(function (_, i) { return '<label class="sd-inl" title="חזרה ' + (i + 1) + '"><input type="checkbox" data-pr="' + (i + 1) + '" data-id="' + p.id + '"' + ((p.rev || 0) > i ? ' checked' : '') + '></label>'; }).join('') + ' ' + (p.rev || 0) + '/' + p.reviews + '</span>' : '') + '</p></div>'; });
    el.innerHTML = h + '</section>';
    el.onclick = async function (e) { if (await AW.plugClick(e)) return; var b = e.target.closest('[data-dl]'); if (!b) return; var a = b.dataset.dl;
      if (a === 'plan') return editPlan(); if (a === 'edit') return editPlan(plan.filter(function (p) { return p.id === b.dataset.id; })[0]);
      var r = await A.dialog('קביעות יומית', '<div class="a-form"><label>מה לומדים כל יום <input type="text" id="g-t"></label></div>', [['ביטול', ''], ['הוספה', 'ok']]), v = r.v === 'ok' && val(r.box, '#g-t'); if (v) { var c = await A.get('a:conf'); (c.goals = c.goals || []).push({ id: A.uid('g'), text: v }); await A.set('a:conf', c); A.refresh(); } };
    el.onchange = async function (e) { var x = e.target, d = x.dataset, p = plan.filter(function (q) { return q.id === (d.pl || d.id); })[0];
      if (d.dg) await SD.edit(d.k, function (o) { o.g = o.g || {}; if (x.checked) o.g[d.dg] = 1; else delete o.g[d.dg]; });
      else if (d.pl && p) { p.log = p.log || {}; if (+x.value) p.log[t] = +x.value; else delete p.log[t]; await A.set('a:plan', plan); }
      else if (d.pf && p) { p[d.pf] = x.checked; await A.set('a:plan', plan); } else if (d.pr && p) { p.rev = x.checked ? +d.pr : +d.pr - 1; await A.set('a:plan', plan); } else return; A.refresh(); };
  }

  // ============================================================ יעדים וטיימר
  async function renderGoals(el) {
    var t = A.today(), wk = A.range(A.add(t, -6), t), hist = A.range(A.add(t, -59), t).reverse(); await loadAll(hist); await A.get('a:run', null);
    var g = SD.goalOf(t), base = (conf().goal && conf().goal.daily) || 0, m = SD.dayMin(t), rows = hist.filter(function (k) { return (((A.peek('a:tl:' + A.ym(k)) || {})[k]) || []).length; });
    el.innerHTML = '<div class="a-head"><h2>יעדים וטיימר</h2></div><div class="gl-2"><section class="a-card" id="gl-timer"><h3>טיימר לימוד</h3><p class="a-big" id="gl-clock"></p><p class="gl-btns">' + AW.timerBtns() + '</p><p class="muted">״שמירה וממשיך״ — שומר את הזמן עד עכשיו והטיימר ממשיך.</p></section>' +
      '<section class="a-card" id="gl-goal"><h3>היעד היומי</h3>' + (g ? '<p class="a-big">' + A.dur(m) + ' <small>מתוך ' + A.dur(g) + '</small></p><div class="dl-bar"><i style="width:' + Math.min(100, 100 * m / g) + '%"></i></div><p class="muted">' + (m >= g ? 'היעד של היום הושלם ✓' : 'נשארו ' + A.dur(g - m)) + '</p>' : '<p class="muted">עוד לא נקבע יעד.</p>') + '<label>יעד (שעות ליום) <input type="number" min="0" max="24" step="0.5" id="gl-set" value="' + (base ? base / 60 : '') + '"></label><p class="muted">יעד שונה לכל יום בשבוע — ב־⚙.</p></section></div>' +
      '<section class="a-card"><h3>שבעת הימים האחרונים</h3>' + chart(wk.map(function (k) { return { l: A.DOWS[A.wd(k)], v: SD.dayMin(k), t: A.dayTitle(k) }; }), g) + '</section>' +
      '<section class="a-card" id="gl-hist"><h3>היסטוריית הטיימר <span class="muted">(60 ימים)</span></h3>' + (rows.length ? '<table class="a-table"><tr><th>יום</th><th>סה״כ</th><th>מדידות</th></tr>' + rows.map(function (k) { var l = A.peek('a:tl:' + A.ym(k))[k]; return '<tr><td>' + A.DOWS[A.wd(k)] + ' ' + A.esc(A.heb(k)) + '</td><td><b>' + A.dur(SD.timerMin(k)) + '</b></td><td>' + l.map(function (x, i) { return '<span class="sd-pill"><span class="ltr">' + A.esc(x.s + '–' + x.e) + '</span> ' + A.dur(x.m) + ' <button type="button" class="a-link" data-tx="' + i + '" data-k="' + k + '" title="מחיקת המדידה">✕</button></span>'; }).join(' ') + '</td></tr>'; }).join('') + '</table>' : '<p class="muted">עוד לא נשמרו מדידות.</p>') + '</section>';
    AW.tick(el);
    el.onclick = async function (e) { var b = e.target.closest('[data-tm]'); if (b) return AW.timer(b.dataset.tm); var x = e.target.closest('[data-tx]'); if (x && await A.confirm('מחיקת מדידה', 'למחוק את המדידה הזו?')) { var key = 'a:tl:' + A.ym(x.dataset.k), all = await A.get(key, {}); all[x.dataset.k].splice(+x.dataset.tx, 1); await A.set(key, all); A.refresh(); } };
    el.onchange = async function (e) { if (e.target.id !== 'gl-set') return; var c = await A.get('a:conf'); c.goal = Object.assign({ timerCounts: true }, c.goal, { daily: Math.round((+e.target.value || 0) * 60) }); await A.set('a:conf', c); A.refresh(); };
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
  var PARTS = [['nums', 'מספרים'], ['days', 'שעות לימוד לפי ימים'], ['seder', 'זמן לכל סדר'], ['state', 'מלא / איחור / חלקי / חיסור'], ['cats', 'בואו חשבון לפי קטגוריות'], ['goals', 'קביעויות יומיות'], ['frames', 'מסגרות ומלגות']];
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
  function graphParts(keys, on) {
    var o = SD.summary(keys), past = keys.filter(function (k) { return k <= A.today(); }), h = '', sec = function (t, b) { return '<section class="a-card"><h3>' + t + '</h3>' + b + '</section>'; };
    if (on.indexOf('nums') >= 0) h += SD.sumRow(o, keys);
    if (on.indexOf('days') >= 0) h += sec('שעות לימוד', chart(daySeries(keys), keys.length <= 62 ? (conf().goal || {}).daily : 0));
    if (on.indexOf('seder') >= 0 && SD.list().length) h += sec('זמן לכל סדר', bars(SD.list().map(function (s) { return { l: s.name, v: past.reduce(function (n, k) { return n + (SD.on(k).indexOf(s) >= 0 ? SD.minutes(k, s) : 0); }, 0) }; })));
    if (on.indexOf('state') >= 0) h += sec('מצב הסדרים', bars([{ l: 'מלא', v: o.full, s: String(o.full), c: 'var(--color-tertiary)' }, { l: 'איחור', v: o.late, s: String(o.late), c: 'var(--color-warn)' }, { l: 'חלקי', v: o.part, s: String(o.part), c: 'var(--color-outline)' }, { l: 'חיסור', v: o.abs, s: String(o.abs), c: 'var(--color-error)' }]));
    if (on.indexOf('cats') >= 0) { var t = {}; past.forEach(function (k) { var x = HS.totals(k); Object.keys(x).forEach(function (c) { t[c] = (t[c] || 0) + x[c]; }); }); var l = HS.cats().filter(function (c) { return t[c.id]; }).map(function (c) { return { l: c.name, v: t[c.id], c: c.color }; }); if (l.length) h += sec('בואו חשבון', bars(l)); }
    if (on.indexOf('goals') >= 0 && (conf().goals || []).length) h += sec('קביעויות יומיות', bars(conf().goals.map(function (g) { var n = past.filter(function (k) { var d = SD.day(k); return d.g && d.g[g.id]; }).length; return { l: g.text, v: n, s: n + ' מתוך ' + past.length + ' ימים' }; })));
    if (on.indexOf('frames') >= 0) { var fr = A.peek('a:frames') || []; if (fr.length && keys.length <= 31) h += sec('מסגרות', '<table class="a-table"><tr><th>מסגרת</th><th>לימוד</th><th>מלאים</th><th>איחורים</th><th>חיסורים</th><th>מבחנים</th><th>משוער</th></tr>' + fr.map(function (f) { var r = FR.calc(f, keys); return '<tr><td>' + A.esc(f.name) + '</td><td>' + A.dur(r.o.min) + '</td><td>' + r.o.full + '</td><td>' + r.o.late + '</td><td>' + r.o.abs + '</td><td>' + r.tests + '</td><td>' + shek(r.money) + '</td></tr>'; }).join('') + '</table>'); }
    return h;
  }
  var gr = { kind: 'month', from: '', to: '' }, RANGES = [['week', 'השבוע'], ['month', 'החודש'], ['year', 'השנה'], ['custom', 'טווח…']];
  async function renderGraphs(el) {
    var keys = rangeKeys(gr.kind, gr.from, gr.to), cmp = MK.show('cmp') ? 1 : 0, kind = (conf().chart || {}).kind || 'bar'; await loadAll(keys); await A.get('a:frames', []); await A.get('a:events', []);
    var seg = function (attr, l, v) { return '<span class="a-seg">' + l.map(function (x) { return '<button type="button" data-' + attr + '="' + x[0] + '" class="' + (v === x[0] ? 'is-on' : '') + '">' + x[1] + '</button>'; }).join('') + '</span>'; };
    el.innerHTML = '<div class="a-head"><h2>סיכום וגרפים</h2><div class="a-tools">' + seg('gr', RANGES, gr.kind) + seg('gk', [['bar', 'עמודות'], ['line', 'קווים']], kind) + (MK.show('mail') ? '<button type="button" class="a-btn" id="gr-mail">✉ שליחה במייל</button>' : '') + '</div></div>' + (gr.kind === 'custom' ? '<p class="a-card">מתאריך <input type="date" id="gr-f" value="' + gr.from + '"> עד <input type="date" id="gr-t" value="' + gr.to + '"></p>' : '') + '<p class="muted">' + A.esc(label(keys)) + '. מה מופיע כאן — ב־⚙.</p>' + (cmp ? await XT.compare(keys) : '') + '<div id="gr-parts">' + graphParts(keys, partsOn()) + '</div>';
    el.onclick = async function (e) { if (e.target.closest('#gr-mail')) return XT.send(keys); var b = e.target.closest('[data-gr],[data-gk]'); if (!b) return; if (b.dataset.gr) gr.kind = b.dataset.gr; else { var c = await A.get('a:conf'); c.chart = Object.assign({}, c.chart, { kind: b.dataset.gk }); await A.set('a:conf', c); } A.refresh(); };
    el.onchange = function (e) { if (e.target.id === 'gr-f') gr.from = e.target.value; else if (e.target.id === 'gr-t') gr.to = e.target.value; else return; if (gr.from && gr.to) A.refresh(); };
  }

  // ============================================================ חשבון כספי
  var mAnchor = null;
  async function editMoney(x) {
    var isNew = !x; x = x || { kind: 'in', date: A.today() }; var fr = await A.get('a:frames', []);
    var r = await A.dialog(isNew ? 'רישום חדש' : 'עריכת רישום', '<div class="a-form"><label>סוג <select id="mn-k">' + opts([['in', 'הכנסה'], ['out', 'הוצאה']], x.kind) + '</select></label><label>תאריך <input type="date" id="mn-d" value="' + x.date + '"></label><label>סכום (₪) <input type="number" min="0" step="any" id="mn-s" value="' + A.esc(x.sum || '') + '"></label><label>עבור מה <input type="text" id="mn-t" list="mn-l" value="' + A.esc(x.text || '') + '"><datalist id="mn-l">' + fr.map(function (f) { return '<option value="' + A.esc('מלגה — ' + f.name) + '">'; }).join('') + '</datalist></label></div>', isNew ? [['ביטול', ''], ['הוספה', 'ok']] : [['מחיקה', 'del'], ['ביטול', ''], ['שמירה', 'ok']]);
    var l = await A.get('a:money', []); if (r.v === 'del') { await A.set('a:money', l.filter(function (q) { return q.id !== x.id; })); return A.refresh(); } if (r.v !== 'ok') return;
    var o = { id: x.id || A.uid('m'), kind: val(r.box, '#mn-k'), date: val(r.box, '#mn-d'), sum: +val(r.box, '#mn-s') || 0, text: val(r.box, '#mn-t') }; if (!o.sum || !o.date) { A.toast('צריך סכום ותאריך', 'error'); return; }
    var i = l.findIndex(function (q) { return q.id === o.id; }); if (i >= 0) l[i] = o; else l.push(o); await A.set('a:money', l); A.refresh();
  }
  function moneySum(l) { var o = { in: 0, out: 0 }; l.forEach(function (x) { o[x.kind] += +x.sum || 0; }); return o; }
  async function renderMoney(el) {
    mAnchor = mAnchor || A.today(); var mo = A.month(mAnchor, conf().calendar), all = await A.get('a:money', []), l = all.filter(function (x) { return x.date >= mo.keys[0] && x.date <= mo.keys[mo.keys.length - 1]; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }), s = moneySum(l), fr = await A.get('a:frames', []); await SD.load(mo.keys); await A.get('a:events', []);
    var exp = fr.map(function (f) { return [f, FR.calc(f, mo.keys).money]; }).filter(function (x) { return x[1]; });
    el.innerHTML = '<div class="a-head"><h2>חשבון כספי</h2><div class="a-tools"><button type="button" class="a-btn" data-mn="prev">›</button><b class="a-mlabel">' + A.esc(mo.label) + '</b><button type="button" class="a-btn" data-mn="next">‹</button><button type="button" class="a-btn is-pri" data-mn="add" id="mn-add">＋ רישום</button></div></div>' +
      '<div class="sd-sums" id="mn-sums"><div class="sd-sum is-full"><b>' + shek(s.in) + '</b><span>הכנסות</span></div><div class="sd-sum is-abs"><b>' + shek(s.out) + '</b><span>הוצאות</span></div><div class="sd-sum"><b>' + shek(s.in - s.out) + '</b><span>יתרה</span></div></div>' +
      (exp.length ? '<section class="a-card"><h3>מלגות משוערות לפי הסדרים</h3>' + exp.map(function (x) { return '<p>' + A.esc(x[0].name) + ' — <b>' + shek(x[1]) + '</b> <button type="button" class="a-btn is-s" data-mn="got" data-s="' + x[1] + '" data-t="' + A.esc('מלגה — ' + x[0].name) + '">התקבלה — לרשום</button></p>'; }).join('') + '</section>' : '') +
      (l.length ? '<div class="a-tablewrap"><table class="a-table"><thead><tr><th>תאריך</th><th>עבור</th><th>הכנסה</th><th>הוצאה</th><th></th></tr></thead><tbody>' + l.map(function (x) { return '<tr><td>' + A.esc(A.heb(x.date)) + ' <small>' + A.greg(x.date) + '</small></td><td>' + A.esc(x.text || '') + '</td><td>' + (x.kind === 'in' ? shek(x.sum) : '') + '</td><td>' + (x.kind === 'out' ? shek(x.sum) : '') + '</td><td><button type="button" class="a-link" data-mn="edit" data-id="' + x.id + '">עריכה</button></td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="a-card a-empty">אין רישומים בחודש הזה.</div>') +
      '<p class="muted">נשמר רק במחשב הזה. למעשרות — ' + AW.plugLink('maaser-manager', 'התוסף ״מעשר כספים״') + '</p>';
    el.onclick = async function (e) { if (await AW.plugClick(e)) return; var b = e.target.closest('[data-mn]'); if (!b) return; var a = b.dataset.mn; if (a === 'prev' || a === 'next') { mAnchor = mo[a]; return A.refresh(); } if (a === 'add') return editMoney(); if (a === 'edit') return editMoney(all.filter(function (x) { return x.id === b.dataset.id; })[0]);
      if (a === 'got') { if (l.some(function (x) { return x.text === b.dataset.t; }) && !(await A.confirm('מלגה', 'כבר נרשמה החודש מלגה מהמסגרת הזו. לרשום שוב?'))) return; all.push({ id: A.uid('m'), kind: 'in', date: mo.keys.indexOf(A.today()) >= 0 ? A.today() : mo.keys[mo.keys.length - 1], sum: +b.dataset.s, text: b.dataset.t }); await A.set('a:money', all); A.refresh(); } };
  }

  // ============================================================ עמוד הבית
  async function alerts() {
    var t = A.today(), evs = await A.get('a:events', []), plan = await A.get('a:plan', []), hid = await A.get('a:hide', {}), o = [];
    evs.forEach(function (e) { var k = e.submit && e.submit >= t && !(e.done && e.done[e.date]) && A.num(e.submit) - A.num(t) <= (e.remind || 0) ? e.submit : null; if (k) o.push({ id: 's' + e.id, go: 'events', f: '#ev-' + e.id, h: 'הגשה ' + inDays(k) + ': <b>' + A.esc(e.title) + '</b>' });
      var n = next(e, t); if (n && n >= t && !(e.done && e.done[n]) && A.num(n) - A.num(t) <= (e.rep === 'day' ? 0 : e.remind || 0)) o.push({ id: e.id, go: 'events', f: '#ev-' + e.id, h: inDays(n) + (e.time ? ' ב־' + e.time : '') + ': <b>' + A.esc(e.title) + '</b>' + (e.material ? ' — ' + A.esc(e.material) : ''), done: [e.id, n] }); });
    plan.forEach(function (p) { if (behind(p)) o.push({ id: p.id, go: 'daily', f: '#pl-' + p.id, h: '<b>' + A.esc(p.name) + '</b>: ' + A.esc(planText(p)) }); });
    if (MK.show('tkHome') && !A.hidden('tasks')) XT.due(await A.get('a:tasks', [])).forEach(function (x) { o.push({ id: x.id, go: 'tasks', f: '#tk-' + x.id, h: 'משימה, ' + XT.when(x.due) + ': <b>' + A.esc(x.t) + '</b>' }); });
    o = (await SD.notices()).concat(o);
    return o.filter(function (x) { return hid[x.id] !== t; });
  }
  async function renderHome(el) {
    var t = A.today(), mo = A.month(t, conf().calendar), me = await A.get('a:me', {}), al = await alerts(), sk = MK.show('streak') ? await XT.streak() : 0, tks = await A.get('a:tasks', []); await loadAll(mo.keys); await A.get('a:run', null);
    var o = SD.summary(mo.keys), tile = function (id, s) { return A.hidden(id) ? '' : '<button type="button" class="hm-t" data-hg="' + id + '"><b>' + A.esc(A.pages[id].title) + '</b><small>' + s + '</small></button>'; }, up = upcoming((await A.get('a:events', [])).filter(function (e) { return e.rep !== 'day'; }), t, 30).slice(0, 4), hour = new Date().getHours();
    el.innerHTML = '<div class="a-head hm-head"><h2>בית</h2></div><div class="hm-top">' + ART.svg('art hm-art') + '<div class="hm-hi"><h2>' + (hour < 4 || hour >= 17 ? 'ערב טוב' : hour < 12 ? 'בוקר טוב' : 'צהריים טובים') + (me.name ? ', ' + A.esc(me.name) : '') + '</h2><p>' + A.esc(A.dayTitle(t)) + (sk > 1 ? ' · <span id="hm-streak" title="ימים רצופים עם לימוד. יום שאין בו סדר לא שובר את הרצף">רצף של ' + sk + ' ימי לימוד</span>' : '') + '</p>' +
      al.map(function (x) { return '<div class="hm-al">' + (x.done ? '<input type="checkbox" data-hdone="' + x.done[0] + '" data-k="' + x.done[1] + '" title="בוצע">' : '') + '<button type="button" class="a-link" data-hf="' + x.f + '" data-hg="' + x.go + '">' + x.h + '</button><button type="button" class="a-x" data-hx="' + x.id + '" title="לסגור עד מחר">✕</button></div>'; }).join('') + '</div></div>' + (MK.show('today') ? SD.todayBar() : '') +
      '<div class="hm-tiles">' + tile('sedarim', A.dur(o.min) + ' החודש · ' + o.full + ' סדרים מלאים') + tile('hesbon', 'סדר היום במשבצות') + tile('goals', AW.running() ? 'הטיימר פועל' : 'טיימר והיעד היומי') + tile('daily', (conf().goals || []).length + ' קביעויות') + tile('tasks', tks.filter(function (x) { return !x.done; }).length + ' משימות פתוחות') + tile('events', up.length ? A.esc(up[0].e.title) + ' ' + inDays(up[0].k) : 'מבחנים ושמחות') + tile('frames', (A.peek('a:frames') || []).length + ' מסגרות') + tile('money', 'הכנסות והוצאות') + tile('graphs', 'סיכום החודש') + '</div>' +
      '<p class="muted hm-f">תוסף ניסיוני — <button type="button" class="a-link" data-fb="1">💬 תגובה: מה מיותר ומה חסר</button></p>';
    el.onclick = async function (e) { var x = e.target.closest('[data-hx]'); if (x) { var h = await A.get('a:hide', {}); h[x.dataset.hx] = t; await A.set('a:hide', h); return A.refresh(); } var g = e.target.closest('[data-hg]'); if (g) return A.go(g.dataset.hg, { focus: g.dataset.hf }); if (e.target.closest('[data-fb]')) return AW.feedback(); if (e.target.closest('[data-act="wizard"]')) return AW.wizard(); await SD.todayClick(e); };
    el.onchange = async function (e) { var d = e.target.dataset; if (d.hdone) await toggleDone(d.hdone, d.k, e.target.checked); else if (d.mk) { await SD.markChange(e); return; } else if (d.goal) await SD.edit(t, function (x) { x.g = x.g || {}; if (e.target.checked) x.g[d.goal] = 1; else delete x.g[d.goal]; }); else return; A.refresh(); };
  }

  A.page({ id: 'home', title: 'בית', set: ['cal', 'view', 'lock'], render: renderHome });
  A.page({ id: 'goals', title: 'יעדים וטיימר', set: ['goal'], exp: ['timer'], render: renderGoals });
  A.page({ id: 'daily', title: 'לימוד יומי', set: ['goal'], exp: ['daily'], render: renderDaily });
  A.page({ id: 'events', title: 'אירועים', exp: ['events'], render: renderEvents });
  A.page({ id: 'money', title: 'חשבון כספי', exp: ['money'], render: renderMoney });
  A.page({ id: 'graphs', title: 'סיכום וגרפים', set: ['chart'], exp: ['graphs'], render: renderGraphs });
  return { PARTS: PARTS, partsOn: partsOn, graphParts: graphParts, rangeKeys: rangeKeys, label: label, loadAll: loadAll, occurs: occurs, upcoming: upcoming, kindName: kindName, planState: planState, planText: planText, parse: parse, moneySum: moneySum, shek: shek, opts: opts, val: val, editEvent: editEvent };
})();
