/* אברך — ייבוא מקובץ הגיבוי של התוסף ״שמירת סדרים״ (seder-backup-….json): הסדרים, השעות בכל תקופה, הרישומים, החיסורים וההערות. */
'use strict';

var YS = (function () {
  var IDS = ['a', 'b', 'c', 'd'];
  function is(o) { return !!o && o.format === 'otzaria-seder-tracker' && !!o.months; }
  function ok(h) { return h && A.toMin(h.start) != null && A.toMin(h.end) != null ? { from: h.start, to: h.end } : null; }

  // האם הסדר מתקיים ביום בשבוע לפי כלל מסוים, ובאילו שעות
  function runs(e, id, w, schema) { var d = (e.byDay || {})[w]; if (d && Array.isArray(d.sedarim)) return d.sedarim.indexOf(id) >= 0; if (schema < 7 && Array.isArray(e.weekDays) && e.weekDays.indexOf(w) < 0) return false; return !Array.isArray(e.sedarim) || e.sedarim.indexOf(id) >= 0; }
  function hours(e, id, w) { return ok(((e.byDay || {})[w] || {})[id]) || ok(e[id]); }

  // הופך את הגיבוי לסדרים של ״אברך״. יום בשבוע ששעותיו שונות (ערב שבת) נשמר באותו סדר, ב-wh
  function parse(o) {
    var st = o.settings || {}, sch = (st.schedules || []).filter(function (e) { return e && e.from; }).sort(function (a, b) { return a.from < b.from ? -1 : 1; }), v = +(o.schema || st.version) || 1, last = sch[sch.length - 1] || {}, recs = {}, first = '', to = '', n = 0;
    Object.keys(o.months).forEach(function (m) { var M = o.months[m]; if (!M || typeof M !== 'object') return; Object.keys(M).forEach(function (k) { var d = M[k]; if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !d || typeof d !== 'object') return; var any = !!d.note; IDS.forEach(function (i) { var r = d[i]; if (r && ((r.events || []).length || r.absent || r.cancelled || r.note)) { any = true; n++; } }); if (!any) return; recs[k] = d; if (!first || k < first) first = k; if (k > to) to = k; }); });
    var pers = (st.periods || []).concat(v < 6 ? (st.noSeder || []).map(function (r) { return { from: r.from, to: r.to, noSeder: true }; }) : []).filter(function (p) { return p && p.from && p.to; }), out = [];
    IDS.filter(function (id) { return (st.sedarim || {})[id]; }).forEach(function (id) {
      var name = st.sedarim[id].label || 'סדר', g = {}, ks = [], used = sch.filter(function (e) { return e[id]; }).pop() || last;
      for (var w = 0; w < 7; w++) { if (!runs(last, id, w, v)) continue; var h = hours(last, id, w); if (!h) continue; var key = h.from + '|' + h.to; if (!g[key]) { g[key] = []; ks.push(key); } g[key].push(w); }
      if (!ks.length) { var h0 = ok(used[id]) || { from: '09:00', to: '13:00' }; ks = [h0.from + '|' + h0.to]; g[ks[0]] = [0, 1, 2, 3, 4]; out.stopped = 1; }
      ks.sort(function (a, b) { return g[b].length - g[a].length; });
      var b0 = ks[0].split('|'), s = { ys: id, name: name, kind: 'fixed', from: b0[0], to: b0[1], days: [].concat.apply([], ks.map(function (x) { return g[x]; })).sort(), alt: [] };
      ks.forEach(function (key, i) {
        var h = key.split('|'), days = g[key], wk = days[0], W = ks.length > 1 ? { w: days } : {}, put = function (a) { s.alt.push(Object.assign(a, W)); }; if (i) days.forEach(function (d) { (s.wh = s.wh || {})[d] = { from: h[0], to: h[1] }; });
        // כלל ישן יותר עם שעות אחרות, ותקופות — ״שעות שונות בתקופה״. בחיפוש נתפס הראשון, ולכן התקופות קודמות
        pers.slice().reverse().forEach(function (p) { if (p.noSeder || (Array.isArray(p.sedarim) && p.sedarim.indexOf(id) < 0)) return i ? 0 : s.alt.push({ f: p.from, t: p.to, off: true }); var x = ok((p.hours || {})[id]); if (x && !i) put({ f: p.from, t: p.to, from: x.from, to: x.to }); });
        sch.slice(0, -1).forEach(function (e, j) { var f = e.from < first ? first : e.from, t = A.add(sch[j + 1].from, -1), x = hours(e, id, wk); if (!first || t < f) return; if (!runs(e, id, wk, v)) put({ f: f, t: t, off: true }); else if (x && (x.from !== h[0] || x.to !== h[1])) put({ f: f, t: t, from: x.from, to: x.to }); });
      });
      if (!s.alt.length) delete s.alt; out.push(s);
    });
    return { sed: out, recs: recs, first: first, to: to, n: n, name: st.reporterName || '', grades: ((last.a || {}).grades || []).slice() };
  }
  // כניסות ויציאות → כניסה, יציאה, וחזרות. כניסה שלא נרשמה לה יציאה נשארת פתוחה, כמו בתוסף המקורי
  function rec(r) {
    var p = [], cur = null; (r.events || []).forEach(function (e) { if (!e || A.toMin(e.t) == null) return; if (e.k === 'in') { cur = { s: e.t, e: '' }; p.push(cur); } else if (cur) { cur.e = e.t; cur = null; } });
    var o = {}; if (r.absent || r.cancelled) { o.abs = true; if (r.note) o.why = r.note; return o; } if (r.note) o.note = r.note; if (p[0]) { o.in = p[0].s; if (p[0].e) o.out = p[0].e; } if (p.length > 1) o.more = p.slice(1); return o;
  }

  // הסדר הקיים שמתאים לסדר שבגיבוי: לפי השם (בלי הבדלי גרשיים ורווחים), לפי האות (א׳, ב׳…), ואחר כך לפי חפיפה בשעות
  function norm(n) { return String(n || '').replace(/["'׳״`.\-–]/g, '').replace(/\s+/g, ' ').trim().replace(/^סדר /, ''); }
  function letter(n) { var m = norm(n).match(/^([א-ד])(?:\s|$)/); return m ? m[1] : ''; }
  function guess(s, cur, used) {
    var l = cur.filter(function (x) { return used.indexOf(x.id) < 0; }), f = function (t) { return l.filter(t)[0]; }, lap = function (x) { var a = A.toMin(s.from), b = a + A.span(s.from, s.to), c = A.toMin(x.from), d = c + A.span(x.from, x.to); return x.kind === 'flex' || c == null ? 0 : (Math.min(b, d) - Math.max(a, c)) / Math.max(1, Math.min(b - a, d - c)); };
    return f(function (x) { return norm(x.name) === norm(s.name); }) || f(function (x) { return letter(s.name) && letter(x.name) === letter(s.name); }) || l.filter(function (x) { return lap(x) >= 0.5; }).sort(function (x, y) { return lap(y) - lap(x); })[0];
  }

  async function run(o) {
    var P = parse(o), c = await A.get('a:conf', {}), cur = (c.sedarim || []).slice(), used = []; if (!P.n && !P.sed.length) return A.toast('בגיבוי הזה אין סדרים ואין רישומים', 'error');
    var names = {}; P.sed.forEach(function (s) { if (!names[s.ys]) names[s.ys] = []; names[s.ys].push(s); });
    var row = function (id) { var l = names[id], m = guess(l[0], cur, used); if (m) used.push(m.id); return '<label>' + A.esc(l[0].name) + ' <small class="muted">' + l.map(function (s) { return '<span class="ltr">' + s.from + '–' + s.to + '</span> (' + s.days.map(function (d) { return A.DOWS[d]; }).join(' ') + ')' + Object.keys(s.wh || {}).map(function (d) { return ', ' + A.DOWS[d] + ' <span class="ltr">' + s.wh[d].from + '–' + s.wh[d].to + '</span>'; }).join(''); }).join(', ') + '</small> <select data-ys="' + id + '">' + PL.opts([['', 'סדר חדש, עם השעות מהגיבוי']].concat(cur.map(function (s) { return [s.id, 'לתוך ״' + s.name + '״ שכבר קיים']; })), m ? m.id : '') + '</select></label>'; };
    var gr = P.grades.filter(function (g) { return g && g.isLate; }), r = await A.dialog('ייבוא מ״שמירת סדרים״', '<div class="a-form"><p>נמצאו <b>' + P.n + '</b> רישומים' + (P.first ? ', מ' + A.esc(A.heb(P.first)) + ' עד ' + A.esc(A.heb(P.to)) : '') + '. לאן להכניס כל סדר?</p>' + Object.keys(names).map(row).join('') +
      '<label>יום שכבר רשום כאן <select id="ys-m">' + PL.opts([['keep', 'להשאיר את מה שרשום כאן'], ['over', 'להחליף במה שבגיבוי']], 'keep') + '</select></label>' + (gr.length ? '<label class="sd-inl"><input type="checkbox" class="sw" id="ys-g"' + (c.late && c.late.gOn ? '' : ' checked') + '> לייבא גם את דרגות האיחור</label>' : '') + '<p class="muted">הגיבוי של ״שמירת סדרים״ לא משתנה, ואפשר להמשיך להשתמש בתוסף ההוא. את הייבוא אפשר לבטל בהגדרות, ב״ביטול השחזור או האיפוס האחרון״.</p></div>', [['ביטול', ''], ['ייבוא', 'ok']]);
    if (r.v !== 'ok') return; var undo = await AW.dump(), over = PL.val(r.box, '#ys-m') === 'over', to = {}, made = 0, res = { rec: 0, keep: 0, early: 0 }, sd0 = SD.start('sd');
    c.sedarim = c.sedarim || [];
    Object.keys(names).forEach(function (id) {
      var v = r.box.querySelector('[data-ys="' + id + '"]').value, s = names[id][0], ex = v && c.sedarim.filter(function (q) { return q.id === v; })[0]; if (ex) { SD.absorb(ex, s, P.first); to[id] = ex; return; }
      var x = Object.assign({}, s, { id: A.uid('s'), since: P.first || A.today() }); delete x.ys; c.sedarim.push(x); made++; to[id] = x; });
    var g0 = r.box.querySelector('#ys-g'); if (g0 && g0.checked) { var base = 0, gs = []; P.grades.forEach(function (g) { if (!g) return; if (g.isLate) gs.push({ m: base + 1, n: g.name || 'איחור', f: 0 }); base = g.maxMinutes == null ? base : +g.maxMinutes; }); var fr = P.grades[0]; c.late = Object.assign({}, c.late, { gOn: true, grades: gs, grace: fr && !fr.isLate ? +fr.maxMinutes || 0 : 0 }); }
    await A.set('a:conf', c); if (P.name) { var me = await A.get('a:me', {}); if (!me.name) { me.name = P.name; await A.set('a:me', me); } }
    // חודש שלם בכתיבה אחת, כדי לא לחרוג ממכסת הקריאות של אוצריא
    var by = {}; Object.keys(P.recs).forEach(function (k) { (by[A.ym(k)] = by[A.ym(k)] || []).push(k); });
    for (var ms = Object.keys(by), i = 0; i < ms.length; i++) { var M = await A.get('a:d:' + ms[i], {});
      by[ms[i]].forEach(function (k) { var d = P.recs[k], x = M[k] = M[k] || {}; x.s = x.s || {};
        IDS.forEach(function (id) { var q = d[id]; if (!q || !to[id]) return; var n = rec(q); if (!Object.keys(n).length) return;
          // גרסאות קודמות הכניסו רישומים כאלה כ״הוספה״ ליום. בייבוא חוזר ההוספה יורדת, והרישום נכנס לסדר
          var nm = names[id][0].name, t = to[id].id; if (x.ex) { x.ex = x.ex.filter(function (z) { return !(z.n === nm && z.t && z.t === n.in && z.c); }); if (!x.ex.length) delete x.ex; }
          var old = x.s[t], h = SD.has(old); if (h && !over) { res.keep++; return; } n = SD.conv(n, to[id].kind === 'flex'); n.x = 1; x.s[t] = h ? n : Object.assign({}, old, n); res.rec++; if (k < sd0) res.early++; });
        if (d.note && x.note !== d.note) x.note = x.note && !over ? (x.note.indexOf(d.note) >= 0 ? x.note : x.note + ' · ' + d.note) : d.note; });
      await A.set('a:d:' + ms[i], M); }
    await A.set('b:undo', undo);
    await A.dialog('הייבוא הסתיים', '<p>יובאו <b>' + res.rec + '</b> רישומים' + (made ? made > 1 ? ', ונוספו ' + made + ' סדרים להגדרות' : ', ונוסף סדר אחד להגדרות' : '') + '.</p>' + (res.keep ? '<p>' + res.keep + ' רישומים נשארו כמו שהיו כאן, כי באותו יום הסדר כבר היה רשום.</p>' : '') + (res.early ? '<p>' + res.early + ' רישומים הם מלפני תאריך ההתחלה שבחרת לדיווח (' + A.esc(A.heb(sd0, true)) + '). הם נשמרו, אבל לא מוצגים ולא נספרים. אפשר לשנות את התאריך בהגדרות העמוד.</p>' : ''), [['סגירה', '']]);
    A.go('sedarim', P.to ? { day: P.to } : undefined); return res;
  }
  // ------------------------------------------------------------ בכיוון ההפוך: מ״אברך״ ל״שמירת סדרים״
  // השחזור בתוסף ההוא מחליף חודשים שלמים. לכן ממזגים לתוך הגיבוי שלו, ורק כשאין גיבוי בונים קובץ חדש עם ההגדרות
  function back(s, o) { // רישום של סדר אצלנו ← { events, absent, note }, או null כשאין שעות
    if (!o) return null; if (o.abs) return o.why ? { absent: true, note: o.why } : { absent: true };
    var p = (s.kind === 'flex' ? o.list || [] : (o.in ? [{ s: o.in, e: o.out }] : []).concat(o.more || [])).filter(function (x) { return A.toMin(x.s) != null; }).sort(function (a, b) { return A.toMin(a.s) - A.toMin(b.s); }), ev = [], last = -1;
    for (var i = 0; i < p.length; i++) { var a = A.toMin(p[i].s), b = A.toMin(p[i].e); if (a < last || b == null && i < p.length - 1 || b != null && b < a) return null; ev.push({ k: 'in', t: p[i].s }); if (b != null) { ev.push({ k: 'out', t: p[i].e }); last = b; } } if (!ev.length) return null; return o.note ? { events: ev, note: o.note } : { events: ev };
  }
  function build(base, map, over, days, name) {
    var o = base ? JSON.parse(JSON.stringify(base)) : { format: 'otzaria-seder-tracker', version: 1, schema: 7, months: {} }, n = 0, keep = 0, no = 0, ids = Object.keys(map), first = Object.keys(days).sort()[0] || A.today(); o.exportedAt = new Date().toISOString(); o.months = o.months || {};
    if (!base) { var en = { from: first, weekDays: [0, 1, 2, 3, 4, 5, 6], byDay: {} }, lab = {}; ids.forEach(function (id) { var s = map[id]; lab[id] = { label: s.name }; en[id] = { start: s.from, end: s.to }; }); for (var w = 0; w < 7; w++) { var on = ids.filter(function (id) { return (map[id].days || []).indexOf(w) >= 0; }), e = en.byDay[w] = { sedarim: on }; on.forEach(function (id) { var h = map[id].wh && map[id].wh[w]; if (h) e[id] = { start: h.from, end: h.to }; }); } o.settings = { version: 7, reporterName: name || '', sedarim: lab, schedules: [en] }; }
    Object.keys(days).sort().forEach(function (k) { var d = days[k], ym = k.slice(0, 7); ids.forEach(function (id) { var r = d.s && d.s[map[id].id]; if (!r || !SD.has(r)) return; var x = back(map[id], r); if (!x) { no++; return; } var M = o.months[ym] = o.months[ym] || {}, D = M[k] = M[k] || {}, was = D[id]; if (was && ((was.events || []).length || was.absent || was.cancelled) && !over) { keep++; return; } D[id] = x; n++; }); if (d.note && n && o.months[ym] && o.months[ym][k] && !o.months[ym][k].note) o.months[ym][k].note = d.note; });
    return { o: o, n: n, keep: keep, no: no };
  }
  async function out() {
    var L = SD.list().filter(function (s) { return s.from && s.to || s.kind === 'flex'; }), days = {}, t = A.today(); if (!L.length) return A.toast('אין עדיין סדרים להעביר', 'error');
    var ks = (await A.keys()).filter(function (k) { return /^a:d:/.test(k); }); for (var i = 0; i < ks.length; i++) { var M = (await A.get(ks[i], {})) || {}; Object.keys(M).forEach(function (k) { if (k <= t && M[k] && M[k].s) days[k] = M[k]; }); } if (!Object.keys(days).length) return A.toast('אין עדיין רישומים להעביר', 'error');
    var base = null, q = await A.dialog('העברה ל״שמירת סדרים״', '<p>אוצריא אינה מאפשרת לתוסף לכתוב ישירות לתוסף אחר, ולכן ההעברה נעשית בקובץ.</p><p><b>כבר משתמשים ב״שמירת סדרים״?</b> מורידים שם גיבוי (הגדרות ← הורדת גיבוי) ובוחרים אותו כאן. הרישומים יתווספו אליו, ומה שרשום שם יישמר.</p><p><label class="a-btn is-pri">בחירת הגיבוי<input type="file" id="yo-f" accept=".json" hidden></label> <span id="yo-m" class="muted" role="status"></span></p>', [['ביטול', ''], ['אין לי שם רישומים', 'new'], ['המשך', 'ok']], function (box) { var ok = box.querySelector('[data-v="ok"]'); ok.disabled = true; box.querySelector('#yo-f').addEventListener('change', async function (e) { e.stopPropagation(); var f = e.target.files[0], m = box.querySelector('#yo-m'); if (!f) return; try { base = JSON.parse(await f.text()); } catch (x) { base = null; } if (!is(base)) base = null; m.textContent = base ? f.name : 'זה אינו קובץ גיבוי של ״שמירת סדרים״'; ok.disabled = !base; }); });
    if (!q.v) return; if (q.v === 'new') base = null; var lab = base ? (base.settings || {}).sedarim || {} : {}, slots = base ? IDS.filter(function (id) { return lab[id]; }) : IDS.slice(0, Math.min(4, L.length)), cur = base ? slots.map(function (id) { var h = (((base.settings.schedules || []).slice(-1)[0]) || {})[id] || {}; return { id: id, name: lab[id].label || '', from: h.start, to: h.end, kind: 'fixed' }; }) : []; if (!slots.length) return A.toast('בגיבוי אין סדרים', 'error');
    var used = [], pre = slots.map(function (id, j) { if (!base) return L[j].id; var c = cur[j], m = guess(c, L, used); if (m) used.push(m.id); return m ? m.id : ''; });
    var r = await A.dialog('איזה סדר לאן?', '<div class="a-form">' + slots.map(function (id, j) { return '<label>' + (base ? 'אל ״' + A.esc(cur[j].name) + '״' : 'סדר ' + (j + 1)) + ' <select data-yo="' + id + '">' + PL.opts([['', 'לא להעביר']].concat(L.filter(function (s) { return base || s.kind !== 'flex'; }).map(function (s) { return [s.id, s.name]; })), pre[j]) + '</select></label>'; }).join('') + (base ? '<label>יום שכבר רשום שם <select id="yo-o">' + PL.opts([['', 'להשאיר את מה שרשום שם'], ['1', 'להחליף במה שרשום באברך']], '') + '</select></label>' : '') + '</div>', [['ביטול', ''], ['יצירת הקובץ', 'ok']]); if (r.v !== 'ok') return;
    var map = {}, dup = false; r.box.querySelectorAll('[data-yo]').forEach(function (x) { var s = x.value && SD.byId(x.value); if (!s) return; if (Object.keys(map).some(function (k) { return map[k] === s; })) dup = true; map[x.dataset.yo] = s; }); if (dup) return A.toast('אותו סדר נבחר פעמיים', 'error'); if (!Object.keys(map).length) return A.toast('לא נבחר סדר', 'error');
    var b = build(base, map, !!(base && r.box.querySelector('#yo-o').value), days, (await A.get('a:me', {})).name); if (!b.n) return A.toast('אין רישומים חדשים להעביר', ''); A.download('seder-backup-avrech-' + t + '.json', JSON.stringify(b.o, null, 2), 'application/json');
    var z = await A.dialog('הקובץ מוכן', '<p><b>' + b.n + '</b> רישומים נכנסו לקובץ <span class="ltr">seder-backup-avrech-' + t + '.json</span>, בתיקיית ההורדות.</p>' + (b.keep ? '<p>' + b.keep + ' נשארו כמו שהם רשומים שם.</p>' : '') + (b.no ? '<p>' + b.no + ' לא הועברו, כי נרשמו בהם דקות בלי שעת כניסה, או ששעותיהם עוברות את חצות.</p>' : '') + '<p>ב״שמירת סדרים״: הגדרות ← שחזור מקובץ, ובוחרים את הקובץ.' + (base ? '' : ' השחזור מחליף שם את ההגדרות.') + ' אפשר לבטל שם את השחזור.</p>', [['סגירה', ''], ['פתיחת ״שמירת סדרים״', 'go']]); if (z.v === 'go') return AW.openPlug('com.otzaria.seder-tracker', '6a99d30f45c872077744587e');
  }
  // ------------------------------------------------------------ סימון ישיר (#223). מופיע רק אחרי ש״שמירת סדרים״ הודיעה שהיא תומכת:
  // היא פותחת את אברך עם seder: { v: 1, sedarim: { a: { label, start, end }, … } }, ואברך פותח אותה עם seder: { v: 1, from, months }, במבנה של הגיבוי שלה
  async function take(p) { if (!p || p.v !== 1 || !p.sedarim || typeof p.sedarim !== 'object') return false; var o = {}; IDS.forEach(function (id) { var s = p.sedarim[id]; if (s && s.label) o[id] = { label: String(s.label).slice(0, 60), start: ok(s) ? s.start : '', end: ok(s) ? s.end : '' }; }); if (!Object.keys(o).length) return false; await A.set('a:ysl', { sed: o, at: A.today() }); A.toast('״שמירת סדרים״ מחוברת. מעכשיו אפשר לעדכן אותה מכאן, בהגדרות', 'ok'); return true; }
  async function direct() {
    var L = await A.get('a:ysl', null), used = [], map = {}, days = {}, t = A.today(), from = A.add(t, -60); if (!L) return; Object.keys(L.sed).forEach(function (id) { var q = L.sed[id], m = guess({ name: q.label, from: q.start || '00:00', to: q.end || '00:00' }, SD.list(), used); if (m) { used.push(m.id); map[id] = m; } });
    var ms = {}; A.range(from, t).forEach(function (k) { ms[A.ym(k)] = 1; }); for (var i = 0, l = Object.keys(ms); i < l.length; i++) { var M = (await A.get('a:d:' + l[i], {})) || {}; Object.keys(M).forEach(function (k) { if (k >= from && k <= t && M[k] && M[k].s) days[k] = M[k]; }); }
    var b = build({ format: 'otzaria-seder-tracker', schema: 7, months: {} }, map, true, days, ''); if (!b.n) return A.toast('אין רישומים מהחודשיים האחרונים שמתאימים לסדרים שם', ''); return AW.openPlug('com.otzaria.seder-tracker', '6a99d30f45c872077744587e', { seder: { v: 1, from: 'com.otzaria.kollel-tracker', months: b.o.months } });
  }
  return { take: take, direct: direct, out: out, build: build, back: back, is: is, parse: parse, rec: rec, run: run };
})();
