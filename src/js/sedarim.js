/* אברך — שמירת סדרים. נכתב מאפס ב-0.1.0 (הרעיון: התוסף ״שמירת סדרים״).
   סדר קבוע: שעות התחלה וסוף, ימים בשבוע, ״ממתי״; ביום — כניסה, יציאה, חיסור (וסיבה), הערה, תענ״ד.
   סדר גמיש: טווח שעות אפשרי, מינימום ומקסימום; ביום — רשימת קטעים {s,e} או כמות דקות.
   סימונים יומיים: מוסר בוקר/ערב, יעדים אישיים עם ✓, הערה ליום. */
'use strict';

var SD = (function () {
  function conf() { return A.peek('a:conf') || {}; }
  function list() { return conf().sedarim || []; }
  // תענ״ד לכל סדר: ברירת המחדל — סדר ג׳ וסדר גמיש כבויים
  function tanadOn(s) { var c = conf(); if (c.marks && c.marks.tanad === false) return false; return s.tanad == null ? !(s.kind === 'flex' || /ג[׳']?$/.test(s.name || '')) : !!s.tanad; }
  // הסדרים לתצוגה: סינון לפי מסגרת, ומיון לפי סדר המסגרות
  function shown() {
    var fr = A.peek('a:frames') || [], pos = function (s) { var i = fr.findIndex(function (f) { return f.id === s.frame; }); return i < 0 ? 99 : i; }, l = list().slice();
    if (frameF) l = l.filter(function (s) { return s.frame === frameF; });
    if (conf().sdSort === 'frame') l = l.map(function (s, i) { return [pos(s), i, s]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; });
    return l;
  }
  function shownOn(k) { var a = on(k); return shown().filter(function (s) { return a.indexOf(s) >= 0; }); }
  function byId(id) { return list().filter(function (s) { return s.id === id; })[0]; }
  // הסדרים של יום מסוים: לפי ימי השבוע ו״ממתי״ / ״עד מתי״
  function on(k) { var w = A.wd(k); return list().filter(function (s) { return (!s.since || k >= s.since) && (!s.until || k <= s.until) && (!s.days || !s.days.length || s.days.indexOf(w) >= 0); }); }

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
    var r = rec(k, s.id), now = k === A.today() ? A.hhmm(A.nowMin()) : null;
    if (r.abs) return 0;
    if (s.kind === 'flex') {
      var t = r.min || 0; (r.list || []).forEach(function (x) { t += A.span(x.s, x.e); });
      if (r.open) t += A.span(r.open, now || r.open);
      return s.max ? Math.min(t, s.max) : t;
    }
    if (!r.in) return r.min || 0;
    var a = A.toMin(r.in), b = A.toMin(r.out || now || s.to), f = A.toMin(s.from), e = A.toMin(s.to);
    if (a == null || b == null) return 0;
    if (f != null && e != null) { if (e < f) e += 1440; if (b < a) b += 1440; if (a < f - 180) { a += 1440; b += 1440; } a = Math.max(a, f); b = Math.min(b, e); }
    else if (b < a) b += 1440;
    return Math.max(0, b - a - (r.brk || 0));
  }
  // מצב הסדר: 'full' | 'late' | 'part' | 'abs' | 'none' | 'future'
  function status(k, s) {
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
  var ST = { full: ['✓', 'מלא'], late: ['⏱', 'איחור'], part: ['◐', 'חלקי'], abs: ['✕', 'חיסור'], none: ['·', 'לא נרשם'], future: ['', ''] };
  function timerMin(k) { var t = ((A.peek('a:tl:' + A.ym(k)) || {})[k]) || []; return t.reduce(function (a, x) { return a + (x.m || 0); }, 0); }
  function dayMin(k) { return on(k).reduce(function (a, s) { return a + minutes(k, s); }, 0) + (conf().goal && conf().goal.timerCounts !== false ? timerMin(k) : 0); }
  function lateBy(k, s) { var r = rec(k, s.id); if (!r.in || !s.from) return 0; var l = A.toMin(r.in) - A.toMin(s.from); if (l < -180) l += 1440; return Math.max(0, l); }

  // סיכום תקופה — לשורת הסיכום שמעל הטבלה, למסגרות ולייצוא
  function summary(keys, onlyIds) {
    var o = { min: 0, days: 0, full: 0, late: 0, big: 0, part: 0, abs: 0, lateMin: 0, musar: 0, tanad: 0, goals: 0, goalsAll: 0, goalDays: 0 }, today = A.today(), c = conf();
    keys.forEach(function (k) {
      if (k > today) return;
      var dm = 0, d = day(k);
      on(k).forEach(function (s) {
        if (onlyIds && onlyIds.indexOf(s.id) < 0) return;
        var st = status(k, s), m = minutes(k, s); dm += m;
        if (st === 'full') o.full++; else if (st === 'late') { o.late++; o.lateMin += lateBy(k, s); if (c.late && c.late.big && lateBy(k, s) > c.late.big) o.big++; } else if (st === 'part') o.part++; else if (st === 'abs') o.abs++;
        if (rec(k, s.id).tanad) o.tanad++;
      });
      if (!onlyIds) dm += timerMin(k);
      o.min += dm; if (dm) o.days++;
      if (d.musar && (d.musar.am || d.musar.pm)) o.musar++;
      var gs = c.goals || []; if (gs.length) { o.goalsAll += gs.length; gs.forEach(function (g) { if (d.g && d.g[g.id]) o.goals++; }); }
      if (c.goal && c.goal.daily && dm >= c.goal.daily) o.goalDays++;
    });
    return o;
  }

  // ------------------------------------------------------------ עמוד
  var mode = null, anchor = A.today(), picked = [], frameF = '';
  function chip(k, s) {
    var st = status(k, s), m = minutes(k, s), r = rec(k, s.id);
    return '<span class="sd-chip is-' + st + '" title="' + A.esc(s.name + ' — ' + ST[st][1] + (m ? ' · ' + A.dur(m) : '') + (r.why ? ' · ' + r.why : '') + (r.note ? ' · ' + r.note : '')) + '"><b>' + A.esc(short(s.name)) + '</b>' + (st === 'future' ? '' : ST[st][0]) + (r.tanad && conf().marks && conf().marks.tanadBoard !== false ? '<i>ת</i>' : '') + (r.note || r.why ? '<i>✎</i>' : '') + '</span>';
  }
  function short(n) { n = String(n || '').replace(/^סדר\s+/, '').replace(/\s*\(.*$/, ''); return n.length > 6 ? n.slice(0, 6) : n; }

  function sumRow(o, keys) {
    var c = conf(), g = c.goal && c.goal.daily, past = keys.filter(function (k) { return k <= A.today(); }).length;
    var cell = function (v, l, cls) { return '<div class="sd-sum' + (cls ? ' ' + cls : '') + '"><b>' + v + '</b><span>' + l + '</span></div>'; };
    return '<div class="sd-sums" id="sd-sums">' + cell(A.dur(o.min), 'שעות לימוד') + cell(o.days + '/' + past, 'ימים עם לימוד') + cell(o.full, 'סדרים מלאים', 'is-full') +
      cell(o.late, 'איחורים' + (o.lateMin ? ' (' + A.dur(o.lateMin) + ')' : '') + (o.big ? ', מהם גדולים: ' + o.big : ''), 'is-late') + cell(o.part, 'חלקיים', 'is-part') + cell(o.abs, 'חיסורים', 'is-abs') +
      (c.marks && c.marks.tanad !== false ? cell(o.tanad, 'תענ״ד') : '') + (c.marks && c.marks.musar !== false ? cell(o.musar, 'ימים עם מוסר') : '') +
      (g ? cell(o.goalDays + '/' + past, 'ימים ביעד (' + A.dur(g) + ')') : '') + (o.goalsAll ? cell(Math.round(100 * o.goals / o.goalsAll) + '%', 'יעדים אישיים ✓') : '') + '</div>';
  }

  function todayBar() {
    var k = A.today(), c = conf(), g = (c.goal && c.goal.daily) || 0, m = dayMin(k), ss = on(k);
    var h = '<div class="a-card sd-today" id="sd-today"><div class="sd-today-h"><b>היום — ' + A.esc(A.heb(k)) + '</b>' +
      (g ? '<span class="sd-goal"><span class="sd-goal-bar"><i style="width:' + Math.min(100, Math.round(100 * m / g)) + '%"></i></span> ' + A.dur(m) + ' מתוך ' + A.dur(g) + '</span>' : '<span class="muted">' + A.dur(m) + ' לימוד היום</span>') + '</div><div class="sd-today-b">';
    if (!ss.length) h += '<span class="muted">אין סדרים היום. </span><button type="button" class="a-link" data-act="add-seder">הוספת סדר</button>';
    ss.forEach(function (s) {
      var r = rec(k, s.id);
      if (s.kind === 'flex') h += '<span class="sd-pill"><b>' + A.esc(s.name) + '</b> ' + A.dur(minutes(k, s)) + ' <button type="button" class="a-btn is-s" data-act="flex-toggle" data-id="' + s.id + '">' + (r.open ? '⏹ יצאתי' : '▶ נכנסתי') + '</button></span>';
      else h += '<span class="sd-pill"><b>' + A.esc(s.name) + '</b> <span class="ltr">' + A.esc(s.from || '') + '–' + A.esc(s.to || '') + '</span> ' +
        (r.abs ? '<span class="sd-chip is-abs">חיסור</span>' : !r.in ? '<button type="button" class="a-btn is-s is-pri" data-act="in" data-id="' + s.id + '">נכנסתי</button>' : !r.out ? '<span class="ltr">' + r.in + '</span> <button type="button" class="a-btn is-s" data-act="out" data-id="' + s.id + '">יצאתי</button>' : '<span class="ltr">' + r.in + '–' + r.out + '</span>') + '</span>';
    });
    var gs = c.goals || [], d = day(k);
    if (gs.length) h += '<span class="sd-goals">' + gs.map(function (x) { return '<label class="sd-gl"><input type="checkbox" data-goal="' + x.id + '"' + (d.g && d.g[x.id] ? ' checked' : '') + '> ' + A.esc(x.text) + '</label>'; }).join('') + '</span>';
    return h + '</div></div>';
  }

  async function render(el, opts) {
    var c = conf(); if (opts && opts.day) anchor = opts.day;
    mode = mode || c.sdView || 'board';
    var mo = A.month(anchor, c.calendar), keys = mo.keys;
    await load(keys.concat([A.today()])); for (var i = 0, ms = A.yms(keys); i < ms.length; i++) await A.get('a:tl:' + ms[i], {});
    var fr = await A.get('a:frames', []); if (frameF && !fr.some(function (f) { return f.id === frameF; })) frameF = '';
    var o = summary(keys, frameF ? shown().map(function (s) { return s.id; }) : null);
    var h = '<div class="a-head"><h2>שמירת סדרים</h2><div class="a-tools">' +
      '<button type="button" class="a-btn" data-act="prev" title="חודש קודם">›</button><b class="a-mlabel">' + A.esc(mo.label) + '</b><button type="button" class="a-btn" data-act="next" title="חודש הבא">‹</button>' +
      '<button type="button" class="a-btn" data-act="today">היום</button><span class="a-seg" id="sd-mode"><button type="button" data-mode="board" class="' + (mode === 'board' ? 'is-on' : '') + '">לוח</button><button type="button" data-mode="table" class="' + (mode === 'table' ? 'is-on' : '') + '">טבלה</button></span>' +
      (fr.length ? '<select id="sd-frame" title="הצגה לפי מסגרת"><option value="">כל המסגרות</option>' + fr.map(function (f) { return '<option value="' + f.id + '"' + (frameF === f.id ? ' selected' : '') + '>' + A.esc(f.name) + '</option>'; }).join('') + '</select>' : '') +
      '<button type="button" class="a-btn" data-act="add-seder" id="sd-add">＋ סדר</button></div></div>';
    h += '<p class="sd-easy">לשימוש קל ונוח — רק שמירת סדרים, בלי שאר העמודים: ' + AW.plugLink('com.otzaria.seder-tracker', 'התוסף ״שמירת סדרים״', 'a-btn is-s') + ' <span class="muted">אם אינו מותקן, ייפתח דף ההתקנה בחנות.</span></p>' + todayBar() + sumRow(o, keys);
    if (!list().length) h += '<div class="a-card a-empty">עדיין לא הוגדרו סדרים. <button type="button" class="a-btn is-pri" data-act="add-seder">הוספת סדר ראשון</button> או <button type="button" class="a-link" data-act="wizard">אשף ההגדרה</button></div>';
    else h += mode === 'table' ? table(keys) : board(keys);
    h += '<p class="a-print-foot print-only">' + A.esc(A.foot()) + '</p>';
    el.innerHTML = h; wire(el);
  }

  function board(keys) {
    var first = A.wd(keys[0]), h = '<div class="sd-board" id="sd-board">' + A.DOW.map(function (d) { return '<div class="sd-dow">' + d + '</div>'; }).join('');
    for (var i = 0; i < first; i++) h += '<div class="sd-cell is-pad"></div>';
    keys.forEach(function (k) {
      var d = day(k), m = dayMin(k), ss = shownOn(k);
      h += '<button type="button" class="sd-cell' + (k === A.today() ? ' is-today' : '') + (k > A.today() ? ' is-future' : '') + '" data-day="' + k + '" id="sd-d-' + k + '">' +
        '<span class="sd-cd"><b>' + A.gem(A.hebParts(k).d) + '</b><small>' + (+k.slice(8)) + '/' + (+k.slice(5, 7)) + '</small></span>' +
        '<span class="sd-chips">' + ss.map(function (s) { return chip(k, s); }).join('') + '</span>' +
        '<span class="sd-cf">' + (m ? '<b>' + A.dur(m) + '</b>' : '') + (d.musar && (d.musar.am || d.musar.pm) ? '<i title="מוסר">מ</i>' : '') + (d.note ? '<i title="' + A.esc(d.note) + '">✎</i>' : '') + '</span></button>';
    });
    return h + '</div><p class="muted sd-legend">✓ מלא · ⏱ איחור · ◐ חלקי · ✕ חיסור · ✎ הערה · מ מוסר · ת תענ״ד. לחיצה על יום — עריכה.</p>';
  }

  function table(keys) {
    var ids = shown(), c = conf(), fr = A.peek('a:frames') || [], top = '', grp = [], tail = 3 + (c.marks && c.marks.musar !== false ? 1 : 0) + ((c.goals || []).length ? 1 : 0);
    if (c.sdSort === 'frame' && fr.length && ids.length) { var last = null; ids.forEach(function (s) { var f = fr.filter(function (x) { return x.id === s.frame; })[0], n = f ? f.name : 'בלי מסגרת'; if (last && last[0] === n) last[1]++; else { last = [n, 1]; grp.push(last); } });
      top = '<tr><th></th>' + grp.map(function (x) { return '<th colspan="' + x[1] + '" class="sd-fh">' + A.esc(x[0]) + '</th>'; }).join('') + '<th colspan="' + tail + '"></th></tr>'; }
    var h = '<div class="sd-range a-card" id="sd-range"><b>בחירת טווח:</b> לחיצה על שורות (Shift — טווח רצוף), או מתאריך <input type="date" id="sd-r-from"> עד <input type="date" id="sd-r-to"> <button type="button" class="a-btn is-s" data-act="r-pick">בחירה</button> · ' +
      '<span id="sd-r-n">' + picked.length + ' ימים נבחרו</span> <button type="button" class="a-btn is-s is-pri" data-act="r-fill"' + (picked.length ? '' : ' disabled') + '>מילוי שעות לימים שנבחרו…</button> <button type="button" class="a-btn is-s" data-act="r-clear">ניקוי</button></div>';
    h += '<div class="a-tablewrap"><table class="a-table sd-table" id="sd-table"><thead>' + top + '<tr><th>יום</th>' + ids.map(function (s) { return '<th>' + A.esc(s.name) + '</th>'; }).join('') +
      (c.marks && c.marks.musar !== false ? '<th>מוסר</th>' : '') + ((c.goals || []).length ? '<th>יעדים</th>' : '') + '<th>סה״כ</th><th>הערות / חיסורים</th><th></th></tr></thead><tbody>';
    keys.forEach(function (k) {
      var d = day(k), act = on(k).map(function (s) { return s.id; }), notes = [];
      h += '<tr data-row="' + k + '" class="' + (picked.indexOf(k) >= 0 ? 'is-picked' : '') + (k === A.today() ? ' is-today' : '') + '" id="sd-r-' + k + '"><th class="sd-tday">' + A.DOWS[A.wd(k)] + ' ' + A.gem(A.hebParts(k).d) + ' <small>' + (+k.slice(8)) + '/' + (+k.slice(5, 7)) + '</small></th>';
      ids.forEach(function (s) {
        if (act.indexOf(s.id) < 0) { h += '<td class="is-off"></td>'; return; }
        var r = rec(k, s.id), st = status(k, s), m = minutes(k, s);
        if (r.why) notes.push(s.name + ': ' + r.why); if (r.note) notes.push(s.name + ': ' + r.note);
        h += '<td class="sd-td is-' + st + '" data-day="' + k + '" data-sid="' + s.id + '">' + (r.abs ? 'חיסור' : s.kind === 'flex' ? (m ? A.dur(m) : '') : r.in ? '<span class="ltr">' + r.in + '–' + (r.out || '…') + '</span>' : r.min ? A.dur(r.min) : '') + (r.tanad ? ' <small>תענ״ד</small>' : '') + '</td>';
      });
      if (d.note) notes.push(d.note);
      if (c.marks && c.marks.musar !== false) h += '<td>' + ((d.musar && d.musar.am) ? 'ב' : '') + ((d.musar && d.musar.pm) ? 'ע' : '') + '</td>';
      if ((c.goals || []).length) h += '<td>' + (c.goals.filter(function (g) { return d.g && d.g[g.id]; }).length) + '/' + c.goals.length + '</td>';
      var dm = dayMin(k);
      h += '<td><b>' + (dm ? A.dur(dm) : '') + '</b></td><td class="sd-notes">' + A.esc(notes.join(' · ')) + '</td><td><button type="button" class="a-link" data-hesbon="' + k + '" title="בואו חשבון של היום הזה">📊</button></td></tr>';
    });
    return h + '</tbody></table></div>';
  }

  // ------------------------------------------------------------ חלונית יום
  async function dayDialog(k) {
    await load([k]); var d = day(k), c = conf(), ss = on(k);
    var b = '<div class="sd-dd">';
    ss.forEach(function (s) {
      var r = rec(k, s.id);
      b += '<fieldset class="sd-fs" data-sid="' + s.id + '"><legend>' + A.esc(s.name) + (s.kind === 'flex' ? ' <small>(גמיש' + (s.min ? ', לפחות ' + A.dur(s.min) : '') + (s.max ? ', עד ' + A.dur(s.max) : '') + ')</small>' : ' <small class="ltr">' + A.esc((s.from || '') + '–' + (s.to || '')) + '</small>') + '</legend>';
      if (s.kind === 'flex') b += '<label>קטעים (שורה לכל קטע, למשל <span class="ltr">20:30-22:00</span>)<textarea data-f="list" rows="2" class="ltr">' + A.esc((r.list || []).map(function (x) { return x.s + '-' + x.e; }).join('\n')) + '</textarea></label><label>או כמות דקות <input type="number" min="0" data-f="min" value="' + (r.min || '') + '"></label>';
      else b += '<label>כניסה <input type="time" data-f="in" value="' + A.esc(r.in || '') + '"></label><label>יציאה <input type="time" data-f="out" value="' + A.esc(r.out || '') + '"></label><label>הפסקה (דקות) <input type="number" min="0" data-f="brk" value="' + (r.brk || '') + '"></label>';
      b += '<label class="sd-inl"><input type="checkbox" data-f="abs"' + (r.abs ? ' checked' : '') + '> חיסור</label><label>סיבה <input type="text" data-f="why" value="' + A.esc(r.why || '') + '"></label>' +
        (tanadOn(s) ? '<label class="sd-inl"><input type="checkbox" data-f="tanad"' + (r.tanad ? ' checked' : '') + '> תענ״ד</label>' : '') +
        '<label>הערה לסדר <input type="text" data-f="note" value="' + A.esc(r.note || '') + '"></label></fieldset>';
    });
    if (!ss.length) b += '<p class="muted">אין סדרים ביום הזה.</p>';
    if (c.marks && c.marks.musar !== false) b += '<fieldset class="sd-fs"><legend>מוסר</legend><label class="sd-inl"><input type="checkbox" id="dd-am"' + (d.musar && d.musar.am ? ' checked' : '') + '> בבוקר</label><label class="sd-inl"><input type="checkbox" id="dd-pm"' + (d.musar && d.musar.pm ? ' checked' : '') + '> בערב</label></fieldset>';
    if ((c.goals || []).length) b += '<fieldset class="sd-fs"><legend>יעדים אישיים</legend>' + c.goals.map(function (g) { return '<label class="sd-inl"><input type="checkbox" data-g="' + g.id + '"' + (d.g && d.g[g.id] ? ' checked' : '') + '> ' + A.esc(g.text) + '</label>'; }).join('') + '</fieldset>';
    b += '<label>הערה ליום <input type="text" id="dd-note" value="' + A.esc(d.note || '') + '"></label></div>';
    var r = await A.dialog(A.dayTitle(k), b, [['בואו חשבון של היום', 'hesbon'], ['ביטול', ''], ['שמירה', 'ok']]);
    if (r.v === 'hesbon') return A.go('hesbon', { day: k });
    if (r.v !== 'ok') return;
    var box = r.box;
    await edit(k, function (x) {
      x.s = x.s || {};
      box.querySelectorAll('fieldset[data-sid]').forEach(function (fs) {
        var id = fs.dataset.sid, o = x.s[id] = x.s[id] || {};
        fs.querySelectorAll('[data-f]').forEach(function (f) {
          var n = f.dataset.f, v = f.type === 'checkbox' ? f.checked : f.value.trim();
          if (n === 'list') { o.list = v ? v.split(/\n+/).map(function (l) { var m = l.match(/(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})/); return m ? { s: m[1], e: m[2] } : null; }).filter(Boolean) : []; return; }
          if (n === 'min' || n === 'brk') v = +v || 0;
          if (v === '' || v === false || v === 0) delete o[n]; else o[n] = v;
        });
      });
      var am = box.querySelector('#dd-am'), pm = box.querySelector('#dd-pm');
      if (am) x.musar = { am: am.checked, pm: pm.checked };
      x.g = {}; box.querySelectorAll('[data-g]').forEach(function (g) { if (g.checked) x.g[g.dataset.g] = 1; });
      x.note = box.querySelector('#dd-note').value.trim() || undefined;
    });
    A.refresh();
  }

  // ------------------------------------------------------------ הוספה ועריכה של סדר
  async function sederDialog(s) {
    s = s || { kind: 'fixed', days: [0, 1, 2, 3, 4] };
    var c = conf(), frames = (await A.get('a:frames', [])) || [];
    var b = '<div class="a-form"><div class="a-seg" id="sk"><button type="button" data-k="fixed" class="' + (s.kind !== 'flex' ? 'is-on' : '') + '">שעות קבועות</button><button type="button" data-k="flex" class="' + (s.kind === 'flex' ? 'is-on' : '') + '">גמיש (סדר ג׳, שישי־שבת…)</button></div>' +
      '<label>שם <input type="text" id="sf-name" value="' + A.esc(s.name || '') + '" placeholder="סדר א׳"></label>' +
      '<label>משעה <input type="time" id="sf-from" value="' + A.esc(s.from || '') + '"></label><label>עד <input type="time" id="sf-to" value="' + A.esc(s.to || '') + '"></label>' +
      '<div class="sf-flex"' + (s.kind === 'flex' ? '' : ' hidden') + '><label>לפחות (שעות:דקות) <input type="text" id="sf-min" class="ltr" value="' + (s.min ? A.dur(s.min) : '') + '"></label><label>עד (שעות:דקות) <input type="text" id="sf-max" class="ltr" value="' + (s.max ? A.dur(s.max) : '') + '"></label><p class="muted">בגמיש — השעות הן הטווח האפשרי (גם אחרי חצות), לא חובה.</p></div>' +
      '<div class="sf-days">' + A.DOW.map(function (d, i) { return '<label class="sd-inl"><input type="checkbox" data-wd="' + i + '"' + ((s.days || []).indexOf(i) >= 0 ? ' checked' : '') + '> ' + d + '</label>'; }).join('') + '</div>' +
      '<label>חל מתאריך <input type="date" id="sf-since" value="' + A.esc(s.since || A.today()) + '"></label><label>עד תאריך (לא חובה) <input type="date" id="sf-until" value="' + A.esc(s.until || '') + '"></label>' +
      '<label>מקום (אם שונה מהמסגרת) <input type="text" id="sf-place" value="' + A.esc(s.place || '') + '"></label><label>מקום ישיבה בסדר הזה <input type="text" id="sf-seat" value="' + A.esc(s.seat || '') + '"></label><label>טלפון במקום <input type="text" id="sf-phone" value="' + A.esc(s.phone || '') + '"></label>' +
      '<label class="sd-inl"><input type="checkbox" id="sf-tanad"' + (tanadOn(s) && s.name ? ' checked' : !s.name && s.kind !== 'flex' ? ' checked' : '') + '> סימון תענ״ד בסדר הזה</label>' +
      (frames.length ? '<label>מסגרת <select id="sf-frame"><option value="">—</option>' + frames.map(function (f) { return '<option value="' + f.id + '"' + (s.frame === f.id ? ' selected' : '') + '>' + A.esc(f.name) + '</option>'; }).join('') + '</select></label>' : '') + '</div>';
    var kind = s.kind || 'fixed';
    var r = await A.dialog(s.id ? 'עריכת ' + s.name : 'הוספת סדר', b, s.id ? [['מחיקה', 'del'], ['ביטול', ''], ['שמירה', 'ok']] : [['ביטול', ''], ['הוספה', 'ok']], function (box) {
      box.querySelector('#sk').addEventListener('click', function (e) { var t = e.target.closest('[data-k]'); if (!t) return; kind = t.dataset.k; box.querySelectorAll('#sk button').forEach(function (x) { x.classList.toggle('is-on', x === t); }); box.querySelector('.sf-flex').hidden = kind !== 'flex'; if (!s.id) { box.querySelector('#sf-tanad').checked = kind !== 'flex'; if (kind === 'flex') { var q0 = function (i, v) { var e = box.querySelector(i); if (!e.value) e.value = v; }; q0('#sf-name', 'סדר ג׳'); q0('#sf-from', '19:00'); q0('#sf-to', '02:00'); q0('#sf-max', '1:45'); } } });
    });
    var cf = await A.get('a:conf', {}); cf.sedarim = cf.sedarim || [];
    if (r.v === 'del') { if (await A.confirm('מחיקת סדר', 'למחוק את ״' + s.name + '״? הרישומים שכבר נשמרו נשארים, אבל לא יוצגו.')) { cf.sedarim = cf.sedarim.filter(function (x) { return x.id !== s.id; }); await A.set('a:conf', cf); A.refresh(); } return; }
    if (r.v !== 'ok') return;
    var q = function (id) { var e = r.box.querySelector(id); return e ? e.value.trim() : ''; }, hm = function (v) { if (!v) return 0; var m = String(v).match(/^(\d{1,2})(?::(\d{1,2}))?$/); return m ? (+m[1]) * 60 + (+(m[2] || 0)) : 0; };
    var o = { id: s.id || A.uid('s'), name: q('#sf-name') || 'סדר ' + A.gem(cf.sedarim.length + 1), kind: kind, from: q('#sf-from'), to: q('#sf-to'),
      days: [].slice.call(r.box.querySelectorAll('[data-wd]:checked')).map(function (x) { return +x.dataset.wd; }), since: q('#sf-since'), until: q('#sf-until') || undefined, frame: q('#sf-frame') || undefined,
      place: q('#sf-place') || undefined, seat: q('#sf-seat') || undefined, phone: q('#sf-phone') || undefined, tanad: r.box.querySelector('#sf-tanad').checked };
    if (kind === 'flex') { o.min = hm(q('#sf-min')); o.max = hm(q('#sf-max')); }
    else if (!o.from || !o.to) { A.toast('בסדר קבוע צריך שעת התחלה וסוף', 'error'); return sederDialog(o); }
    var i = cf.sedarim.findIndex(function (x) { return x.id === o.id; }); if (i >= 0) cf.sedarim[i] = o; else cf.sedarim.push(o);
    await A.set('a:conf', cf); A.refresh();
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
        if (k === 'abs') { o.abs = true; delete o.in; delete o.out; } else { delete o.abs; o.in = k === 'full' ? s.from : tin; o.out = k === 'full' ? s.to : tout; }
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
      var c = await A.get('a:conf', {}), mo = A.month(anchor, c.calendar);
      if (t.dataset.mode) { mode = t.dataset.mode; c.sdView = mode; await A.set('a:conf', c); return A.refresh(); }
      if (t.dataset.hesbon) return A.go('hesbon', { day: t.dataset.hesbon });
      if (t.dataset.row && mode === 'table' && !t.closest('td[data-sid]') && !e.target.closest('button')) {
        var k0 = t.dataset.row;
        if (e.shiftKey && picked.length) { var a = picked[picked.length - 1]; A.range(a < k0 ? a : k0, a < k0 ? k0 : a).forEach(function (x) { if (picked.indexOf(x) < 0) picked.push(x); }); }
        else { var j = picked.indexOf(k0); if (j >= 0) picked.splice(j, 1); else picked.push(k0); }
        picked.sort(); return A.refresh();
      }
      if (t.dataset.day && !t.dataset.act) return dayDialog(t.dataset.day);
      if (await todayClick(e)) return;
      var act = t.dataset.act, today = A.today();
      if (act === 'prev') { anchor = mo.prev; return A.refresh(); }
      if (act === 'next') { anchor = mo.next; return A.refresh(); }
      if (act === 'today') { anchor = today; return A.refresh(); }
      if (act === 'wizard') return window.AW && AW.wizard();
      if (act === 'r-pick') { var f = el.querySelector('#sd-r-from').value, g = el.querySelector('#sd-r-to').value; if (f && g) { picked = A.range(f < g ? f : g, f < g ? g : f); A.refresh(); } return; }
      if (act === 'r-clear') { picked = []; return A.refresh(); }
      if (act === 'r-fill') return rangeFill();
    };
    el.addEventListener('change', async function (e) {
      if (e.target.id === 'sd-frame') { frameF = e.target.value; return A.refresh(); }
      var g = e.target.closest('[data-goal]'); if (!g) return;
      await edit(A.today(), function (x) { x.g = x.g || {}; if (g.checked) x.g[g.dataset.goal] = 1; else delete x.g[g.dataset.goal]; });
      A.refresh();
    });
  }

  A.page({ id: 'sedarim', title: 'שמירת סדרים', set: ['sedarim', 'track', 'marks', 'goal', 'cal'], exp: ['sedarim'], render: render });
  // רישום כניסה/יציאה של היום — גם מעמוד הבית
  async function todayClick(e) {
    var t = e.target.closest('[data-act]'), today = A.today(); if (!t) return false; var act = t.dataset.act, id = t.dataset.id;
    if (act === 'add-seder') { await sederDialog(); return true; }
    if (act === 'in' || act === 'out') { await edit(today, function (x) { x.s = x.s || {}; var o = x.s[id] = x.s[id] || {}; o[act] = A.hhmm(A.nowMin()); delete o.abs; }); A.refresh(); return true; }
    if (act === 'flex-toggle') { await edit(today, function (x) { x.s = x.s || {}; var o = x.s[id] = x.s[id] || {}; if (o.open) { (o.list = o.list || []).push({ s: o.open, e: A.hhmm(A.nowMin()) }); delete o.open; } else o.open = A.hhmm(A.nowMin()); }); A.refresh(); return true; }
    return false;
  }
  return { list: list, on: on, byId: byId, load: load, day: day, rec: rec, edit: edit, minutes: minutes, dayMin: dayMin, timerMin: timerMin, summary: summary, todayBar: todayBar, sumRow: sumRow, todayClick: todayClick, tanadOn: tanadOn, status: status, ST: ST, lateBy: lateBy, sederDialog: sederDialog, dayDialog: dayDialog };
})();
