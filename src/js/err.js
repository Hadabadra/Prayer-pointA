/* אברך — תקלה: הודעה בעברית, והצעה לשלוח דיווח עם פרטי התקלה. לא נשלח דבר בלי לחיצה.
   x:err = 10 התקלות האחרונות [{ t, p: עמוד, m, s }] — מחוץ ל-a:, ולכן לא נכנס לגיבוי. */
'use strict';

var ER = (function () {
  var last = '', open = false, SKIP = /ResizeObserver|AbortError/i;
  function desc(e) { e = e || {}; return { m: String(e.message || e).slice(0, 300), s: String(e.stack || '').split('\n').slice(0, 6).map(function (l) { return l.trim().replace(/(?:file|https?):\/\/\S*?\/((?:js|css)\/)/g, '$1').slice(0, 160); }).join('\n') }; }
  function text(d) { return 'תקלה בעמוד: ' + (d.p || '—') + '\n' + d.m + (d.s ? '\n' + d.s : '') + '\n' + navigator.userAgent.replace(/^.*?(Chrome\/\d+|Firefox\/\d+|Version\/\d+).*$/, '$1'); }
  async function log(e, page) {
    try { var d = desc(e); if (SKIP.test(d.m)) return; d.p = page || (window.A && A.cur && A.titleOf(A.cur())) || ''; d.t = new Date().toISOString(); console.error(e);
      if (window.A) { var l = (await A.get('x:err', [])) || []; l.unshift(d); await A.set('x:err', l.slice(0, 10)); }
      if (d.m === last || open) return; last = d.m; bar(d); } catch (x) { console.error(x); }
  }
  function bar(d) {
    var o = document.getElementById('a-err'); if (o) o.remove(); var b = document.createElement('div'); b.id = 'a-err'; b.className = 'a-err'; b.setAttribute('role', 'alert');
    b.innerHTML = '<span><b>משהו לא עבד' + (d.p ? ' בעמוד ״' + A.esc(d.p) + '״' : '') + '.</b> מה שרשמתם נשמר.</span> <button type="button" class="a-btn is-pri is-s" data-er="send">שליחת דיווח</button> <button type="button" class="a-btn is-s" data-er="x">סגירה</button>'; document.body.appendChild(b);
    b.onclick = function (e) { var q = e.target.closest('[data-er]'); if (!q) return; b.remove(); if (q.dataset.er === 'send') send(d); };
  }
  async function send(d) {
    open = true; try { var r = await A.dialog('דיווח על תקלה', '<div class="a-form"><label>מה עשיתם כשזה קרה? (לא חובה) <textarea id="er-t" rows="3" maxlength="1500"></textarea></label><details><summary>הפרטים שיישלחו</summary><pre class="ltr er-p">' + A.esc(text(d)) + '</pre></details><p class="muted">הדיווח מגיע למפתח ומופיע כפנייה ציבורית. לא כותבים פרטים אישיים.</p></div>', [['ביטול', ''], ['שליחה', 'ok']]);
      if (r.v === 'ok') { var t = r.box.querySelector('#er-t').value.trim(); await AW.sendFb((t ? t + '\n\n' : '') + text(d), 'תקלה', 'bug'); } } finally { open = false; }
  }
  window.addEventListener('error', function (e) { if (e.error || e.message) log(e.error || { message: e.message, stack: (e.filename || '') + ':' + e.lineno }); });
  window.addEventListener('unhandledrejection', function (e) { log(e.reason || { message: 'unhandled' }); });
  // בתוך אוצריא העמוד נטען מקובץ, והדפדפן מסתיר את פרטי התקלה ("Script error."). לכן עוטפים את הפעולות של כל עמוד ותופסים את התקלה עצמה
  function guard(el) {
    [el].concat([].slice.call(el.querySelectorAll('*'))).forEach(function (n) { ['onclick', 'onchange', 'oninput'].forEach(function (k) { var f = n[k]; if (!f || f._er || n.hasAttribute(k)) return; var g = function (e) { try { var r = f.call(this, e); if (r && r.catch) r.catch(log); return r; } catch (x) { log(x); } }; g._er = 1; n[k] = g; }); });
  }
  return { guard: guard, log: log, send: send, text: text, desc: desc };
})();
