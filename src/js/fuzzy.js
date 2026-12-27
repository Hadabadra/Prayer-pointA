/* אברך — סלחנות לשגיאות כתיב בכתיבה החופשית ובחיפוש: אות חסרה, מיותרת, מוחלפת או הפוכה, אותיות שנשמעות דומה, ומקלדת באנגלית.
   הטקסט המקורי נבדק קודם. התיקון נכנס רק כשהמשפט לא הובן, ומוצג למשתמש לפני הרישום. */
'use strict';

var FZ = (function () {
  var KEY = { t: 'א', c: 'ב', d: 'ג', s: 'ד', v: 'ה', u: 'ו', z: 'ז', j: 'ח', y: 'ט', h: 'י', f: 'כ', k: 'ל', n: 'מ', b: 'נ', x: 'ס', g: 'ע', p: 'פ', m: 'צ', e: 'ק', r: 'ר', a: 'ש', ',': 'ת', l: 'ך', o: 'ם', i: 'ן', ';': 'ף', '.': 'ץ', w: "'", q: '/' };
  var SAME = ['אעה', 'טת', 'כחק', 'סש', 'בו', 'סצ', 'גז'], END = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  var WORDS = ('מבחן בחינה חתונה חתונת שמחה אירוע פגישה תזכורת להזכיר תזכיר משימה חברותא שיעור חבורה מלגה הוצאה הכנסה שילמתי קיבלתי קניתי תרמתי נכנסתי הגעתי התחלתי יצאתי סיימתי הייתי למדתי איחרתי נעדרתי החסרתי הפסקתי הספקתי השלמתי עשיתי ישבתי נכחתי סימנתי אהיה אגיע אתמול שלשום היום מחר מחרתיים בבוקר בצהריים בערב בלילה הצהריים ראשון שני שלישי רביעי חמישי שישי שבת שבוע שבועיים חודש חודשיים ימים יומיים שעה שעתיים שעות דקות חצי רבע הערה קביעות קבלה טיימר תתחיל להתחיל תעצור לעצור עצור ייצוא יצוא הדפסה להדפיס הדפס דוח אקסל וורד הסדרים סדרים תתקשר להתקשר תחייג לחייג חייג לצלצל צלצל לתכנן תכנון לסיים לפתוח תפתח פתח לחפש חפש תחפש חיפוש איתור לאתר ספר תוסף באוצריא בספרייה שמירת להעביר לשלוח כמה מתי ביום יום הבא הבאה שלום שלי שלו שלה שלהם עם על של את לי כל זה גם רק עוד אין יש היה לא אחר אחרי לפני בין כמו דף פרק סימן בבית בית כולל בכולל לכולל').split(' ');
  function base(s) { return s.replace(/["'׳״]/g, '').replace(/[ךםןףץ]/g, function (c) { return END[c]; }); }
  function sub(a, b) { return a === b ? 0 : SAME.some(function (g) { return g.indexOf(a) >= 0 && g.indexOf(b) >= 0; }) ? .5 : 1; }
  function gap(s, i) { return 'וי'.indexOf(s[i]) >= 0 || s[i] === s[i - 1] ? .5 : 1; }
  function dist(a, b) {
    a = base(a); b = base(b); var d = [[0]], i, j; for (i = 1; i <= a.length; i++) d[i] = [d[i - 1][0] + gap(a, i - 1)]; for (j = 1; j <= b.length; j++) d[0][j] = d[0][j - 1] + gap(b, j - 1);
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + gap(a, i - 1), d[i][j - 1] + gap(b, j - 1), d[i - 1][j - 1] + sub(a[i - 1], b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + .5); }
    return d[a.length][b.length];
  }
  function limit(n) { return n <= 2 ? 0 : n === 3 ? .5 : n <= 6 ? 1 : 1.5; }
  // המילה הקרובה, ורק אם אין שתיים קרובות באותה מידה. תחילית (ו, ב, ל, ה…) נשמרת
  function word(w, L) {
    if (w.length < 3 || !/^[א-ת"']+$/.test(w)) return w; var known = function (x) { return L.indexOf(x) >= 0; }; if (known(w) || /^[ובלמהשכ]/.test(w) && known(w.slice(1)) || /^[ובלמהשכ]{2}/.test(w) && known(w.slice(2))) return w;
    var best = null, two = false, go = function (pre, x) { if (x.length < 3) return; L.forEach(function (v) { if (Math.abs(v.length - x.length) > 2) return; var z = dist(x, v); if (z > limit(Math.min(v.length, x.length))) return; z += pre ? .1 : 0; if (!best || z < best.z) { two = !!best && best.z - z < .1 && best.w !== pre + v; best = { z: z, w: pre + v }; } else if (z - best.z < .1 && best.w !== pre + v) two = true; }); };
    go('', w); if (/^[ובלמהשכ]/.test(w)) go(w[0], w.slice(1)); return best && !two ? best.w : w;
  }
  function fix(s, L) { L = L || WORDS; return s.replace(/[א-ת"']+/g, function (w) { return word(w, L); }); }
  // מילות יום שנכתבו בשגיאה: בלי התיקון הרישום היה נכנס ליום אחר
  var DAYS = ['אתמול', 'שלשום', 'מחרתיים'];
  function days(s) { return s.replace(/[א-ת]{4,}/g, function (w) { if (WORDS.indexOf(w) >= 0) return w; var h = DAYS.filter(function (d) { return Math.abs(d.length - w.length) < 2 && w[0] === d[0] && dist(w, d) <= 1; }); return h.length === 1 ? h[0] : w; }); }
  function kb(s) { return /[א-ת]/.test(s) || !/[a-z]{2}/i.test(s) || /https?:|@|\.(?:com|org|il)\b/i.test(s) ? s : s.toLowerCase().replace(/[a-z,;.]/g, function (c) { return KEY[c] || c; }); }
  return { dist: dist, fix: fix, word: word, kb: kb, days: days, limit: limit, WORDS: WORDS };
})();
