/* אברך — לימוד משני מחשבים, מול המתאם של ״חברותא״ מאת יהודה זקש (MIT, https://github.com/yeuda-zaksh/chavruta).
   הפנייה למתאם (הפורטים, /hello, /room) לפי plugin/js/companion.js שלו; נוסח הרישיון ב-docs/licenses/chavruta-MIT.txt.
   הסנכרון עצמו נעשה בתוסף שלו: הוא זקוק למופע רקע קבוע ולגישה לשולחנות העבודה, ואלה הרשאות שלא נכון לבקש מכל משתמשי אברך. כאן: הקוד הקבוע של כל חברותא, הכניסה, ומצב החיבור. */
'use strict';

var ZK = (function () {
  var PORTS = [45871, 45872, 45873, 45874, 45875], ID = 'io.github.yehudazakesh.chavruta', URL0 = 'https://otzaria.org/forum/topic/2412', DL = 'https://github.com/yeuda-zaksh/chavruta/releases/latest', port = 0, st = null, inst = null;
  function app() { return A.has() && !window.AVRECH_STANDALONE; }
  async function http(p, path, body, ms) { var q = { url: 'http://127.0.0.1:' + p + path, method: body ? 'POST' : 'GET', timeoutMs: ms || 4000 }; if (body) { q.headers = { 'Content-Type': 'application/json;charset=UTF-8' }; q.body = JSON.stringify(body); } var it = Otzaria.call('network.fetchStream', q), t = ''; if (it && typeof it.then === 'function') it = await it; if (!it || !it[Symbol.asyncIterator]) throw new Error('offline'); for await (var c of it) { if (c.type === 'response' && (c.ok === false || c.status >= 400)) throw new Error('http ' + c.status); if (typeof c.body === 'string') t += c.body; } return JSON.parse(t); }
  async function hello() { var l = port ? [port].concat(PORTS.filter(function (p) { return p !== port; })) : PORTS; for (var i = 0; i < l.length; i++) { try { var h = await http(l[i], '/hello', null, 1500); if (h && h.app === 'chavruta-companion') { port = l[i]; return (st = h); } } catch (e) {} } port = 0; return (st = null); }
  function peers(s) { return (s && s.peers || []).filter(function (p) { return p && (p.online !== false); }); }
  function text() { if (!st) return 'הגשר של ״חברותא״ לא פועל במחשב הזה.'; if (!st.paired) return 'הגשר פועל. עוד לא נכנסתם לחברותא.'; var p = peers(st); return p.length ? 'מחובר: ' + p.map(function (x) { return x.deviceName || x.name || 'החברותא'; }).join(', ') : 'נכנסתם. מחכה שהחברותא תיכנס עם אותו קוד.'; }
  function html(ap) { return '<section class="a-card" id="ch-zk"><h3>לימוד משני מחשבים</h3><p>שניכם פותחים את אותם ספרים, וכשאחד עובר דף, השני עובר איתו. בעריכת החברותא רושמים קוד, ומכאן נכנסים בלחיצה.</p><p id="zk-st" role="status" class="muted">' + (ap ? 'בודק…' : 'פועל רק בתוך אוצריא.') + '</p><p class="f-src">' + (ap ? '<button type="button" class="a-btn is-s" data-zk="code">כניסה עם קוד</button> <button type="button" class="a-btn is-s" id="zk-out" data-zk="out" hidden>יציאה</button> ' : '') + '<button type="button" class="a-btn is-s" data-zk="plug">פתיחת ״חברותא״</button> <button type="button" class="a-link" data-zk="dl">הורדה</button></p><p class="muted">התוסף והגשר מאת יהודה זקש. אפשר להסתיר: הגדרות ← מה מוצג.</p></section>'; }
  async function paint() { if (!app() || !A.$('zk-st')) return; await hello(); var r = await A.raw('plugin.listInstalled'); inst = r.ok && Array.isArray(r.data) ? r.data.some(function (x) { return x.pluginId === ID; }) : null; var e = A.$('zk-st'); if (!e) return; e.textContent = text() + (inst === false ? ' התוסף ״חברותא״ לא מותקן.' : ''); if (A.$('zk-out')) A.$('zk-out').hidden = !(st && st.paired); }
  async function plug() { return AW.openPlug(ID, URL0); }
  async function enter(code) {
    if (!(await hello())) { var r = await A.dialog('לימוד משני מחשבים', '<p>הגשר של ״חברותא״ לא פועל במחשב הזה. ההתקנה כוללת גם את התוסף.</p>', [['סגירה', ''], ['הורדה', 'dl'], ['לפתוח את הגשר', 'open']]); if (r.v === 'dl') A.openUrl(DL); if (r.v === 'open') await AP.open('chavruta'); return; }
    try { st = await http(port, '/room', { code: code || null }); } catch (e) { return A.toast('הגשר של ״חברותא״ לא קיבל את הקוד', 'error'); } if (!code) { A.toast('יצאתם מהחברותא', 'ok'); return paint(); } A.toast('נכנסתם. החברותא נכנסת עם אותו קוד', 'ok'); await paint(); return plug();
  }
  async function ask(v) { var r = await A.dialog('הקוד של החברותא', '<div class="a-form"><label>קוד <input type="text" id="zk-c" maxlength="60" value="' + A.esc(v || '') + '"></label></div><p class="muted">בוחרים מילים שרק שניכם יודעים. אצל שניכם צריך להיות אותו קוד בדיוק.</p>', [['ביטול', ''], ['כניסה', 'ok']]); return r.v === 'ok' ? PL.val(r.box, '#zk-c') : ''; }
  async function click(e) {
    var b = e.target.closest('[data-zk]'); if (!b) return false; var a = b.dataset.zk; if (a === 'plug') await plug(); if (a === 'dl') A.openUrl(DL); if (a === 'out') await enter('');
    if (a === 'code') { var c = await ask(); if (c) await enter(c); }
    if (a === 'in') { var l = await A.get('a:events', []), ev = l.filter(function (x) { return x.id === b.dataset.id; })[0], z = ev && ev.zk; if (!z) { z = await ask(); if (!z) return true; ev.zk = z; await A.set('a:events', l); } await enter(z); } return true;
  }
  return { html: html, paint: paint, click: click, text: text };
})();
