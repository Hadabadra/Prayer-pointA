/* אברך — ״מה למדתי״: מה נלמד בכל סדר, בקצרה. נשמר ביום עצמו: a:d:YYYY-MM → יום.w = { <סדר>: טקסט, '*': כללי }, יום.wr = { <סדר>: [הפניות, ראו books.js] } */
'use strict';

var DN = (function () {
  var cur = null, R = {};
  function name(id) { return id === '*' ? 'כללי' : (SD.byId(id) || { name: 'סדר שנמחק' }).name; }
  // הרישומים של יום: [[מזהה, טקסט]], לפי סדר הסדרים. sids — רק הסדרים האלה
  function of(k, sids) { var w = SD.day(k).w || {}, wr = SD.day(k).wr || {}, ord = SD.list().map(function (s) { return s.id; }).concat('*'), ps = function (i) { var n = ord.indexOf(i); return n < 0 ? 99 : n; }; return Object.keys(Object.assign({}, wr, w)).filter(function (i) { return (w[i] || (wr[i] || []).length) && (!sids || sids.indexOf(i) >= 0); }).sort(function (a, b) { return ps(a) - ps(b); }).map(function (i) { return [i, w[i] || '', wr[i] || []]; }); }
  function chips(k, id, l, ed) { return l.map(function (x, i) { var d = ' data-k="' + k + '" data-id="' + id + '" data-i="' + i + '"'; return '<span class="dn-c"><button type="button" class="a-link" data-dr="open"' + d + ' title="' + (x.f ? 'פתיחת הקובץ' : 'פתיחה באוצריא') + '">' + IC(x.f ? 'file' : 'daily') + A.esc(BK.name(x)) + '</button>' + (x.f ? '' : '<button type="button" class="a-link" data-dr="read"' + d + '>העתקה מהספר</button>') + (ed ? '<button type="button" class="a-link" data-dr="del"' + d + ' title="הסרת הקישור">' + IC('x') + '</button>' : '') + '</span>'; }).join(''); }
  function rows(keys) {
    var l = keys.filter(function (k) { return of(k).length; }).reverse(); if (!l.length) return '<div class="a-card a-empty">עוד לא נכתב כלום בטווח הזה.</div>';
    return '<div class="a-tablewrap"><table class="a-table dn-t"><thead><tr><th>יום</th><th>מה למדתי</th><th></th></tr></thead><tbody>' + l.map(function (k) { return '<tr><td><b>' + A.DOWS[A.wd(k)] + ' ' + A.esc(A.heb(k)) + '</b><br><small class="muted">' + A.greg(k) + '</small></td><td>' + of(k).map(function (x) { return '<p><b>' + A.esc(name(x[0])) + ':</b> ' + A.esc(x[1]).replace(/\n/g, '<br>') + (x[2].length ? '<br>' + chips(k, x[0], x[2]) : '') + '</p>'; }).join('') + '</td><td><button type="button" class="a-link" data-dn="' + k + '">עריכה</button> <button type="button" class="a-link" data-dsh="' + k + '">לשתף כחידוש</button></td></tr>'; }).join('') + '</tbody></table></div>';
  }
  // הוספת הפניה או טקסט לסיכום של היום
  async function put(k, id, ref, text) { await SD.edit(k, function (x) { if (ref) { x.wr = x.wr || {}; var l = x.wr[id] = x.wr[id] || [], n = JSON.stringify(ref); if (!l.some(function (y) { return JSON.stringify(y) === n; })) l.push(ref); } if (text) { x.w = x.w || {}; x.w[id] = (x.w[id] ? x.w[id] + '\n' : '') + text; } }); return A.refresh(); }
  async function link(b) {
    var d = b.dataset, id = d.id; if (d.dr) { var l = (SD.day(d.k).wr || {})[id] || [], x = l[+d.i]; if (d.dr === 'open') return BK.open(x); if (d.dr === 'read') { var t = await BK.read(x, true); if (t) return put(d.k, id, null, t); return; } await SD.edit(d.k, function (q) { q.wr[id].splice(+d.i, 1); if (!q.wr[id].length) delete q.wr[id]; if (!Object.keys(q.wr).length) delete q.wr; }); return A.refresh(); }
    if (d.da === 'cur') { var c = await BK.current(); return c ? put(cur, id, c) : A.toast('לא נמצא ספר פתוח בקורא של אוצריא', 'error'); }
    if (d.da === 'sel') { var s = await BK.selection(); return s ? put(cur, id, s.ref, s.text) : A.toast('לא נמצא טקסט מסומן. מסמנים קטע בספר באוצריא, וחוזרים לכאן', 'error'); }
    if (d.da === 'book') { var p = await BK.pick(); return p && put(cur, id, p); }
    var f = await FL.pick('קובץ הסיכום', ['docx', 'doc', 'pdf', 'txt']); return f && put(cur, id, { f: f });
  }
  async function render(el) {
    cur = cur || A.today(); var mo = PL.rg(R); await SD.load(mo.keys.concat([cur])); var w = SD.day(cur).w || {}, wr = SD.day(cur).wr || {}, ss = SD.on(cur, true), hl = HD.label(cur);
    var box = function (id, l, ph) { var b = function (a, ic, t) { return '<button type="button" class="a-btn is-s" data-da="' + a + '" data-id="' + id + '">' + IC(ic) + t + '</button>'; }; return '<div class="dn-r"><b>' + A.esc(l) + '</b><div><textarea rows="2" maxlength="6000" data-dw="' + id + '" aria-label="' + A.esc(l) + '" placeholder="' + ph + '">' + A.esc(w[id] || '') + '</textarea><div class="dn-b">' + chips(cur, id, wr[id] || [], true) + (FL.can() ? b('cur', 'daily', 'מה שפתוח באוצריא') + b('sel', 'done', 'מה שסימנתי באוצריא') + b('book', 'search', 'בחירת ספר') + b('file', 'file', 'קובץ וורד') : '') + '</div></div></div>'; };
    el.innerHTML = '<div class="a-head"><h2>' + A.esc(A.titleOf('done')) + '</h2></div><section class="a-card" id="dn-day"><div class="dn-h"><button type="button" class="a-btn is-i" data-dd="-1" title="יום קודם">›</button><b>' + A.esc(A.dayTitle(cur)) + '</b><button type="button" class="a-btn is-i" data-dd="1" title="יום הבא">‹</button><button type="button" class="a-btn is-s" data-dd="0">היום</button><input type="date" id="dn-date" value="' + cur + '" title="מעבר ליום">' + (hl ? '<span class="muted">' + A.esc(hl) + '</span>' : '') + '</div>' +
      ss.map(function (s) { return box(s.id, s.name, 'מה למדתי בסדר, בקצרה'); }).join('') + box('*', ss.length ? 'כללי' : 'מה למדתי היום', 'לימוד מחוץ לסדרים, חידוש, מה להמשיך מחר') + '<p class="muted">נשמר מעצמו ביציאה מהשדה.</p></section>' + (await US.html(cur, mo.keys)) +
      '<div class="a-head dn-rg"><h2>מה שנכתב</h2><div class="a-tools">' + mo.html + '<button type="button" class="a-btn" id="dn-word">' + IC('exp') + 'הורדה לוורד</button><button type="button" class="a-btn" id="dn-wo">' + IC('file') + 'פתיחה בוורד לאוצריא</button></div></div><div id="dn-l">' + rows(mo.keys) + '</div>';
    el.onclick = async function (e) {
      if (PL.rgEvent(R, mo, e) || await US.click(e, cur) || await AW.plugClick(e)) return; var c = e.target.closest('[data-dr],[data-da]'); if (c) return link(c); var b = e.target.closest('[data-dd],[data-dn],[data-dsh],#dn-word,#dn-wo'); if (!b) return; if (b.dataset.dsh) { var sk = b.dataset.dsh, sl = of(sk), sr = []; sl.forEach(function (x) { sr = sr.concat(x[2].filter(function (y) { return y.b; })); }); return SH.fromText(sr.length ? BK.name(sr[0]) : 'סיכום, ' + A.heb(sk), sl.map(function (x) { return (sl.length > 1 ? name(x[0]) + ': ' : '') + x[1]; }).join('\n'), sr, sk); }
      if (b.id === 'dn-wo') { if (!mo.keys.some(function (k) { return of(k).length; })) return A.toast('אין מה לפתוח בטווח הזה', 'error'); return BK.word('מה למדתי - ' + A.cleanName(PL.label(mo.keys)) + '.docx', await EX.blob('done', mo.keys, (await A.get('a:me', {})).name)); }
      if (b.id === 'dn-word') { if (!mo.keys.some(function (k) { return of(k).length; })) return A.toast('אין מה להוריד בטווח הזה', 'error'); return EX.run(['done'], mo.keys, 'docx', (await A.get('a:me', {})).name); }
      if (b.dataset.dn) { cur = b.dataset.dn; await A.refresh(); return A.mark('#dn-day'); } var n = +b.dataset.dd; cur = n ? A.add(cur, n) : A.today(); A.refresh();
    };
    el.onchange = async function (e) {
      if (PL.rgEvent(R, mo, e)) return; if (e.target.id === 'dn-date') { if (e.target.value) { cur = e.target.value; A.refresh(); } return; }
      var id = e.target.dataset.dw; if (!id) return; var v = e.target.value.trim();
      await SD.edit(cur, function (x) { x.w = x.w || {}; if (v) x.w[id] = v; else delete x.w[id]; if (!Object.keys(x.w).length) delete x.w; }); el.querySelector('#dn-l').innerHTML = rows(mo.keys);
    };
  }
  A.page({ id: 'done', title: 'מה למדתי', set: ['us', 'cal', 'nd'], exp: ['done'], render: render });
  return { of: of, name: name, show: async function (k) { cur = k; await A.go('done'); return A.mark('#dn-day'); } };
})();
