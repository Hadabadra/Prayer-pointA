/**
 * Email Claude — מענה של Claude למיילים ששולחים לעצמך (Google Apps Script)
 * ענף email-claude במאגר Hadabadra/Prayer-pointA · מדריך התקנה: README.md
 *
 * שולחים מייל מהכתובת שלך אל הכתובת שלך. האות הראשונה בנושא בוחרת מי עונה:
 *   S = Claude Sonnet (מהיר, טוב לרוב הדברים)   O = Claude Opus (החכם ליום-יום)
 *   H = Claude Haiku (המהיר והזול)              F = Claude Fable (החזק ביותר, היקר ביותר)
 *   R = משימה גדולה: מפעיל משימה מתוזמנת של Claude Code (אם הוגדרו ROUTINE_URL ו-ROUTINE_TOKEN)
 * ״S״, ״S: שאלה״, ״S - שאלה״ ו-״Re: S…״ — כולם עובדים. תשובה בדרך כלל תוך 1–2 דקות.
 * המשך שאלה: ״השב״ באותו שרשור — נשלח ל-Claude רק הטקסט החדש של כל הודעה, בלי הציטוטים.
 *
 * מפתחות (הגדרות הפרויקט ← Script Properties):
 *   ANTHROPIC_API_KEY  — חובה (console.anthropic.com ← API Keys)
 *   ROUTINE_URL, ROUTINE_TOKEN — רק ל-R (מדף המשימה המתוזמנת ב-claude.ai/code)
 */

// ---- מתגים ----
const WEB_SEARCH = true;       // חיפוש ברשת (כסנט לחיפוש + טוקנים)
const WEB_FETCH = true;        // קריאת קישור שהודבק במייל
const ATTACHMENTS = true;      // PDF, תמונות וקבצי טקסט/CSV מצורפים
const MAX_SEARCHES = 5;        // 0 = בלי הגבלה
const MAX_TOKENS = 8000;
const LABEL_DONE = 'claude-ענה';
const MODELS = { S: 'claude-sonnet-5-5', O: 'claude-opus-5-5', H: 'claude-haiku-5-5', F: 'claude-fable-5-2' };
const SYSTEM = 'אתה עונה במייל. ענה בשפת השאלה, בקצרה ולעניין, בטקסט פשוט בלי Markdown. ' +
  'אם חיפשת ברשת — רשום בסוף את המקורות (כותרת וקישור). אל תמציא עובדות, מספרים או מקורות.';

function props_() { return PropertiesService.getScriptProperties(); }
function me_() { return Session.getActiveUser().getEmail(); }

/** הפעלה ראשונה: יוצר טריגר שרץ כל דקה ותווית ״claude-ענה״. */
function setup() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'checkInbox').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('checkInbox').timeBased().everyMinutes(1).create();
  if (!GmailApp.getUserLabelByName(LABEL_DONE)) GmailApp.createLabel(LABEL_DONE);
  Logger.log('הותקן. שלחי לעצמך מייל עם הנושא ״S: בדיקה״.');
}

/** כל דקה: מיילים ממך אליך, שהנושא מתחיל באות של מודל, שטרם נענו. */
function checkInbox() {
  const me = me_();
  const q = 'from:' + me + ' to:' + me + ' newer_than:2d -label:' + LABEL_DONE.replace(/ /g, '-') + ' is:unread';
  const label = GmailApp.getUserLabelByName(LABEL_DONE) || GmailApp.createLabel(LABEL_DONE);
  GmailApp.search(q, 0, 10).forEach(thread => {
    const msgs = thread.getMessages();
    const last = msgs[msgs.length - 1];
    if (last.getFrom().indexOf(me) === -1 || /^\[Claude/.test(last.getPlainBody())) return;
    const letter = pickLetter_(thread.getFirstMessageSubject());
    if (!letter) return;
    try {
      const answer = letter === 'R' ? startRoutine_(thread) : askClaude_(letter, msgs);
      last.reply('', { htmlBody: '<div dir="rtl" style="white-space:pre-wrap">[Claude ' + letter + ']<br><br>' + esc_(answer) + '</div>' });
    } catch (e) {
      last.reply('', { htmlBody: '<div dir="rtl">[Claude — שגיאה] ' + esc_(String(e && e.message || e)) + '</div>' });
    }
    last.markRead();
    thread.addLabel(label);
  });
}

/** ״S״, ״S: …״, ״S - …״, ״Re: S …״ → S. כל דבר אחר → null (המייל לא נוגעים בו). */
function pickLetter_(subject) {
  const s = String(subject || '').replace(/^\s*((re|fwd?|השב|הועבר)\s*:\s*)+/i, '').trim();
  const m = s.match(/^([SOHFR])(?=$|\s|:|-|–)/i);
  return m ? m[1].toUpperCase() : null;
}

/** השרשור כשיחה: כל הודעה שלך = user, כל תשובה של Claude = assistant. בלי הציטוטים ש-Gmail מוסיף. */
function askClaude_(letter, msgs) {
  const key = props_().getProperty('ANTHROPIC_API_KEY');
  if (!key) throw new Error('חסר ANTHROPIC_API_KEY בהגדרות הפרויקט (Script Properties).');
  const messages = [];
  msgs.forEach((m, i) => {
    let text = stripQuoted_(m.getPlainBody());
    const fromClaude = /^\[Claude/.test(text);
    const role = fromClaude ? 'assistant' : 'user';
    if (fromClaude) text = text.replace(/^\[Claude[^\]]*\]\s*/, '');
    const content = [];
    if (!fromClaude && i === 0) text = 'נושא: ' + msgs[0].getSubject() + '\n\n' + text;
    if (!fromClaude && ATTACHMENTS) m.getAttachments().forEach(a => { const b = attachmentBlock_(a); if (b) content.push(b); });
    content.push({ type: 'text', text: text || '(ריק)' });
    if (messages.length && messages[messages.length - 1].role === role) messages[messages.length - 1].content.push(...content);
    else messages.push({ role, content });
  });
  if (messages[0].role !== 'user') messages.shift();
  const tools = [];
  if (WEB_SEARCH) tools.push(Object.assign({ type: 'web_search_20250305', name: 'web_search' }, MAX_SEARCHES ? { max_uses: MAX_SEARCHES } : {}));
  if (WEB_FETCH) tools.push({ type: 'web_fetch_20250910', name: 'web_fetch', max_uses: 5 });
  const body = { model: MODELS[letter], max_tokens: MAX_TOKENS, system: SYSTEM, messages };
  if (tools.length) body.tools = tools;
  const headers = { 'x-api-key': key, 'anthropic-version': '2023-06-01' };
  let data = null;
  // כלי שרת (חיפוש/קריאת קישור) עלולים לעצור באמצע (stop_reason: pause_turn) — ממשיכים עד 4 פעמים
  for (let round = 0; round < 4; round++) {
    const res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
      method: 'post', contentType: 'application/json', headers, payload: JSON.stringify(body), muteHttpExceptions: true });
    data = JSON.parse(res.getContentText() || '{}');
    if (res.getResponseCode() !== 200) throw new Error('Anthropic API ' + res.getResponseCode() + ': ' + ((data.error && data.error.message) || res.getContentText().slice(0, 300)));
    if (data.stop_reason !== 'pause_turn') break;
    body.messages = body.messages.concat([{ role: 'assistant', content: data.content }]);
  }
  return (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim() || '(אין תשובה)';
}

function attachmentBlock_(a) {
  const type = a.getContentType(), b64 = () => Utilities.base64Encode(a.getBytes());
  if (a.getSize() > 15 * 1024 * 1024) return null;
  if (/^image\/(jpeg|png|gif|webp)$/.test(type)) return { type: 'image', source: { type: 'base64', media_type: type, data: b64() } };
  if (type === 'application/pdf') return { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: b64() } };
  if (/^text\/|csv|json/.test(type)) return { type: 'text', text: 'קובץ מצורף ' + a.getName() + ':\n' + a.getDataAsString().slice(0, 100000) };
  return null;
}

/** חותך את הציטוט ש-Gmail מוסיף בתשובה (״בתאריך … כתב:״ / ״On … wrote:״ ושורות שמתחילות ב->). */
function stripQuoted_(t) {
  const lines = String(t || '').split(/\r?\n/), out = [];
  for (const l of lines) {
    if (/^(On .+wrote:|בתאריך .+כתב.*:|‫?בתאריך.+)$/.test(l.trim()) || /^-{2,}\s*(Forwarded|הודעה שהועברה)/.test(l.trim())) break;
    if (/^>/.test(l)) continue;
    out.push(l);
  }
  return out.join('\n').trim();
}

/** R — משימה גדולה: מפעיל משימה מתוזמנת של Claude Code עם טקסט המייל. הכתובת והטוקן — מדף המשימה. */
function startRoutine_(thread) {
  const url = props_().getProperty('ROUTINE_URL'), token = props_().getProperty('ROUTINE_TOKEN');
  if (!url || !token) throw new Error('R עדיין לא מוגדר: חסרים ROUTINE_URL ו-ROUTINE_TOKEN (ר׳ README).');
  const msgs = thread.getMessages(), last = msgs[msgs.length - 1];
  const text = 'נושא: ' + thread.getFirstMessageSubject() + '\n\n' + stripQuoted_(last.getPlainBody());
  const res = UrlFetchApp.fetch(url, { method: 'post', contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + token }, payload: JSON.stringify({ text }), muteHttpExceptions: true });
  if (res.getResponseCode() >= 300) throw new Error('לא ניתן היה להפעיל את המשימה (' + res.getResponseCode() + '): ' + res.getContentText().slice(0, 300));
  return 'המשימה הופעלה. כשתסתיים יגיע מייל.\n' + res.getContentText().slice(0, 500);
}

function esc_(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

/** בדיקה מהעורך: שולח שאלה קצרה ל-Sonnet ומדפיס את התשובה ביומן. */
function testApi() { Logger.log(askClaude_('S', [{ getPlainBody: () => 'מה השעה בירושלים עכשיו? חפש ברשת.', getSubject: () => 'S: בדיקה', getAttachments: () => [] }])); }
