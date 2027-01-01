/* אברך — ליבה: גישה לאוצריא, אחסון, תאריכים, עזרי תצוגה וניווט בין עמודים.
   נכתב מחדש ב-0.1.0 (Hadabadra; הקוד נכתב בידי Claude). אין כאן קוד מתוסף אחר.

   אחסון (באחסון התוסף של אוצריא; בקובץ העצמאי — localStorage):
     a:conf            הגדרות: סדרים, קטגוריות, יעדים, סימונים, אשף
     a:d:YYYY-MM       ימים: { 'YYYY-MM-DD': { s:{<סדר>:{in,out,abs,why,note,tanad,list,min}}, musar:{am,pm}, mk:{<סימון>:1}, mt:{<סימון>:שעה}, w:{<סדר>|'*':מה למדתי}, wr:{<סדר>|'*':[הפניות לספרים ולקבצים]}, ex:[{n,t,m,c,sid}], g:{<יעד>:1}, note } }
     a:sl:YYYY-MM      בואו חשבון — סימוני שעות { 'YYYY-MM-DD': { '<דקה>': '<קטגוריה>' } }
     a:frames          מסגרות (כולל, חבורה, סדר ג׳…)
     a:me              פרטים אישיים (רק במחשב הזה)
     a:run             טיימר פעיל   a:tl:YYYY-MM  מדידות טיימר
     a:events          אירועים, מבחנים ותזכורות   a:tasks  משימות   a:plan  תכנון לימוד   a:money  הכנסות והוצאות
     a:tef             זמני התפילות שלי   a:kab  קבלות   a:rec  הקלטות ותמלולים של חברותות   a:up  הערות ורשימות בעמודים אישיים
     a:lines  קווי שיעורים   x:cont  אנשי קשר (לא נכנס לגיבוי)
     x:diag  אבחון (dg.js)   x:mny  זמני תפילות מקובץ   x:fold  חלוניות מצומצמות   x:cl  משך ומענה של שיחות
     a:foc  לימוד בשקיעות (s: הסיכום, ref: המקום בספר)   x:memhere  המקום הפתוח בקורא כבר נלמד   x:cont.nts  הערות משיחות, לפי מספר
     a:ch:<id>  חידוש, a:shp  פרופיל השיתוף (cd.js)   f:<id>  קובץ מצורף לחידוש   x:sh  מצב השיתוף (share.js)
     a:us:YYYY-MM      מה היה פתוח באוצריא (usage.js)   a:prog  תוכנית לימודים (prog.js)   a:shul  בתי כנסת (shul.js)   a:bf, bf:<id>  ספרים מקובץ (bookfile.js)
     a:kol             כוללים שהמשתמש שמר   a:ask  כניסה שנרשמה לבד ומחכה לאישור   b:YYYY-MM-DD  גיבויים   b:undo  לפני שחזור או איפוס */
'use strict';

var A = (function () {
  var VERSION = '0.32.0';
  var cache = {}, hooks = [];
  var pages = {}, order = [], cur = null, curOpts = {};

  // ------------------------------------------------------------ אוצריא
  function has() { return typeof window.Otzaria !== 'undefined' && Otzaria && typeof Otzaria.call === 'function'; }
  // הודעות שאוצריא מציגה (לא בדף עצמו) — בשפת הממשק
  function tr(m, p) { if (!window.AV_T || !p || !/^(?:ui|notifications)\./.test(m)) return p; var o = Object.assign({}, p); ['message', 'title', 'body', 'content', 'subtitle', 'confirmText', 'cancelText'].forEach(function (k) { if (typeof o[k] === 'string') o[k] = window.AV_T(o[k]); }); return o; }
  async function call(m, p) {
    if (!has()) return null; if (/^(?:plugin\.open|reader\.open|navigation\.|app\.open|fs\.pick)/.test(m)) leave();
    try { var r = await Otzaria.call(m, tr(m, p) || {}); return r && r.data !== undefined ? r.data : r; } catch (e) { return null; }
  }
  function on(ev, f) { try { if (has() && Otzaria.on) Otzaria.on(ev, f); } catch (e) {} }

  // יציאה למסך אחר של אוצריא: היא משהה את הדף של התוסף, וזו אינה תקיעה (#279)
  var left = 0; function leave() { left = Date.now(); }
  // כמו call, אבל עם סיבת הכישלון: { ok, data, error }
  async function raw(m, p) {
    if (!has()) return { ok: false, error: 'standalone' }; if (/^(?:plugin\.open|reader\.open|navigation\.|app\.open|fs\.pick)/.test(m)) leave();
    try { var r = await Otzaria.call(m, tr(m, p) || {}); if (r && r.success === false) return { ok: false, error: String((r.error && (r.error.message || r.error.code)) || r.error || '') }; return { ok: true, data: r && r.data !== undefined ? r.data : r }; } catch (e) { return { ok: false, error: String((e && e.message) || e) }; }
  }

  // ------------------------------------------------------------ אחסון
  async function get(k, dflt) {
    if (k in cache) return cache[k];
    var r = await rd(k), v = r.ok ? r.data : null, d = function () { return dflt === undefined ? null : JSON.parse(JSON.stringify(dflt)); }; if (k in cache) return cache[k];
    if (!r.ok) { bad[k] = 1; return d(); } delete bad[k];
    if (v == null) v = d();
    cache[k] = v; return v;
  }
  // כישלון בקריאה אינו ״אין נתונים״: מנסים שוב, ולא שומרים ערך ריק על מה שכבר רשום (#290)
  var bad = {}, warned = 0;
  async function rd(k) { if (!has()) return { ok: true, data: null }; var r; for (var i = 0; i < 4; i++) { r = await raw('storage.get', { key: k }); if (r.ok) return { ok: true, data: r.data && r.data.success === true && !('data' in r.data) ? null : r.data }; await new Promise(function (z) { setTimeout(z, 150 * (i + 1)); }); } return r; }
  async function safe(k) { if (!bad[k]) return true; var r = await rd(k); if (r.ok && r.data == null) { delete bad[k]; return true; } if (Date.now() - warned > 60000) { warned = Date.now(); toast('אוצריא לא מסרה את הנתונים השמורים, ולכן השינוי לא נשמר, כדי לא לדרוס אותם. סוגרים את הלשונית של אברך ופותחים שוב', 'error'); } return false; }
  function peek(k) { return cache[k]; }
  async function set(k, v) { if (!(await safe(k))) return v; cache[k] = v; await call('storage.set', { key: k, value: v }); hooks.forEach(function (f) { f(k); }); return v; }
  function onSet(f) { hooks.push(f); }
  // מופע הרקע כותב לאותו אחסון — בחזרה ללשונית קוראים הכול מחדש
  function fresh() { cache = {}; }
  async function del(k) { delete cache[k]; await call('storage.remove', { key: k }); }
  async function keys() { return (await call('storage.list', {})) || []; }

  // ------------------------------------------------------------ תאריכים
  // מפתח יום = 'YYYY-MM-DD' לועזי. מספור ימים מוחלט = ימים מ-1970 (UTC), כך שאין בעיות שעון קיץ.
  function pad(n) { return String(n).padStart(2, '0'); }
  function keyOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  // dayStartM — הדקה שבה מתחלף היום (0 עד 720). dayStart, בשעות, נשאר מהגרסאות הקודמות.
  // dayBy: 'otz' — לפי ״מעבר יום״ של אוצריא (LK.day). הרישום של סדר לילה שעובר את חצות נשאר ביום שבו התחיל
  function night(c) { return (c.sedarim || []).reduce(function (m, s) { var a = toMin(s.from), b = toMin(s.to); return s.kind !== 'gone' && a != null && b != null && b < a && b <= 720 ? Math.max(m, b) : m; }, 0); }
  function dayStart() { var c = cache['a:conf'] || {}; if (c.dayBy === 'otz') return night(c); return c.dayStartM != null ? c.dayStartM : (c.dayStart || 0) * 60; }
  function today() { var d = new Date(); if (d.getHours() * 60 + d.getMinutes() < dayStart()) d.setDate(d.getDate() - 1); return keyOf(d); }
  // היום העברי, כשנבחר ״לפי אוצריא״: אחרי מעבר היום זהו כבר היום הבא. לקבלות, לחשבון הנפש, ללימוד היומי ולתאריך שבראש המסך
  function hday() { return (cache['a:conf'] || {}).dayBy === 'otz' && window.LK ? LK.day() : today(); }
  function num(k) { var p = k.split('-'); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5); }
  function fromNum(n) { var d = new Date(n * 864e5); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function add(k, n) { return fromNum(num(k) + n); }
  function range(a, b) { var o = []; for (var x = num(a), y = num(b); x <= y && o.length < 1200; x++) o.push(fromNum(x)); return o; }
  function wd(k) { return new Date(num(k) * 864e5).getUTCDay(); }
  var DOW = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  var DOWS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
  var GM = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
  var HF = null, hc = {};
  function hebParts(k) {
    if (hc[k]) return hc[k];
    try {
      HF = HF || new Intl.DateTimeFormat('he-u-ca-hebrew-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
      var o = {}; HF.formatToParts(new Date(num(k) * 864e5 + 432e5)).forEach(function (p) { o[p.type] = p.value; });
      return (hc[k] = { d: +o.day, m: o.month, y: +o.year });
    } catch (e) { return (hc[k] = { d: 0, m: '', y: 0 }); }
  }
  function gem(n) {
    n = +n; if (!n) return '';
    var out = '', T = [[400, 'ת'], [300, 'ש'], [200, 'ר'], [100, 'ק'], [90, 'צ'], [80, 'פ'], [70, 'ע'], [60, 'ס'], [50, 'נ'], [40, 'מ'], [30, 'ל'], [20, 'כ'], [10, 'י'], [9, 'ט'], [8, 'ח'], [7, 'ז'], [6, 'ו'], [5, 'ה'], [4, 'ד'], [3, 'ג'], [2, 'ב'], [1, 'א']];
    n = n % 1000;
    T.forEach(function (t) { while (n >= t[0]) { if (n === 15 || n === 16) { out += n === 15 ? 'טו' : 'טז'; n = 0; break; } out += t[1]; n -= t[0]; } });
    return out.length > 1 ? out.slice(0, -1) + '״' + out.slice(-1) : out + '׳';
  }
  function heb(k, withYear) { var h = hebParts(k); return gem(h.d) + ' ' + h.m + (withYear ? ' ' + gem(h.y) : ''); }
  function greg(k) { var p = k.split('-'); return (+p[2]) + '/' + (+p[1]) + '/' + p[0]; }
  function dayTitle(k) { return 'יום ' + DOW[wd(k)] + ', ' + heb(k, true) + ' (' + greg(k) + ')'; }
  // חודש לתצוגה: עברי (ברירת מחדל) או לועזי. מחזיר { keys, label, prev, next }
  function month(k, kind) {
    if (kind === 'greg') {
      var p = k.split('-'), first = p[0] + '-' + p[1] + '-01', last = add(fromNum(num(first) + 32).slice(0, 8) + '01', -1);
      return { keys: range(first, last), label: GM[+p[1] - 1] + ' ' + p[0], prev: add(first, -1), next: add(last, 1) };
    }
    var h = hebParts(k), a = k, b = k;
    while (hebParts(add(a, -1)).m === h.m && hebParts(add(a, -1)).y === h.y) a = add(a, -1);
    while (hebParts(add(b, 1)).m === h.m && hebParts(add(b, 1)).y === h.y) b = add(b, 1);
    return { keys: range(a, b), label: h.m + ' ' + gem(h.y), prev: add(a, -1), next: add(b, 1) };
  }
  function ym(k) { return k.slice(0, 7); }
  function yms(keysArr) { var o = []; keysArr.forEach(function (k) { if (o.indexOf(ym(k)) < 0) o.push(ym(k)); }); return o; }

  // ------------------------------------------------------------ זמן
  function toMin(t) { var m = String(t || '').match(/^(\d{1,2})[:.](\d{2})$/); return m ? (+m[1]) * 60 + (+m[2]) : null; }
  function hhmm(m) { m = ((Math.round(m) % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function dur(m) { m = Math.max(0, Math.round(m || 0)); return Math.floor(m / 60) + ':' + pad(m % 60); }
  function nowMin() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  // אורך קטע שעות — גם כשהוא עובר את חצות
  function span(s, e) { s = toMin(s); e = toMin(e); if (s == null || e == null) return 0; return e >= s ? e - s : e + 1440 - s; }

  // ------------------------------------------------------------ תצוגה
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function uid(p) { return (p || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  function toast(msg, kind) {
    if (has()) { call(kind === 'error' ? 'ui.showError' : kind === 'ok' ? 'ui.showSuccess' : 'ui.showMessage', { message: msg }); return; }
    document.querySelectorAll('.a-toast').forEach(function (x) { x.remove(); }); var t = document.createElement('div'); t.className = 'a-toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3500);
  }
  // חלונית: כפתורים [[טקסט, ערך], ...]. מחזירה Promise עם הערך והחלונית.
  function dialog(title, body, buttons, onOpen, side) {
    return new Promise(function (res) {
      var bg = document.createElement('div'); bg.className = 'a-dlg-bg' + (side ? ' is-side' : '');
      bg.innerHTML = '<div class="a-dlg" role="dialog" aria-modal="true"><div class="a-dlg-h"><b>' + esc(title) + '</b><button type="button" class="a-x" data-v="" aria-label="סגירה">' + (window.IC ? IC('x') : '✕') + '</button></div>' +
        '<div class="a-dlg-b">' + body + '</div><div class="a-dlg-f">' + (buttons || [['סגירה', '']]).map(function (b, i) { return '<button type="button" class="a-btn' + (i === (buttons || []).length - 1 && buttons.length > 1 ? ' is-pri' : '') + '" data-v="' + esc(b[1]) + '">' + esc(b[0]) + '</button>'; }).join('') + '</div></div>';
      document.body.appendChild(bg);
      var box = bg.querySelector('.a-dlg');
      bg.addEventListener('click', function (e) { var b = e.target.closest('[data-v]'); if (!b && e.target !== bg) return; var v = b ? b.dataset.v : ''; bg.remove(); res({ v: v, box: box }); });
      bg.addEventListener('keydown', function (e) { if (e.key === 'Escape') { bg.remove(); res({ v: '', box: box }); } });
      if (onOpen) onOpen(box);
      var f = box.querySelector('input,select,textarea,button.is-pri'); if (f) f.focus();
    });
  }
  async function copy(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
    var x = document.createElement('textarea'); x.value = t; document.body.appendChild(x); x.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} x.remove(); return ok;
  }
  async function confirmBox(title, text) { var r = await dialog(title, '<p>' + esc(text) + '</p>', [['ביטול', ''], ['אישור', 'ok']]); return r.v === 'ok'; }
  function download(name, text, type) {
    var b = new Blob([text], { type: type || 'text/plain;charset=utf-8' }), u = URL.createObjectURL(b), a = document.createElement('a');
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 1500);
  }
  // קישור של קובץ להורדה: ישר לתיקיית ההורדות, דרך ״אחת שאלתי״ (dl.js). plain: תמיד בדפדפן
  function openUrl(u, plain) { if (!plain && window.DL && DL.take(u)) return; if (has()) call('app.openUrl', { url: u }); else window.open(u, '_blank', 'noopener'); }
  function cleanName(s) { return String(s).replace(/[\\/:*?"<>|]/g, '-'); }

  // ------------------------------------------------------------ עמודים
  // page: { id, title, render(el, opts), set?: [קבוצות הגדרות לחלונית ⚙], exp?: [חלקים מסומנים ביצוא], hidden? }
  var ORDER = ['home', 'hesbon', 'ol', 'sedarim', 'done', 'kab', 'tef', 'chav', 'phone', 'lessons', 'focus', 'mem', 'share', 'goals', 'plan', 'prog', 'duty', 'tasks', 'frames', 'kolel', 'money', 'graphs', 'related', 'settings', 'about'];
  // עמודים שאוחדו ב-0.8.0: השם הישן מוביל לעמוד המשותף
  var ALIAS = { events: 'tasks', daily: 'plan' };
  function real(id) { return ALIAS[id] || id; }
  // עמוד שמורכב מכמה חלקים; כל חלק מצויר באלמנט משלו עם המאזינים שלו
  function combo(id, parts) { return async function (el, o) { el.innerHTML = '<div class="a-head"><h2>' + esc(titleOf(id)) + '</h2></div>'; for (var i = 0; i < parts.length; i++) { var d = document.createElement('div'); d.className = 'a-sub'; await parts[i](d, o); el.appendChild(d); } }; }
  function page(p) { pages[p.id] = p; if (!p.hidden && order.indexOf(p.id) < 0) { order.push(p.id); order.sort(function (a, b) { return pos(a) - pos(b); }); } }
  function pos(i) { var n = ORDER.indexOf(i); return n < 0 ? ORDER.indexOf('goals') - .5 : n; }
  // הסדר שהמשתמש קבע (conf.ord). עמוד חדש שלא היה ברשימה נשאר אחרי העמוד שלפניו
  function arrange() {
    var o = (cache['a:conf'] || {}).ord, base = order.slice().sort(function (a, b) { return pos(a) - pos(b); }); if (o && o.length) { var l = o.filter(function (i) { return base.indexOf(i) >= 0; }); base.forEach(function (i, n) { if (l.indexOf(i) < 0) l.splice(n ? l.indexOf(base[n - 1]) + 1 : 0, 0, i); }); base = l; }
    order.length = 0; base.forEach(function (i) { order.push(i); });
  }
  // כל ציור — אל אלמנט חדש שמחליף את הקודם: בלי מאזינים שנשארים מעמוד אחר ובלי קפיצה לראש העמוד ברענון
  async function go(id, opts, keep) {
    id = real(id); if (!pages[id]) id = order[0];
    cur = id; curOpts = opts || {};
    document.querySelectorAll('[data-go]').forEach(function (b) { b.classList.toggle('is-on', b.dataset.go === id); });
    var old = $('main'), el = document.createElement('main'), y = keep ? window.scrollY : 0; el.className = 'a-main'; el.id = 'main';
    try { await pages[id].render(el, curOpts); } catch (e) { if (window.ER) ER.log(e, titleOf(id)); else console.error(e); el.innerHTML = '<div class="a-card">העמוד הזה לא נטען. מה שרשמתם נשמר. אפשר לעבור לעמוד אחר, או לשלוח דיווח בהודעה שלמטה.</div>'; }
    if (cur !== id) return;
    pageTools(el, pages[id]); if (window.LY) try { await LY.apply(el, id); } catch (e) { ER.log(e, titleOf(id)); } if (window.FO) try { await FO.apply(el, id); } catch (e) { ER.log(e, titleOf(id)); } if (window.ER) ER.guard(el); if (cur !== id) return;
    ($('main') || old).replaceWith(el); window.scrollTo(0, y);
    if (curOpts.focus) setTimeout(function () { mark(curOpts.focus); }, 30);
    document.dispatchEvent(new CustomEvent('a:page', { detail: id }));
  }
  // ״⬇ יצוא״ ו״⚙״ בראש כל עמוד
  function pageTools(el, p) {
    var h = el.querySelector('.a-head'); if (!h || (!p.exp && !p.set)) return;
    var t = h.querySelector('.a-tools'); if (!t) { t = document.createElement('div'); t.className = 'a-tools'; h.appendChild(t); }
    function add(txt, title, f) { var b = document.createElement('button'); b.type = 'button'; b.className = 'a-btn'; b.innerHTML = txt; b.title = title; b.onclick = function (e) { e.stopPropagation(); f(); }; t.appendChild(b); return b; }
    if (p.exp) add(IC('exp') + 'יצוא', 'הדפסה, אקסל או קובץ', function () { window.EX && EX.open(p.exp); }).classList.add('pt-exp');
    if (p.set) add(IC('gear'), 'ההגדרות של העמוד הזה', function () { window.AW && AW.drawer(p); }).classList.add('pt-set');
  }
  // כל עמוד חוץ מההגדרות אפשר להסתיר מהתפריט או לשנות את שמו (a:conf.pg)
  function pgConf(id) { return ((cache['a:conf'] || {}).pg || {})[id] || {}; }
  function hidden(id) { return id !== 'settings' && (window.PC && PC.ONE ? PC.only(id) : !!pgConf(id).off); }
  function titleOf(id) { return pgConf(id).name || (pages[id] || {}).title || id; }
  function refresh() { return go(cur, Object.assign({}, curOpts, { focus: null }), true); }
  // מסמן ומביא לעין אלמנט — משמש את החיפוש
  function mark(sel) {
    var t = typeof sel === 'string' ? document.querySelector(sel) : sel; if (!t) return false;
    if (window.FO) FO.show(t); var d = t.closest('details'); if (d) d.open = true;
    t.scrollIntoView({ block: 'center', behavior: 'smooth' });
    t.classList.remove('a-flash'); void t.offsetWidth; t.classList.add('a-flash');
    var f = t.matches('input,select,textarea,button') ? t : t.querySelector('input,select,textarea,button'); if (f) try { f.focus({ preventScroll: true }); } catch (e) {}
    return true;
  }

  // מסך של אוצריא. מ-0.9.97 אוצריא מפעילה בעצמה קישור otzaria:// שהמשתמש לוחץ עליו בתוך תוסף, ולכן לא נוגעים בלחיצה כזאת ואין צורך ב״אחת שאלתי״.
  // מ-0.9.99 כלי נפתח גם בפקודה (navigation.goTo). פתיחה שאינה מתוך לחיצה על קישור: הפקודה, אחריה ״אחת שאלתי״ אם היא מחוברת, ואחריה קישור
  var osv = '', TOOL = /^open\/(calendar|shamor_zachor|notes|measurements|tikkun_korim|gematria|aramaic_dictionary|acronyms_dictionary|biographies)$/;
  function osNew(v) { var a = osv.split(/[.+-]/).map(Number), b = v.split('.').map(Number); for (var i = 0; i < 3; i++) if ((a[i] || 0) !== b[i]) return (a[i] || 0) > b[i]; return true; }
  async function os() { if (!osv) { var r = await raw('app.getInfo'); osv = String((r.ok && r.data && r.data.version) || ''); } return osv; }
  async function screen(path) {
    path = String(path || '').replace(/^otzaria:\/\//, ''); if (!has() || window.AVRECH_STANDALONE) { location.href = 'otzaria://' + path; return true; } await os();
    var t = path.match(TOOL); if (t && osNew('0.9.99') && (await raw('navigation.goTo', { target: 'tool', tool: t[1] })).ok) return true;
    var why = 'offline', nat = osNew('0.9.97'); if (window.EN && (!window.BR || BR.on()) && (!nat || EN.up())) try { await EN.ensure(); await EN.call('/app/otzaria', { path: path }, 15000); return true; } catch (e) { why = e.code || ''; }
    if (nat) { dialog('מסך של אוצריא', '<p><a class="a-btn is-pri" data-v="" href="otzaria://' + esc(path) + '">פתיחה באוצריא</a></p>', [['סגירה', '']], function (b) { var a = b.querySelector('a'); setTimeout(function () { a.focus(); }, 0); }); return true; }
    var to = /^open\/settings/.test(path) ? 'settings' : /^open\/library/.test(path) ? 'library' : /^open\/(?:history|bookmarks|search|detection)/.test(path) ? 'reading' : 'more', r = await raw('navigation.goTo', { target: to });
    toast(r.ok ? (to === 'more' ? 'נפתח אזור הכלים של אוצריא. משם בוחרים את הכלי. לפתיחה ישירה צריך לעדכן את אוצריא' : 'לפתיחה ישירה של המקום המדויק צריך לעדכן את אוצריא') : why === 'not_found' ? 'צריך לעדכן את ״אחת שאלתי״ לגרסה 1.0.20' : 'אוצריא לא פתחה את המסך. לפתיחה ישירה צריך לעדכן את אוצריא', r.ok ? '' : 'error'); return false;
  }
  if (typeof document !== 'undefined') document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href^="otzaria://open/"]'); if (!a || !has() || window.AVRECH_STANDALONE || e.isTrusted && osv && osNew('0.9.97')) return; e.preventDefault(); screen(a.getAttribute('href')); }, true);

  // קישורי ההורדה והקרדיט — בכל קובץ שיוצא מהתוסף, כקישורים לחיצים
  var REL = 'https://github.com/Hadabadra/Prayer-pointA/releases/download/kollel-latest/', REPO = 'https://github.com/Hadabadra/Prayer-pointA', IDEA = 'https://otzaria.org/plugins/6a99d30f45c872077744587e', STORE = 'https://otzaria.org/plugins/6b2a1d67e9e3c241d56ad703';
  var CREDIT = 'הופק בתוסף ״אברך״ · © כל הזכויות שמורות', LINKS = [['התוסף בחנות של אוצריא', STORE], ['הורדה מ־GitHub', REL + 'kollel.otzplugin'], ['קובץ עצמאי, בלי אוצריא', REL + 'kollel-standalone.html'], ['כל הגרסאות ב־GitHub', REPO + '/blob/%D7%9B%D7%95%D7%9C%D7%9C/docs/CHANGELOG.md']];
  function foot() { return CREDIT + '\n' + LINKS.map(function (l) { return l[0] + ': ' + l[1]; }).join('\n'); }
  function footHtml() { return '<p class="a-print-foot">' + esc(CREDIT) + ' · ' + LINKS.map(function (l) { return '<a href="' + l[1] + '" target="_blank" rel="noopener">' + esc(l[0]) + '</a>'; }).join(' · ') + '</p>'; }

  return {
    os: os, raw: raw, fresh: fresh, onSet: onSet, copy: copy, REL: REL, REPO: REPO, IDEA: IDEA, STORE: STORE, CREDIT: CREDIT, LINKS: LINKS, foot: foot, footHtml: footHtml,
    VERSION: VERSION, dayStart: dayStart, call: call, on: on, has: has, get: get, peek: peek, set: set, del: del, keys: keys, bad: function (k) { return !!bad[k]; },
    keyOf: keyOf, today: today, hday: hday, num: num, fromNum: fromNum, add: add, range: range, wd: wd, DOW: DOW, DOWS: DOWS,
    hebParts: hebParts, gem: gem, heb: heb, greg: greg, dayTitle: dayTitle, month: month, ym: ym, yms: yms,
    toMin: toMin, hhmm: hhmm, dur: dur, nowMin: nowMin, span: span, pad: pad,
    $: $, esc: esc, uid: uid, toast: toast, dialog: dialog, confirm: confirmBox, download: download, openUrl: openUrl, cleanName: cleanName,
    page: page, combo: combo, real: real, pages: pages, hidden: hidden, titleOf: titleOf, order: order, arrange: arrange, screen: screen, go: go, refresh: refresh, mark: mark,
    leave: leave, away: function () { return left; }, cur: function () { return cur; }
  };
})();
