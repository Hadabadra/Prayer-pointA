/* אברך — שמירת סדרים. נכתב מאפס ב-0.1.0 (הרעיון: התוסף ״שמירת סדרים״).
   סדר קבוע: שעות התחלה וסוף, ימים בשבוע, ״ממתי״; ביום — כניסה, יציאה, חיסור (וסיבה), הערה, תענ״ד.
   סדר גמיש: טווח שעות אפשרי, מינימום ומקסימום; ביום — רשימת קטעים {s,e} או כמות דקות.
   סימונים יומיים: מוסר בוקר/ערב, יעדים אישיים עם ✓, הערה ליום. */
'use strict';

var SD = (function () {
  function conf() { return A.peek('a:conf') || {}; }
  function list() { return conf().sedarim || []; }
  // תענ״ד לכל סדר: ברירת המחדל — סדר ג׳ וסדר גמיש כבויים
  function tanadOn(s) { var m = MK.byId('tanad'); return !!m && m.on && MK.inSeder(m, s); }
  // הסדרים לתצוגה: סינון לפי מסגרת, ומיון לפי סדר המסגרות
  function shown() {
    var fr = A.peek('a:frames') || [], pos = function (s) { var i = fr.findIndex(function (f) { return f.id === s.frame; }); return i < 0 ? 99 : i; }, l = list().slice();
    if (V().sids) l = l.filter(function (s) { return V().sids.indexOf(s.id) >= 0; });
    if (frameF) l = l.filter(function (s) { return s.frame === frameF; });
    if (conf().sdSort === 'frame') l = l.map(function (s, i) { return [pos(s), i, s]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; });
    return l;
  }
  function shownOn(k) { var a = on(k); return shown().filter(function (s) { return a.indexOf(s) >= 0; }); }
  function byId(id) { return list().filter(function (s) { return s.id === id; })[0]; }
  // ממתי מתחיל הדיווח (a:conf.start): sd — שמירת סדרים, ol — מקבלי עול תורה. מה שלפני התאריך נשמר, אבל לא נספר
  function start(id) { return (conf().start || {})[id] || ''; }
  // הסדרים של יום מסוים: לפי ימי השבוע ו״ממתי״ / ״עד מתי״
  // חג נחשב שבת, ערב חג כשישי, ובבין הזמנים אין סדרים (moed.js). סדר שכבר נרשם בו משהו מוצג ונספר תמיד. all — גם סדרים שבטלו בגלל המועד
  function has(r) { return !!(r && (r.in || r.out || r.abs || r.min || r.open || (r.list || []).length || (r.more || []).length)); }
  function on(k, all) {
    if (k < start('sd')) return []; var nw = A.wd(k), w = all ? nw : HD.wd(k), off = all ? '' : HD.off(k);
    return list().filter(function (s) {
      if ((s.since && k < s.since) || (s.until && k > s.until)) return false; var r = rec(k, s.id), d = function (x) { return !s.days || !s.days.length || s.days.indexOf(x) >= 0; };
      if (r.x && has(r)) return true; if ((altOf(s, k) || {}).off) return false; if (d(nw) && has(r)) return true;
      return !(off === 'hd' || (off && !s.bz)) && d(w);
    });
  }
  // שעות שונות בתקופה מסוימת (בין הזמנים, אלול, שבוע של שמחה): s.alt = [{ f, t, from, to, off }]
  function altOf(s, k) { return (s.alt || []).filter(function (a) { return k >= a.f && k <= (a.t || a.f) && (!a.w || a.w.indexOf(A.wd(k)) >= 0); })[0]; }
  // s.wh = { <יום בשבוע>: {from,to} } — שעות שונות ביום קבוע בשבוע (למשל שישי)
  function eff(k, s) { var a = altOf(s, k); if (!(a && a.from && a.to) && s.wh) a = s.wh[HD.wd(k)]; return a && a.from && a.to ? Object.assign({}, s, { from: a.from, to: a.to }) : s; }
  // לפי מה נמדד היעד (a:conf.goal.mode): ol — המכסה של מקבלי עול תורה, out — רק לימוד מחוץ לסדרים, all — כל הלימוד. יעד של יום מיוחד (special.js) קודם להכול
  function goalMode() { var m = (conf().goal || {}).mode || 'all'; return m === 'ol' && A.hidden('ol') ? 'all' : m; }
  function goalOf(k) {
    var g = conf().goal || {}, w = g.week && g.week[HD.wd(k)], x = window.SP && SP.of(k); if (x && x.m != null) return x.m;
    if (goalMode() === 'ol') return window.OL ? OL.dayNeed(k) : ((conf().ol || {}).q || 9) * (A.wd(k) > 4 ? 30 : 60);
    return w == null ? g.daily || 0 : w;
  }
  // כמה מהיעד הושלם באותו יום
  function goalMin(k) { var m = goalMode(); return m === 'ol' && window.EX ? EX.hOl(k) : m === 'out' ? sumM(parts(k).t) + (day(k).ex || []).reduce(function (a, x) { return a + (x.c && x.m ? x.m : 0); }, 0) : dayMin(k); }

  // ------------------------------------------------------------ ימים
  async function load(keys) { for (var i = 0, m = A.yms(keys); i < m.length; i++) await A.get('a:d:' + m[i], {}); }
  function day(k) { var m = A.peek('a:d:' + A.ym(k)) || {}; return m[k] || {}; }
  async function edit(k, fn) {
    var key = 'a:d:' + A.ym(k), m = await A.get(key, {}); m[k] = m[k] || {};
    fn(m[k]); await A.set(key, m); document.dispatchEvent(new CustomEvent('a:data', { detail: k }));
  }
  function rec(k, id) { var d = day(k); return (d.s && d.s[id]) || {}; }

  // ------------------------------------------------------------ חישוב
  // דקות לימוד בסדר ביום — בסדר קבוע: הזמן בפועל בתוך שעות הסדר; בגמיש: סכום הקטעים או הכמות, עד המקסימום
  function minutes(k, s) {
    s = eff(k, s);
    var r = rec(k, s.id), now = k === A.today() ? A.hhmm(A.nowMin()) : null;
    if (r.abs) return 0;
    if (s.kind === 'flex') {
      var t = r.min || 0; (r.list || []).forEach(function (x) { t += A.span(x.s, x.e); });
      if (r.open) t += A.span(r.open, now || r.open);
      return s.max ? Math.min(t, s.max) : t;
    }
    if (!r.in) return r.min || 0;
    var more = (r.more || []).reduce(function (n, x) { return n + clip(x.s, x.e, s); }, 0), a = A.toMin(r.in), b = A.toMin(r.out || now || s.to), f = A.toMin(s.from), e = A.toMin(s.to);
    if (a == null || b == null) return 0;
    if (f != null && e != null) { if (e < f) e += 1440; if (b < a) b += 1440; if (a < f - 180) { a += 1440; b += 1440; } a = Math.max(a, f); b = Math.min(b, e); }
    else if (b < a) b += 1440;
    return Math.max(0, b - a - (r.brk || 0) + more);
  }
  // כניסה נוספת באותו סדר (יצא וחזר): רק הזמן שבתוך שעות הסדר
  function clip(a, b, s) { a = A.toMin(a); b = A.toMin(b); var f = A.toMin(s.from), e = A.toMin(s.to); if (a == null || b == null) return 0; if (b < a) b += 1440; if (f != null && e != null) { if (e < f) e += 1440; a = Math.max(a, f); b = Math.min(b, e); } return Math.max(0, b - a); }
  // ------------------------------------------------------------ כל שעות הלימוד (0.7.0)
  // minutes() הוא מה שנחשב למסגרת: בתוך שעות הסדר, ועד המקסימום של סדר גמיש — לדיווח ולמלגה.
  // parts() הוא כל מה שנלמד בפועל — ליעד, לסיכומים ולמקבלי עול תורה: בלי מקסימום, וכל רגע נספר פעם אחת גם כשהטיימר רץ בזמן סדר.
  function spans(k, s) {
    s = eff(k, s); var r = rec(k, s.id), o = [], f = A.toMin(s.from), e = A.toMin(s.to), now = k === A.today() ? A.nowMin() : null; if (r.abs) return o;
    var night = f != null && e != null && e < f, put = function (x, y) {
      var a = A.toMin(x), b = A.toMin(y); if (a == null || b == null) return; if (b < a) b += 1440;
      if ((night && a < f && a <= e) || (s.kind !== 'flex' && f >= 1080 && a < f - 180)) { a += 1440; b += 1440; } if (b > a) o.push([a, b]); };
    if (s.kind === 'flex') { (r.list || []).forEach(function (x) { put(x.s, x.e); }); if (r.open && now != null) put(r.open, A.hhmm(now)); return o; }
    if (r.in) {
      if (r.out) put(r.in, r.out);
      else { var a = A.toMin(r.in), z = e == null ? now : night && a >= f - 180 ? e + 1440 : e; if (now != null) z = z == null ? now : Math.min(z, now < a && night ? now + 1440 : now); if (z != null && z > a) o.push([a, z]); }
      (r.more || []).forEach(function (x) { put(x.s, x.e); });
    }
    return o;
  }
  function tSpans(x) { return (x.g || [[x.s, x.e]]).map(function (p) { var a = A.toMin(p[0]), b = A.toMin(p[1]), z = A.toMin(x.s); if (a < z) a += 1440; if (b < a) b += 1440; return [a, b]; }).filter(function (p) { return p[1] > p[0]; }); }
  // כמה דקות מהקטעים עוד לא נספרו; הקטעים נוספים ל-occ
  function fresh(iv, occ) { var n = 0; iv.forEach(function (p) { for (var m = p[0]; m < p[1]; m++) if (!occ[m]) { occ[m] = 1; n++; } }); return n; }
  function parts(k) {
    var occ = {}, o = { s: [], t: [] }, tl = ((A.peek('a:tl:' + A.ym(k)) || {})[k]) || [];
    on(k).forEach(function (s) { var r = rec(k, s.id), iv = spans(k, s), n = iv.length ? Math.max(0, fresh(iv, occ) - (s.kind === 'flex' ? 0 : r.brk || 0)) : 0; if (!r.abs && (s.kind === 'flex' || !r.in)) n += r.min || 0; o.s.push({ s: s, m: n }); });
    if (tl.length) [-1, 1].forEach(function (d) { var q = A.add(k, d); on(q).forEach(function (s) { spans(q, s).forEach(function (p) { for (var m = p[0]; m < p[1]; m++) occ[m + 1440 * d] = 1; }); }); });
    tl.forEach(function (x) { var iv = tSpans(x), all = iv.reduce(function (n, p) { return n + p[1] - p[0]; }, 0); o.t.push({ x: x, m: all ? Math.min(x.m || 0, Math.round((x.m || 0) * fresh(iv, occ) / all)) : x.m || 0 }); });
    return o;
  }
  function sumM(l) { return l.reduce(function (n, x) { return n + x.m; }, 0); }
  // מה שנלמד בסדר גמיש מעבר למקסימום שלו
  function over(k, s) { var r = rec(k, s.id); if (s.kind !== 'flex' || !s.max || r.abs) return 0; return Math.max(0, (r.min || 0) + spans(k, s).reduce(function (n, p) { return n + p[1] - p[0]; }, 0) - s.max); }
  // החיסור מוצג בסיבה שלו; סיבת איחור והערות — בעמודת ההערות
  function absText(r) { return r.why || MK.st('abs')[1]; }
  function sNotes(k, s) { var r = rec(k, s.id), o = []; if (r.why && !r.abs) o.push(s.name + ': ' + (status(k, s) === 'late' ? MK.st('late')[1] + ' ' + A.dur(lateBy(k, s)) + ', ' : '') + r.why); if (r.note) o.push(s.name + ': ' + r.note); return o; }
  // מצב הסדר: 'full' | 'late' | 'part' | 'abs' | 'none' | 'future'
  function status(k, s) {
    s = eff(k, s);
    var r = rec(k, s.id), c = conf();
    if (r.abs) return 'abs';
    if (k > A.today()) return 'future';
    if (s.kind === 'flex') { var m = minutes(k, s); return !m ? 'none' : s.min && m < s.min ? 'part' : 'full'; }
    if (!r.in) return r.min ? 'part' : 'none';
    var late = A.toMin(r.in) - A.toMin(s.from); if (late < -180) late += 1440;
    if (s.from && !(c.late && c.late.on === false) && late > ((c.late && c.late.grace) || 0)) return 'late';
    var len = A.span(s.from, s.to); if (len && minutes(k, s) < len - 15 && (r.out || k < A.today())) return 'part';
    return 'full';
  }
  function timerMin(k) { var t = ((A.peek('a:tl:' + A.ym(k)) || {})[k]) || []; return t.reduce(function (a, x) { return a + (x.m || 0); }, 0); }
  function dayMin(k) { var p = parts(k); return sumM(p.s) + (conf().goal && conf().goal.timerCounts === false ? 0 : sumM(p.t)) + MK.minutes(day(k), on(k)) + (window.EX ? EX.hAdj(k) : 0); }
  function lateBy(k, s) { s = eff(k, s); var r = rec(k, s.id); if (!r.in || !s.from) return 0; var l = A.toMin(r.in) - A.toMin(s.from); if (l < -180) l += 1440; return Math.max(0, l); }

  // דרגות איחור (conf.late.grades: [{ m: מ־כמה דקות, n: שם, f: קנס }]) — מהקטנה לגדולה
  // קביעות יומית נספרת רק מהיום שבו התחילה, בלי היום הנוכחי עד שמסמנים אותו, ובלימוד שחולק לימים: רק בימים שיש בהם לימוד
  function gday() { return window.LK ? LK.day() : A.today(); }
  function goalSince(g) {
    var s = g.since || (g.bk && g.bk.from); if (s) return s; return A.today();
  }
  function goalDue(g, k) { var t = A.today(), on1 = !!((day(k).g || {})[g.id]); if (on1) return true; return !g.off && k < t && k >= goalSince(g) && !(g.bk && g.bk.sch && !g.bk.sch.some(function (x) { return x[0] === k; })); }
  // קביעות מגרסה קודמת, בלי תאריך התחלה: מהיום הראשון שסומנה
  async function goalStart() {
    var c = await A.get('a:conf', {}), l = (c.goals || []).filter(function (g) { return !g.since; }); if (!l.length) return; var ks = (await A.keys()).filter(function (k) { return /^a:d:\d{4}-\d{2}$/.test(k); }).sort(), t = A.today();
    for (var i = 0; i < ks.length; i++) { var m = (await A.get(ks[i], {})) || {}; Object.keys(m).sort().forEach(function (k) { l.forEach(function (g) { if (!g.since && ((m[k] || {}).g || {})[g.id]) g.since = k; }); }); }
    l.forEach(function (g) { if (!g.since) g.since = t; }); await A.set('a:conf', c);
  }
  function grades() { var l = conf().late || {}; return l.gOn && l.on !== false ? (l.grades || []) : []; }
  function gradeAt(m) { var r = -1; grades().forEach(function (g, i) { if (m >= g.m) r = i; }); return r; }
  // סיכום תקופה — לשורת הסיכום שמעל הטבלה, למסגרות ולייצוא
  function summary(keys, onlyIds) {
    var o = { min: 0, days: 0, full: 0, late: 0, big: 0, part: 0, abs: 0, lateMin: 0, musar: 0, tanad: 0, goals: 0, goalsAll: 0, goalDays: 0, over: 0, mk: {}, ex: 0, gr: {} }, today = A.today(), c = conf();
    keys.forEach(function (k) {
      if (k > today) return;
      var dm = 0, d = day(k), P = onlyIds ? null : parts(k);
      on(k).forEach(function (s) {
        if (onlyIds && onlyIds.indexOf(s.id) < 0) return;
        var st = status(k, s); if (onlyIds) dm += minutes(k, s); o.over += over(k, s);
        if (st === 'full') o.full++; else if (st === 'late') { o.late++; o.lateMin += lateBy(k, s); if (c.late && c.late.big && lateBy(k, s) > c.late.big) o.big++; var gi = gradeAt(lateBy(k, s)); if (gi >= 0) o.gr[gi] = (o.gr[gi] || 0) + 1; } else if (st === 'part') o.part++; else if (st === 'abs') o.abs++;
      });
      var act = on(k).filter(function (s) { return !onlyIds || onlyIds.indexOf(s.id) >= 0; });
      MK.defs().forEach(function (m) { if (m.on) o.mk[m.id] = (o.mk[m.id] || 0) + MK.times(d, m, act); }); o.tanad = o.mk.tanad || 0; o.ex += (d.ex || []).length;
      if (!onlyIds) dm += sumM(P.s) + sumM(P.t) + MK.minutes(d, act) + (window.EX ? EX.hAdj(k) : 0);
      o.min += dm; if (dm) o.days++;
      if (d.musar && (d.musar.am || d.musar.pm)) o.musar++;
      var gs = c.goals || []; gs.forEach(function (g) { if (!goalDue(g, k)) return; o.goalsAll++; if (d.g && d.g[g.id]) o.goals++; });
      if (goalOf(k) && (onlyIds ? dm : goalMin(k)) >= goalOf(k)) o.goalDays++;
    });
    o.capped = !!onlyIds; return o;
  }

  // ------------------------------------------------------------ עמוד
  var mode = null, anchor = A.today(), picked = [], frameF = '';
  function chip(k, s) {
    var st = status(k, s), m = minutes(k, s), r = rec(k, s.id);
    var tm = MK.show('chipT') ? timeText(k, s) : '';
    return '<span class="sd-chip is-' + st + (tm ? ' has-t' : '') + '" title="' + A.esc(s.name + ' — ' + MK.st(st)[1] + (m ? ' · ' + A.dur(m) : '') + (r.why ? ' · ' + r.why : '') + (r.note ? ' · ' + r.note : '')) + '"><b>' + A.esc(short(s.name)) + '</b>' + (st === 'future' ? '' : A.esc(MK.st(st)[0])) + MK.ofSeder(s).filter(function (x) { return x.board && MK.val(day(k), x, s.id); }).map(function (x) { return '<i title="' + A.esc(x.name) + '">' + A.esc(MK.sign(x)) + '</i>'; }).join('') + (st === 'abs' && r.why ? ' ' + A.esc(r.why.length > 14 ? r.why.slice(0, 13) + '…' : r.why) : '') + (r.note || (r.why && !r.abs) ? '<i>✎</i>' : '') + (tm ? tm.split(' ').map(function (x) { return '<small class="ltr">' + A.esc(x) + '</small>'; }).join('') : '') + '</span>';
  }
  // השעות שנרשמו בסדר, לתצוגה הקטנה שבלוח
  function timeText(k, s) {
    var r = rec(k, s.id); if (r.abs) return ''; var l = s.kind === 'flex' ? (r.list || []).concat(r.open ? [{ s: r.open }] : []) : r.in ? [{ s: r.in, e: r.out }].concat(r.more || []) : [];
    return l.map(function (x) { return (x.s || '…') + '–' + (x.e || '…'); }).concat(r.min ? [A.dur(r.min)] : []).join(' ');
  }
  function short(n) { n = String(n || '').replace(/^סדר\s+/, '').replace(/\s*\(.*$/, ''); return n.length > 6 ? n.slice(0, 6) : n; }

  function sumRow(o, keys) {
    var c = conf(), past = keys.filter(function (k) { return (k < A.today() || k === A.today() && dayMin(k) > 0) && k >= start('sd'); }).length, any = (c.goal && c.goal.daily) || (c.goal && c.goal.week && c.goal.week.some(Boolean));
    var cell = function (id, v, l, cls) { return id && !MK.show(id) ? '' : '<div class="sd-sum' + (cls ? ' ' + cls : '') + '"><b>' + v + '</b><span>' + l + '</span></div>'; };
    return '<div class="sd-sums" id="sd-sums">' + cell('cMin', A.dur(o.min), 'שעות לימוד' + (o.over ? '<br>' + (o.capped ? 'ועוד ' : 'מהן ') + A.dur(o.over) + ' מעבר למקסימום של סדר גמיש' : '')) + cell('cDays', o.days + '/' + past, 'ימים עם לימוד') + cell('cFull', o.full, 'סדרים: ' + A.esc(MK.st('full')[1]), 'is-full') +
      cell('cLate', o.late, A.esc(MK.st('late')[1]) + (o.lateMin ? ' (' + A.dur(o.lateMin) + ')' : '') + (o.big ? ', מהם גדולים: ' + o.big : '') + grades().map(function (g, i) { return o.gr[i] ? '<br>' + A.esc(g.n) + ': ' + o.gr[i] : ''; }).join(''), 'is-late') + cell('cPart', o.part, A.esc(MK.st('part')[1]), 'is-part') + cell('cAbs', o.abs, A.esc(MK.st('abs')[1]), 'is-abs') +
      MK.defs().filter(function (m) { return m.on && m.sum; }).map(function (m) { return cell('', o.mk[m.id] || 0, A.esc(m.name)); }).join('') + (o.ex ? cell('cEx', o.ex, 'תוספות') : '') +
      (any ? cell('cGoal', o.goalDays + '/' + past, 'ימים ביעד') : '') + (o.goalsAll ? cell('cGoals', Math.round(100 * o.goals / o.goalsAll) + '%', 'יעדים אישיים ✓') : '') + '</div>';
  }
  function perSeder(keys) {
    return '<details class="a-card sd-per"' + (perOpen ? ' open' : '') + ' id="sd-per"><summary>סיכום לכל סדר</summary><table class="a-table"><tr><th>סדר</th><th>שעות</th>' + ['full', 'late', 'part', 'abs'].map(function (x) { return '<th>' + A.esc(MK.st(x)[1]) + '</th>'; }).join('') + '<th>זמן האיחורים</th></tr>' +
      shown().map(function (s) { var o = summary(keys, [s.id]); return '<tr><td>' + A.esc(s.name) + '</td><td>' + A.dur(o.min) + '</td><td>' + o.full + '</td><td>' + o.late + '</td><td>' + o.part + '</td><td>' + o.abs + '</td><td>' + (o.lateMin ? A.dur(o.lateMin) : '') + '</td></tr>'; }).join('') + '</table></details>';
  }

  // ------------------------------------------------------------ התצוגה: טווח, סדרים וימים. נשמרת עד שמשנים
  var KINDS = [['month', 'חודש'], ['week', 'שבוע'], ['30', '30 יום'], ['90', '3 חודשים'], ['365', 'שנה'], ['custom', 'טווח תאריכים…']], perOpen = false;
  function V() { return conf().sdV || {}; }
  function span(a, b) { return A.heb(a, A.hebParts(a).y !== A.hebParts(b).y) + ' – ' + A.heb(b, true); }
  function period() {
    var v = V(), k = v.kind || 'month', ks;
    if (k === 'month') return A.month(anchor, conf().calendar);
    if (k === 'custom' && v.from && v.to) { ks = A.range(v.from, v.to); return { keys: ks, label: span(v.from, v.to) }; }
    if (k === 'week') ks = A.range(A.add(anchor, -A.wd(anchor)), A.add(anchor, 6 - A.wd(anchor))); else ks = A.range(A.add(anchor, 1 - (+k || 30)), anchor);
    return { keys: ks, label: span(ks[0], ks[ks.length - 1]), prev: k === 'week' ? A.add(anchor, -7) : A.add(ks[0], -1), next: A.add(anchor, k === 'week' ? 7 : +k || 30) };
  }
  async function setV(p) { var c = await A.get('a:conf', {}); c.sdV = Object.assign({}, c.sdV, p); await A.set('a:conf', c); picked = []; A.refresh(); }
  async function viewDialog() {
    var v = V(), t = A.today(), f = v.from || A.add(t, -29), g = v.to || t, d = v.days || [0, 1, 2, 3, 4, 5, 6];
    var r = await A.dialog('מה להציג', '<div class="a-form"><label>הצגה <select id="v-k">' + PL.opts(KINDS, v.kind || 'month') + '</select></label>' +
      '<div id="v-c"' + (v.kind === 'custom' ? '' : ' hidden') + '><label>מתאריך <input type="date" id="v-f" value="' + f + '"> <span class="muted" id="v-fh">' + A.esc(A.heb(f, true)) + '</span></label><label>עד תאריך <input type="date" id="v-t" value="' + g + '"> <span class="muted" id="v-th">' + A.esc(A.heb(g, true)) + '</span></label></div>' +
      '<fieldset class="sd-fs"><legend>סדרים</legend>' + list().map(function (s) { return '<label class="sd-inl"><input type="checkbox" data-vs="' + s.id + '"' + (!v.sids || v.sids.indexOf(s.id) >= 0 ? ' checked' : '') + '> ' + A.esc(s.name) + '</label>'; }).join('') + '</fieldset>' +
      '<fieldset class="sd-fs"><legend>ימים</legend>' + A.DOW.map(function (n, i) { return '<label class="sd-inl"><input type="checkbox" data-vd="' + i + '"' + (d.indexOf(i) >= 0 ? ' checked' : '') + '> ' + n + '</label>'; }).join('') + '</fieldset>' +
      '<label>לשמור כתצוגה בשם (לא חובה) <input type="text" id="v-n" maxlength="24" placeholder="למשל: יום שישי, סדר א׳ לבד"></label></div>', [['הכול, חודש', 'all'], ['ביטול', ''], ['הצגה', 'ok']], function (box) {
      box.querySelector('#v-k').onchange = function (e) { box.querySelector('#v-c').hidden = e.target.value !== 'custom'; };
      box.addEventListener('input', function (e) { if (e.target.id === 'v-f' || e.target.id === 'v-t') box.querySelector('#' + e.target.id + 'h').textContent = e.target.value ? A.heb(e.target.value, true) : ''; }); });
    if (r.v === 'all') { frameF = ''; return setV({ kind: 'month', sids: null, days: null }); }
    if (r.v !== 'ok') return; var x = r.box, all = [].slice.call(x.querySelectorAll('[data-vs]')), on1 = all.filter(function (i) { return i.checked; }).map(function (i) { return i.dataset.vs; }), days = [].slice.call(x.querySelectorAll('[data-vd]:checked')).map(function (i) { return +i.dataset.vd; }), k = x.querySelector('#v-k').value, a = x.querySelector('#v-f').value, b = x.querySelector('#v-t').value;
    if (!on1.length && all.length || !days.length) return A.toast('צריך לבחור לפחות סדר אחד ויום אחד', 'error');
    if (k === 'custom') { if (!a || !b) return A.toast('צריך לבחור שני תאריכים', 'error'); if (a > b) { var q = a; a = b; b = q; } if (A.num(b) - A.num(a) > 750) return A.toast('אפשר לבחור טווח של עד שנתיים', 'error'); }
    var nv = { kind: k, from: a, to: b, sids: on1.length === all.length ? null : on1, days: days.length === 7 ? null : days }, n = x.querySelector('#v-n').value.trim();
    if (n) { var c = await A.get('a:conf', {}); c.views = (c.views || []).filter(function (w) { return w.name !== n; }).concat([Object.assign({ id: A.uid('v'), name: n }, nv)]); await A.set('a:conf', c); }
    return setV(nv);
  }
  function viewBar() {
    var v = V(), l = conf().views || [], same = function (w) { return JSON.stringify([w.sids || null, w.days || null, w.kind]) === JSON.stringify([v.sids || null, v.days || null, v.kind || 'month']) && (w.kind !== 'custom' || (w.from === v.from && w.to === v.to)); }, part = v.sids || v.days;
    var h = part ? '<span class="sd-filter">מוצגים: ' + A.esc([v.sids ? list().filter(function (s) { return v.sids.indexOf(s.id) >= 0; }).map(function (s) { return s.name; }).join(', ') : '', v.days ? 'ימים ' + v.days.map(function (d) { return A.DOWS[d]; }).join(' ') : ''].filter(Boolean).join(' · ')) + ' <button type="button" class="a-link" data-act="v-clear">להציג הכול</button></span>' : '';
    if (l.length && MK.show('views')) h += l.map(function (w) { return '<span class="sd-view' + (same(w) ? ' is-on' : '') + '"><button type="button" class="a-link" data-act="v-use" data-id="' + w.id + '">' + A.esc(w.name) + '</button><button type="button" class="a-x" data-act="v-del" data-id="' + w.id + '" title="מחיקת התצוגה">' + IC('x') + '</button></span>'; }).join('');
    return h ? '<p class="sd-views">' + h + '</p>' : '';
  }

  // ״הייתי״ — נוכחות מלאה בלי להקליד שעות, לפי שעות הסדר באותו יום. בסדר גמיש אין שעות קבועות, ולכן אין בו ״הייתי״
  function canFull(k, s) { var r = rec(k, s.id); return !r.abs && s.kind !== 'flex' && !!(s.from && s.to) && !r.in; }
  async function markFull(k, ss) {
    await edit(k, function (x) { x.s = x.s || {}; ss.forEach(function (s) { var o = x.s[s.id] = x.s[s.id] || {}; o.in = s.from; o.out = s.to; delete o.min; }); });
    A.toast('נרשמה נוכחות מלאה: ' + ss.map(function (s) { return s.name; }).join(', '), 'ok');
  }
  function isFull(k, s) { var r = rec(k, s.id); return !r.abs && s.kind !== 'flex' && !!r.in && r.in === s.from && r.out === s.to; }
  // ״הייתי״ — לחיצה רושמת את כל שעות הסדר, ולחיצה נוספת מבטלת
  function wasBtn(k, s) {
    if (!MK.show('was')) return '';
    if (isFull(k, s)) return ' <button type="button" class="a-btn is-s is-undo" data-act="unwas" data-id="' + s.id + '" title="ביטול הרישום של ' + A.esc(s.name) + '">לא הייתי</button>';
    return canFull(k, s) ? ' <button type="button" class="a-btn is-s" data-act="was" data-id="' + s.id + '" title="רישום כל שעות הסדר, רק ב' + A.esc(s.name) + '">הייתי</button>' : '';
  }
  function todayBar() {
    var k = A.today(), c = conf(), g = goalOf(k), m = goalMin(k), ss = on(k).map(function (s) { return eff(k, s); }), ask = MK.show('askTime');
    var h = '<div class="a-card sd-today" id="sd-today"><div class="sd-today-h"><b>היום, ' + A.esc(A.heb(k)) + '</b>' +
      (g ? '<span class="sd-goal"><span class="sd-goal-bar"><i style="width:' + Math.min(100, Math.round(100 * m / g)) + '%"></i></span> ' + A.dur(m) + ' מתוך ' + A.dur(g) + '</span>' : '<span class="muted">' + A.dur(m) + ' לימוד היום</span>') + '</div><div class="sd-today-b">';
    if (!ss.length) h += '<span class="muted">אין סדרים היום' + (HD.label(k) ? ' (' + A.esc(HD.label(k)) + ')' : '') + '. </span>' + (on(k, true).length ? '<button type="button" class="a-link" data-act="open">רישום לימוד בכל זאת</button> ' : '') + '<button type="button" class="a-link" data-act="add-seder">הוספת סדר</button>';
    ss.forEach(function (s) {
      var r = rec(k, s.id), st = '', b = '';
      if (s.kind === 'flex') { st = minutes(k, s) ? A.dur(minutes(k, s)) : 'גמיש'; b = '<button type="button" class="a-btn is-s' + (r.open ? ' is-pri' : '') + '" data-act="flex-toggle" data-id="' + s.id + '">' + (r.open ? 'יצאתי' : 'נכנסתי') + '</button>'; }
      else {
        // שעות הסדר מופיעות פעם אחת; שעות בפועל — רק כשהן שונות מהן
        st = '<span class="ltr">' + A.esc(s.from || '') + '–' + A.esc(s.to || '') + '</span>' + (r.abs ? ' <span class="sd-chip is-abs">' + A.esc(absText(r)) + '</span>' : isFull(k, s) ? ' <span class="sd-chip is-full">' + IC('check') + A.esc(MK.st('full')[1]) + '</span>' : r.in ? ' <span class="sd-real">' + (r.out ? 'בפועל <span class="ltr">' + r.in + '–' + r.out + '</span>' : 'מ־' + r.in) + '</span>' : '');
        if (!r.abs && !r.in) b = '<button type="button" class="a-btn is-s is-pri" data-act="in" data-id="' + s.id + '">נכנסתי</button>' + (ask ? ' <button type="button" class="a-link" data-act="at-in" data-id="' + s.id + '">בשעה…</button>' : '');
        else if (r.in && !r.out && !r.abs) b = '<button type="button" class="a-btn is-s is-pri" data-act="out" data-id="' + s.id + '">יצאתי</button>' + (ask ? ' <button type="button" class="a-link" data-act="at-out" data-id="' + s.id + '">בשעה…</button>' : '');
        if (r.abs || status(k, s) === 'late') b += ' <button type="button" class="a-link" data-act="why" data-id="' + s.id + '">' + (r.why ? 'שינוי הסיבה' : r.abs ? 'סיבת החיסור' : 'סיבת האיחור') + '</button>';
      }
      h += '<div class="sd-pill is-' + status(k, s) + '"><button type="button" class="sd-open" data-act="open" data-id="' + s.id + '" title="פתיחת המילוי של ' + A.esc(s.name) + '"><b>' + A.esc(s.name) + '</b><span>' + st + '</span></button><span class="sd-pb">' + b + wasBtn(k, s) + '</span></div>';
    });
    if (MK.show('was') && ss.filter(function (s) { return canFull(k, s); }).length > 1) h += '<button type="button" class="a-link" data-act="was" data-id="">הייתי בכל הסדרים</button>';
    var gs = c.goals || [], d = day(k), dm = MK.ofDay(); if ((gs.length || dm.length) && MK.show('todayMarks')) h += '<span class="sd-goals">' + dm.map(function (x) { return '<label class="sd-gl"><input type="checkbox" data-mk="' + x.id + '"' + (MK.val(d, x) ? ' checked' : '') + '> ' + A.esc(x.name) + (x.time ? ' <small class="ltr">' + A.esc(x.time) + '</small>' : '') + '</label>'; }).join('') + gs.map(function (x) { return '<label class="sd-gl"><input type="checkbox" data-goal="' + x.id + '"' + (d.g && d.g[x.id] ? ' checked' : '') + '> ' + A.esc(x.text) + '</label>'; }).join('') + '</span>';
    return h + '</div></div>';
  }

  async function render(el, opts) {
    var c = conf(); if (opts && opts.day) { anchor = opts.day; delete opts.day; }
    mode = mode || c.sdView || 'board';
    var mo = period(), v = V(), all = mo.keys, keys = v.days ? all.filter(function (k) { return v.days.indexOf(A.wd(k)) >= 0; }) : all;
    await load(all.concat([A.today()])); for (var i = 0, ms = A.yms(all); i < ms.length; i++) { await A.get('a:tl:' + ms[i], {}); await A.get('a:sl:' + ms[i], {}); }
    var fr = await A.get('a:frames', []); if (frameF && !fr.some(function (f) { return f.id === frameF; })) frameF = '';
    var o = summary(keys, frameF || v.sids ? shown().map(function (s) { return s.id; }) : null);
    var h = '<div class="a-head"><h2>שמירת סדרים</h2><div class="a-tools">' +
      (mo.prev ? '<button type="button" class="a-btn" data-act="prev" title="הקודם">›</button>' : '') + '<b class="a-mlabel">' + A.esc(mo.label) + '</b>' + (mo.next ? '<button type="button" class="a-btn" data-act="next" title="הבא">‹</button>' : '') +
      '<button type="button" class="a-btn" data-act="view" id="sd-viewbtn">מה להציג…</button>' +
      '<button type="button" class="a-btn" data-act="today">היום</button><span class="a-seg" id="sd-mode"><button type="button" data-mode="board" class="' + (mode === 'board' ? 'is-on' : '') + '">לוח</button><button type="button" data-mode="table" class="' + (mode === 'table' ? 'is-on' : '') + '">טבלה</button></span>' +
      (fr.length ? '<select id="sd-frame" title="הצגה לפי מסגרת"><option value="">כל המסגרות</option>' + fr.map(function (f) { return '<option value="' + f.id + '"' + (frameF === f.id ? ' selected' : '') + '>' + A.esc(f.name) + '</option>'; }).join('') + '</select>' : '') +
      '<button type="button" class="a-btn" data-act="add-seder" id="sd-add">הוספת סדר</button></div></div>';
    h += viewBar(); if (MK.show('easy')) h += '<p class="sd-easy">לשימוש קל ונוח — רק שמירת סדרים, בלי שאר העמודים: ' + AW.plugLink('com.otzaria.seder-tracker', 'התוסף ״שמירת סדרים״', 'a-btn is-s') + ' <span class="muted">אם אינו מותקן, ייפתח דף ההתקנה בחנות.</span></p>'; if (MK.show('today')) h += todayBar(); if (MK.show('sdx')) h += await SX.html();
    if (!list().length) h += '<div class="a-card a-empty">עדיין לא הוגדרו סדרים. <button type="button" class="a-btn is-pri" data-act="add-seder">הוספת סדר ראשון</button> או <button type="button" class="a-link" data-act="wizard">אשף ההגדרה</button></div>';
    else h += mode === 'table' ? table(keys) : board(all, keys);
    // הסיכומים מתחת ללוח ולטבלה
    h += await CT.missHtml(); if (MK.show('sums')) h += sumRow(o, keys); if (MK.show('perSeder') && list().length) h += perSeder(keys);
    h += '<div class="print-only">' + A.footHtml() + '</div>';
    el.innerHTML = h; wire(el); el.addEventListener('click', function (e) { if (SX.click(e)) return; if (e.target.closest('[data-ct]')) CT.click(e); });
  }

  // כשהתצוגה חוצה חודש, שם החודש כתוב בכל יום
  function multi(keys) { return A.hebParts(keys[0]).m !== A.hebParts(keys[keys.length - 1]).m || keys.length > 31; }
  function board(keys, act) {
    var mm = multi(keys);
    var first = A.wd(keys[0]), h = '<div class="sd-board" id="sd-board">' + A.DOW.map(function (d) { return '<div class="sd-dow">' + d + '</div>'; }).join('');
    for (var i = 0; i < first; i++) h += '<div class="sd-cell is-pad"></div>';
    keys.forEach(function (k) {
      if (act.indexOf(k) < 0) { h += '<div class="sd-cell is-pad"></div>'; return; }
      var d = day(k), m = dayMin(k), ss = MK.show('chips') ? shownOn(k) : [], hp = A.hebParts(k), hl = MK.show('hol') ? HD.label(k) : '', nt = [d.note].concat((d.ex || []).map(MK.exText)).filter(Boolean).join(' · ');
      h += '<button type="button" class="sd-cell' + (k === A.today() ? ' is-today' : '') + (k > A.today() ? ' is-future' : '') + (HD.wd(k) !== A.wd(k) || HD.off(k) ? ' is-hol' : '') + '" data-day="' + k + '" id="sd-d-' + k + '">' +
        '<span class="sd-cd"><b>' + A.gem(hp.d) + (mm || hp.d === 1 || k === keys[0] ? ' ' + A.esc(hp.m) : '') + '</b>' + (MK.show('gDate') ? '<small>' + (+k.slice(8)) + '/' + (+k.slice(5, 7)) + '</small>' : '') + '</span>' +
        (hl ? '<small class="sd-hol">' + A.esc(hl) + '</small>' : '') + '<span class="sd-chips">' + ss.map(function (s) { return chip(k, s); }).join('') + '</span>' +
        '<span class="sd-cf">' + (m && MK.show('tot') ? '<b>' + A.dur(m) + '</b>' : '') + MK.ofDay().filter(function (x) { return x.board && MK.val(d, x); }).map(function (x) { return '<i title="' + A.esc(x.name + (d.mt && d.mt[x.id] ? ' ' + d.mt[x.id] : '')) + '">' + A.esc(MK.sign(x)) + '</i>'; }).join('') + (d.ex && d.ex.length ? '<i title="' + A.esc(d.ex.map(MK.exText).join(' · ')) + '">＋</i>' : '') + (d.note && MK.show('note') ? '<i title="' + A.esc(nt) + '">✎</i>' : '') + '</span></button>';
    });
    return h + '</div>' + (MK.show('legend') ? '<p class="muted sd-legend">' + A.esc(['full', 'late', 'part', 'abs'].map(function (x) { return MK.st(x).join(' '); }).concat(['✎ הערה', '＋ תוספת'], MK.defs().filter(function (m) { return m.on && m.board; }).map(function (m) { return MK.sign(m) + ' ' + m.name; })).join(' · ')) + '. לחיצה על יום — עריכה.</p>' : '');
  }

  var HT = { none: 'עוד לא מולא', part: 'מולא חלקית', full: 'מולא' };
  function table(keys) {
    var mm = multi(keys), ids = shown(), c = conf(), fr = A.peek('a:frames') || [], top = '', grp = [], dms = MK.ofDay(), sN = MK.show('note'), sT = MK.show('tot'), sH = MK.show('hes'), tail = (sT ? 1 : 0) + (sN ? 1 : 0) + (sH ? 1 : 0) + dms.length + ((c.goals || []).length ? 1 : 0);
    if (c.sdSort === 'frame' && fr.length && ids.length) { var last = null; ids.forEach(function (s) { var f = fr.filter(function (x) { return x.id === s.frame; })[0], n = f ? f.name : 'בלי מסגרת'; if (last && last[0] === n) last[1]++; else { last = [n, 1]; grp.push(last); } });
      top = '<tr><th></th>' + grp.map(function (x) { return '<th colspan="' + x[1] + '" class="sd-fh">' + A.esc(x[0]) + '</th>'; }).join('') + '<th colspan="' + tail + '"></th></tr>'; }
    var h = '<div class="sd-range a-card" id="sd-range"><b>בחירת טווח:</b> לחיצה על שורות (Shift — טווח רצוף), או מתאריך <input type="date" id="sd-r-from"> עד <input type="date" id="sd-r-to"> <button type="button" class="a-btn is-s" data-act="r-pick">בחירה</button> · ' +
      '<span id="sd-r-n">' + picked.length + ' ימים נבחרו</span> <button type="button" class="a-btn is-s is-pri" data-act="r-fill"' + (picked.length ? '' : ' disabled') + '>מילוי שעות לימים שנבחרו…</button> <button type="button" class="a-btn is-s" data-act="r-clear">ניקוי</button></div>';
    h += '<div class="a-tablewrap"><table class="a-table sd-table" id="sd-table"><thead>' + top + '<tr><th>יום</th>' + ids.map(function (s) { return '<th>' + A.esc(s.name) + '</th>'; }).join('') +
      dms.map(function (m) { return '<th>' + A.esc(m.name) + '</th>'; }).join('') + ((c.goals || []).length ? '<th>יעדים</th>' : '') + (sT ? '<th>סה״כ</th>' : '') + (sN ? '<th>הערות / חיסורים</th>' : '') + (sH ? '<th></th>' : '') + '</tr></thead><tbody>';
    keys.forEach(function (k) {
      var d = day(k), act = on(k).map(function (s) { return s.id; }), notes = [];
      h += '<tr data-row="' + k + '" class="' + (picked.indexOf(k) >= 0 ? 'is-picked' : '') + (k === A.today() ? ' is-today' : '') + '" id="sd-r-' + k + '"><th class="sd-tday">' + A.DOWS[A.wd(k)] + ' ' + A.gem(A.hebParts(k).d) + (mm || A.hebParts(k).d === 1 ? ' ' + A.esc(A.hebParts(k).m) : '') + (MK.show('gDate') ? ' <small>' + (+k.slice(8)) + '/' + (+k.slice(5, 7)) + '</small>' : '') + (MK.show('hol') && HD.label(k) ? '<small class="sd-hol">' + A.esc(HD.label(k)) + '</small>' : '') + '</th>';
      ids.forEach(function (s) {
        if (act.indexOf(s.id) < 0) { h += '<td class="is-off"></td>'; return; }
        var r = rec(k, s.id), st = status(k, s), m = minutes(k, s);
        notes = notes.concat(sNotes(k, s));
        h += '<td class="sd-td is-' + st + '" data-day="' + k + '" data-sid="' + s.id + '">' + (r.abs ? A.esc(absText(r)) : s.kind === 'flex' ? (m ? A.dur(m) + (over(k, s) ? ' <small title="מעבר למקסימום: נספר ביעד, ולא בדיווח">+' + A.dur(over(k, s)) + '</small>' : '') : '') : r.in ? '<span class="ltr">' + r.in + '–' + (r.out || '…') + '</span>' : r.min ? A.dur(r.min) : '') + MK.ofSeder(s).filter(function (x) { return MK.val(d, x, s.id); }).map(function (x) { return ' <small>' + A.esc(x.name) + '</small>'; }).join('') + '</td>';
      });
      if (d.note) notes.push(d.note); (d.ex || []).forEach(function (x) { notes.push(MK.exText(x)); });
      dms.forEach(function (m) { h += '<td>' + (MK.val(d, m) ? '✓' + (d.mt && d.mt[m.id] ? ' <small class="ltr">' + A.esc(d.mt[m.id]) + '</small>' : '') : '') + '</td>'; });
      if ((c.goals || []).length) h += k > A.today() ? '<td></td>' : '<td>' + (c.goals.filter(function (g) { return d.g && d.g[g.id]; }).length) + '/' + c.goals.length + '</td>';
      var dm = dayMin(k), hf = HS.fill(k);
      h += (sT ? '<td><b>' + (dm ? A.dur(dm) : '') + '</b></td>' : '') + (sN ? '<td class="sd-notes">' + A.esc(notes.join(' · ')) + '</td>' : '') + (sH ? '<td><button type="button" class="a-link" data-hesbon="' + k + '" title="בואו חשבון של היום הזה: ' + HT[hf] + '">' + IC('hesbon') + '<span class="sd-hf is-' + hf + '"></span></button></td>' : '') + '</tr>';
    });
    return h + '</tbody></table></div>';
  }

  // ------------------------------------------------------------ חלונית יום
  function exRow(x, ss) {
    return '<div class="ex-r"><input type="text" data-x="n" list="ex-n" maxlength="40" placeholder="מה? (מוסר, תענ״ד…)" value="' + A.esc(x.n || '') + '"><input type="time" data-x="t" title="שעה" value="' + A.esc(x.t || '') + '"><input type="number" min="0" max="1440" data-x="m" placeholder="דקות" value="' + (x.m || '') + '"><select data-x="s" title="שייך ל"><option value="">כל היום</option>' + ss.map(function (s) { return '<option value="' + s.id + '"' + (x.sid === s.id ? ' selected' : '') + '>' + A.esc(s.name) + '</option>'; }).join('') + '</select>' +
      '<label class="sd-inl"><input type="checkbox" data-x="c"' + (x.c ? ' checked' : '') + '> נספר בלימוד</label><label class="sd-inl"><input type="checkbox" data-x="k"> להוסיף לכל הימים</label><button type="button" class="a-x" data-xd="1" title="מחיקה">' + IC('x') + '</button></div>';
  }
  function moreRow(x) { return '<div class="dd-mr">כניסה <input type="time" value="' + A.esc(x.s || '') + '"> יציאה <input type="time" value="' + A.esc(x.e || '') + '"> <button type="button" class="a-x" data-md0="1" title="מחיקה">' + IC('x') + '</button></div>'; }
  // הכניסות של סדר גמיש ביום, גם מי שנכנס ועוד לא יצא. תמיד לפחות שורה אחת למילוי
  function flexRows(r) { var l = (r.list || []).slice(); if (r.open) l.push({ s: r.open, e: '' }); return (l.length ? l : [{}]).map(moreRow).join(''); }
  async function dayDialog(k, sid) {
    await load([k]); var d = day(k), c = conf(), ss = on(k, true).concat(on(k)).filter(function (s, i, l) { return l.indexOf(s) === i; }).map(function (s) { return eff(k, s); }), hl = HD.label(k), S = MK.show, only = sid && ss.filter(function (s) { return s.id === sid; })[0];
    if (only) { ss = [only]; S = function (x) { return x !== 'dEx' && x !== 'dDay' && MK.show(x); }; }
    var b = '<div class="sd-dd">' + (hl && !only ? '<p class="muted">' + A.esc(hl) + '</p>' : ''), full = function (s) { return S('was') && s.kind !== 'flex' && s.from && s.to; };
    if (ss.filter(full).length > 1) b += '<p><button type="button" class="a-btn is-s" data-full="">הייתי בכל הסדרים</button> <span class="muted">ממלא את השעות המלאות של כל סדר; אפשר לתקן לפני השמירה.</span></p>';
    ss.forEach(function (s) {
      var r = rec(k, s.id);
      b += '<fieldset class="sd-fs" data-sid="' + s.id + '"><legend>' + A.esc(s.name) + (s.kind === 'flex' ? ' <small>(גמיש' + (s.min ? ', לפחות ' + A.dur(s.min) : '') + (s.max ? ', עד ' + A.dur(s.max) : '') + ')</small>' : ' <small class="ltr">' + A.esc((s.from || '') + '–' + (s.to || '')) + '</small>') + '</legend>' + (full(s) ? '<button type="button" class="a-btn is-s" data-full="' + s.id + '">הייתי בכל הסדר</button>' : '');
      if (s.kind === 'flex') b += '<div class="dd-more dd-flex">' + flexRows(r) + '<button type="button" class="a-link" data-more="1">כניסה נוספת</button></div><label>' + 'זמן נוסף בלי שעות (דקות) <input type="number" min="0" data-f="min" value="' + (r.min || '') + '"></label><p class="muted dd-tot"></p>';
      else b += '<label>כניסה <input type="time" data-f="in" value="' + A.esc(r.in || '') + '"></label><label>יציאה <input type="time" data-f="out" value="' + A.esc(r.out || '') + '"></label>' + (S('dBrk') || r.brk ? '<label>הפסקה (דקות) <input type="number" min="0" data-f="brk" value="' + (r.brk || '') + '"></label>' : '') + '<div class="dd-more">' + (r.more || []).map(moreRow).join('') + '<button type="button" class="a-link" data-more="1">יצאתי וחזרתי: כניסה נוספת</button></div>';
      b += (S('dAbs') || r.abs ? '<label class="sd-inl"><input type="checkbox" data-f="abs"' + (r.abs ? ' checked' : '') + '> ' + A.esc(MK.st('abs')[1]) + '</label>' : '') + (S('dWhy') || r.why ? '<label><span class="dd-why">סיבת חיסור או איחור</span> <input type="text" data-f="why" value="' + A.esc(r.why || '') + '"></label>' : '') +
        MK.ofSeder(s).map(function (m) { return '<label class="sd-inl"><input type="checkbox" data-ms="' + m.id + '"' + (MK.val(d, m, s.id) ? ' checked' : '') + '> ' + A.esc(m.name) + '</label>'; }).join('') +
        (S('dNote') || r.note ? '<label>הערה לסדר <input type="text" data-f="note" value="' + A.esc(r.note || '') + '"></label>' : '') + '</fieldset>';
    });
    if (!ss.length) b += '<p class="muted">אין סדרים ביום הזה.</p>';
    if (!only && MK.ofDay().length) b += '<fieldset class="sd-fs"><legend>סימונים</legend>' + MK.ofDay().map(function (m) { return '<label class="sd-inl"><input type="checkbox" data-md="' + m.id + '"' + (MK.val(d, m) ? ' checked' : '') + '> ' + A.esc(m.name) + '</label>' + (S('dTime') ? '<input type="time" data-mt="' + m.id + '" value="' + A.esc((d.mt && d.mt[m.id]) || '') + '" title="מתי למדתי, לא חובה: ' + A.esc(m.name) + '">' : ''); }).join('') + '</fieldset>';
    if (S('dEx') || (!only && (d.ex || []).length)) b += '<fieldset class="sd-fs sd-ex"><legend>הוספה ליום הזה — מוסר, תענ״ד או כל דבר אחר</legend><datalist id="ex-n">' + MK.defs().map(function (m) { return '<option value="' + A.esc(m.name) + '">'; }).join('') + '</datalist><div id="ex-l">' + (d.ex || []).map(function (x) { return exRow(x, ss); }).join('') + '</div><button type="button" class="a-btn is-s" id="ex-add">＋ הוספה</button></fieldset>';
    if (!only && (c.goals || []).length) b += '<fieldset class="sd-fs"><legend>יעדים אישיים</legend>' + c.goals.map(function (g) { return '<label class="sd-inl"><input type="checkbox" data-g="' + g.id + '"' + (d.g && d.g[g.id] ? ' checked' : '') + '> ' + A.esc(g.text) + '</label>'; }).join('') + '</fieldset>';
    b += (S('dDay') || (!only && d.note) ? '<label>הערה ליום <input type="text" id="dd-note" value="' + A.esc(d.note || '') + '"></label>' : '') + '</div>';
    // בסדר גמיש: הסך מתעדכן בזמן ההקלדה, כדי לראות שהשעות נקלטו
    var tot = function (box) { ss.forEach(function (s) { var F = box.querySelector('[data-sid="' + s.id + '"]'), W = F.querySelector('.dd-why'), ab = F.querySelector('[data-f="abs"]'), ti = F.querySelector('[data-f="in"]'), lt = ti && ti.value && s.from ? A.toMin(ti.value) - A.toMin(s.from) : 0; if (W) W.textContent = ab && ab.checked ? 'סיבת החיסור' : lt > ((c.late && c.late.grace) || 0) ? 'סיבת האיחור (' + A.dur(lt) + ')' : 'סיבת חיסור או איחור'; if (s.kind !== 'flex') return; var m = +F.querySelector('[data-f="min"]').value || 0; F.querySelectorAll('.dd-mr').forEach(function (w) { var t = w.querySelectorAll('input'); m += A.span(t[0].value, t[1].value); }); F.querySelector('.dd-tot').textContent = m ? 'סך הכול ' + A.dur(m) + (s.max && m > s.max ? '. לדיווח ולמלגה נחשבים ' + A.dur(s.max) + ', וליעד ולשעות הלימוד נספר הכול' : '') : ''; }); };
    var r = await A.dialog((only ? only.name + ' · ' : '') + A.dayTitle(k), b, [only ? ['כל היום', 'all'] : ['בואו חשבון של היום', 'hesbon'], ['ביטול', ''], ['שמירה', 'ok']], function (box) {
      box.addEventListener('click', function (e) { var q = e.target.closest('#ex-add,[data-xd],[data-full],[data-more],[data-md0]'); if (!q) return;
        if (q.dataset.more) { q.insertAdjacentHTML('beforebegin', moreRow({})); return; } if (q.dataset.md0) { q.closest('.dd-mr').remove(); return tot(box); }
        if (q.dataset.full != null) { ss.filter(full).forEach(function (s) { if (q.dataset.full && q.dataset.full !== s.id) return; var F = box.querySelector('[data-sid="' + s.id + '"]'), g = function (n) { return F.querySelector('[data-f="' + n + '"]'); }; if (!q.dataset.full && ((g('abs') && g('abs').checked) || (g('in') && g('in').value) || (g('min') && g('min').value))) return; if (g('abs')) g('abs').checked = false; g('in').value = s.from; g('out').value = s.to; }); return; }
        if (q.id === 'ex-add') { box.querySelector('#ex-l').insertAdjacentHTML('beforeend', exRow({}, ss)); box.querySelector('#ex-l').lastElementChild.querySelector('input').focus(); } else q.closest('.ex-r').remove(); });
      box.addEventListener('input', function () { tot(box); }); box.addEventListener('change', function () { tot(box); }); tot(box); });
    if (r.v === 'hesbon') return A.go('hesbon', { day: k });
    if (r.v === 'all') return dayDialog(k);
    if (r.v !== 'ok') return;
    var box = r.box, keep = [], half = [];
    await edit(k, function (x) {
      x.s = x.s || {};
      box.querySelectorAll('fieldset[data-sid]').forEach(function (fs) {
        var id = fs.dataset.sid, o = x.s[id] = x.s[id] || {};
        fs.querySelectorAll('[data-f]').forEach(function (f) {
          var n = f.dataset.f, v = f.type === 'checkbox' ? f.checked : f.value.trim();
          if (n === 'min' || n === 'brk') v = +v || 0;
          if (v === '' || v === false || v === 0) delete o[n]; else o[n] = v;
        });
        // שורה שיש בה רק אחת משתי השעות נשמרת כמו שהיא ולא נעלמת. בגמיש, כניסה של היום בלי יציאה = עדיין לומד
        var fx = (byId(id) || {}).kind === 'flex', l = [].slice.call(fs.querySelectorAll('.dd-mr')).map(function (w) { var t = w.querySelectorAll('input'); return { s: t[0].value, e: t[1].value }; }).filter(function (x) { return x.s || x.e; });
        if (fx) { delete o.open; if (k === A.today()) l = l.filter(function (x) { if (x.e || o.open) return true; o.open = x.s; return false; }); }
        if (l.some(function (x) { return !x.s || !x.e; })) half.push((byId(id) || {}).name); var kf = fx ? 'list' : 'more'; if (l.length) o[kf] = l; else delete o[kf];
      });
      box.querySelectorAll('[data-ms]').forEach(function (i) { MK.put(x, MK.byId(i.dataset.ms), i.closest('[data-sid]').dataset.sid, i.checked); });
      box.querySelectorAll('[data-md]').forEach(function (i) { MK.put(x, MK.byId(i.dataset.md), null, i.checked); });
      box.querySelectorAll('[data-mt]').forEach(function (i) { x.mt = x.mt || {}; var ck = box.querySelector('[data-md="' + i.dataset.mt + '"]').checked; if (ck && i.value) x.mt[i.dataset.mt] = i.value; else delete x.mt[i.dataset.mt]; });
      if (box.querySelector('#ex-l')) { x.ex = []; box.querySelectorAll('.ex-r').forEach(function (w) { var g = function (n) { return w.querySelector('[data-x="' + n + '"]'); }, n = g('n').value.trim(); if (!n) return; var o = { n: n, t: g('t').value || undefined, m: +g('m').value || undefined, c: g('c').checked || undefined, sid: g('s').value || undefined }; if (g('k').checked && !MK.defs().some(function (m) { return m.name === n; })) { o.id = A.uid('m'); keep.push(o); x.mk = x.mk || {}; x.mk[o.id] = 1; if (o.t) { x.mt = x.mt || {}; x.mt[o.id] = o.t; } } else x.ex.push(o); }); if (!x.ex.length) delete x.ex; }
      if (box.querySelector('[data-g]')) x.g = {}; box.querySelectorAll('[data-g]').forEach(function (g) { if (g.checked) x.g[g.dataset.g] = 1; });
      var nt = box.querySelector('#dd-note'); if (nt) x.note = nt.value.trim() || undefined;
    });
    if (half.length) A.toast('חסרה שעת כניסה או יציאה ב' + half.join(', ') + '. השורה נשמרה, אבל תיספר רק כשיהיו בה שתי השעות', 'error');
    if (keep.length) { var cf = await A.get('a:conf', {}); cf.mk = MK.defs().concat(keep.map(function (o) { return { id: o.id, name: o.n, sign: o.n.slice(0, 1), time: o.t || '', min: o.m || 0, per: 'day', on: true, board: true, sum: true, count: !!o.c }; })); await A.set('a:conf', cf); }
    A.refresh();
  }

  // ------------------------------------------------------------ הוספה ועריכה של סדר
  function whRow(d, x) { return '<div class="wh-r"><select data-h="d" title="יום">' + PL.opts(A.DOW.map(function (n, i) { return [i, 'יום ' + n]; }), d) + '</select> <input type="time" data-h="from" value="' + A.esc(x.from || '') + '">–<input type="time" data-h="to" value="' + A.esc(x.to || '') + '"><button type="button" class="a-x" data-hdl="1" title="מחיקה">' + IC('x') + '</button></div>'; }
  function altRow(x) { return '<div class="al-r"' + (x.w ? ' data-w="' + x.w.join(',') + '" title="רק בימים ' + x.w.map(function (d) { return A.DOWS[d]; }).join(' ') + '"' : '') + '>' + (x.w ? '<small class="muted">ימים ' + x.w.map(function (d) { return A.DOWS[d]; }).join(' ') + '</small>' : '') + '<label>מ־ <input type="date" data-a="f" value="' + A.esc(x.f || '') + '"></label><label>עד <input type="date" data-a="t" value="' + A.esc(x.t || '') + '"></label><label>שעות <input type="time" data-a="from" value="' + A.esc(x.from || '') + '">–<input type="time" data-a="to" value="' + A.esc(x.to || '') + '"></label><label class="sd-inl"><input type="checkbox" data-a="off"' + (x.off ? ' checked' : '') + '> אין סדר</label><button type="button" class="a-x" data-ad="1" title="מחיקה">' + IC('x') + '</button></div>'; }
  async function sederDialog(s) {
    s = s || { kind: 'fixed', days: [0, 1, 2, 3, 4] };
    var c = conf(), frames = (await A.get('a:frames', [])) || [];
    var b = '<div class="a-form"><div class="a-seg" id="sk"><button type="button" data-k="fixed" class="' + (s.kind !== 'flex' ? 'is-on' : '') + '">שעות קבועות</button><button type="button" data-k="flex" class="' + (s.kind === 'flex' ? 'is-on' : '') + '">גמיש (סדר ג׳, שישי־שבת…)</button></div>' +
      '<label>שם <input type="text" id="sf-name" value="' + A.esc(s.name || '') + '" placeholder="סדר א׳"></label>' +
      '<label>משעה <input type="time" id="sf-from" value="' + A.esc(s.from || '') + '"></label><label>עד <input type="time" id="sf-to" value="' + A.esc(s.to || '') + '"></label>' +
      '<div class="sf-flex"' + (s.kind === 'flex' ? '' : ' hidden') + '><label>לפחות (שעות:דקות) <input type="text" id="sf-min" class="ltr" value="' + (s.min ? A.dur(s.min) : '') + '"></label><label>עד (שעות:דקות) <input type="text" id="sf-max" class="ltr" value="' + (s.max ? A.dur(s.max) : '') + '"></label><p class="muted">בגמיש — השעות הן הטווח האפשרי (גם אחרי חצות), לא חובה. ״עד״ מגביל רק את הדיווח והמלגה של המסגרת; ביעד הלימוד ובטבלת מקבלי עול תורה נספר כל הזמן.</p></div>' +
      '<div class="sf-days">' + A.DOW.map(function (d, i) { return '<label class="sd-inl"><input type="checkbox" data-wd="' + i + '"' + ((s.days || []).indexOf(i) >= 0 ? ' checked' : '') + '> ' + d + '</label>'; }).join('') + '</div>' +
      '<label>חל מתאריך <input type="date" id="sf-since" value="' + A.esc(s.since || A.today()) + '"></label><label>עד תאריך (לא חובה) <input type="date" id="sf-until" value="' + A.esc(s.until || '') + '"></label>' +
      '<label>מקום (אם שונה מהמסגרת) <input type="text" id="sf-place" value="' + A.esc(s.place || '') + '"></label>' + '<fieldset class="sd-fs"><legend>מקום הישיבה בסדר הזה (אם שונה מהמסגרת)</legend>' + FR.SEAT.map(function (x) { return '<label>' + x[1] + ' <input type="text" size="7" data-seat="' + x[0] + '" value="' + A.esc(s[x[0]] || '') + '"></label>'; }).join('') + '</fieldset><label>טלפון במקום <input type="text" id="sf-phone" value="' + A.esc(s.phone || '') + '"></label>' +
      '<details class="sf-alt" id="sf-wh"' + (s.wh ? ' open' : '') + '><summary>שעות שונות ביום קבוע בשבוע (למשל שישי)</summary><div id="sf-hl">' + Object.keys(s.wh || {}).map(function (d) { return whRow(d, s.wh[d]); }).join('') + '</div><button type="button" class="a-btn is-s" id="sf-ha">＋ יום</button></details>' +
      '<label class="sf-ao"' + (s.kind === 'flex' ? ' hidden' : '') + '>רישום יציאה מעצמה בסוף הסדר <select id="sf-ao">' + [['', 'לפי ברירת המחדל (' + (c.autoOut ? 'פועל' : 'כבוי') + ')'], ['1', 'כן'], ['0', 'לא, בסדר הזה רושמים ביד']].map(function (x) { return '<option value="' + x[0] + '"' + ((s.ao == null ? '' : s.ao ? '1' : '0') === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' +
      '<label class="sd-inl"><input type="checkbox" id="sf-bz"' + (s.bz ? ' checked' : '') + '> הסדר מתקיים גם בבין הזמנים</label>' +
      '<details class="sf-alt" id="sf-alt"' + ((s.alt || []).length ? ' open' : '') + '><summary>שעות שונות בתקופה מסוימת (אלול, בין הזמנים, שמחה)</summary><div id="sf-al">' + (s.alt || []).map(altRow).join('') + '</div><button type="button" class="a-btn is-s" id="sf-aa">＋ תקופה</button></details>' +
      '<label class="sd-inl"><input type="checkbox" id="sf-tanad"' + (tanadOn(s) && s.name ? ' checked' : !s.name && s.kind !== 'flex' ? ' checked' : '') + '> סימון ' + A.esc((MK.byId('tanad') || { name: 'תענ״ד' }).name) + ' בסדר הזה</label>' +
      (frames.length ? '<label>מסגרת <select id="sf-frame"><option value="">—</option>' + frames.map(function (f) { return '<option value="' + f.id + '"' + (s.frame === f.id ? ' selected' : '') + '>' + A.esc(f.name) + '</option>'; }).join('') + '</select></label>' : '') + '</div>';
    var kind = s.kind || 'fixed';
    var r = await A.dialog(s.id ? 'עריכת ' + s.name : 'הוספת סדר', b, s.id ? [['מחיקה', 'del']].concat(list().length > 1 ? [['מיזוג לסדר אחר', 'mrg']] : [], [['ביטול', ''], ['שמירה', 'ok']]) : [['ביטול', ''], ['הוספה', 'ok']], function (box) {
      box.querySelector('#sf-wh').addEventListener('click', function (e) { var q = e.target.closest('#sf-ha,[data-hdl]'); if (!q) return; if (q.id === 'sf-ha') box.querySelector('#sf-hl').insertAdjacentHTML('beforeend', whRow(5, {})); else q.closest('.wh-r').remove(); });
      box.querySelector('#sf-alt').addEventListener('click', function (e) { var q = e.target.closest('#sf-aa,[data-ad]'); if (!q) return; if (q.id === 'sf-aa') box.querySelector('#sf-al').insertAdjacentHTML('beforeend', altRow({})); else q.closest('.al-r').remove(); });
      box.querySelector('#sk').addEventListener('click', function (e) { var t = e.target.closest('[data-k]'); if (!t) return; kind = t.dataset.k; box.querySelectorAll('#sk button').forEach(function (x) { x.classList.toggle('is-on', x === t); }); box.querySelector('.sf-flex').hidden = kind !== 'flex'; box.querySelector('.sf-ao').hidden = kind === 'flex'; if (!s.id) { box.querySelector('#sf-tanad').checked = kind !== 'flex'; if (kind === 'flex') { var q0 = function (i, v) { var e = box.querySelector(i); if (!e.value) e.value = v; }; q0('#sf-name', 'סדר ג׳'); q0('#sf-from', '19:00'); q0('#sf-to', '02:00'); q0('#sf-max', '1:45'); } } });
    });
    var cf = await A.get('a:conf', {}); cf.sedarim = cf.sedarim || [];
    if (r.v === 'del') { if (await A.confirm('מחיקת סדר', 'למחוק את ״' + s.name + '״? הרישומים שכבר נשמרו נשארים, אבל לא יוצגו.')) { cf.sedarim = cf.sedarim.filter(function (x) { return x.id !== s.id; }); await A.set('a:conf', cf); A.refresh(); } return; }
    if (r.v === 'mrg') return mergeDialog(s);
    if (r.v !== 'ok') return;
    var q = function (id) { var e = r.box.querySelector(id); return e ? e.value.trim() : ''; }, hm = function (v) { if (!v) return 0; var m = String(v).match(/^(\d{1,2})(?::(\d{1,2}))?$/); return m ? (+m[1]) * 60 + (+(m[2] || 0)) : 0; };
    var o = { id: s.id || A.uid('s'), name: q('#sf-name') || 'סדר ' + A.gem(cf.sedarim.length + 1), kind: kind, from: q('#sf-from'), to: q('#sf-to'),
      days: [].slice.call(r.box.querySelectorAll('[data-wd]:checked')).map(function (x) { return +x.dataset.wd; }), since: q('#sf-since'), until: q('#sf-until') || undefined, frame: q('#sf-frame') || undefined,
      place: q('#sf-place') || undefined, phone: q('#sf-phone') || undefined, tanad: r.box.querySelector('#sf-tanad').checked,
      alt: [].slice.call(r.box.querySelectorAll('.al-r')).map(function (w) { var g = function (n) { return w.querySelector('[data-a="' + n + '"]'); }; return { f: g('f').value, t: g('t').value || g('f').value, from: g('from').value, to: g('to').value, off: g('off').checked || undefined, w: w.dataset.w ? w.dataset.w.split(',').map(Number) : undefined }; }).filter(function (x) { return x.f && (x.off || (x.from && x.to)); }) };
    r.box.querySelectorAll('[data-seat]').forEach(function (x) { if (x.value.trim()) o[x.dataset.seat] = x.value.trim(); }); if (!o.alt.length) delete o.alt; if (r.box.querySelector('#sf-bz').checked) o.bz = true;
    r.box.querySelectorAll('.wh-r').forEach(function (w) { var g = function (n) { return w.querySelector('[data-h="' + n + '"]').value; }; if (!g('from') || !g('to')) return; (o.wh = o.wh || {})[g('d')] = { from: g('from'), to: g('to') }; if (o.days.length && o.days.indexOf(+g('d')) < 0) o.days = o.days.concat(+g('d')).sort(); });
    if (kind !== 'flex' && q('#sf-ao')) o.ao = q('#sf-ao') === '1';
    if (kind === 'flex') { o.min = hm(q('#sf-min')); o.max = hm(q('#sf-max')); }
    else if (!o.from || !o.to) { A.toast('בסדר קבוע צריך שעת התחלה וסוף', 'error'); return sederDialog(o); }
    var i = cf.sedarim.findIndex(function (x) { return x.id === o.id; }); if (i >= 0) cf.sedarim[i] = o; else cf.sedarim.push(o);
    await A.set('a:conf', cf); A.refresh();
  }

  // ------------------------------------------------------------ מיזוג סדרים (וגם לייבוא מ״שמירת סדרים״)
  // רישום של סדר קבוע ⇄ גמיש, לפי הסדר שמקבל
  function conv(r, flex) {
    var o = Object.assign({}, r), l; if (flex && (r.in || r.more)) { l = (r.in ? [{ s: r.in, e: r.out || '' }] : []).concat(r.more || []); delete o.in; delete o.out; delete o.more; delete o.brk; o.list = (r.list || []).concat(l); if (r.brk) o.note = [r.note, 'הפסקה ' + r.brk + ' דקות'].filter(Boolean).join(' · '); }
    else if (!flex && (r.list || r.open)) { l = (r.list || []).concat(r.open ? [{ s: r.open, e: '' }] : []); delete o.list; delete o.open; if (l[0]) { o.in = l[0].s; if (l[0].e) o.out = l[0].e; } if (l.length > 1) o.more = l.slice(1); }
    return o;
  }
  // הסדר t מקבל את הימים, התאריכים והשעות של s, בלי לשנות את השעות שכבר קבועות בו. first — הרישום הראשון של s
  function absorb(t, s, first) {
    var h = function (x, w) { return (x.wh || {})[w] || { from: x.from, to: x.to }; }, same = function (a, b) { return a.from === b.from && a.to === b.to; }, all = [0, 1, 2, 3, 4, 5, 6], sd = s.days && s.days.length ? s.days : all, td = t.days && t.days.length ? t.days : all, fx = t.kind === 'flex' || s.kind === 'flex', old = t.since;
    sd.forEach(function (w) { if (td.indexOf(w) >= 0) return; t.days = t.days.concat(w).sort(); if (!fx && !same(h(s, w), t)) (t.wh = t.wh || {})[w] = h(s, w); });
    if (!first || !old || first >= old) return; var cut = A.add(old, -1), g = {}, add = []; t.since = first; if (fx) return;
    (s.alt || []).forEach(function (a) { if (a.f <= cut) add.push(Object.assign({}, a, { t: (a.t || a.f) > cut ? cut : a.t || a.f })); });
    sd.forEach(function (w) { var x = h(s, w); if (x.from && x.to && !same(x, h(t, w))) (g[x.from + '|' + x.to] = g[x.from + '|' + x.to] || []).push(w); });
    Object.keys(g).forEach(function (x) { x = x.split('|'); add.push({ f: first, t: cut, from: x[0], to: x[1], w: g[x.join('|')] }); }); if (add.length) t.alt = (t.alt || []).concat(add);
  }
  async function mergeDialog(s) {
    var o = list().filter(function (x) { return x.id !== s.id; }), r = await A.dialog('מיזוג ״' + s.name + '״ לסדר אחר', '<div class="a-form"><p>כל הרישומים של ״' + A.esc(s.name) + '״ יעברו לסדר שתבחרו, והסדר הזה יימחק מהרשימה.</p><label>להעביר אל <select id="mg-t">' + PL.opts(o.map(function (x) { return [x.id, x.name]; }), o[0].id) + '</select></label><p class="muted">יום שכבר רשום בסדר השני יישאר בו כמו שהוא. אפשר לבטל: הגדרות, ״ביטול השחזור או האיפוס האחרון״.</p></div>', [['ביטול', ''], ['מיזוג', 'ok']]); if (r.v !== 'ok') return;
    var undo = await AW.dump(), tid = r.box.querySelector('#mg-t').value, c = await A.get('a:conf', {}), t = c.sedarim.filter(function (x) { return x.id === tid; })[0], src = c.sedarim.filter(function (x) { return x.id === s.id; })[0], n = 0, both = 0, first = '', ks = (await A.keys()).filter(function (k) { return /^a:d:/.test(k); });
    for (var i = 0; i < ks.length; i++) { var M = await A.get(ks[i], {}), ch = false; Object.keys(M).forEach(function (k) {
      var d = M[k], q = d.s && d.s[s.id]; if (d.w && d.w[s.id]) { d.w[tid] = [d.w[tid], d.w[s.id]].filter(Boolean).join('\n'); delete d.w[s.id]; ch = true; }
      (d.ex || []).forEach(function (e) { if (e.sid === s.id) { e.sid = tid; ch = true; } }); if (!q) return; if (has(q) && has(d.s[tid])) { both++; return; }
      if (has(q) && (!first || k < first)) first = k; d.s[tid] = Object.assign({}, d.s[tid], conv(q, t.kind === 'flex'), has(q) ? { x: 1 } : {}); delete d.s[s.id]; if (has(q)) n++; ch = true; }); if (ch) await A.set(ks[i], M); }
    absorb(t, src, first); c.sedarim = c.sedarim.filter(function (x) { return x.id !== s.id; }); (c.mk || []).forEach(function (m) { if (m.sids && m.sids.indexOf(s.id) >= 0) { m.sids = m.sids.filter(function (x) { return x !== s.id && x !== tid; }).concat(tid); } });
    if (c.sdV && c.sdV.sids) c.sdV.sids = null; await A.set('a:conf', c); await A.set('b:undo', undo); A.toast((n === 1 ? 'רישום אחד הועבר' : n + ' רישומים הועברו') + ' אל ״' + t.name + '״' + (both ? '. ב־' + both + ' ימים שני הסדרים היו רשומים, ונשאר הרישום של ״' + t.name + '״' : ''), 'ok'); A.refresh();
  }

  // ------------------------------------------------------------ מילוי טווח
  async function rangeFill() {
    var ids = list(); if (!picked.length) return;
    var b = '<p>' + picked.length + ' ימים נבחרו (' + A.esc(A.heb(picked[0])) + ' – ' + A.esc(A.heb(picked[picked.length - 1])) + ').</p><label>סדר <select id="rf-s">' + ids.map(function (s) { return '<option value="' + s.id + '">' + A.esc(s.name) + '</option>'; }).join('') + '</select></label>' +
      '<div class="a-seg" id="rf-k"><button type="button" data-k="hours" class="is-on">כניסה ויציאה</button><button type="button" data-k="full">כל הסדר (לפי שעותיו)</button><button type="button" data-k="abs">חיסור</button><button type="button" data-k="clear">מחיקת הרישום</button></div>' +
      '<label>כניסה <input type="time" id="rf-in"></label><label>יציאה <input type="time" id="rf-out"></label><label>סיבה / הערה <input type="text" id="rf-why"></label><p class="muted">נרשם רק בימים שהסדר חל בהם.</p>';
    var k = 'hours', r = await A.dialog('מילוי שעות לטווח', b, [['ביטול', ''], ['מילוי', 'ok']], function (box) { box.querySelector('#rf-k').addEventListener('click', function (e) { var t = e.target.closest('[data-k]'); if (!t) return; k = t.dataset.k; box.querySelectorAll('#rf-k button').forEach(function (x) { x.classList.toggle('is-on', x === t); }); }); });
    if (r.v !== 'ok') return;
    var sid = r.box.querySelector('#rf-s').value, s = byId(sid), tin = r.box.querySelector('#rf-in').value, tout = r.box.querySelector('#rf-out').value, why = r.box.querySelector('#rf-why').value.trim(), n = 0;
    for (var i = 0; i < picked.length; i++) {
      var day0 = picked[i]; if (!on(day0).some(function (x) { return x.id === sid; })) continue; n++;
      await edit(day0, function (x) {
        x.s = x.s || {};
        if (k === 'clear') { delete x.s[sid]; return; }
        var o = x.s[sid] = x.s[sid] || {};
        if (k === 'abs') { o.abs = true; delete o.in; delete o.out; } else { delete o.abs; o.in = k === 'full' ? eff(day0, s).from : tin; o.out = k === 'full' ? eff(day0, s).to : tout; }
        if (why) o[k === 'abs' ? 'why' : 'note'] = why;
      });
    }
    A.toast('נרשם ב-' + n + ' ימים', 'ok'); picked = []; A.refresh();
  }

  // ------------------------------------------------------------ חיווט
  function wire(el) {
    el.onclick = async function (e) {
      if (await AW.plugClick(e)) return;
      var t = e.target.closest('[data-act],[data-day],[data-mode],[data-hesbon],[data-row]'); if (!t || t.closest('dialog')) return;
      var c = await A.get('a:conf', {}), mo = period();
      if (t.dataset.mode) { mode = t.dataset.mode; c.sdView = mode; await A.set('a:conf', c); return A.refresh(); }
      if (t.dataset.hesbon) return A.go('hesbon', { day: t.dataset.hesbon });
      if (t.dataset.row && mode === 'table' && !t.closest('td[data-sid]') && !e.target.closest('button')) {
        var k0 = t.dataset.row;
        if (e.shiftKey && picked.length) { var a = picked[picked.length - 1]; A.range(a < k0 ? a : k0, a < k0 ? k0 : a).forEach(function (x) { if (picked.indexOf(x) < 0) picked.push(x); }); }
        else { var j = picked.indexOf(k0); if (j >= 0) picked.splice(j, 1); else picked.push(k0); }
        picked.sort(); return A.refresh();
      }
      if (t.dataset.day && !t.dataset.act) return dayDialog(t.dataset.day, t.dataset.sid);
      if (await todayClick(e)) return;
      var act = t.dataset.act, today = A.today();
      if (act === 'prev') { anchor = mo.prev; return A.refresh(); }
      if (act === 'next') { anchor = mo.next; return A.refresh(); }
      if (act === 'today') { anchor = today; if (V().kind === 'custom') return setV({ kind: 'month' }); return A.refresh(); }
      if (act === 'view') return viewDialog();
      if (act === 'v-clear') { frameF = ''; return setV({ sids: null, days: null }); }
      if (act === 'v-use') { var w = (c.views || []).filter(function (x) { return x.id === t.dataset.id; })[0]; return w && setV({ kind: w.kind || 'month', from: w.from, to: w.to, sids: w.sids || null, days: w.days || null }); }
      if (act === 'v-del') { if (!(await A.confirm('מחיקת תצוגה', 'למחוק את התצוגה השמורה? הרישומים לא נמחקים.'))) return; c.views = c.views.filter(function (x) { return x.id !== t.dataset.id; }); await A.set('a:conf', c); return A.refresh(); }
      if (act === 'wizard') return window.AW && AW.wizard();
      if (act === 'r-pick') { var f = el.querySelector('#sd-r-from').value, g = el.querySelector('#sd-r-to').value; if (f && g) { picked = A.range(f < g ? f : g, f < g ? g : f); A.refresh(); } return; }
      if (act === 'r-clear') { picked = []; return A.refresh(); }
      if (act === 'r-fill') return rangeFill();
    };
    el.addEventListener('change', async function (e) {
      if (e.target.id === 'sd-frame') { frameF = e.target.value; return A.refresh(); }
      if (await markChange(e)) return;
      var g = e.target.closest('[data-goal]'); if (!g) return;
      await edit(gday(), function (x) { x.g = x.g || {}; if (g.checked) x.g[g.dataset.goal] = 1; else delete x.g[g.dataset.goal]; });
      A.refresh();
    });
  }

  A.page({ id: 'sedarim', title: 'שמירת סדרים', set: ['start', 'moed', 'sdview', 'marks', 'show', 'state', 'sedarim', 'track', 'goal', 'cal'], exp: ['sedarim'], render: render });
  async function markChange(e) { var m = e.target.dataset && e.target.dataset.mk && MK.byId(e.target.dataset.mk); if (!m) return false; await edit(A.today(), function (x) { MK.put(x, m, null, e.target.checked); }); A.refresh(); return true; }
  // הסדר שרץ עכשיו ועוד לא נרשמה בו כניסה או חיסור
  function running(k) { var n = A.nowMin(); return on(k).map(function (x) { return eff(k, x); }).filter(function (x) { var a = A.toMin(x.from), b = A.toMin(x.to), r = rec(k, x.id); return x.kind !== 'flex' && a != null && b != null && n >= a - 10 && n < (b < a ? b + 1440 : b) && !r.in && !r.abs; })[0]; }
  function enter(k, id, t, auto) { return edit(k, function (x) { x.s = x.s || {}; var o = x.s[id] = x.s[id] || {}; o.in = t; delete o.abs; }).then(function () { return auto === false ? null : A.set('a:ask', { k: k, id: id, t: t }); }); }
  // כניסה אוטומטית: אוצריא או התוסף נפתחו בזמן סדר. מחזיר { name, t } אם נרשם
  async function autoIn() {
    if (conf().autoIn === false) return null; var k = A.today(); await load([k]); var s = running(k); if (!s) return null;
    var t = A.hhmm(A.nowMin()); await enter(k, s.id, t); return { name: s.name, t: t };
  }
  // יציאה אוטומטית (#225): סדר שהסתיים, עם כניסה ובלי יציאה, נסגר בשעת הסיום שלו. ברירת המחדל ב-conf.autoOut, וכל סדר יכול לקבוע אחרת (s.ao)
  function outOn(s) { return s.ao == null ? !!conf().autoOut : !!s.ao; }
  async function autoOut() {
    if (!list().some(outOn)) return []; var t = A.today(), n = A.nowMin(), done = []; await load([A.add(t, -1), t]); for (var i = 0, ks = [A.add(t, -1), t]; i < 2; i++) { var k = ks[i], l = on(k).map(function (s) { return eff(k, s); }).filter(function (s) { var a = A.toMin(s.from), b = A.toMin(s.to), r = rec(k, s.id); if (!outOn(s) || s.kind === 'flex' || a == null || b == null || !r.in || r.out || r.abs || r.min) return false; if (b < a) b += 1440; return (k === t ? n : n + 1440) >= b && A.toMin(r.in) < b; }); if (l.length) { await edit(k, function (x) { l.forEach(function (s) { x.s[s.id].out = s.to; }); }); done = done.concat(l); } } return done;
  }
  // חלונית קופצת: לאשר את השעה, או לכתוב שעה אחרת — למי שהתחיל ללמוד לפני שפתח את המחשב
  async function askIn() {
    var k = A.today(); await load([k]); var q = await A.get('a:ask', null), s, t, reg = false;
    if (q && q.k === k && (s = byId(q.id)) && rec(k, s.id).in === q.t) { s = eff(k, s); t = q.t; reg = true; } else { s = running(k); if (!s || conf().remind === false) { if (q) await A.set('a:ask', null); return; } t = A.hhmm(A.nowMin()); }
    await A.set('a:ask', null);
    var early = s.from && A.toMin(t) > A.toMin(s.from), r = await A.dialog('כניסה ל' + s.name, '<p class="ask-l">' + (reg ? 'נרשמה כניסה עם פתיחת אוצריא. מתי התחלת ללמוד?' : s.name + ' התחיל ב־' + A.esc(s.from) + '. מתי נכנסת?') + '</p><div class="ask-o"><button type="button" class="ask-b" data-v="now">' + IC('check') + '<b>נכנסתי ב־<span class="ltr">' + t + '</span></b><small>' + (reg ? 'לאשר את מה שנרשם' : 'עכשיו') + '</small></button>' +
      '<div class="ask-b is-time">' + IC('clock') + '<b>התחלתי בשעה אחרת</b><span><input type="time" id="ask-t" value="' + (early ? s.from : t) + '"> <button type="button" class="a-btn is-s is-pri" data-v="at">רישום</button></span></div></div>', [['לא נכנסתי', 'no'], ['סגירה', '']]);
    if (r.v === 'now') await enter(k, s.id, t, false); else if (r.v === 'at') { var v = r.box.querySelector('#ask-t').value; if (v) await enter(k, s.id, v, false); } else if (r.v === 'no') await edit(k, function (x) { if (x.s && x.s[s.id]) delete x.s[s.id].in; }); else return;
    A.refresh();
  }
  // לעמוד הבית: סדר שהתחיל בלי כניסה, וירידה בזמן הלימוד שלושה שבועות ברצף
  async function notices() {
    var c = conf(), o = [], k = A.today(), n = A.nowMin();
    if (c.remind !== false) on(k).map(function (x) { return eff(k, x); }).forEach(function (s) { var a = A.toMin(s.from), b = A.toMin(s.to), r = rec(k, s.id); if (s.kind !== 'flex' && a != null && b != null && n > a + ((c.late && c.late.grace) || 0) && n < (b < a ? b + 1440 : b) && !r.in && !r.abs) o.push({ id: 'in-' + s.id, go: 'sedarim', f: '#sd-today', h: '<b>' + A.esc(s.name) + '</b> התחיל ב־<span class="ltr">' + A.esc(s.from) + '</span>, ועוד לא נרשמה כניסה' }); });
    if (c.decline !== false) { var e = A.add(k, -A.wd(k) - 1), w = []; await PL.loadAll(A.range(A.add(e, -27), e)); for (var i = 3; i >= 0; i--) w.push(summary(A.range(A.add(e, -7 * i - 6), A.add(e, -7 * i))).min); if (w[0] > w[1] && w[1] > w[2] && w[2] > w[3] && w[3] > 0) o.push({ id: 'decl', go: 'graphs', f: '#gr-parts', h: 'זמן הלימוד יורד שלושה שבועות ברצף: ' + w.map(A.dur).join(' ← ') }); }
    return o;
  }
  // רישום כניסה/יציאה של היום — גם מעמוד הבית
  async function todayClick(e) {
    var t = e.target.closest('[data-act]'), today = A.today(); if (!t) return false; var act = t.dataset.act, id = t.dataset.id;
    if (act === 'add-seder') { await sederDialog(); return true; }
    if (act === 'open') { if (A.cur() !== 'sedarim') await A.go('sedarim', { day: today }); await dayDialog(today, id); return true; }
    if (act === 'unwas') { await edit(today, function (x) { var o = x.s && x.s[id]; if (o) { delete o.in; delete o.out; delete o.min; delete o.more; } }); A.refresh(); return true; }
    if (act === 'in' || act === 'out') { await edit(today, function (x) { x.s = x.s || {}; var o = x.s[id] = x.s[id] || {}; o[act] = A.hhmm(A.nowMin()); delete o.abs; }); A.refresh(); return true; }
    if (act === 'was') { var fs = on(today).map(function (s) { return eff(today, s); }).filter(function (s) { return (!id || s.id === id) && canFull(today, s); }); if (fs.length) await markFull(today, fs); A.refresh(); return true; }
    if (act === 'why') { var w0 = rec(today, id), wq = await A.dialog(w0.abs ? 'סיבת החיסור' : 'סיבת האיחור', '<div class="a-form"><label>הסיבה <input type="text" id="wy-t" value="' + A.esc(w0.why || '') + '"></label></div>', [['ביטול', ''], ['שמירה', 'ok']]); if (wq.v === 'ok') { var wv = wq.box.querySelector('#wy-t').value.trim(); await edit(today, function (x) { var o = x.s[id]; if (wv) o.why = wv; else delete o.why; }); A.refresh(); } return true; }
    if (act === 'at-in' || act === 'at-out') { var q = await A.dialog(act === 'at-in' ? 'נכנסתי בשעה' : 'יצאתי בשעה', '<div class="a-form"><label>שעה <input type="time" id="at-t" value="' + A.hhmm(A.nowMin()) + '"></label></div>', [['ביטול', ''], ['רישום', 'ok']]), tv = q.box.querySelector('#at-t').value; if (q.v === 'ok' && tv) { await edit(today, function (x) { x.s = x.s || {}; var o = x.s[id] = x.s[id] || {}; o[act.slice(3)] = tv; delete o.abs; }); A.refresh(); } return true; }
    if (act === 'flex-toggle') { await edit(today, function (x) { x.s = x.s || {}; var o = x.s[id] = x.s[id] || {}; if (o.open) { (o.list = o.list || []).push({ s: o.open, e: A.hhmm(A.nowMin()) }); delete o.open; } else o.open = A.hhmm(A.nowMin()); }); A.refresh(); return true; }
    return false;
  }
  return { has: has, conv: conv, absorb: absorb, start: start, list: list, on: on, byId: byId, load: load, day: day, rec: rec, edit: edit, minutes: minutes, spans: spans, tSpans: tSpans, parts: parts, over: over, absText: absText, sNotes: sNotes, dayMin: dayMin, timerMin: timerMin, summary: summary, todayBar: todayBar, sumRow: sumRow, todayClick: todayClick, tanadOn: tanadOn, status: status, grades: grades, gradeAt: gradeAt, eff: eff, goalOf: goalOf, goalMin: goalMin, goalMode: goalMode, markChange: markChange, autoIn: autoIn, autoOut: autoOut, outOn: outOn, goalDue: goalDue, gday: gday, goalSince: goalSince, goalStart: goalStart, askIn: askIn, running: running, enter: enter, notices: notices, KINDS: KINDS, resetMode: function () { mode = null; }, lateBy: lateBy, sederDialog: sederDialog, dayDialog: dayDialog };
})();
