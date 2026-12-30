/* אברך — מסגרות (כולל, חבורה, סדר ג׳, שישי־שבת) עם חישוב חודשי, ופרטים אישיים עם דף חירום להדפסה. */
'use strict';

var FR = (function () {
  var FIELDS = [['name', 'שם המסגרת'], ['kind', 'סוג (כולל / ישיבה / חבורה / סדר ג׳…)'], ['under', 'שייכת למקום (כמה מסגרות באותו כולל או ישיבה)'], ['head', 'ראש הכולל / האחראי'], ['place', 'מקום'], ['row', 'טור'], ['bench', 'מספר ספסל'], ['spot', 'מקום בספסל'], ['chav', 'חברותא'], ['seat', 'עוד על מקום הישיבה'], ['phone', 'טלפון'], ['ec', 'איש קשר לחירום'], ['ecp', 'הטלפון של איש הקשר'], ['learn', 'מה לומדים עכשיו'], ['past', 'מה למדנו בעבר'], ['plan', 'מה מתוכנן ללמוד'], ['sched', 'סדר היום הכללי במקום'], ['mail', 'מייל של משרד הכולל'], ['report', 'כתובת לדיווח (אתר או טופס)']];
  var SEAT = [['row', 'טור'], ['bench', 'ספסל'], ['spot', 'מקום'], ['chav', 'חברותא'], ['seat', 'הערה']];
  // מקום הישיבה במילים: מהסדר עצמו, ומה שחסר — מהמסגרת
  function seatOf(s, f) { var g = function (k) { return (s && s[k]) || (f && f[k]) || ''; }; return [g('row') && 'טור ' + g('row'), g('bench') && 'ספסל ' + g('bench'), g('spot') && 'מקום ' + g('spot'), g('seat'), g('chav') && 'חברותא: ' + g('chav')].filter(Boolean).join(', '); }
  var PAY = [['base', 'מלגת בסיס (₪ לחודש)'], ['perHour', 'לשעה (₪)'], ['perSeder', 'לסדר מלא (₪)'], ['lateFine', 'קנס לאיחור (₪)'], ['bigFine', 'קנס לאיחור גדול (₪, במקום הרגיל)'], ['absentFine', 'קנס לחיסור (₪)'], ['lateFree', 'איחורים בחודש בלי קנס (מספר)'], ['absentFree', 'חיסורים בחודש בלי קנס (מספר)'], ['testPay', 'למבחן (₪)']];
  var PER = [['month', 'לחודש'], ['musar', 'ליום מוסר'], ['hour', 'לשעה'], ['seder', 'לסדר מלא'], ['test', 'למבחן'], ['chab', 'לחבורה שמסרתי'], ['write', 'לכתיבה שהוגשה']];
  // גם כל סימון של המשתמש יכול לזכות במלגה: לכל פעם שסומן
  function pers() { return PER.concat(MK.defs().filter(function (m) { return !/^(am|pm)$/.test(m.id); }).map(function (m) { return ['mk:' + m.id, 'לכל סימון: ' + m.name]; })); }
  function times(id, keys, sids) { var m = MK.byId(id), ss = SD.list().filter(function (s) { return !sids.length || sids.indexOf(s.id) >= 0; }); return m ? keys.reduce(function (n, k) { return n + MK.times(SD.day(k), m, ss); }, 0) : 0; }
  var R0 = {};

  // מבחנים בחודש: מה שנרשם ידנית + מבחנים שסומנו ״בוצע״ בעמוד האירועים ושייכים למסגרת
  function doneOf(f, keys, kind, pay) { return ((A.peek('a:events')) || []).reduce(function (n, e) { if (kind && e.kind !== kind || e.frame !== f.id || (pay ? !e.pay : e.pay)) return n; return n + Object.keys(e.done || {}).filter(function (k) { return keys.indexOf(k) >= 0; }).length * (pay ? e.pay : 1); }, 0); }
  function doneTests(f, keys) { return doneOf(f, keys, 'test'); }

  // חודשים שלמים שבטווח: טווח שאינו חודש עברי שלם נחשב לפי אורכו (כ׳ עד כ׳ = חודש אחד)
  function mN(keys) { return Math.max(1, Math.round(keys.length / 29.53)); }
  // לאיזה חודש שייך מספר המבחנים שנכתב ידנית: החודשים שהסתיימו בטווח, ואם אין — החודש של סוף הטווח
  function tKeys(keys) { var cal = (A.peek('a:conf') || {}).calendar, o = [], k = keys[0], z = keys[keys.length - 1]; while (k <= z) { var m = A.month(k, cal), l = m.keys[m.keys.length - 1]; if (l <= z) o.push(A.ym(l)); k = m.next; } if (!o.length) { var q = A.month(z, cal).keys; o.push(A.ym(q[q.length - 1])); } return o; }
  function calc(f, keys) {
    var ids = SD.list().filter(function (s) { return s.frame === f.id; }).map(function (s) { return s.id; });
    var o = SD.summary(keys, ids.length ? ids : ['__none']), p = f.pay || {}, hand = tKeys(keys).reduce(function (n, y) { return n + (+(f.tests || {})[y] || 0); }, 0), mn = mN(keys), ev = doneTests(f, keys), tests = hand + ev;
    var G = SD.grades(), gf = 0, gn = 0; G.forEach(function (g, i) { if (g.f) { gn += o.gr[i] || 0; gf += g.f * (o.gr[i] || 0); } }); // לדרגה שיש לה קנס — הוא במקום הקנס הרגיל
    var lf = gn ? Math.max(0, o.late - gn) * (+p.lateFine || 0) + gf : (+p.lateFine || 0) * (p.bigFine ? o.late - o.big : o.late) + (+p.bigFine || 0) * o.big;
    var lfr = (+p.lateFree || 0) * mn, absN = Math.max(0, o.abs - (+p.absentFree || 0) * mn); if (lfr && o.late) lf = lf * Math.max(0, o.late - lfr) / o.late; // הקנס מתחיל רק אחרי המספר שהכולל מוותר עליו
    var money = (+p.base || 0) * mn + (+p.perHour || 0) * o.min / 60 + (+p.perSeder || 0) * o.full - lf - (+p.absentFine || 0) * absN + (+p.testPay || 0) * tests;
    var ex = (f.extra || []).map(function (x) { var q = x.per === 'musar' ? o.musar : x.per === 'hour' ? o.min / 60 : x.per === 'seder' ? o.full : x.per === 'test' ? tests : x.per === 'chab' || x.per === 'write' ? doneOf(f, keys, x.per) : /^mk:/.test(x.per) ? times(x.per.slice(3), keys, ids) : mn; return { name: x.name, sum: Math.round((+x.sum || 0) * q) }; });
    var own = doneOf(f, keys, '', 1); if (own) ex.push({ name: 'מלגות שנרשמו באירועים', sum: own });
    ex.forEach(function (x) { money += x.sum; });
    return { o: o, mn: mn, n: ids.length, tests: tests, hand: hand, ev: ev, ex: ex, money: Math.round(money) };
  }

  async function render(el) {
    await A.get('a:events', []); var me = await A.get('a:me', {});
    var list = await A.get('a:frames', []), mo = PL.rg(R0); await SD.load(mo.keys);
    var h = '<div class="a-head"><h2>' + A.esc(A.titleOf('frames')) + '</h2><div class="a-tools">' + mo.html + '<button type="button" class="a-btn is-pri" data-fr="add" id="fr-add">הוספת מסגרת</button></div></div>' +
      '<details class="a-card" id="me-box"' + (Object.keys(me).length ? '' : ' open') + '><summary><b>פרטים אישיים</b> <span class="muted">נשמרים רק במחשב הזה, ולא נשלחים לשום מקום</span></summary><div class="a-form" id="me-form">' +
      ME.map(function (x) { return '<label>' + x[1] + ' ' + (x[0] === 'notes' ? '<textarea data-me="notes" rows="2">' + A.esc(me.notes || '') + '</textarea>' : '<input type="text" data-me="' + x[0] + '" value="' + A.esc(me[x[0]] || '') + '">') + '</label>'; }).join('') +
      '</div></details><p><button type="button" class="a-btn is-pri" id="me-print" data-fr="sheet">דף חירום — ״היכן אני לומד״</button></p>' +
      '<p class="muted">לכל מסגרת — הפרטים, הסדרים ששייכים אליה (בעריכת סדר בוחרים מסגרת) וכללי התשלום. החישוב לפי הטווח שנבחר למעלה, והוא משוער בלבד.</p>';
    var tot = { min: 0, full: 0, late: 0, abs: 0, money: 0 };
    list.forEach(function (f, i) {
      var r = calc(f, mo.keys); tot.min += r.o.min; tot.full += r.o.full; tot.late += r.o.late; tot.abs += r.o.abs; tot.money += r.money;
      h += '<div class="a-card fr-card" id="fr-' + f.id + '"><div class="fr-h"><b>' + A.esc(f.name || 'מסגרת') + '</b><span class="muted">' + A.esc(f.kind || '') + '</span><button type="button" class="a-btn is-s" data-fr="edit" data-i="' + i + '">עריכה</button>' + (f.report && MK.show('report') ? '<button type="button" class="a-btn is-s" data-fr="rep" data-i="' + i + '" title="' + A.esc(f.report) + '">דיווח על ' + A.esc(mo.label) + '</button>' : '') + (f.mail && MK.show('report') ? '<button type="button" class="a-btn is-s" data-fr="mail" data-i="' + i + '" title="' + A.esc(f.mail) + '">' + IC('mail') + 'שליחה למשרד הכולל</button>' : '') + '</div>' +
        '<div class="fr-grid">' + FIELDS.slice(2).filter(function (x) { return f[x[0]]; }).map(function (x) { return '<span><small>' + x[1] + '</small>' + A.esc(f[x[0]]) + '</span>'; }).join('') + '</div>' + sedarimOf(f) +
        '<table class="a-table fr-calc"><tr><th>סדרים משויכים</th><td>' + (r.n || '— (בעריכת סדר בוחרים מסגרת)') + '</td><th>זמן לימוד</th><td>' + A.dur(r.o.min) + '</td><th>סדרים מלאים</th><td>' + r.o.full + '</td></tr>' +
        '<tr><th>איחורים</th><td>' + r.o.late + '</td><th>חיסורים</th><td>' + r.o.abs + '</td><th>מבחנים</th><td><input type="number" min="0" class="fr-tests" data-i="' + i + '" value="' + r.hand + '">' + (r.ev ? ' + ' + r.ev + ' מהאירועים' : '') + '</td></tr>' + r.ex.map(function (x) { return '<tr><th>' + A.esc(x.name) + '</th><td colspan="5">' + x.sum.toLocaleString('he-IL') + ' ₪</td></tr>'; }).join('') +
        '<tr><th>תשלום משוער' + (r.mn > 1 ? ' (' + r.mn + ' חודשים)' : '') + '</th><td colspan="5"><b>' + r.money.toLocaleString('he-IL') + ' ₪</b></td></tr></table></div>';
    });
    if (list.length > 1) h += '<div class="a-card fr-total"><b>סיכום כל המסגרות — ' + A.esc(mo.label) + ':</b> ' + A.dur(tot.min) + ' לימוד · ' + tot.full + ' סדרים מלאים · ' + tot.late + ' איחורים · ' + tot.abs + ' חיסורים · <b>' + tot.money.toLocaleString('he-IL') + ' ₪</b> משוער</div>';
    if (!list.length) h += '<div class="a-card a-empty">אין עדיין מסגרות. <button type="button" class="a-btn is-pri" data-fr="add">הוספת מסגרת</button></div>';
    el.innerHTML = h;
    el.onclick = async function (e) {
      if (PL.rgEvent(R0, mo, e)) return;
      var b = e.target.closest('[data-fr]'); if (!b) return; var a = b.dataset.fr;
      if (a === 'sheet') return sheet();
      if (a === 'mail') return XT.send(mo.keys, list[+b.dataset.i]);
      if (a === 'rep') return XT.report(list[+b.dataset.i], mo.keys);
      if (a === 'seder') { var s0 = b.dataset.id ? SD.byId(b.dataset.id) : { kind: 'fixed', days: [0, 1, 2, 3, 4], frame: b.dataset.f }; return SD.sederDialog(s0); }
      if (a === 'add') return editFrame(null);
      if (a === 'edit') return editFrame(+b.dataset.i);
    };
    el.onchange = async function (e) {
      if (PL.rgEvent(R0, mo, e)) return;
      var mt = e.target.closest('[data-me]'); if (mt) { me[mt.dataset.me] = mt.value.trim(); await A.set('a:me', me); return; }
      var t = e.target.closest('.fr-tests'); if (!t) return; var l = await A.get('a:frames', []), f = l[+t.dataset.i];
      f.tests = f.tests || {}; var tk = tKeys(mo.keys), z = tk.pop(); f.tests[z] = Math.max(0, (+t.value || 0) - tk.reduce(function (n, y) { return n + (+f.tests[y] || 0); }, 0)); await A.set('a:frames', l); A.refresh();
    };
  }

  function sedarimOf(f) {
    return '<table class="a-table fr-sed"><tr><th>סדר</th><th>שעות</th><th>ימים</th><th>מקום ישיבה</th><th></th></tr>' + SD.list().filter(function (s) { return s.frame === f.id; }).map(function (s) {
      return '<tr><td>' + A.esc(s.name) + '</td><td><span class="ltr">' + hours(s) + '</span></td><td>' + days(s) + '</td><td>' + A.esc(seatOf(s, f)) + '</td><td><button type="button" class="a-link" data-fr="seder" data-id="' + s.id + '">עריכה</button></td></tr>'; }).join('') +
      '<tr><td colspan="5"><button type="button" class="a-link" data-fr="seder" data-f="' + f.id + '">הוספת סדר למסגרת הזו</button></td></tr></table>';
  }
  function hours(s) { s = SD.eff(A.today(), s); return A.esc(s.kind === 'flex' ? 'גמיש ' + (s.from ? s.from + '–' + s.to : '') : s.from || s.to ? (s.from || '') + '–' + (s.to || '') : 'בלי שעות'); }
  function days(s) { return A.esc((s.days || []).map(function (d) { return A.DOWS[d]; }).join(' ') || 'כל יום'); }

  async function editFrame(i) {
    var l = await A.get('a:frames', []), f = i == null ? { id: A.uid('f'), pay: {} } : l[i];
    var b = '<div class="a-form">' + FIELDS.map(function (x) { return '<label>' + x[1] + (/^(?:past|plan|sched)$/.test(x[0]) ? ' <textarea rows="2" data-k="' + x[0] + '">' + A.esc(f[x[0]] || '') + '</textarea>' : ' <input type="' + (/^(?:phone|ecp)$/.test(x[0]) ? 'tel' : x[0] === 'mail' ? 'email' : 'text') + '"' + (x[0] === 'under' ? ' list="fr-un"' : '') + ' data-k="' + x[0] + '" value="' + A.esc(f[x[0]] || '') + '">') + '</label>'; }).join('') + '<datalist id="fr-un">' + (A.peek('a:frames') || []).map(function (q) { return q.under || q.name; }).filter(function (q, i, z) { return q && z.indexOf(q) === i; }).map(function (q) { return '<option value="' + A.esc(q) + '">'; }).join('') + '</datalist>' +
      '<label class="sd-inl"><input type="checkbox" class="sw" id="fr-rd"' + (f.repDay ? ' checked' : '') + '> תזכורת בסוף החודש לשלוח דיווח</label><h4>תשלום</h4>' + PAY.map(function (x) { return '<label>' + x[1] + ' <input type="number" min="0" data-p="' + x[0] + '" value="' + A.esc((f.pay || {})[x[0]] || '') + '"></label>'; }).join('') +
      '<h4>מלגות נוספות (מוסר, חבורה, כתיבה, כל סימון שלכם, או בכל שם שתרצו)</h4>' + [0, 1, 2, 3, 4, 5].map(function (n) { var x = (f.extra || [])[n] || {}; return '<label><input type="text" data-xn="' + n + '" placeholder="' + (n ? 'שם המלגה' : 'מלגת מוסר') + '" value="' + A.esc(x.name || '') + '"><input type="number" min="0" data-xs="' + n + '" placeholder="₪" value="' + A.esc(x.sum || '') + '"><select data-xp="' + n + '">' + pers().map(function (q) { return '<option value="' + q[0] + '"' + (x.per === q[0] || (!x.per && !n && q[0] === 'musar') ? ' selected' : '') + '>' + q[1] + '</option>'; }).join('') + '</select></label>'; }).join('') + '</div>';
    var r = await A.dialog(i == null ? 'מסגרת חדשה' : 'עריכת מסגרת', b, i == null ? [['ביטול', ''], ['הוספה', 'ok']] : [['מחיקה', 'del'], ['ביטול', ''], ['שמירה', 'ok']]);
    if (r.v === 'del') { if (await A.confirm('מחיקת מסגרת', 'למחוק את ״' + (f.name || '') + '״?')) { l.splice(i, 1); await A.set('a:frames', l); A.refresh(); } return; }
    if (r.v !== 'ok') return;
    r.box.querySelectorAll('[data-k]').forEach(function (x) { f[x.dataset.k] = x.value.trim(); });
    f.repDay = r.box.querySelector('#fr-rd').checked || undefined; f.pay = {}; r.box.querySelectorAll('[data-p]').forEach(function (x) { if (x.value) f.pay[x.dataset.p] = +x.value; });
    f.extra = [0, 1, 2, 3, 4, 5].map(function (n) { var g = function (a) { return r.box.querySelector('[data-' + a + '="' + n + '"]').value.trim(); }; return { name: g('xn') || (n ? 'מלגה נוספת' : 'מלגת מוסר'), sum: +g('xs') || 0, per: g('xp') }; }).filter(function (x) { return x.sum; });
    if (i == null) l.push(f); await A.set('a:frames', l); A.refresh();
  }

  // ------------------------------------------------------------ פרטים אישיים
  var ME = [['name', 'שם'], ['idno', 'ת״ז'], ['phone', 'טלפון'], ['address', 'כתובת'], ['contact1', 'איש קשר לחירום'], ['contact1p', 'הטלפון שלו'], ['contact2', 'איש קשר נוסף'], ['contact2p', 'הטלפון שלו'], ['notes', 'הערות חשובות (לא נשלח לשום מקום)']];
  // דף חירום: מקום וטלפון לכל סדר ולכל מסגרת; לפני ההפקה שואלים מה לכלול ואת השם אם חסר
  async function sheet() {
    var me = await A.get('a:me', {}), frames = await A.get('a:frames', []);
    var r = await A.dialog('דף חירום — ״היכן אני לומד״', '<div class="a-form"><label>שם בראש הדף <input type="text" id="sh-n" value="' + A.esc(me.name || '') + '"></label>' +
      [['phone', 'הטלפון שלי', 1], ['idno', 'ת״ז', 0], ['address', 'כתובת', 1], ['contacts', 'אנשי קשר לחירום', 1], ['notes', 'הערות חשובות', 1]].map(function (x) { return '<label class="sd-inl"><input type="checkbox" data-sh="' + x[0] + '"' + (x[2] ? ' checked' : '') + '> ' + x[1] + '</label>'; }).join('') + '</div>', [['ביטול', ''], ['הורדה כקובץ', 'file'], ['הדפסה / PDF', 'print']]);
    if (!r.v) return; var inc = {}; r.box.querySelectorAll('[data-sh]').forEach(function (x) { inc[x.dataset.sh] = x.checked; });
    var name = r.box.querySelector('#sh-n').value.trim(); if (name && !me.name) { me.name = name; await A.set('a:me', me); }
    var rows = SD.list().map(function (s) { var f = frames.filter(function (x) { return x.id === s.frame; })[0] || {};
      return '<tr><td>' + A.esc(s.name) + '</td><td><span class="ltr">' + hours(s) + '</span></td><td>' + days(s) + '</td><td>' + A.esc([f.name, s.place || f.place].filter(Boolean).join(', ')) + '</td><td>' + A.esc(seatOf(s, f)) + '</td><td><span class="ltr">' + A.esc(s.phone || f.phone || '') + '</span></td></tr>'; }).join('');
    var pair = function (a, b) { return a || b ? '<tr><td>' + A.esc(a || '') + '</td><td><span class="ltr">' + A.esc(b || '') + '</span></td></tr>' : ''; };
    var h = '<h1>היכן אני לומד</h1><p><b>' + A.esc(name) + '</b>' + (inc.phone && me.phone ? ' · ' + A.esc(me.phone) : '') + (inc.idno && me.idno ? ' · ת״ז ' + A.esc(me.idno) : '') + (inc.address && me.address ? ' · ' + A.esc(me.address) : '') + '</p>' +
      '<table class="a-table"><tr><th>סדר</th><th>שעות</th><th>ימים</th><th>מקום</th><th>מקום ישיבה</th><th>טלפון</th></tr>' + rows + '</table>' +
      (frames.length ? '<h2>מסגרות</h2><table class="a-table"><tr><th>מסגרת</th><th>מקום</th><th>אחראי</th><th>טלפון</th><th>איש קשר לחירום</th></tr>' + frames.map(function (f) { return '<tr><td>' + A.esc(f.name) + '</td><td>' + A.esc(f.place || '') + '</td><td>' + A.esc(f.head || '') + '</td><td><span class="ltr">' + A.esc(f.phone || '') + '</span></td><td>' + A.esc(f.ec || '') + ' <span class="ltr">' + A.esc(f.ecp || '') + '</span></td></tr>'; }).join('') + '</table>' : '') +
      (inc.contacts && (me.contact1 || me.contact2 || me.contact1p || me.contact2p) ? '<h2>לחירום</h2><table class="a-table">' + pair(me.contact1, me.contact1p) + pair(me.contact2, me.contact2p) + '</table>' : '') + (inc.notes && me.notes ? '<p>' + A.esc(me.notes) + '</p>' : '');
    EX.output(r.v === 'file' ? 'html' : 'print', 'היכן אני לומד' + (name ? ' - ' + name : ''), h);
  }

  A.page({ id: 'frames', title: 'המסגרות שלי', set: ['sedarim', 'view'], exp: ['frames'], render: render });
  return { SEAT: SEAT, seatOf: seatOf, editFrame: editFrame, calc: calc, sheet: sheet, hours: hours, days: days };
})();
