/* אברך — הפעלה בכתיבה: שינוי הגדרות של אברך (מצב לילה, גודל, סיסמה, מתגים, הסתרת עמודים), מסכים של אוצריא, ותגובה או בקשה למפתח.
   אוצריא אינה מאפשרת לתוסף לשנות את ההגדרות שלה, ומסך שלה נפתח דרך A.screen. */
'use strict';

var CTL = (function () {
  // [ביטוי, שם, קריאה, כתיבה] — מתגים שמדליקים ומכבים בכתיבה
  var T = [
    [/כניסה אוטומטית|רישום כניסה (?:לבד|אוטומטי)/, 'רישום כניסה אוטומטי', function (c) { return c.autoIn !== false; }, function (c, v) { c.autoIn = v; }],
    [/יציאה אוטומטית|(?:סימון|רישום) יציאה (?:לבד|אוטומטי)?/, 'רישום יציאה אוטומטי בסוף הסדר', function (c) { return !!c.autoOut; }, function (c, v) { c.autoOut = v; }],
    [/תזכור(?:ת|ות) (?:ל|של ה?)סדר(?:ים)?/, 'תזכורת כשסדר מתחיל', function (c) { return c.remind !== false; }, function (c, v) { c.remind = v; A.set('a:noremind', !v); }],
    [/תזכורות(?: ב?מחשב| מערכת)?|התראות/, 'תזכורות במחשב', function (c) { return c.sys !== false; }, function (c, v) { c.sys = v; }],
    [/(?:תפריט|סרגל)(?: ה?צד)? (?:ה?מצומצם|ה?צר)/, 'תפריט צר', function (c) { return !!c.navMini; }, function (c, v) { c.navMini = v; }],
    [/(?:מראה|עמוד בית|בית|תצוגה) ה?נקי/, 'מראה נקי לעמוד הבית', function (c) { return c.homeClean !== false; }, function (c, v) { c.homeClean = v; }],
    [/(?:כפתור|לחצן) ה?טיימר/, 'כפתור הטיימר בסרגל הקורא', function (c) { return !c.nobar; }, function (c, v) { c.nobar = !v; A.set('a:nobar', !v); }],
    [/מעקב ה?איחורים|(?:סימון|רישום) ה?איחורים/, 'מעקב איחורים', function (c) { return !(c.late && c.late.on === false); }, function (c, v) { c.late = Object.assign({}, c.late, { on: v }); }],
    [/(?:תכונות|פונקציות|אפשרויות|חלקים)(?: של)? (?:ה?גשר|אחת שאלתי)/, 'התכונות של ״אחת שאלתי״', function (c) { return BR.on(); }, function (c, v) { c.br = v; }],
    [/לוח ה?מקשים|מקלדת ה?מספרים/, 'לוח מקשים על המסך', function (c) { return c.pad === 'on'; }, function (c, v) { c.pad = v ? 'on' : 'off'; }],
    [/(?:מצב )?שקט בזמן ה?סדר(?:ים)?|השתקה בזמן ה?סדר(?:ים)?/, 'שקט בזמן הסדרים', function (c) { return !!c.qs; }, function (c, v) { c.qs = v ? 'quiet' : ''; }]
  ];
  // מסכים וכלים של אוצריא: [ביטוי, שם, כתובת, האם צריך שהמילה ״אוצריא״ תופיע]
  var L = [
    [/^(?:תור |רשימת |ניהול )?ה?דיווחי(?:ם)?(?: ש(?:נשמרו|מורים))?$/, 'הדיווחים השמורים באוצריא', 'open/reports', 1], [/^(?:דיווח(?: על תקלה)?|טופס דיווח)$/, 'טופס הדיווח של אוצריא', 'open/report', 1],
    [/^(?:מראה|עיצוב|ערכת (?:נושא|צבעים)|צבעים)$/, 'הגדרות המראה של אוצריא', 'open/settings/design', 1], [/^(?:כתב|גופן|גופנים|טקסט|גודל (?:ה?טקסט|ה?כתב))$/, 'הגדרות הכתב של אוצריא', 'open/settings/text', 1],
    [/^(?:כלים|תוספים|ניהול (?:ה?תוספים|ה?כלים))$/, 'ניהול התוספים באוצריא', 'open/settings/tools', 1], [/^(?:קיצורים|קיצורי מקלדת|קיצורי מקשים)$/, 'קיצורי המקלדת של אוצריא', 'open/settings/shortcuts', 1],
    [/^(?:מערכת)$/, 'הגדרות המערכת של אוצריא', 'open/settings/system', 1], [/^(?:אודות|גרסה|עדכון)$/, 'אודות אוצריא', 'open/settings/about', 1], [/^(?:ספרייה|ספריה|ספרים)$/, 'הגדרות הספרייה של אוצריא', 'open/settings/library', 1], [/^הגדרות$/, 'ההגדרות של אוצריא', 'open/settings', 1],
    [/^(?:ה?לוח שנה|ה?לוח ה?עברי|ה?לוח ה?שנה)$/, 'לוח השנה של אוצריא', 'open/calendar'], [/^ה?היסטוריה$/, 'ההיסטוריה באוצריא', 'open/history'], [/^ה?סימניות$/, 'הסימניות באוצריא', 'open/bookmarks'], [/^(?:ה?מדות ושיעורים|מידות ושיעורים|המרת מידות)$/, 'מדות ושיעורים', 'open/measurements'],
    [/^(?:שמור וזכור)$/, 'שמור וזכור', 'open/shamor_zachor'], [/^(?:הערות אישיות)$/, 'ההערות האישיות באוצריא', 'open/notes'], [/^(?:תיקון קוראים)$/, 'תיקון קוראים', 'open/tikkun_korim'], [/^ה?ספרייה של אוצריא$/, 'הספרייה של אוצריא', 'open/library'],
    [/^(?:ה?דף ה?יומי)$/, 'הדף היומי באוצריא', 'open/daily_page', 1]
  ];
  var Q = [[/^(?:גימטריה|גימטריא)(?: של)? (.+)$/, 'גימטריה', 'open/gematria?q='], [/^(?:ראשי תיבות|פענוח ראשי תיבות|ר"ת)(?: של)? (.+)$/, 'ראשי תיבות', 'open/acronyms_dictionary?q='], [/^(?:מילון ארמי|תרגום מארמית|ארמית)(?: של)? (.+)$/, 'מילון ארמי', 'open/aramaic_dictionary?q='], [/^(?:ביוגרפיה|תולדות)(?: של)? (.+)$/, 'ביוגרפיות', 'open/biographies?q='], [/^(?:איתור מקורות|איתור מקור|מאיפה ה?ציטוט) (.+)$/, 'איתור מקורות', 'open/detection?q=']];
  var ON = /^(?:להפעיל|הפעל|תפעיל|הפעלת|הפעלה של|להדליק|הדלק|תדליק|הדלקת|להציג|הצג|תציג|הצגת|להוסיף|אני רוצה) /, OFF = /^(?:לכבות|כבה|תכבה|כיבוי|לבטל|בטל|תבטל|ביטול|להפסיק|הפסק|תפסיק|להסתיר|הסתר|תסתיר|הסתרת|להסיר|הסר|תסיר|בלי|ללא) /;
  var FB = /^\s*(תגובה|הצעה|דיווח|תקלה|באג|בקשה|בקשת (?:פיצ'?'?ר|תכונה)|פיצ'?'?ר)\s*[:\-]\s*([\s\S]+)$/;

  // תגובה: כל מה שאחרי הנקודתיים הוא התוכן, גם אם יש בו כמה משפטים (#206, #217)
  function reply(text) { var w = FP.norm(text).trim(), one = w.match(/^(?:(?:יש|מצאתי|רוצה|אני רוצה|ברצוני|לדווח|לרשום|לכתוב|לשלוח)(?: לדווח| לרשום| לכתוב| לשלוח)?(?: לי| לכם)?(?: על| כאן)? ?)?(באג|תקלה|תגובה|הצעה|בקשת תכונה|דיווח)(?: (?:בתוסף|בתוכנה|באברך|למפתח))?[.!]?$/); if (one) { var k0 = /באג|תקלה|דיווח/.test(one[1]) ? 'bug' : /תכונה/.test(one[1]) ? 'feat' : 'other'; return { title: { bug: 'דיווח על תקלה', feat: 'בקשת תכונה', other: 'תגובה למפתח' }[k0], d: { op: 'fb', k: k0, t: '' }, lines: ['נפתח חלון לכתיבת הפרטים'] }; } var m = FP.norm(text).match(FB); if (!m || m[2].trim().length < 2) return null; var k = /^(?:תקלה|באג)/.test(m[1]) ? 'bug' : /^בקש|^פיצ/.test(m[1]) ? 'feat' : 'other', raw = String(text).replace(/^[^:\-]*[:\-]\s*/, '').trim(); return { title: { bug: 'דיווח על תקלה', feat: 'בקשת תכונה', other: 'תגובה למפתח' }[k], d: { op: 'fb', k: k, t: raw }, lines: [raw] }; }

  // פעולות על השיחה שפועלת עכשיו (#277). רק כשהמילה שיחה, טלפון או רמקול כתובה, או מילה אחת ברורה בזמן שיחה
  var CL = [[/^(?:לנתק|נתק|תנתק|ניתוק|לסיים|סיים|תסיים|סיום|לסגור|סגור|תסגור)$/, 'ניתוק השיחה', 'end'], [/^(?:לענות|ענה|תענה|מענה|להרים|תרים|הרם)$/, 'מענה לשיחה', 'answer'], [/^(?:לדחות|דחה|תדחה|דחייה|דחיית)$/, 'דחיית השיחה', 'end'], [/^(?:להשתיק|השתק|תשתיק|השתקה|השתקת)$/, 'השתקת השיחה', 'mute'], [/^(?:ביטול (?:ה?השתקה|השתקת)|לבטל (?:את )?ההשתקה|בטל (?:את )?ההשתקה)$/, 'ביטול ההשתקה', 'unmute'], [/^(?:המתנה|להמתנה|להעביר להמתנה|העבר להמתנה|תעביר להמתנה|להשהות|השהה|תשהה)$/, 'העברת השיחה להמתנה', 'hold'], [/^(?:לחזור|חזור|חזרה|תחזור|להחזיר|תחזיר)$/, 'חזרה לשיחה', 'resume'], [/^(?:להקליט|הקלט|תקליט|הקלטה|הקלטת)$/, 'הקלטת השיחה', 'rec']];
  function callCmd(s) { var t = ' ' + s + ' ', on = window.CH && CH.cur(), w = t.replace(/ (?:את |ל|ב|של |ה)*(?:ה?שיחה|ה?שיחת|ה?טלפון)(?: ש(?:פועלת|עובדת|עובד|פועל|מתקיימת))?(?= )/g, ' ').replace(/ (?:עכשיו|כעת|כרגע|בבקשה|מיד)(?= )/g, ' ').replace(/ (?:את|של|עם)(?= $)/, '').replace(/\s+/g, ' ').trim(), said = / (?:את |ל|ב|מ)?ה?שיח(?:ה|ת)(?= )/.test(t); if (!said && !on) return null; var x = CL.filter(function (c) { return c[0].test(w); })[0]; return x ? { title: x[1], d: { op: 'call', v: x[2] } } : null; }

  function read(s) {
    s = s.trim().replace(/[.!]+$/, ''); var m, i, x = callCmd(s); if (x) return x;
    // סיסמת הכניסה (#209)
    if (/סיסמ[אהת]/.test(s) && !/גשר|נעיל|מחשב/.test(s)) { if (/^(?:ביטול|לבטל|בטל|תבטל|למחוק|מחק|תמחק|מחיקת|להסיר|הסר|תסיר|הסרת|להוריד|תוריד|הורד|בלי|ללא)/.test(s)) return { title: 'ביטול סיסמת הכניסה', d: { op: 'pass', v: false } }; if (/^(?:סיסמ|הגדר|להגדיר|תגדיר|לשים|שים|קבע|לקבוע|שינוי|לשנות)/.test(s)) return { title: 'הגדרת סיסמת כניסה', d: { op: 'pass', v: true } }; }
    // מצב לילה: באברך משתנה מיד. באוצריא נפתחות הגדרות המראה
    if ((m = s.match(/(?:^|\s)(?:ל|ב)?(?:מצב |ערכה |ערכת צבעים |עיצוב |תצוגה |צבעים |מסך )?(לילה|כהה|חשוך|בהיר|יום)$/)) && /(?:^|\s)(?:ל|ב)?(?:מצב|ערכה|ערכת|עיצוב|תצוגה|צבעים|מסך)\s/.test(s) || (m = s.match(/^(?:מצב|ערכת|להפעיל|הפעל|לעבור ל|תעביר ל|החלף ל|להחליף ל).*(לילה|כהה|חשוך|בהיר)(?:\s|$)/))) {
      var dark = /לילה|כהה|חשוך/.test(m[1]); if (OFF.test(s)) dark = !dark; if (/אוצריא/.test(s)) return { title: 'מראה אוצריא: ' + (dark ? 'מצב לילה' : 'מצב בהיר'), d: { op: 'link', u: 'open/settings/design', n: 'הגדרות המראה של אוצריא' }, note: 'אוצריא אינה מאפשרת לתוסף להחליף את המראה שלה. נפתח המסך שבו מחליפים.' };
      return { title: dark ? 'מעבר למצב לילה' : 'מעבר למצב בהיר', d: { op: 'ui', mode: dark ? 'dark' : 'light' } }; }
    if (/^(?:צבעים|מראה|מצב|ערכה)(?: ה?צבעים)? (?:כמו|לפי) אוצריא$/.test(s)) return { title: 'צבעים לפי אוצריא', d: { op: 'ui', mode: 'auto' } };
    // גודל
    if (/אוצריא/.test(s) === false && /(?:^|\s)[והלב]?(?:טקסט|אותיות|כתב|תצוגה|גודל)(?:\s|$)/.test(s)) { if ((m = s.match(/(\d{2,3}) ?%?$/)) && +m[1] >= 80 && +m[1] <= 150) return { title: 'גודל התצוגה: ' + m[1] + '%', d: { op: 'ui', size: +m[1] } }; if (/^(?:להגדיל|הגדל|תגדיל|הגדלת|הגדלה)|גדול יותר|יותר גדול/.test(s)) return { title: 'הגדלת התצוגה', d: { op: 'ui', step: 10 } }; if (/^(?:להקטין|הקטן|תקטין|הקטנת|הקטנה)|קטן יותר|יותר קטן/.test(s)) return { title: 'הקטנת התצוגה', d: { op: 'ui', step: -10 } }; }
    if ((m = s.match(/^(?:שפה|ממשק|לעבור ל|תעביר ל|החלף ל|להחליף ל|שנה ל)?-? ?(?:ב|ל)?(אנגלית|עברית)$/))) return { title: 'שפת הממשק: ' + m[1], d: { op: 'lang', v: m[1] === 'אנגלית' ? 'en' : 'he' } };
    if ((m = s.match(/^(?:ה?תפריט|להעביר את התפריט|תעביר את התפריט) (?:ל|ב)?(צד|למעלה|מעלה)$/))) return { title: 'התפריט ' + (m[1] === 'צד' ? 'בצד' : 'למעלה'), d: { op: 'nav', v: m[1] === 'צד' ? 'side' : 'top' } };
    if (/^(?:לפתוח|פתח|פתיחת|שחרור|לשחרר|שחרר|ביטול|לבטל|בטל)(?: את)? (?:ה?נעילה(?: של המחשב)?|נעילת המחשב|ה?מחשב)$/.test(s)) return { title: 'פתיחת המחשב הנעול', d: { op: 'unlock' } };
    // מתגים
    var on = ON.test(s), off = OFF.test(s), r = s.replace(on ? ON : OFF, '').replace(/^את /, '').trim(); for (i = 0; i < T.length; i++) if (new RegExp('^(?:ה)?(?:' + T[i][0].source + ')(?: בסוף ה?סדר| ב?אברך)?$').test(r)) { var v = off ? false : true; return { title: (v ? 'הפעלה: ' : 'כיבוי: ') + T[i][1], d: { op: 'sw', i: i, v: v } }; }
    if ((on || off) && (m = r.match(/^ה?(?:עמוד|לשונית) (.+)$/)) && (x = OT.page(m[1])) && x !== 'settings') return { title: (off ? 'הסתרת' : 'הצגת') + ' העמוד ' + A.titleOf(x), d: { op: 'pg', id: x, v: on } };
    // מסכים של אוצריא
    var z = s.replace(/^(?:פתח|לפתוח|תפתח|פתיחת|פתיחה של|מעבר ל|לעבור ל|עבור ל|הצג|להציג)(?: את)? ?/, '').trim(), oz = /(?:^|\s)[בהלמש]{0,2}אוצריא(?:\s|$)/.test(z), y = z.replace(/(?:^|\s)(?:של )?[בהלמש]{0,2}אוצריא(?=\s|$)/g, '').replace(/^הגדרות ה?(?=\S)/, '').trim() || 'הגדרות';
    for (i = 0; i < L.length; i++) if ((oz || !L[i][3]) && L[i][0].test(y)) return { title: 'פתיחה: ' + L[i][1], d: { op: 'link', u: L[i][2], n: L[i][1] } };
    for (i = 0; i < Q.length; i++) if ((m = z.match(Q[i][0]))) return { title: Q[i][1] + ': ' + m[1], d: { op: 'link', u: Q[i][2] + encodeURIComponent(FP.tidy(m[1])), n: Q[i][1] } };
    return null;
  }

  function href(d) { return 'otzaria://' + d.u; }
  async function link(d) { return A.screen(d.u); }
  async function conf(f, msg) { var c = await A.get('a:conf', {}); f(c); await A.set('a:conf', c); AW.applyNav(); A.toast(msg, 'ok'); return A.refresh(); }
  async function run(d) {
    if (d.op === 'call') return CH.say(d.v);
    if (d.op === 'fb') return AW.sendFb(d.t, d.k === 'feat' ? 'בקשת תכונה' : '', d.k === 'bug' ? 'bug' : 'other'); if (d.op === 'link') return link(d); if (d.op === 'unlock') return EN.unlock();
    if (d.op === 'lang') return AVRECH_I18N.setChoice(d.v); if (d.op === 'pass') return AW.lock(d.v);
    if (d.op === 'ui') return conf(function (c) { c.ui = Object.assign({}, c.ui); if (d.mode) c.ui.mode = d.mode; if (d.size) c.ui.size = d.size; if (d.step) c.ui.size = Math.min(150, Math.max(80, (+c.ui.size || 100) + d.step)); }, 'התצוגה עודכנה');
    if (d.op === 'nav') return conf(function (c) { c.nav = d.v; }, 'התפריט הועבר'); if (d.op === 'sw') return conf(function (c) { T[d.i][3](c, d.v); }, T[d.i][1] + ': ' + (d.v ? 'פועל' : 'כבוי'));
    if (d.op === 'pg') { return conf(function (c) { c.pg = c.pg || {}; var o = c.pg[d.id] = Object.assign({}, c.pg[d.id]); if (d.v) delete o.off; else o.off = true; if (!o.off && !o.name) delete c.pg[d.id]; }, d.v ? 'העמוד מוצג' : 'העמוד הוסתר. הנתונים שלו נשמרים'); }
  }
  // בקשה לתכונה שלא נמצאה (#225)
  async function feat(t) { var r = await A.dialog('בקשת תכונה', '<div class="a-form"><label>מה הייתם רוצים שיהיה? <textarea id="ct-ft" rows="4" maxlength="2000">' + A.esc(t || '') + '</textarea></label><p class="muted">הבקשה נשלחת למפתח ומופיעה כפנייה ציבורית. לא כותבים פרטים אישיים.</p></div>', [['ביטול', ''], ['שליחה', 'ok']]); if (r.v === 'ok') return AW.sendFb(PL.val(r.box, '#ct-ft'), 'בקשת תכונה'); }
  return { read: read, reply: reply, run: run, href: href, feat: feat };
})();

/* התכונות שצריכות את ״אחת שאלתי״ (#253): נשאל פעם אחת אם להציג אותן. a:conf.br = true / false */
var BR = (function () {
  function v() { return (A.peek('a:conf') || {}).br; }
  function on() { return !window.AVRECH_STANDALONE && v() !== false; }
  function apply() { document.body.classList.toggle('no-br', v() === false || !!window.AVRECH_STANDALONE); }
  // רק מי שעוד לא בחר, ועוד לא חיבר את ״אחת שאלתי״
  async function ask() {
    if (window.AVRECH_STANDALONE || !A.has() || v() != null) return; var c = await A.get('a:conf', {}), k = (await A.get('x:bridge', {})) || {}; if (k.t) { c.br = true; return A.set('a:conf', c); }
    var r = await A.dialog('התכונות של ״אחת שאלתי״', '<p>חלק מהתכונות פועלות רק עם ״אחת שאלתי״, תוכנה חינמית שמתקינים במחשב בנפרד: חיוג, הקלטה ותמלול, אנשי קשר מהטלפון, צלצול, הדלקת המחשב ונעילה.</p><p>להציג אותן?</p><p class="muted">אפשר לשנות בכל עת: הגדרות ← ״אחת שאלתי״.</p>', [['להסתיר', 'no'], ['להציג', 'yes']]);
    if (!r.v) return; c.br = r.v === 'yes'; await A.set('a:conf', c); apply(); A.refresh();
  }
  function hint() { return on() || window.AVRECH_STANDALONE ? '' : '<p class="muted br-h">התכונות שצריכות את ״אחת שאלתי״ מוסתרות. <button type="button" class="a-link" data-br-on="1">להציג אותן</button></p>'; }
  document.addEventListener('click', async function (e) { if (!e.target.closest || !e.target.closest('[data-br-on]')) return; var c = await A.get('a:conf', {}); c.br = true; await A.set('a:conf', c); apply(); A.refresh(); });
  return { on: on, apply: apply, ask: ask, hint: hint };
})();
