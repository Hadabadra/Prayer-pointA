/* אברך — ימים מיוחדים: יומיים לפני ערב חג, חג, חול המועד, חנוכה, פורים, צום ובין הזמנים שואלים מה היעד ומה מתכננים ללמוד.
   a:conf.gd = { 'YYYY-MM-DD': { m: דקות, n: תכנון } } — רק הפעם · a:conf.hg = { <סוג>: { m, n } } — קבוע לסוג הזה · a:conf.spOff — לא לשאול
   a:sp = { done: { '<סוג>|<תאריך התחלה>': 1 }, later: יום } */
'use strict';

var SP = (function () {
  var T = [['erev', 'ערב חג'], ['yt', 'חג'], ['chm', 'חול המועד'], ['han', 'חנוכה'], ['pur', 'פורים'], ['fast', 'צום'], ['bz', 'בין הזמנים']], LEAD = 2;
  function conf() { return A.peek('a:conf') || {}; }
  function type(k) {
    var x = HD.info(k), n = (x && x.n) || ''; if (x && x.t === 'yt') return 'yt'; if (A.wd(k) === 6) return ''; if (x && x.t) return x.t;
    if (n === 'חנוכה') return 'han'; if (/פורים/.test(n)) return 'pur'; if (/^(?:צום|עשרה|תענית|י״ז|תשעה)/.test(n)) return 'fast'; return HD.off(k) === 'bz' ? 'bz' : '';
  }
  function tname(t) { return (T.filter(function (x) { return x[0] === t; })[0] || ['', ''])[1]; }
  // היעד והתכנון ליום: רק הפעם גובר על הקבוע לסוג
  function of(k) { var c = conf(), a = (c.gd || {})[k]; if (a) return a; var t = c.hg && type(k); return (t && c.hg[t]) || null; }
  // רצפים של אותו סוג יום: { t, from, to, days, n: שם }. שבת שבאמצע רצף לא קוטעת אותו
  function runs(a, z) {
    var o = [], cur = null, gap = 0; A.range(a, z).forEach(function (k) { var t = type(k); if (!t) { if (++gap > 1 || A.wd(k) !== 6) cur = null; return; } gap = 0;
      if (cur && cur.t === t) { cur.to = k; cur.days.push(k); } else { var x = HD.info(k); cur = { t: t, from: k, to: k, days: [k], n: t === 'bz' ? 'בין הזמנים' : (x && x.n) || tname(t) }; o.push(cur); } }); return o;
  }
  // הימים המיוחדים הקרובים שעוד לא נענו: מתחילים תוך יומיים, ומה שממשיך ברצף אחריהם
  async function pending() {
    if (conf().spOff) return []; var t = A.today(), s = await A.get('a:sp', {}), l = runs(A.add(t, -31), A.add(t, 31)).filter(function (r) { return r.to >= t; }), o = [], end = A.add(t, LEAD);
    l.forEach(function (r) { if (r.from > end) return; if (r.from >= t || r.t !== 'bz') { o.push(r); end = A.add(r.to, r.t === 'bz' ? 0 : 1); } else if (!o.length) o.push(r); });
    return o.filter(function (r) { return r.from >= A.add(t, -1) && !((s.done || {})[r.t + '|' + r.from]) && !(conf().hg || {})[r.t]; });
  }
  function when(r) { return A.heb(r.from) + (r.to !== r.from ? ' – ' + A.heb(r.to) : '') + ' (' + A.DOWS[A.wd(r.from)] + (r.to !== r.from ? '–' + A.DOWS[A.wd(r.to)] : '') + ')'; }
  async function edit(l, auto) {
    var c = await A.get('a:conf', {}), t = A.today(); l = l || runs(t, A.add(t, 200)).slice(0, 6); if (!l.length) return A.toast('לא נמצאו ימים מיוחדים בתקופה הקרובה', '');
    var r = await A.dialog('יעד ותכנון לימים הקרובים', '<div class="a-form"><p>' + (auto ? 'מתקרבים ימים שהסדר בהם שונה. ' : '') + 'מה היעד, ומה מתכננים ללמוד? אפשר למלא רק חלק.</p>' + l.map(function (x, i) { var v = of(x.from) || {}, kp = !(c.gd || {})[x.from] && (c.hg || {})[x.t]; return '<fieldset class="sd-fs"><legend>' + A.esc(x.n + ' · ' + when(x)) + '</legend><label>יעד ליום (שעות) <input type="number" min="0" max="24" step="0.25" data-sm="' + i + '" value="' + (v.m == null ? '' : v.m / 60) + '" placeholder="כרגיל"></label><label>מה ללמוד <input type="text" maxlength="200" data-sn="' + i + '" value="' + A.esc(v.n || '') + '" placeholder="למשל: הלכות החג, חזרה על הפרק"></label><label>תוקף <select data-sk="' + i + '">' + PL.opts([['once', 'רק הפעם'], ['keep', 'קבוע, בכל ' + tname(x.t)]], kp ? 'keep' : 'once') + '</select></label></fieldset>'; }).join('') +
      (auto ? '<label class="sd-inl"><input type="checkbox" id="sp-off"> לא לשאול לפני ימים מיוחדים</label>' : '') + '</div>', auto ? [['מחר', 'later'], ['בלי יעד מיוחד', 'none'], ['שמירה', 'ok']] : [['ביטול', ''], ['שמירה', 'ok']]);
    var s = await A.get('a:sp', {}); if (auto && r.box.querySelector('#sp-off').checked) { c.spOff = true; await A.set('a:conf', c); if (r.v !== 'ok') return; }
    if (auto && (r.v === 'later' || !r.v)) { s.later = t; await A.set('a:sp', s); return; }
    if (r.v === 'ok') { l.forEach(function (x, i) { var g = function (a) { return r.box.querySelector('[data-' + a + '="' + i + '"]').value.trim(); }, m = g('sm'), n = g('sn'), v = {}; if (m !== '') v.m = Math.round(+m * 60); if (n) v.n = n; var any = m !== '' || n; c.gd = c.gd || {}; c.hg = c.hg || {};
        if (g('sk') === 'keep') { x.days.forEach(function (k) { delete c.gd[k]; }); if (any) c.hg[x.t] = v; else delete c.hg[x.t]; } else x.days.forEach(function (k) { if (any) c.gd[k] = v; else delete c.gd[k]; }); }); await A.set('a:conf', c); A.toast('היעד והתכנון נשמרו', 'ok'); }
    if (r.v) { s.done = s.done || {}; l.forEach(function (x) { s.done[x.t + '|' + x.from] = 1; }); await A.set('a:sp', s); } A.refresh();
  }
  // בפתיחת התוסף: פעם ביום, עד שעונים
  async function ask() { var l = await pending(), s = await A.get('a:sp', {}); if (!l.length || s.later === A.today() || document.querySelector('.a-dlg-bg')) return; return edit(l, true); }
  async function alert() { var l = await pending(); return l.length ? { id: 'sp', go: 'goals', f: '#gl-sp', h: 'מתקרב: <b>' + A.esc(l[0].n) + '</b>. מה היעד והתכנון?' } : null; }
  function todayHtml() { var v = of(A.today()); return v && v.n ? '<p class="sp-day"><b>התכנון להיום:</b> ' + A.esc(v.n) + '</p>' : ''; }
  function card() {
    var c = conf(), t = A.today(), l = runs(t, A.add(t, 200)).slice(0, 6), hg = c.hg || {}, goal = function (v) { return v ? [v.m != null ? A.dur(v.m) + ' ליום' : '', v.n].filter(Boolean).join(' · ') : ''; };
    return '<section class="a-card" id="gl-sp"><h3>ערבי חג, חגים ובין הזמנים</h3><p class="muted">יומיים לפני כל אחד מהימים האלה התוסף שואל מה היעד ומה מתכננים ללמוד.</p>' + (l.length ? '<table class="a-table"><tr><th>מתי</th><th>היעד והתכנון</th></tr>' + l.map(function (x) { var v = of(x.from); return '<tr><td><b>' + A.esc(x.n) + '</b><br><small class="muted">' + A.esc(when(x)) + '</small></td><td>' + (v ? A.esc(goal(v)) + (!(c.gd || {})[x.from] ? ' <small class="muted">(קבוע)</small>' : '') : '<span class="muted">כרגיל</span>') + '</td></tr>'; }).join('') + '</table>' : '') +
      '<p><button type="button" class="a-btn" data-sp="edit">קביעת יעד ותכנון</button> ' + Object.keys(hg).map(function (k) { return '<span class="sd-chip">קבוע ל' + A.esc(tname(k)) + ' <button type="button" class="a-link" data-sp="del" data-t="' + k + '" title="ביטול">' + IC('x') + '</button></span>'; }).join(' ') + '</p><label class="sd-inl"><input type="checkbox" class="sw" data-spoff="1"' + (c.spOff ? '' : ' checked') + '> לשאול יומיים קודם</label></section>';
  }
  async function click(e) { var b = e.target.closest('[data-sp]'); if (!b) return false; if (b.dataset.sp === 'edit') { await edit(); return true; } var c = await A.get('a:conf'); delete c.hg[b.dataset.t]; await A.set('a:conf', c); A.refresh(); return true; }
  async function change(e) { if (!e.target.dataset.spoff) return false; var c = await A.get('a:conf'); c.spOff = !e.target.checked; await A.set('a:conf', c); return true; }
  return { type: type, of: of, runs: runs, pending: pending, edit: edit, ask: ask, alert: alert, card: card, click: click, change: change, todayHtml: todayHtml, LEAD: LEAD };
})();
