/* אברך — חיבור לתוסף ״לשקוד״ (app.lishkod.otzaria): פתיחת לימוד מסוים, ומסירת סימונים לשני הכיוונים דרך plugin.openOther.
   אוצריא לא מאפשרת לתוסף לקרוא נתונים של תוסף אחר, ולכן אין סנכרון ברקע: הסימונים עוברים כשפותחים.
   goals[].lk = מזהה הלימוד בלשקוד. a:lk = { 'YYYY-MM-DD': { <לימוד>: כותרת } } */
'use strict';

var LK = (function () {
  var ID = 'app.lishkod.otzaria', STORE = '6acd7058b9775d9e1a5ce96d', S = [['daf', 'דף יומי'], ['mishnah', 'משנה יומית'], ['rambam', 'רמב״ם יומי'], ['tanakh', 'נ״ך יומי'], ['parasha', 'פרשת השבוע'], ['tehillim', 'תהלים יומי'], ['tanya', 'תניא יומי'], ['hayomyom', 'היום יום']];
  function known(s) { return S.some(function (x) { return x[0] === s; }); }
  function guess(t) { t = String(t || '').replace(/["״׳']/g, ''); var R = [['daf', /דף ה?יומי/], ['mishnah', /משנה|משניות/], ['rambam', /רמבם/], ['tanakh', /נך|תנך/], ['parasha', /פרש|שניים מקרא|שמות/], ['tehillim', /תה(?:י)?לים/], ['tanya', /תניא/], ['hayomyom', /היום יום/]]; var h = R.filter(function (r) { return r[1].test(t); })[0]; return h ? h[0] : ''; }
  function goals() { return (A.peek('a:conf') || {}).goals || []; }
  function opts(v) { return '<option value="">בלי חיבור</option>' + S.map(function (x) { return '<option value="' + x[0] + '"' + (v === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join(''); }
  function param(open, k) { var d = SD.day(k).g || {}, done = {}; goals().forEach(function (g) { if (g.lk) done[g.lk] = !!d[g.id]; }); return { v: 1, from: 'com.otzaria.kollel-tracker', open: open || undefined, date: k, done: done }; }
  function open(lk) { return AW.openPlug(ID, STORE, param(lk, A.today())); }
  function title(lk, k) { return ((A.peek('a:lk') || {})[k] || {})[lk] || ''; }
  // מה שלשקוד מסר בפתיחה. מקבלים רק תאריך תקין, לימודים מוכרים וערכי כן/לא
  async function take(p) {
    if (!p || p.v !== 1 || !/^\d{4}-\d\d-\d\d$/.test(p.date) || isNaN(A.num(p.date)) || p.date > A.today()) return 0; var c = await A.get('a:conf', {}), gs = c.goals = c.goals || [], D = p.done || {}, T = p.title || {}, n = 0;
    var miss = Object.keys(D).filter(function (s) { return known(s) && D[s] === true && !gs.some(function (g) { return g.lk === s; }); });
    if (miss.length && await A.confirm('סימונים מלשקוד', 'להוסיף ללימוד היומי באברך: ' + miss.map(function (s) { return S.filter(function (x) { return x[0] === s; })[0][1]; }).join(', ') + '?')) { miss.forEach(function (s) { var g = gs.filter(function (q) { return !q.lk && guess(q.text) === s; })[0]; if (g) g.lk = s; else gs.push({ id: A.uid('g'), text: S.filter(function (x) { return x[0] === s; })[0][1], lk: s }); }); await A.set('a:conf', c); }
    await SD.load([p.date]); await SD.edit(p.date, function (o) { o.g = o.g || {}; gs.forEach(function (g) { if (!g.lk || typeof D[g.lk] !== 'boolean') return; if (!!o.g[g.id] !== D[g.lk]) n++; if (D[g.lk]) o.g[g.id] = 1; else delete o.g[g.id]; }); });
    var l = (await A.get('a:lk', {})) || {}, t = {}; Object.keys(T).forEach(function (s) { if (known(s) && typeof T[s] === 'string') t[s] = T[s].slice(0, 80); }); if (Object.keys(t).length) { l[p.date] = t; Object.keys(l).sort().slice(0, -30).forEach(function (k) { delete l[k]; }); await A.set('a:lk', l); }
    A.toast(n ? n + ' סימונים התעדכנו מלשקוד' : 'הסימונים כבר מעודכנים', 'ok'); return n;
  }
  return { open: open, opts: opts, guess: guess, title: title, take: take, param: param };
})();
