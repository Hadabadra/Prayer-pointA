/**
 * שלוחת דיווח טלפונית לתוספי חד בדרא — ימות המשיח (077-222-75-45, שלוחה 1) → Issue בגיטהאב.
 * Prayer-pointA ענף phone-reports · madaei-hatanach#747
 *
 * הזרימה (כל שלב = פנייה אחת של ימות לכתובת הזו; ימות שולחת את כל מה שנאסף עד עכשיו):
 *   1. plugin  — איזה תוסף (1–9)
 *   2. kind    — סוג הדיווח (1 תקלה, 2 הצעה, 3 טעות בתוכן)
 *   3. rec     — הקלטת הדיווח (נשמרת בשלוחה /1/rec בשם מזהה השיחה)
 *   4. wantmail — לקבל קישור למעקב במייל? (1 כן, 2 לא)
 *   5. mail1/ok1 (ואם צריך mail2/ok2) — אמירת כתובת המייל באנגלית (זיהוי דיבור של ימות), הקראה חוזרת ואישור
 *   6. פתיחת Issue בריפו הנכון, השמעת מספר הדיווח, ושליחת מייל למתקשר עם הקישור ל-Issue (שם עוקבים ועונים).
 *
 * מאפייני סקריפט (Project Settings → Script properties):
 *   GITHUB_TOKEN  — טוקן עם הרשאת Issues: write לכל הריפוים שברשימה
 *   LINE_KEY      — מחרוזת סודית; אותה מחרוזת ב-ext.ini: api_add_0=key=...
 *   ALERT_EMAIL   — (רשות) לאן לשלוח התראה אם פתיחת Issue נכשלה (בלי פרטי המתקשר). ריק = בלי התראה.
 * מספר הטלפון ומייל המתקשר לא נכתבים ב-Issue (הוא ציבורי) ולא נשלחים לאף אחד. המייל משמש רק לשליחת הקישור למתקשר עצמו.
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
var ASK_WANTMAIL = 'לקבלת קישור במייל, שבו תוכלו לעקוב אחרי הטיפול ולהגיב, הקישו 1. בלי מייל הקישו 2';
var ASK_MAIL = 'אמרו את כתובת המייל באנגלית, אות אחרי אות. במקום הסימן שטרודל אמרו at, ובמקום נקודה אמרו dot. בסיום הקישו סולמית';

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
  if (p.wantmail !== '1' && p.wantmail !== '2') return read_(ASK_WANTMAIL, 'wantmail', '1.2');
  var mail = '';
  if (p.wantmail === '1') {
    if (p.mail1 === undefined) return readMail_('mail1');
    var m1 = normMail_(p.mail1);
    if (p.ok1 === undefined) return confirmMail_(m1, 'ok1');
    if (p.ok1 === '1' && m1) mail = m1;
    else if (p.ok1 === '2') {
      if (p.mail2 === undefined) return readMail_('mail2');
      var m2 = normMail_(p.mail2);
      if (p.ok2 === undefined) return confirmMail_(m2, 'ok2');
      if (p.ok2 === '1' && m2) mail = m2;
    }
  }

  if (alreadyDone_(callId)) return 'id_list_message=t-' + say_('הדיווח כבר נקלט. תודה') + '&go_to_folder=/';
  var num = openIssue_(p, callId, false, mail);
  if (!num) return 'id_list_message=t-' + say_('אירעה תקלה בשמירת הדיווח. ההקלטה נשמרה ותטופל. תודה') + '&go_to_folder=/';
  return 'id_list_message=t-' + say_('הדיווח נקלט. מספר הדיווח') + '.n-' + num + '.t-' + say_(mail ? 'הקישור נשלח למייל. תודה רבה' : 'תודה רבה') + '&go_to_folder=/';
}

function readMail_(varName) {
  // read=t-<prompt>=name,reuse,voice,lang  — זיהוי דיבור של ימות, באנגלית
  return 'read=t-' + say_(ASK_MAIL) + '=' + varName + ',no,voice,en-US';
}

/** ממיר את מה שנאמר לכתובת: "john dot cohen at gmail dot com" → john.cohen@gmail.com */
function normMail_(spoken) {
  var t = String(spoken || '').toLowerCase()
    .replace(/שטרודל|כרוכית|\bat\b|\bet\b/g, ' @ ')
    .replace(/נקודה|\bdot\b|\bpoint\b/g, ' . ')
    .replace(/מקף|\bdash\b|\bhyphen\b/g, ' - ')
    .replace(/קו תחתון|\bunderscore\b/g, ' _ ')
    .replace(/ג'?ימייל|גימייל/g, 'gmail').replace(/\bg mail\b/g, 'gmail')
    .replace(/\s+/g, '');
  t = t.replace(/[^a-z0-9@._+-]/g, '');
  return /^[a-z0-9._+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(t) ? t : '';
}

function confirmMail_(mail, varName) {
  if (!mail) return 'id_list_message=t-' + say_('לא הצלחתי להבין את הכתובת') + '&' + read_('לנסות שוב הקישו 2. להמשיך בלי מייל הקישו 3', varName, '2.3');
  var spelled = mail.split('').map(function (c) { return c === '@' ? 'at' : c === '.' ? 'dot' : c === '-' ? 'dash' : c === '_' ? 'underscore' : c; }).join(' ');
  return 'id_list_message=t-' + say_('הכתובת שנקלטה') + '.t-' + say_(spelled) + '&' + read_('אם הכתובת נכונה הקישו 1. לאמירה מחדש הקישו 2. להמשיך בלי מייל הקישו 3', varName, '1.2.3');
}

function alreadyDone_(callId) {
  return !!PropertiesService.getScriptProperties().getProperty('done_' + callId);
}

function openIssue_(p, callId, cutOff, mail) {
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
      '| מעקב | ' + (mail ? 'המתקשר קיבל במייל קישור ל-Issue הזה, כדי לעקוב ולהגיב כאן' : 'המתקשר לא השאיר מייל') + ' |'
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
      notify_('דיווח טלפוני לא נפתח ב-GitHub (' + code + ')', title + '\n\nקובץ: ivr2:' + REC_DIR + '/' + callId + '.wav');
      return '';
    }
    var issue = JSON.parse(res.getContentText());
    props.setProperty('done_' + callId, String(issue.number));
    if (mail) {
      try {
        MailApp.sendEmail({
          to: mail,
          subject: 'הדיווח שלך על ' + pl.name + ' התקבל — #' + issue.number,
          name: 'חד בדרא — תוספי אוצריא',
          htmlBody: '<div dir="rtl" style="font-family:Arial">שלום,<br><br>הדיווח שהשארת בקו הטלפוני על <b>' + pl.name + '</b> (' + kind + ') התקבל, ונפתח עבורו דף מעקב:<br><br>' +
            '<a href="' + issue.html_url + '">' + issue.html_url + '</a><br><br>' +
            'בדף הזה מתעדכן הטיפול. אפשר להגיב בו ולהוסיף פרטים (צריך חשבון GitHub חינמי). אם לוחצים שם על Subscribe, מקבלים מייל על כל עדכון.<br><br>' +
            'תודה רבה,<br>חד בדרא</div>'
        });
      } catch (err) { console.error('mail to caller: ' + err); }
    }
    return String(issue.number);
  } finally {
    lock.releaseLock();
  }
}

function notify_(subject, text) {
  var to = PropertiesService.getScriptProperties().getProperty('ALERT_EMAIL');
  if (!to) return;
  try { MailApp.sendEmail(to, subject, text); } catch (err) { console.error(err); }
}

/** בדיקה ידנית מתוך העורך: מריצים testFlow ורואים בלוג את התשובות לימות (בלי לפתוח Issue). */
function testFlow() {
  var key = PropertiesService.getScriptProperties().getProperty('LINE_KEY');
  var steps = [{}, { plugin: '1' }, { plugin: '1', kind: '2' }, { plugin: '1', kind: '2', rec: 'x' }, { plugin: '1', kind: '2', rec: 'x', wantmail: '1' }, { plugin: '1', kind: '2', rec: 'x', wantmail: '1', mail1: 'john dot cohen at gmail dot com' }];
  steps.forEach(function (s) { s.key = key; s.ApiCallId = 'test'; console.log(JSON.stringify(s) + ' → ' + handle_(s)); });
}
