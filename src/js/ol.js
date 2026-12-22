/* אברך — עמוד ״מקבלי עול תורה״: טבלת החודש לפי כללי החבורה, הורדת האקסל, הכללים, דיווח ומייל. אינו עמוד רשמי של החבורה. */
'use strict';

var OL = (function () {
  var MAIL = 'a0527135590@gmail.com', REPORT = 'https://www.matara.pro/nedarimplus/online/?mosad=7006676', anchor = null;
  function conf() { return A.peek('a:conf') || {}; }
  function cfg() { var c = conf(), o = c.ol || {}; return { q: o.q || (c.yt === 'h10' ? 10 : 9), on: !!o.on, rem: o.rem !== false }; }
  async function save(p) { var c = await A.get('a:conf', {}); c.ol = Object.assign({}, c.ol, p); await A.set('a:conf', c); }
  function h2(x) { return A.dur(x * 60); }
  function td(v) { if (v == null || v === '') return ''; if (typeof v !== 'object') return A.esc(v); if (v.blank) return ''; if (v.d != null) return A.dur(v.d); if (v.i) return v.x === '' ? '' : String(v.x); if (v.x != null) return v.x === '' ? '' : h2(v.x); return A.esc(v.v || ''); }
  function sheetHtml(s) {
    var r = s.rows.slice(3), n = r.findIndex(function (x) { return !x.length; }); if (n >= 0) r = r.slice(0, n);
    return '<div class="a-tablewrap"><table class="a-table ol-t"><thead><tr>' + s.rows[2].map(function (x) { return '<th>' + A.esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + r.map(function (x, i) { var sum = s.heads.indexOf(i + 3) >= 0, m = x[0] === 'מצב החודש'; return '<tr class="' + (sum ? 'is-sum' : '') + '">' + (m ? '<td>' + A.esc(x[0]) + '</td><td colspan="11">' + td(x[1]) + '</td>' : x.map(function (v, c) { return '<td>' + (c === 10 && typeof v === 'number' ? h2(v) : td(v)) + '</td>'; }).join('')) + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  async function render(el) {
    anchor = anchor || A.today(); var o = cfg(), mo = A.month(anchor), me = await A.get('a:me', {}), fr = await A.get('a:frames', []); await PL.loadAll(A.range(A.add(mo.keys[0], -8), A.add(mo.keys[mo.keys.length - 1], 7)));
    var s = EX.hRows(mo.keys, { quota: o.q, label: mo.label, name: me.name, phone: me.phone, title: (fr[0] || {}).name }), tot = s.rows.filter(function (r) { return r[0] === 'סך הכל לחודש'; })[0], st = s.rows.filter(function (r) { return r[0] === 'מצב החודש'; })[0];
    var t = A.today(), wk = A.range(A.add(t, -A.wd(t)), t), wm = 0; await PL.loadAll(wk); wk.forEach(function (k) { wm += EX.hSum(k); }); var need = o.q * 6 * 60;
    el.innerHTML = '<div class="a-head"><h2><img class="ol-logo" src="icon/ol.png" alt="">מקבלי עול תורה</h2><div class="a-tools"><span class="a-seg" id="ol-q"><button type="button" data-q="9" class="' + (o.q === 9 ? 'is-on' : '') + '">ט׳ שעות</button><button type="button" data-q="10" class="' + (o.q === 10 ? 'is-on' : '') + '">י׳ שעות</button></span><button type="button" class="a-btn is-i" data-ol="prev" title="חודש קודם">›</button><b class="a-mlabel">' + A.esc(mo.label) + '</b><button type="button" class="a-btn is-i" data-ol="next" title="חודש הבא">‹</button></div></div>' +
      '<div class="sd-sums"><div class="sd-sum"><b>' + td(tot[8]) + '</b><span>שעות החודש</span></div><div class="sd-sum"><b>' + A.dur(wm) + ' / ' + A.dur(need) + '</b><span>השבוע, מתוך המכסה</span></div><div class="sd-sum' + (tot[11].x > 2 ? ' is-abs' : '') + '"><b>' + tot[11].x + '</b><span>חיסורי ימים' + (st && st[1].v ? '<br>' + A.esc(st[1].v) : '') + '</span></div><div class="sd-sum"><b>' + A.esc(tot[9].v) + '</b><span>ימים עם מוסר</span></div></div>' +
      '<div class="ol-acts"><button type="button" class="a-btn is-pri" data-ol="xl" id="ol-xl">' + IC('exp') + 'הורדת האקסל של ' + A.esc(mo.label) + '</button><button type="button" class="a-btn" data-ol="empty">טבלה ריקה למילוי</button><button type="button" class="a-btn" data-ol="year">כל השנה</button><button type="button" class="a-btn" data-ol="rules" id="ol-rules">הכללים</button><button type="button" class="a-btn" data-ol="rep" id="ol-rep">דיווח השעות בנדרים פלוס</button><button type="button" class="a-btn" data-ol="mail" id="ol-mail">' + IC('mail') + 'מייל לחבורה</button></div>' +
      '<label class="ol-rem"><input type="checkbox" class="sw" id="ol-rem"' + (o.on && o.rem ? ' checked' : '') + '> תזכורת בסוף כל חודש לדווח, ועוד אחת לפני ה׳ בחודש</label>' + sheetHtml(s) +
      '<p class="muted ol-note">הטבלה נבנית מהרישומים ב״שמירת סדרים״. החישוב לפי דפי החבורה, והדף החודשי שלהם הוא הקובע. העמוד נבנה עבור לומדי החבורה ואינו פרסום רשמי שלה.</p>';
    el.onclick = async function (e) {
      var q = e.target.closest('[data-q]'); if (q) { await save({ q: +q.dataset.q, on: true }); return A.refresh(); }
      var b = e.target.closest('[data-ol]'); if (!b) return; var a = b.dataset.ol, f = { q: o.q, month: mo.keys[0], name: me.name, phone: me.phone, title: (fr[0] || {}).name };
      if (a === 'prev' || a === 'next') { anchor = mo[a]; return A.refresh(); }
      if (a === 'xl') return EX.hFile(f); if (a === 'empty') return EX.hFile(Object.assign(f, { blank: true })); if (a === 'year') return EX.hFile(Object.assign(f, { year: true }));
      if (a === 'rules') return rules(mo.keys[0]); if (a === 'rep') return A.openUrl(REPORT); if (a === 'mail') return mail(mo, td(tot[8]), tot[11].x, me);
    };
    el.onchange = async function (e) { if (e.target.id === 'ol-rem') { await save({ on: true, rem: e.target.checked }); A.toast('נשמר', 'ok'); } };
  }
  function rules(k) { var s = EX.hRules(k); return A.dialog('הכללים', '<div class="ol-rules selectable">' + s.rows.slice(1).map(function (r, i) { return !r.length || (r.link || r.credit) ? '' : s.heads.indexOf(i + 1) >= 0 ? '<h4>' + A.esc(r[0] ? r[0] + ' · ' : '') + A.esc(r[1]) + '</h4>' : '<p>' + (r[0] ? '<b>' + A.esc(r[0]) + '</b> ' : '') + A.esc(r[1]) + '</p>'; }).join('') + '</div>', [['סגירה', '']]); }
  function mail(mo, h, d, me) { return XT.compose({ to: MAIL, title: 'מייל לחבורת מקבלי עול תורה', subject: 'שעות הלימוד — ' + mo.label + (me.name ? ' — ' + me.name : ''), body: 'לכבוד חבורת מקבלי עול תורה,\n\nשעות הלימוד שלי בחודש ' + mo.label + ' (מסלול ' + A.gem(cfg().q) + ' שעות): ' + h + '\nחיסורי ימים: ' + d + '\n\n' + (me.name || '') + (me.phone ? '\nטלפון: ' + me.phone : '') + '\n', note: 'כדי לצרף את הטבלה: מורידים את האקסל בכפתור שבעמוד, וגוררים אותו להודעה שנפתחת.' }); }
  A.page({ id: 'ol', title: 'מקבלי עול תורה', render: render });
  return { cfg: cfg };
})();
