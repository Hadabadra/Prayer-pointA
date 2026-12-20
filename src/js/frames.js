/* אברך — מסגרות (כולל, חבורה, סדר ג׳, שישי־שבת) עם חישוב חודשי, ופרטים אישיים עם דף חירום להדפסה. */
'use strict';

var FR = (function () {
  var FIELDS = [['name', 'שם המסגרת'], ['kind', 'סוג (כולל / חבורה / סדר ג׳…)'], ['head', 'ראש הכולל / האחראי'], ['place', 'מקום'], ['seat', 'מקום הישיבה'], ['phone', 'טלפון'], ['learn', 'מה לומדים'], ['plan', 'מה מתוכנן']];
  var PAY = [['base', 'מלגת בסיס (₪ לחודש)'], ['perHour', 'לשעה (₪)'], ['perSeder', 'לסדר מלא (₪)'], ['lateFine', 'קנס לאיחור (₪)'], ['absentFine', 'קנס לחיסור (₪)'], ['testPay', 'למבחן (₪)']];
  var anchor = null;

  function calc(f, keys) {
    var ids = SD.list().filter(function (s) { return s.frame === f.id; }).map(function (s) { return s.id; });
    var o = SD.summary(keys, ids.length ? ids : ['__none']), p = f.pay || {}, tests = ((f.tests || {})[A.ym(keys[keys.length - 1])]) || 0;
    var money = (+p.base || 0) + (+p.perHour || 0) * o.min / 60 + (+p.perSeder || 0) * o.full - (+p.lateFine || 0) * o.late - (+p.absentFine || 0) * o.abs + (+p.testPay || 0) * tests;
    return { o: o, n: ids.length, tests: tests, money: Math.round(money) };
  }

  async function render(el) {
    var list = await A.get('a:frames', []), c = A.peek('a:conf') || {}; anchor = anchor || A.today();
    var mo = A.month(anchor, c.calendar); await SD.load(mo.keys);
    var h = '<div class="a-head"><h2>מסגרות</h2><div class="a-tools"><button type="button" class="a-btn" data-fr="prev">›</button><b class="a-mlabel">' + A.esc(mo.label) + '</b><button type="button" class="a-btn" data-fr="next">‹</button><button type="button" class="a-btn is-pri" data-fr="add" id="fr-add">＋ מסגרת</button></div></div>' +
      '<p class="muted">לכל מסגרת — הפרטים, הסדרים ששייכים אליה (בעריכת סדר בוחרים מסגרת) וכללי התשלום. החישוב משוער בלבד.</p>';
    var tot = { min: 0, full: 0, late: 0, abs: 0, money: 0 };
    list.forEach(function (f, i) {
      var r = calc(f, mo.keys); tot.min += r.o.min; tot.full += r.o.full; tot.late += r.o.late; tot.abs += r.o.abs; tot.money += r.money;
      h += '<div class="a-card fr-card" id="fr-' + f.id + '"><div class="fr-h"><b>' + A.esc(f.name || 'מסגרת') + '</b><span class="muted">' + A.esc(f.kind || '') + '</span><button type="button" class="a-btn is-s" data-fr="edit" data-i="' + i + '">עריכה</button></div>' +
        '<div class="fr-grid">' + FIELDS.slice(2).filter(function (x) { return f[x[0]]; }).map(function (x) { return '<span><small>' + x[1] + '</small>' + A.esc(f[x[0]]) + '</span>'; }).join('') + '</div>' +
        '<table class="a-table fr-calc"><tr><th>סדרים משויכים</th><td>' + (r.n || '— (בעריכת סדר בוחרים מסגרת)') + '</td><th>זמן לימוד</th><td>' + A.dur(r.o.min) + '</td><th>סדרים מלאים</th><td>' + r.o.full + '</td></tr>' +
        '<tr><th>איחורים</th><td>' + r.o.late + '</td><th>חיסורים</th><td>' + r.o.abs + '</td><th>מבחנים החודש</th><td><input type="number" min="0" class="fr-tests" data-i="' + i + '" value="' + r.tests + '"></td></tr>' +
        '<tr><th>תשלום משוער</th><td colspan="5"><b>' + r.money.toLocaleString('he-IL') + ' ₪</b></td></tr></table></div>';
    });
    if (list.length > 1) h += '<div class="a-card fr-total"><b>סיכום כל המסגרות — ' + A.esc(mo.label) + ':</b> ' + A.dur(tot.min) + ' לימוד · ' + tot.full + ' סדרים מלאים · ' + tot.late + ' איחורים · ' + tot.abs + ' חיסורים · <b>' + tot.money.toLocaleString('he-IL') + ' ₪</b> משוער</div>';
    if (!list.length) h += '<div class="a-card a-empty">אין עדיין מסגרות. <button type="button" class="a-btn is-pri" data-fr="add">הוספת מסגרת</button></div>';
    el.innerHTML = h;
    el.onclick = async function (e) {
      var b = e.target.closest('[data-fr]'); if (!b) return; var a = b.dataset.fr;
      if (a === 'prev' || a === 'next') { anchor = a === 'prev' ? mo.prev : mo.next; return A.refresh(); }
      if (a === 'add') return editFrame(null);
      if (a === 'edit') return editFrame(+b.dataset.i);
    };
    el.onchange = async function (e) {
      var t = e.target.closest('.fr-tests'); if (!t) return; var l = await A.get('a:frames', []), f = l[+t.dataset.i];
      f.tests = f.tests || {}; f.tests[A.ym(mo.keys[mo.keys.length - 1])] = +t.value || 0; await A.set('a:frames', l); A.refresh();
    };
  }

  async function editFrame(i) {
    var l = await A.get('a:frames', []), f = i == null ? { id: A.uid('f'), pay: {} } : l[i];
    var b = '<div class="a-form">' + FIELDS.map(function (x) { return '<label>' + x[1] + ' <input type="text" data-k="' + x[0] + '" value="' + A.esc(f[x[0]] || '') + '"></label>'; }).join('') +
      '<h4>תשלום</h4>' + PAY.map(function (x) { return '<label>' + x[1] + ' <input type="number" min="0" data-p="' + x[0] + '" value="' + A.esc((f.pay || {})[x[0]] || '') + '"></label>'; }).join('') + '</div>';
    var r = await A.dialog(i == null ? 'מסגרת חדשה' : 'עריכת מסגרת', b, i == null ? [['ביטול', ''], ['הוספה', 'ok']] : [['מחיקה', 'del'], ['ביטול', ''], ['שמירה', 'ok']]);
    if (r.v === 'del') { if (await A.confirm('מחיקת מסגרת', 'למחוק את ״' + (f.name || '') + '״?')) { l.splice(i, 1); await A.set('a:frames', l); A.refresh(); } return; }
    if (r.v !== 'ok') return;
    r.box.querySelectorAll('[data-k]').forEach(function (x) { f[x.dataset.k] = x.value.trim(); });
    f.pay = {}; r.box.querySelectorAll('[data-p]').forEach(function (x) { if (x.value) f.pay[x.dataset.p] = +x.value; });
    if (i == null) l.push(f); await A.set('a:frames', l); A.refresh();
  }

  // ------------------------------------------------------------ פרטים אישיים
  var ME = [['name', 'שם'], ['phone', 'טלפון'], ['address', 'כתובת'], ['contact1', 'איש קשר לחירום'], ['contact1p', 'הטלפון שלו'], ['contact2', 'איש קשר נוסף'], ['contact2p', 'הטלפון שלו'], ['notes', 'הערות חשובות (לא נשלח לשום מקום)']];
  async function renderMe(el) {
    var me = await A.get('a:me', {}), frames = await A.get('a:frames', []);
    el.innerHTML = '<div class="a-head"><h2>פרטים אישיים</h2><div class="a-tools"><button type="button" class="a-btn is-pri" id="me-print">🖨 דף ״היכן אני לומד״</button></div></div>' +
      '<p class="muted">נשמר רק במחשב הזה. משמש לדף להדפסה: היכן לומדים, מקום הישיבה, זמני הסדרים וטלפונים לחירום.</p><div class="a-card a-form" id="me-form">' +
      ME.map(function (x) { return '<label>' + x[1] + ' ' + (x[0] === 'notes' ? '<textarea data-me="notes" rows="2">' + A.esc(me.notes || '') + '</textarea>' : '<input type="text" data-me="' + x[0] + '" value="' + A.esc(me[x[0]] || '') + '">') + '</label>'; }).join('') + '</div>';
    el.querySelector('#me-form').onchange = async function (e) { var t = e.target.closest('[data-me]'); if (!t) return; me[t.dataset.me] = t.value.trim(); await A.set('a:me', me); };
    el.querySelector('#me-print').onclick = function () { sheet(me, frames); };
  }
  function sheet(me, frames) {
    var rows = SD.list().map(function (s) { var f = frames.filter(function (x) { return x.id === s.frame; })[0];
      return '<tr><td>' + A.esc(s.name) + '</td><td class="ltr">' + A.esc(s.kind === 'flex' ? 'גמיש' : (s.from || '') + '–' + (s.to || '')) + '</td><td>' + A.esc((s.days || []).map(function (d) { return A.DOWS[d]; }).join(' ')) + '</td><td>' + A.esc(f ? f.name + (f.place ? ', ' + f.place : '') + (f.seat ? ' · מקום: ' + f.seat : '') : '') + '</td></tr>'; }).join('');
    var w = document.createElement('div'); w.className = 'me-sheet print-sheet';
    w.innerHTML = '<h1>היכן אני לומד</h1><p class="me-n">' + A.esc(me.name || '') + (me.phone ? ' · ' + A.esc(me.phone) : '') + '</p><table class="a-table"><tr><th>סדר</th><th>שעות</th><th>ימים</th><th>מקום</th></tr>' + rows + '</table>' +
      '<h2>לחירום</h2><p>' + A.esc([me.contact1, me.contact1p].filter(Boolean).join(' — ')) + '<br>' + A.esc([me.contact2, me.contact2p].filter(Boolean).join(' — ')) + '</p>' + (me.notes ? '<p>' + A.esc(me.notes) + '</p>' : '') +
      '<p class="a-print-foot">' + A.esc(A.foot()) + '</p>';
    document.body.appendChild(w); document.body.classList.add('is-sheet'); window.print();
    setTimeout(function () { document.body.classList.remove('is-sheet'); w.remove(); }, 800);
  }

  A.page({ id: 'frames', title: 'מסגרות', icon: 'building', render: render });
  A.page({ id: 'me', title: 'פרטים אישיים', icon: 'person', render: renderMe });
  return { calc: calc };
})();
