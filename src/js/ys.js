/* אברך — ייבוא מקובץ הגיבוי של התוסף ״שמירת סדרים״ (seder-backup-….json): הסדרים, השעות בכל תקופה, הרישומים, החיסורים וההערות. */
'use strict';

var YS = (function () {
  var IDS = ['a', 'b', 'c', 'd'];
  function is(o) { return !!o && o.format === 'otzaria-seder-tracker' && !!o.months; }
  function ok(h) { return h && A.toMin(h.start) != null && A.toMin(h.end) != null ? { from: h.start, to: h.end } : null; }

  // האם הסדר מתקיים ביום בשבוע לפי כלל מסוים, ובאילו שעות
  function runs(e, id, w, schema) { var d = (e.byDay || {})[w]; if (d && Array.isArray(d.sedarim)) return d.sedarim.indexOf(id) >= 0; if (schema < 7 && Array.isArray(e.weekDays) && e.weekDays.indexOf(w) < 0) return false; return !Array.isArray(e.sedarim) || e.sedarim.indexOf(id) >= 0; }
  function hours(e, id, w) { return ok(((e.byDay || {})[w] || {})[id]) || ok(e[id]); }

  // הופך את הגיבוי לסדרים של ״אברך״. יום בשבוע ששעותיו שונות (ערב שבת) — סדר נפרד, כי שם הוא נמדד לפי שעות אחרות
  function parse(o) {
    var st = o.settings || {}, sch = (st.schedules || []).filter(function (e) { return e && e.from; }).sort(function (a, b) { return a.from < b.from ? -1 : 1; }), v = +(o.schema || st.version) || 1, last = sch[sch.length - 1] || {}, recs = {}, first = '', to = '', n = 0;
    Object.keys(o.months).forEach(function (m) { var M = o.months[m]; if (!M || typeof M !== 'object') return; Object.keys(M).forEach(function (k) { var d = M[k]; if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !d || typeof d !== 'object') return; var any = !!d.note; IDS.forEach(function (i) { var r = d[i]; if (r && ((r.events || []).length || r.absent || r.cancelled || r.note)) { any = true; n++; } }); if (!any) return; recs[k] = d; if (!first || k < first) first = k; if (k > to) to = k; }); });
    var pers = (st.periods || []).concat(v < 6 ? (st.noSeder || []).map(function (r) { return { from: r.from, to: r.to, noSeder: true }; }) : []).filter(function (p) { return p && p.from && p.to; }), out = [];
    IDS.filter(function (id) { return (st.sedarim || {})[id]; }).forEach(function (id) {
      var name = st.sedarim[id].label || 'סדר', g = {}, ks = [], used = sch.filter(function (e) { return e[id]; }).pop() || last;
      for (var w = 0; w < 7; w++) { if (!runs(last, id, w, v)) continue; var h = hours(last, id, w); if (!h) continue; var key = h.from + '|' + h.to; if (!g[key]) { g[key] = []; ks.push(key); } g[key].push(w); }
      if (!ks.length) { var h0 = ok(used[id]) || { from: '09:00', to: '13:00' }; ks = [h0.from + '|' + h0.to]; g[ks[0]] = [0, 1, 2, 3, 4]; out.stopped = 1; }
      ks.sort(function (a, b) { return g[b].length - g[a].length; });
      ks.forEach(function (key, i) {
        var h = key.split('|'), days = g[key], s = { ys: id, name: name + (i ? ' · ' + days.map(function (d) { return A.DOWS[d]; }).join(' ') : ''), kind: 'fixed', from: h[0], to: h[1], days: days, alt: [] }, wk = days[0];
        // כלל ישן יותר עם שעות אחרות, ותקופות — ״שעות שונות בתקופה״. בחיפוש נתפס הראשון, ולכן התקופות קודמות
        pers.slice().reverse().forEach(function (p) { if (p.noSeder || (Array.isArray(p.sedarim) && p.sedarim.indexOf(id) < 0)) return s.alt.push({ f: p.from, t: p.to, off: true }); var x = ok((p.hours || {})[id]); if (x && !i) s.alt.push({ f: p.from, t: p.to, from: x.from, to: x.to }); });
        sch.slice(0, -1).forEach(function (e, j) { var f = e.from < first ? first : e.from, t = A.add(sch[j + 1].from, -1), x = hours(e, id, wk); if (!first || t < f) return; if (!runs(e, id, wk, v)) s.alt.push({ f: f, t: t, off: true }); else if (x && (x.from !== s.from || x.to !== s.to)) s.alt.push({ f: f, t: t, from: x.from, to: x.to }); });
        if (!s.alt.length) delete s.alt; out.push(s);
      });
    });
    return { sed: out, recs: recs, first: first, to: to, n: n, name: st.reporterName || '', grades: ((last.a || {}).grades || []).slice() };
  }
  // כניסות ויציאות → כניסה, יציאה, וחזרות. כניסה שלא נרשמה לה יציאה נשארת פתוחה, כמו בתוסף המקורי
  function rec(r) {
    var p = [], cur = null; (r.events || []).forEach(function (e) { if (!e || A.toMin(e.t) == null) return; if (e.k === 'in') { cur = { s: e.t, e: '' }; p.push(cur); } else if (cur) { cur.e = e.t; cur = null; } });
    var o = {}; if (r.absent || r.cancelled) { o.abs = true; if (r.note) o.why = r.note; return o; } if (r.note) o.note = r.note; if (p[0]) { o.in = p[0].s; if (p[0].e) o.out = p[0].e; } if (p.length > 1) o.more = p.slice(1); return o;
  }

  async function run(o) {
    var P = parse(o), c = await A.get('a:conf', {}), cur = (c.sedarim || []).filter(function (s) { return s.kind !== 'flex'; }); if (!P.n && !P.sed.length) return A.toast('בגיבוי הזה אין סדרים ואין רישומים', 'error');
    var names = {}; P.sed.forEach(function (s) { if (!names[s.ys]) names[s.ys] = []; names[s.ys].push(s); });
    var row = function (id) { var l = names[id], m = cur.filter(function (s) { return s.name === l[0].name; })[0]; return '<label>' + A.esc(l[0].name) + ' <small class="muted">' + l.map(function (s) { return '<span class="ltr">' + s.from + '–' + s.to + '</span> (' + s.days.map(function (d) { return A.DOWS[d]; }).join(' ') + ')'; }).join(', ') + '</small> <select data-ys="' + id + '">' + PL.opts([['', 'סדר חדש, עם השעות מהגיבוי']].concat(cur.map(function (s) { return [s.id, 'לתוך ״' + s.name + '״ שכבר קיים']; })), m ? m.id : '') + '</select></label>'; };
    var gr = P.grades.filter(function (g) { return g && g.isLate; }), r = await A.dialog('ייבוא מ״שמירת סדרים״', '<div class="a-form"><p>נמצאו <b>' + P.n + '</b> רישומים' + (P.first ? ', מ' + A.esc(A.heb(P.first)) + ' עד ' + A.esc(A.heb(P.to)) : '') + '. לאן להכניס כל סדר?</p>' + Object.keys(names).map(row).join('') +
      '<label>יום שכבר רשום כאן <select id="ys-m">' + PL.opts([['keep', 'להשאיר את מה שרשום כאן'], ['over', 'להחליף במה שבגיבוי']], 'keep') + '</select></label>' + (gr.length ? '<label class="sd-inl"><input type="checkbox" class="sw" id="ys-g"' + (c.late && c.late.gOn ? '' : ' checked') + '> לייבא גם את דרגות האיחור</label>' : '') + '<p class="muted">הגיבוי של ״שמירת סדרים״ לא משתנה, ואפשר להמשיך להשתמש בתוסף ההוא. את הייבוא אפשר לבטל בהגדרות, ב״ביטול השחזור או האיפוס האחרון״.</p></div>', [['ביטול', ''], ['ייבוא', 'ok']]);
    if (r.v !== 'ok') return; var undo = await AW.dump(), over = PL.val(r.box, '#ys-m') === 'over', to = {}, made = 0, res = { rec: 0, keep: 0, ex: 0 };
    c.sedarim = c.sedarim || [];
    Object.keys(names).forEach(function (id) { var v = r.box.querySelector('[data-ys="' + id + '"]').value; var ex = v && SD.byId(v), rest = names[id]; if (ex) rest = rest.filter(function (s) { return (ex.days || []).length && !s.days.some(function (d) { return ex.days.indexOf(d) >= 0; }); }); to[id] = (v ? [v] : []).concat(rest.map(function (s) { var dup = v && c.sedarim.filter(function (q) { return q.name === s.name && q.from === s.from; })[0]; if (dup) return dup.id; var x = Object.assign({}, s, { id: A.uid('s'), since: P.first || A.today() }); delete x.ys; c.sedarim.push(x); made++; return x.id; })); });
    var g0 = r.box.querySelector('#ys-g'); if (g0 && g0.checked) { var base = 0, gs = []; P.grades.forEach(function (g) { if (!g) return; if (g.isLate) gs.push({ m: base + 1, n: g.name || 'איחור', f: 0 }); base = g.maxMinutes == null ? base : +g.maxMinutes; }); var fr = P.grades[0]; c.late = Object.assign({}, c.late, { gOn: true, grades: gs, grace: fr && !fr.isLate ? +fr.maxMinutes || 0 : 0 }); }
    await A.set('a:conf', c); if (P.name) { var me = await A.get('a:me', {}); if (!me.name) { me.name = P.name; await A.set('a:me', me); } }
    // חודש שלם בכתיבה אחת, כדי לא לחרוג ממכסת הקריאות של אוצריא
    var by = {}; Object.keys(P.recs).forEach(function (k) { (by[A.ym(k)] = by[A.ym(k)] || []).push(k); });
    for (var ms = Object.keys(by), i = 0; i < ms.length; i++) { var M = await A.get('a:d:' + ms[i], {});
      by[ms[i]].forEach(function (k) { var d = P.recs[k], x = M[k] = M[k] || {}; x.s = x.s || {};
        IDS.forEach(function (id) { var q = d[id]; if (!q || !to[id]) return; var n = rec(q); if (!Object.keys(n).length) return;
          var on = SD.on(k).map(function (s) { return s.id; }), t = to[id].filter(function (y) { return on.indexOf(y) >= 0; })[0];
          if (!t) { // נרשם ביום שבו הסדר לא קבוע: נכנס כהוספה ליום, ונספר בלימוד
            var m = n.abs ? 0 : A.span(n.in, n.out) + (n.more || []).reduce(function (a, z) { return a + A.span(z.s, z.e); }, 0); if (!m) return; x.ex = x.ex || []; var nm = names[id][0].name; if (x.ex.some(function (z) { return z.n === nm && z.t === n.in; })) return; x.ex.push({ n: nm, t: n.in, m: m, c: true }); if (n.note && String(x.note || '').indexOf(n.note) < 0) x.note = (x.note ? x.note + ' · ' : '') + n.note; res.ex++; return; }
          var old = x.s[t], has = old && (old.in || old.min || old.abs || (old.list || []).length || old.open); if (has && !over) { res.keep++; return; } x.s[t] = has ? n : Object.assign({}, old, n); res.rec++; });
        if (d.note && x.note !== d.note) x.note = x.note && !over ? (x.note.indexOf(d.note) >= 0 ? x.note : x.note + ' · ' + d.note) : d.note; });
      await A.set('a:d:' + ms[i], M); }
    await A.set('b:undo', undo);
    await A.dialog('הייבוא הסתיים', '<p>יובאו <b>' + res.rec + '</b> רישומים' + (made ? made > 1 ? ', ונוספו ' + made + ' סדרים להגדרות' : ', ונוסף סדר אחד להגדרות' : '') + '.</p>' + (res.keep ? '<p>' + res.keep + ' רישומים נשארו כמו שהיו כאן, כי באותו יום הסדר כבר היה רשום.</p>' : '') + (res.ex ? '<p>' + res.ex + ' רישומים היו בימים שאין בהם סדר קבוע. הם נוספו ליום כ״הוספה״, ונספרים בלימוד.</p>' : ''), [['סגירה', '']]);
    A.go('sedarim', P.to ? { day: P.to } : undefined); return res;
  }
  return { is: is, parse: parse, rec: rec, run: run };
})();
