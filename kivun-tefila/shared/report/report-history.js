/* היסטוריית פניות — משותף לכל תוספי חד בדרא (מקור: Hadabadra/Mikvaot shared/report, madaei-hatanach#687).
   כולל את הקובץ אחרי ה-SDK. הוא עוטף את Otzaria.call: כל feedback.report שהצליח נרשם במכשיר
   (התוכן המלא, מתי, והמסלול). HB_REPORTS.open() פותח חלון עם הרשימה: לחיצה על פנייה מציגה אותה במלואה,
   את מצבה ("הועבר לאוצריא — נשלח כשיש רשת, או נאסף ע״י תוכנת הגמ״ח") וקישור לחיפוש ה-Issue שנפתח בגיט.
   הגדרה: window.HB_REPORTS_REPO = 'Hadabadra/<repo>' לפני הטעינה (ברירת מחדל: לפי הקישור במניפסט אם ידוע). */
(function () {
  'use strict';
  if (window.HB_REPORTS) return;
  var KEY = 'hb_report_history_v1', MAX = 300;
  function read() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
  function write(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list.slice(-MAX))); } catch (e) {}
    try { if (window.Otzaria && Otzaria.call) Otzaria.call('storage.set', { key: KEY, value: list.slice(-MAX) }).catch(function () {}); } catch (e) {}
  }
  // שחזור מאחסון אוצריא (localStorage עלול להתאפס בעדכון)
  try { if (window.Otzaria && Otzaria.call) Otzaria.call('storage.get', { key: KEY }).then(function (r) {
    var v = r && (r.data !== undefined ? r.data : r); if (Array.isArray(v) && v.length > read().length) localStorage.setItem(KEY, JSON.stringify(v)); }).catch(function () {}); } catch (e) {}

  function log(rec) { var l = read(); l.push(Object.assign({ at: new Date().toISOString() }, rec)); write(l); }
  // עוטפים את Otzaria.call פעם אחת
  function wrap() {
    if (!window.Otzaria || !Otzaria.call || Otzaria.call.__hbWrapped) return;
    var orig = Otzaria.call.bind(Otzaria);
    var w = function (method, args) {
      var p = orig(method, args);
      if (method === 'feedback.report' && p && p.then) p.then(function (r) {
        var ok = r && r.success !== false && !r.error, data = r && (r.data !== undefined ? r.data : r);
        if (!ok || data === 'cancelled') return;
        var d = String((args && args.details) || '');
        log({ kind: (args && args.reportType) || 'feedback', title: d.split('\n')[0].slice(0, 140), details: d.slice(0, 4000), via: 'otzaria' });
      }).catch(function () {});
      return p;
    };
    w.__hbWrapped = true; Otzaria.call = w;
  }
  wrap(); document.addEventListener('DOMContentLoaded', wrap); setTimeout(wrap, 1500);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function repo() { return window.HB_REPORTS_REPO || 'Hadabadra'; }
  function issueUrl(r) {
    var q = 'is:issue "' + String(r.title || '').replace(/^\[[^\]]*\]\s*/, '').replace(/"/g, '').slice(0, 70) + '"';
    return repo().indexOf('/') > 0 ? 'https://github.com/' + repo() + '/issues?q=' + encodeURIComponent(q) : 'https://github.com/search?type=issues&q=' + encodeURIComponent('org:Hadabadra ' + q);
  }
  function status(r) {
    if (r.via === 'github') return { cls: 'git', label: 'נפתח בגיט' };
    return { cls: 'otz', label: 'הועבר לאוצריא — נשלח כשאוצריא מחוברת לרשת (או נאסף ע״י תוכנת הגמ״ח), ומשם עובר לגיט' };
  }
  function openUrl(u) { try { if (window.Otzaria && Otzaria.call) { Otzaria.call('app.openUrl', { url: u }).catch(function () { window.open(u, '_blank'); }); return; } } catch (e) {} window.open(u, '_blank'); }
  var CSS = '.hbrh-ov{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--color-on-surface,#000) 35%,transparent)}' +
    '.hbrh-box{background:var(--color-surface,#fff);color:var(--color-on-surface,#111);border-radius:var(--radius-lg,1em);padding:1.1em 1.3em;width:min(38em,92vw);max-height:85vh;overflow:auto;box-shadow:0 0.5em 2em color-mix(in srgb,var(--color-on-surface,#000) 25%,transparent)}' +
    '.hbrh-box h2{margin:0 0 .6em;font-size:1.15em}.hbrh-it{padding:.45em .6em;border-radius:var(--radius-md,.6em);cursor:pointer}.hbrh-it:hover{background:var(--color-surface-container-high,#eee)}' +
    '.hbrh-st{font-size:.8em;padding:.05em .6em;border-radius:var(--radius-pill,1em);background:var(--color-surface-container-high,#eee);opacity:.85}' +
    '.hbrh-pre{white-space:pre-wrap;font-family:inherit;background:var(--color-surface-container-high,#eee);padding:.7em;border-radius:var(--radius-md,.6em);max-height:40vh;overflow:auto}' +
    '.hbrh-btn{border:0;border-radius:var(--radius-pill,1em);padding:.4em 1em;cursor:pointer;background:var(--color-primary,#555);color:var(--color-on-primary,#fff);margin-inline-end:.4em}' +
    '.hbrh-note{font-size:.85em;opacity:.75}';
  function modal(title, html) {
    if (!document.getElementById('hbrh-css')) { var st = document.createElement('style'); st.id = 'hbrh-css'; st.textContent = CSS; document.head.appendChild(st); }
    var ov = document.createElement('div'); ov.className = 'hbrh-ov'; ov.dir = 'rtl';
    ov.innerHTML = '<div class="hbrh-box"><h2>' + esc(title) + '</h2>' + html + '<p><button class="hbrh-btn" data-close>סגירה</button></p></div>';
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.hasAttribute('data-close')) ov.remove(); });
    document.body.appendChild(ov); return ov;
  }
  function openItem(r) {
    var s = status(r), u = issueUrl(r);
    var ov = modal('הפנייה ששלחתם', '<p class="hbrh-note">' + esc(new Date(r.at).toLocaleString('he-IL')) + '</p><p><span class="hbrh-st">' + esc(s.label) + '</span></p>' +
      '<pre class="hbrh-pre">' + esc(r.details || r.title) + '</pre>' +
      '<p><button class="hbrh-btn" data-gh>↗ הפנייה והתגובות עליה בגיט</button></p>' +
      '<p class="hbrh-note">לתשובה — הגיבו בגיט, או שלחו פנייה חדשה מתוקנת מהתוסף. מייל חוזר אינו מגיע לגיט.</p>');
    ov.querySelector('[data-gh]').onclick = function () { openUrl(u); };
  }
  function open() {
    var l = read().slice().reverse();
    var ov = modal('הפניות ששלחתם מהתוסף', l.length ? l.map(function (r, i) {
      return '<div class="hbrh-it" data-i="' + i + '">📤 ' + esc(new Date(r.at).toLocaleDateString('he-IL')) + ' — ' + esc(r.title || '(בלי כותרת)') + '</div>';
    }).join('') : '<p>עדיין לא נשלחו פניות מהמכשיר הזה.</p>');
    ov.querySelectorAll('[data-i]').forEach(function (el) { el.onclick = function () { openItem(l[+el.dataset.i]); }; });
  }
  window.HB_REPORTS = { log: log, open: open, list: read };
})();
