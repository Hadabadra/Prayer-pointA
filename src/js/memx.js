/* אברך — הזיכרון של הלימוד, החלק בלי תצוגה: אוסף את כל מה שהלומד כתב, הקליט ותמלל, ומשייך למקום בספר. נטען גם ברקע.
   פריט: { t: 'done' | 'foc' | 'rec' | 'les' | 'call' | 'plan', id, k: יום, n: כותרת, x: טקסט, l: [{ t: שניות או null, x }], refs: [{ b, r, i }] }
   ההפניה (ref) — ראו books.js. x:memhere = המקום שפתוח עכשיו בקורא כבר נלמד; לפיו אוצריא מציגה את הכפתור ״למדתם כאן״. */
'use strict';

var MX = (function () {
  var END = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' }, memo = null, at = 0;
  function norm(s) { return String(s || '').replace(/[\u0591-\u05C7]/g, '').replace(/[״׳"'`]/g, '').replace(/[ךםןףץ]/g, function (c) { return END[c]; }).replace(/[^א-תa-zA-Z0-9]+/g, ' ').toLowerCase().trim(); }
  // ״דף כג.״ ו״דף כג:״ הם עמוד א ועמוד ב
  function amud(s) { return String(s || '').replace(/(דף\s+[א-ת"'״׳]{1,6})\s*\.(?=\s|,|$)/g, '$1 עא').replace(/(דף\s+[א-ת"'״׳]{1,6})\s*:(?=\s|,|$)/g, '$1 עב'); }
  function book(x) { return norm(x.b); }
  function place(x) { var b = book(x), r = norm(amud(x.r)); return r.indexOf(b + ' ') === 0 ? r.slice(b.length + 1) : r === b ? '' : r; }
  function same(a, c) { if (!a || !c || a.f || c.f || book(a) !== book(c)) return false; var p = place(a), q = place(c); if (p && q) { if (p === q) return true; var s = p.length < q.length ? p : q, l = s === p ? q : p; return s.split(' ').length > 1 && l.indexOf(s + ' ') === 0; } return !!(a.i && a.i === c.i); }
  function books(l) { return (l || []).filter(function (x) { return x && x.b; }); }

  async function items() {
    var o = [], ks = await A.keys(), foc = (await A.get('a:foc', [])) || [], evs = (await A.get('a:events', [])) || [], ft = {};
    foc.forEach(function (f, i) { var x = [f.what, f.s].filter(Boolean).join(': '); if (f.s) (ft[f.k] = ft[f.k] || []).push(x); if (f.s || f.ref) o.push({ t: 'foc', id: f.k + '|' + f.t + '|' + i, k: f.k, n: f.what || '', x: f.s || '', m: f.m, refs: books([f.ref]) }); });
    var ds = ks.filter(function (k) { return /^a:d:/.test(k); }).sort();
    for (var i = 0; i < ds.length; i++) { var mo = (await A.get(ds[i], {})) || {}; Object.keys(mo).forEach(function (k) { var d = mo[k] || {}, w = d.w || {}, wr = d.wr || {}; Object.keys(Object.assign({}, w, wr)).forEach(function (s) { var x = w[s] || ''; if (s === '*') (ft[k] || []).forEach(function (f) { x = x.replace(f, ''); }); x = x.trim(); var r = books(wr[s]); if (x || r.length) o.push({ t: 'done', id: k + '|' + s, sid: s, k: k, n: '', x: x, refs: r }); }); }); }
    ((await A.get('a:rec', [])) || []).forEach(function (r) { var ev = r.ev && evs.filter(function (e) { return e.id === r.ev; })[0]; o.push({ t: 'rec', id: r.id, k: r.k, n: r.who || '', x: r.tl ? '' : r.tx || '', l: r.tl || null, sec: r.sec, file: r.file, refs: books([r.ref || ev && ev.ref]) }); });
    ((await A.get('a:les', [])) || []).forEach(function (s) { o.push({ t: 'les', id: s.id, k: s.k, n: s.n + (s.by ? ', ' + s.by : ''), x: '', l: (s.notes || []).map(function (q) { return { t: q.t === '' ? null : q.t, x: q.x, nt: 1 }; }).concat(s.tx || []), sec: s.sec, refs: books([s.ref]) }); });
    for (var h = 0; h < ks.length; h++) if (/^a:ch:/.test(ks[h])) { var q = await A.get(ks[h]); if (q && q.id) o.push({ t: 'ch', id: q.id, k: q.k, n: q.t || '', x: q.x || '', by: q.fr ? q.by : '', refs: books(q.refs) }); }
    var c = (await A.get('x:cont', {})) || {}; Object.keys(c.nts || {}).forEach(function (p) { (c.nts[p] || []).forEach(function (q, i) { o.push({ t: 'call', id: p + '|' + i, k: q.k, n: q.w || p, x: q.x, refs: [] }); }); });
    return o.sort(function (a, b) { return a.k < b.k ? 1 : a.k > b.k ? -1 : 0; });
  }
  // הפריטים של מקום אחד בספר
  function here(l, ref) { return l.filter(function (x) { return x.refs.some(function (r) { return same(r, ref); }); }); }
  // לרקע: רק ההפניות, ולא יותר מפעם בשלוש דקות
  async function learned(ref) { if (!memo || Date.now() - at > 18e4) { A.fresh(); await A.get('a:conf', {}); memo = []; (await items()).forEach(function (x) { memo = memo.concat(x.refs); }); at = Date.now(); } return memo.some(function (r) { return same(r, ref); }); }
  return { norm: norm, place: place, book: book, same: same, items: items, here: here, learned: learned };
})();
