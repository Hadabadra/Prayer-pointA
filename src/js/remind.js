/* אברך — תזכורות במגש המערכת (notifications.scheduleSystem): אירועים, משימות, תכנון לימוד ודיווח חודשי.
   בכל סנכרון מבטלים את מה שתוזמן ומתזמנים מחדש את 14 הימים הקרובים. */
'use strict';

var RM = (function () {
  var timer = null, KEYS = /^a:(events|tasks|plan|conf|frames|sp|kab|al|tef|hn)$/;
  function conf() { return A.peek('a:conf') || {}; }
  function id(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) & 0x3fffffff; return h || 1; }
  function at(k, t) { var p = k.split('-'), m = A.toMin(t); return new Date(+p[0], +p[1] - 1, +p[2], Math.floor(m / 60), m % 60); }
  async function list() {
    var t = A.today(), days = A.range(t, A.add(t, 14)), als = await A.get('a:al', []), o = [], push = function (key, k, tm, title, body) { if (at(k, tm) > new Date()) o.push({ key: key + k, when: at(k, tm), title: title, body: body }); };
    var evs = await A.get('a:events', []), tasks = await A.get('a:tasks', []), plans = await A.get('a:plan', []), frames = await A.get('a:frames', []), ol = conf().ol || {}, kd = await KB.data(), kabs = A.hidden('kab') ? [] : kd.list.filter(function (x) { return x.rem; });
    days.forEach(function (k) {
      evs.forEach(function (e) {
        if (PL.occurs(e, k) && !(e.done && e.done[k])) { if (e.time) { var m = A.toMin(e.time); push('e' + e.id, k, A.hhmm(Math.max(0, m - (e.bef == null ? 30 : e.bef))), e.title, 'היום ב־' + e.time + (e.ref ? '. ' + BK.name(e.ref) : e.material ? '. ' + e.material : '')); } else if (e.rep !== 'day' && e.rep !== 'days') push('e' + e.id, k, '09:00', e.title, 'היום'); }
        if (e.rep !== 'day' && e.rep !== 'days') [e.remind].concat(e.more || []).forEach(function (n, i, z) { if (n && z.indexOf(n) === i && PL.occurs(e, A.add(k, n))) push('f' + (i ? i : '') + e.id, k, '09:00', e.title, 'בעוד ' + (n === 1 ? 'יום' : n + ' ימים') + (e.material ? '. החומר: ' + e.material : '')); });
      });
      tasks.forEach(function (x) { if (!x.done && x.due === k) push('t' + x.id, k, '09:00', 'משימה להיום', x.t); });
      plans.forEach(function (p) { if (p.remind && ST.isDay(p, k) && !(k === t && (p.log || {})[k])) push('p' + p.id, k, p.remind, p.name, 'הלימוד של היום: ' + ST.todayText(p)); });
      kabs.forEach(function (x) { if (KB.on(x, k) && !((kd.log[k] || {})[x.id])) KB.times(x).forEach(function (tm, i) { push('k' + x.id + (i || ''), k, tm, 'קבלה', x.t); }); });
      if (A.num(k) - A.num(t) < 3) { als.forEach(function (x) { if (AL.due(x, k)) push('al' + x.id, k, x.t, x.n, 'תזכורת של ' + x.t); }); MK.pops().forEach(function (m) { push('mk' + m.id, k, m.time, m.name, m.ref ? BK.name(m.ref) : 'הגיעה השעה'); }); }
      var h = A.hebParts(k), last = A.hebParts(A.add(k, 1)).d === 1;
      if (ol.on && ol.rem !== false && (last ? !OL.sent(k) : h.d === 4 && !OL.sent(A.month(k).prev))) push('ol', k, last ? '20:00' : '12:00', 'מקבלי עול תורה', last ? 'סוף החודש — לדווח את שעות הלימוד' : 'מחר ה׳ בחודש, היום האחרון לדיווח על החודש שעבר');
      frames.forEach(function (f) { if ((f.report || f.mail) && f.repDay && last) push('r' + f.id, k, '20:00', f.name, 'סוף החודש — לשלוח את הדיווח לכולל'); });
    });
    if (conf().nd) for (var ni = 0; ni < 4; ni++) (await ND.due(days[ni])).forEach(function (x) { push('nd' + x.id, days[ni], x.t, 'תזכורת למילוי', ND.text(x)); });
    (await TF.due(days.slice(0, 5))).forEach(function (q) { if (q.x.bef == null || q.x.pop) return; push('tf' + q.x.id, q.k, A.hhmm(Math.max(0, q.m - q.x.bef)), q.x.n + ' ב־' + A.hhmm(q.m), q.x.p || 'זמן תפילה'); });
    if (!conf().spOff) { var spd = (await A.get('a:sp', {})).done || {}; SP.runs(t, A.add(t, 17)).forEach(function (r) { var k = A.add(r.from, -SP.LEAD); if (k >= t && !spd[r.t + '|' + r.from] && !(conf().hg || {})[r.t]) push('sp' + r.t, k, '20:00', 'מתקרב: ' + r.n, 'מה היעד והתכנון לימים האלה?'); }); }
    return o.sort(function (a, b) { return a.when - b.when; }).slice(0, 40);
  }
  async function sync() {
    if (window.AVRECH_STANDALONE || !A.has()) return 0; await A.raw('notifications.cancelAll', {});
    if (conf().sys === false) return 0; var l = await list(), n = 0;
    for (var i = 0; i < l.length; i++) { var r = await A.raw('notifications.scheduleSystem', { id: id(l[i].key), title: 'אברך · ' + l[i].title, body: l[i].body, scheduledTime: l[i].when.toISOString() }); if (r.ok) n++; else if (i === 0 && /permission/.test(r.error)) return -1; }
    return n;
  }
  function later() { clearTimeout(timer); timer = setTimeout(function () { sync().catch(function () {}); }, 4000); }
  A.onSet(function (k) { if (KEYS.test(k)) later(); });
  return { sync: sync, later: later, list: list };
})();
