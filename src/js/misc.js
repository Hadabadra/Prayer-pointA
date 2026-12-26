/* אברך — טיימר, אשף הגדרה ראשון, חיפוש שקופץ למקום המדויק, תוספים קשורים, הגדרות, גיבוי, אודות והפעלה. */
'use strict';

var AW = (function () {
  var REL_BASE = A.REL, REPO = A.REPO, IDEA = A.IDEA;

  function dflt() {
    return { v: 6, sedarim: [], calendar: 'hebrew', dayStart: 0, late: { on: true, grace: 5 }, goal: { daily: 0, timerCounts: true }, goals: [],
      marks: { tanad: true, musar: true }, hesbon: { slot: 30, from: '05:00', to: '01:00' }, cats: [], home: 'home', nav: 'auto', chart: { kind: 'bar' }, backup: { auto: 'daily', last: '' }, wizardDone: false };
  }

  // ------------------------------------------------------------ טיימר
  var elapsed = TM.elapsed;
  function clock(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 3600) + ':' + A.pad(Math.floor(s / 60) % 60) + ':' + A.pad(s % 60); }
  async function timer(act) {
    var x = await TM.op(act); if (act === 'stop' || act === 'save') A.toast(x.saved ? 'נשמרו ' + A.dur(x.saved) + ' לימוד' : 'פחות מדקה, לא נשמר', x.saved ? 'ok' : '');
    tick(); if (/^(home|sedarim|hesbon|goals)$/.test(A.cur())) A.refresh();
  }
  function timerBtns() { var r = A.peek('a:run'), b = function (a, t, p) { return '<button type="button" class="a-btn' + (p ? ' is-pri' : '') + '" data-tm="' + a + '">' + t + '</button>'; }; return !r ? b('start', 'התחלה', 1) : (r.at ? b('pause', 'השהיה') : b('resume', 'המשך', 1)) + b('save', 'שמירה וממשיך') + b('stop', 'עצירה ושמירה'); }
  function tick(el) {
    var big = el && el.querySelector ? el.querySelector('#gl-clock') : A.$('gl-clock'), r0 = A.peek('a:run'); if (big) big.textContent = r0 ? clock(elapsed(r0)) + (r0.at ? '' : ' — מושהה') : '0:00:00';
    var r = A.peek('a:run'), b = A.$('a-timer'); if (!b) return;
    b.classList.toggle('is-run', !!(r && r.at)); b.classList.toggle('is-pause', !!(r && !r.at));
    b.querySelector('span').textContent = r ? clock(elapsed(r)) : '';
  }
  async function timerMenu() {
    var r = await A.get('a:run', null), tl = (await A.get('a:tl:' + A.ym(A.today()), {}))[A.today()] || [];
    var btn = function (a, t, pri) { return '<button type="button" class="a-btn' + (pri ? ' is-pri' : '') + '" data-v="' + a + '">' + t + '</button>'; };
    var b = '<p class="a-big">' + (r ? clock(elapsed(r)) + (r.at ? ' — פועל' : ' — מושהה') : 'הטיימר לא פועל') + '</p><p>' +
      (!r ? btn('start', 'התחלה', 1) : (r.at ? btn('pause', 'השהיה') : btn('resume', 'המשך', 1)) + btn('save', 'שמירה וממשיך') + btn('stop', 'עצירה ושמירה')) + '</p>' +
      (tl.length ? '<p class="muted">היום: ' + tl.map(function (x) { return x.s + '–' + x.e + ' (' + A.dur(x.m) + ')'; }).join(' · ') + '</p>' : '') + '<p class="muted">הזמן נספר ביעד היומי ובבואו חשבון.</p>';
    var res = await A.dialog('טיימר לימוד', b, [['סגירה', '']]); if (res.v) timer(res.v);
  }

  // ------------------------------------------------------------ אשף ראשון
  async function wizard() {
    var c = await A.get('a:conf', dflt()), steps = [
      { t: 'ברוכים הבאים', b: '<p>״אברך״ מרכז את חשבון היום של האברך: ״בואו חשבון״ של כל שעות היום, טבלת השעות של ״מקבלי עול תורה״, רישום הסדרים, יעדים ותכנון לימוד.</p><p>נגדיר כמה דברים — כל שלב אפשר לדלג ולהגדיר אחר כך בהגדרות.</p>' },
      { t: 'מקבלי עול תורה', b: '<p class="aw-ol"><img src="icon/ol.png" alt=""> לומדים בחבורת ״מקבלי עול תורה״? הטבלה החודשית תתמלא מעצמה מהרישומים.</p><label>המסלול <select id="w-ol"><option value="">לבחור…</option><option value="9">ט׳ שעות ביום</option><option value="10">י׳ שעות ביום</option><option value="0">איני בחבורה (העמוד יוסתר)</option></select></label><label class="sd-inl"><input type="checkbox" id="w-olr" checked> תזכורת לדווח בסוף החודש</label>',
        save: async function (x) { var v = x.querySelector('#w-ol').value, q = +v; if (!v) return; c.pg = c.pg || {}; if (q) { c.ol = Object.assign({}, c.ol, { q: q, on: true, rem: x.querySelector('#w-olr').checked }); if (c.pg.ol) delete c.pg.ol.off; } else c.pg.ol = Object.assign({}, c.pg.ol, { off: true }); } },
      { t: 'מסגרות', b: '<p>איפה לומדים? (כולל, חבורה, סדר ג׳…)</p><label>שם המסגרת <input type="text" id="w-fn" placeholder="כולל …"></label><label>סוג <select id="w-fk"><option>כולל</option><option>חבורה</option><option>סדר ג׳</option><option>שישי־שבת</option><option>אחר</option></select></label><label>מקום <input type="text" id="w-fp"></label>', save: async function (x) { var n = x.querySelector('#w-fn').value.trim(); if (!n) return; var l = await A.get('a:frames', []); l.push({ id: A.uid('f'), name: n, kind: x.querySelector('#w-fk').value, place: x.querySelector('#w-fp').value.trim(), pay: {} }); await A.set('a:frames', l); } },
      { t: 'סדרים', b: '<p>הסדרים הקבועים (אפשר להוסיף עוד אחר כך, גם סדרים גמישים):</p>' + [1, 2].map(function (i) { return '<fieldset class="sd-fs"><legend>סדר ' + A.gem(i) + '</legend><label>שם <input type="text" id="w-s' + i + 'n" value="סדר ' + A.gem(i) + '"></label><label>משעה <input type="time" id="w-s' + i + 'f"></label><label>עד <input type="time" id="w-s' + i + 't"></label></fieldset>'; }).join('') +
        '<div class="sf-days">' + A.DOW.map(function (d, i) { return '<label class="sd-inl"><input type="checkbox" data-wd="' + i + '"' + (i < 5 ? ' checked' : '') + '> ' + d + '</label>'; }).join('') + '</div><label class="sd-inl"><input type="checkbox" id="w-g"> גם סדר ג׳ גמיש (ערב, עד 1:45)</label>',
        save: async function (x) { var days = [].slice.call(x.querySelectorAll('[data-wd]:checked')).map(function (e) { return +e.dataset.wd; }), fr = (await A.get('a:frames', []))[0];
          [1, 2].forEach(function (i) { var f = x.querySelector('#w-s' + i + 'f').value, t = x.querySelector('#w-s' + i + 't').value; if (f && t) c.sedarim.push({ id: A.uid('s'), name: x.querySelector('#w-s' + i + 'n').value.trim() || 'סדר ' + A.gem(i), kind: 'fixed', from: f, to: t, days: days, since: A.month(A.today(), c.calendar).keys[0], frame: fr && fr.id }); });
          if (x.querySelector('#w-g').checked) c.sedarim.push({ id: A.uid('s'), name: 'סדר ג׳', kind: 'flex', from: '19:00', to: '02:00', max: 105, days: [0, 1, 2, 3, 4], since: A.month(A.today(), c.calendar).keys[0] }); } },
      { t: 'מעקב איחורים', b: '<label class="sd-inl"><input type="checkbox" id="w-lo" checked> לסמן איחורים</label><label>איחור נחשב אחרי (דקות) <input type="number" min="0" id="w-lg" value="5"></label><label>איחור גדול אחרי (דקות, לא חובה) <input type="number" min="0" id="w-lb"></label><label class="sd-inl"><input type="checkbox" id="w-tn" checked> תענ״ד לכל סדר</label><label class="sd-inl"><input type="checkbox" id="w-mu" checked> מוסר בוקר וערב</label>',
        save: async function (x) { c.late = Object.assign({}, c.late, { big: +x.querySelector('#w-lb').value || 0, on: x.querySelector('#w-lo').checked, grace: +x.querySelector('#w-lg').value || 0 }); c.marks = { tanad: x.querySelector('#w-tn').checked, musar: x.querySelector('#w-mu').checked }; c.mk = MK.defs().map(function (m) { return m.id === 'tanad' ? Object.assign({}, m, { on: c.marks.tanad }) : m.id === 'am' || m.id === 'pm' ? Object.assign({}, m, { on: c.marks.musar }) : m; }); } },
      { t: 'מלגה וקנסות', b: '<p>למסגרת הראשונה (אפשר לשנות בעמוד ״מסגרות״):</p><label>מלגת בסיס (₪) <input type="number" id="w-pb"></label><label>לסדר מלא (₪) <input type="number" id="w-ps"></label><label>קנס לאיחור (₪) <input type="number" id="w-pl"></label><label>קנס לחיסור (₪) <input type="number" id="w-pa"></label>',
        save: async function (x) { var l = await A.get('a:frames', []); if (!l[0]) return; var p = l[0].pay = l[0].pay || {}; [['base', 'pb'], ['perSeder', 'ps'], ['lateFine', 'pl'], ['absentFine', 'pa']].forEach(function (k) { var v = x.querySelector('#w-' + k[1]).value; if (v) p[k[0]] = +v; }); await A.set('a:frames', l); } },
      { t: 'יעדים', b: '<label>יעד לימוד יומי (שעות) <input type="number" min="0" step="0.5" id="w-gd"></label><label>יעדים אישיים — שורה לכל יעד, מסמנים ✓ כל יום (למשל: דף יומי, הלכה יומית) <textarea id="w-gl" rows="3"></textarea></label>',
        save: async function (x) { var h = +x.querySelector('#w-gd').value; if (h) c.goal.daily = Math.round(h * 60); x.querySelector('#w-gl').value.split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (t) { c.goals.push({ id: A.uid('g'), text: t }); }); } },
      { t: 'פרטים', b: '<p>לדף ״היכן אני לומד״ (נשמר רק במחשב הזה):</p><label>שם <input type="text" id="w-mn"></label><label>טלפון <input type="text" id="w-mp"></label><label>איש קשר לחירום <input type="text" id="w-mc"></label><label>הטלפון שלו <input type="text" id="w-mcp"></label>',
        save: async function (x) { var me = await A.get('a:me', {}); [['name', 'mn'], ['phone', 'mp'], ['contact1', 'mc'], ['contact1p', 'mcp']].forEach(function (k) { var v = x.querySelector('#w-' + k[1]).value.trim(); if (v) me[k[0]] = v; }); await A.set('a:me', me); } }
    ];
    c.sedarim = c.sedarim || []; c.goals = c.goals || []; c.goal = c.goal || {};
    for (var i = 0; i < steps.length; i++) {
      var s = steps[i], last = i === steps.length - 1;
      var r = await A.dialog('הגדרה ראשונה — ' + s.t + ' (' + (i + 1) + '/' + steps.length + ')', '<div class="a-form aw-step">' + s.b + '</div>', i === 0 ? [['דילוג על הכול', 'quit'], ['התחלה', 'ok']] : [['דלג, אגדיר אחר כך', 'skip'], [last ? 'סיום' : 'המשך', 'ok']]);
      if (r.v === 'quit' || r.v === '') break;
      if (r.v === 'ok' && s.save) await s.save(r.box);
    }
    c.wizardDone = true; await A.set('a:conf', c); applyNav(); await A.go('home'); expNotice();
  }

  // ------------------------------------------------------------ חיפוש
  // כל פריט: [מילים, תיאור, עמוד, סלקטור למקום המדויק]
  var IDX = [
    ['צלצול פעמון נעילה נעילת המחשב חובות אכיפה אחת שאלתי', 'חובות הלימוד: צלצול ונעילה', 'settings', '#set-enf'],
    ['כתיבה חופשית לכתוב משפט רישום מהיר במילים', 'כתיבה חופשית', '__free', ''],
    ['שמירת סדרים לוח חודש', 'לוח החודש', 'sedarim', '#sd-board'], ['טבלה טווח מילוי שעות', 'הטבלה ובחירת טווח', 'sedarim', '#sd-range', { sdTable: 1 }],
    ['הוספת סדר חדש קבוע גמיש סדר ג', 'הוספת סדר', 'sedarim', '#sd-add'], ['היום כניסה יציאה נכנסתי יצאתי יעד יומי', 'היום — כניסה ויציאה', 'sedarim', '#sd-today'],
    ['סיכום טווח איחורים חיסורים שורת סיכום', 'שורת הסיכום', 'sedarim', '#sd-sums'], ['בואו חשבון סדר היום משבצות', 'בואו חשבון', 'hesbon', '#hs-grid'],
    ['סיכום יום צבעוני', 'שורת הסיכום של היום', 'hesbon', '#hs-sum'], ['הערה ליום מה היה', 'הערה ליום', 'hesbon', '#hs-note'],
    ['מסגרות כולל חבורה מלגה תשלום קנס מוסר', 'מסגרות ותשלום', 'frames', '#fr-add'], ['פרטים אישיים שם טלפון תז', 'פרטים אישיים', 'frames', '#me-box'], ['דף חירום היכן אני לומד הדפסה מקום ישיבה', 'דף חירום', 'frames', '#me-print'],
    ['משימה מטלה קובץ קישור', 'הוספת משימה', 'tasks', '#tk-add'], ['דרגות איחור קל כבד קנס', 'דרגות איחור', 'settings', '#set-grades'], ['מייל שליחת סיכום דוא״ל', 'שליחת הסיכום במייל', 'graphs', '#gr-mail'], ['השוואה לתקופה קודמת חודש שעבר', 'השוואה לתקופה הקודמת', 'graphs', '#gr-cmp'], ['דיווח כתובת טופס כולל', 'דיווח למסגרת', 'frames', '#main'], ['אירוע מבחן שמחה חתונה תזכורת הוספה', 'הוספת אירוע', 'events', '#ev-add'], ['אירועים קרובים מבחנים הגשה', 'האירועים הקרובים', 'events', '#ev-up'], ['לוח שמחות', 'לוח שמחות', 'events', '#ev-sim'], ['ייבוא אירועים עיון ההלכה', 'ייבוא אירועים', 'events', '#ev-imp'],
    ['קביעות לימוד יומי דף הלכה לשקוד', 'הקביעויות היומיות', 'daily', '#dl-goals'], ['תכנון תקופה זמן קצב חזרות כתיבה סיכום מסכת חלוקה', 'תכנון תקופת לימוד', 'plan', '#st-add'],
    ['טיימר היסטוריה מדידות', 'היסטוריית הטיימר', 'goals', '#gl-hist'], ['יעד יומי התקדמות', 'היעד היומי', 'goals', '#gl-goal'], ['חשבון כספי הכנסה הוצאה מעשר', 'חשבון כספי', 'money', '#mn-add'], ['גרף גרפים קווים עמודות סיכום', 'סיכום וגרפים', 'graphs', '#gr-parts'],
    ['יצוא הדפסה אקסל קובץ', 'יצוא והדפסה', '__exp', ''], ['נוכחות אקסל ריק כניסה יציאה', 'דוח נוכחות לכולל', '__yes', ''], ['מקבלי עול תורה אקסל טבלת מעקב חבורה ט י שעות ישיבה', 'האקסל של מקבלי עול תורה', 'ol', '#ol-xl'], ['כללים חבורה עול תורה', 'כללי החבורה', 'ol', '#ol-rules'], ['ייבוא אקסל וורד טבלה עול תורה חבורה', 'ייבוא טבלת השעות מאקסל', 'ol', '#ol-im'], ['עריכה ישירה בטבלה שעות ידני', 'כתיבת שעות ישר בטבלה', 'ol', '.ol-t'], ['דיווחתי סימון דיווח החודש', 'סימון שדיווחתי', 'ol', 'label:has(#ol-sent)'], ['דיווח שעות נדרים פלוס עול תורה', 'דיווח השעות לחבורה', 'ol', '#ol-rep'], ['כולל חיפוש מאגר ליבו חפץ רשימה', 'חיפוש כולל', 'kolel', '#ko-find'], ['הוספת כולל שליחת פרטים', 'הוספת כולל', 'kolel', '#ko-add'], ['איפוס מחיקת נתונים התחלה מחדש', 'איפוס נתונים', 'settings', '#set-reset'], ['תיקיית גיבוי', 'תיקיית הגיבוי', 'settings', '#set-backup'], ['קטגוריה חדשה הוספה זמן שנמרח', 'הוספת קטגוריה', 'hesbon', '#hs-newcat'], ['סתירות שימו לב הצעות', 'סתירות והצעות', 'settings', '#set-show'], ['תזכורות מגש המערכת סרגל קורא', 'תזכורות במחשב', 'settings', '#set-auto'], ['מייל משרד הכולל', 'המייל של משרד הכולל', 'frames', '#main'], ['תגובה הצעה דיווח', 'שליחת תגובה', '__fb', ''], ['סיסמה נעילה', 'סיסמה', 'settings', '#set-lock'], ['תפריט לשוניות צד למעלה', 'מקום התפריט', 'settings', '#set-nav'], ['רשימת סדרים עריכה מחיקה', 'רשימת הסדרים', 'settings', '#set-sedarim'], ['מיון לפי מסגרת', 'מיון הסדרים', 'settings', '#set-sort'],
    ['תוספים קשורים חנות', 'תוספים קשורים', 'related', '#rel-top'], ['אודות מטרה', 'אודות', 'about', '#ab-top'], ['זכויות קרדיט הרעיון שמירת סדרים', 'הרעיון והזכויות', 'about', '#ab-idea'],
    ['תאריך התחלה ממתי לדווח מתחילים', 'תאריך התחלת הדיווח', 'settings', '#set-start0'], ['לוח עברי לועזי חודש עברי', 'סוג הלוח', 'settings', '#set-cal'], ['מעבר יום חצות', 'מתי מתחלף היום', 'settings', '#set-daystart'],
    ['איחור דקות חסד', 'איחורים', 'settings', '#set-late'], ['יעד יומי שעות', 'יעד יומי', 'settings', '#set-goal'], ['יעדים אישיים לימוד יומי וי', 'יעדים אישיים', 'settings', '#set-goals'],
    ['תענד מוסר בוקר ערב סימונים סימון חדש שם שעה', 'הסימונים: מוסר, תענ״ד ועוד', 'settings', '#set-marks'], ['טווח תאריכים תצוגה שבוע חודש שנה להציג', 'טווח התצוגה', 'settings', '#set-sdview'], ['מה להציג סינון ימים סדרים תצוגה שמורה', 'מה להציג', 'sedarim', '#sd-viewbtn'], ['הסתרה הצגה אופציונלי פרטים', 'מה מוצג — הסתרת פרטים', 'settings', '#set-show'], ['סימנים שמות איחור מלא חלקי חיסור', 'שמות וסימנים של מצבים', 'settings', '#set-state'], ['עמודים תפריט הסתרת עמוד שינוי שם', 'העמודים בתפריט', 'settings', '#set-pages'], ['כניסה אוטומטית התראה ירידה', 'רישום אוטומטי והתראות', 'settings', '#set-auto'], ['יעד לכל יום בשבוע שישי', 'יעד לכל יום בשבוע', 'settings', '#set-gweek'], ['סיכום לכל סדר', 'סיכום לכל סדר', 'sedarim', '#sd-per'], ['יומן שינויים גרסאות מה חדש הורדה', 'יומן השינויים', 'about', '#ab-log'], ['משבצות רבע חצי שעה טווח שעות', 'בואו חשבון — משבצות', 'settings', '#set-hesbon'],
    ['חגים חג יום טוב ערב חג חול המועד', 'חגים', 'settings', '#set-moed'], ['בין הזמנים ניסן תשרי אב חופשה', 'בין הזמנים', 'settings', '#set-bz'], ['מה עשיתי מה למדתי סיכום קצר וורד', 'מה עשיתי', 'done', '#dn-day'],
    ['יצירת קשר חבורה מייל עול תורה', 'יצירת קשר עם החבורה', 'ol', '#ol-contact'],
    ['קובץ עצמאי דפדפן הורדה קישור בלי אוצריא', 'הקובץ העצמאי', 'about', '#ab-file'],
    ['קטגוריות צבעים', 'קטגוריות', 'settings', '#set-cats'], ['גיבוי שחזור הורדה קובץ', 'גיבוי ושחזור', 'settings', '#set-backup'], ['ייבוא שמירת סדרים גיבוי יעקב ישראל', 'ייבוא מ״שמירת סדרים״', 'settings', '#set-ys'], ['ייבוא גרסה קודמת נתונים ישנים', 'ייבוא', 'settings', '#set-import'],
    ['אשף הגדרה ראשונה', 'אשף ההגדרה', 'settings', '#set-wizard'], ['עמוד פתיחה ראשי', 'עמוד הפתיחה', 'settings', '#set-start'], ['טיימר שעון עצר', 'טיימר', '__timer', '']
  ];
  // המקור של כל תוצאה, בסוגריים: באיזה עמוד הפונקציה נמצאת
  function where(it) { var p = A.real(it[2]); return A.pages[p] ? A.titleOf(p) : { __seder: 'שמירת סדרים', __exp: 'כפתור ״יצוא״ בכל עמוד', __yes: 'יצוא ← דוח לכולל', __fb: 'אודות', __timer: 'הסרגל העליון', __free: 'הסרגל העליון' }[p] || ''; }
  function norm(s) { return String(s || '').replace(/[\u0591-\u05C7״׳"'.,:()\-–—]/g, '').replace(/[ךםןףץ]/g, function (c) { return { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' }[c]; }).toLowerCase(); }
  function stem(w) { return w.replace(/^(ה|ו|ב|ל|מ|ש|כ)(?=..)/, '').replace(/(ים|ות|ה)$/, ''); }
  function find(q) {
    var ws = norm(q).split(/\s+/).filter(Boolean); if (!ws.length) return [];
    var items = IDX.concat(SD.list().map(function (s) { return [s.name + ' סדר עריכה', 'הסדר ״' + s.name + '״', '__seder', s.id]; }));
    (A.peek('a:frames') || []).forEach(function (f) { items.push([f.name + ' מסגרת', 'המסגרת ״' + f.name + '״', 'frames', '#fr-' + f.id]); }); (A.peek('a:events') || []).forEach(function (e) { items.push([e.title + ' אירוע', 'האירוע ״' + e.title + '״', 'events', '#ev-' + e.id]); });
    return items.map(function (it) { var hay = norm(it[0] + ' ' + it[1]), sc = 0;
      ws.forEach(function (w) { if (hay.indexOf(w) >= 0) sc += 3; else if (hay.split(' ').some(function (h) { return stem(h) && stem(h) === stem(w); })) sc += 2; else if (stem(w).length > 1 && hay.indexOf(stem(w)) >= 0) sc += 1; }); return [sc, it]; })
      .filter(function (x) { return x[0] > 0; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, 8).map(function (x) { return x[1]; });
  }
  async function jump(it) {
    if (it[2] === '__timer') return timerMenu(); if (it[2] === '__free') return FT.open(); if (it[2] === '__exp') return EX.open((A.pages[A.cur()] || {}).exp); if (it[2] === '__yes') return EX.open(null, 'kol'); if (it[2] === '__fb') return feedback();
    if (it[2] === '__seder') { await A.go('sedarim'); return SD.sederDialog(SD.byId(it[3])); }
    if (it[4] && it[4].sdTable) { var c = await A.get('a:conf', {}); c.sdView = 'table'; await A.set('a:conf', c); }
    await A.go(it[2], { focus: it[3] });
  }
  async function searchBox() {
    var r = A.dialog('חיפוש באברך', '<input type="search" id="q" class="q-in" placeholder="למשל: גמיש, קנס, גיבוי, טיימר, תענ״ד…" autocomplete="off"><div id="qr" class="aw-res"></div>', [['סגירה', '']], function (box) {
      var q = box.querySelector('#q'), out = box.querySelector('#qr'), res = [];
      q.addEventListener('input', function () { res = find(q.value); var fr = FT.peek(q.value); out.innerHTML = (fr ? '<button type="button" class="aw-hit" data-free-q="1"><b>לכתיבה חופשית: ' + A.esc(fr[0].title) + '</b></button>' : '') + res.map(function (it, i) { return '<button type="button" class="aw-hit" data-i="' + i + '"><b>' + A.esc(it[1]) + '</b> <small>(' + A.esc(where(it)) + ')</small></button>'; }).join('') || (q.value && !fr ? '<p class="muted">לא נמצא.</p>' : ''); });
      q.addEventListener('keydown', function (e) { if (e.key === 'Enter' && res[0]) { box.closest('.a-dlg-bg').remove(); jump(res[0]); } });
      out.addEventListener('click', function (e) { if (e.target.closest('[data-free-q]')) { e.stopPropagation(); box.closest('.a-dlg-bg').remove(); FT.open(q.value); return; } var b = e.target.closest('[data-i]'); if (!b) return; e.stopPropagation(); box.closest('.a-dlg-bg').remove(); jump(res[+b.dataset.i]); });
    });
    return r;
  }

  // ------------------------------------------------------------ תוספים קשורים
  var RELATED = {"כספים ומעשרות": [["מעשר כספים", "69f733c051cbea51b5a17512", "maaser-manager", "ניהול מעשר כספים וחומש, תרומות קבועות וסינון חודשי"]], "מעקב לימוד, סדרים ונוכחות": [["שמירת סדרים", "6a99d30f45c872077744587e", "com.otzaria.seder-tracker", "שמירת סדרים פשוטה ונוחה — כניסה, יציאה וסיכום"], ["הספקים", "6b0c8c47a2f0c9ab8cec1dce", "il.haalfasi.spekim", "הספקים – תוכנית לימוד יומית ומעקב הרגלים: הספקים, סימון ואחוזים לפי מכתב מאליהו, ללמוד כאן"], ["מעקב שעות", "6ae7b0d99f8b919ec601ae06", "org.otzaria.study-hours-tracker", "מעקב שעות לימוד ויעדים"], ["מעקב לימוד +", "6a065bf973017aa99d98e4a1", "com.study_tracker_combined.newplugin", "מעקב לימוד יומי, מפת ש\"ס/נ\"ך/משנה, טיימר זמן לימוד"], ["שעון נוכחות", "69f7352651cbea51b5a175a5", null, "מערכת רישום נוכחות עבור מסגרות לימוד — כניסה/יציאה, היסטוריה, ייצוא ועוד"], ["לשקוד", "6acd7058b9775d9e1a5ce96d", "app.lishkod.otzaria", "ללמוד את הקביעות היומית בלי לחפש ובלי לשכוח: דף יומי, פרשת שבוע, רמב\"ם או תוכנית אישית מכל"], ["סיום מסכתות", "6ade2397afc55cf35f0568ca", "com.siyum.hakafot", "לוח לימוד לסיום מסכת בהקפות: דפים לכל יום, תאריכים עבריים ולועזיים והתקדמות"], ["ציר זמן", "6ac8e610c5408f26b6a7b465", "timeline-plugin", "ציר זמן חכם לאוצריא המתעד פעילות מקומית, מציג היסטוריה לפי ימים ושעות, וכולל חיפוש, סינון,"], ["קניין הרגלים", "6a746e36f839853ad1437266", "il.otzaria.habit-tracker", "תוסף למעקב הרגלים עבור קניין הרגלים"], ["עיון ההלכה", "6a30742f82c44eabc00604ad", "com.chadbedera.iyun-halacha", "ניהול הספקי עיון ההלכה, צפייה בשאלות, כתיבת תשובות, עיון במקורות וייצוא ל-Word."]], "חזרה ושינון": [["הדרנא", "6ac8e189c5408f26b6a7b362", "com.imreykodesh.hadrana", "לוח חזרות בשיטת חבורת ש\"ס: בניית לוח לימוד וחזרות לש\"ס, משנה, תנ\"ך, הלכה ורמב\"ם, ומעקב אחר"], ["ושננתם", "6af3b7b03d1fe1481c661b49", "org.vshinantem.shas-review", "מעקב לימוד בגמרא, משנה, ירושלמי והלכה, הדף היומי, חזרות חכמות עם תזכורות, יעדים והערות."], ["שיטת המזומנים", "6a12e6f861e95da124c2706e", null, "שיטת חזרות מובְנית: כותבים סיכום קצר על כל יחידת לימוד, והתוסף מנהל חזרות בשלבים — לימוד, "], ["שינון חזותי", "6b20458a31547d8d204e72fe", "visual-study-review", "כרטיסי שינון חזותיים, מבחנים לפי פרק וטעויות, חשיפה לפי אייקון ושיתוף חבילות. ליצירת קשר: "], ["הבוחן", "6b1d7fdca61995c401be0675", "com.eliba-dakod.chavruta", "תרגול שינון בשיטת \"השלם את החסר\": מסתיר שמות של תנאים ואמוראים ומילות מפתח מקטע במשנה, בגמ"], ["מה אשיב", "6ae1ecaaa5b2895a3ed488cf", "self-test-reviewer-mine", "בחינה עצמית וחזרות מרווחות על הש״ס וכל ספר: אמריקאיות ופתוחות, חזרות בלוגיקת אנקי (SM-2 או"], ["שינון משניות", "6af8c3b6f7bcfdec688ec5d0", "com.ariel.mishnayot-shinun", "שינון משניות בעל פה ב-10 רמות, עם פירוש ברטנורא, חזרות, ציון עצמי, מבחן 5 משניות וניקוד."], ["כרטסת", "6b1dce85a61995c401be56eb", "com.menifa.kartesset", "כרטסת אישית בסגנון Obsidian: כרטיסים, קישורים [[פנימיים]], תגיות, מראי מקום ומפת קשרים, וח"]], "כתיבה, סיכום וחידושים": [["ועתה כתבו", "6b000a8716c01fd12659be73", "com.user.otzaria-notebooks", "מחברות בסגנון OneNote המחוברות לספריית אוצריא: ציטוטים וקישורים ישירים למקורות, חלונית קרי"], ["חידושים אישיים", "6aff4e5f478593343c5c5e35", "local.personal.torah-editor-pdf", "עריכת חידושים בספר הפתוח, מצב תבניות ודפים, ספרייה אישית וניהול עמודי PDF."], ["חלקי בתורה", "6b0222a773254e78d66156b5", "org.bshlomecha.chelki-batorah", "חידושים וביאורים, הערות וסיכומים — פירוש אישי רציף לצד ספר היסוד, כצורת הדף; ייבוא מקובץ ע"], ["בונה סוגיות", "6aff5d64478593343c5c6c63", "sugya-builder", "בונים חבורה בלי להתבלבל: שלד קצר לכל חלק, כתיבה מלאה בלחיצה, וסרגל צד שמראה את מבנה הסוגיה"], ["מבנה הסוגיא", "6affa59e478593343c5c9529", "com.levgood.sugya-map", "תרשים זרימה ויזואלי ללימוד סוגיה בחברותא — 6 שלבים מסתעפים, כותרת 'ולכן', חלונית מקורות מו"], ["טבלת שיטות", "6aff68a7478593343c5c7290", "methods-table", "בונים טבלה של מקראות ושיטות: כותבים בתאים, מוסיפים שיטה או מקראה בלחיצה, ומייצאים ל-Word."], ["פתקים ותזכורות", "6af8fa982cf13fc3ec93ff45", "zikaron-notes", "פתקים בסגנון Keep עם תוויות, שמירה אוטומטית, תזכורות בזמן קבוע, ופתק חדש בלחיצה ימנית מתוך"], ["דפי מקורות", "69f7348851cbea51b5a17575", "com.otzaria.dapei.mekorot", "תוסף לניהול דפי מקורות"], ["מראי מקומות", "69f734cd51cbea51b5a17588", "com.otzaria.marei.makom", "תוסף לניהול רשימות ומראי מקומות עם הדגשה בטקסט"]], "ריכוז ומיקוד": [["מיקוד ללימוד", "6b0b272709fee7cddff206b9", "focus-for-learning", "חסימת הסחות דעת בזמן לימוד: רשימות, זמנים קבועים ומגבלות יומיות. מנהל את תוכנת המיקוד שרצה"], ["סרגל פוקוס", "6ac38f9d9c1db72cdfc7b781", "com.otzaria.focus-rect", "סרגל פוקוס שקוף שעוזר להתמקד בשורה הנקראת, בספרי טקסט וב-PDF."], ["סימניה ללימוד", "6b153c1b749f0a2a342b0ef5", "com.otzaria.study-bookmark", "מצב מצביע ללימוד: הופך את סמן העכבר לכרטיס סימניה לבן הממקד את המבט בשורת הלימוד ומונע קפי"], ["גלילה אוטומטית", "6b202f0331547d8d204e6050", "smooth-auto-scroll", "גלילה חלקה בספרי טקסט, עם מהירות מתכווננת, עצירה בכותרות וטיימר. ליצירת קשר: m0534145739@g"], ["הקפאת לימוד", "69f7341d51cbea51b5a1755c", "smart_bookmark_freeze", "מקפיא את הלימוד בלחיצה ימנית, שומר את המיקום והמחשבות שלך, ומזכיר לך לחזור אליהן כשפותחים "]], "לוח, זמנים ותפילה": [["הלוח היהודי", "6b2084c131547d8d204eab63", "com.maycode.haluach-hayehudi", "לוח עברי-לועזי עם זמני היום, פרשות וחגים, וחישוב עונות לנשואים בלבד. חלק העונות מוסתר כברי"], ["כלי עתים לבינה", "6ac4d771622f49019c702f1b", "com.luachitim.viewer", "תצוגת עמודי לוח עתים לבינה (PDF) לפי התאריך הנבחר באוצריא. התוסף הוא ממשק תצוגה עצמאי ואין"], ["יומא דהילולא", "6a5110052dbf0d7bcb08ab8e", "com.otzaria-community.hilula-calendar", "לוח שנה עברי המציג את ימי ההילולא (יארצייט) של גדולי וצדיקי הדור, עם תצוגת חודש, ציר זמן ו"], ["סידורון", "6a37deea215070f0c10c7b01", "com.moshenahari.siduron", "סידור חכם"], ["כיוון תפילה", "6ac80057bd083fcc18562fa0", "com.shiachrina.kivuntefila", "הכיוון לירושלים מכל מקום: חוגה, מצפן, מפות רחובות, כדור הארץ, מצב טיסה והלכות הכותל. עובד "], ["ברכת המזון", "6aeba189b29cb6b885e32432", "com.chadbedera.siach-rina", "סדר ברכת המזון \"שיח רינה\" עם הלכות, ברכת המזון היום, חיפוש, מהדורות וברכון אישי ב-PDF. פוע"]], "לימוד יומי וניווט": [["שתי הלכות ביום", "6b08797be4df3de605b14b55", "com.shtei.halachot", "כל יום שתי הלכות אחרות, שנבחרות מספרי ההלכה שבספריית אוצריא."], ["פתחי תורה", "6aa319a66c625da22c9f4277", "com.book-opener", "פתיחת התוסף פותחת ספר שנבחר על ידי המשתמש, המעלה היא שניתן להצמיד את התוסף לסרגל הניווט, ו"], ["הספרייה שלי", "6b191aefa61995c401bc8021", "local.personal.my-otzaria-library", "ספרייה אישית עם קריאת טקסט ו־PDF במראה קלאסי ועריכת ספרים מסרגל הקריאה."], ["בית אוצריא שלי", "6acaaea3b9775d9e1a5c4a9f", "my-otzaria-home", "דף בית מתקדם לאוצריא עם חיפוש בתוכן, המשך קריאה, סימניות, מועדפים, קבוצות, תוספים והתאמה א"], ["שערי תורה", "6a79d319995edd3bf893cb7d", "study-links", "כרטיסי לימוד חכמים עם חיפוש, תוכן עניינים, גיבוי, תיקון קישורים, זהות bookUid ותקשורת עם ד"], ["על הדף", "6a498b2291e0549779732e18", "com.snai.daf-opener", "הקלד מסכת ודף והתוסף יפתח את המפרשים על הדף המבוקש. בגמרא ובשולחן ערוך: קליק ימני ← \"פתח מ"]]};
  function plugLink(uid, text, cls) { var st = ''; Object.keys(RELATED).forEach(function (c) { RELATED[c].forEach(function (p) { if (p[2] === uid) st = p[1]; }); }); return '<button type="button" class="' + (cls || 'a-link') + '" data-plug="' + uid + '" data-store="' + st + '">' + A.esc(text) + '</button>'; }
  async function plugClick(e) { var b = e.target.closest('[data-plug]'); if (!b) return false; await openPlug(b.dataset.plug, b.dataset.store); return true; }
  async function openPlug(uid, store) { var ok = null; if (A.has() && uid) { try { ok = await Otzaria.call('plugin.openOther', { pluginId: uid }); } catch (x) { ok = null; } } if (!ok || ok.success === false) A.openUrl('https://otzaria.org/plugins/' + store); }
  async function renderRelated(el) {
    var h = '<div class="a-head" id="rel-top"><h2>תוספים קשורים</h2></div><p class="muted">תוספים מחנות אוצריא שמשלימים את ״אברך״, לפי נושא. לחיצה פותחת את התוסף אם הוא מותקן, ואם לא — את הדף שלו בחנות.</p>';
    Object.keys(RELATED).forEach(function (cat) {
      h += '<section class="a-card"><h3>' + A.esc(cat) + '</h3><div class="rel-grid">' + RELATED[cat].map(function (p) { return '<button type="button" class="rel-item" data-uid="' + A.esc(p[2] || '') + '" data-store="' + A.esc(p[1]) + '"><b>' + A.esc(p[0]) + '</b><small>' + A.esc(p[3]) + '</small></button>'; }).join('') + '</div></section>';
    });
    el.innerHTML = h;
    el.onclick = async function (e) { var b = e.target.closest('.rel-item'); if (!b) return;
      openPlug(b.dataset.uid, b.dataset.store); };
  }

  // ------------------------------------------------------------ אודות
  // יומן השינויים (js/changelog.js): כל גרסה נפתחת בלחיצה, עם קישורי ההורדה שלה
  function mdLine(t) { return A.esc(t).replace(/\[([^\]]+)\]\((https:[^)\s]+)\)/g, '<a href="#" data-url="$2">$1</a>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>'); }
  function logHtml() {
    var v = String(window.AVRECH_LOG || '').split(/\n?^## /m).filter(function (x) { return x.trim(); }); if (!v.length) return '';
    return '<section class="a-card" id="ab-log"><h3>יומן שינויים</h3>' + v.map(function (x, i) { var l = x.split('\n'), dl = l.filter(function (y) { return /^\*\*הורדה:/.test(y); })[0], li = l.slice(1).filter(function (y) { return /^\s*- /.test(y); });
      return '<details class="ab-v"' + (i > 1 ? '' : ' open') + '><summary>' + mdLine(l[0].replace(/ · \[#.*$/, '')) + '</summary>' + (dl ? '<p>' + mdLine(dl) + '</p>' : '') + '<ul>' + li.map(function (y) { return '<li>' + mdLine(y.replace(/^\s*- /, '')) + '</li>'; }).join('') + '</ul></details>'; }).join('') + '</section>';
  }
  function renderAbout(el) {
    var part = function (t, d) { return '<div class="ab-part"><b>' + t + '</b><p>' + d + '</p></div>'; };
    el.innerHTML = '<div class="a-head" id="ab-top"><h2>אודות ״אברך״</h2><span class="muted">גרסה ' + A.VERSION + '</span></div><div class="a-card">' +
      part('בואו חשבון', 'כל שעות היום במשבצות: הלימוד מתמלא מעצמו מהסדרים ומהטיימר, ושאר היום מסמנים. ״בואו ונחשב חשבונו של עולם״ — לראות לאן הולך הזמן.') +
      part('מקבלי עול תורה', 'הטבלה החודשית של חבורת ט׳ או י׳ שעות, נבנית מהרישומים ולפי הכללים של כל חודש: כתיבה ישירה בטבלה, ייבוא והורדה של אקסל, הכללים, דיווח ומייל. הדף החודשי שלה הוא הקובע.') +
      part('שמירת סדרים', 'רישום כניסה ויציאה לכל סדר, חיסורים וסיבתם, תענ״ד ומוסר, ובחירת טווח ימים למילוי שעות בבת אחת. בראש הטבלה — שורת סיכום של הטווח שבחרתם. המטרה: לדעת בדיוק כמה למדתי ולשמור על הסדרים.') +
      part('היום ויעדים', 'כפתורי ״נכנסתי / יצאתי״, יעד לימוד יומי ויעדים אישיים שמסמנים ✓ כל יום — כדי שהקביעות היומית לא תישכח.') +
      part('טיימר', 'מדידת לימוד מחוץ לסדרים — התחלה, השהיה, שמירה. נספר ביעד היומי. טיימר שפעל בזמן סדר לא נספר פעמיים.') +
      part('מסגרות', 'הפרטים של כל כולל או חבורה, הסדרים השייכים אליהם, וחישוב משוער של מלגה לפי הטווח שבוחרים וקנסות.') +
      part('מה עשיתי', 'מה נלמד בכל סדר, בקצרה, יום אחר יום. יוצא לוורד, לאקסל ולהדפסה, לפי הטווח והסדרים שבוחרים.') +
      part('חגים ובין הזמנים', 'חג נחשב כשבת, ערב חג כיום שישי, ובין הזמנים בניסן, אחרי יום כיפור ואחרי תשעה באב. הכול ניתן לשינוי בהגדרות.') +
      part('לימוד יומי ותכנון', 'קביעויות יומיות עם סימון ורצף, ותקופות לימוד: תקופת לימוד בשם: בוחרים מסכת או ספר מאוצריא, או קובץ, ומקבלים חלוקה לחודשים, לשבועות ולימים, עם יעדי כתיבה, חזרות ותזכורת.') +
      part('כוללים', 'הכוללים ששמרתם, מאגר מפניות המשתמשים, והדרך ל״מקום שליבו חפץ״.') +
      part('משימות ואירועים', 'משימות עם תאריך וקובץ, מבחנים (עם חומר ותאריך הגשה), שמחות ותזכורות לימוד: תזכורת בעמוד הבית, שליחה ללוח השנה, וסימון ״בוצע״.') +
      part('חשבון כספי', 'הכנסות והוצאות לפי חודש או טווח, ורישום מלגה בלחיצה לפי החישוב המשוער.') +
      part('סיכום, גרפים ויצוא', 'גרפים בעמודות או בקווים; ומכל עמוד — חלון יצוא אחד: בוחרים מה ליצא, אילו מסגרות וסדרים, אילו פרטים ואיזה טווח, ומקבלים הדפסה, אקסל או קובץ. גם דוח נוכחות לכולל, מלא או ריק, וטבלת מקבלי עול תורה.') +
      part('פרטים אישיים', 'דף ״היכן אני לומד״ להדפסה, עם זמני הסדרים וטלפונים לחירום. נשמר רק במחשב.') +
      part('חיפוש', 'בסרגל העליון או Ctrl+K: מחפשים הגדרה או פעולה, והחיפוש קופץ בדיוק למקום ומסמן אותו.') + '</div>' +
      '<div class="a-card" id="ab-idea"><h3>הרעיון והזכויות</h3><p>הרעיון של שמירת הסדרים הוא של יוצר התוסף ' + plugLink('com.otzaria.seder-tracker', '״שמירת סדרים״') + ', תוסף יפה, נוח ומדויק. מי שצריך שמירת סדרים בלבד, בלי כל התוספות שכאן, מוזמן להשתמש בתוסף שלו, וזו גם ההמלצה שלנו.</p>' +
      '<p>״אברך״ נבנה תחילה לשימוש אישי, למי שנזקק לעוד כמה כלים סביב הסדרים. הוא נכתב מחדש, והזכויות בו שמורות גם ליוצר ״שמירת סדרים״, כבעל הרעיון. תודתנו והערכתנו נתונות לו.</p></div><div class="a-card">' +
      '<p class="aw-ol"><img src="icon/ol.png" alt=""><b>לחברי חבורת מקבלי עול תורה</b></p><p>מאת: Hadabadra. הקוד נכתב בעזרת Claude (בינה מלאכותית). © כל הזכויות שמורות.</p>' +
      '<p>הורדה: <a href="#" data-url="' + A.STORE + '">דף התוסף בחנות של אוצריא</a> · <a href="#" data-url="' + REL_BASE + 'kollel.otzplugin">הגרסה האחרונה מ־GitHub</a> · <a href="#" data-url="' + REL_BASE + 'kollel-standalone.html">קובץ עצמאי (גם בלי אוצריא)</a> · <a href="#" data-url="' + REPO + '/tree/%D7%9B%D7%95%D7%9C%D7%9C">קוד המקור</a> · <button type="button" class="a-link" data-fb="1">דיווח והצעות דרך אוצריא</button> · <a href="#" data-url="' + REPO + '/issues?q=label%3Akollel">הפניות ב־GitHub</a> · <a href="#" data-url="' + REPO + '/blob/%D7%9B%D7%95%D7%9C%D7%9C/docs/CHANGELOG.md">יומן השינויים ב־GitHub</a></p>' +
      '<p class="muted">כל גרסה יוצאת מיד ב־GitHub. לחנות של אוצריא עולה עדכון פעמיים בשבוע, אם יש חדש; שינוי גדול או תיקון דחוף עולה מיד.</p>' +
      '<p class="muted">תוסף ניסיוני — <button type="button" class="a-link" data-fb="1">שליחת תגובה: מה חסר ומה מיותר</button></p></div>' +
      '<section class="a-card" id="ab-file"><h3>קובץ עצמאי, בלי אוצריא</h3><p>״אברך״ כקובץ אחד שנפתח בכל דפדפן. הקישור קבוע, ומוריד תמיד את הגרסה העדכנית ביותר.</p><p class="f-src"><button type="button" class="a-btn is-pri" data-url="' + REL_BASE + 'kollel-standalone.html">' + IC('exp') + 'הורדת הקובץ העצמאי</button> <button type="button" class="a-btn" data-cpl="1">העתקת הקישור</button></p><p class="muted ltr selectable">' + REL_BASE + 'kollel-standalone.html</p></section>' + OL.contact() + logHtml();
    el.onclick = async function (e) { if (OL.contactClick(e) || await plugClick(e)) return; if (e.target.closest('[data-cpl]')) return A.toast((await A.copy(REL_BASE + 'kollel-standalone.html')) ? 'הקישור הועתק' : 'ההעתקה לא הצליחה', 'ok'); if (e.target.closest('[data-fb]')) return feedback(); var a = e.target.closest('[data-url]'); if (a) { e.preventDefault(); A.openUrl(a.dataset.url); } };
  }

  // ------------------------------------------------------------ הגדרות: קבוצות. עמוד ההגדרות מציג את כולן, ו־⚙ בכל עמוד — רק את שלו
  function chk(id, on, t) { return '<label class="sd-inl"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + '> ' + t + '</label>'; }
  function sel(id, v, o) { return '<select id="' + id + '">' + PL.opts(o, v) + '</select>'; }
  var Q = function (el, id) { return el.querySelector('#' + id); };
  var SET = {
    start: { t: 'ממתי מתחילים לדווח', h: function (c) { var s = c.start || {}; return '<div id="set-start0"><label>שמירת סדרים, מתאריך <input type="date" id="s-st-sd" value="' + A.esc(s.sd || '') + '"></label><label>מקבלי עול תורה, מתאריך <input type="date" id="s-st-ol" value="' + A.esc(s.ol || '') + '"></label><p class="muted">ימים שלפני התאריך לא נספרים: לא בשעות, לא במכסה ולא בחיסורים. מה שכבר נרשם בהם נשמר. <button type="button" class="a-link" data-s="st-clr">ביטול התאריכים</button></p></div>'; },
      s: function (c, el) { c.start = { sd: Q(el, 's-st-sd').value || undefined, ol: Q(el, 's-st-ol').value || undefined }; } },
    cal: { t: 'לוח ויום', h: function (c) { return '<label id="set-cal">לוח ' + sel('s-cal', c.calendar, [['hebrew', 'חודש עברי'], ['greg', 'חודש לועזי']]) + '</label><label id="set-daystart">היום מתחלף בשעה ' + sel('s-ds', c.dayStart || 0, [[0, '00:00 (חצות)'], [1, '01:00'], [2, '02:00'], [3, '03:00'], [4, '04:00']]) + '</label>'; },
      s: function (c, el) { c.calendar = Q(el, 's-cal').value; c.dayStart = +Q(el, 's-ds').value; } },
    moed: { t: 'חגים ובין הזמנים', h: function () { var h = HD.cfg(), b = HD.bz(), n = function (id, v) { return '<input type="number" class="mk-n" min="1" max="30" id="' + id + '" value="' + v + '">'; };
        return '<div id="set-moed">' + chk('s-h-on', h.on, 'להתחשב בחגים') + '<label>יום טוב ' + sel('s-h-yt', h.yt, [['shabbat', 'כמו שבת'], ['none', 'בלי סדרים'], ['regular', 'כמו כל יום']]) + '</label><label>ערב חג ' + sel('s-h-er', h.erev, [['fri', 'כמו יום שישי'], ['none', 'בלי סדרים'], ['regular', 'כמו כל יום']]) + '</label><label>חול המועד ' + sel('s-h-ch', h.chm, [['regular', 'כמו כל יום'], ['none', 'בלי סדרים']]) + '</label>' + chk('s-h-go', h.gola, 'חוץ לארץ: יום טוב שני') + '</div>' +
          '<div id="set-bz">' + chk('s-b-on', b.on, 'בין הזמנים אוטומטי: בלי סדרים קבועים') + HD.BZ.map(function (x) { var p = b[x[0]]; return '<div class="mk-r">' + chk('s-b-' + x[0], p.on, x[1]) + '<label>מיום ' + n('s-b-' + x[0] + 'f', p.f) + '</label><label>עד יום ' + n('s-b-' + x[0] + 't', p.t) + ' בחודש</label></div>'; }).join('') +
          '<p class="f-l">תקופות נוספות, לפי תאריך:</p>' + b.ex.map(function (p, i) { return '<div class="mk-r" data-bx="' + i + '"><label>שם <input type="text" maxlength="30" data-b="n" value="' + A.esc(p.n || '') + '" placeholder="בין הזמנים"></label><label>מ־ <input type="date" data-b="f" value="' + A.esc(p.f) + '"></label><label>עד <input type="date" data-b="t" value="' + A.esc(p.t) + '"></label><button type="button" class="a-x" data-s="bz-del" data-id="' + i + '" title="מחיקה">' + IC('x') + '</button></div>'; }).join('') + '<button type="button" class="a-btn is-s" data-s="bz-add">הוספת תקופה</button><p class="muted">אפשר לרשום לימוד גם בימים האלה, והוא נספר כרגיל. סדר שמתקיים בבין הזמנים מסמנים בעריכת הסדר. הטבלה של מקבלי עול תורה לא מושפעת: יש לה כללים משלה.</p></div>'; },
      s: function (c, el) { var N = function (id, d) { var v = +Q(el, id).value; return v >= 1 && v <= 30 ? v : d; }; c.hd = { on: Q(el, 's-h-on').checked, yt: Q(el, 's-h-yt').value, erev: Q(el, 's-h-er').value, chm: Q(el, 's-h-ch').value, gola: Q(el, 's-h-go').checked }; var b = { on: Q(el, 's-b-on').checked, ex: [] };
        HD.BZ.forEach(function (x) { b[x[0]] = { on: Q(el, 's-b-' + x[0]).checked, f: N('s-b-' + x[0] + 'f', x[2]), t: N('s-b-' + x[0] + 't', x[3]) }; });
        el.querySelectorAll('[data-bx]').forEach(function (r) { var g = function (k) { return r.querySelector('[data-b="' + k + '"]').value; }, f = g('f'), t = g('t') || f; if (f) b.ex.push({ n: g('n').trim(), f: f < t ? f : t, t: f < t ? t : f }); }); c.bz = b; } },
    view: { t: 'תצוגה', h: function (c) { return '<label id="set-start">עמוד הפתיחה ' + sel('s-home', c.home || 'home', A.order.filter(function (i) { return i !== 'about' && i !== 'settings'; }).map(function (i) { return [i, A.pages[i].title]; })) + '</label><label id="set-nav">התפריט ' + sel('s-nav', c.nav || 'auto', [['auto', 'לפי רוחב המסך'], ['side', 'בצד'], ['top', 'למעלה']]) + '</label>' + chk('s-nm', c.navMini, 'תפריט צד מצומצם: אייקונים בלבד, ונפתח בריחוף') + '<label id="set-sort">סדר הסדרים בלוח ובטבלה ' + sel('s-sort', c.sdSort || '', [['', 'כמו ברשימה'], ['frame', 'לפי מסגרות']]) + '</label>'; },
      s: function (c, el) { c.home = Q(el, 's-home').value; c.nav = Q(el, 's-nav').value; c.navMini = Q(el, 's-nm').checked; c.sdSort = Q(el, 's-sort').value; } },
    sedarim: { t: 'הסדרים שלי', h: function () { return '<div id="set-sedarim">' + (SD.list().map(function (s) { return '<p class="set-sd"><b>' + A.esc(s.name) + '</b> <span class="ltr">' + FR.hours(s) + '</span> · ' + FR.days(s) + (s.until ? ' · עד ' + A.esc(A.heb(s.until)) : '') + ' <button type="button" class="a-btn is-s" data-s="seder" data-id="' + s.id + '">עריכה</button></p>'; }).join('') || '<p class="muted">אין עדיין סדרים.</p>') + '<button type="button" class="a-btn" data-s="seder">הוספת סדר, קבוע או גמיש</button></div>'; } },
    track: { t: 'איחורים', h: function (c) { return '<label id="set-late">' + chk('s-lo', !c.late || c.late.on !== false, 'מעקב איחורים') + ' איחור אחרי <input type="number" min="0" id="s-lg" value="' + ((c.late && c.late.grace) || 0) + '"> דקות · איחור גדול אחרי <input type="number" min="0" id="s-lb" value="' + ((c.late && c.late.big) || '') + '" placeholder="בלי"> דקות</label><div id="set-grades"><label class="sd-inl">' + chk('s-gr', !!(c.late && c.late.gOn), 'דרגות איחור') + '</label><p class="muted">כל דרגה חלה מהדקה שנרשמה ועד הדרגה הבאה. קנס (לא חובה) בא במקום קנס האיחור הרגיל בחישוב המלגה.</p>' + [0, 1, 2, 3].map(function (i) { var g = ((c.late && c.late.grades) || [])[i] || {}; return '<div class="mk-r"><label>מ־ <input type="number" min="0" class="mk-n" data-gm="' + i + '" value="' + (g.m == null ? '' : g.m) + '"> דקות</label><label>שם <input type="text" maxlength="20" data-gn="' + i + '" value="' + A.esc(g.n || '') + '" placeholder="' + ['איחור קל', 'איחור בינוני', 'איחור כבד', ''][i] + '"></label><label>קנס (₪) <input type="number" min="0" class="mk-n" data-gf="' + i + '" value="' + (g.f || '') + '"></label></div>'; }).join('') + '</div>'; }, s: function (c, el) { c.late = { big: +Q(el, 's-lb').value || 0, on: Q(el, 's-lo').checked, grace: +Q(el, 's-lg').value || 0 , gOn: Q(el, 's-gr').checked, grades: [0, 1, 2, 3].map(function (i) { var g = function (a) { return el.querySelector('[data-' + a + '="' + i + '"]'); }; return g('gm').value === '' ? null : { m: +g('gm').value, n: g('gn').value.trim() || g('gn').placeholder || 'דרגה ' + (i + 1), f: +g('gf').value || 0 }; }).filter(Boolean).sort(function (a, b) { return a.m - b.m; }) }; } },
    sdview: { t: 'שמירת סדרים — התצוגה', h: function (c) { var v = c.sdV || {}; return '<div id="set-sdview"><label>להציג ' + sel('s-vk', v.kind || 'month', SD.KINDS) + '</label><span id="s-vc"' + (v.kind === 'custom' ? '' : ' hidden') + '><label>מתאריך <input type="date" id="s-vf" value="' + (v.from || A.add(A.today(), -29)) + '"></label> <label>עד <input type="date" id="s-vt" value="' + (v.to || A.today()) + '"></label></span> <label>צורה ' + sel('s-vm', c.sdView || 'board', [['board', 'לוח'], ['table', 'טבלה']]) + '</label><p class="muted">בחירת סדרים וימים להצגה, ושמירה כתצוגה בשם — בכפתור ״מה להציג…״ בעמוד.</p></div>'; },
      s: function (c, el) { var a = Q(el, 's-vf').value, b = Q(el, 's-vt').value; if (a > b) { var q = a; a = b; b = q; } if (A.num(b) - A.num(a) > 750) b = A.add(a, 750); c.sdV = Object.assign({}, c.sdV, { kind: Q(el, 's-vk').value, from: a, to: b }); c.sdView = Q(el, 's-vm').value; Q(el, 's-vc').hidden = c.sdV.kind !== 'custom'; SD.resetMode(); } },
    marks: { t: 'סימונים: מוסר, תענ״ד וכל דבר אחר', h: function () { return '<div id="set-marks"><p class="muted">כל סימון בנפרד: השם, השעה, האות שמופיעה בלוח, ואיפה הוא מוצג. ״נספר״ — הדקות נוספות לשעות הלימוד.</p>' + MK.defs().map(function (m) {
        var i = function (k, t) { return '<label class="sd-inl"><input type="checkbox" data-m="' + k + '"' + (m[k] ? ' checked' : '') + '> ' + t + '</label>'; };
        return '<div class="mk-r" data-mk0="' + m.id + '">' + i('on', 'פעיל') + '<label>שם <input type="text" data-m="name" maxlength="30" value="' + A.esc(m.name) + '"></label><label>סימון <input type="text" data-m="sign" maxlength="3" class="mk-s" value="' + A.esc(m.sign || '') + '"></label><label>שעה <input type="time" data-m="time" value="' + A.esc(m.time || '') + '"></label><label>דקות <input type="number" min="0" max="600" data-m="min" class="mk-n" value="' + (m.min || '') + '"></label>' +
          (/^(am|pm|tanad)$/.test(m.id) ? '<span class="muted">' + (m.per === 'seder' ? 'לכל סדר' : 'ליום') + '</span>' : '<select data-m="per">' + PL.opts([['day', 'ליום'], ['seder', 'לכל סדר']], m.per || 'day') + '</select>') + i('board', 'בלוח') + i('sum', 'בסיכום') + i('count', 'נספר') +
          (/^(am|pm|tanad)$/.test(m.id) ? '' : '<button type="button" class="a-x" data-s="mk-del" data-id="' + m.id + '" title="מחיקה">' + IC('x') + '</button>') +
          (m.per === 'seder' && SD.list().length ? '<div class="mk-sd muted">בסדרים: ' + SD.list().map(function (s) { return '<label class="sd-inl"><input type="checkbox" data-ms0="' + s.id + '"' + (MK.inSeder(m, s) ? ' checked' : '') + '> ' + A.esc(s.name) + '</label>'; }).join(' ') + '</div>' : '') + '</div>'; }).join('') + '<button type="button" class="a-btn is-s" data-s="mk-add">סימון חדש</button></div>'; },
      s: function (c, el) { c.mk = MK.defs().map(function (m) { var r = el.querySelector('[data-mk0="' + m.id + '"]'); if (!r) return m; var o = Object.assign({}, m); r.querySelectorAll('[data-m]').forEach(function (x) { var k = x.dataset.m; o[k] = x.type === 'checkbox' ? x.checked : k === 'min' ? +x.value || 0 : x.value.trim(); }); o.name = o.name || m.name;
        var sd = [].slice.call(r.querySelectorAll('[data-ms0]')); if (sd.length) { if (m.id === 'tanad') sd.forEach(function (x) { c.sedarim.forEach(function (s) { if (s.id === x.dataset.ms0) s.tanad = x.checked; }); }); else o.sids = sd.every(function (x) { return x.checked; }) ? null : sd.filter(function (x) { return x.checked; }).map(function (x) { return x.dataset.ms0; }); }
        return o; }); } },
    show: { t: 'מה מוצג — כל פרט אפשר להסתיר', h: function () { return '<div id="set-show">' + MK.SHOW.map(function (g) { return '<fieldset class="sd-fs"><legend>' + g[1] + '</legend>' + g[2].map(function (x) { return '<label class="sd-inl"><input type="checkbox" data-sh="' + x[0] + '"' + (MK.show(x[0]) ? ' checked' : '') + '> ' + x[1] + '</label>'; }).join('') + '</fieldset>'; }).join('') + '</div>'; },
      s: function (c, el) { c.show = {}; el.querySelectorAll('[data-sh]').forEach(function (x) { if (!x.checked) c.show[x.dataset.sh] = false; }); } },
    state: { t: 'השמות והסימנים של מצבי הסדר', h: function () { return '<div id="set-state">' + ['full', 'late', 'part', 'abs', 'none'].map(function (k) { return '<label>' + MK.STD[k][1] + ' <input type="text" class="mk-s" maxlength="3" data-ss="' + k + '" value="' + A.esc(MK.st(k)[0]) + '" title="סימן"> <input type="text" maxlength="20" data-sn="' + k + '" value="' + A.esc(MK.st(k)[1]) + '" title="שם"></label>'; }).join('') + '</div>'; },
      s: function (c, el) { c.st = {}; el.querySelectorAll('[data-ss]').forEach(function (x) { var k = x.dataset.ss, n = el.querySelector('[data-sn="' + k + '"]').value.trim(); c.st[k] = { s: x.value.trim(), n: n || MK.STD[k][1] }; }); } },
    pages: { t: 'העמודים בתפריט', h: function () { return '<div id="set-pages">' + A.order.map(function (id) { return '<label><input type="checkbox" data-po="' + id + '"' + (A.hidden(id) ? '' : ' checked') + (id === 'settings' ? ' disabled' : '') + '> <input type="text" maxlength="24" data-pn="' + id + '" value="' + A.esc(A.titleOf(id)) + '"></label>'; }).join('') + '<p class="muted">עמוד מוסתר לא מופיע בתפריט ובעמוד הבית; הנתונים שלו נשמרים, והחיפוש עדיין מגיע אליו.</p></div>'; },
      s: function (c, el) { c.pg = {}; el.querySelectorAll('[data-po]').forEach(function (x) { var id = x.dataset.po, n = el.querySelector('[data-pn="' + id + '"]').value.trim(), o = {}; if (!x.checked) o.off = true; if (n && n !== A.pages[id].title) o.name = n; if (o.off || o.name) c.pg[id] = o; }); if ((c.pg[c.home] || {}).off) c.home = 'sedarim'; } },
    auto: { t: 'רישום אוטומטי ותזכורות', h: function (c) { return '<div id="set-auto">' + chk('s-ai', c.autoIn !== false, 'לרשום כניסה לבד כשאוצריא נפתחת בזמן סדר, ולשאול אם התחלת קודם') + '<br>' + chk('s-rm', c.remind !== false, 'להזכיר כשסדר התחיל ולא נרשמה כניסה') + '<br>' + chk('s-dc', c.decline !== false, 'להתריע כשזמן הלימוד יורד שלושה שבועות ברצף') + '<br>' + chk('s-sy', c.sys !== false, 'תזכורות במחשב לאירועים, למשימות ולתכנון') + '<br>' + chk('s-nb', !c.nobar, 'כפתור הטיימר בסרגל הקורא של אוצריא') + '<p class="muted">רישום בפתיחת אוצריא והתזכורות צריכים אישור חד־פעמי: בהגדרות של אוצריא, תוספים, ״אברך״, הרשאות: ״הפעלה ברקע״ ו״התראות מערכת״.</p></div>'; },
      s: function (c, el) { c.autoIn = Q(el, 's-ai').checked; c.remind = Q(el, 's-rm').checked; c.decline = Q(el, 's-dc').checked; c.sys = Q(el, 's-sy').checked; c.nobar = !Q(el, 's-nb').checked; A.set('a:noremind', !c.remind); A.set('a:nobar', c.nobar); } },
    enf: { t: 'חובות הלימוד: צלצול ונעילה', h: function () { return EN.html(); }, s: function (c, el) { EN.save(c, el); } },
    goal: { t: 'יעדים', h: function (c) { return '<label id="set-goal">יעד לימוד יומי (שעות) <input type="number" min="0" step="0.5" id="s-gd" value="' + ((c.goal && c.goal.daily) ? c.goal.daily / 60 : '') + '"></label><p id="set-gweek">יעד שונה לכל יום (שעות, ריק — כמו היעד היומי): ' + A.DOWS.map(function (d, i) { var w = c.goal && c.goal.week && c.goal.week[i]; return '<label class="sd-inl">' + d + ' <input type="number" class="mk-n" min="0" max="24" step="0.5" data-gw="' + i + '" value="' + (w == null ? '' : w / 60) + '"></label>'; }).join(' ') + '</p>' + chk('s-gt', !c.goal || c.goal.timerCounts !== false, 'הטיימר נספר ביעד') + '<label id="set-goals">קביעויות יומיות — שורה לכל אחת <textarea id="s-gl" rows="3">' + A.esc((c.goals || []).map(function (g) { return g.text; }).join('\n')) + '</textarea></label>'; },
      s: function (c, el) { c.goal = { daily: Math.round((+Q(el, 's-gd').value || 0) * 60), timerCounts: Q(el, 's-gt').checked, week: [].slice.call(el.querySelectorAll('[data-gw]')).map(function (x) { return x.value === '' ? null : Math.round(+x.value * 60); }) }; var old = c.goals || []; c.goals = Q(el, 's-gl').value.split(/\n+/).map(function (t) { return t.trim(); }).filter(Boolean).map(function (t) { return old.filter(function (g) { return g.text === t; })[0] || { id: A.uid('g'), text: t }; }); } },
    hesbon: { t: 'בואו חשבון', h: function (c) { var h = c.hesbon || {}; return '<label id="set-hesbon">משבצת ' + sel('s-sl', h.slot || 30, [[15, 'רבע שעה'], [30, 'חצי שעה'], [60, 'שעה']]) + ' משעה <input type="time" id="s-hf" value="' + (h.from || '05:00') + '"> עד <input type="time" id="s-ht" value="' + (h.to || '01:00') + '"></label>'; }, s: function (c, el) { c.hesbon = { slot: +Q(el, 's-sl').value, from: Q(el, 's-hf').value || '05:00', to: Q(el, 's-ht').value || '01:00' }; } },
    cats: { t: 'קטגוריות של בואו חשבון', h: function () { return '<div id="set-cats" class="set-cats">' + HS.cats().map(function (k, i) { return '<div class="set-cat"><input type="color" data-ci="' + i + '" value="' + k.color + '"><input type="text" maxlength="24" data-cn="' + i + '" value="' + A.esc(k.name) + '"><label class="sd-inl"><input type="checkbox" data-cs="' + i + '"' + (k.study ? ' checked' : '') + '> לימוד</label><label class="sd-inl"><input type="checkbox" data-cw="' + i + '"' + (k.waste ? ' checked' : '') + '> בזבוז</label>' + (k.id === 'study' ? '' : '<button type="button" class="a-x" data-s="cat-del" data-id="' + k.id + '" title="מחיקת הקטגוריה">' + IC('x') + '</button>') + '</div>'; }).join('') + '<button type="button" class="a-btn is-s" data-s="cat-add">הוספת קטגוריה</button></div>'; },
      s: function (c, el) { c.cats = HS.cats().map(function (k, i) { var g = function (a) { return el.querySelector('[data-' + a + '="' + i + '"]'); }; return g('cn') ? Object.assign({}, k, { color: g('ci').value, name: g('cn').value.trim() || k.name, study: g('cs').checked || undefined, waste: g('cw').checked || undefined }) : k; }); } },
    chart: { t: 'מה מופיע בסיכום', h: function (c) { var on = PL.partsOn(); return '<div id="set-chart"><label>גרף ' + sel('s-ck', (c.chart || {}).kind || 'bar', [['bar', 'עמודות'], ['line', 'קווים']]) + '</label>' + PL.PARTS.map(function (p) { return '<label><input type="checkbox" data-cp="' + p[0] + '"' + (on.indexOf(p[0]) >= 0 ? ' checked' : '') + '> ' + p[1] + '</label>'; }).join('') + '</div>'; }, s: function (c, el) { var p = {}; el.querySelectorAll('[data-cp]').forEach(function (x) { p[x.dataset.cp] = x.checked; }); c.chart = { kind: Q(el, 's-ck').value, parts: p }; } },
    lock: { t: 'סיסמה בכניסה (לא חובה)', h: function (c) { return '<p id="set-lock">' + (c.lock ? 'מוגדרת סיסמה. <button type="button" class="a-btn is-s" data-s="unlock">ביטול הסיסמה</button>' : '<button type="button" class="a-btn is-s" data-s="lock">הגדרת סיסמה</button>') + '</p><p class="muted">מסתירה את התוסף מעיני אחרים במחשב. הנתונים עצמם אינם מוצפנים.</p>'; } },
    data: { t: 'גיבוי, איפוס וייבוא', s: function (c, el) { c.backup = Object.assign({}, c.backup, { auto: Q(el, 's-bk').value }); }, h: function (c) { var b = c.backup || {}; return '<div id="set-backup"><label>גיבוי אוטומטי ' + sel('s-bk', b.auto || 'daily', [['daily', 'כל יום'], ['weekly', 'כל שבוע'], ['monthly', 'כל חודש'], ['off', 'כבוי']]) + '</label><p class="f-src"><button type="button" class="a-btn is-pri" data-s="bk-dir">' + IC('folder') + 'פתיחת תיקיית הגיבוי</button> <button type="button" class="a-btn" data-s="bk-now">גיבוי עכשיו</button> <button type="button" class="a-btn" data-s="dl">הורדת גיבוי לקובץ</button> <label class="a-btn">שחזור מקובץ<input type="file" id="s-up" accept=".json" hidden></label></p><p class="muted">מה שרשמתם לא נמחק אף פעם מעצמו. גם הגיבויים נשמרים לתמיד. הם נמצאים בתוך התוסף, ולכן כדאי שיהיה גם עותק בקובץ, למקרה של הסרת התוסף או החלפת מחשב.</p>' +
        (FL.can() ? '<p class="f-src"><button type="button" class="a-btn is-s" data-s="bk-file">' + (b.file ? 'שינוי קובץ הגיבוי במחשב' : 'שמירת הגיבוי גם בקובץ קבוע במחשב') + '</button> <span class="muted">' + (b.file ? 'מתעדכן לבד: ' + A.esc(b.file.name) : 'בוחרים מקום פעם אחת, והקובץ מתעדכן לבד עם כל גיבוי.') + '</span>' + (b.file ? ' <button type="button" class="a-link" data-s="bk-nofile">ביטול</button>' : '') + '</p>' : '') + '</div>' +
        '<div id="set-ys"><p class="f-src"><label class="a-btn">ייבוא מ״שמירת סדרים״<input type="file" id="s-ys" accept=".json" hidden></label> <span class="muted">בתוסף ״שמירת סדרים״: הגדרות ← הורדת גיבוי. בוחרים כאן את הקובץ שירד (seder-backup).</span></p></div><div id="set-reset"><p class="f-src"><button type="button" class="a-btn is-danger" data-s="reset">איפוס נתונים…</button> <button type="button" class="a-btn is-s" data-s="bk-undo">' + IC('undo') + 'ביטול השחזור או האיפוס האחרון</button></p></div><p id="set-import"><button type="button" class="a-btn is-s" data-s="import">ייבוא נתונים מגרסה 0.0.x</button></p><p id="set-wizard"><button type="button" class="a-btn is-s" data-s="wizard">פתיחת אשף ההגדרה</button></p>'; } }
  };
  var ALL = ['view', 'pages', 'cal', 'moed', 'start', 'sedarim', 'sdview', 'marks', 'show', 'state', 'track', 'goal', 'auto', 'enf', 'hesbon', 'cats', 'chart', 'lock', 'data'];
  function setHtml(c, ks) { return ks.map(function (k) { return '<section class="a-card a-form" data-set="' + k + '"><h3>' + SET[k].t + '</h3>' + SET[k].h(c) + '</section>'; }).join(''); }
  // שומר רק את הקבוצה שהשתנתה; close — סגירת החלונית לפני פתיחת חלונית אחרת
  function wireSet(el, close) {
    el.onchange = async function (e) { if (e.target.id === 's-up' || e.target.id === 's-ys') { var uf = e.target.files[0]; e.target.value = ''; if (close) close(); return restore(uf); } var g = e.target.closest('[data-set]'); if (!g || !SET[g.dataset.set].s) return; var c = await A.get('a:conf', dflt()); SET[g.dataset.set].s(c, g); await A.set('a:conf', c); applyNav(); A.toast('נשמר', 'ok'); };
    var redo = function (g) { var k = g.dataset.set; g.innerHTML = '<h3>' + SET[k].t + '</h3>' + SET[k].h(A.peek('a:conf')); };
    el.onclick = async function (e) { var b = e.target.closest('[data-s]'); if (!b) return; var a = b.dataset.s;
      if (a === 'dl') return A.download('avrech-backup-' + A.today() + '.json', JSON.stringify(await dump()), 'application/json');
      if (a === 'import') { var n = await migrate(true); A.toast(n ? 'יובאו ' + n + ' פריטים' : 'לא נמצאו נתונים מגרסה קודמת', n ? 'ok' : ''); return; }
      if (a === 'mk-add' || a === 'mk-del') { var g0 = b.closest('[data-set]'), c0 = await A.get('a:conf', dflt()); SET.marks.s(c0, g0);
        if (a === 'mk-add') c0.mk.push({ id: A.uid('m'), name: 'סימון חדש', sign: '', time: '', min: 0, per: 'day', on: true, board: true, sum: true }); else { if (!(await A.confirm('מחיקת סימון', 'למחוק את הסימון? מה שכבר סומן לא יוצג יותר.'))) return; c0.mk = c0.mk.filter(function (x) { return x.id !== b.dataset.id; }); }
        await A.set('a:conf', c0); redo(g0); if (a === 'mk-add') { var ni = g0.querySelectorAll('[data-m="name"]'); ni = ni[ni.length - 1]; ni.focus(); ni.select(); } return; }
      if (a === 'cat-add' || a === 'cat-del') { var g1 = b.closest('[data-set]'), c1 = await A.get('a:conf', dflt()); SET.cats.s(c1, g1);
        if (a === 'cat-add') c1.cats.push({ id: A.uid('c'), name: 'קטגוריה חדשה', color: '#3a6ea5' }); else { if (!(await A.confirm('מחיקת קטגוריה', 'למחוק את הקטגוריה? משבצות שכבר סומנו בה יופיעו כלא מסומנות.'))) return; c1.cats = c1.cats.filter(function (x) { return x.id !== b.dataset.id; }); }
        await A.set('a:conf', c1); redo(g1); if (a === 'cat-add') { var nc = g1.querySelectorAll('[data-cn]'); nc = nc[nc.length - 1]; nc.focus(); nc.select(); } return; }
      if (a === 'bz-add' || a === 'bz-del') { var g2 = b.closest('[data-set]'), c5 = await A.get('a:conf', dflt()); SET.moed.s(c5, g2); if (a === 'bz-add') c5.bz.ex.push({ n: '', f: A.today(), t: A.add(A.today(), 7) }); else c5.bz.ex.splice(+b.dataset.id, 1); await A.set('a:conf', c5); return redo(g2); }
      if (a === 'st-clr') { var cs = await A.get('a:conf', dflt()); delete cs.start; await A.set('a:conf', cs); A.toast('התאריכים בוטלו', 'ok'); return redo(b.closest('[data-set]')); }
      if (a === 'bk-now') { await snapshot(); return A.toast('הגיבוי נשמר', 'ok'); }
      if (a === 'bk-dir') { if (close) close(); return bkDir(); }
      if (a === 'bk-undo') { var un = await A.get('b:undo', null); if (!un) return A.toast('אין שחזור או איפוס לבטל', 'error'); if (close) close(); return restoreObj(un, true); }
      if (a === 'bk-nofile') { var c2 = await A.get('a:conf'); delete c2.backup.file; await A.set('a:conf', c2); return redo(b.closest('[data-set]')); }
      if (a === 'bk-file') { var w = await FL.write('אברך - גיבוי', 'json', JSON.stringify(await dump())); if (!w) return A.toast('הקובץ לא נשמר', 'error'); if (!w.token) return A.toast('נשמר עותק אחד. במכשיר הזה אי אפשר לעדכן אותו לבד', ''); var c3 = await A.get('a:conf'); c3.backup = Object.assign({}, c3.backup, { file: w }); await A.set('a:conf', c3); A.toast('הגיבוי יישמר גם בקובץ ' + w.name, 'ok'); return redo(b.closest('[data-set]')); }
      if (a === 'reset') { if (close) close(); return reset(); }
      if (close) close(); if (a === 'wizard') return wizard(); if (a === 'seder') return SD.sederDialog(b.dataset.id ? SD.byId(b.dataset.id) : null);
      if (a === 'lock') return setLock(); if (a === 'unlock') { var c = await A.get('a:conf'); if (await askPass('ביטול הסיסמה', c.lock)) { delete c.lock; await A.set('a:conf', c); A.toast('הסיסמה בוטלה', 'ok'); A.refresh(); } } };
  }
  async function renderSettings(el) { el.innerHTML = '<div class="a-head"><h2>הגדרות</h2></div>' + setHtml(await A.get('a:conf', dflt()), ALL); wireSet(el); }
  async function drawer(p) { var box0, r = await A.dialog('הגדרות — ' + p.title, setHtml(await A.get('a:conf', dflt()), p.set), [['כל ההגדרות', 'all'], ['סגירה', '']], function (box) { box0 = box; wireSet(box.querySelector('.a-dlg-b'), function () { box.closest('.a-dlg-bg').remove(); }); }, true); if (r.v === 'all') return A.go('settings'); A.refresh(); }
  function applyNav() {
    var cf = A.peek('a:conf') || {}; document.body.dataset.nav = cf.nav || 'auto'; document.body.dataset.mini = cf.navMini ? '1' : ''; var nav = A.$('a-nav'); if (!nav) return;
    var nb = A.$('a-navb'); if (nb) { nb.innerHTML = IC(cf.navMini ? 'navOpen' : 'navShut'); nb.title = cf.navMini ? 'תפריט רחב' : 'תפריט צר, אייקונים בלבד'; nb.setAttribute('aria-label', nb.title); }
    nav.innerHTML = A.order.filter(function (id) { return !A.hidden(id); }).map(function (id) { return '<button type="button" data-go="' + id + '" class="' + (A.cur() === id ? 'is-on' : '') + '">' + (id === 'ol' ? '<img class="ic" src="icon/ol.png" alt="">' : IC(id)) + '<span>' + A.esc(A.titleOf(id)) + '</span></button>'; }).join('');
  }

  // ------------------------------------------------------------ סיסמה
  async function hash(s, salt) { try { var b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + '|' + s)); return [].map.call(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, '0'); }).join(''); } catch (e) { var h = 5381; (salt + '|' + s).split('').forEach(function (c) { h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; }); return 'x' + h; } }
  async function setLock() {
    var r = await A.dialog('הגדרת סיסמה', '<div class="a-form"><label>סיסמה <input type="password" id="lk-1" autocomplete="new-password"></label><label>שוב <input type="password" id="lk-2" autocomplete="new-password"></label><label>רמז (יוצג במסך הכניסה, לא חובה) <input type="text" id="lk-h"></label></div>', [['ביטול', ''], ['שמירה', 'ok']]); if (r.v !== 'ok') return;
    var a = r.box.querySelector('#lk-1').value, b = r.box.querySelector('#lk-2').value; if (!a || a !== b) return A.toast(a ? 'הסיסמאות אינן זהות' : 'לא הוקלדה סיסמה', 'error');
    var c = await A.get('a:conf'), salt = A.uid('k'); c.lock = { salt: salt, h: await hash(a, salt), hint: r.box.querySelector('#lk-h').value.trim() }; await A.set('a:conf', c); A.toast('הסיסמה נשמרה — תישאל בכניסה הבאה', 'ok'); A.refresh();
  }
  async function askPass(t, lock) { var r = await A.dialog(t, '<div class="a-form"><label>הסיסמה <input type="password" id="lk-p" autocomplete="off"></label></div>', [['ביטול', ''], ['אישור', 'ok']]); if (r.v !== 'ok') return false; var ok = (await hash(r.box.querySelector('#lk-p').value, lock.salt)) === lock.h; if (!ok) A.toast('הסיסמה שגויה', 'error'); return ok; }
  // מסך כניסה. מי ששכח — מבקש ביטול, והסיסמה נמחקת אחרי 24 שעות (כדי שלא יינעל לתמיד)
  async function lockGate() {
    var c = await A.get('a:conf'), L = c.lock; if (!L) return; if (L.reset && Date.now() - L.reset > 864e5) { delete c.lock; await A.set('a:conf', c); A.toast('הסיסמה בוטלה לפי בקשתך'); return; }
    return new Promise(function (res) {
      var d = document.createElement('div'); d.id = 'a-lock'; d.innerHTML = '<form>' + ART.svg('art') + '<h2>אברך</h2><input type="password" id="lk-in" placeholder="סיסמה" autocomplete="off"><button class="a-btn is-pri">כניסה</button><p id="lk-m" class="muted">' + (L.hint ? 'רמז: ' + A.esc(L.hint) : '') + '</p><button type="button" class="a-link" id="lk-f">שכחתי את הסיסמה</button></form>'; document.body.appendChild(d); d.querySelector('#lk-in').focus();
      d.querySelector('form').onsubmit = async function (e) { e.preventDefault(); if ((await hash(d.querySelector('#lk-in').value, L.salt)) === L.h) { if (L.reset) { delete L.reset; await A.set('a:conf', c); } d.remove(); res(); } else d.querySelector('#lk-m').textContent = 'הסיסמה שגויה'; };
      d.querySelector('#lk-f').onclick = async function () { if (!L.reset) { L.reset = Date.now(); await A.set('a:conf', c); } d.querySelector('#lk-m').textContent = 'הסיסמה תבוטל ב־' + new Date(L.reset + 864e5).toLocaleString('he-IL', { weekday: 'long', hour: '2-digit', minute: '2-digit' }) + '. כניסה עם הסיסמה עד אז — מבטלת את הבקשה.'; };
    });
  }

  // ------------------------------------------------------------ תגובה (תוסף ניסיוני)
  // דרך אוצריא: הדיווח עובר למפתח, ומשם נפתחת ממנו פנייה ב-GitHub. בקובץ העצמאי, או אם השליחה נכשלה — פנייה ב-GitHub ישירות
  function viaStore() { return window.AVRECH_CHANNEL === 'store' && A.has() && !window.AVRECH_STANDALONE; }
  async function sendFb(text, title, type) {
    text = String(text || '').trim(); if (!text) return A.toast('לא נכתבה תגובה', 'error'); var det = 'אברך ' + A.VERSION + (window.AVRECH_STANDALONE ? ' (קובץ עצמאי)' : '') + '\n' + (title ? '[' + title + ']\n' : '') + text;
    if (viaStore()) { var r = await A.raw('feedback.report', { details: det, reportType: type || 'other' }); if (r.data === 'cancelled') return; if (r.ok) return A.toast(r.data === 'queued' ? 'התגובה תישלח כשיהיה חיבור' : 'תודה! התגובה נשלחה.', 'ok'); A.toast('השליחה דרך אוצריא לא הצליחה. נפתח דף פנייה ב־GitHub', 'error'); }
    A.openUrl(REPO + '/issues/new?labels=kollel&title=' + encodeURIComponent('[אברך] ' + (title || 'תגובה')) + '&body=' + encodeURIComponent(det));
  }
  function fbBody(intro) { return (intro ? '<p><b>זהו תוסף ניסיוני.</b> נשמח לשמוע מה מיותר, מה חסר ומה לא ברור.</p>' : '') + '<label class="fb-l">סוג <select id="fb-k"><option value="other">הצעה או תגובה</option><option value="bug">משהו לא עובד</option><option value="content">טעות בתוכן או בחישוב</option></select></label><label class="fb-l">התגובה<textarea id="fb-t" rows="5" maxlength="3000" class="fb-t" placeholder="חסר לי… / מיותר בעיניי… / לא הבנתי איך…"></textarea></label><p class="muted">' + (viaStore() ? 'נשלחת דרך אוצריא, ומשם נפתחת פנייה ציבורית ב־GitHub. לכן לא כותבים כאן פרטים אישיים.' : 'נפתח דף פנייה ב־GitHub עם מה שכתבת. הדף ציבורי, ולכן לא כותבים בו פרטים אישיים.') + '</p>'; }
  async function feedback() { var r = await A.dialog('תגובה על ״אברך״', fbBody(false), [['ביטול', ''], ['שליחה', 'ok']]); if (r.v === 'ok') sendFb(r.box.querySelector('#fb-t').value, '', r.box.querySelector('#fb-k').value); }
  async function expNotice() { if (await A.get('a:exp', 0)) return; await A.set('a:exp', 1); var r = await A.dialog('תוסף ניסיוני', fbBody(true), [['שליחת תגובה', 'send'], ['הבנתי', 'ok']]); if (r.v === 'send') sendFb(r.box.querySelector('#fb-t').value, '', r.box.querySelector('#fb-k').value); }

  async function dump() { var o = { app: 'avrech', v: A.VERSION, at: new Date().toISOString(), data: {} }, ks = await A.keys(); for (var i = 0; i < ks.length; i++) if (/^a:/.test(ks[i])) o.data[ks[i]] = await A.get(ks[i]); return o; }
  async function restore(f) {
    if (!f) return; var t = await f.text(), o; try { o = JSON.parse(t); } catch (e) { return A.toast('הקובץ אינו גיבוי תקין', 'error'); }
    if (YS.is(o)) return YS.run(o); if (!o || !o.data) return A.toast('הקובץ אינו גיבוי של ״אברך״ או של ״שמירת סדרים״', 'error');
    return restoreObj(o);
  }
  // גיבויים בתוך אחסון התוסף: b:<תאריך>. נשמרים לתמיד: כל גיבוי מ-30 הימים האחרונים, ומלפני כן האחרון של כל חודש (כל גיבוי כולל את כל הנתונים מההתחלה). b:undo — המצב שלפני שחזור או איפוס
  async function snaps() { return (await A.keys()).filter(function (k) { return /^b:\d{4}-\d{2}-\d{2}$/.test(k); }).sort().reverse(); }
  async function snapshot() {
    var d = await dump(); await A.set('b:' + A.today(), d); var l = await snaps(), seen = {}, lim = 'b:' + A.add(A.today(), -30); for (var i = 0; i < l.length; i++) { var mo = l[i].slice(0, 9); if (l[i] < lim && seen[mo]) await A.del(l[i]); seen[mo] = 1; }
    var c = await A.get('a:conf'); c.backup = Object.assign({ auto: 'daily' }, c.backup, { last: A.today() });
    if (c.backup.file && FL.can()) { var w = await FL.write(c.backup.file.name, 'json', JSON.stringify(d), c.backup.file.token); c.backup.fileErr = !w || undefined; }
    await A.set('a:conf', c);
  }
  async function autoBackup() { var b = (A.peek('a:conf') || {}).backup || {}, n = { daily: 1, weekly: 7, monthly: 30 }[b.auto || 'daily']; if (n && (!b.last || A.num(A.today()) - A.num(b.last) >= n)) await snapshot(); }
  // ״תיקיית הגיבוי״: כל הגיבויים השמורים, עם שחזור, הורדה ומחיקה
  async function bkDir() {
    var l = await snaps(), c = await A.get('a:conf'), rows = []; for (var i = 0; i < l.length; i++) { rows.push('<div class="bk-r">' + IC('file') + '<span><b>' + A.esc(A.dayTitle(l[i].slice(2))) + '</b></span><button type="button" class="a-btn is-s" data-v="r|' + l[i] + '">שחזור</button><button type="button" class="a-btn is-s" data-v="d|' + l[i] + '">הורדה</button><button type="button" class="a-x" data-v="x|' + l[i] + '" title="מחיקה">' + IC('x') + '</button></div>'); }
    var f = (c.backup || {}).file, r = await A.dialog('תיקיית הגיבוי', (rows.join('') || '<p class="muted">עוד אין גיבוי.</p>') + '<p class="muted">הגיבויים נשמרים לתמיד: אחד לכל יום ב־30 הימים האחרונים, ומלפני כן אחד לכל חודש. כל גיבוי כולל את <b>כל</b> הנתונים מהיום הראשון, ולא רק את אותו יום.' + (f ? ' עותק נוסף במחשב: ' + A.esc(f.name) + ((c.backup || {}).fileErr ? ' (העדכון האחרון שלו נכשל)' : '') + '.' : '') + '</p>', [['סגירה', ''], ['גיבוי עכשיו', 'now']]);
    if (r.v === 'now') { await snapshot(); A.toast('הגיבוי נשמר', 'ok'); return bkDir(); } var p = r.v.split('|'); if (p.length < 2) return; var o = await A.get(p[1]);
    if (p[0] === 'r') return restoreObj(o); if (p[0] === 'd') { A.download('אברך - גיבוי ' + p[1].slice(2) + '.json', JSON.stringify(o), 'application/json'); return bkDir(); }
    if (await A.confirm('מחיקת גיבוי', 'למחוק את הגיבוי הזה?')) await A.del(p[1]); return bkDir();
  }
  async function wipe(re) { var ks = await A.keys(); for (var i = 0; i < ks.length; i++) if (re.test(ks[i])) await A.del(ks[i]); }
  async function restoreObj(o, undo) {
    if (!o || !o.data) return;
    if (!(await A.confirm(undo ? 'ביטול הפעולה האחרונה' : 'שחזור', undo ? 'להחזיר את הנתונים למצב שהיה לפני השחזור או האיפוס האחרון?' : 'השחזור מחליף את הנתונים הנוכחיים. אפשר יהיה לבטל אותו. להמשיך?'))) return;
    var now = await dump(); await wipe(/^a:/); for (var k in o.data) if (/^a:/.test(k)) await A.set(k, o.data[k]); await A.set('b:undo', now); applyNav(); A.toast('הנתונים שוחזרו', 'ok'); A.go('home');
  }
  var GROUPS = [['rec', 'רישומי הסדרים, הטיימר וההערות', /^a:(d|tl):|^a:(run|ask|asked)$/], ['hes', 'סימוני בואו חשבון', /^a:sl:/], ['todo', 'תכנון, משימות ואירועים', /^a:(plan|tasks|events|hide)$/], ['money', 'חשבון כספי', /^a:money$/], ['who', 'מסגרות, כוללים ופרטים אישיים', /^a:(frames|me|kol)$/], ['conf', 'הסדרים, היעדים וכל ההגדרות', /^a:(conf|exp|noremind|nobar)$/]];
  async function reset() {
    var r = await A.dialog('איפוס נתונים', '<p>מה למחוק? לפני האיפוס נשמר גיבוי, ואפשר לבטל את האיפוס בהגדרות.</p><div class="rs-l">' + GROUPS.map(function (g) { return '<label class="sd-inl"><input type="checkbox" class="sw" data-rs="' + g[0] + '"> ' + g[1] + '</label>'; }).join('') + '</div>', [['ביטול', ''], ['איפוס', 'ok']]); if (r.v !== 'ok') return;
    var on = [].slice.call(r.box.querySelectorAll('[data-rs]:checked')).map(function (x) { return x.dataset.rs; }); if (!on.length) return A.toast('לא נבחר מה לאפס', 'error');
    var L = GROUPS.filter(function (g) { return on.indexOf(g[0]) >= 0; }); if (!(await A.confirm('איפוס נתונים', 'יימחקו: ' + L.map(function (g) { return g[1]; }).join('; ') + '. להמשיך?'))) return;
    var now = await dump(), bk = ((await A.get('a:conf')) || {}).backup; for (var i = 0; i < L.length; i++) await wipe(L[i][2]);
    if (on.indexOf('conf') >= 0) await A.set('a:conf', Object.assign(dflt(), { migrated: true, wizardDone: true, backup: bk })); await A.set('b:undo', now);
    applyNav(); tick(); A.toast('הנתונים אופסו', 'ok'); await A.go('home'); if (on.indexOf('conf') >= 0) wizard();
  }

  // ------------------------------------------------------------ העברה מגרסאות 0.0.x
  // רק נתונים שהמשתמש עצמו רשם: סימוני בואו חשבון, מסגרות, פרטים, הערות יום, וזמני כניסה/יציאה שנרשמו.
  async function migrate(force) {
    var c = await A.get('a:conf', dflt()); if (c.migrated && !force) return 0;
    var ks = await A.keys(), n = 0;
    for (var i = 0; i < ks.length; i++) {
      var k = ks[i], v = await A.call('storage.get', { key: k });
      if (/^k:sl:\d{4}-\d{2}$/.test(k) && v) { var t = await A.get('a:sl:' + k.slice(5), {}); Object.keys(v).forEach(function (d) { t[d] = Object.assign({}, v[d], t[d]); }); await A.set('a:sl:' + k.slice(5), t); n++; }
      else if (k === 'k:me' && v) { await A.set('a:me', Object.assign({}, v, await A.get('a:me', {}))); n++; }
      else if (k === 'k:kollelim' && Array.isArray(v) && !(await A.get('a:frames', [])).length) { await A.set('a:frames', v.map(function (f) { return { id: A.uid('f'), name: f.name || f.title || 'מסגרת', kind: f.kind || f.type || '', head: f.head || '', place: f.place || f.location || '', seat: f.seat || '', phone: f.phone || '', learn: f.learn || '', plan: f.plan || '', pay: { base: f.base, perHour: f.perHour, perSeder: f.perSeder, lateFine: f.lateFine, absentFine: f.absentFine, testPay: f.testPay } }; })); n++; }
      else if (/^k:hnote:\d{4}-\d{2}$/.test(k) && v) { for (var d in v) { var dd = d, nt = v[d]; if (nt) await SD.edit(dd, function (x) { x.note = x.note || nt; }); } n++; }
      else if (/^m:\d{4}-\d{2}$/.test(k) && v) {
        for (var day in v) { var src = v[day] || {}; for (var sid in src) { var r = src[sid]; if (!r || typeof r !== 'object' || !(r.events || r.absent)) continue;
          var ins = (r.events || []).filter(function (e) { return e.k === 'in'; }), outs = (r.events || []).filter(function (e) { return e.k === 'out'; }), id = 'old-' + sid;
          if (!SD.byId(id) && !c.sedarim.some(function (s) { return s.id === id; })) c.sedarim.push({ id: id, name: 'סדר ' + ({ a: 'א׳', b: 'ב׳', c: 'ג׳', d: 'ד׳' }[sid] || sid), kind: 'fixed', from: '', to: '', days: [], since: day });
          (function (day0, id0, a, b, abs) { return SD.edit(day0, function (x) { x.s = x.s || {}; var o = x.s[id0] = x.s[id0] || {}; if (a) o.in = a; if (b) o.out = b; if (abs) o.abs = true; }); })(day, id, ins[0] && ins[0].t, outs.length && outs[outs.length - 1].t, r.absent); } }
        n++;
      }
    }
    c.sedarim.forEach(function (s) { if (/^old-/.test(s.id) && !s.days.length) s.days = [0, 1, 2, 3, 4, 5, 6]; });
    c.migrated = true; await A.set('a:conf', c); return n;
  }

  // ------------------------------------------------------------ הפעלה
  A.page({ id: 'related', title: 'תוספים קשורים', render: renderRelated });
  A.page({ id: 'about', title: 'אודות', icon: 'info', render: renderAbout });
  A.page({ id: 'settings', title: 'הגדרות', icon: 'gear', render: renderSettings });

  // עמוד הכניסה: נסגר מעצמו אחרי ארבע שניות וחצי, בלחיצה או במקש. אפשר לכבות בהגדרות
  function splash() {
    return new Promise(function (res) {
      if (!MK.show('splash')) return res();
      var x = document.createElement('div'), t; x.id = 'a-splash'; x.setAttribute('role', 'dialog'); x.setAttribute('aria-label', 'אברך');
      x.innerHTML = '<div class="sp-in"><div class="sp-two">' + ART.svg('art', true) + (A.hidden('ol') ? '' : '<i></i><img src="icon/ol.png" alt="חבורת מקבלי עול תורה">') + '</div><h1>אברך</h1><p class="sp-t">טבלת השעות, בואו חשבון ותכנון לימוד</p><p class="sp-by">מאת: <span class="ltr">Hadabadra</span><br><b>לחברי חבורת מקבלי עול תורה</b></p><button type="button" class="a-btn is-pri">כניסה</button><p class="muted">גרסה ' + A.VERSION + '</p></div>';
      var end = function () { clearTimeout(t); document.removeEventListener('keydown', end, true); if (x.parentNode) x.remove(); res(); };
      x.addEventListener('click', end); document.addEventListener('keydown', end, true); document.body.appendChild(x); ART.play(x); t = setTimeout(end, 4500); x.end = end;
    });
  }
  async function boot() {
    var c = await A.get('a:conf', null), fresh = !c;
    if (!c) { c = dflt(); await A.set('a:conf', c); }
    await migrate(false); c = await A.get('a:conf');
    if ((c.v || 2) < 3) { c.v = 3; c.home = 'home'; await A.set('a:conf', c); }
    // 0.2.1: הסדרים שהועברו מ-0.0.x — בלי התוספת בשם, ובסדר א׳, ב׳, ג׳
    if (c.v < 4) { var old = (c.sedarim || []).filter(function (s) { return /^old-/.test(s.id); }).sort(function (a, b) { return a.id < b.id ? -1 : 1; }); (c.sedarim || []).forEach(function (s) { s.name = String(s.name || '').replace(/\s*\(מהגרסה הקודמת\)/, ''); });
      c.sedarim = (c.sedarim || []).map(function (s) { return /^old-/.test(s.id) ? old.shift() : s; }); c.v = 4; await A.set('a:conf', c); }
    // 0.4.0: גיבוי יומי, רישום כניסה אוטומטי, והקטגוריה ״זמן שנמרח״ גם למי שכבר שינה את הקטגוריות
    if (c.v < 5) { c.backup = Object.assign({}, c.backup); if (!c.backup.auto || c.backup.auto === 'weekly') c.backup.auto = 'daily'; delete c.autoIn; if (c.cats && c.cats.length && !c.cats.some(function (x) { return x.id === 'smear'; })) c.cats.push(HS.DEF_CATS.filter(function (x) { return x.id === 'smear'; })[0]); c.v = 5; await A.set('a:conf', c); }
    // 0.8.0: ״לימוד יומי״ ו״תכנון״ — עמוד אחד, וכך גם ״משימות״ ו״אירועים״. מוסתר רק אם שניהם הוסתרו
    if (c.v < 6) { var pg = c.pg = c.pg || {}; [['plan', 'daily'], ['tasks', 'events']].forEach(function (x) { var a = pg[x[0]] || {}, b = pg[x[1]] || {}; delete pg[x[1]]; if (a.off && b.off) pg[x[0]] = { off: true }; else delete pg[x[0]]; }); c.home = A.real(c.home); c.v = 6; await A.set('a:conf', c); }
    applyNav(); await lockGate(); var sp = splash();
    var nav = A.$('a-nav');
    A.$('a-navb').onclick = async function () { var nc = await A.get('a:conf'); nc.navMini = !nc.navMini; await A.set('a:conf', nc); applyNav(); };
    nav.onclick = function (e) { var b = e.target.closest('[data-go]'); if (b) A.go(b.dataset.go); };
    A.$('a-today').textContent = A.dayTitle(A.today());
    A.$('a-search').onclick = searchBox; A.$('a-timer').onclick = timerMenu;
    document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'ל')) { e.preventDefault(); searchBox(); } });
    await A.get('a:run', null); setInterval(function () { tick(); }, 1000); tick();
    A.on('plugin.page_opened', function (d) { var v = d && d.param && A.real(d.param.view); if (v && A.pages[v] && !A.$('a-lock')) { if (A.$('a-splash')) A.$('a-splash').end(); A.go(v); } });
    // לחיצה על הודעה ממופע הרקע, וחזרה ללשונית אחרי שהוא כתב לאחסון
    A.on('ui.messageClicked', async function (d) { if (!d || !d.payload || !d.payload.ask || A.$('a-lock')) return; A.fresh(); await A.get('a:conf'); await A.get('a:frames', []); SD.askIn(); });
    A.on('plugin.resumed', async function () { if (document.querySelector('.a-dlg-bg') || A.$('a-lock')) return; A.fresh(); await A.get('a:conf', dflt()); await A.get('a:run', null); await A.get('a:frames', []); await A.get('a:events', []); A.refresh(); if (await A.get('a:ask', null)) SD.askIn(); });
    await A.get('a:frames', []); await A.get('a:events', []); await SD.autoIn(); await A.go(A.hidden(c.home || 'home') ? 'sedarim' : c.home || 'home'); autoBackup(); RM.later(); EN.start();
    await sp; if (fresh || (!c.wizardDone && !c.sedarim.length)) wizard(); else { if (await A.get('a:ask', null)) await SD.askIn(); expNotice(); }
  }
  return { dump: dump, restore: restore, boot: boot, wizard: wizard, timer: timer, timerBtns: timerBtns, tick: tick, jump: jump, running: function () { var r = A.peek('a:run'); return !!(r && r.at); }, find: find, applyNav: applyNav, drawer: drawer, feedback: feedback, sendFb: sendFb, plugLink: plugLink, plugClick: plugClick };
})();
