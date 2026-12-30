/* אברך — משימות עם קישור, סיכום למייל ולדיווח של מסגרת, רצף לימוד והשוואה לתקופה הקודמת. */
'use strict';

var XT = (function () {
  function conf() { return A.peek('a:conf') || {}; }
  var copy = A.copy, isWeb = function (u) { return /^https?:\/\//i.test(u); }, isMail = function (u) { return /^[^\s@\/]+@[^\s@\/]+\.[^\s@\/]+$/.test(u); };
  // ============================================================ משימות  a:tasks = [{ id, t, link, due, frame, note, done }]
  function due(l) { var t = A.today(); return (l || []).filter(function (x) { return !x.done && x.due && A.num(x.due) - A.num(t) <= 1; }); }
  function when(k) { var n = A.num(k) - A.num(A.today()); return n === 0 ? 'היום' : n === 1 ? 'מחר' : n < 0 ? 'עבר לפני ' + (n === -1 ? 'יום' : -n + ' ימים') : 'בעוד ' + n + ' ימים'; }
  async function editTask(x) {
    var isNew = !x, fr = await A.get('a:frames', []); x = x || {}; var lo = await LS.opts(x.les); var file = x.file, nm = function () { return file ? file.name : 'לא נבחר קובץ'; };
    var r = await A.dialog(isNew ? 'משימה חדשה' : 'עריכת משימה', '<div class="a-form"><label>המשימה <input type="text" id="tk-t" value="' + A.esc(x.t || '') + '" placeholder="לסכם את הסוגיה"></label><div class="f-row"><span class="f-l">קישור לקובץ (לא חובה)</span><button type="button" class="a-btn is-s" id="tk-p">' + IC('folder') + 'בחירת קובץ מהמחשב</button> <span id="tk-fn" class="muted">' + A.esc(nm()) + '</span> <button type="button" class="a-link" id="tk-x"' + (file ? '' : ' hidden') + '>הסרה</button></div><label>או נתיב של קובץ או תיקייה <input type="text" id="tk-l" class="ltr" value="' + A.esc(x.link || '') + '" placeholder="C:\\..."></label>' +
      '<label>עד תאריך (לא חובה) <input type="date" id="tk-d" value="' + A.esc(x.due || '') + '"></label>' + (fr.length ? '<label>מסגרת <select id="tk-f">' + PL.opts([['', '—']].concat(fr.map(function (f) { return [f.id, f.name]; })), x.frame) + '</select></label>' : '') + '<label>שיעור לשמיעה <select id="tk-ls">' + lo + '</select></label><label>הערה <input type="text" id="tk-n" value="' + A.esc(x.note || '') + '"></label></div>', isNew ? [['ביטול', ''], ['הוספה', 'ok']] : [['מחיקה', 'del'], ['ביטול', ''], ['שמירה', 'ok']], function (box) { var show = function () { box.querySelector('#tk-fn').textContent = nm(); box.querySelector('#tk-x').hidden = !file; }; box.querySelector('#tk-p').onclick = async function () { var g = await FL.pick('הקובץ של המשימה'); if (g) { file = g; show(); } }; box.querySelector('#tk-x').onclick = function () { file = undefined; show(); }; });
    var l = await A.get('a:tasks', []); if (r.v === 'del') { await A.set('a:tasks', l.filter(function (q) { return q.id !== x.id; })); return A.refresh(); }
    if (r.v !== 'ok') return; var v = function (i) { return PL.val(r.box, i) || undefined; }; if (!v('#tk-t')) return A.toast('צריך לכתוב מה המשימה', 'error');
    var o = { id: x.id || A.uid('t'), t: v('#tk-t'), file: file, link: (v('#tk-l') || '').replace(/^"|"$/g, '') || undefined, due: v('#tk-d'), frame: v('#tk-f'), note: v('#tk-n'), les: v('#tk-ls'), done: x.done }, i = l.findIndex(function (q) { return q.id === o.id; });
    if (i >= 0) l[i] = o; else l.push(o); await A.set('a:tasks', l); A.refresh();
  }
  async function renderTasks(el) {
    var l = await A.get('a:tasks', []), fr = await A.get('a:frames', []), open = l.filter(function (x) { return !x.done; }).sort(function (a, b) { return (a.due || '9') < (b.due || '9') ? -1 : 1; }), done = l.filter(function (x) { return x.done; }).sort(function (a, b) { return a.done < b.done ? 1 : -1; });
    var row = function (x) { var f = fr.filter(function (q) { return q.id === x.frame; })[0]; return '<div class="tk-r' + (x.done ? ' is-done' : '') + '" id="tk-' + x.id + '"><input type="checkbox" data-tk="' + x.id + '"' + (x.done ? ' checked' : '') + ' title="בוצע"><span class="tk-t"><b>' + A.esc(x.t) + '</b>' + (x.note ? ' <span class="muted">' + A.esc(x.note) + '</span>' : '') + (f ? ' <small class="sd-chip">' + A.esc(f.name) + '</small>' : '') + '</span>' +
      (x.due ? '<small class="' + (!x.done && x.due < A.today() ? 'tk-late' : 'muted') + '">' + A.esc(A.heb(x.due)) + (x.done ? '' : ' · ' + when(x.due)) + '</small>' : '') + (x.file ? '<button type="button" class="a-btn is-s" data-tf="' + x.id + '" title="' + A.esc(x.file.name) + '">' + IC('file') + 'פתיחת הקובץ</button>' : '') + (x.les ? '<button type="button" class="a-btn is-s" data-tls="' + x.id + '">' + IC('lessons') + 'לשמיעה</button>' : '') + (x.link ? '<button type="button" class="a-btn is-s" data-tl="' + x.id + '" title="' + A.esc(x.link) + '">' + (isWeb(x.link) ? 'פתיחה' : 'העתקת הנתיב') + '</button>' : '') + '<button type="button" class="a-link" data-te="' + x.id + '">עריכה</button></div>'; };
    el.innerHTML = '<div class="a-head"><h2>משימות</h2><div class="a-tools"><button type="button" class="a-btn is-pri" data-te="" id="tk-add">משימה חדשה</button><a class="a-btn" href="otzaria://open/calendar">לוח השנה של אוצריא</a></div></div><section class="a-card">' + (open.length ? open.map(row).join('') : '<p class="muted">אין משימות פתוחות.</p>') + '</section>' + (done.length ? '<details class="a-card"><summary>בוצעו (' + done.length + ')</summary>' + done.slice(0, 100).map(row).join('') + '</details>' : '');
    var by = function (id) { return l.filter(function (x) { return x.id === id; })[0]; };
    el.onclick = function (e) { var b = e.target.closest('[data-te],[data-tl],[data-tf],[data-tls]'); if (!b) return; if (b.dataset.tls) return LS.run(by(b.dataset.tls).les); if (b.dataset.tf) { var tf = by(b.dataset.tf).file; return FL.openFile(tf.token, tf.name); } if (b.dataset.tl) return FL.openLink(by(b.dataset.tl).link); editTask(by(b.dataset.te)); };
    el.onchange = async function (e) { var x = by(e.target.dataset.tk); if (!x) return; if (e.target.checked) x.done = A.today(); else delete x.done; await A.set('a:tasks', l); A.refresh(); };
  }

  // ============================================================ סיכום בטקסט: למייל, להעתקה ולדיווח של מסגרת
  function text(keys, f) {
    var ids = f ? SD.list().filter(function (s) { return s.frame === f.id; }) : SD.list(), o = SD.summary(keys, f ? (ids.length ? ids.map(function (s) { return s.id; }) : ['-']) : null), me = A.peek('a:me') || {}, st = function (k) { return MK.st(k)[1]; };
    var L = ['סיכום ' + (f ? f.name + ' — ' : '') + PL.label(keys)]; if (me.name) L.push('שם: ' + me.name);
    L.push('', 'שעות לימוד: ' + A.dur(o.min), 'ימים עם לימוד: ' + o.days, st('full') + ': ' + o.full, st('late') + ': ' + o.late + (o.lateMin ? ' (' + A.dur(o.lateMin) + ')' : ''));
    if (o.late) SD.grades().forEach(function (g, i) { if (o.gr[i]) L.push('   ' + g.n + ': ' + o.gr[i]); });
    L.push(st('part') + ': ' + o.part, st('abs') + ': ' + o.abs); MK.defs().forEach(function (m) { if (m.on && m.sum !== false && o.mk[m.id]) L.push(m.name + ': ' + o.mk[m.id]); });
    if (ids.length > 1) { L.push(''); ids.forEach(function (s) { L.push(s.name + ': ' + A.dur(SD.summary(keys, [s.id]).min)); }); }
    return L.concat('', A.foot()).join('\n');
  }
  async function send(keys, f) {
    await PL.loadAll(keys); await A.get('a:me', {}); var b = text(keys, f);
    return compose({ to: f ? f.mail || '' : conf().mail || '', title: 'שליחת הסיכום' + (f ? ': ' + f.name : ''), subject: b.split('\n')[0], body: b, save: async function (to) { if (f) { var l = await A.get('a:frames', []), g = l.filter(function (x) { return x.id === f.id; })[0]; if (g && g.mail !== to) { g.mail = to; await A.set('a:frames', l); } } else if (to !== conf().mail) { var c = await A.get('a:conf', {}); c.mail = to; await A.set('a:conf', c); } } });
  }
  // o = { to, title, subject, body, note, save }. הודעה מוכנה נפתחת בתוכנת המייל או ב-Gmail; שום דבר לא נשלח מעצמו
  async function compose(o) {
    var r = await A.dialog(o.title, '<div class="a-form"><label>למי <input type="text" id="ml-to" class="ltr" value="' + A.esc(o.to) + '" placeholder="office@…"></label><label>נושא <input type="text" id="ml-s" value="' + A.esc(o.subject) + '"></label><label>תוכן <textarea id="ml-b" rows="11">' + A.esc(o.body) + '</textarea></label><p class="muted">' + (o.note ? A.esc(o.note) + ' ' : '') + 'נפתחת הודעה מוכנה, ושולחים אותה משם.' + (o.save ? ' הכתובת נשמרת לפעם הבאה.' : '') + '</p></div>', [['ביטול', ''], ['העתקה', 'copy'], ['Gmail', 'gmail'], ['תוכנת המייל', 'mail']]);
    if (!r.v) return; var to = PL.val(r.box, '#ml-to'), sj = PL.val(r.box, '#ml-s'), b = r.box.querySelector('#ml-b').value, q = encodeURIComponent; if (o.save && isMail(to)) await o.save(to);
    if (r.v === 'copy') return A.toast((await copy(b)) ? 'התוכן הועתק' : 'ההעתקה לא הצליחה', 'ok');
    if (r.v === 'gmail') return A.openUrl('https://mail.google.com/mail/?view=cm&fs=1&to=' + q(to) + '&su=' + q(sj) + '&body=' + q(b));
    // אוצריא חוסמת mailto ב-openUrl; הדרך שלה היא feedback.sendEmail
    if (FL.can()) { var x = await A.raw('feedback.sendEmail', { to: to, subject: sj, body: b }); if (!x.ok) A.toast('תוכנת המייל לא נפתחה. אפשר לנסות את Gmail', 'error'); return; }
    location.href = 'mailto:' + q(to).replace(/%40/g, '@') + '?subject=' + q(sj) + '&body=' + q(b.replace(/\n/g, '\r\n'));
  }
  // דיווח למסגרת: מייל — הודעה מוכנה; אתר או טופס — הסיכום מועתק והדף נפתח
  async function report(f, keys) {
    if (!f.report) return; if (isMail(f.report)) return send(keys, Object.assign({}, f, { mail: f.mail || f.report }));
    await PL.loadAll(keys); await A.get('a:me', {}); var ok = await copy(text(keys, f)); A.toast(ok ? 'הסיכום הועתק — אפשר להדביק אותו בדף שנפתח' : 'הדף נפתח', 'ok'); A.openUrl(isWeb(f.report) ? f.report : 'https://' + f.report);
  }

  // ============================================================ רצף והשוואה
  // רצף: ימים שיש בהם סדר ונלמד בהם. יום בלי סדר לא שובר, והיום נספר רק אם כבר נלמד
  async function streak() {
    var t = A.today(), n = 0, ks = A.range(A.add(t, -200), t).reverse(); await PL.loadAll(ks);
    for (var i = 0; i < ks.length; i++) { if (SD.dayMin(ks[i])) n++; else if (i && SD.on(ks[i]).length) break; } return n;
  }
  function delta(a, b, t) { var d = a - b; return d ? (d > 0 ? '▲ ' : '▼ ') + (t ? A.dur(Math.abs(d)) : Math.abs(d)) : '='; }
  async function compare(keys) {
    var past = keys.filter(function (k) { return k <= A.today(); }), n = past.length; if (!n || n > 400) return ''; var pk = A.month(A.add(keys[0], -1), conf().calendar).keys, mon = A.month(keys[0], conf().calendar).keys;
    var prev = mon[0] === keys[0] && mon.length === keys.length ? pk.slice(0, n) : A.range(A.add(keys[0], keys.length === 7 ? -7 : -n), A.add(keys[0], (keys.length === 7 ? -7 : -n) + n - 1)); await PL.loadAll(prev);
    var a = SD.summary(past), b = SD.summary(prev); if (!b.min) return '';
    return '<section class="a-card" id="gr-cmp"><h3>לעומת התקופה הקודמת <span class="muted">(' + A.esc(PL.label(prev)) + ')</span></h3><table class="a-table"><tr><th></th><th>עכשיו</th><th>קודם</th><th>הפרש</th></tr>' + [['שעות לימוד', 'min', 1], [MK.st('full')[1], 'full'], [MK.st('late')[1], 'late'], [MK.st('abs')[1], 'abs']].map(function (x) { var f = function (v) { return x[2] ? A.dur(v) : v; }; return '<tr><td>' + A.esc(x[0]) + '</td><td>' + f(a[x[1]]) + '</td><td>' + f(b[x[1]]) + '</td><td>' + delta(a[x[1]], b[x[1]], x[2]) + '</td></tr>'; }).join('') + '</table></section>';
  }
  function init() { A.page({ id: 'tasks', title: 'משימות ואירועים', exp: ['tasks', 'events'], render: A.combo('tasks', [renderTasks, PL.renderEvents]) }); }
  init();
  return { editTask: editTask, due: due, when: when, send: send, report: report, streak: streak, compare: compare, text: text, compose: compose };
})();
