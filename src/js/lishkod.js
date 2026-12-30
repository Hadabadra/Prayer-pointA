/* אברך — חיבור לתוסף ״לשקוד״ (app.lishkod.otzaria), לפי מה שסוכם עם המפתח, דוד.
   פועל מ״לשקוד״ 0.9.73: פתיחת לימוד לפי open, בלי תאריך (היום שלו מתחלף לפי ״מעבר יום״ באוצריא, ולא בחצות).
   עוד לא נתמך אצלו: קבלת סימונים (done), ומסירת סימונים ושם הלימוד היומי לכאן. הצד שלנו מוכן: NEXT מציג כפתורים כבויים,
   והם נדלקים מעצמם כש״לשקוד״ מודיעה שהיא תומכת: sup: ['done', 'title'] בקריאה שלה אלינו (נשמר ב-a:lk.sup).
   goals[].lk = מזהה הלימוד בלשקוד. a:lk = { sup: [..], 'YYYY-MM-DD': { <לימוד>: כותרת } } */
'use strict';

var LK = (function () {
  var ID = 'app.lishkod.otzaria', STORE = '6acd7058b9775d9e1a5ce96d', FROM = '0.9.73', WAIT = 'עדיין לא נתמך. מחכה לגרסה הבאה של ״לשקוד״';
  var S = [['daf', 'דף יומי'], ['yerushalmi', 'ירושלמי יומי'], ['mishnah', 'משנה יומית'], ['rambam', 'רמב״ם יומי'], ['halacha', 'הלכה יומית'], ['shmiras', 'שמירת הלשון'], ['tanakh', 'נ״ך יומי'], ['parasha', 'פרשת השבוע'], ['chok', 'חוק לישראל'], ['tehillim', 'תהלים יומי'], ['personal', 'תהלים אישי'], ['tanya', 'תניא יומי'], ['likumo', 'ליקוטי מוהר״ן'], ['likuha', 'ליקוטי הלכות']];
  // [תכונה, שם, הסבר]
  var NEXT = [['done', 'שליחת הסימונים ל״לשקוד״', 'מה שסומן כאן יסומן גם שם'], ['back', 'קבלת הסימונים מ״לשקוד״', 'מה שסומן שם יסומן גם כאן'], ['title', 'הצגת הלימוד של היום כאן', 'הדף או המשנה של היום, ליד הסימון']];
  var GO = { mishnah: 'משניות', rambam: 'רמב״ם', tehillim: 'תהלים', personal: 'תהלים', tanya: 'תניא' };
  function known(s) { return S.some(function (x) { return x[0] === s; }); }
  function name(s) { return (S.filter(function (x) { return x[0] === s; })[0] || ['', ''])[1]; }
  function guess(t) { t = String(t || '').replace(/["״׳']/g, ''); var R = [['yerushalmi', /ירושלמי/], ['daf', /דף ה?יומי/], ['mishnah', /משנה|משניות/], ['rambam', /רמבם/], ['halacha', /הלכה יומית|הלכה/], ['shmiras', /שמירת הלשון|חפץ חיים/], ['tanakh', /נך|תנך/], ['chok', /חוק לישראל/], ['parasha', /פרש|שניים מקרא|שמות/], ['personal', /תה(?:י)?לים אישי/], ['tehillim', /תה(?:י)?לים/], ['tanya', /תניא/], ['likumo', /מוהרן/], ['likuha', /ליקוטי הלכות/]]; var h = R.filter(function (r) { return r[1].test(t); })[0]; return h ? h[0] : ''; }
  function goals() { return (A.peek('a:conf') || {}).goals || []; }
  function sup(f) { var l = (A.peek('a:lk') || {}).sup || []; return l.indexOf(f) >= 0; }
  function opts(v) { return '<option value="">בלי חיבור</option>' + S.map(function (x) { return '<option value="' + x[0] + '"' + (v === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join(''); }
  // בלי date: ״לשקוד״ פותחת את היום הנוכחי שלה
  function param(open, marks) { var p = { v: 1, from: 'com.otzaria.kollel-tracker' }; if (open) p.open = open; if (marks) { var k = A.today(), d = SD.day(k).g || {}; p.date = k; p.done = {}; goals().forEach(function (g) { if (g.lk) p.done[g.lk] = !!d[g.id]; }); } return p; }
  async function open(lk) { await A.get('a:lk', {}); return AW.openPlug(ID, STORE, param(known(lk) ? lk : '', sup('done'))); }
  async function push() { if (!sup('done')) return A.toast(WAIT); return AW.openPlug(ID, STORE, param('', true)); }
  function title(lk, k) { return ((A.peek('a:lk') || {})[k] || {})[lk] || ''; }
  // הכפתורים בעמוד הלימוד היומי: מה שפועל, ומה שמוכן ומחכה
  function html() {
    return '<div class="lk-b" id="dl-lk"><p class="f-src"><button type="button" class="a-btn" data-lk="open">פתיחת ״לשקוד״</button> ' + NEXT.map(function (x) { var on = sup(x[0]); return on && x[0] !== 'done' ? '<span class="ap-ok">' + x[1] + ': פועל</span>' : '<button type="button" class="a-btn" data-lk="' + x[0] + '"' + (on ? '' : ' disabled') + ' title="' + A.esc(on ? x[2] : WAIT) + '">' + x[1] + '</button>'; }).join(' ') + '</p>' +
      (NEXT.every(function (x) { return sup(x[0]); }) ? '' : '<p class="muted">הכפתורים האפורים: ' + WAIT + '. הם יידלקו מעצמם. פתיחה של לימוד מסוים פועלת מ״לשקוד״ ' + FROM + '.</p>') + '</div>';
  }
  async function click(e) { var b = e.target.closest('[data-lk]'); if (!b) return false; if (b.dataset.lk === 'open') await open(''); else if (b.dataset.lk === 'done') await push(); return true; }
  // מה שלשקוד מסר בפתיחה. מקבלים רק תאריך תקין, לימודים מוכרים וערכי כן/לא
  async function take(p) {
    if (!p || p.v !== 1) return 0; var l = (await A.get('a:lk', {})) || {};
    if (Array.isArray(p.sup)) { l.sup = p.sup.filter(function (f) { return /^(?:done|back|title)$/.test(f); }); await A.set('a:lk', l); }
    if (!/^\d{4}-\d\d-\d\d$/.test(p.date) || isNaN(A.num(p.date)) || p.date > A.today()) return 0; var c = await A.get('a:conf', {}), gs = c.goals = c.goals || [], D = p.done || {}, T = p.title || {}, n = 0;
    var miss = Object.keys(D).filter(function (s) { return known(s) && D[s] === true && !gs.some(function (g) { return g.lk === s; }); });
    if (miss.length && await A.confirm('סימונים מלשקוד', 'להוסיף ללימוד היומי באברך: ' + miss.map(name).join(', ') + '?')) { miss.forEach(function (s) { var g = gs.filter(function (q) { return !q.lk && guess(q.text) === s; })[0]; if (g) g.lk = s; else gs.push({ id: A.uid('g'), text: name(s), lk: s }); }); await A.set('a:conf', c); }
    await SD.load([p.date]); await SD.edit(p.date, function (o) { o.g = o.g || {}; gs.forEach(function (g) { if (!g.lk || typeof D[g.lk] !== 'boolean') return; if (!!o.g[g.id] !== D[g.lk]) n++; if (D[g.lk]) o.g[g.id] = 1; else delete o.g[g.id]; }); });
    var t = {}; Object.keys(T).forEach(function (s) { if (known(s) && typeof T[s] === 'string') t[s] = T[s].slice(0, 80); }); if (Object.keys(t).length) { l[p.date] = t; Object.keys(l).filter(function (k) { return k !== 'sup'; }).sort().slice(0, -30).forEach(function (k) { delete l[k]; }); await A.set('a:lk', l); }
    A.toast(n ? n + ' סימונים התעדכנו מלשקוד' : 'הסימונים כבר מעודכנים', 'ok'); return n;
  }
  return { open: open, opts: opts, guess: guess, title: title, take: take, param: param, html: html, click: click, name: name, known: known, GO: GO, WAIT: WAIT, FROM: FROM };
})();
