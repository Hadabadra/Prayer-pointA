/* אברך — פעולות באוצריא מתוך הכתיבה החופשית: פתיחת תוסף, עמוד או ספר (גם במקום מסוים), איתור ספר, וחיפוש בכל הספרייה.
   d = { op: 'plugin' | 'page' | 'book' | 'locate' | 'search' | 'ys', q, uid, store, id } */
'use strict';

var OT = (function () {
  function n(s) { return FP.norm(s).replace(/["'״׳.,:!?]/g, '').replace(/\s+/g, ' ').trim(); }
  function near(q, l, f) { var x = n(q), e = l.filter(function (o) { return n(f(o)) === x; }); if (e.length) return e[0]; var c = l.map(function (o) { return [FZ.dist(x, n(f(o))), o]; }).filter(function (o) { return o[0] <= FZ.limit(x.length); }).sort(function (a, b) { return a[0] - b[0]; }); return c.length && (!c[1] || c[1][0] > c[0][0]) ? c[0][1] : null; }
  // קודם התוספים שמותקנים באוצריא, ורק אחריהם הרשימה שלנו מהחנות. INST: [[שם, '', מזהה]]
  var INST = [];
  async function installed() { if (!FL.can()) return INST; var r = await A.raw('plugin.listInstalled'); if (r.ok && Array.isArray(r.data)) INST = r.data.filter(function (p) { return p.enabled !== false && p.pluginId !== 'com.otzaria.kollel-tracker' && p.name; }).map(function (p) { return [p.name, (AW.plugins().filter(function (x) { return x[2] === p.pluginId; })[0] || ['', ''])[1], p.pluginId]; }); return INST; }
  function plugin(q) { q = q.replace(/^ה(?=תוסף )/, '').replace(/^תוסף /, ''); var f = function (p) { return p[0]; }, x = near(q, INST, f); if (x) return x; var w = n(q), h = w.length > 2 ? INST.filter(function (p) { return (' ' + n(p[0]) + ' ').indexOf(' ' + w + ' ') >= 0; }) : []; return h.length === 1 ? h[0] : near(q, AW.plugins(), f); }
  function page(q) { var L = A.order.filter(function (i) { return !A.hidden(i); }), t = q.replace(/^ה?עמוד /, ''), T = function (i) { return A.titleOf(i); }, id = near(t, L, T); if (id) return id; var h = L.filter(function (i) { return n(T(i)).split(' ').some(function (w) { return w === n(t) || w === 'ו' + n(t); }); }); return h.length === 1 ? h[0] : null; }

  // מבין משפט שלם. מחזיר { title, d } או null. weak: המשפט לא הובן אחרת, ולכן מותר גם ניסוח כללי (״פתח X״ בלי ״ספר״)
  function read(s, weak) {
    var m, x; s = s.trim(); if (/^(?:פתח|לפתוח|תפתח)(?: את)? הגדרות$/.test(s)) return { title: 'פתיחת ההגדרות', d: { op: 'page', id: 'settings' } };
    if (/^(?:לשלוח|תשלח|שלח|להעביר|תעביר|העבר|העברת|שליחת|לייצא|ייצוא|יצוא|לייצוא)(?: .*?)? (?:ל|אל )ה?(?:תוסף )?["״]?שמירת (?:ה)?סדרים/.test(s)) return { title: 'העברת הרישומים לתוסף ״שמירת סדרים״', d: { op: 'ys' } };
    if ((m = s.match(/^(?:איתור|לאתר|אתר|תאתר|(?:חפש|לחפש|תחפש|חיפוש|מצא|תמצא|למצוא))(?: לי)?(?: את)? ה?ספר(?:ים)? (.+)$/)) || (m = s.match(/^(?:איתור|לאתר|אתר|תאתר)(?: לי)? (.+)$/))) return { title: 'איתור הספר ' + m[1], d: { op: 'locate', q: m[1] } };
    var W = '(?:ב?אוצריא|ב?ספריי?ה|ב?ספריית אוצריא|ב?כל הספרים|בספרים)'; m = s.match(new RegExp('^(?:חפש|לחפש|תחפש|חיפוש|מצא|תמצא|למצוא|איפה (?:כתוב|מופיע|מובא|נמצא)|היכן (?:כתוב|מופיע|מובא|נמצא))(?: לי)?(?: את)? (.+?)\\??$')); if (m && (/^(?:חפש|תחפש|איפה|היכן)/.test(s) || new RegExp('(?: |^)' + W + '(?: |$)').test(m[1]) || weak && /^(?:חיפוש|לחפש)/.test(s))) { x = m[1].replace(new RegExp('^' + W + '(?: את| על)? '), '').replace(new RegExp(' ' + W + '$'), '').replace(/^["״]|["״]$/g, '').trim(); if (x) return { title: 'חיפוש באוצריא: ' + x, d: { op: 'search', q: x } }; }
    m = s.match(/^(?:פתח|תפתח|לפתוח|פתיחת|הפעל|תפעיל|להפעיל|כנס ל|היכנס ל|להיכנס ל|עבור ל|לעבור ל|תראה|הצג|להציג)(?: לי)?(?: את)? ?(.+)$/); if (!m) return null; x = m[1].trim(); var p;
    if (/^ה?תוסף /.test(x)) { p = plugin(x); return p ? { title: 'פתיחת התוסף ' + p[0], d: { op: 'plugin', uid: p[2] || '', store: p[1] } } : { title: 'פתיחת התוסף ' + x.replace(/^ה?תוסף /, ''), d: { op: 'store', q: x.replace(/^ה?תוסף /, '') }, note: 'נחפש קודם בתוספים המותקנים. אם הוא לא שם, תיפתח החנות של אוצריא.' }; }
    if (/^(?:ה?ספר|מסכת|גמרא) /.test(x)) return { title: 'פתיחה באוצריא: ' + x, d: { op: 'book', q: x.replace(/^ה?ספר /, '') } };
    p = page(x); if (p) return { title: 'פתיחת העמוד ' + A.titleOf(p), d: { op: 'page', id: p } }; p = plugin(x); if (p) return { title: 'פתיחת התוסף ' + p[0], d: { op: 'plugin', uid: p[2] || '', store: p[1] } };
    return weak && /^(?:פתח|תפתח|פתיחת) /.test(s) ? { title: 'פתיחה באוצריא: ' + x, d: { op: 'book', q: x } } : null;
  }

  // ------------------------------------------------------------ ספרים
  async function search(q) { var r = await A.raw('reader.openSearchTab', { query: q, autoSearch: true }); if (!r.ok || r.data === false) A.toast('אוצריא לא פתחה את החיפוש', 'error'); }
  async function books(q) { var r = await A.raw('library.findBooks', { query: q, limit: 20 }); if (!r.ok) throw Object.assign(new Error('findBooks'), { code: 'perm' }); return (r.data || []).map(function (b) { return { b: b.bookId || b.title, t: b.title || b.bookId }; }); }
  // דף ועמוד באותה צורה: ״דף כ:״, ״כ ע״ב״ ו״כ עמוד ב״ ← ״דף כ ב״
  function side(s) { s = s.trim().replace(/^(דף [א-ת"״']+|[א-ת]{1,3})([.:])$/, function (z, d, c) { return d + (c === ':' ? ' ב' : ' א'); }); return n(s).replace(/ (?:עמוד |ע)([אב])$/, ' $1'); }
  // המקום בספר לפי תוכן העניינים: ״דף כ״, ״פרק ג הלכה ב״. התאמה מלאה קודמת לתחילת הכותרת
  async function place(b, q) {
    var r = await A.raw('library.getBookToc', { bookId: b }), l = r.ok && Array.isArray(r.data) ? r.data : [], x = side(q), k = l.map(function (e) { return [side(String(e.text || '').replace(/<[^>]+>/g, '')), e.index, e.text]; }), y = x.replace(/^(?:דף|פרק|סימן) /, ''), amud = /^דף /.test(x) || !/^(?:פרק|סימן)/.test(x), T = [x, 'דף ' + y, 'פרק ' + y, 'סימן ' + y].concat(amud ? ['דף ' + y + ' א'] : []);
    for (var i = 0; i < T.length; i++) { var h = k.filter(function (e) { return e[0] === T[i]; })[0] || k.filter(function (e) { return e[0].indexOf(T[i] + ' ') === 0 || e[0].slice(-T[i].length - 1) === ' ' + T[i]; })[0]; if (h) return { i: h[1], r: String(h[2]).replace(/<[^>]+>/g, '') }; } return null;
  }
  async function choose(q, l) { var r = await A.dialog('איזה ספר?', '<p class="muted">' + A.esc(q) + '</p>' + l.map(function (x, i) { return '<button type="button" class="aw-hit" data-v="b' + i + '"><b>' + A.esc(x.t) + '</b></button>'; }).join(''), [['ביטול', ''], ['חיפוש הטקסט בכל הספרים', 'all']]); if (r.v === 'all') { await search(q); return null; } return /^b\d+$/.test(r.v) ? l[+r.v.slice(1)] : null; }
  async function book(q, always) {
    var w = q.replace(/["״]/g, '"').split(/\s+/), hit = null, rest = '';
    // השם הארוך ביותר שנמצא, ומה שאחריו הוא המקום בספר
    for (var c = w.length; c > 0 && !hit; c--) { var t = w.slice(0, c).join(' '), alt = t.replace(/^(?:מסכת|גמרא) /, ''), l = await books(t); if (!l.length && alt !== t) l = await books(alt); if (!l.length) continue; var e = l.filter(function (x) { return n(x.t) === n(alt) || n(x.t) === n(t); }); rest = w.slice(c).join(' '); hit = !always && e.length === 1 ? e[0] : !always && l.length === 1 ? l[0] : await choose(q, l); if (!hit) return; }
    if (!hit) { var a = await A.dialog('הספר לא נמצא', '<p>לא נמצא בספרייה ספר בשם ״' + A.esc(q) + '״.</p>', [['סגירה', ''], ['בחירה מהרשימה', 'pick'], ['חיפוש הטקסט בכל הספרים', 'all']]); if (a.v === 'all') return search(q); if (a.v === 'pick') { var p = await BK.pick(); if (p) await BK.open(p); } return; }
    var at = rest ? await place(hit.b, rest) : null; await BK.open({ b: hit.b, i: at ? at.i : 0 }); if (rest && !at) A.toast('הספר נפתח. המקום ״' + rest + '״ לא נמצא בתוכן העניינים', '');
  }
  async function run(d) {
    if (d.op === 'page') return A.go(d.id); if (d.op === 'ys') return YS.out(); if (d.op === 'plugin') return AW.openPlug(d.uid, d.store); if (d.op === 'store') { await installed(); var pl = d.q && plugin(d.q); if (pl) return AW.openPlug(pl[2], pl[1]); A.toast('התוסף ״' + (d.q || '') + '״ אינו מותקן. נפתחת החנות של אוצריא', ''); return A.openUrl('https://otzaria.org/plugins'); }
    if (!FL.can()) return A.toast('ספרים וחיפוש בספרייה פועלים רק בתוך אוצריא', 'error');
    try { if (d.op === 'search') await search(d.q); else await book(d.q, d.op === 'locate'); } catch (e) { if (e.code === 'perm') A.toast('אוצריא לא אפשרה לקרוא את רשימת הספרים. מאשרים את ההרשאה בהגדרות התוסף', 'error'); else throw e; }
  }
  return { read: read, run: run, page: page, installed: installed };
})();
