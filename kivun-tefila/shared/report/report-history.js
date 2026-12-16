/* היסטוריית פניות — משותף לכל תוספי חד בדרא (מקור: Hadabadra/Mikvaot shared/report, madaei-hatanach#687).
   כולל את הקובץ אחרי ה-SDK. הוא עוטף את Otzaria.call: כל feedback.report שהצליח נרשם במכשיר
   (התוכן המלא, מתי, והמסלול). HB_REPORTS.open() פותח חלון עם הרשימה: לחיצה על פנייה מציגה אותה במלואה,
   את מצבה (ממתין באוצריא / נפתח בגיט כ-#N / טופל) וקישור ישיר ל-Issue (מספרו נמצא אוטומטית בחיפוש לפי הכותרת).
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

  // השורה הראשונה היא לרוב רק "<שם התוסף> <גרסה>" — הכותרת היא השורה הראשונה שיש בה תוכן
  function titleOf(d) {
    var lines = String(d || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    for (var i = 0; i < lines.length; i++) if (!/^[^\d]{1,40}\s\d+(\.\d+){1,3}$/.test(lines[i])) return lines[i].slice(0, 140);
    return (lines[0] || '').slice(0, 140);
  }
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
        log({ kind: (args && args.reportType) || 'feedback', title: titleOf(d), details: d.slice(0, 4000), via: 'otzaria', st: data === 'queued' ? 'queued' : 'sent' });
      }).catch(function () {});
      return p;
    };
    w.__hbWrapped = true; Otzaria.call = w;
  }
  wrap(); document.addEventListener('DOMContentLoaded', wrap); setTimeout(wrap, 1500);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function repo() { return window.HB_REPORTS_REPO || 'Hadabadra'; }
  function issueUrl(r) {
    if (r.issue && repo().indexOf('/') > 0) return 'https://github.com/' + repo() + '/issues/' + r.issue;
    var q = 'is:issue "' + String(r.title || '').replace(/^\[[^\]]*\]\s*/, '').replace(/"/g, '').slice(0, 70) + '"';
    return repo().indexOf('/') > 0 ? 'https://github.com/' + repo() + '/issues?q=' + encodeURIComponent(q) : 'https://github.com/search?type=issues&q=' + encodeURIComponent('org:Hadabadra ' + q);
  }
  function status(r) {
    if (r.issue && r.issueState === 'closed') return { cls: 'done', label: 'טופל — הפנייה #' + r.issue + ' נסגרה בגיט', short: 'טופל ✓ #' + r.issue };
    if (r.issue) return { cls: 'git', label: 'נפתחה בגיט כפנייה #' + r.issue + ' וממתינה לטיפול', short: '#' + r.issue };
    if (r.via === 'github') return { cls: 'git', label: 'נפתח בגיט', short: 'בגיט' };
    if (r.st === 'queued') return { cls: 'otz', label: 'ממתין באוצריא — יישלח כשאוצריא תתחבר לרשת (או ייאסף ע״י תוכנת הגמ״ח)', short: 'ממתין לשליחה' };
    return { cls: 'otz', label: 'הועבר לאוצריא — נשלח כשאוצריא מחוברת לרשת (או נאסף ע״י תוכנת הגמ״ח), ומשם עובר לגיט', short: 'נשלח' };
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
  // מספר הפנייה ומצבה בגיט: חיפוש לפי הכותרת, עד 8 חיפושים בכל פתיחה, ולא שוב לפני שעה
  function snippet(t) { var s = String(t || '').replace(/["\\]/g, ' ').replace(/\s+/g, ' ').trim(); return s.length > 45 ? s.slice(0, 46).replace(/\s+\S*$/, '') : s; }
  function getJson(u) {
    return fetch(u, { headers: { Accept: 'application/vnd.github+json' } }).then(function (r) { if (!r.ok) throw r.status; return r.json(); })
      .catch(function (e) { if (typeof window.getJ === 'function') return window.getJ(u); throw e; });
  }
  function resolve(rows) {
    if (repo().indexOf('/') < 0 || navigator.onLine === false) return;
    var all = read(), now = Date.now(), jobs = [];
    all.forEach(function (r, idx) {
      if (jobs.length >= 8 || r.issueState === 'closed' || (r.chk && now - r.chk < 3600000) || now - Date.parse(r.at) < 60000) return;
      var q = snippet(r.title); if (q.length < 6) return; jobs.push({ r: r, idx: idx, q: q });
    });
    if (!jobs.length) return;
    jobs.reduce(function (p, j) {
      return p.then(function () {
        var q = 'repo:' + repo() + ' is:issue in:title "' + j.q + '"';
        return getJson('https://api.github.com/search/issues?per_page=1&q=' + encodeURIComponent(q)).then(function (res) {
          var it = res && res.items && res.items[0]; j.r.chk = Date.now();
          if (it && Date.parse(it.created_at) >= Date.parse(j.r.at) - 86400000) { j.r.issue = it.number; j.r.issueState = it.state; }
          var el = rows && rows.querySelector('[data-at="' + j.r.at + '"] .hbrh-st'); if (el) el.textContent = status(j.r).short;
        }).catch(function () {});
      });
    }, Promise.resolve()).then(function () { write(all); });
  }
  function open() {
    var l = read().slice().reverse();
    var ov = modal('הפניות ששלחתם מהתוסף', l.length ? l.map(function (r, i) {
      return '<div class="hbrh-it" data-i="' + i + '" data-at="' + esc(r.at) + '">📤 ' + esc(new Date(r.at).toLocaleDateString('he-IL')) + ' — ' + esc(r.title || '(בלי כותרת)') + ' <span class="hbrh-st">' + esc(status(r).short) + '</span></div>';
    }).join('') : '<p>עדיין לא נשלחו פניות מהמכשיר הזה.</p>');
    ov.querySelectorAll('[data-i]').forEach(function (el) { el.onclick = function () { openItem(read().slice().reverse()[+el.dataset.i] || l[+el.dataset.i]); }; });
    resolve(ov);
  }
  window.HB_REPORTS = { log: log, open: open, list: read };
})();
