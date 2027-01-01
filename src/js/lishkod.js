/* אברך — חיבור לתוסף ״לשקוד״ (app.lishkod.otzaria), לפי מה שסוכם עם המפתח, דוד.
   0.9.73: פתיחת לימוד לפי open, בלי תאריך. מהגרסה שאחריה: סימונים לשני הכיוונים ושמות הלימודים (done, back, title), בכפתור ״עדכון באברך״ שם.
   הזיהוי: plugin.listInstalled מוסר את הגרסה המותקנת, ו-sup שבקריאה של ״לשקוד״ קובע מה היא באמת תומכת.
   עוברים רק סימונים, ולא ביטולים. התאריך: היום של הלימוד היומי (day), לפי ״מעבר יום״ שבלוח השנה של אוצריא; מתקבל גם תאריך של מחר.
   goals[].lk = מזהה הלימוד בלשקוד. a:lk = { sup: [..], 'YYYY-MM-DD': { <לימוד>: כותרת } }. conf.lkDay: 'otz' | 'own' | ריק = לפי אוצריא כשיש לימוד מחובר */
'use strict';

var LK = (function () {
  var ID = 'app.lishkod.otzaria', STORE = '6acd7058b9775d9e1a5ce96d', FROM = '0.9.73', V = null, Z = null;
  var S = [['daf', 'דף יומי'], ['yerushalmi', 'ירושלמי יומי'], ['mishnah', 'משנה יומית'], ['rambam', 'רמב״ם יומי'], ['halacha', 'הלכה יומית'], ['shmiras', 'שמירת הלשון'], ['tanakh', 'נ״ך יומי'], ['parasha', 'פרשת השבוע'], ['chok', 'חוק לישראל'], ['tehillim', 'תהלים יומי'], ['personal', 'תהלים אישי'], ['tanya', 'תניא יומי'], ['likumo', 'ליקוטי מוהר״ן'], ['likuha', 'ליקוטי הלכות']];
  // [תכונה, שם, הסבר]
  var NEXT = [['done', 'שליחת הסימונים ל״לשקוד״', 'מה שסומן כאן יסומן גם שם'], ['back', 'קבלת הסימונים מ״לשקוד״', 'מה שסומן שם יסומן גם כאן'], ['title', 'הצגת הלימוד של היום כאן', 'הדף או המשנה של היום, ליד הסימון']];
  var GO = { mishnah: 'משניות', rambam: 'רמב״ם', tehillim: 'תהלים', personal: 'תהלים', tanya: 'תניא' };
  function known(s) { return S.some(function (x) { return x[0] === s; }); }
  function name(s) { return (S.filter(function (x) { return x[0] === s; })[0] || ['', ''])[1]; }
  function guess(t) { t = String(t || '').replace(/["״׳']/g, ''); var R = [['yerushalmi', /ירושלמי/], ['daf', /דף ה?יומי/], ['mishnah', /משנה|משניות/], ['rambam', /רמבם/], ['halacha', /הלכה יומית|הלכה/], ['shmiras', /שמירת הלשון|חפץ חיים/], ['tanakh', /נך|תנך/], ['chok', /חוק לישראל/], ['parasha', /פרש|שניים מקרא|שמות/], ['personal', /תה(?:י)?לים אישי/], ['tehillim', /תה(?:י)?לים/], ['tanya', /תניא/], ['likumo', /מוהרן/], ['likuha', /ליקוטי הלכות/]]; var h = R.filter(function (r) { return r[1].test(t); })[0]; return h ? h[0] : ''; }
  function goals() { return (A.peek('a:conf') || {}).goals || []; }
  // ------------------------------------------------------------ הגרסה המותקנת. V: null לא ידוע, '' לא מותקנת
  function cmp(a, b) { a = String(a).split('.'); b = String(b).split('.'); for (var i = 0; i < 4; i++) { var d = (parseInt(a[i], 10) || 0) - (parseInt(b[i], 10) || 0); if (d) return d; } return 0; }
  async function check() { if (!A.has() || window.AVRECH_STANDALONE) return V; var r = await A.raw('plugin.listInstalled'); if (r.ok && Array.isArray(r.data)) { var p = r.data.filter(function (x) { return x.pluginId === ID; })[0]; V = p ? String(p.version || '') : ''; } return V; }
  function isNew() { return !!V && cmp(V, FROM) > 0; }
  function sup(f) { if (V === '') return false; var l = (A.peek('a:lk') || {}).sup; return l && l.length ? l.indexOf(f) >= 0 : isNew(); }
  function wait() { return V === '' ? '״לשקוד״ עדיין לא מותקנת. מתקינים אותה מהחנות של אוצריא' : 'עדיין לא הותקנה ״לשקוד״ החדשה' + (V ? '. מותקנת גרסה ' + V : '') + '. מעדכנים אותה בחנות של אוצריא'; }
  // ------------------------------------------------------------ היום של הלימוד היומי, לפי ״מעבר יום״ של אוצריא
  function byOtz() { var c = A.peek('a:conf') || {}; return c.lkDay ? c.lkDay === 'otz' : c.dayBy === 'otz' || goals().some(function (g) { return g.lk; }); }
  function clock(tz) { try { var o = {}; new Intl.DateTimeFormat('en-CA', { timeZone: tz || undefined, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; }); return { k: o.year + '-' + o.month + '-' + o.day, m: +o.hour * 60 + +o.minute }; } catch (e) { return { k: A.keyOf(new Date()), m: A.nowMin() }; } }
  function mins(s) { var m = String(s || '').match(/(\d{1,2}):(\d\d)/); return m ? +m[1] * 60 + +m[2] : null; }
  async function sync() {
    if (!byOtz() || !A.has() || window.AVRECH_STANDALONE) return; var s = await A.raw('settings.getMany', { keys: ['key-calendar-day-transition', 'key-selected-city'] }); if (!s.ok) { Z = null; return; }
    var how = (s.data || {})['key-calendar-day-transition'] || 'sunset', city = (s.data || {})['key-selected-city'] || '', tz = ''; if (city) { var l = await A.raw('calendar.getCities'), c = l.ok && Array.isArray(l.data) && l.data.filter(function (x) { return x.name === city; })[0]; tz = (c && c.timezone) || ''; }
    var n = clock(tz); if (how === 'midnight') { Z = { k: n.k, at: 1440, tz: tz, how: how }; return; }
    var t = await A.raw('calendar.getDailyTimes', city ? { date: n.k, city: city } : { date: n.k }), d = (t.ok && t.data) || {}, m = how === 'tzais' ? mins(d.tzeitGeonim8point5 || d.tzet) : mins(d.sunset); if (how === 'rabbeinuTam' && m != null) m += 72; Z = m == null ? null : { k: n.k, at: m, tz: tz, how: how };
  }
  function day() { if (!Z || !byOtz()) return A.today(); var n = clock(Z.tz); return n.m >= Z.at ? A.add(n.k, 1) : n.k; }
  function dayText() { return byOtz() && Z ? 'היום בלימוד היומי מתחלף לפי ״מעבר יום״ של אוצריא: ' + ({ midnight: 'חצות', tzais: 'צאת הכוכבים', rabbeinuTam: 'רבנו תם' }[Z.how] || 'שקיעה') + '. אפשר לשנות בהגדרות.' : ''; }
  function opts(v) { return '<option value="">בלי חיבור</option>' + S.map(function (x) { return '<option value="' + x[0] + '"' + (v === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join(''); }
  // בלי date: ״לשקוד״ פותחת את היום הנוכחי שלה
  function param(open, marks) { var p = { v: 1, from: 'com.otzaria.kollel-tracker' }; if (open) p.open = open; p.ver = A.VERSION; if (marks) { var k = day(), d = SD.day(k).g || {}; p.date = k; p.done = {}; goals().forEach(function (g) { if (g.lk && d[g.id]) p.done[g.lk] = true; }); } return p; }
  async function open(lk) { await A.get('a:lk', {}); await check(); await sync(); await SD.load([day()]); return AW.openPlug(ID, STORE, param(known(lk) ? lk : '', sup('done'))); }
  async function push(f) { await A.get('a:lk', {}); await check(); await sync(); await SD.load([day()]); if (!sup(f)) return A.toast(wait(), 'error'); if (f !== 'done') A.toast('ב״לשקוד״ לוחצים על ״עדכון באברך״', ''); return AW.openPlug(ID, STORE, param('', true)); }
  function title(lk, k) { return ((A.peek('a:lk') || {})[k] || {})[lk] || ''; }
  // הכפתורים בעמוד הלימוד היומי: מה שפועל, ומה שמוכן ומחכה
  function html() {
    var ok = NEXT.every(function (x) { return sup(x[0]); }); return '<div class="lk-b" id="dl-lk"><p class="f-src"><button type="button" class="a-btn" data-lk="open">פתיחת ״לשקוד״</button> ' + NEXT.slice(0, 2).map(function (x) { return '<button type="button" class="a-btn' + (sup(x[0]) ? '' : ' is-wait') + '" data-lk="' + x[0] + '" title="' + A.esc(sup(x[0]) ? x[2] : wait()) + '">' + x[1] + '</button>'; }).join(' ') + ' <button type="button" class="a-btn" data-lk="pull">הוספת לימודים מ״לשקוד״</button></p><p class="muted">' + (ok ? 'מה שסומן כאן עובר ל״לשקוד״ בפתיחה שלה. כדי להביא משם סימונים ואת שם הלימוד, לוחצים ב״לשקוד״ על ״עדכון באברך״.' : A.esc(wait()) + '.') + (dayText() ? '<br>' + dayText() : '') + '</p></div>';
  }
  async function click(e) { var b = e.target.closest('[data-lk]'); if (!b) return false; if (b.dataset.lk === 'pull') await pullAll(); else if (b.dataset.lk === 'open') await open(''); else await push(b.dataset.lk); return true; }
  // הלימודים שמופיעים ב״לשקוד״ ועדיין אינם כאן, לפי מה שהיא מסרה עד היום
  async function pullAll() { var l = (await A.get('a:lk', {})) || {}, c = await A.get('a:conf', {}), gs = c.goals = c.goals || [], seen = {}; Object.keys(l).forEach(function (k) { if (k !== 'sup') Object.keys(l[k] || {}).forEach(function (s) { if (known(s)) seen[s] = 1; }); }); var L = S.filter(function (x) { return !gs.some(function (g) { return g.lk === x[0]; }); }); if (!L.length) return A.toast('כל הלימודים של ״לשקוד״ כבר נמצאים כאן', '');
    var r = await A.dialog('לימודים מ״לשקוד״', '<p>מסמנים מה להביא ללימוד היומי כאן. הסימונים יעברו בין שני התוספים.</p><div class="chips">' + L.map(function (x) { return '<label class="chip"><input type="checkbox" data-lp="' + x[0] + '"' + (seen[x[0]] ? ' checked' : '') + '>' + x[1] + '</label>'; }).join('') + '</div>' + (Object.keys(seen).length ? '<p class="muted">מסומנים הלימודים ש״לשקוד״ כבר מסרה.</p>' : ''), [['ביטול', ''], ['הוספה', 'ok']]); if (r.v !== 'ok') return; r.box.querySelectorAll('[data-lp]:checked').forEach(function (i) { var s = i.dataset.lp, g = gs.filter(function (q) { return !q.lk && guess(q.text) === s; })[0]; if (g) g.lk = s; else gs.push({ id: A.uid('g'), text: name(s), lk: s, since: A.today() }); }); await A.set('a:conf', c); A.refresh(); }
  // הלימוד שנקבע כאן. ״לשקוד״ צריכה להכיר את plan (sup); עד אז הקביעות נשמרת רק כאן
  async function sendPlan(g) { await A.get('a:lk', {}); await check(); await DY.load([g]); if (!sup('plan')) return A.toast('הגרסה הזאת של ״לשקוד״ עדיין לא מקבלת תוכניות מתוספים אחרים. בינתיים עוברים הסימונים', ''); var p = param('', true), t = day(); p.plan = [{ id: g.id, name: g.text, book: g.bk && !BF.is(g.bk.b) ? g.bk.b : '', days: A.range(t, A.add(t, 365)).map(function (k) { var e = g.bk && g.bk.sch && DV.entry(g, k); return e ? [k, e[3], e[1]] : null; }).filter(Boolean) }]; return AW.openPlug(ID, STORE, p); }
  // מה שלשקוד מסר בפתיחה. מקבלים רק תאריך תקין, לימודים מוכרים וערכי כן/לא
  async function take(p) {
    if (!p || p.v !== 1) return 0; var l = (await A.get('a:lk', {})) || {};
    if (Array.isArray(p.sup)) { l.sup = p.sup.filter(function (f) { return /^(?:done|back|title|plan)$/.test(f); }); await A.set('a:lk', l); }
    if (!/^\d{4}-\d\d-\d\d$/.test(p.date) || isNaN(A.num(p.date)) || p.date > A.add(A.keyOf(new Date()), 1)) { A.toast('התאריך ש״לשקוד״ שלחה אינו מתאים, והסימונים לא נקלטו', 'error'); return 0; } var c = await A.get('a:conf', {}), gs = c.goals = c.goals || [], D = p.done || {}, T = p.title || {}, n = 0;
    var miss = Object.keys(D).filter(function (s) { return known(s) && D[s] === true && !gs.some(function (g) { return g.lk === s; }); });
    if (miss.length && await A.confirm('סימונים מלשקוד', 'להוסיף ללימוד היומי באברך: ' + miss.map(name).join(', ') + '?')) { miss.forEach(function (s) { var g = gs.filter(function (q) { return !q.lk && guess(q.text) === s; })[0]; if (g) g.lk = s; else gs.push({ id: A.uid('g'), text: name(s), lk: s }); }); await A.set('a:conf', c); }
    await SD.load([p.date]); await SD.edit(p.date, function (o) { o.g = o.g || {}; gs.forEach(function (g) { if (!g.lk || D[g.lk] !== true || o.g[g.id]) return; n++; o.g[g.id] = 1; }); });
    var t = {}; Object.keys(T).forEach(function (s) { if (known(s) && typeof T[s] === 'string') t[s] = T[s].slice(0, 80); }); if (Object.keys(t).length) { l[p.date] = t; Object.keys(l).filter(function (k) { return k !== 'sup'; }).sort().slice(0, -30).forEach(function (k) { delete l[k]; }); await A.set('a:lk', l); }
    A.toast(n ? n + ' סימונים התעדכנו מלשקוד' : 'הסימונים כבר מעודכנים', 'ok'); return n;
  }
  return { pullAll: pullAll, sendPlan: sendPlan, open: open, opts: opts, guess: guess, title: title, take: take, param: param, html: html, click: click, name: name, known: known, GO: GO, wait: wait, check: check, sync: sync, day: day, sup: sup, FROM: FROM };
})();
