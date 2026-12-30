/* אברך — קבלות, בעמוד ״בן עליה״: קבלה אישית לימים שבוחרים, סימון עמדתי / לא עמדתי, תזכורות קופצות, קנס ורצף, והצעות לפי מה שנרשם בתוסף.
   a:kab = { list: [{ id, t: הקבלה, from, to, days: [0–6] או null, rem: 'HH:MM', rems: [שעות נוספות], pop: תזכורת קופצת, snd, fine: ₪ לכל יום שלא עמדתי, note, off }], log: { 'YYYY-MM-DD': { <קבלה>: 1 או -1 } }, no: { <הצעה>: יום שנדחתה } } */
'use strict';

var KB = (function () {
  var cur = null, tab = 'kab', BACK = 21, HIDE = 14;
  async function data() { var d = await A.get('a:kab', {}); d.list = d.list || []; d.log = d.log || {}; d.no = d.no || {}; return d; }
  function on(x, k) { return !x.off && k >= x.from && (!x.to || k <= x.to) && (!x.days || x.days.indexOf(A.wd(k)) >= 0); }
  function mark(d, k, id) { return (d.log[k] || {})[id] || 0; }
  function daysText(x) { if (x.to && x.to === x.from) return 'רק ב' + A.heb(x.from); return (!x.days || x.days.length === 7 ? 'כל יום' : 'ימים ' + x.days.map(function (i) { return A.DOWS[i]; }).join(' ')) + (x.to ? ', עד ' + A.heb(x.to) : ''); }
  // הימים שהקבלה חלה בהם, מהאחרון לראשון
  function past(x, n) { var o = [], k = A.today(); for (var i = 0; i < 400 && o.length < n && k >= x.from; i++, k = A.add(k, -1)) if (on(Object.assign({}, x, { off: 0 }), k)) o.push(k); return o; }
  // היום עצמו לא שובר את הרצף כל עוד לא סומן
  function streak(d, x) { var n = 0, l = past(x, 400); if (l[0] === A.today() && !mark(d, l[0], x.id)) l.shift(); for (var i = 0; i < l.length && mark(d, l[i], x.id) === 1; i++) n++; return n; }
  function rate(d, x) { var l = past(x, 30).filter(function (k) { return mark(d, k, x.id); }), y = l.filter(function (k) { return mark(d, k, x.id) === 1; }).length; return l.length ? { y: y, n: l.length } : null; }
  async function set(k, id, v) { var d = await data(), o = d.log[k] = d.log[k] || {}; if (!v || o[id] === v) delete o[id]; else o[id] = v; if (!Object.keys(o).length) delete d.log[k]; await A.set('a:kab', d); }
  function times(x) { return [x.rem].concat(x.rems || []).filter(function (t, i, z) { return t && z.indexOf(t) === i; }); }
  function fines(d, x) { if (!x.fine) return 0; return past(x, 30).filter(function (k) { return mark(d, k, x.id) === -1; }).length * x.fine; }
  async function put(k, id, v) { var d = await data(); (d.log[k] = d.log[k] || {})[id] = v; await A.set('a:kab', d); }
  async function add(x) { var d = await data(); x = Object.assign({ id: A.uid('k'), from: A.today(), days: null }, x); d.list.push(x); await A.set('a:kab', d); return x; }

  async function edit(x) {
    var isNew = !x || !x.id; x = Object.assign({ from: A.today(), days: null }, x); var one = !!(x.to && x.to === x.from), all = !x.days || x.days.length === 7, kind = one ? 'one' : all ? 'all' : 'days';
    var r = await A.dialog(isNew ? 'קבלה חדשה' : 'עריכת קבלה', '<div class="a-form"><label>מה אני מקבל <input type="text" id="kb-t" maxlength="120" value="' + A.esc(x.t || '') + '" placeholder="למשל: להיכנס לסדר א׳ בזמן"></label><label>מתי <select id="kb-k">' + PL.opts([['all', 'כל יום'], ['days', 'בימים קבועים בשבוע'], ['one', 'רק ביום אחד']], kind) + '</select></label>' +
      '<div class="chips" id="kb-ds">' + A.DOWS.map(function (n, i) { return '<label class="chip"><input type="checkbox" data-kd="' + i + '"' + (all || x.days.indexOf(i) >= 0 ? ' checked' : '') + '>' + n + '</label>'; }).join('') + '</div><label>מתאריך <input type="date" id="kb-f" value="' + x.from + '"></label><label id="kb-tl">עד תאריך (לא חובה) <input type="date" id="kb-to" value="' + A.esc(one ? '' : x.to || '') + '"></label>' +
      '<label>תזכורת בשעה (לא חובה) <input type="time" id="kb-r" value="' + A.esc(x.rem || '') + '"></label><label>שעות נוספות (עם פסיקים) <input type="text" class="ltr" id="kb-rs" maxlength="60" value="' + A.esc((x.rems || []).join(', ')) + '" placeholder="13:00, 20:30"></label><label class="sd-inl"><input type="checkbox" class="sw" id="kb-p"' + (x.pop ? ' checked' : '') + '> תזכורת קופצת, עם צליל ונודניק</label><label>צליל <select id="kb-sn">' + PL.opts(AL.sounds(), x.snd || 'soft') + '</select></label><label>קנס לכל יום שלא עמדתי (₪, לא חובה) <input type="number" min="0" id="kb-fi" value="' + (x.fine || '') + '"></label><label>הערה <input type="text" id="kb-n" maxlength="200" value="' + A.esc(x.note || '') + '"></label></div>', isNew ? [['ביטול', ''], ['הוספה', 'ok']] : [['מחיקה', 'del'], ['ביטול', ''], ['שמירה', 'ok']], function (box) {
      var s = box.querySelector('#kb-k'), f = function () { box.querySelector('#kb-ds').hidden = s.value !== 'days'; box.querySelector('#kb-tl').hidden = s.value === 'one'; }; s.addEventListener('change', f); f(); });
    if (r.v === 'del') { if (!(await A.confirm('מחיקת קבלה', 'למחוק את ״' + x.t + '״, עם כל הסימונים שלה? אפשר גם להשהות אותה בלי למחוק.'))) return; var d0 = await data(); d0.list = d0.list.filter(function (q) { return q.id !== x.id; }); Object.keys(d0.log).forEach(function (k) { delete d0.log[k][x.id]; }); await A.set('a:kab', d0); return A.refresh(); }
    if (r.v !== 'ok') return; var v = function (i) { return PL.val(r.box, '#kb-' + i); }, k = v('k'), ds = [].slice.call(r.box.querySelectorAll('[data-kd]:checked')).map(function (e) { return +e.dataset.kd; });
    if (!v('t')) return A.toast('צריך לכתוב מה הקבלה', 'error'); if (k === 'days' && !ds.length) return A.toast('צריך לבחור לפחות יום אחד', 'error');
    var o = { id: x.id || A.uid('k'), t: v('t'), from: v('f') || A.today(), to: k === 'one' ? v('f') || A.today() : v('to') || undefined, days: k === 'days' ? ds : null, rem: v('r') || undefined, rems: v('rs').split(/[,;\s]+/).map(function (q) { var m = A.toMin(q); return m == null || m > 1439 ? '' : A.hhmm(m); }).filter(Boolean), pop: v('p') || undefined, snd: v('sn'), fine: Math.max(0, +v('fi') || 0) || undefined, note: v('n') || undefined, off: x.off, sg: x.sg };
    if (o.to && o.to < o.from) return A.toast('תאריך הסיום קודם לתאריך ההתחלה', 'error'); var d = await data(), i = d.list.findIndex(function (q) { return q.id === o.id; }); if (i >= 0) d.list[i] = o; else d.list.push(o); await A.set('a:kab', d); await A.refresh();
    // קימה: מציעים שעון מעורר באותה שעה
    if (isNew && /(?:^|\s)(?:לקום|קימה|להתעורר|השכמה)/.test(o.t)) { var z = { s: FP.norm(o.t).replace(/ עד /, ' ב') }, c = FP.clock(z); if (await A.confirm('שעון מעורר', 'להוסיף שעון מעורר לקימה?')) await AL.edit({ n: 'קימה', t: c ? A.hhmm(c.m) : '06:30', days: o.days || [0, 1, 2, 3, 4, 5, 6], snd: 'rise', src: o.id }); }
  }

  // ------------------------------------------------------------ הצעות: רק ממה שנרשם בפועל, ורק כשיש מספיק ימים
  async function suggest() {
    var t = A.today(), ks = A.range(A.add(t, -BACK), A.add(t, -1)), o = [], c = A.peek('a:conf') || {}, push = function (id, tx, why) { o.push({ id: id, t: tx, why: why }); }; await PL.loadAll(ks); await A.get('a:events', []); await A.get('a:plan', []);
    var full = ks.filter(function (k) { return HS.fill(k) !== 'none'; });
    if (full.length >= 4) HS.cats().filter(function (x) { return x.waste; }).forEach(function (x) { var s = full.reduce(function (n, k) { return n + (HS.totals(k)[x.id] || 0); }, 0) / full.length; if (s >= 40) push('w' + x.id, 'לא יותר מ־' + A.dur(Math.max(15, Math.round(s / 2 / 5) * 5)) + ' שעות ביום על ״' + x.name + '״', 'לפי בואו חשבון, בממוצע ' + A.dur(s) + ' שעות ביום'); });
    // שינה: סוף רצף השינה של הבוקר, ותחילת הרצף של הלילה
    var up = [], bed = []; full.forEach(function (k) { var s = HS.sleep(k); if (s.up != null) up.push(s.up); if (s.bed != null) bed.push(s.bed); }); var med = function (l) { l = l.slice().sort(function (a, b) { return a - b; }); return l[Math.floor(l.length / 2)]; };
    if (up.length >= 4 && med(up) >= 450) push('up', 'לקום עד ' + A.hhmm(med(up) - 30), 'ברוב הימים שמולאו הקימה הייתה סביב ' + A.hhmm(med(up)));
    if (bed.length >= 4 && med(bed) >= 1410) push('bed', 'לישון עד ' + A.hhmm(med(bed) - 30), 'ברוב הימים שמולאו השינה התחילה סביב ' + A.hhmm(med(bed)));
    SD.list().forEach(function (s) { if (s.kind === 'flex') return; var on0 = ks.filter(function (k) { return SD.on(k).indexOf(s) >= 0; }), rs = on0.filter(function (k) { return SD.has(SD.rec(k, s.id)); }), late = rs.filter(function (k) { return SD.status(k, s) === 'late'; }), abs = rs.filter(function (k) { return SD.rec(k, s.id).abs; });
      if (late.length >= 3 && late.length >= rs.length * .3) push('l' + s.id, 'להיכנס ל' + s.name + ' בזמן' + (s.from ? ', ב־' + s.from : ''), late.length + ' איחורים מתוך ' + rs.length + ' ימים בשלושת השבועות האחרונים');
      if (abs.length >= 3) push('a' + s.id, 'לא להחסיר את ' + s.name, abs.length + ' חיסורים בשלושת השבועות האחרונים'); });
    var gd = ks.filter(function (k) { return SD.goalOf(k) && SD.dayMin(k); }), hit = gd.filter(function (k) { return SD.goalMin(k) >= SD.goalOf(k); }); if (gd.length >= 6 && hit.length < gd.length / 2) push('goal', 'להשלים את היעד היומי', 'היעד הושלם ב־' + hit.length + ' מתוך ' + gd.length + ' ימי לימוד');
    var act = ks.filter(function (k) { return SD.dayMin(k); }); if (act.length >= 6) (c.goals || []).filter(function (g) { return !g.off; }).forEach(function (g) { var n = act.filter(function (k) { return (SD.day(k).g || {})[g.id]; }).length; if (n && n < act.length / 2) push('g' + g.id, g.text + ', כל יום', 'סומן ב־' + n + ' מתוך ' + act.length + ' ימים'); });
    var miss = PL.upcoming((A.peek('a:events') || []).filter(function (e) { return e.kind === 'test'; }), A.add(t, -60), 59).filter(function (x) { return !x.sub && !(x.e.done && x.e.done[x.k]); }); if (miss.length >= 2) push('test', 'לגשת למבחן הבא, ולהתחיל לחזור שבוע קודם', miss.length + ' מבחנים בחודשיים האחרונים לא סומנו כבוצעו');
    (A.peek('a:plan') || []).filter(function (p) { return ST.behind(p); }).forEach(function (p) { push('p' + p.id, 'ללמוד כל יום את החלק של ״' + p.name + '״', ST.text(p)); });
    var d = await data(); return o.filter(function (x) { return !(d.no[x.id] && A.num(t) - A.num(d.no[x.id]) < HIDE) && !d.list.some(function (q) { return q.sg === x.id && !q.off; }); });
  }

  // ------------------------------------------------------------ העמוד
  function week(d, x) { return '<span class="kb-w">' + past(x, 14).reverse().map(function (k) { var m = mark(d, k, x.id); return '<i class="' + (m === 1 ? 'is-y' : m === -1 ? 'is-n' : '') + '" title="' + A.esc(A.dayTitle(k) + (m === 1 ? ': עמדתי' : m === -1 ? ': לא עמדתי' : ': לא סומן')) + '"></i>'; }).join('') + '</span>'; }
  function row(d, x, k) { var m = mark(d, k, x.id), s = streak(d, x), b = function (v, t) { return '<button type="button" data-kv="' + v + '" data-id="' + x.id + '" class="' + (m === v ? 'is-on' : '') + '" aria-pressed="' + (m === v) + '">' + t + '</button>'; };
    return '<div class="kb-r" id="kb-' + x.id + '"><div class="kb-m"><b>' + A.esc(x.t) + '</b><small class="muted">' + A.esc(daysText(x)) + (times(x).length ? ' · תזכורת ב־' + times(x).join(', ') : '') + (fines(d, x) ? ' · קנסות החודש: ' + PL.shek(fines(d, x)) : '') + (s > 1 ? ' · רצף של ' + s : '') + (x.note ? ' · ' + A.esc(x.note) : '') + '</small></div>' + week(d, x) + '<span class="a-seg">' + b(1, 'עמדתי') + b(-1, 'לא') + '</span><button type="button" class="a-link" data-ke="' + x.id + '">עריכה</button></div>'; }
  async function render(el, op) {
    var fo = String((op || {}).focus || ''); if (fo) tab = fo === '#hn-day' ? 'day' : /^#hn-(?:tr|past)/.test(fo) ? 'tr' : /^#hn-(?:id|lib)/.test(fo) ? 'id' : fo === '#al-card' ? 'al' : 'kab'; var d = await data(), t = A.today(); cur = cur && cur <= t ? cur : t; var now = d.list.filter(function (x) { return on(x, cur); }), rest = d.list.filter(function (x) { return now.indexOf(x) < 0; }), sg = (await suggest()).concat(await HN.suggest());
    var HD0 = '<div class="a-head"><h2>' + A.esc(A.titleOf('kab')) + '</h2><div class="a-tools"><span class="a-seg" id="kb-tab">' + [['kab', 'קבלות'], ['day', 'חשבון נפש'], ['tr', 'מעקב'], ['id', 'רעיונות'], ['al', 'שעון מעורר']].map(function (x) { return '<button type="button" data-kt="' + x[0] + '" class="' + (tab === x[0] ? 'is-on' : '') + '">' + x[1] + '</button>'; }).join('') + '</span>' + (tab === 'kab' ? '<button type="button" class="a-btn is-pri" data-ke="" id="kb-add">קבלה חדשה</button>' : '') + '</div></div>';
    if (tab !== 'kab') { el.innerHTML = HD0 + (tab === 'al' ? AL.html() : await HN.html(tab)); wire(el, d, sg); return; }
    el.innerHTML = HD0 +
      '<section class="a-card" id="kb-day"><div class="dn-h"><button type="button" class="a-btn is-i" data-kn="-1" title="יום קודם">›</button><b>' + A.esc(A.dayTitle(cur)) + '</b><button type="button" class="a-btn is-i" data-kn="1" title="יום הבא"' + (cur >= t ? ' disabled' : '') + '>‹</button></div>' + (now.length ? now.map(function (x) { return row(d, x, cur); }).join('') : '<p class="muted">אין קבלה ליום הזה.</p>') + '</section>' +
      (sg.length ? '<section class="a-card" id="kb-sg"><h3>הצעות לפי מה שנרשם</h3>' + sg.slice(0, 6).map(function (x, i) { return '<div class="kb-r"><div class="kb-m"><b>' + A.esc(x.t) + '</b><small class="muted">' + A.esc(x.why) + '</small></div><button type="button" class="a-btn is-s" data-ks="' + i + '">לקבל</button><button type="button" class="a-link" data-kx="' + i + '">לא עכשיו</button></div>'; }).join('') + '</section>' : '<p class="muted" id="kb-sg">כשיהיו מספיק ימים רשומים יופיעו כאן הצעות: זמן שהולך, שעות שינה וקימה, איחורים, יעדים ומבחנים.</p>') +
      (rest.length ? '<details class="a-card" id="kb-rest"' + (now.length ? '' : ' open') + '><summary><b>שאר הקבלות</b></summary>' + rest.map(function (x) { var r = rate(d, x); return '<div class="kb-r"><div class="kb-m"><b>' + A.esc(x.t) + '</b><small class="muted">' + (x.off ? 'מושהית · ' : '') + A.esc(daysText(x)) + (r ? ' · עמדתי ב־' + r.y + ' מתוך ' + r.n : '') + '</small></div>' + (x.off ? '<button type="button" class="a-link" data-ko="' + x.id + '">להפעיל שוב</button>' : '') + '<button type="button" class="a-link" data-ke="' + x.id + '">עריכה</button></div>'; }).join('') + '</details>' : '') +
      (now.length ? '<section class="a-card" id="kb-sum"><h3>30 הימים האחרונים</h3>' + now.map(function (x) { var r = rate(d, x); return '<div class="kb-r"><div class="kb-m"><b>' + A.esc(x.t) + '</b>' + (r ? '<div class="dl-bar"><i style="width:' + 100 * r.y / r.n + '%"></i></div>' : '') + '<small class="muted">' + (r ? 'עמדתי ב־' + r.y + ' מתוך ' + r.n + ' ימים שסומנו' : 'עוד לא סומן') + '</small></div><button type="button" class="a-link" data-ko="' + x.id + '">להשהות</button></div>'; }).join('') + '</section>' : '');
    wire(el, d, sg);
  }
  function wire(el, d, sg) {
    var t = A.today(); el.onchange = async function (e) { if (await HN.change(e)) return; await AL.change(e); };
    el.onclick = async function (e) { var tb = e.target.closest('[data-kt]'); if (tb) { tab = tb.dataset.kt; return A.refresh(); } if (await HN.click(e, function (x) { tab = x; }) || await AL.click(e)) return; var b = e.target.closest('[data-kv],[data-ke],[data-kn],[data-ks],[data-kx],[data-ko]'); if (!b) return; var q = b.dataset;
      if (q.kn) { cur = A.add(cur, +q.kn); return A.refresh(); } if (q.kv) { await set(cur, q.id, +q.kv); return A.refresh(); } if (q.ke != null) return edit(d.list.filter(function (x) { return x.id === q.ke; })[0]);
      if (q.ko) { d.list.forEach(function (x) { if (x.id === q.ko) x.off = x.off ? undefined : true; }); await A.set('a:kab', d); return A.refresh(); }
      if (q.ks && sg[+q.ks].go) return A.go(sg[+q.ks].go); if (q.ks) return edit({ t: sg[+q.ks].t, sg: sg[+q.ks].id }); d.no[sg[+q.kx].id] = t; await A.set('a:kab', d); A.refresh(); };
  }
  // לעמוד הבית: כמה קבלות של היום עוד לא סומנו
  async function alert() { if (A.hidden('kab')) return null; var d = await data(), t = A.today(), l = d.list.filter(function (x) { return on(x, t) && !mark(d, t, x.id); }); return l.length && new Date().getHours() >= 17 ? { id: 'kab', go: 'kab', f: '#kb-day', h: l.length === 1 ? 'הקבלה של היום: <b>' + A.esc(l[0].t) + '</b>' : l.length + ' קבלות של היום עוד לא סומנו' } : null; }
  async function reminders(k) { var d = await data(); return d.list.filter(function (x) { return x.rem && !x.pop && on(x, k) && !mark(d, k, x.id); }); }
  A.page({ id: 'kab', title: 'בן עליה', render: render });
  return { edit: edit, times: times, rate: rate, mark: mark, daysText: daysText, put: put, add: add, data: data, on: on, set: set, alert: alert, reminders: reminders, suggest: suggest };
})();
