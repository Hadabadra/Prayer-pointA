/**
 * שלוחת דיווח טלפונית לתוספי חד בדרא — ימות המשיח (077-222-75-45, שלוחה 1) → Issue בגיטהאב.
 * Prayer-pointA ענף phone-reports · madaei-hatanach#747
 *
 * הזרימה (כל שלב = פנייה אחת של ימות לכתובת הזו; ימות שולחת את כל מה שנאסף עד עכשיו):
 *   1. plugin  — איזה תוסף (1–9)
 *   2. kind    — סוג הדיווח (1 תקלה, 2 הצעה, 3 טעות בתוכן)
 *   3. rec     — הקלטת הדיווח (נשמרת בשלוחה /1/rec בשם מזהה השיחה)
 *   4. back    — האם אפשר לחזור למתקשר (1 כן, 2 לא)
 *   5. פתיחת Issue בריפו הנכון, והשמעת מספר הדיווח למתקשר.
 *
 * מאפייני סקריפט (Project Settings → Script properties):
 *   GITHUB_TOKEN  — טוקן עם הרשאת Issues: write לכל הריפוים שברשימה
 *   LINE_KEY      — מחרוזת סודית; אותה מחרוזת ב-ext.ini: api_add_0=key=...
 *   NOTIFY_EMAIL  — (רשות) לאן לשלוח את מספר הטלפון כשהמתקשר ביקש חזרה. ברירת מחדל: בעל הסקריפט.
 * מספר הטלפון של המתקשר אינו נכתב ב-Issue (הוא ציבורי) — רק במייל פרטי, ורק אם ביקש חזרה.
 */

var OWNER = 'Hadabadra';
var PLUGINS = {
  '1': { name: 'עינים למקרא', repo: 'madaei-hatanach' },
  '2': { name: 'לשון הקודש', repo: 'KLI-MULON' },
  '3': { name: 'כיוון תפילה', repo: 'Prayer-pointA' },
  '4': { name: 'ברכת המזון', repo: 'Prayer-pointA' },
  '5': { name: 'מקוואות', repo: 'Mikvaot' },
  '6': { name: 'גבולות עירוב / טהרת כהנים', repo: 'gvulot-eruv' },
  '7': { name: 'מצב קריאה', repo: 'Reading-mode' },
  '8': { name: 'צופה PDF', repo: 'pdf-viewer' },
  '9': { name: 'תוסף אחר / כללי', repo: 'Prayer-pointA' }
};
var KINDS = { '1': 'תקלה', '2': 'הצעה', '3': 'טעות בתוכן' };
var REC_DIR = '/1/rec';
var MENU_PLUGIN = 'לעינים למקרא הקישו 1. ללשון הקודש 2. לכיוון תפילה 3. לברכת המזון 4. למקוואות 5. לגבולות עירוב או טהרת כהנים 6. למצב קריאה 7. לצופה פי די אף 8. לתוסף אחר 9';
var MENU_KIND = 'לדיווח על תקלה הקישו 1. להצעה 2. לטעות בתוכן 3';
var ASK_REC = 'אחרי הצליל אמרו את הדיווח: מה קרה, באיזה מסך או ערך, ומה ציפיתם שיקרה. בסיום הקישו סולמית';
var ASK_BACK = 'אם אפשר לחזור אליכם בטלפון הזה, הקישו 1. אם לא, הקישו 2';

function doGet(e) { return out_(handle_(e && e.parameter ? e.parameter : {})); }
function doPost(e) { return out_(handle_(e && e.parameter ? e.parameter : {})); }

function out_(text) {
  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.TEXT);
}

/** ניקוי טקסט להקראה: ימות משתמשת ב-. & = , כתווים מיוחדים */
function say_(s) { return String(s).replace(/[.&=,]/g, ' '); }

function read_(prompt, varName, allowed) {
  // read=t-<prompt>=name,reuse,max,min,timeout,playback,blockAst,blockZero,replace,allowed,repeats
  return 'read=t-' + say_(prompt) + '=' + varName + ',no,1,1,10,NO,yes,yes,,' + allowed + ',2';
}

function handle_(p) {
  var props = PropertiesService.getScriptProperties();
  var key = props.getProperty('LINE_KEY');
  if (key && p.key !== key) return 'id_list_message=t-' + say_('שגיאת הגדרה בשלוחה') + '&go_to_folder=/';

  var callId = String(p.ApiCallId || '').replace(/[^\w-]/g, '').slice(0, 40) || ('c' + Date.now());

  if (p.hangup === 'yes') {
    // ניתוק באמצע: אם כבר יש הקלטה — פותחים Issue בכל זאת
    if (p.rec && p.plugin && !alreadyDone_(callId)) openIssue_(p, callId, true);
    return '';
  }
  if (!PLUGINS[p.plugin]) return read_(MENU_PLUGIN, 'plugin', '1.2.3.4.5.6.7.8.9');
  if (!KINDS[p.kind]) return read_(MENU_KIND, 'kind', '1.2.3');
  if (!p.rec) {
    // read=t-<prompt>=name,reuse,record,folder,file,confirmMenu,saveOnHangup,append,min,max
    return 'read=t-' + say_(ASK_REC) + '=rec,no,record,' + REC_DIR + ',' + callId + ',,yes,no,2,240';
  }
  if (p.back !== '1' && p.back !== '2') return read_(ASK_BACK, 'back', '1.2');

  if (alreadyDone_(callId)) return 'id_list_message=t-' + say_('הדיווח כבר נקלט. תודה') + '&go_to_folder=/';
  var num = openIssue_(p, callId, false);
  if (!num) return 'id_list_message=t-' + say_('אירעה תקלה בשמירת הדיווח. ההקלטה נשמרה ותטופל. תודה') + '&go_to_folder=/';
  return 'id_list_message=t-' + say_('הדיווח נקלט. מספר הדיווח') + '.n-' + num + '.t-' + say_('תודה רבה') + '&go_to_folder=/';
}

function alreadyDone_(callId) {
  return !!PropertiesService.getScriptProperties().getProperty('done_' + callId);
}

function openIssue_(p, callId, cutOff) {
  var props = PropertiesService.getScriptProperties();
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var prev = props.getProperty('done_' + callId);
    if (prev) return prev;
    var pl = PLUGINS[p.plugin], kind = KINDS[p.kind] || 'לא נבחר';
    var when = Utilities.formatDate(new Date(), 'Asia/Jerusalem', 'dd/MM/yyyy HH:mm');
    var title = '[דיווח טלפוני] ' + pl.name + ' · ' + kind + ' · ' + when;
    var rows = [
      '| תוסף | ' + pl.name + ' |',
      '| סוג | ' + kind + ' |',
      '| זמן | ' + when + ' |',
      '| הקלטה | `ivr2:' + REC_DIR + '/' + callId + '.wav` — להאזנה בממשק הניהול של ימות המשיח ← שלוחה 1 ← rec |',
      '| חזרה טלפונית | ' + (p.back === '1' ? 'המתקשר ביקש חזרה (המספר נשלח במייל פרטי, לא כאן)' : 'לא') + ' |'
    ];
    if (cutOff) rows.push('| הערה | השיחה נותקה לפני סוף השאלות |');
    var body = ['**דיווח שהתקבל בקו הטלפוני** (077-222-75-45, שלוחה 1)', '', '| | |', '|---|---|']
      .concat(rows)
      .concat(['', 'מי שמטפל: להאזין להקלטה, לכתוב כאן תקציר בכתב, ולסגור כשבוצע.', '', '---',
        '_נפתח אוטומטית מהקו הטלפוני (apps-script/Code.gs בענף phone-reports של Hadabadra/Prayer-pointA)._'])
      .join('\n');
    var res = UrlFetchApp.fetch('https://api.github.com/repos/' + OWNER + '/' + pl.repo + '/issues', {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + props.getProperty('GITHUB_TOKEN'), Accept: 'application/vnd.github+json' },
      payload: JSON.stringify({ title: title, body: body, labels: ['דיווח-משתמש', 'דיווח-טלפוני'] }),
      muteHttpExceptions: true
    });
    var code = res.getResponseCode();
    if (code !== 201) {
      console.error('GitHub ' + code + ': ' + res.getContentText().slice(0, 500));
      notify_('דיווח טלפוני לא נפתח ב-GitHub (' + code + ')', title + '\n\nקובץ: ivr2:' + REC_DIR + '/' + callId + '.wav\nטלפון: ' + (p.ApiPhone || ''));
      return '';
    }
    var issue = JSON.parse(res.getContentText());
    props.setProperty('done_' + callId, String(issue.number));
    if (p.back === '1') {
      notify_('דיווח טלפוני #' + issue.number + ' — ביקשו חזרה',
        title + '\n' + issue.html_url + '\n\nטלפון לחזרה: ' + (p.ApiPhone || 'לא ידוע') + '\n(המספר לא נכתב ב-Issue)');
    }
    return String(issue.number);
  } finally {
    lock.releaseLock();
  }
}

function notify_(subject, text) {
  var to = PropertiesService.getScriptProperties().getProperty('NOTIFY_EMAIL') || Session.getEffectiveUser().getEmail();
  try { MailApp.sendEmail(to, subject, text); } catch (err) { console.error(err); }
}

/** בדיקה ידנית מתוך העורך: מריצים testFlow ורואים בלוג את התשובות לימות (בלי לפתוח Issue). */
function testFlow() {
  var key = PropertiesService.getScriptProperties().getProperty('LINE_KEY');
  var steps = [{}, { plugin: '1' }, { plugin: '1', kind: '2' }, { plugin: '1', kind: '2', rec: 'x' }];
  steps.forEach(function (s) { s.key = key; s.ApiCallId = 'test'; console.log(JSON.stringify(s) + ' → ' + handle_(s)); });
}
