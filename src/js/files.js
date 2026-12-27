/* אברך — קבצים במחשב: בחירה, פתיחה ושמירה, דרך אוצריא. בקובץ העצמאי — רק מה שהדפדפן מאפשר. */
'use strict';

var FL = (function () {
  function can() { return A.has() && !window.AVRECH_STANDALONE; }
  // מחזיר { token, name } או null
  async function pick(title, ext) {
    if (!can()) { A.toast('בחירת קובץ אפשרית רק בתוך אוצריא. אפשר לכתוב את הנתיב ביד', 'error'); return null; }
    var r = await A.raw('fs.pickUserFile', Object.assign({ title: title || 'בחירת קובץ' }, ext ? { extensions: ext } : {}));
    if (!r.ok) { A.toast('אוצריא לא אפשרה לבחור קובץ. ייתכן שצריך לאשר לתוסף ״קריאת קבצים״ בהגדרות', 'error'); return null; }
    return r.data && !r.data.cancelled ? { token: r.data.token, name: r.data.name } : null;
  }
  async function openFile(token, name) {
    var r = await A.raw('fs.resolveFileUrl', { token: token });
    if (!r.ok || !r.data || !r.data.url) return A.toast('הקובץ ״' + (name || '') + '״ לא נמצא. ייתכן שהועבר או נמחק', 'error');
    A.openUrl(r.data.url);
  }
  async function openLink(link) {
    if (/^https?:\/\//i.test(link)) return A.openUrl(link); // משימות מגרסאות קודמות
    A.toast((await A.copy(link)) ? 'הנתיב הועתק. מדביקים אותו בסרגל הכתובת של סייר הקבצים' : 'הנתיב: ' + link, 'ok');
  }
  // כתיבה לקובץ שהמשתמש בחר. בלי token — נפתחת ״שמירה בשם״. מחזיר { token, name } או null
  async function write(name, ext, text, token, title) {
    if (!can()) return null; var b = text instanceof Blob ? text : new Blob([text], { type: 'application/json' }), w = await A.raw('fs.beginBinaryWrite', { purpose: 'user-file', expectedSize: b.size });
    if (!w.ok || !w.data) return null;
    try { var p = await fetch(w.data.uploadUrl, { method: 'PUT', headers: { 'Content-Type': b.type || 'application/octet-stream' }, body: b }); if (!p.ok) return null; } catch (e) { return null; }
    var c = await A.raw('fs.commitUserFileWrite', token ? { writeToken: w.data.writeToken, targetToken: token } : { writeToken: w.data.writeToken, suggestedName: name, extension: ext, title: title || 'היכן לשמור את הגיבוי' });
    return c.ok && c.data && !c.data.cancelled ? { token: c.data.token || token, name: c.data.name || name } : null;
  }
  return { can: can, pick: pick, openFile: openFile, openLink: openLink, write: write };
})();
