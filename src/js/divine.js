/* divine.js — הסתרת שמות הקודש בדף ה-PDF (ברכת המזון 2.1.0).
 * הספר מוצג כקובץ PDF מקורי, ולכן אי אפשר להחליף בו טקסט. במקום זה מציירים "מסכה" על הקנבס:
 * מלבן בצבע הנייר שנדגם מהדף, ועליו הכינוי שהמשתמש בחר (כמו בהגדרות התצוגה של אוצריא).
 * המיקום מחושב משכבת הטקסט של ה-PDF (getTextContent) — מקורב, לפי חלוקה יחסית של רוחב השורה.
 * פועל גם בהדפסה/שמירה כ-PDF (אותה פונקציה על קנבס ההדפסה). הקובץ שבתוסף עצמו לא משתנה.
 */
(function (g) {
  'use strict';
  var NQ = '[֑-ׇ]*';
  var HOLY = new RegExp('י' + NQ + 'ה' + NQ + 'ו' + NQ + 'ה' + NQ, 'g');
  var OTHER = new RegExp('(א' + NQ + 'ל' + NQ + 'ו?' + NQ + 'ה' + NQ + '(?=[י֑-ׇ]))|(צ' + NQ + 'ב' + NQ + 'א' + NQ + '(?=ו' + NQ + 'ת))', 'g');
  var SUB = { kufKuf: 'יקוק', hehApostrophe: "ה'", doubleYod: 'יי', daletDalet: 'ידוד' };
  var mode = { holy: 'asIs', other: 'asIs' };

  function plain(s) { return String(s || '').replace(/[֑-ׇ]/g, ''); }
  function otherSub(core) {
    var p = plain(core);
    if (p.indexOf('צבא') === 0) return 'צבק';
    return p.replace(/ה$/, 'ק');               // אלה→אלק, אלוה→אלוק (הסיומת נשארת מהדף)
  }

  /* הגדרה: 'otzaria' (ברירת מחדל) | 'asIs' | אחד ממפתחות SUB */
  async function load(pref) {
    if (pref && pref !== 'otzaria') { mode = { holy: pref, other: pref === 'asIs' ? 'asIs' : 'substitute' }; return mode; }
    try {
      var r = await g.Otzaria.call('app.getDivineNamesDisplay', {});
      var d = (r && r.data) || r || {};
      mode = { holy: d.holyName || 'asIs', other: d.otherNames || 'asIs' };
    } catch (e) { mode = { holy: 'asIs', other: 'asIs' }; }
    return mode;
  }
  function active() { return mode.holy !== 'asIs' || mode.other === 'substitute'; }

  /* צבע הנייר: הנקודה הבהירה ביותר מסביב למילה. דגימה בנקודה אחת נפלה לפעמים על אות סמוכה — ומזה הריבוע השחור */
  function paper(ctx, x, y, w, h, k) {
    var pts = [[x - 3, y + h / 2], [x + w + 3, y + h / 2], [x + w / 2, y - 2], [x + w / 2, y + h + 2], [x - 3, y - 2], [x + w + 3, y + h + 2], [x + w / 4, y - 3], [x + 3 * w / 4, y + h + 3]];
    var best = -1, c = null;
    pts.forEach(function (p) {
      try { var d = ctx.getImageData(Math.max(0, p[0] * k | 0), Math.max(0, p[1] * k | 0), 1, 1).data, s = d[0] + d[1] + d[2]; if (d[3] > 0 && s > best) { best = s; c = d; } } catch (e) { }
    });
    return c && best > 300 ? 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')' : null;
  }
  function darkest(ctx, x, y, w, h, k) {
    try {
      var d = ctx.getImageData(x * k | 0, y * k | 0, Math.max(1, w * k | 0), Math.max(1, h * k | 0)).data, best = 765, c = [0, 0, 0];
      for (var i = 0; i < d.length; i += 16) { var s = d[i] + d[i + 1] + d[i + 2]; if (s < best) { best = s; c = [d[i], d[i + 1], d[i + 2]]; } }
      return 'rgb(' + c.join(',') + ')';
    } catch (e) { return null; }
  }

  /* בניית שורות מגאומטריית הפריטים (3.2.0). ב-PDF הזה מילה אחת נשברת לכמה פריטים, ולא תמיד לפי הסדר:
   * "אֱלֹה" | " " | "ינו" (הסדר בקובץ הפוך), "ל" "ַ" "י" "הוה" (לַיהוה), "יהו" "ה". לכן מסדרים כל שורה לפי המיקום
   * (מימין לשמאל), מוחקים ניקוד וטעמים, ומחברים פריטים צמודים בלי רווח. רווח רק כשיש מרווח אמיתי בדף. */
  var COMB = /[֑-ׇ]/, MAQAF = '־';
  function lines(tc, vp, U) {
    var rows = [];
    tc.items.forEach(function (it) {
      var s = it.str || ''; if (!s.trim() || !it.width) return;
      if (!/[א-ת]/.test(s)) return;
      if (/^\s*א+ו?א+\s*$/.test(s)) return;   // "אאאאואאאא" — תווי מילוי ליישור השורה, לא טקסט
      var t = U.transform(vp.transform, it.transform), fh = Math.hypot(t[2], t[3]) || 10;
      var o = { s: s, x: t[4], w: it.width * vp.scale, base: t[5], fh: fh, ltr: it.dir === 'ltr' };
      var r = null;
      for (var i = 0; i < rows.length; i++) { var q = rows[i]; if (Math.abs(q.base - o.base) < fh * 0.3 && Math.abs(q.fh - fh) < fh * 0.2) { r = q; break; } }
      if (!r) { r = { base: o.base, fh: fh, items: [] }; rows.push(r); }
      r.items.push(o);
    });
    rows.forEach(function (r) {
      r.items.sort(function (a, b) { return (b.x + b.w) - (a.x + a.w); });
      var ch = [], prevLeft = null;
      r.items.forEach(function (o) {
        if (prevLeft !== null && prevLeft - (o.x + o.w) > o.fh * 0.22) ch.push({ c: ' ' });
        var base = [];
        for (var k = 0; k < o.s.length; k++) { var c = o.s.charAt(k); if (!COMB.test(c) || c === MAQAF) base.push(c === MAQAF ? ' ' : c); }
        var n = base.length || 1;
        base.forEach(function (c, k) {
          var a = o.ltr ? o.x + o.w * k / n : o.x + o.w * (1 - (k + 1) / n), b2 = o.ltr ? o.x + o.w * (k + 1) / n : o.x + o.w * (1 - k / n);
          ch.push(c === ' ' ? { c: ' ' } : { c: c, l: a, r: b2 });
        });
        prevLeft = o.x;
      });
      r.ch = ch; r.str = ch.map(function (c) { return c.c; }).join('');
    });
    return rows;
  }
  /* גבול מילה: לפני השם מותרות רק אותיות שימוש (ולבכמש"ה), ואחרי שם הויה לא באה אות. כך "היה והוה" שבהערות השוליים לא נתפס */
  var HOLY_L = /(^|[^א-ת]|[ולבכמש])(יהוה)(?![א-ת])/g, OTHER_L = /(^|[^א-ת]|[ולבכמשה])(אלו?ה(?=י)|צבא(?=ות))/g;
  function okPrefix(str, i) { var j = i; while (j > 0 && /[ולבכמשה]/.test(str.charAt(j - 1))) j--; return j === 0 || !/[א-ת]/.test(str.charAt(j - 1)) && i - j <= 3; }

  /* ctx: קנבס שכבר צויר (בקנה המידה של vp, אחרי setTransform של dpr); tc: getTextContent; vp: viewport */
  function mask(ctx, tc, vp, U, k) {
    k = k || 1;
    if (!active() || !tc || !tc.items) return 0;
    var n = 0;
    lines(tc, vp, U).forEach(function (r) {
      var hits = [], m;
      function add(re, sub) { re.lastIndex = 0; while ((m = re.exec(r.str))) { var i = m.index + m[1].length; if (okPrefix(r.str, i)) hits.push([i, m[2].length, sub(m[2])]); re.lastIndex = i + 1; } }
      if (mode.holy !== 'asIs') add(HOLY_L, function () { return SUB[mode.holy] || "ה'"; });
      if (mode.other === 'substitute') add(OTHER_L, otherSub);
      hits.forEach(function (h) {
        var L = Infinity, R = -Infinity;
        for (var i = h[0]; i < h[0] + h[1]; i++) { var c = r.ch[i]; if (c && c.l != null) { L = Math.min(L, c.l); R = Math.max(R, c.r); } }
        if (!isFinite(L)) return;
        var fh = r.fh, base = r.base, w = R - L, top = base - fh * 0.95, hh = fh * 1.25;
        var bg = paper(ctx, L, top, w, hh, k), fg = darkest(ctx, L, top, w, hh, k);
        ctx.save();
        ctx.fillStyle = bg || 'white'; ctx.fillRect(L - 1, top, w + 2, hh);
        /* צמוד לאות שלפניו (לַה') או לסיומת שאחריו (אלקינו) — בלי רווח באמצע המילה */
        var before = /[א-ת]/.test(r.str.charAt(h[0] - 1)), after = /[א-ת]/.test(r.str.charAt(h[0] + h[1]));
        var align = before ? 'right' : after ? 'left' : 'center', X = before ? R : after ? L : L + w / 2;
        ctx.fillStyle = fg || 'black'; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
        ctx.font = 'bold ' + (fh * 0.9).toFixed(1) + 'px FrankRuhlCLM, "Times New Roman", serif';
        ctx.direction = 'rtl'; ctx.fillText(h[2], X, base, w * 1.4);
        ctx.restore(); n++;
      });
    });
    return n;
  }
  /* אותה החלפה בטקסט רגיל (תוצאות החיפוש, העתקה) */
  function text(s) {
    s = String(s || '');
    if (mode.holy !== 'asIs') s = s.replace(HOLY, SUB[mode.holy] || "ה'");
    if (mode.other === 'substitute') s = s.replace(OTHER, function (m) { return otherSub(m); });
    return s;
  }
  g.SRDivine = { load: load, mask: mask, lines: lines, active: active, text: text, mode: function () { return mode; } };
})(window);
