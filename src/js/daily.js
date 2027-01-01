/* אברך — הלימוד היומי באוצריא עצמה (#221, #222): פתיחת הדף היומי, או ספר שנבחר עם קצב, והקטע של היום.
   goals[].bk = { b: ספר, u: [[כותרת, אינדקס]], at: יחידה ראשונה, n: יחידות ליום, from: יום }. ההתקדמות לפי הימים שסומנו, ולכן יום שהוחמץ לא מדולג.
   או bk.sch: ספר שחולק לימים לפי תאריכים (divide.js). */
'use strict';

var DY = (function () {
  // הדף היומי: מחזור י״ד התחיל ב-5/1/2020. [מסכת, הדף האחרון]
  var M = [['ברכות', 64], ['שבת', 157], ['עירובין', 105], ['פסחים', 121], ['שקלים', 22], ['יומא', 88], ['סוכה', 56], ['ביצה', 40], ['ראש השנה', 35], ['תענית', 31], ['מגילה', 32], ['מועד קטן', 29], ['חגיגה', 27], ['יבמות', 122], ['כתובות', 112], ['נדרים', 91], ['נזיר', 66], ['סוטה', 49], ['גיטין', 90], ['קידושין', 82], ['בבא קמא', 119], ['בבא מציעא', 119], ['בבא בתרא', 176], ['סנהדרין', 113], ['מכות', 24], ['שבועות', 49], ['עבודה זרה', 76], ['הוריות', 14], ['זבחים', 120], ['מנחות', 110], ['חולין', 142], ['בכורות', 61], ['ערכין', 34], ['תמורה', 34], ['כריתות', 28], ['מעילה', 22], ['קינים', 25], ['תמיד', 33], ['מידות', 37], ['נידה', 73]], CYC = 0;
  M.forEach(function (x, i) { var first = i === 36 ? 23 : i === 37 ? 26 : i === 38 ? 34 : 2; x[2] = first; CYC += x[1] - first + 1; });
  function daf(k) { var n = (A.num(k) - A.num('2020-01-05')) % CYC; if (n < 0) n += CYC; for (var i = 0; i < M.length; i++) { var c = M[i][1] - M[i][2] + 1; if (n < c) return { m: M[i][0], d: M[i][2] + n }; n -= c; } return null; }
  function dafText(k) { var x = daf(k); return x ? x.m + ' דף ' + A.gem(x.d) : ''; }

  function count(g, k) { var n = 0; A.range(g.bk.from, A.add(k, -1)).forEach(function (d) { if ((SD.day(d).g || {})[g.id]) n++; }); return n; }
  function part(g, k) { var b = g.bk; if (b && b.sch) { var e = DV.entry(g, k), l = b.sch[b.sch.length - 1]; if (e) return { i: e[1], t: e[3] }; if (k > l[0]) return { end: true, i: l[1] }; var nx = DV.next(g, k); return { none: true, i: nx[1], t: 'הבא ביום ' + A.DOW[A.wd(nx[0])] + ', ' + A.heb(nx[0]) + ': ' + nx[3] }; } if (!b || !b.u) return null; var a = b.at + Math.max(0, count(g, k)) * b.n, z = Math.min(b.u.length, a + b.n); return a >= b.u.length ? { end: true } : { i: b.u[Math.floor(a)][1], t: b.u[Math.floor(a)][0] + (Math.ceil(z) - 1 > Math.floor(a) ? ' עד ' + b.u[Math.ceil(z) - 1][0] : ''), left: b.u.length - a }; }
  function text(g, k) { if (g.bk) { var p = part(g, k); return p.end ? BF.name(g.bk.b) + ': הסתיים' : g.bk.sch ? (p.none ? 'אין לימוד בחלוקה. ' : '') + p.t : BF.name(g.bk.b) + ', ' + p.t; } return g.lk === 'daf' || /דף ה?יומי/.test(g.text) && !/ירושלמי/.test(g.text) ? dafText(k) : ''; }
  async function load(gs) { for (var i = 0; i < gs.length; i++) if (gs[i].bk && A.num(A.today()) - A.num(gs[i].bk.from) < 1500) await SD.load(A.range(gs[i].bk.from, LK.day())); }
  function can(g) { return !!(g.bk || text(g, LK.day())); }
  async function open(g) {
    if (!FL.can()) return A.toast('פתיחת ספר אפשרית רק בתוך אוצריא', 'error'); await LK.sync(); var t = LK.day(); if (g.bk && BF.is(g.bk.b)) return BF.show(g); if (g.bk) { var p = part(g, t); return BK.open({ b: g.bk.b, i: p.end ? 0 : p.i }); }
    var d = daf(t); return OT.run({ op: 'book', q: d.m + ' דף ' + strip(A.gem(d.d)) });
  }
  function strip(s) { return s.replace(/[׳״]/g, ''); }

  // בחירת ספר וקצב לקביעות. מחזיר bk, או undefined כשבוטל
  async function choose(g) {
    var b = await BK.pick(); if (!b || !b.b) return undefined; var r = await A.raw('library.getBookToc', { bookId: b.b }), L = r.ok && Array.isArray(r.data) ? r.data.map(function (x) { return [String(x.text || '').replace(/<[^>]+>/g, '').trim(), x.index, x.level || 1]; }).filter(function (x) { return x[0]; }) : [];
    if (L.length < 2) { A.toast('באוצריא אין לספר הזה תוכן עניינים, ולכן אי אפשר לחלק אותו לימים. הספר ייפתח מהתחלה', ''); return { b: b.b, u: [[b.b, 0]], at: 0, n: 1, from: A.today() }; }
    var lv = {}; L.forEach(function (x) { lv[x[2]] = (lv[x[2]] || 0) + 1; }); var ks = Object.keys(lv).filter(function (k) { return lv[k] > 1; }), best = ks.sort(function (a, c) { return lv[c] - lv[a]; })[0] || Object.keys(lv)[0], U = function (k) { return L.filter(function (x) { return x[2] === +k; }); };
    var at = Math.max(0, U(best).map(function (x) { return x[1]; }).filter(function (i) { return i <= (b.i || 0); }).length - 1);
    var q = await A.dialog('הלימוד היומי ב' + b.b, '<div class="a-form"><label>החלוקה לפי <select id="dy-l">' + ks.map(function (k) { return '<option value="' + k + '"' + (k === best ? ' selected' : '') + '>' + A.esc(U(k)[0][0]) + ', ' + A.esc(U(k)[1][0]) + '… (' + lv[k] + ')</option>'; }).join('') + '</select></label><label>מתחילים מ־ <select id="dy-a"></select></label><label>כמה בכל יום <input type="number" id="dy-n" min="1" max="200" value="1"></label><p class="muted" id="dy-s"></p><p class="muted">ההתקדמות לפי הימים שסומנו: יום שהוחמץ ממתין, ולא מדולג.</p></div>', [['ביטול', ''], ['אישור', 'ok']], function (x) {
      var l = x.querySelector('#dy-l'), a = x.querySelector('#dy-a'), n = x.querySelector('#dy-n'), fill = function (v) { a.innerHTML = U(l.value).map(function (u, i) { return '<option value="' + i + '"' + (i === v ? ' selected' : '') + '>' + A.esc(u[0]) + '</option>'; }).join(''); sum(); }, sum = function () { var c = U(l.value).length - (+a.value || 0), d = Math.ceil(c / Math.max(1, +n.value || 1)); x.querySelector('#dy-s').textContent = 'סיום אחרי ' + d + ' ימי לימוד'; };
      l.addEventListener('change', function () { fill(0); }); a.addEventListener('change', sum); n.addEventListener('input', sum); fill(at); });
    if (q.v !== 'ok') return undefined; return { b: b.b, u: U(q.box.querySelector('#dy-l').value).map(function (x) { return [x[0], x[1]]; }), at: +q.box.querySelector('#dy-a').value || 0, n: Math.max(1, +q.box.querySelector('#dy-n').value || 1), from: A.today() };
  }
  // ייצוא של קביעות לפי קצב: כאילו לומדים בכל יום חול מהיום והלאה
  async function expDaily(g) {
    await load([g]); if (g.bk && g.bk.sch) return DV.show(g); if (!g.bk || !g.bk.u) return A.toast('אין לקביעות הזאת ספר וקצב. בוחרים אותם ב״עריכה״', ''); var b = g.bk, a = b.at + Math.max(0, count(g, LK.day())) * b.n, k = LK.day(), rows = []; for (var i = 0; i < 2200 && a < b.u.length; i++, k = A.add(k, 1)) { if (A.wd(k) === 6) continue; var z = Math.min(b.u.length, a + b.n); rows.push([A.DOWS[A.wd(k)] + ' ' + A.heb(k, true), A.greg(k), b.u[Math.floor(a)][0] + (Math.ceil(z) - 1 > Math.floor(a) ? ' עד ' + b.u[Math.ceil(z) - 1][0] : '')]); a = z; }
    var n = BF.name(b.b), T = { t: 'לוח הלימוד', h: ['תאריך', 'לועזי', 'מה לומדים'], r: rows }, f = 'אברך - ' + n + ' - לוח לימוד', r = await A.dialog('ייצוא הלוח: ' + n, '<p>' + PL.cnt(rows.length, 'יום לימוד אחד', 'ימי לימוד') + ', מהיום ועד ' + A.esc(rows.length ? rows[rows.length - 1][0] : '') + ', בלי שבתות.</p>', [['סגירה', ''], ['הדפסה או PDF', 'print'], ['אקסל', 'xlsx'], ['Word', 'docx']]); if (!r.v) return;
    if (r.v === 'docx') return EX.save(f + '.docx', EX.docx(n + ', לוח לימוד', '', [T])); if (r.v === 'print') return EX.output('print', f, '<h1>' + A.esc(n) + ', לוח לימוד</h1>' + EX.tblHtml(T)); return EX.save(f + '.xlsx', EX.xlsx([{ name: 'לוח', freeze: 2, heads: [1], widths: [24, 13, 50], rows: [EX.plain(n + ', לוח לימוד'), T.h].concat(T.r, [[]], EX.credit()) }]));
  }
  return { expDaily: expDaily, daf: daf, dafText: dafText, part: part, text: text, open: open, can: can, choose: choose, load: load, CYC: CYC, M: M };
})();
