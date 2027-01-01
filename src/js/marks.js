/* אברך — הסימונים של המשתמש (מוסר בוקר, מוסר ערב, תענ״ד וכל סימון אחר), ומה מוצג בעמודים.
   a:conf.mk = [{ id, name, sign, time, min, per:'day'|'seder', sids, on, board, sum, count, pop: תזכורת קופצת בשעה, snd, ref: ספר לפתיחה }]
   ערך ביום: am/pm — ב-day.musar, tanad — ב-day.s[סדר].tanad (כמו בגרסאות הקודמות), והשאר ב-day.mk / day.s[סדר].mk. שעה בפועל — day.mt[id], רק אם המשתמש כתב אותה (#250).
   תוספת חד־פעמית ליום — day.ex = [{ n, t, m, sid }]. */
'use strict';

var MK = (function () {
  function conf() { return A.peek('a:conf') || {}; }
  function defs() {
    var c = conf(), m = c.marks || {}; if (c.mk) return c.mk;
    return [{ id: 'am', name: 'מוסר בוקר', sign: 'מ', per: 'day', on: m.musar !== false, board: true, sum: true }, { id: 'pm', name: 'מוסר ערב', sign: 'ע', per: 'day', on: m.musar !== false, board: true, sum: true },
      { id: 'tanad', name: 'תענ״ד', sign: 'ת', per: 'seder', on: m.tanad !== false, board: m.tanadBoard !== false, sum: true }];
  }
  function pops() { return ofDay().filter(function (m) { return m.pop && m.time; }); }
  function byId(id) { return defs().filter(function (m) { return m.id === id; })[0]; }
  function ofDay() { return defs().filter(function (m) { return m.on && m.per !== 'seder'; }); }
  function ofSeder(s) { return defs().filter(function (m) { return m.on && m.per === 'seder' && inSeder(m, s); }); }
  // בתענ״ד ברירת המחדל: סדר ג׳ וסדר גמיש כבויים. בסימון אחר — כל הסדרים, אלא אם נבחרו
  function inSeder(m, s) { if (m.id === 'tanad') return s.tanad == null ? !(s.kind === 'flex' || /ג[׳']?$/.test(s.name || '')) : !!s.tanad; return !m.sids || m.sids.indexOf(s.id) >= 0; }
  function val(d, m, sid) {
    if (m.per === 'seder') { var r = (d.s && d.s[sid]) || {}; return m.id === 'tanad' ? !!r.tanad : !!(r.mk && r.mk[m.id]); }
    return m.id === 'am' || m.id === 'pm' ? !!(d.musar && d.musar[m.id]) : !!(d.mk && d.mk[m.id]);
  }
  function put(d, m, sid, v) {
    if (m.per === 'seder') { d.s = d.s || {}; var r = d.s[sid] = d.s[sid] || {}; if (m.id === 'tanad') { if (v) r.tanad = true; else delete r.tanad; return; } r.mk = r.mk || {}; if (v) r.mk[m.id] = 1; else delete r.mk[m.id]; return; }
    if (m.id === 'am' || m.id === 'pm') { d.musar = d.musar || {}; d.musar[m.id] = !!v; return; }
    d.mk = d.mk || {}; if (v) d.mk[m.id] = 1; else delete d.mk[m.id];
  }
  // כמה פעמים סומן היום (בסימון לכל סדר — מספר הסדרים)
  function times(d, m, ss) { return m.per === 'seder' ? ss.filter(function (s) { return inSeder(m, s) && val(d, m, s.id); }).length : val(d, m) ? 1 : 0; }
  // דקות שנספרות בלימוד: סימון שהוגדר ״נספר״, ותוספת חד־פעמית עם דקות
  function minutes(d, ss) {
    return defs().reduce(function (a, m) { return a + (m.on && m.count && m.min ? times(d, m, ss) * m.min : 0); }, 0) + (d.ex || []).reduce(function (a, x) { return a + (x.c && x.m ? x.m : 0); }, 0);
  }
  function sign(m) { return m.sign || String(m.name || '•').slice(0, 1); }
  function exText(x) { return x.n + (x.t ? ' ' + x.t : '') + (x.m ? ' (' + A.dur(x.m) + ')' : ''); }

  // ------------------------------------------------------------ מה מוצג: כל פרט אפשר להסתיר
  var SHOW = [['hesbon', 'בואו חשבון', [['hsNone', '״לא סומן״ בסרגל השעות שלמעלה'], ['hsAuto', 'מילוי הלימוד מעצמו מהסדרים ומהטיימר'], ['hsText', 'התיבה ״מה עשיתי היום״'], ['hsTips', '״שימו לב״: סתירות והצעות'], ['hsWeek', 'השבוע לפי קטגוריות']]], ['sedarim', 'עמוד שמירת סדרים', [['easy', 'השורה על התוסף ״שמירת סדרים״'], ['sdx', 'תמונת המצב: נוכחות, רצף והסדר שפועל עכשיו'], ['today', 'שורת ״היום״ — כניסה ויציאה'], ['todayMarks', 'הסימונים והיעדים בשורת ״היום״'], ['askTime', 'כפתור ״בשעה…״ לרישום כניסה או יציאה בשעה אחרת'], ['was', 'כפתור ״הייתי״: מילוי כל שעות הסדר בלחיצה, ולחיצה נוספת מבטלת'], ['views', 'תצוגות שמורות'], ['sums', 'שורת הסיכום'], ['perSeder', 'סיכום לכל סדר'], ['legend', 'מקרא הסימנים']]],
    ['sums', 'שורת הסיכום', [['cMin', 'שעות לימוד'], ['cDays', 'ימים עם לימוד'], ['cFull', 'סדרים מלאים'], ['cLate', 'איחורים'], ['cPart', 'חלקיים'], ['cAbs', 'חיסורים'], ['cEx', 'תוספות חד־פעמיות'], ['cGoal', 'ימים ביעד'], ['cGoals', 'יעדים אישיים']]],
    ['board', 'בלוח ובטבלה', [['gDate', 'התאריך הלועזי'], ['hol', 'שמות החגים, הצומות ובין הזמנים'], ['chips', 'הסדרים בלוח'], ['chipT', 'השעות שנרשמו בכל סדר, בקטן, בלוח'], ['tot', 'סך הלימוד ביום'], ['note', 'הערות'], ['hes', 'קישור לבואו חשבון']]], ['more', 'עוד', [['splash', 'עמוד הכניסה בפתיחת התוסף'], ['streak', 'רצף ימי לימוד בעמוד הבית'], ['recent', '״להמשיך ללמוד״ בעמוד הבית: הספרים האחרונים באוצריא'], ['cmp', 'השוואה לתקופה הקודמת בסיכום וגרפים'], ['mail', 'שליחת הסיכום במייל'], ['report', 'כפתורי דיווח ושליחה במסגרת'], ['tkHome', 'תזכורת בעמוד הבית למשימות שהגיע זמנן']]],
    ['day', 'בחלונית היום', [['dBrk', 'הפסקה'], ['dAbs', 'חיסור'], ['dWhy', 'סיבה'], ['dNote', 'הערה לסדר'], ['dTime', 'השעה של כל סימון'], ['dEx', 'הוספה חד־פעמית'], ['dDay', 'הערה ליום']]]];
  function show(k) { return (conf().show || {})[k] !== false; }
  var STD = { full: ['✓', 'מלא'], late: ['⏱', 'איחור'], part: ['◐', 'חלקי'], abs: ['✕', 'חיסור'], none: ['·', 'לא נרשם'], future: ['', ''] };
  function st(k) { var x = (conf().st || {})[k] || {}; return [x.s != null ? x.s : STD[k][0], x.n || STD[k][1]]; }
  return { pops: pops, defs: defs, byId: byId, ofDay: ofDay, ofSeder: ofSeder, inSeder: inSeder, val: val, put: put, times: times, minutes: minutes, sign: sign, exText: exText, SHOW: SHOW, show: show, st: st, STD: STD };
})();
