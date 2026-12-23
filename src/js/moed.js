/* אברך — חגים, צומות ובין הזמנים, מחושבים מהתאריך העברי (בלי רשת ובלי אוצריא).
   a:conf.hd = { on, yt:'shabbat'|'none'|'regular', erev:'fri'|'none'|'regular', chm:'regular'|'none', gola }
   a:conf.bz = { on, nis:{on,f,t}, tish:{…}, av:{…}, ex:[{n,f,t}] }   f,t — ימים בחודש; ב-ex — תאריכים
   משפיע על הסדרים הקבועים ועל היעד לפי יום בשבוע. טבלת מקבלי עול תורה אינה משתמשת בזה: יש לה כללים משלה. */
'use strict';

var HD = (function () {
  var BZ = [['tish', 'תשרי', 11, 30], ['nis', 'ניסן', 1, 30], ['av', 'אב', 10, 30]];
  function conf() { return A.peek('a:conf') || {}; }
  function cfg() { return Object.assign({ on: true, yt: 'shabbat', erev: 'fri', chm: 'regular', gola: false }, conf().hd); }
  function bz() { var b = conf().bz || {}, o = { on: b.on !== false, ex: b.ex || [] }; BZ.forEach(function (x) { o[x[0]] = Object.assign({ on: true, f: x[2], t: x[3] }, b[x[0]]); }); return o; }
  function mon(k) { var m = A.hebParts(k).m; return /^אדר א/.test(m) ? 'אדר א׳' : /^אדר/.test(m) ? 'אדר' : /^חש/.test(m) ? 'חשוון' : /^סי/.test(m) ? 'סיוון' : m; }
  // { n: שם, t: 'yt' יום טוב | 'erev' ערב חג | 'chm' חול המועד | '' יום מצוין בלבד }
  function info(k) {
    var d = A.hebParts(k).d, m = mon(k), w = A.wd(k), g = cfg().gola, r = function (n, t) { return { n: n, t: t || '' }; };
    if (m === 'תשרי') {
      if (d < 3) return r('ראש השנה', 'yt'); if ((d === 3 && w !== 6) || (d === 4 && w === 0)) return r('צום גדליה');
      if (d === 9) return r('ערב יום כיפור', 'erev'); if (d === 10) return r('יום כיפור', 'yt'); if (d === 14) return r('ערב סוכות', 'erev');
      if (d === 15 || (g && d === 16)) return r('סוכות', 'yt'); if (d > 15 && d < 21) return r('חול המועד סוכות', 'chm'); if (d === 21) return r('הושענא רבה', 'erev');
      if (d === 22) return r(g ? 'שמיני עצרת' : 'שמחת תורה', 'yt'); if (g && d === 23) return r('שמחת תורה', 'yt');
    } else if (m === 'ניסן') {
      if (d === 14) return r('ערב פסח', 'erev'); if (d === 15 || (g && d === 16)) return r('פסח', 'yt'); if (d > 15 && d < 20) return r('חול המועד פסח', 'chm');
      if (d === 20) return r('ערב שביעי של פסח', 'erev'); if (d === 21) return r('שביעי של פסח', 'yt'); if (g && d === 22) return r('אחרון של פסח', 'yt');
    } else if (m === 'סיוון') { if (d === 5) return r('ערב שבועות', 'erev'); if (d === 6 || (g && d === 7)) return r('שבועות', 'yt'); }
    else if (m === 'אלול') { if (d === 29) return r('ערב ראש השנה', 'erev'); }
    else if (m === 'כסלו') { if (d > 24) return r('חנוכה'); }
    else if (m === 'טבת') { var c = A.hebParts(A.add(k, -d)).d; if (d <= 32 - c) return r('חנוכה'); if (d === 10) return r('עשרה בטבת'); }
    else if (m === 'שבט') { if (d === 15) return r('ט״ו בשבט'); }
    else if (m === 'אדר') { if ((d === 13 && w !== 6) || (d === 11 && w === 4)) return r('תענית אסתר'); if (d === 14) return r('פורים'); if (d === 15) return r('שושן פורים'); }
    else if (m === 'אייר') { if (d === 18) return r('ל״ג בעומר'); }
    else if (m === 'תמוז') { if ((d === 17 && w !== 6) || (d === 18 && w === 0)) return r('י״ז בתמוז'); }
    else if (m === 'אב') { if ((d === 9 && w !== 6) || (d === 10 && w === 0)) return r('תשעה באב'); }
    if (d === 1 || d === 30) return r('ראש חודש');
    return null;
  }
  // תקופת בין הזמנים שהיום נמצא בה, או ''
  function off(k) {
    var b = bz(), h = cfg(), x = info(k), d, m, i; if (h.on && x && h[x.t] === 'none') return 'hd';
    for (i = 0; i < b.ex.length; i++) if (k >= b.ex[i].f && k <= b.ex[i].t) return 'bz';
    if (!b.on) return ''; d = A.hebParts(k).d; m = mon(k);
    for (i = 0; i < BZ.length; i++) { var p = b[BZ[i][0]]; if (BZ[i][1] !== m || !p.on) continue; if (d < p.f || d > p.t) return ''; return BZ[i][0] === 'av' && x && x.n === 'תשעה באב' ? '' : 'bz'; }
    return '';
  }
  // היום בשבוע לעניין הסדרים: חג כשבת, ערב חג כשישי
  function wd(k) { var w = A.wd(k), h = cfg(), x = h.on && w < 6 ? info(k) : null; return !x ? w : x.t === 'yt' && h.yt === 'shabbat' ? 6 : x.t === 'erev' && h.erev === 'fri' ? 5 : w; }
  function label(k) { var x = cfg().on ? info(k) : null, z = off(k) === 'bz', e = bz().ex.filter(function (p) { return k >= p.f && k <= p.t; })[0]; return [x && x.n, z ? (e && e.n) || 'בין הזמנים' : ''].filter(Boolean).join(' · '); }
  return { BZ: BZ, cfg: cfg, bz: bz, info: info, off: off, wd: wd, label: label };
})();
