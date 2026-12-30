/* אברך — הבנת טקסט חופשי (#186): משפט אחד או כמה ← רשימת פעולות. כללים בלבד: בלי רשת ובלי בינה מלאכותית.
   כאן רק ההבנה. הביצוע והמסך — js/free.js. FP.parse(text, { choices, page }) מחזיר:
   [{ type, title, lines:[…], d:{נתונים}, ask:[{ key, q, opts:[[ערך, טקסט]], cur }], need:[{ key, q, input }], src }]
   need שאינו ריק — חסר פרט, ולא מבצעים. ask — יש ברירת מחדל, ואפשר לשנות בלחיצה. */
'use strict';

var FP = (function () {
  // « ו-» — גבול מילה בעברית (\b אינו מכיר אותיות עבריות)
  var LB = '(?:^|(?<=[\\s,.:;!?()\\-]))', RB = '(?=$|[\\s,.:;!?()\\-])', RX = {};
  function rx(s, g) { var k = s + (g || ''); if (!RX[k]) RX[k] = new RegExp(s.replace(/«/g, LB).replace(/»/g, RB), g || ''); RX[k].lastIndex = 0; return RX[k]; }
  function norm(s) { return String(s || '').replace(/[\u0591-\u05BD\u05BF-\u05C7\u200e\u200f]/g, '').replace(/[“”„״]|''|׳׳/g, '"').replace(/[׳’‘`´]/g, "'").replace(/[־–—]/g, '-').replace(/[ \t\u00a0]+/g, ' '); }
  function show(s) { return String(s || '').replace(/([א-ת])"(?=[א-ת])/g, '$1״').replace(/([א-ת])'/g, '$1׳'); }
  // מנקה מילות קישור שנשארו תלויות אחרי שהתאריך והשעה הוצאו
  function tidy(s) {
    s = ' ' + s.replace(/\s+/g, ' ') + ' '; var p;
    do { p = s; s = s.replace(/ (?:ב|ל|ה|ש|ו|מ|בשעה|ביום|יום|בתאריך|תאריך|עד|לתאריך|ליום)-? \u0001/g, ' \u0001').replace(/\u0001 (?=\u0001)/g, ''); } while (s !== p);
    s = s.replace(/\u0001/g, ' ').replace(/\s+/g, ' ');
    do { p = s; s = s.replace(/ -+(?= )/g, ' ').replace(/ ([,.:;])/g, '$1').replace(/^[\s,.:;\-!]+/, ' ').replace(/^ (?:את|של|על|ש|לי|אני|גם|אז|כי|ו)(?= )/, ' ').replace(/ (?:את|של|על|עם|לי|אני|גם|וגם|כי|בשעה|ביום)\s*$/, ' ').replace(/[\s,.:;\-]+$/, ' ').replace(/,\s*,/g, ',').replace(/\s+/g, ' '); } while (s !== p);
    return show(s.trim());
  }

  // ------------------------------------------------------------ מספרים
  var NW = { 'אחד': 1, 'אחת': 1, 'שני': 2, 'שתי': 2, 'שניים': 2, 'שנים': 2, 'שתיים': 2, 'שתים': 2, 'שלוש': 3, 'שלושה': 3, 'שלשה': 3, 'שלש': 3, 'שלושת': 3, 'ארבע': 4, 'ארבעה': 4, 'ארבעת': 4, 'חמש': 5, 'חמישה': 5, 'חמשה': 5, 'חמשת': 5, 'שש': 6, 'שישה': 6, 'ששה': 6, 'שבע': 7, 'שבעה': 7, 'שבעת': 7, 'שמונה': 8, 'תשע': 9, 'תשעה': 9, 'עשר': 10, 'עשרה': 10, 'עשרים': 20, 'שלושים': 30, 'ארבעים': 40, 'חמישים': 50 };
  var HW = { 'אחת עשרה': 11, 'שתים עשרה': 12, 'שתיים עשרה': 12, 'אחת': 1, 'שתיים': 2, 'שתים': 2, 'שלוש': 3, 'ארבע': 4, 'חמש': 5, 'שש': 6, 'שבע': 7, 'שמונה': 8, 'תשע': 9, 'עשר': 10 };
  function alt(o) { return Object.keys(o).sort(function (a, b) { return b.length - a.length; }).join('|'); }
  var N = '(\\d{1,4}|' + alt(NW) + ')';
  function num(x) { return /^\d/.test(x) ? +x : NW[x]; }
  function strip(s) { return s.replace(/["']/g, ''); }
  // גימטריה של יום בחודש (א–ל), ורק בכתיב מקובל
  function gemDay(s) { s = strip(s); for (var i = 1; i <= 30; i++) if (strip(norm(A.gem(i))) === s) return i; return 0; }
  function gemYear(s) { var V = { 'א': 1, 'ב': 2, 'ג': 3, 'ד': 4, 'ה': 5, 'ו': 6, 'ז': 7, 'ח': 8, 'ט': 9, 'י': 10, 'כ': 20, 'ל': 30, 'מ': 40, 'נ': 50, 'ס': 60, 'ע': 70, 'פ': 80, 'צ': 90, 'ק': 100, 'ר': 200, 'ש': 300, 'ת': 400 }; return 5000 + strip(s).replace(/^ה(?=ת)/, '').split('').reduce(function (n, c) { return n + (V[c] || 0); }, 0); }

  // P.s הוא הטקסט שעוד לא הובן; take מוציא ממנו את מה שזוהה
  function take(P, re, f) { var m = P.s.match(rx(re)); if (!m) return null; var v = f ? f(m) : m; if (v == null || v === false) return null; P.s = P.s.slice(0, m.index) + ' \u0001 ' + P.s.slice(m.index + m[0].length); return v; }

  // ------------------------------------------------------------ תאריכים
  var MON = "אדר (?:א|ב)'?|אדר ראשון|אדר שני|מרחשוון|מרחשון|תשרי|חשוון|חשון|כסליו|כסלו|טבת|שבט|אדר|ניסן|אייר|סיוון|סיון|תמוז|מנחם אב|אב|אלול", GMON = 'ינואר|פברואר|מרץ|מרס|אפריל|מאי|יוני|יולי|אוגוסט|ספטמבר|אוקטובר|נובמבר|דצמבר';
  var PRE = '(?:ב|ל|מ|ה|עד |עד ל|מה|בתאריך |מתאריך |לתאריך )?-?';
  function monKey(m) { m = strip(m); return /^אדר (א|ראשון)/.test(m) ? 'אדר א' : /^אדר (ב|שני)/.test(m) ? 'אדר ב' : /^אדר/.test(m) ? 'אדר' : /חש/.test(m) ? 'חש' : /^כס/.test(m) ? 'כס' : /^סי/.test(m) ? 'סי' : m === 'מנחם אב' ? 'אב' : m; }
  function monIs(k, key) { var m = strip(norm(A.hebParts(k).m)); return key === 'אדר ב' ? m === 'אדר ב' || m === 'אדר' : key === 'אדר' ? /^אדר/.test(m) : key.length === 2 && key !== 'אב' ? m.indexOf(key) === 0 : m === key; }
  // כל הימים המתאימים, מהקרוב לרחוק. dir: 1 קדימה, 1- אחורה, 0 הקרוב ביותר
  function seek(ok, dir, far) { var t = A.today(), o = []; for (var i = 0; i <= (far || 400); i++) { var a = A.add(t, i), b = A.add(t, -i); if (dir >= 0 && ok(a)) o.push(a); if (dir <= 0 && i && ok(b)) o.push(b); } return o; }
  function hebDate(d, mon, y, dir) {
    var key = monKey(mon), ok = function (k) { var h = A.hebParts(k); return h.d === d && monIs(k, key) && (!y || h.y === y); }, l = seek(ok, y ? 0 : dir, y ? 2000 : 400);
    if (!l.length) return { bad: 'אין תאריך כזה: ' + A.gem(d) + ' ' + show(mon) };
    if (key === 'אדר') { var y0 = A.hebParts(l[0]).y, two = l.filter(function (k) { return A.hebParts(k).y === y0; }).sort(); if (two.length > 1) return { k: two[0], alts: two }; }
    return { k: l[0] };
  }
  function valid(y, m, d) { var k = y + '-' + A.pad(m) + '-' + A.pad(d); return m >= 1 && m <= 12 && d >= 1 && d <= 31 && A.fromNum(A.num(k)) === k ? k : null; }
  function gDate(d, m, y, dir) {
    if (y) { y = +y; return valid(y < 100 ? 2000 + y : y, +m, +d); }
    var t = A.today(), l = [-1, 0, 1].map(function (i) { return valid(+t.slice(0, 4) + i, +m, +d); }).filter(function (k) { return k && (dir > 0 ? k >= t : dir < 0 ? k <= t : true); });
    l.sort(function (a, b) { return Math.abs(A.num(a) - A.num(t)) - Math.abs(A.num(b) - A.num(t)); }); return l[0] || null;
  }
  var HOL = [['ראש השנה', 1, 'תשרי'], ['יום כיפור|יום הכיפורים|יוה"כ|יו"כ', 10, 'תשרי'], ['שמחת תורה', 22, 'תשרי'], ['הושענא רבה', 21, 'תשרי'], ['סוכות', 15, 'תשרי'], ['חנוכה', 25, 'כסלו'], ['עשרה בטבת', 10, 'טבת'], ["ט\"ו בשבט|טו בשבט", 15, 'שבט'], ['פורים', 14, 'אדר ב'], ['פסח', 15, 'ניסן'], ['ל"ג בעומר|לג בעומר', 18, 'אייר'], ['חג השבועות|חג שבועות|(?<=ערב |עד |אחרי |לפני )שבועות', 6, 'סיון'], ['י"ז בתמוז|יז בתמוז', 17, 'תמוז'], ['תשעה באב|ט\' באב', 9, 'אב']];
  var WD = { 'ראשון': 0, 'א': 0, 'שני': 1, 'ב': 1, 'שלישי': 2, 'ג': 2, 'רביעי': 3, 'ד': 3, 'חמישי': 4, 'ה': 4, 'שישי': 5, 'ששי': 5, 'ו': 5, 'שבת': 6 }, WDW = "ראשון|שני|שלישי|רביעי|חמישי|שישי|ששי|שבת|[א-ו]'|[א-ו]";
  function span(m) { // כמות ימים: ״3 ימים״, ״שבועיים״
    var x = m.match(rx('^(?:' + N + ' )?(ימים|יומיים|יום|שבועות|שבועיים|שבוע|חודשים|חודשיים|חודש)$')); if (!x) return null; var n = x[1] ? num(x[1]) : 1, u = x[2];
    return u === 'יומיים' ? 2 : u === 'שבועיים' ? 14 : u === 'חודשיים' ? { mo: 2 } : /^יום|^ימים/.test(u) ? n : /^שבוע/.test(u) ? 7 * n : { mo: n };
  }
  var SPAN = '(?:' + N + ' )?(?:ימים|יומיים|יום|שבועות|שבועיים|שבוע|חודשים|חודשיים|חודש)';
  // חודש קדימה — אותו יום בחודש העברי (ובחודש חסר, היום האחרון שלו)
  function addSpan(k, s, sg) { if (typeof s === 'number') return A.add(k, sg * s); var d = A.hebParts(k).d, m = A.month(k); for (var i = 0; i < s.mo; i++) m = A.month(sg > 0 ? m.next : m.prev); return m.keys[Math.min(d, m.keys.length) - 1]; }

  // תאריך אחד. מחזיר { k, alts?, note?, bad? } או null
  function date(P, dir) {
    var t = A.today(), r = explicit(P, dir), w = weekday(P, dir, r);
    if (r && w && r.k && A.wd(r.k) !== w.wd) r.note = A.heb(r.k) + ' חל ביום ' + A.DOW[A.wd(r.k)] + ', ולא ביום ' + A.DOW[w.wd];
    return r || w || null;
    function explicit() {
      return take(P, '«' + PRE + '(\\d{4})-(\\d{1,2})-(\\d{1,2})»', function (m) { var k = valid(+m[1], +m[2], +m[3]); return k && { k: k }; }) ||
        take(P, '«' + PRE + '(\\d{1,2})[/.](\\d{1,2})[/.](\\d{4}|\\d{2})»', function (m) { var k = gDate(m[1], m[2], m[3]); return k ? { k: k } : { bad: 'אין תאריך כזה: ' + m[0].trim() }; }) ||
        take(P, '«' + PRE + '(?:ראש חודש|ר"ח) (' + MON + ')»', function (m) { return hebDate(1, m[1], 0, dir); }) ||
        take(P, "«" + PRE + "([יכ]\"[א-ט]|ט\"[וז]|[א-ל]'|[א-ל]{1,2}) (?:ב|ל|לחודש )?(" + MON + ")(?:,? (?:שנת )?(ה?'?תש[א-ת\"']{1,4}))?»", function (m) { var d = gemDay(m[1]); return d ? hebDate(d, m[2], m[3] ? gemYear(m[3]) : 0, dir) : null; }) ||
        take(P, '«' + PRE + '(\\d{1,2}) (?:ב|ל)?(' + MON + ')»', function (m) { return +m[1] >= 1 && +m[1] <= 30 ? hebDate(+m[1], m[2], 0, dir) : null; }) ||
        take(P, '«' + PRE + '(\\d{1,2}) (?:ב|ל)?(' + GMON + ')(?: (\\d{4}))?»', function (m) { var i = GMON.split('|').indexOf(m[2]); i = i > 3 ? i : i === 3 ? 3 : i + 1; var k = gDate(m[1], i, m[3], dir); return k ? { k: k } : { bad: 'אין תאריך כזה: ' + m[0].trim() }; }) ||
        take(P, '«' + PRE + '(\\d{1,2})/(\\d{1,2})»', function (m) { var k = gDate(m[1], m[2], 0, dir); return k && { k: k }; }) ||
        take(P, '«' + PRE + '(\\d{1,2})\\.(\\d{1,2})»', function (m) { var k = gDate(m[1], m[2], 0, dir); return k && { k: k }; }) ||
        take(P, '«(?:ב|ל|מ|עד |עד ל)?(מחרתיים|מחר|שלשום|אתמול|היום|הבוקר|הערב|הלילה)»', function (m) { return { k: A.add(t, { 'מחרתיים': 2, 'מחר': 1, 'שלשום': -2, 'אתמול': -1 }[m[1]] || 0), part: /הבוקר|הערב|הלילה/.test(m[1]) ? m[1] : '' }; }) ||
        take(P, '«(?:בעוד|עוד|תוך|בתוך) (' + SPAN + ')»', function (m) { var s = span(m[1]); return s && { k: addSpan(t, s, 1) }; }) ||
        take(P, '«לפני (' + SPAN + ')»', function (m) { var s = span(m[1]); return s && { k: addSpan(t, s, -1) }; }) ||
        take(P, '«(?:ב|ל|עד |עד ל)?סוף ה?חודש»', function () { return { k: A.month(t).keys.slice(-1)[0] }; }) || holiday();
    }
    function holiday() {
      for (var i = 0; i < HOL.length; i++) { var h = HOL[i], r = take(P, '«(עד ערב |ערב |בערב |עד אחרי |אחרי |מיד אחרי |עד לפני |לפני |עד |מוצאי |במוצאי )?(?:ב|ל)?(?:חג ה?)?(?:' + h[0] + ')»', function (m) { var x = hebDate(h[1], h[2], 0, dir || 1), p = m[1] || ''; if (!x.k) return null; return { k: A.add(x.k, /ערב|לפני/.test(p) ? -1 : /אחרי/.test(p) ? (h[2] === 'ניסן' ? 7 : h[1] === 15 && h[2] === 'תשרי' ? 8 : h[2] === 'כסלו' ? 8 : 1) : 0) }; }); if (r) return r; }
      return null;
    }
  }
  function weekday(P, dir, had) {
    var f = function (w, mod, nxt) {
      var t = A.today(), d = (w - A.wd(t) + 7) % 7, b = d ? d - 7 : 0;
      if (nxt || /הבא בשבוע|שבוע הבא/.test(mod || '')) return A.add(t, 7 - A.wd(t) + w);
      if (/שעבר|האחרון|הקודם/.test(mod || '')) return A.add(t, d - 7);
      return A.add(t, dir < 0 ? b : d || (dir > 0 && !had ? 7 : 0));
    }, nxt = !had && !!take(P, '«(?:ב|ל)?שבוע הבא»');
    return take(P, '«(?:ב|ל|עד |עד ל)?(?:מוצאי שבת|מוצ"ש|מוצש)( הקרובה?| הבאה?| שעברה?| האחרונה?)?»', function (m) { return { k: f(6, m[1], nxt), wd: 6, part: 'בערב' }; }) ||
      take(P, '«(?:ב|ל|מ|ה|עד |עד ל)?יום (' + WDW + ')( הקרוב| הבא| שעבר| האחרון| הקודם| הזה)?»', function (m) { var w = WD[strip(m[1])]; return { k: f(w, m[2], nxt), wd: w, same: dir > 0 && !had && !m[2] && !nxt && w === A.wd(A.today()) }; }) ||
      take(P, '(?<!(?:מסכת|הלכות|גמרא|פרק|סוגיית|ערב|חידושי) )«(?:(?:ב|עד |ליל |בליל |ערב )(שבת|שישי)( הקרובה?| הבאה?| שעברה?| האחרונה?)?|(שבת|שישי)( הקרובה?| הבאה?| שעברה?| האחרונה?))»', function (m) { m[1] = m[1] || m[3]; m[2] = m[2] || m[4]; var w = WD[m[1]]; return { k: f(w, m[2], nxt), wd: w }; }) || (nxt ? { k: A.add(A.today(), 7), wd: A.wd(A.today()) } : null);
  }
  // כמה ימים לרישום אחד: ״ביום ראשון ושני״, ״השבוע״, ״מיום ראשון עד שלישי״. מחזיר { keys, label } או null
  function multi(P, dir) {
    var t = A.today(), cut = function (l) { return dir < 0 ? l.filter(function (k) { return k <= t; }) : l; }, wk = function (o) { var s = A.add(t, -A.wd(t) + 7 * o); return A.range(s, A.add(s, 6)); };
    return take(P, '«(?:ב|מ)?(?:כל )?(?:ימי )?ה?(שבוע שעברה?|שבוע האחרון|שבוע הקודם|שבוע)»', function (m) { return /^(?:ב|מ)?שבוע$/.test(m[0].trim()) ? null : { keys: cut(wk(/שעבר|הקודם/.test(m[1]) ? -1 : 0)) }; }) ||
      take(P, '«(?:מ|בין )?יום (' + WDW + ') (?:עד|ועד|ל)-?(?: ?יום)? ?(' + WDW + ')»', function (m) { var a = WD[strip(m[1])], b = WD[strip(m[2])], z = { s: 'ביום ' + m[2] }, e = weekday(z, dir).k; if (b < a) return null; return { keys: cut(A.range(A.add(e, a - b), e)) }; }) ||
      take(P, "«ב?(?:יום|ימים) ((?:" + WDW + ")(?:(?:, ?| )(?:" + WDW + "))*(?:,? ו-?(?:" + WDW + ")))»", function (m) { var l = m[1].split(/,\s*| ו-?|\s+/).filter(Boolean).map(function (x) { return WD[strip(x)]; }); return l.some(function (x) { return x == null; }) ? null : { keys: l.map(function (w) { return weekday({ s: 'ביום ' + A.DOW[w] }, dir).k; }).sort() }; });
  }
  // טווח לייצוא ולשאלות
  function range(P) {
    var t = A.today(), c = (A.peek('a:conf') || {}).calendar, mk = function (k) { var m = A.month(k, c); return { keys: m.keys, label: m.label }; }, wk = function (o) { var s = A.add(t, -A.wd(t) + 7 * o); return A.range(s, A.add(s, 6)); };
    // שני תאריכים בלי ״עד״ ביניהם: ״טווח כ כסלו יח טבת״, ״כ כסלו - יח טבת״; ובלי חודש בראשון: ״כ עד כה טבת״ (#234, #245)
    var DY = "(?:[יכ]\"[א-ט]|ט\"[וז]|[א-ל]'|[יכ][א-ט]|ט[וז]|[א-ל]|\\d{1,2})", two = P.s.match(rx('(?:«טו?וח(?: של)? )?«(?:מ|מתאריך |מיום )?-?(' + DY + ')(?: (?:ב|ל)?(' + MON + ')(?: (ה?\'?תש[א-ת"\']{1,4}))?)?(?: ?[-–,] ?| (?:ו?עד|ל) ?-?| )(' + DY + ') (?:ב|ל)?(' + MON + ')(?: (ה?\'?תש[א-ת"\']{1,4}))?»'));
    if (two && (two[2] || /(?:[-–]|עד|ל)/.test(two[0].slice(two[1].length)))) { var hd = function (d, m, y) { d = /^\d/.test(d) ? +d : gemDay(d); return d ? hebDate(d, m, y ? gemYear(y) : 0, -1) : null; }, z2 = hd(two[4], two[5], two[6]), z1 = two[2] ? hd(two[1], two[2], two[3] || (two[6] && '')) : null; if (!two[2] && z2 && z2.k) { var n1 = /^\d/.test(two[1]) ? +two[1] : gemDay(two[1]), mm = A.month(z2.k), h1 = mm.keys.filter(function (k) { return A.hebParts(k).d === n1; })[0]; if (h1 && h1 > z2.k) h1 = A.month(mm.prev).keys.filter(function (k) { return A.hebParts(k).d === n1; })[0]; z1 = h1 ? { k: h1 } : null; } if (z1 && z2 && z1.k && z2.k) { P.s = P.s.replace(two[0], ' '); return { keys: A.range(z1.k < z2.k ? z1.k : z2.k, z1.k < z2.k ? z2.k : z1.k) }; } }
    var a = P.s.match(rx('«(?:מ|מתאריך |בין |מיום )(.{2,30}?) (?:עד|ועד|ל|לבין)-? ?(.{2,40})$')); if (a) { var x = { s: a[0].slice(0, a[0].length - a[2].length).replace(/ (?:עד|ועד|ל|לבין)-? ?$/, '') }, y = { s: a[2] }, f = date(x, -1), g = date(y, -1); if (f && g && f.k && g.k) { P.s = P.s.slice(0, a.index) + ' ' + y.s; return { keys: A.range(f.k < g.k ? f.k : g.k, f.k < g.k ? g.k : f.k) }; } }
    return take(P, '«(?:של |ב|ל|מ)?ה?(שבוע שעברה?|שבוע הקודם|שבוע)»', function (m) { return { keys: wk(/שעבר|קודם/.test(m[1]) ? -1 : 0) }; }) ||
      take(P, '«(?:של |ב|ל|מ)?ה?(?:חודש שעברה?|חודש הקודם)»', function () { return mk(A.month(t, c).prev); }) ||
      take(P, "«(?:של |ב|ל|מ)?(?:חודש )?(" + MON + ")(?: (ה?'?תש[א-ת\"']{1,4}))?»", function (m) { var key = monKey(m[1]), y = m[2] ? gemYear(m[2]) : 0, l = seek(function (k) { return monIs(k, key) && (!y || A.hebParts(k).y === y); }, y ? 0 : -1, y ? 2000 : 400); if (!l.length) return null; var h = A.month(l[0]); return { keys: h.keys, label: h.label }; }) ||
      take(P, '«(?:של |ב|ל|מ)?(?:חודש )?(' + GMON + ')(?: (\\d{4}))?»', function (m) { var i = GMON.split('|').indexOf(m[1]); i = i >= 3 ? i : i + 1; var y = +m[2] || +t.slice(0, 4), k = valid(y, i, 1); if (!m[2] && k > t) k = valid(y - 1, i, 1); var g = A.month(k, 'greg'); return { keys: g.keys, label: g.label }; }) ||
      take(P, '«(?:של |ב|ל|מ)?ה?חודש(?: הזה| הנוכחי)?»', function () { return mk(t); }) || take(P, '«(?:של |ב|ל|מ)?(?:כל )?ה?שנה(?: הזו| הזאת)?»', function () { return { keys: PL.rangeKeys('year') }; }) ||
      take(P, '«(?:של |ב|מ)?(?:ה-?)?(' + SPAN + ') האחרו(?:נים|ן)»', function (m) { var s = span(m[1]); return s && { keys: A.range(A.add(addSpan(t, s, -1), 1), t) }; }) || (function () { var d = date(P, -1); return d && d.k ? { keys: [d.k] } : null; })();
  }

  // ------------------------------------------------------------ שעות ומשך
  var PART = 'לפנות בוקר|לפני הצהריים|לפנה"צ|בבוקר|הבוקר|אחר הצהריים|אחרי הצהריים|אחה"צ|בצהריים|בצהרים|בערב|הערב|בלילה|הלילה|אחרי חצות|אחר חצות';
  var TIME = '(?:(רבע|עשר דקות|עשרה|חמש דקות|חמישה|חמש|עשרים) ל-?)?(\\d{1,2}|' + alt(HW) + ')(?:[:.](\\d{2}))?(?: ?(וחצי|ורבע|ועשרה|ועשר דקות|ועשרים|וחמישה|וחמש דקות|וחמש|ושלושת רבעי))?(?: (' + PART + '))?';
  var ADD = { 'וחצי': 30, 'ורבע': 15, 'ועשרה': 10, 'ועשר דקות': 10, 'ועשרים': 20, 'וחמישה': 5, 'וחמש דקות': 5, 'וחמש': 5, 'ושלושת רבעי': 45 }, SUB = { 'רבע': 15, 'עשר דקות': 10, 'עשרה': 10, 'חמש דקות': 5, 'חמישה': 5, 'חמש': 5, 'עשרים': 20 };
  // { m: דקות, amb: יש גם אפשרות של 12 שעות אחר כך }
  function mkTime(g, part) {
    var h = /^\d/.test(g[1]) ? +g[1] : HW[g[1]], mi = +(g[2] || 0) + (ADD[g[3]] || 0), p = g[4] || part || '', fx = !!p; if (h > 24 || mi > 59) return null; if (h === 24) h = 0;
    if (/צהריים|צהרים|אחה/.test(p) && !/לפני|לפנה/.test(p)) { if (h < 11) h += 12; } else if (/ערב/.test(p)) { if (h < 12) h += 12; else if (h === 12) h = 0; } else if (/לילה|חצות/.test(p)) { if (h >= 6 && h < 12) h += 12; else if (h === 12) h = 0; } else if (/בוקר/.test(p) && h === 12) h = 0;
    var m = h * 60 + mi - (SUB[g[0]] || 0); if (m < 0) m += 1440; return { m: m, amb: !fx && h >= 1 && h <= 12 && !/^0/.test(g[1]), part: p };
  }
  var NOT2 = '(?! ?(?:דפ|דף|עמוד|פרק|סימנ|הלכ|סעיפ|משני|ש"ח|₪|שקל|דק|שעות|%))';
  var NOT = '(?! ?(?:דפ|דף|עמוד|פרק|סימנ|הלכ|סעיפ|משני|ש"ח|₪|שקל|לחודש|ימים|יום|דק|שעות|שבוע|חודש|%))';
  function clock(P, part) { // שעה אחת
    var f = function (m) { return mkTime(m.slice(1, 6), part); };
    return take(P, '«(?:בשעה|לשעה|משעה|מהשעה|השעה|שעה|עד השעה|עד שעה)-? ?' + TIME + '»' + NOT2, f) || take(P, '«(?:ב|ל|מ|עד |בערך ב)?-?(?=[^ ]*\\d{1,2}:\\d{2})' + TIME + '»', f) ||
      take(P, '«(?:ב|ל|מ)?-?(?=(?:[א-ת]+ ל-?)?(?:\\d{1,2}|' + alt(HW) + ')(?:[:.]\\d{2})?(?: ו[א-ת ]+?)? (?:' + PART + '))' + TIME + '»', f) || take(P, '«(?:ב|בסביבות |בערך ב|עד )-?' + TIME + '»' + NOT, f);
  }
  function hours(P, part) { // משעה עד שעה. מחזיר [התחלה, סוף]
    var mk = function (m) { var a = mkTime(m.slice(1, 6), part), b = mkTime(m.slice(6, 11)); if (!a || !b) return null; if (b.part && !a.part && a.amb && a.m + 720 < b.m && b.m >= 720 && !/בוקר/.test(b.part) && a.m < 720 && b.m - a.m > 480) { a.m += 720; a.amb = false; } return [a, b]; }, TO = ' ?(?:עד השעה|עד שעה|עד ל|ועד|עד|ל|-)-? ?';
    return take(P, '«(?:משעה|מהשעה|מ|בשעות|בין השעות|בין)-? ?' + TIME + '(?:' + TO + '| (?:לבין |ל|ו)-?)' + TIME + '»' + NOT2, mk) || take(P, '«ב?-?(?=\\d{1,2}[:.]\\d{2} ?(?:-|עד)|\\d{1,2} ?(?:-|עד) ?\\d{1,2}[:.]\\d{2})' + TIME + TO + TIME + '»', mk) || take(P, '«ב-?(?=\\d{1,2} ?- ?\\d{1,2}»)' + TIME + ' ?- ?' + TIME + '»' + NOT, mk);
  }
  function dur(P) { // משך בדקות
    var H = '(וחצי|ורבע|ושלושת רבעי|ו-?(\\d{1,2}|' + alt(NW) + ') דק(?:ות|\'|)?)', ex = function (a, b) { return !a ? 0 : ADD[a] || num(b) || 0; }, L = '«(?:ב|ל|של |במשך |כ|לכ)?-?';
    return take(P, L + '(\\d{1,2}):(\\d{2}) שעות»', function (m) { return +m[1] * 60 + +m[2]; }) || take(P, L + 'שעתיים(?: ' + H + ')?»', function (m) { return 120 + ex(m[1], m[2]); }) || take(P, L + '(?:חצי שעה|מחצית השעה)»', function () { return 30; }) || take(P, L + 'רבע שעה»', function () { return 15; }) || take(P, L + '(?:שלושת|שלושה|שלוש) רבעי שעה»', function () { return 45; }) ||
      take(P, L + N + '(?:[.](\\d))? שעות(?: ' + H + ')?»', function (m) { return Math.round((num(m[1]) + (m[2] ? +('.' + m[2]) : 0)) * 60) + ex(m[3], m[4]); }) || take(P, L + 'שעה(?: ' + H + ')?»(?! ?\\d)', function (m) { return 60 + ex(m[1], m[2]); }) || take(P, L + N + ' (?:דקות|דק\'|דק)»', function (m) { return num(m[1]); });
  }
  var UN = 'דפים|דף|עמודים|עמוד|פרקים|פרק|סימנים|סימן|הלכות|הלכה|סעיפים|סעיף|משניות|משנה|שיעורים|שיעור|עמודי', UP = { 'דף': 'דפים', 'עמוד': 'עמודים', 'פרק': 'פרקים', 'סימן': 'סימנים', 'הלכה': 'הלכות', 'סעיף': 'סעיפים', 'משנה': 'משניות', 'שיעור': 'שיעורים' };
  function amount(P) { return take(P, '«(\\d{1,4}(?:\\.\\d)?|' + alt(NW) + ') (' + UN + ')( וחצי)?»', function (m) { return { n: (/^\d/.test(m[1]) ? +m[1] : NW[m[1]]) + (m[3] ? .5 : 0), u: UP[m[2]] || m[2] }; }) || take(P, '«(דף|עמוד|פרק|סימן|הלכה|סעיף|משנה|שיעור) (אחד|אחת|וחצי|אחד וחצי)»', function (m) { return { n: /חצי/.test(m[2]) ? 1.5 : 1, u: UP[m[1]] }; }); }

  // ------------------------------------------------------------ סדרים
  function sFrom(s) { var m = A.toMin(s.from); return m == null ? 9999 : m; }
  function sName(s) { return strip(norm(s.name)).trim(); }
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function sedarim(P) {
    var L = SD.list(), o = [], PR = '«[ובלמהש]{0,2}-?', add = function (l) { [].concat(l).forEach(function (s) { if (s && o.indexOf(s) < 0) o.push(s); }); return true; }, by = L.slice().sort(function (a, b) { return sFrom(a) - sFrom(b); });
    if (take(P, PR + '(?:כל ה?סדרים|שני הסדרים|שתי הסדרים|שלושת הסדרים|כל הסדר(?:ים)? של היום)»')) { o = L.slice(); o.all = true; return o; }
    var letter = function (c) { var i = 'אבגד'.indexOf(c); return L.filter(function (s) { return rx('^(?:.* )?סדר ' + c + '»').test(sName(s)); })[0] || (L.some(function (s) { return /סדר [אבגד]$/.test(sName(s)); }) ? null : by[i]); };
    take(P, PR + "סדר(?:ים)? ([אבגד])'?(?:,? ([אבגד])'?)?,? ו-?ב?(?:סדר )?([אבגד])'?»", function (m) { var l = [m[1], m[2], m[3]].filter(Boolean).map(letter); return l.every(Boolean) && add(l); });
    L.slice().sort(function (a, b) { return b.name.length - a.name.length; }).forEach(function (s) { var n = sName(s); if (n.length > 1) take(P, PR + n.split('').map(function (c) { return c === ' ' ? ' ' : esc(c) + "[\"']?"; }).join('') + '»', function () { return add(s); }); });
    for (var i = 0; i < 4; i++) if (!take(P, PR + "ה?סדר ([אבגד])'?»", function (m) { var s = letter(m[1]); return s && add(s); }) && !take(P, PR + 'ה?סדר (ראשון|שני|שלישי|רביעי|בוקר|צהריים|צהרים|אחה"צ|ערב)»', function (m) {
      var j = ['ראשון', 'שני', 'שלישי', 'רביעי'].indexOf(m[1]), s = j >= 0 ? letter('אבגד'[j]) : by.filter(function (x) { var f = sFrom(x); return m[1] === 'בוקר' ? f < 720 : m[1] === 'ערב' ? f >= 1080 && f < 9999 : f >= 720 && f < 1080; })[0]; return s && add(s); })) break;
    return o;
  }
  // הסדר שהשעה הכי קרובה אליו
  function nearSeder(l, k, t, end) { var b = null, z = 1e9; l.forEach(function (s0) { var s = SD.eff(k, s0), x = A.toMin(end ? s.to : s.from); if (x == null) return; (t.amb ? [t.m, (t.m + 720) % 1440] : [t.m]).forEach(function (m) { var d = Math.abs(m - x); d = Math.min(d, 1440 - d); if (d < z) { z = d; b = s0; } }); }); return z <= 120 ? b : null; }
  function fit(t, target) { if (!t) return null; if (!t.amb || target == null) return t.m; var a = t.m, b = (t.m + 720) % 1440, d = function (x) { var q = Math.abs(x - target); return Math.min(q, 1440 - q); }; return d(b) < d(a) ? b : a; }

  // ------------------------------------------------------------ חלוקה למשפטים
  var STARTS = 'יש לי|יש|יהיה|מבחן|בחינה|חתונת|חתונה|נכנסתי|הגעתי|התחלתי|יצאתי|סיימתי|הייתי|למדתי|איחרתי|אחרתי|נעדרתי|החסרתי|חיסרתי|לא הייתי|לא הגעתי|לא למדתי|לא באתי|לא אהיה|לא אגיע|לומר|משימה|צריך|תזכיר|להזכיר לי|תזכורת|לא לשכוח|שילמתי|קיבלתי|הוצאתי|קניתי|ישנתי|אכלתי|נסעתי|התפללתי|עבדתי|נחתי|ייצא|תייצא|לייצא|תדפיס|להדפיס|הדפס|תוריד|להוריד|תוציא|תכין|הערה|מוסר|תענ"ד|כמה|מה יש|בסדר|סדר [אבג]|להוסיף|תוסיף|תתחיל|תעצור|לתכנן';
  function clauses(text) {
    var o = []; norm(text).split(/\n|;|(?<![\d])\.(?=\s|$)|\.(?=\s+[א-ת])|(?<=\?)\s/).forEach(function (s) {
      s = s.trim(); if (!s) return; var p = [], at = 0, re = rx('(?:, ?ו?|(?<=[^\\s]) ו)-?(?=(?:' + STARTS + ')»)', 'g'), m;
      while ((m = re.exec(s))) { var left = s.slice(at, m.index), right = s.slice(m.index + m[0].length); if (/^(?:יצאתי|סיימתי)/.test(right) && rx('«(?:נכנסתי|הגעתי|התחלתי)»').test(left) && !rx('«(?:יצאתי|סיימתי)»').test(left)) continue; if (/^(?:להזכיר|תזכיר|תזכורת).{0,25}(?:לפני|קודם)/.test(right)) continue; if (/^(?:להזכיר|תזכיר|תזכורת)/.test(right) && /^(?:(?:אני )?(?:קיבלתי|מקבל|לקבל) על עצמי|קבלה)/.test(s)) continue; if (rx('«(?:על|כי|של)$').test(left.trim()) || (/^(?:סדר|בסדר)/.test(right) && m[0].indexOf(',') < 0 && !/\d|דקות|שעה|איחרתי/.test(left))) continue; p.push(left); at = m.index + m[0].length; }
      p.push(s.slice(at)); p.forEach(function (x) { x = x.trim(); if (x) o.push(x); });
    });
    return o;
  }

  // ------------------------------------------------------------ ההבנה
  function has(s, re) { return rx(re).test(s); }
  function t2(m) { return A.hhmm(m); }
  function day(k) { var n = A.num(k) - A.num(A.today()); return 'יום ' + A.DOW[A.wd(k)] + ' ' + A.heb(k) + ' (' + A.greg(k) + ')' + (Math.abs(n) < 3 ? ', ' + { '0': 'היום', '1': 'מחר', '2': 'מחרתיים', '-1': 'אתמול', '-2': 'שלשום' }[n] : n > 0 && n < 100 ? ', בעוד ' + n + ' ימים' : ''); }
  // ״מלגה 300 ש״ח״ או ״להזכיר שבוע לפני״ שנכתבו כמשפט נפרד אחרי מבחן או חבורה — שייכים אליו
  var PAYRX = '(?:,? ?ו?-?[בלהמ]?(?:עם |על זה |תמורת )?(?:ה?מלגה|מלגת|ה?מלגת מבחן|פרס|ה?תשלום)(?: היא| הוא| של| בסך| על סך| עליו| עליה|:)*|,? ?ו?(?:משלמים|מקבלים)(?: על זה| עליו| עליה)?) ?-?(\\d[\\d,]*) ?(?:₪|ש"ח|שח(?=\\s|$|,)|שקלים|שקל)?', PAYRX2 = '(\\d[\\d,]*) ?(?:₪|ש"ח|שח|שקלים|שקל) (?:מלגה|פרס)';
  function takePay(P) { var n = 0, f = function (m) { n = +m[1].replace(/,/g, ''); return true; }; if (!take(P, PAYRX2, f)) take(P, PAYRX, f); return n; }
  function takeRem(P, o) {
    var l = []; take(P, '(?:,? ?ו?(?:להזכיר|תזכיר|תזכורת|תזכורות|עם תזכורת|עם תזכורות))(?: לי)? ((?:' + SPAN + ')(?: (?:לפני|קודם)(?: כן)?)?(?:(?:,| ו-?|, ו| וגם) ?(?:' + SPAN + ')(?: (?:לפני|קודם)(?: כן)?)?)*)»', function (m) { if (!/לפני|קודם/.test(m[1])) return null; m[1].replace(/(?:לפני|קודם)(?: כן)?/g, ',').split(/,| ו-?(?=[א-ת\d])/).forEach(function (x) { x = x.replace(/^\s*(?:ו?גם )?/, '').trim(); if (!x) return; var s = span(x); if (s && typeof s === 'object') s = 30 * s.mo; if (s > 0) l.push(Math.min(60, s)); }); return l.length ? true : null; });
    l = l.filter(function (x, i) { return l.indexOf(x) === i; }).sort(function (a, b) { return b - a; }); if (l.length) { o.remind = l[0]; if (l.length > 1) o.more = l.slice(1); } return l;
  }
  function extra(c, a) {
    if (!a || a.type !== 'event' || a.d.kind === 'simcha') return false; var P = { s: c }, p = takePay(P), t = {}, l = takeRem(P, t); if (!p && !l.length || tidy(P.s).replace(/[\s.,:]/g, '').length > 3) return false;
    if (p) { a.d.pay = p; a.lines.push('מלגה: ' + PL.shek(p)); } if (l.length) { a.d.remind = t.remind; a.d.more = t.more; a.lines = a.lines.filter(function (x) { return !/^תזכורת /.test(x); }); a.lines.push(remLine(a.d)); } a.src += '. ' + c; return true;
  }
  function remLine(o) { return 'תזכורת ' + [o.remind].concat(o.more || []).map(function (n) { return n === 1 ? 'יום' : n === 7 ? 'שבוע' : n + ' ימים'; }).join(', ') + ' לפני'; }
  function parse(text, o) { o = o || {}; var out = [], cx = {}, rp = window.CTL && CTL.reply(text); if (rp) return [{ type: 'ctl', title: rp.title, d: rp.d, src: text, lines: rp.lines, ask: [], need: [] }];
    clauses(text).forEach(function (c) { if (extra(c, out[out.length - 1])) return; var dz = FZ.days(c), r = one(dz, o.choices || {}, cx, o.page || ''), f; if (dz !== c) fixed(r, dz); if (lost(r)) { var ot = OT.read(c, true); if (ot) { r.length = 0; r.push({ type: 'otz', title: ot.title, d: ot.d, src: c, lines: ot.note ? [ot.note] : [], ask: [], need: [] }); } } if (lost(r)) { f = FZ.fix(FZ.kb(c), FZ.WORDS.concat(SD.list().map(function (s) { return sName(s); }).join(' ').split(' ').filter(function (w) { return w.length > 2; }))); if (f !== c) { var r2 = one(norm(f), o.choices || {}, cx, o.page || ''); if (!lost(r2)) { r = r2; fixed(r, f); } } } r.forEach(function (a) { a.src = c; out.push(a); }); }); return out; }

  // המשפט לא הובן: רק הצעה לרשום כמשימה או כאירוע
  function fixed(r, f) { if (r[0]) { r[0].lines.unshift('הבנתי: ' + f); r[0].fz = 1; } }
  function lost(r) { return r.length > 0 && r[0].ask.some(function (q) { return /\|as$/.test(q.key); }) || r.length === 1 && r[0].type === 'open' && r[0].d.no; }

  function one(c, CH, cx, page) {
    var P = { s: c.replace(rx('^(?:בבקשה|נא|אנא|תוכל|אפשר|שלום|היי),? '), '') }, s0 = P.s, r = [], key = function (k) { return c + '|' + k; };
    function act(type, title, d) { var a = { type: type, title: title, lines: [], d: d || {}, ask: [], need: [] }; r.push(a); return a; }
    function ask(a, k, q, opts, def) { var v = CH[key(k)]; if (!opts.some(function (x) { return String(x[0]) === String(v); })) v = def; a.ask.push({ key: key(k), q: q, opts: opts, cur: v }); return v; }
    function need(a, k, q, input) { var v = CH[key(k)]; if (v) return v; a.need.push({ key: key(k), q: q, input: input }); return null; }
    // תאריך לפעולה: מהמשפט, או מהמשפט הקודם, או היום
    function when(dir, opt) { var d = date(P, dir); if (d && d.k) { if (d.alts) d.k = CH[key('adar')] && d.alts.indexOf(CH[key('adar')]) >= 0 ? CH[key('adar')] : d.alts[0]; return d; } if (d && d.bad) return d; return opt ? null : { k: cx.k || A.today(), dflt: true }; }
    function dateAsk(a, d) { if (d && d.alts) ask(a, 'adar', 'איזה אדר?', d.alts.map(function (k) { return [k, A.hebParts(k).m]; }), d.k); if (d && d.note) a.lines.push('שימו לב: ' + d.note); if (d && d.bad) { a.lines.push(d.bad); } }
    var dir, d, t, m, x, a;

    // ---- הגדרות של אברך, מסכים של אוצריא (#209, #224, #229)
    x = window.CTL && CTL.read(s0); if (x) { a = act('ctl', x.title, x.d); if (x.note) a.lines.push(x.note); return r; }

    // ---- מחיקה: לא עושים מתוך טקסט
    if (has(s0, '^(?:תמחק|למחוק|מחק|תבטל|לבטל|בטל|תסיר|להסיר|הסר)»')) { a = act('open', 'מחיקה או ביטול נעשים בעמוד עצמו', { q: tidy(s0.replace(/^\S+/, '')) }); return r; }

    // ---- פעולות באוצריא: פתיחה, איתור וחיפוש
    x = OT.read(s0); if (x) { a = act('otz', x.title, x.d); if (x.note) a.lines.push(x.note); return r; }

    // ---- שאלות
    if (has(s0, '^(?:כמה|מתי|מה יש|מה נשאר|מה המצב|האם)»') || /\?\s*$/.test(s0)) {
      if (has(s0, '«מתי»') && has(s0, '«ה?(?:מבחן|בחינה)»')) return act('ask', 'המבחן הבא', { q: 'test' }) && r;
      if (has(s0, '«מה נשאר»|«נשאר לי»')) return act('ask', 'מה נשאר להיום', { q: 'left' }) && r;
      if (has(s0, '^מה יש»')) { x = has(s0, '«ה?(?:בשבוע|שבוע)»|«השבוע»') ? [A.today(), A.add(A.today(), 6)] : null; if (!x) { d = date(P, 1); x = d && d.k ? [d.k, d.k] : [A.today(), A.add(A.today(), 6)]; } return act('ask', 'מה יש ' + (x[0] === x[1] ? 'ב' + day(x[0]) : 'בימים הקרובים'), { q: 'agenda', f: x[0], t: x[1] }) && r; }
      if (has(s0, '«(?:למדתי|לימוד|שעות|זמן|איחורים|איחרתי|חיסורים|חיסרתי|החסרתי|סדרים|הספקתי)»')) { x = sedarim(P); var q0 = range(P) || { keys: A.month(A.today(), (A.peek('a:conf') || {}).calendar).keys }; a = act('ask', 'סיכום — ' + (q0.label || PL.label(q0.keys)) + (x.length && !x.all ? ', ' + x.map(function (s) { return s.name; }).join(' ו') : ''), { q: 'sum', keys: q0.keys, sids: x.length && !x.all ? x.map(function (s) { return s.id; }) : null }); return r; }
    }

    // ---- תזכורת ומשימה מפורשות
    var remindLead = '^(?:תזכיר לי|להזכיר לי|הזכר לי|תזכורת(?: לי)?|תזכירו לי)»', taskLead = '^(?:משימה(?: חדשה)?|להוסיף משימה|תוסיף משימה|הוסף משימה|מטלה|אני צריך|צריך|לא לשכוח|אסור לשכוח|חייב|אני חייב)»';
    if (has(s0, remindLead) && !has(s0, '«(?:מבחן|בחינה)»')) { P.s = P.s.replace(rx(remindLead), ' '); return event('learn'); }
    if (has(s0, taskLead)) { P.s = P.s.replace(rx(taskLead), ' ').replace(/^[\s:,\-]+/, ''); return task(); }

    // ---- יצוא והדפסה
    if (has(s0, '^(?:ייצא|יצא|ייצוא|יצוא|תייצא|לייצא|לייצוא|הדפס|הדפסה|הדפסת|תדפיס|להדפיס|תוריד|להוריד|הורד|הורדה|הורדת|תוציא|להוציא|תכין|להכין|תן לי|דוח|דו"ח|אקסל|וורד)»') && !has(s0, '«(?:שילמתי|₪|ש"ח)')) return exp();

    // ---- טיימר
    if (has(s0, '«ה?(?:טיימר|סטופר|שעון עצר)»') || has(s0, '^(?:תתחיל|להתחיל|התחל) (?:למדוד|לימוד|ללמוד)»')) { x = has(s0, '«(?:תעצור|לעצור|עצור|עצירה|תפסיק|להפסיק|הפסק|תסיים|סיים|לסיים)»') ? 'stop' : has(s0, '«(?:תשהה|להשהות|השהה|השהיה)»') ? 'pause' : has(s0, '«(?:תמשיך|להמשיך|המשך)»') ? 'resume' : 'start'; act('timer', { stop: 'עצירת הטיימר ושמירה', pause: 'השהיית הטיימר', resume: 'המשך הטיימר', start: 'הפעלת הטיימר' }[x], { op: x }); return r; }

    if (has(s0, '^(?:להוסיף |תוסיף |הוסף |לקבוע |קבע |יש לי )?(?:חברותא|חברותה|חברותות|קביעות עיתים|קביעת עיתים)»')) return event('chav');
    // ---- סדר חדש וקביעות חדשה
    if (has(s0, '^(?:להוסיף |תוסיף |הוסף |לפתוח )?סדר (?:חדש|קבוע|גמיש)»')) return newSeder();
    if (take(P, '^(?:להוסיף |תוסיף |הוסף )?(?:קביעות|יעד|לימוד)(?: יומית| יומי| קבוע)?(?: חדשה?)?:? (?=\\S)', function (m) { return /הוס|וסיף|קביעות|חדש|:/.test(m[0]) ? m : null; })) { x = tidy(P.s); if (x) act('goal+', 'קביעות יומית חדשה: ' + x, { text: x }); return r; }

    // ---- הערה ליום
    if (take(P, '^הערה(?: ל| ב)?(?=»|:|היום|אתמול|יום)')) { P.s = P.s.replace(/^[\s:]+/, ''); m = P.s.match(/^([^:]{2,30}):\s*(.+)$/); x = null; if (m) { var z0 = { s: m[1] }; d = date(z0, -1); if (d && d.k) x = m[2]; } if (!x) { d = when(-1); x = P.s; } a = act('note', 'הערה ל' + day(d.k), { k: d.k, text: tidy(x) }); if (!a.d.text) need(a, 'nt', 'מה ההערה?', 'text'); a.lines.push(a.d.text); cx.k = d.k; return r; }

    // ---- חיסור (גם מראש)
    if (has(s0, '«(?:לא הייתי|לא הגעתי|לא באתי|לא למדתי|לא נכנסתי|נעדרתי|החסרתי|חיסרתי|הפסדתי|חיסור|לא אהיה|לא אגיע|לא אוכל להגיע|לא אבוא|אעדר|איעדר|אחסיר)»')) return absent();

    // ---- חיוג: חברותא רשומה, איש קשר או מספר. מספר טלפון לבדו הוא חיוג
    if (/^\s*(?:0\d{1,2}[- ]?\d{3}[- ]?\d{3,4}|\*\d{3,5}|1[- ]?[78]00[- ]?\d{3}[- ]?\d{3})\s*$/.test(P.s)) { x = P.s.trim(); act('dial', 'חיוג אל ' + x, { p: x }); return r; }
    if (take(P, '^(?:תחייג|חייג|לחייג|תתקשר|התקשר|להתקשר|תתקשרי|חיוג|צלצל|תצלצל|לצלצל|לצול|צלצול|טלפן|תטלפן|לטלפן|שיחה)»(?: אל| עם)?')) {
      x = tidy(P.s).replace(/^ל-?(?=\S{2})/, ''); if (/^\d[\d\- ]{2,}$/.test(x)) { act('dial', 'חיוג אל ' + x, { p: x }); return r; }
      var ph = (A.peek('a:events') || []).filter(function (q) { return q.kind === 'chav' && q.phone; }), cv = ph.filter(function (q) { return q.who && strip(norm(q.who)) === strip(norm(x)) || /^ה?חברותא/.test(x) && (!x.split(' ').slice(1).length || strip(norm(q.who || '')).indexOf(strip(norm(x.replace(/^ה?חברותא(?: עם)? ?/, '')))) >= 0); }), L0 = cv.length ? cv.map(function (q) { return [q.phone, q.who || q.title]; }) : CT.find(x, 6).map(function (q) { return [q[1], q[0]]; });
      if (!L0.length) { a = act('open', 'לא נמצא איש קשר בשם ' + x, { q: 'אנשי קשר', no: true }); return r; }
      a = act('dial', '', { chav: !!cv.length }); a.d.p = L0.length > 1 ? ask(a, 'dl', 'למי?', L0.map(function (q) { return [q[0], q[1]]; }), L0[0][0]) : L0[0][0]; a.title = 'חיוג אל ' + L0.filter(function (q) { return q[0] === a.d.p; })[0][1]; a.lines.push(a.d.p); if (!cv.length && CT.near(x)) { a.fz = 1; a.lines.push('השם נמצא לפי דמיון ל״' + x + '״'); } return r;
    }

    // ---- קבלות
    if (take(P, '^(?:קבלה(?: חדשה| אישית)?:? |(?:אני )?(?:קיבלתי|מקבל|לקבל) על עצמי )(?=\\S)')) return kab();
    if (has(s0, '^(?:לא )?(?:עמדתי|עמידה) בקבלה|^(?:לא )?קיימתי את הקבלה')) { d = when(-1); var kd = A.peek('a:kab') || { list: [] }, kl = (kd.list || []).filter(function (q) { return KB.on(q, d.k); }), q1 = kl.filter(function (q) { return strip(norm(q.t)).split(' ').some(function (w) { return w.length > 3 && strip(s0).indexOf(w) >= 0; }); }); q1 = q1.length ? q1 : kl; if (q1.length) { var no = /^לא /.test(s0); a = act('kab', '', { k: d.k, v: no ? -1 : 1 }); a.d.id = q1.length > 1 ? ask(a, 'kb', 'איזו קבלה?', q1.map(function (q) { return [q.id, q.t]; }), q1[0].id) : q1[0].id; a.title = (no ? 'לא עמדתי: ' : 'עמדתי: ') + q1.filter(function (q) { return q.id === a.d.id; })[0].t; a.lines.push(day(d.k)); return r; } }

    // ---- חבורה וכתיבה, עם או בלי מלגה
    if (has(s0, '^(?:יש לי |אני )?(?:(?:למסור |מוסר |מסירת )(?:חבורה|שיעור)|חבורה )') && !has(s0, '«(?:עול תורה|לחבורה)»|^חבורה שילמ')) { P.s = P.s.replace(rx('^(?:יש לי |אני )?(?:למסור |מוסר |מסירת )?'), ''); return event('chab'); }
    if (has(s0, '^(?:יש לי |צריך )?(?:להגיש|הגשת|לכתוב|כתיבת) ') && has(s0, '«(?:ב|ה)?(?:מלגה|פרס)»')) { P.s = P.s.replace(rx('^(?:יש לי |צריך )?(?:להגיש|הגשת|לכתוב|כתיבת) '), ''); return event('write'); }

    // ---- כסף
    m = P.s.match(/(\d[\d,]*(?:\.\d+)?) ?(?:₪|ש"ח|שח(?=\s|$)|שקלים|שקל)/); var mv = has(s0, '«(?:שילמתי|הוצאתי|קניתי|הוצאה|תרמתי)»') ? 'out' : has(s0, '«(?:קיבלתי|הכנסה|הרווחתי|נכנס לי|נכנסו לי|מלגה|זיכוי)»') ? 'in' : '';
    if ((m || (mv && /\d/.test(s0) && has(s0, '«(?:מלגה|שילמתי|הוצאה|הכנסה)»'))) && !has(s0, '«(?:ציון|מבחן|בחינה)»')) return money(m, mv || 'out');

    // ---- אירועים
    if (has(s0, '«[הבלו]{0,2}(?:מבחן|בחינה|מבחנים)»') && !has(s0, '«(?:קיבלתי|ציון)»')) return event('test');
    if (has(s0, '«[הבלו]{0,2}(?:חתונה|חתונת|בר מצווה|בר מצוה|בר-מצווה|ברית|שמחה|שמחת|אירוסין|וורט|ווארט|שבע ברכות|קידוש|תנאים|פדיון הבן|חלאקה|סיום מסכת)»') && !has(s0, '^(?:הייתי|למדתי)')) return event('simcha');
    if (has(s0, '^(?:אירוע|פגישה|תור|ישיבה עם|אסיפה|שיעור כללי|יש לי (?:פגישה|תור|אסיפה|שיעור|אירוע))»')) { P.s = P.s.replace(rx('^(?:יש לי |אירוע(?: חדש)?:? )'), ' '); return event('other'); }
    if (has(s0, '«(?:יורצייט|יארצייט|יום השנה|אזכרה|הילולא)»')) return event('other');

    // ---- תכנון חדש
    if (has(s0, '^(?:לתכנן|תכנן|תתכנן|תכנון|תוכנית לימוד|תכנית לימוד|אני רוצה (?:ללמוד|לסיים|להספיק)|רוצה (?:ללמוד|לסיים|להספיק)|לסיים|לחלק|תחלק)»')) return plan();

    // ---- ״ימים א-ה סדר א׳ מ9 עד 1״, בלי פועל: הגדרה של סדר
    if (has(s0, '«סדר') && has(s0, "«ב?(?:ימים|ימי) [א-ו]'?(?: ?-| עד)") && hours({ s: s0 }) && !has(s0, '«(?:הייתי|למדתי|נכחתי|איחרתי)»')) return newSeder();

    // ---- סימונים: מוסר, תענ״ד וכל סימון של המשתמש
    x = marks(); if (x) return r;

    // ---- קביעות יומית שסומנה
    var did = has(s0, '«(?:למדתי|עשיתי|סיימתי|השלמתי|הספקתי|סימנתי|לסמן|סמן|תסמן)»'), goal = matchGoal();
    if (goal && (did || strip(norm(goal.text)) === strip(s0))) { d = when(-1); if (d.k > A.today()) d = { k: A.today() }; act('goal', '✓ ' + goal.text, { k: d.k, id: goal.id }).lines.push(day(d.k)); cx.k = d.k; return r; }

    // ---- משימה שבוצעה
    if (has(s0, '^(?:עשיתי|סיימתי|ביצעתי|השלמתי) (?:את )?')) { x = matchTask(); if (x) { act('taskdone', 'המשימה בוצעה: ' + x.t, { id: x.id }); return r; } }

    // ---- שאר סדר היום: בואו חשבון
    x = hesbon(); if (x) return r;

    // ---- רישום סדרים ולימוד
    if (has(s0, '«(?:נכנסתי|הגעתי|התחלתי|יצאתי|סיימתי|הייתי|למדתי|נכחתי|ישבתי|כניסה|יציאה|איחרתי|אחרתי|איחור|הפסקה|הספקתי|חזרתי על|מלא)»') || (has(s0, '«[ובלמהש]{0,2}סדר ') && !page.match(/tasks/))) return study();

    return unknown();

    // ============================================================ הפעולות
    function event(kind) {
      var o = { kind: kind }, md, rep, tm; dir = 1;
      take(P, '«(?:להגיש|הגשה|להגשה) עד (.{2,25}?)(?=,|$| ו)', function (m) { var z = { s: 'עד ' + m[1] }, q = date(z, 1); if (!q || !q.k) return null; o.submit = q.k; return true; });
      takeRem(P, o); if (kind !== 'simcha') { x = takePay(P); if (x) o.pay = x; }
      if (take(P, '«(?:כל|בכל) יום (?=(?:' + WDW + ')»)')) { rep = 'week'; P.s = P.s.replace(/\u0001/, 'ביום'); } else if (take(P, '«(?:כל יום|בכל יום|מדי יום|יום יום)»')) rep = 'day'; else if (take(P, '«(?:כל שבוע|בכל שבוע|מדי שבוע)»')) rep = 'week'; else if (take(P, '«(?:כל חודש|בכל חודש|מדי חודש)»')) rep = 'month'; else if (take(P, '«(?:כל שנה|בכל שנה|מדי שנה)»')) rep = 'year';
      if (kind === 'chav') { var dl = take(P, "«ב?(?:ימים|ימי) ((?:[א-ו]'?)(?:(?: ?- ?| עד | ו|, ?| )[א-ו]'?)*)»", function (m) { return m[1]; }), L6 = 'אבגדהו', dd = []; if (dl) { var rg0 = strip(dl).match(/^([א-ו])(?: ?- ?| עד )([א-ו])$/); if (rg0) for (var z6 = L6.indexOf(rg0[1]); z6 <= L6.indexOf(rg0[2]); z6++) dd.push(z6); else strip(dl).replace(/ ו(?=[א-ו])/g, ' ').replace(/[א-ו]/g, function (c) { if (dd.indexOf(L6.indexOf(c)) < 0) dd.push(L6.indexOf(c)); return c; }); } if (dd.length) { rep = 'days'; o.days = dd.sort(); } take(P, "«עם (?:ה?ר' |ה?רב )?([א-ת\"']+(?: (?!בימים|ביום|בשעה|על|כל|ב\\d|מ\\d)[א-ת\"']+)?)", function (m) { o.who = show(m[0].replace(/^.*?עם /, '').trim()); return true; }); }
      if (rep) o.rep = rep;
      var soon = take(P, '«בעוד (?=(?:חצי|רבע|שעה|שעתיים|\\d+ דק|\\d+ שעות|' + alt(NW) + ' (?:דק|שעות)))') && dur(P); if (soon) { var at = new Date(Date.now() + soon * 6e4); o.date = A.keyOf(at); o.time = A.hhmm(at.getHours() * 60 + at.getMinutes()); }
      if (rep === 'week' && P.s.match(/ביום/) == null) { md = date(P, 1); } else md = o.date ? null : date(P, 1);
      if (!o.date) tm = clock(P, (md && md.part) || '');
      if (md && md.alts) md.k = md.alts.indexOf(CH[key('adar')]) >= 0 ? CH[key('adar')] : md.alts[0];
      if (md && md.k) o.date = md.k;
      // כותרת וחומר
      var fr = (A.peek('a:frames') || []).filter(function (f) { return f.name && f.name.length > 2 && P.s.indexOf(norm(f.name)) >= 0; })[0]; if (fr) { o.frame = fr.id; }
      if (!tm && !o.time && !o.rep) take(P, '«(' + PART + ')»', function (m) { o.note = m[1]; return true; });
      var rest = tidy(tidy(P.s).replace(rx('^ ?(?:ו?יש לי|יש לנו|יהיה לי|יש|יהיה|יתקיים|להוסיף|תוסיף|הוסף|לרשום|תרשום|קבע|לקבוע)»'), ' ').replace(rx('^ ?(?:אירוע|מבחן חדש)»:?'), function (z) { return /מבחן/.test(z) ? ' מבחן ' : ' '; }));
      if (kind === 'test') { rest = rest.replace(/,? ?\(?ה?חומר(?: הוא)?:? (.+?)\)?$/, function (z, w) { o.material = w; return ''; }); var q = !o.material && rest.match(/^(.*?(?:מבחן|בחינה)[^:]*?)(?:\s+על\s+|:\s*|\s+ב(?=מסכת|חומר))(.+)$/); if (q) { o.material = q[2].trim(); rest = q[1].trim(); if (/^(?:ה|ל)?(?:מבחן|בחינה)$/.test(rest)) rest = rest.replace(/^[הל]/, '') + ' על ' + o.material; } if (rest.length > 60) rest = rest.slice(0, 57) + '…'; }
      if (kind === 'learn') rest = rest.replace(/^(?:ש|על )(?=\S)/, function (z) { return z === 'ש' ? 'ש' : ''; });
      if (kind === 'chav') { rest = rest.replace(/^(?:חברותא|חברותה|חברותות|קביעות עיתים|קביעת עיתים)\s*/, '').replace(/^(?:על|ב|את)\s+/, ''); if (rest) o.material = rest; rest = (/קביע/.test(s0) ? 'קביעות עיתים' : 'חברותא') + (o.who ? ' עם ' + o.who : ''); o.bef = 10; if (!rep && !(md && md.k)) { rep = o.rep = 'days'; o.days = [0, 1, 2, 3, 4]; } if (o.rep === 'days' && !o.date) { o.date = A.today(); } }
      o.title = rest || PL.kindName(kind);
      a = act('event', (kind === 'learn' ? 'תזכורת: ' : kind === 'other' ? 'אירוע: ' : '') + o.title, o); dateAsk(a, md);
      if (!o.date) { if (rep === 'day' || (tm && !rep)) o.date = A.today(); else { x = need(a, 'ev-d', 'באיזה תאריך?', 'date'); if (x) o.date = x; } }
      if (tm) { x = tm.m; if (tm.amb) { var h = Math.floor(tm.m / 60), pm = h < 7 || h === 12 ? (tm.m < 720 ? tm.m + 720 : tm.m) : tm.m; x = +ask(a, 'ev-t', 'השעה', [tm.m, (tm.m + 720) % 1440].sort(function (p, q) { return p - q; }).map(function (v) { return [v, t2(v)]; }), pm); } o.time = t2(x); }
      if (md && md.same && o.date === md.k) { var td = A.today(); o.date = ask(a, 'ev-w', 'איזה יום ' + A.DOW[md.wd] + '?', [[td, 'היום'], [md.k, 'בעוד שבוע']], o.time && A.toMin(o.time) > A.nowMin() ? td : md.k); }
      if (o.date && !rep && !md && tm && o.time && A.toMin(o.time) <= A.nowMin()) o.date = A.add(o.date, 1);
      if (o.date) a.lines.push(day(o.date) + (o.time ? ', בשעה ' + o.time : '')); if (o.rep) a.lines.push({ days: 'בימים ' + (o.days || []).map(function (i) { return A.DOWS[i]; }).join(', '), day: 'חוזר כל יום', week: 'חוזר כל שבוע ביום ' + A.DOW[A.wd(o.date || A.today())], month: 'חוזר כל חודש', year: 'חוזר כל שנה' }[o.rep]);
      if (o.note) a.lines.push(o.note + ' (לא נכתבה שעה)'); if (o.material) a.lines.push('החומר: ' + o.material); if (o.submit) a.lines.push('להגיש עד ' + day(o.submit)); if (fr) a.lines.push('המסגרת: ' + fr.name);
      if (o.remind == null) o.remind = /^(?:test|simcha|chab|write)$/.test(kind) ? 3 : 0; if (o.remind) a.lines.push(remLine(o)); if (o.pay) a.lines.push('מלגה: ' + PL.shek(o.pay));
      if (o.date && o.date < A.today() && !rep) a.lines.push('שימו לב: התאריך כבר עבר');
      if (kind === 'test' && o.date > A.add(A.today(), 2)) a.d.plan = ask(a, 'ev-p', 'לחלק את החומר לימים עד המבחן?', [['', 'לא'], ['1', 'כן, לפתוח תכנון']], '');
      return r;
    }

    function kab() {
      var o = { from: A.today() }, z; take(P, '(?:,? ?ו?(?:להזכיר|תזכיר|תזכורת|עם תזכורת))(?: לי)? (.+)$', function (m) { var q = { s: /^ב/.test(m[1]) ? m[1] : 'ב' + m[1] }, c = clock(q); if (!c) return null; o.rem = t2(c.m); return true; });
      if (take(P, '«(?:רק )?(?=(?:היום|מחר)»)')) { z = date(P, 1); if (z && z.k) o.from = o.to = z.k; } var wd = days(P); if (wd) o.days = wd; else take(P, '«(?:כל יום|בכל יום|מדי יום)»'); var mt = !o.to && P.s.match(/(?:^|\s)עד (?!ה?שעה|\d{1,2}(?::\d\d)?(?:\s|$)|חצי|רבע)([^,]{2,24})$/); if (mt) { z = date({ s: 'עד ' + mt[1] }, 1) || {}; if (!z.k && /^(?:סוף ה?חודש|ראש ה?חודש|ר"ח)/.test(mt[1])) { z.k = A.month(o.from).next; if (/^סוף/.test(mt[1])) z.k = A.add(z.k, -1); } if (z.k && z.k > o.from) { o.to = z.k; P.s = P.s.slice(0, mt.index); } }
      o.t = tidy(P.s); a = act('kab+', 'קבלה: ' + o.t, o); if (!o.t) { z = need(a, 'kt', 'מה הקבלה?', 'text'); if (z) { o.t = z; a.title = 'קבלה: ' + z; } } a.lines.push(o.to === o.from ? day(o.from) : (o.days ? 'ימים ' + o.days.map(function (w) { return A.DOWS[w]; }).join(' ') : 'כל יום') + (o.to ? ', עד ' + day(o.to) : '')); if (o.rem) a.lines.push('תזכורת ב־' + o.rem); return r;
    }
    function task() { d = date(P, 1); if (d && d.part && !d.k) d = null; x = tidy(P.s); a = act('task', 'משימה: ' + x, { t: x, due: d && d.k || undefined }); dateAsk(a, d); if (d && d.k) { a.d.due = d.k; a.lines.push('עד ' + day(d.k)); } if (!x) { x = need(a, 'tk', 'מה המשימה?', 'text'); if (x) { a.d.t = x; a.title = 'משימה: ' + x; } } return r; }

    function money(m, kind) {
      var sum; if (m) { sum = +m[1].replace(/,/g, ''); P.s = P.s.replace(m[0], ' '); } else P.s = P.s.replace(/(\d[\d,]*(?:\.\d+)?)/, function (z) { sum = +z.replace(/,/g, ''); return ' '; });
      d = when(-1); if (!d.k) d = { k: A.today(), bad: d.bad }; x = tidy(P.s.replace(rx('«(?:שילמתי|הוצאתי|קניתי|הוצאה|קיבלתי|הכנסה|הרווחתי|נכנסו לי|נכנס לי|של|סך|בסך)»', 'g'), ' ')).replace(/^(?:על|עבור|מ|ל)\s+/, '');
      a = act('money', '', { kind: kind, sum: sum, date: d.k, text: x }); kind = a.d.kind = ask(a, 'mn', 'סוג', [['in', 'הכנסה'], ['out', 'הוצאה']], kind); a.title = (kind === 'in' ? 'הכנסה: ' : 'הוצאה: ') + PL.shek(sum) + (x ? ' — ' + x : ''); a.lines.push(day(d.k)); dateAsk(a, d); return r;
    }

    function plan() {
      P.s = P.s.replace(rx('^ ?(?:לתכנן|תכנן|תתכנן|תכנון|תוכנית לימוד|תכנית לימוד|אני רוצה (?:ללמוד|לסיים|להספיק)|רוצה (?:ללמוד|לסיים|להספיק)|לסיים|לחלק|תחלק)»:?'), ' ').replace(rx('^ *(?:ללמוד|לסיים|לימוד|את)»'), ' ');
      var q = amount(P), all = !!take(P, '«(?:כל יום|בכל יום)»'), wds = days(P), from = A.today(); take(P, '«(?:החל |מתחיל |להתחיל )?(?:מ|ב)-?(היום|מחר|ראש חודש|ר"ח)(.{0,12}?)(?= עד| $|$)', function (m) { var y = date({ s: m[1] + m[2] }, 1); if (y && y.k) from = y.k; return !!(y && y.k); });
      d = date(P, 1); x = tidy(P.s); a = act('plan', 'תכנון לימוד: ' + (x || 'תקופה'), { name: x || 'תקופה', what: x, from: from, total: q ? q.n : 0, unit: q ? q.u : 'דפים', days: wds || (all ? [0, 1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 4]) }); dateAsk(a, d);
      a.d.to = d && d.k ? d.k : need(a, 'pl-t', 'עד איזה תאריך?', 'date'); if (!q) { var n = need(a, 'pl-n', 'כמה דפים בסך הכול? (אפשר גם לבחור ספר אחר כך ב״עריכה״)', 'number'); if (n) a.d.total = +n; }
      if (a.d.to) { a.lines.push('מ' + A.heb(from) + ' עד ' + day(a.d.to)); if (a.d.to <= from) { a.lines.push('שימו לב: התאריך צריך להיות אחרי היום'); a.need.push({ key: key('pl-t'), q: 'עד איזה תאריך?', input: 'date' }); } } if (a.d.total) a.lines.push(a.d.total + ' ' + a.d.unit); if (a.d.total && a.d.to > from) { var st = ST.state(Object.assign({ log: {} }, a.d)); a.lines.push('בערך ' + (Math.round(st.pace * 10) / 10) + ' ' + a.d.unit + ' ביום, ' + st.days + ' ימי לימוד'); }
      return r;
    }
    function days(P) { return take(P, "«ב?(?:ימים|ימי) ([א-ו])'?(?: ?- ?| עד )([א-ו])'?»", function (m) { var a = WD[m[1]], b = WD[m[2]], l = []; if (b < a) return null; for (; a <= b; a++) l.push(a); return l; }) || take(P, "«ב?(?:ימים|ימי|יום) ((?:" + WDW + ")(?:(?:, ?| ?ו-?| )(?:" + WDW + "))*)»", function (m) { var l = m[1].split(/,\s*| ?ו-?(?=[א-ת])|\s+/).filter(Boolean).map(function (x) { return WD[strip(x)]; }); return l.some(function (x) { return x == null; }) ? null : l; }); }

    function newSeder() {
      var flex = has(P.s, '«גמיש»'); P.s = P.s.replace(rx('^(?:להוסיף |תוסיף |הוסף |לפתוח )?סדר (?:חדש|קבוע|גמיש)(?: גמיש| קבוע)?»:?'), ' '); var h = hours(P), all = !!take(P, '«(?:כל יום|בכל יום)»'), wds = days(P), nm = tidy(P.s) || 'סדר חדש';
      a = act('seder+', 'סדר חדש: ' + nm, { name: nm, kind: flex ? 'flex' : 'fixed', days: wds || (all ? [0, 1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 4]) });
      if (h) { var f = h[0].m, e = h[1].m; if (h[0].amb && h[1].amb) { var g = e <= f ? e + 720 : e; if (f < 420) { f += 720; g = e + 720; } if (f < 1440 && ask(a, 'ns', 'השעות', [['a', t2(f) + '–' + t2(g)], ['b', t2(f + 720) + '–' + t2(g + 720)]], 'a') === 'b') { f += 720; g += 720; } e = g; } else { if (h[1].amb) e = [e, e + 720].filter(function (v) { return v > f; })[0] || e; else if (h[0].amb && f + 720 < e) f += 720; } a.d.from = t2(f); a.d.to = t2(e); }
      else { x = need(a, 'ns-f', 'משעה', 'time'); m = need(a, 'ns-t', 'עד שעה', 'time'); if (x) a.d.from = x; if (m) a.d.to = m; }
      if (a.d.from && a.d.to) a.lines.push('מ־' + a.d.from + ' עד ' + a.d.to); if (SD.list().some(function (s) { return sName(s) === strip(norm(nm)); })) a.lines.push('שימו לב: כבר יש סדר בשם הזה'); a.lines.push('ימים: ' + a.d.days.map(function (w) { return A.DOWS[w]; }).join(' ') + (flex ? ' · סדר גמיש' : '')); return r;
    }

    function exp() {
      var S = [['done', '«ה?(?:מה למדתי|מה עשיתי|סיכומים|מה שלמדתי)»'], ['hesbon', '«ו?[הלב]?(?:בואו חשבון|משבצות|סדר היום)»'], ['timer', '«ו?[הלב]?טיימר»'], ['daily', '«ו?[הלב]?(?:קביעויות|קביעות|יעדים)»'], ['plan', '«ו?[הלב]?(?:תכנון|תוכנית|תכנית)»'], ['tasks', '«ו?[הלב]?(?:משימות|מטלות)»'], ['events', '«ו?[הלב]?(?:אירועים|מבחנים|שמחות)»'], ['frames', '«ו?[הלב]?(?:מסגרות|מלגות|מלגה)»'], ['money', '«ו?[הלב]?(?:כספים|חשבון כספי|הוצאות|הכנסות|כסף)»'], ['graphs', '«ו?[הלב]?(?:גרפים|גרף)»'], ['sedarim', '«ו?[הלב]?(?:סדרים|שמירת סדרים|נוכחות)»']], secs = [];
      if (has(s0, '«(?:עול תורה|מקבלי עול|טבלת החבורה|לחבורה)»')) { act('exp', 'יצוא: טבלת מקבלי עול תורה', { open: 'ol' }).lines.push('ייפתח חלון היצוא לבחירת החודש'); return r; }
      if (has(s0, '«(?:לכולל|נוכחות לכולל|לראש הכולל)»') && !has(s0, '«(?:משימות|אירועים|כספים)»')) { act('exp', 'יצוא: דוח נוכחות לכולל', { open: 'kol' }).lines.push('ייפתח חלון היצוא עם הפרטים שהכולל מבקש'); return r; }
      var se = sedarim(P); S.forEach(function (q) { if (has(s0, q[1])) secs.push(q[0]); }); if (has(s0, '«(?:הכול|הכל|כל הנתונים)»')) secs = S.map(function (q) { return q[0]; }).reverse(); if (!secs.length) secs = (se.length ? null : (A.pages[page] || {}).exp) || ['sedarim'];
      var fmt = has(s0, '«[בלכ]?-?(?:אקסל|xlsx|excel|Excel)»') ? 'xlsx' : has(s0, '«[בלכ]?-?(?:וורד|word|Word|docx)»') ? 'docx' : has(s0, '(?:html|HTML)') ? 'html' : has(s0, '«(?:הדפס|תדפיס|להדפיס|הדפסה|הדפסת)»|[Pp][Dd][Ff]|PDF') ? 'print' : 'xlsx';
      var g = range(P) || { keys: A.month(A.today(), (A.peek('a:conf') || {}).calendar).keys, label: A.month(A.today(), (A.peek('a:conf') || {}).calendar).label }, NM = { sedarim: 'שמירת סדרים', done: 'מה למדתי', hesbon: 'בואו חשבון', timer: 'טיימר', daily: 'קביעויות', plan: 'תכנון', tasks: 'משימות', events: 'אירועים', frames: 'מסגרות', money: 'חשבון כספי', graphs: 'סיכום וגרפים' };
      a = act('exp', '', { secs: secs, keys: g.keys, sids: se.length && !se.all ? se.map(function (s) { return s.id; }) : null }); fmt = a.d.fmt = ask(a, 'fmt', 'צורה', [['xlsx', 'אקסל'], ['docx', 'וורד'], ['print', 'הדפסה / PDF'], ['html', 'HTML']], fmt);
      a.title = 'יצוא: ' + (secs.length > 9 ? 'כל הנתונים' : secs.map(function (i) { return NM[i] || i; }).join(', ')); a.lines.push(g.label || PL.label(g.keys)); if (a.d.sids) a.lines.push('רק ' + se.map(function (s) { return s.name; }).join(' ו')); return r;
    }

    function marks() {
      var L = MK.defs().filter(function (q) { return q.on; }), hit = null, se;
      if (has(s0, '«ה?מוסר»')) { var am = byId('am'), pm = byId('pm'); if (!am && !pm) return false; var two = has(s0, '«בוקר וערב»|«בבוקר ובערב»'), wh = has(s0, '«ב?ה?ערב»|«בלילה»') ? 'pm' : has(s0, '«ב?ה?בוקר»') ? 'am' : ''; if (!two && !wh && dur({ s: P.s })) return false; d = when(-1); if (!d.k || d.k > A.today()) return false; a = act('mark', '', { k: d.k, ids: [] }); if (two) a.d.ids = ['am', 'pm']; else a.d.ids = [wh || ask(a, 'mus', 'איזה מוסר?', [['am', 'בוקר'], ['pm', 'ערב']], A.nowMin() < 900 ? 'am' : 'pm')]; a.title = '✓ ' + a.d.ids.map(function (i) { return (byId(i) || {}).name || i; }).join(' ו'); a.lines.push(day(d.k)); cx.k = d.k; return true; }
      L.forEach(function (q) { var n = strip(norm(q.name)); if (n.length > 1 && !hit && rx('«[ובלה]?' + esc(n).split('').join('["\']?') + '»').test(P.s)) hit = q; }); if (!hit) return false;
      se = sedarim(P); d = when(-1); if (!d.k || d.k > A.today()) return false; a = act('mark', '✓ ' + hit.name, { k: d.k, ids: [hit.id] }); if (hit.per === 'seder') { var on = SD.on(d.k).filter(function (s) { return MK.inSeder(hit, s); }); a.d.sids = (se.length ? se : cx.s && cx.s.length ? cx.s : on).map(function (s) { return s.id; }); a.lines.push(a.d.sids.map(function (i) { return SD.byId(i).name; }).join(', ') || 'אין סדר מתאים ביום הזה'); } a.lines.push(day(d.k)); cx.k = d.k; return true;
      function byId(i) { return L.filter(function (q) { return q.id === i; })[0]; }
    }
    function words(s) { return strip(norm(s)).split(/[\s,.:;\-]+/).filter(function (w) { return w.length > 1 && !/^(?:את|של|על|עם|כל|יום|יומי|יומית)$/.test(w); }); }
    function hits(s, inn) { var w = words(s), h = strip(inn).split(/[\s,.:;\-]+/); return w.length && w.every(function (q) { return h.some(function (z) { return z === q || z.replace(/^[ובלמהש]/, '') === q; }); }); }
    function matchGoal() { return ((A.peek('a:conf') || {}).goals || []).filter(function (g) { return !g.off && strip(s0).indexOf(strip(norm(g.text))) >= 0 || hits(g.text, s0) && words(g.text).length > 1; })[0]; }
    function matchTask() { var q = s0.replace(/^\S+ (?:את )?(?:המשימה )?/, ''); return (A.peek('a:tasks') || []).filter(function (x) { return !x.done && (hits(q, norm(x.t)) || hits(x.t, s0)); })[0]; }

    function hesbon() {
      var V = { sleep: 'ישנתי|שינה', meal: 'אכלתי|אכילה|ארוחה|ארוחת \\S+', road: 'נסעתי|נסיעה', tefila: 'התפללתי|תפילה|שחרית|מנחה|ערבית|מעריב', family: 'עם הילדים|עם המשפחה|עזרתי בבית|בבית', work: 'עבדתי|עבודה|סידורים|קניות', talk: 'דיברתי|פטפטתי|שוחחתי', screen: 'טלפון|במחשב', rest: 'נחתי|מנוחה', smear: 'בזבזתי|התבזבז|נמרח' }, C = HS.cats(), hit = null;
      C.forEach(function (q) { if (q.study || hit) return; var n = q.name.split(/\s*[\/]\s*/).map(function (z) { return esc(norm(z)); }).join('|'); if (rx('«[ובהל]?(?:' + n + (V[q.id] ? '|' + V[q.id] : '') + ')»').test(P.s)) hit = q; }); if (!hit || has(s0, '«(?:למדתי|סדר)»')) return false;
      var z = { s: P.s }, h = hours(z), du, st; if (!h) { du = dur(z); st = du && clock(z); if (!st) return false; }
      P.s = z.s; d = when(-1); if (!d.k || d.k > A.today()) return false; var f, e; if (h) { f = h[0].m; e = h[1].m; if (h[0].amb || h[1].amb) { var op = []; (h[0].amb ? [f, (f + 720) % 1440] : [f]).forEach(function (a) { (h[1].amb ? [e, (e + 720) % 1440] : [e]).forEach(function (b) { var L = (b - a + 1440) % 1440; if (L && L <= 720) op.push([a, b, L]); }); }); var pref = hit.id === 'sleep' ? function (q) { return q[0] >= 780 && q[0] <= 1020 ? 0 : q[0] >= 1260 || q[0] < 360 ? 1 : 5; } : function (q) { return q[0] >= 420 && q[0] < 1380 ? 0 : 5; }; var fu = function (q) { return d.k === A.today() && q[0] + q[2] > A.nowMin() + 10 ? 1 : 0; }; op.sort(function (a, b) { return (a[2] - b[2]) || fu(a) - fu(b) || (pref(a) - pref(b)); }); var sh = op.filter(function (q) { return q[2] === op[0][2]; }); f = sh[0][0]; e = sh[0][1]; a = act('hes', '', {}); if (sh.length > 1) { x = ask(a, 'hs', 'השעות', sh.map(function (q) { return [q[0] + '-' + q[1], t2(q[0]) + '–' + t2(q[1])]; }), f + '-' + e).split('-'); f = +x[0]; e = +x[1]; } } } else { f = st.amb && st.m < 420 ? st.m + 720 : st.m; e = (f + du) % 1440; }
      a = r[0] || act('hes', '', {}); a.title = 'בואו חשבון: ' + hit.name; a.d = { k: d.k, cat: hit.id, f: f, t: e <= f ? e + 1440 : e }; a.lines.push(day(d.k) + ', ' + t2(f) + '–' + t2(e)); cx.k = d.k; return true;
    }

    // סדרים שנזכרו, או מהמשפט הקודם
    function reason() { return take(P, '«(?:כי|בגלל ש?|מחמת|עקב|משום ש?|מפני ש?|בעקבות) ?(.+)$', function (m) { return tidy(m[1]).replace(/^(?:הייתי|היה לי|יש לי|הייתה לי|היתה לי) /, '') || null; }); }
    function absent() {
      var fut = has(s0, '«(?:לא אהיה|לא אגיע|לא אוכל להגיע|לא אבוא|אעדר|איעדר|אחסיר)»'), why = reason(), se = sedarim(P), mu = multi(P, fut ? 1 : -1), dd = mu ? null : when(fut ? 1 : -1), keys = mu ? mu.keys : dd.k ? [dd.k] : [A.today()]; if (se.length > 1 || se.all) se.many = 1;
      if (!why) { x = tidy(P.s.replace(rx('«(?:לא הייתי|לא הגעתי|לא באתי|לא למדתי|לא נכנסתי|נעדרתי|החסרתי|חיסרתי|הפסדתי|חיסור|לא אהיה|לא אגיע|לא אוכל להגיע|לא אבוא|אעדר|איעדר|אחסיר|בכלל|כלל|היה|בכולל|אני)»', 'g'), ' ')); if (x && x.length < 60) why = x; }
      if (!se.length && cx.s && !dd) se = cx.s; var pairs = pair(keys, se.length && !se.all ? se : null); a = act('abs', 'חיסור', { pairs: pairs, why: why || '' }); if (dd) dateAsk(a, dd); listPairs(a, pairs, se); if (why) a.lines.push('הסיבה: ' + why); warnOver(a, pairs); cx.k = keys.length === 1 ? keys[0] : null; cx.s = se.length ? se : null; return r;
    }
    // [[יום, סדר]] — רק ימים שהסדר מתקיים בהם; סדר שנכתב בשמו ליום אחד — תמיד
    function pair(keys, se) { var o = []; keys.forEach(function (k) { var on = SD.on(k); (se || on).forEach(function (s) { if (on.indexOf(s) >= 0 || (se && keys.length === 1)) o.push([k, s.id]); }); }); return o; }
    function listPairs(a, pairs, se) {
      var ks = [], ss = []; pairs.forEach(function (p) { if (ks.indexOf(p[0]) < 0) ks.push(p[0]); if (ss.indexOf(p[1]) < 0) ss.push(p[1]); });
      if (!pairs.length) { a.lines.push(SD.list().length ? 'אין סדר ביום הזה. אפשר לכתוב איזה סדר' : 'עוד לא הוגדרו סדרים. למשל: ״סדר חדש סדר א׳ מ9 עד 1 ימים א-ה״'); a.need.push({ q: '', input: '' }); return; }
      a.title += ': ' + ss.map(function (i) { return SD.byId(i).name; }).join(', '); a.lines.push(ks.length === 1 ? day(ks[0]) : ks.length + ' ימים: ' + ks.map(function (k) { return A.DOWS[A.wd(k)] + ' ' + A.heb(k); }).join(', '));
    }
    function recText(k, id) { var r0 = SD.rec(k, id); return r0.abs ? 'חיסור' : r0.in ? r0.in + '–' + (r0.out || '…') : r0.min ? A.dur(r0.min) : ''; }
    function warnOver(a, pairs) { var l = pairs.filter(function (p) { return recText(p[0], p[1]); }); if (l.length) a.lines.push('יחליף רישום קיים: ' + l.slice(0, 3).map(function (p) { return SD.byId(p[1]).name + ' ' + recText(p[0], p[1]); }).join(', ') + (l.length > 3 ? ' ועוד' : '')); }

    function study() {
      var today = A.today(), late = has(s0, '«ו?(?:איחרתי|אחרתי|באיחור|איחור)»'), brk = has(s0, '«ה?ל?הפסקה»|«יצאתי באמצע»'), inV = has(s0, '«ו?(?:נכנסתי|הגעתי|התחלתי|כניסה)»'), outV = has(s0, '«ו?(?:יצאתי|סיימתי|יציאה)»') && !brk, learn = has(s0, '«ו?(?:למדתי|הספקתי|חזרתי על)»'), was = has(s0, '«ו?(?:הייתי|נכחתי|ישבתי)»');
      var why = late || inV || outV ? reason() : null, now = !!take(P, '«(?:עכשיו|כעת|הרגע)»'), full = !!take(P, '«(?:מלא|מלאים|במלואו|במלואם|את כל הסדר|כל הסדר|מתחילתו ועד סופו)»');
      var se = sedarim(P), qty = learn ? amountPlan() : null, h = hours(P), tin, tout, du;
      if (!h && inV && outV) { var i = P.s.search(rx('«(?:ו?יצאתי|ו?סיימתי|ו?יציאה)»')), L = { s: P.s.slice(0, i) }, R = { s: P.s.slice(i) }; tin = clock(L); tout = clock(R); P.s = L.s + ' ' + R.s; }
      else if (!h && (inV || late)) { tin = late && !/בשעה|\d:|בבוקר|ב-?\d/.test(P.s) ? null : clock(P); } else if (!h && outV) tout = clock(P);
      if (h || tin || tout) { var pt = take(P, '«(' + PART + ')»', function (m) { return m[1]; }); if (pt) (h || [tin, tout]).forEach(function (z) { if (!z || !z.amb) return; if (/לילה|ערב|חצות/.test(pt) && z.m >= 300 && z.m < 720) { z.m += 720; z.amb = false; } else if (/אחה|צהר/.test(pt) && !/לפני/.test(pt) && z.m < 660) { z.m += 720; z.amb = false; } else if (/בוקר/.test(pt)) z.amb = false; }); }
      du = dur(P); var mu = multi(P, -1), dd = mu ? null : when(-1); if (dd && dd.bad) dd = { k: today, bad: dd.bad }; var keys = mu ? mu.keys : [dd.k], k0 = keys[keys.length - 1]; if (dd && dd.part && h) { if (/ערב|לילה/.test(dd.part)) h.forEach(function (z) { if (z.amb && z.m < 720 && z.m >= 300) { z.m += 720; z.amb = false; } }); }
      if (!se.length && cx.s && !mu && dd.dflt && !h) se = cx.s;
      var txt = tidy(P.s.replace(rx('«ו?(?:נכנסתי|הגעתי|התחלתי|כניסה|יצאתי|סיימתי|יציאה|הייתי|נכחתי|ישבתי|למדתי|הספקתי|איחרתי|אחרתי|באיחור|איחור|הפסקה|להפסקה|באמצע|עשיתי|בכולל|לכולל|ללמוד|לסדר|בסדר|הסדר|סדר|מלא|בזמן|של)»', 'g'), ' ')); if (txt.length < 2 || (qty && /^(?:את )?(?:ההספק|של היום)/.test(txt))) txt = '';
      if (dd && dd.k > today) { a = act('seder', 'רישום ליום שעוד לא הגיע', {}); a.lines.push(day(dd.k)); a.need.push({ q: '', input: '' }); return r; }
      cx.k = mu ? null : k0;

      if (h && dd && dd.dflt && !cx.k0) { var ft = cand(h).filter(function (c) { return c[0] <= A.nowMin() + 10; }).length === 0; if (ft && cand(h).length) { var yk = A.add(today, -1), dk = pickAsk('yd', 'איזה יום?', [[yk, 'אתמול'], [today, 'היום']], yk); k0 = dk.v; keys = [k0]; cx.k = k0; dd.day = dk; } }

      // הסדר, כשלא נכתב
      if (!se.length && !(learn && !h && !full && !inV)) {
        var on = SD.on(k0), g = null, ref = h ? h[0] : tin || tout; if (h) g = overlap(on, k0, h); else if (ref) g = nearSeder(on.filter(function (s) { return s.kind !== 'flex'; }), k0, ref, !tin && !!tout); else if (k0 === today && outV) g = on.filter(function (s) { var q = SD.rec(today, s.id); return q.open || (q.in && !q.out); })[0]; else if (k0 === today && late) g = on.filter(function (s) { var f = A.toMin(SD.eff(today, s).from); return s.kind !== 'flex' && f != null && f <= A.nowMin(); }).sort(function (a, b) { return sFrom(b) - sFrom(a); })[0]; else if (k0 === today && (inV || brk)) g = SD.running(today) || on.filter(function (s) { var e = SD.eff(today, s), f = A.toMin(e.from), z = A.toMin(e.to), n = A.nowMin(); return f != null && z != null && n >= f - 30 && n < (z < f ? z + 1440 : z); })[0];
        if (g) { if (h) { var pk = pickAsk('sd', 'איפה לרשום?', on.map(function (s) { return [s.id, s.name]; }).concat([['-', 'לימוד מחוץ לסדרים']]), g.id); se = pk.v === '-' ? [] : [SD.byId(pk.v)]; se.ask = pk; } else se = [g]; }
        else if (was && !h && !tin && !du) { se = on.slice(); se.all = true; }
        else if (!h && on.length) { a = act('seder', 'רישום ' + (outV ? 'יציאה' : 'כניסה') + ' — לאיזה סדר?', {}); var c0 = CH[key('sd2')]; a.ask.push({ key: key('sd2'), q: 'הסדר', opts: on.map(function (s) { return [s.id, s.name]; }), cur: c0 }); if (!c0) { a.need.push({ q: '', input: '' }); return r; } r.pop(); se = [SD.byId(c0)]; se.ask = a.ask[0]; }
      }

      // למדתי בלי סדר ובלי נוכחות: שעות ← טיימר, משך ← תוספת ליום, תוכן ← מה עשיתי
      if (!se.length) {
        if (h) { var hh = pin(h, null); a = act('timer+', 'לימוד מחוץ לסדרים: ' + t2(hh[0]) + '–' + t2(hh[1]), { k: k0, s: t2(hh[0]), e: t2(hh[1]), m: (hh[1] - hh[0] + 1440) % 1440 }); if (hh.alt) { x = ask(a, 'th', 'השעות', hh.alt, hh[0] + '-' + hh[1]).split('-').map(Number); a.d.s = t2(x[0]); a.d.e = t2(x[1]); a.title = 'לימוד מחוץ לסדרים: ' + a.d.s + '–' + a.d.e; } }
        else if (du && !late) { a = act('ex', 'לימוד מחוץ לסדרים: ' + A.dur(du), { k: k0, m: du, n: 'לימוד' + (txt ? ' — ' + txt : '') }); }
        if (a && txt && a.type === 'timer+') a.d.w = txt; if (!a && txt && learn) a = act('w', 'מה למדתי', { k: k0, id: '*', text: txt }); if (a) { if (se.ask) a.ask.unshift(se.ask); if (txt) a.lines.push(txt); a.lines.push(day(k0)); if (dd) dateAsk(a, dd); }
        if (a && dd && dd.day) a.ask.unshift(dd.day); plus(); return r.length ? r : unknown();
      }

      var pairs = pair(keys, se.all ? null : se), one1 = pairs.length === 1 && SD.eff(pairs[0][0], SD.byId(pairs[0][1])); cx.s = se.slice();
      if (brk) { a = act('seder', 'הפסקה', { pairs: pairs, brk: du }); listPairs(a, pairs, se); if (!du) { x = need(a, 'bk', 'כמה דקות?', 'number'); if (x) du = a.d.brk = +x; } if (du) a.lines.push('הפסקה של ' + du + ' דקות'); return r; }
      // רק תוכן הלימוד, בלי שעות
      if (learn && !h && !tin && !tout && !full && !was && !late && !du && txt) {
        a = act('w', 'מה למדתי', { k: k0, id: pairs.length ? pairs[0][1] : '*', text: txt }); listPairs(a, pairs.slice(0, 1), se); a.lines.push(txt); var p0 = pairs[0]; if (p0 && !recText(p0[0], p0[1]) && one1 && one1.kind !== 'flex' && ask(a, 'wf', 'הסדר עוד לא נרשם. לרשום גם נוכחות?', [['', 'לא'], ['1', 'כן, סדר מלא']], '')) act2(p0); plus(); return r;
      }
      a = act('seder', '', { pairs: pairs }); if (se.ask) a.ask.push(se.ask); a.title = 'שמירת סדרים'; listPairs(a, pairs, se); if (dd) dateAsk(a, dd); if (dd && dd.day) a.ask.push(dd.day); if (!pairs.length) return r;
      var D = a.d, isFlex = one1 && one1.kind === 'flex';
      if (h) { var z = pin(h, one1); D.in = t2(z[0]); D.out = t2(z[1]); }
      else {
        if (tin) D.in = t2(fit(tin, one1 ? A.toMin(one1.from) : null)); if (tout) D.out = t2(fit(tout, one1 ? A.toMin(one1.to) : null));
        if (late && !tin) { if (!du) { x = need(a, 'lt', 'כמה דקות איחור?', 'number'); if (x) du = +x; } if (du) { D.late = du; if (one1 && one1.from) D.in = t2(A.toMin(one1.from) + du); } }
        else if (inV && !tin && !outV) { if (now || k0 === today) D.in = t2(A.nowMin()); else D.full = true; } else if (outV && !tout && !inV) { if (now || k0 === today) D.out = t2(A.nowMin()); else D.full = true; }
        else if (du && !tin && !tout) D.min = du; else if (!tin && !tout) D.full = true;
      }
      if (D.out && !D.in && one1 && !isFlex && !SD.rec(k0, one1.id).in) D.fill = ask(a, 'fi', 'לא נרשמה כניסה. להוסיף כניסה בזמן?', [['1', 'כן, ' + one1.from], ['', 'לא']], '') === '1';
      if (D.full && one1 && isFlex) { D.full = false; x = need(a, 'fl', 'כמה דקות לימוד?', 'number'); if (x) D.min = +x; }
      if (D.full && k0 === today && (se.all || mu)) { D.pairs = pairs = pairs.filter(function (p) { return p[0] !== today || A.toMin(SD.eff(p[0], SD.byId(p[1])).from) <= A.nowMin(); }); a.title = 'שמירת סדרים'; a.lines = []; listPairs(a, pairs, se); if (!pairs.length) return r; }
      if (D.full) a.lines.push('נוכחות מלאה, לפי שעות הסדר' + (one1 && one1.from ? ' (' + one1.from + '–' + one1.to + ')' : '')); else if (D.late && !D.in) a.lines.push('איחור של ' + D.late + ' דקות'); else if (D.min) a.lines.push('לימוד של ' + A.dur(D.min)); else a.lines.push([D.in ? 'כניסה ' + D.in : '', D.out ? 'יציאה ' + D.out : ''].filter(Boolean).join(', ') + (D.late ? ' (איחור של ' + D.late + ' דקות)' : ''));
      if (D.in && k0 === today && !D.out && A.toMin(D.in) > A.nowMin() + 5 && !(one1 && A.toMin(one1.to) < A.toMin(one1.from))) a.lines.push('שימו לב: השעה עוד לא הגיעה');
      if (why) { D.why = why; a.lines.push('הסיבה: ' + why); } else if (txt) { if (late) { D.why = txt; a.lines.push('הסיבה: ' + txt); } else { D.w = txt; a.lines.push('מה למדתי: ' + txt); } }
      if ((D.in || D.full || D.min) && !isFlex) warnOver(a, pairs); plus(); return r;

      function act2(p) { act('seder', 'שמירת סדרים: ' + SD.byId(p[1]).name, { pairs: [p], full: true }).lines.push('נוכחות מלאה, ' + day(p[0])); }
      function pickAsk(k, q, opts, def) { var v = CH[key(k)]; if (!opts.some(function (x) { return x[0] === v; })) v = def; return { key: key(k), q: q, opts: opts, cur: v, v: v }; }
      // התקדמות בתכנון לימוד: ״3 דפים בבבא קמא״
      function amountPlan() { var z = { s: P.s }, q = amount(z); if (!q && !has(s0, '«(?:את ההספק|את של היום|ההספק של היום)»')) return null; var L = (A.peek('a:plan') || []).filter(function (p) { return p.from <= today && p.to >= today && ST.state(p).done < (+p.total || 0); }), hit = L.filter(function (p) { return hits(p.what || p.name, s0) || hits(p.name, s0); })[0] || (L.length === 1 && (!q || L[0].unit === q.u) ? L[0] : null); return hit && (!q || hit.unit === q.u) ? { p: hit, n: q ? q.n : ST.todayAmount(hit) } : null; }
      function plus() { if (!qty || mu) return; var o0 = (qty.p.log || {})[k0]; act('plog', 'התקדמות בתכנון ״' + qty.p.name + '״: ' + qty.n + ' ' + qty.p.unit, { id: qty.p.id, k: k0, n: qty.n }).lines.push(day(k0) + (o0 ? ' (נוסף על ' + o0 + ' שכבר נרשמו)' : '')); }
      function cand(h, all) { var o = [], a = h[0], b = h[1]; (a.amb ? [a.m, (a.m + 720) % 1440] : [a.m]).forEach(function (f) { (b.amb ? [b.m, (b.m + 720) % 1440] : [b.m]).forEach(function (e) { var L = (e - f + 1440) % 1440; if (L && L <= 780) o.push([f, e, L]); }); }); if (!all && k0 === today) { var pa = o.filter(function (c) { return c[0] <= A.nowMin() + 10; }); if (pa.length) return pa; } return o; }
      function ov(c, s) { var f = A.toMin(s.from), e = A.toMin(s.to); if (f == null || e == null) return 0; if (e < f) e += 1440; var a = c[0], b = c[0] + c[2]; return Math.max(0, Math.min(b, e) - Math.max(a, f), Math.min(b + 1440, e) - Math.max(a + 1440, f)); }
      function pin(h, s) { var l = cand(h, !!s); if (!l.length) return [h[0].m, h[1].m]; if (s && s.from) { l.sort(function (a, b) { return (ov(b, s) - (b[2] - ov(b, s)) * .5) - (ov(a, s) - (a[2] - ov(a, s)) * .5); }); return l[0]; } var n = A.nowMin(); l.sort(function (a, b) { var past = function (c) { return k0 === today && c[0] + c[2] > n + 10 ? 1 : 0; }, nt = function (c) { return c[0] < 300 ? 1 : 0; }; return past(a) - past(b) || a[2] - b[2] || nt(a) - nt(b); }); var z = l[0], sm = l.filter(function (q) { return q[2] === z[2]; }); if (sm.length > 1) z.alt = sm.map(function (q) { return [q[0] + '-' + q[1], t2(q[0]) + '–' + t2(q[1])]; }); return z; }
      function overlap(on, k, h) { var b = null, z = 0; on.forEach(function (s0) { var s = SD.eff(k, s0); cand(h).forEach(function (c) { var v = ov(c, s); if (v >= c[2] / 2 && v - c[2] * .1 > z) { z = v - c[2] * .1; b = s0; } }); }); return b; }
    }

    function unknown() {
      r.length = 0; var v = CH[key('as')] || (/tasks/.test(page) || /^ל[א-ת]{3,} /.test(s0) ? 'task' : /done/.test(page) ? 'w' : ''), d0 = date({ s: P.s }, 1); if (!v && d0 && d0.k && d0.k > A.today()) v = 'event';
      if (v === 'task') task(); else if (v === 'event') event('other'); else if (v === 'w') { d = when(-1); act('w', 'מה למדתי', { k: d.k, id: '*', text: tidy(P.s) }).lines.push(tidy(P.s), day(d.k)); } else if (v === 'note') { d = when(-1); act('note', 'הערה ל' + day(d.k), { k: d.k, text: tidy(P.s) }).lines.push(tidy(P.s)); } else { a = act('open', 'לא הבנתי את המשפט הזה', { q: tidy(s0), no: true }); }
      r[0].ask.unshift({ key: key('as'), q: 'לרשום כ', opts: [['task', 'משימה'], ['event', 'אירוע'], ['w', 'מה למדתי'], ['note', 'הערה ליום']], cur: v }); return r;
    }
  }
  return { parse: parse, clauses: clauses, date: date, clock: clock, hours: hours, dur: dur, range: range, tidy: tidy, sedarim: sedarim, day: day, norm: norm };
})();
