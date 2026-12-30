/* אברך — כתיבה חופשית (#186): כותבים משפט, רואים מה הובן, והתוסף מכניס למקום. ההבנה — js/parse.js. כאן המסך, הביצוע והביטול. */
'use strict';

var FT = (function () {
  var draft = '', choices = {}, off = {}, acts = [], undoL = null, barT = null;
  var EX1 = { home: 'יש לי מבחן על בבא קמא פרק א׳ ביום שלישי הבא בשעה 4', kab: 'קבלה: להיכנס לסדר בזמן, כל יום, תזכורת ב8:30', chav: 'חברותא עם משה בימים א׳ עד ה׳ בשעה 4', sedarim: 'הייתי בסדר א׳ מ9 עד 1, ובסדר ב׳ איחרתי 10 דקות כי הייתי אצל רופא', hesbon: 'ישנתי מ2 עד 3', done: 'למדתי בסדר א׳ תוספות בדף ב׳', goals: 'למדתי מ10 עד 11 בלילה', plan: 'לסיים בבא קמא עד פסח 118 דפים', tasks: 'צריך לסכם את הסוגיה עד יום חמישי', money: 'קיבלתי מלגה 1500 ש״ח', graphs: 'כמה למדתי השבוע?' };
  var HELP = [['באוצריא', ['פתח בבא קמא דף כ', 'חפש באוצריא מצות תלמוד תורה', 'איתור ספר קצות החושן', 'פתח את התוסף הדרנא', 'להעביר את הרישומים לשמירת סדרים']], ['מבחנים ואירועים', ['מבחן חודשי ביום שלישי הבא בשעה 4, החומר: בבא קמא פרק א׳, מלגה 300 ש״ח, להזכיר שבוע לפני ויום לפני', 'יש לי מבחן על בבא קמא פרק א׳ בכ״ה שבט בשעה 4', 'חתונה של דוד בעוד שבועיים בערב', 'תזכיר לי להתקשר לראש הכולל מחר ב10:00', 'חברותא עם משה בימים א׳ עד ה׳ בשעה 4']], ['שמירת סדרים', ['נכנסתי לסדר א׳ ב9:10 ויצאתי ב1', 'אתמול הייתי בכל הסדרים', 'לא הייתי בסדר ב׳ כי הייתי חולה', 'איחרתי רבע שעה לסדר א׳']], ['לימוד וסימונים', ['למדתי מ10 עד 11 בלילה', 'למדתי בסדר א׳ בבא קמא דף ב׳', 'מוסר בוקר', 'לסיים בבא קמא עד פסח 118 דפים']], ['חיוג', ['תתקשר למשה כהן', 'חייג לחברותא']], ['קבלות', ['קבלה: להיכנס לסדר בזמן, כל יום, תזכורת ב8:30', 'עמדתי בקבלה']], ['משימות וכסף', ['צריך לסכם את הסוגיה עד יום חמישי', 'שילמתי 50 ש״ח על ספרים']], ['הגדרות ותגובות', ['מצב לילה', 'להגדיל את הטקסט', 'ביטול סיסמה', 'להסתיר את עמוד כוללים', 'הדיווחים באוצריא', 'גימטריה של תורה', 'תגובה: היה מועיל אם…', 'בקשת תכונה: …']], ['יצוא ושאלות', ['תוציא את הסדרים של חודש שעבר לאקסל', 'יצוא שמירת סדרים כ כסלו עד יח טבת', 'דוח נוכחות לכולל', 'כמה למדתי השבוע?', 'מה יש לי מחר?']]];

  // הנתונים שההבנה נשענת עליהם
  async function preload() { var t = A.today(); await PL.loadAll(A.range(A.add(t, -70), A.add(t, 70))); for (var i = 0, l = ['a:events', 'a:tasks', 'a:plan', 'a:money', 'a:frames']; i < l.length; i++) await A.get(l[i], []); await A.get('a:kab', {}); await CT.load(); }

  // ------------------------------------------------------------ תשובות לשאלות
  async function answer(d) {
    var t = A.today(), o = [];
    if (d.q === 'sum') { await PL.loadAll(d.keys); var past = d.keys.filter(function (k) { return k <= t; }), s = SD.summary(past, d.sids || undefined), n = function (v, a, b) { return v === 1 ? a : v + ' ' + b; }; return ['לימוד: ' + A.dur(s.min) + ' שעות, ב־' + n(s.days, 'יום אחד', 'ימים'), 'סדרים מלאים: ' + s.full + ' · איחורים: ' + s.late + (s.lateMin ? ' (' + A.dur(s.lateMin) + ')' : '') + ' · חיסורים: ' + s.abs]; }
    var evs = A.peek('a:events') || [], line = function (x) { return A.DOW[A.wd(x.k)] + ' ' + A.heb(x.k) + (x.e.time && !x.sub ? ' ' + x.e.time : '') + ' — ' + (x.sub ? 'הגשה: ' : '') + x.e.title; };
    if (d.q === 'test') { o = PL.upcoming(evs.filter(function (e) { return e.kind === 'test'; }), t, 370).filter(function (x) { return !x.sub; }).slice(0, 3).map(function (x) { return line(x) + (x.e.material ? ' (' + x.e.material + ')' : ''); }); return o.length ? o : ['לא רשום מבחן קרוב']; }
    if (d.q === 'agenda') { o = PL.upcoming(evs, d.f, A.num(d.t) - A.num(d.f)).map(line).concat((A.peek('a:tasks') || []).filter(function (x) { return !x.done && x.due && x.due >= d.f && x.due <= d.t; }).map(function (x) { return A.DOW[A.wd(x.due)] + ' ' + A.heb(x.due) + ' — משימה: ' + x.t; })); return o.length ? o.slice(0, 12) : ['לא רשום כלום']; }
    (A.peek('a:plan') || []).filter(function (p) { return ST.isDay(p, t) && !(p.log || {})[t]; }).forEach(function (p) { o.push(p.name + ': ' + ST.todayText(p)); });
    var g = SD.day(t).g || {}; ((A.peek('a:conf') || {}).goals || []).forEach(function (x) { if (!x.off && !g[x.id]) o.push(x.text); }); var gl = SD.goalOf(t), m = SD.goalMin(t); if (gl > m) o.push('ליעד היומי חסרות ' + A.dur(gl - m) + ' שעות'); return o.length ? o : ['לא נשאר כלום. הכול נעשה'];
  }

  // ------------------------------------------------------------ ביצוע
  // לפני כל כתיבה שומרים את מה שהיה, כדי שאפשר יהיה לבטל
  async function keep(k) { if (!undoL || undoL.some(function (x) { return x[0] === k; })) return; var v = A.peek(k); if (v === undefined) v = await A.call('storage.get', { key: k }); undoL.push([k, v == null ? null : JSON.stringify(v)]); }
  async function push(k, o) { await keep(k); var l = (await A.get(k, [])) || []; l.push(o); await A.set(k, l); return o; }
  async function editDay(k, f) { await keep('a:d:' + A.ym(k)); return SD.edit(k, f); }
  function addW(x, id, t) { x.w = x.w || {}; x.w[id] = x.w[id] && x.w[id].indexOf(t) < 0 ? x.w[id] + '\n' + t : t; }
  function rec(x, k, id) { x.s = x.s || {}; var o = x.s[id] = x.s[id] || {}, s = SD.byId(id); if (s && SD.on(k).indexOf(s) < 0) o.x = 1; return o; }

  async function exec(a) {
    var d = a.d, c, i, l, x;
    switch (a.type) {
      case 'event': x = { id: A.uid('e'), kind: d.kind, title: d.title, date: d.date, time: d.time, rep: d.rep, pay: d.pay, more: d.more, material: d.material, submit: d.submit, remind: d.remind, days: d.days, to: d.to, who: d.who, bef: d.bef, frame: d.frame, note: d.note, done: {} }; await push('a:events', x); a.fix = function () { return PL.editEvent(x); };
        if (d.plan) a.after = function () { return ST.edit({ name: d.title, what: d.material || '', from: A.today(), to: A.add(d.date, -1), unit: 'דפים', days: [0, 1, 2, 3, 4], reviews: 1, src: 'free', subs: ['day'], goals: [], isNew: true }); }; return;
      case 'ctl': a.after = function () { return CTL.run(d); }; return;
      case 'otz': a.after = function () { return OT.run(d); }; return;
      case 'dial': a.after = function () { return CH.dial(d.p, { timer: d.chav }); }; return;
      case 'kab+': await keep('a:kab'); x = await KB.add({ t: d.t, days: d.days, from: d.from, to: d.to, rem: d.rem }); a.fix = function () { return A.go('kab', { focus: '#kb-' + x.id }); }; return;
      case 'kab': await keep('a:kab'); return KB.put(d.k, d.id, d.v);
      case 'task': x = { id: A.uid('t'), t: d.t, due: d.due }; await push('a:tasks', x); a.fix = function () { return XT.editTask(x); }; return;
      case 'taskdone': await keep('a:tasks'); l = await A.get('a:tasks', []); l.forEach(function (q) { if (q.id === d.id) q.done = A.today(); }); return A.set('a:tasks', l);
      case 'money': x = { id: A.uid('m'), kind: d.kind, date: d.date, sum: d.sum, text: d.text }; await push('a:money', x); a.fix = function () { return PL.editMoney(x); }; return;
      case 'plan': x = { id: A.uid('p'), log: {}, name: d.name, what: d.what, from: d.from, to: d.to, total: d.total, unit: d.unit, days: d.days, reviews: 2, alert: true, subs: ['month', 'week'], goals: [], src: 'free' }; await push('a:plan', x); a.fix = function () { return ST.edit(x); }; return;
      case 'plog': await keep('a:plan'); l = await A.get('a:plan', []); l.forEach(function (p) { if (p.id === d.id) { p.log = p.log || {}; p.log[d.k] = (+p.log[d.k] || 0) + d.n; } }); return A.set('a:plan', l);
      case 'goal+': await keep('a:conf'); c = await A.get('a:conf', {}); (c.goals = c.goals || []).push({ id: A.uid('g'), text: d.text, since: A.today() }); return A.set('a:conf', c);
      case 'seder+': await keep('a:conf'); c = await A.get('a:conf', {}); x = { id: A.uid('s'), name: d.name, kind: d.kind, from: d.from, to: d.to, days: d.days, since: A.today() }; (c.sedarim = c.sedarim || []).push(x); await A.set('a:conf', c); a.fix = function () { return SD.sederDialog(x); }; return;
      case 'goal': return editDay(d.k, function (q) { q.g = q.g || {}; q.g[d.id] = 1; });
      case 'mark': return editDay(d.k, function (q) { d.ids.forEach(function (id) { var m = MK.byId(id); if (!m) return; if (m.per === 'seder') (d.sids || []).forEach(function (s) { MK.put(q, m, s, true); }); else MK.put(q, m, null, true); }); });
      case 'note': return editDay(d.k, function (q) { q.note = q.note ? q.note + '\n' + d.text : d.text; });
      case 'w': return editDay(d.k, function (q) { addW(q, d.id, d.text); });
      case 'ex': return editDay(d.k, function (q) { (q.ex = q.ex || []).push({ n: d.n, m: d.m, c: 1 }); });
      case 'timer+': x = 'a:tl:' + A.ym(d.k); await keep(x); l = await A.get(x, {}); (l[d.k] = l[d.k] || []).push({ s: d.s, e: d.e, m: d.m }); await A.set(x, l); if (d.w) await editDay(d.k, function (q) { addW(q, '*', d.w); }); return;
      case 'hes': x = 'a:sl:' + A.ym(d.k); await keep(x); l = await A.get(x, {}); c = HS.own(l, d.k); var sz = HS.cfg().slot; HS.slots().forEach(function (m) { var ov = function (o) { return Math.min(d.t + o, m + sz) - Math.max(d.f + o, m); }; if (Math.max(ov(0), ov(1440)) >= sz / 2) c[m] = d.cat; }); return A.set(x, l);
      case 'abs': for (i = 0; i < d.pairs.length; i++) await editDay(d.pairs[i][0], function (q) { var id = d.pairs[i][1], o = rec(q, d.pairs[i][0], id); ['in', 'out', 'min', 'open', 'list', 'more', 'brk'].forEach(function (f) { delete o[f]; }); o.abs = true; if (d.why) o.why = d.why; else delete o.why; }); x = d.pairs[0]; if (d.pairs.length === 1) a.fix = function () { return SD.dayDialog(x[0], x[1]); }; return;
      case 'seder': for (i = 0; i < d.pairs.length; i++) await seder(d, d.pairs[i][0], d.pairs[i][1]); x = d.pairs[0]; if (d.pairs.length === 1) a.fix = function () { return SD.dayDialog(x[0], x[1]); }; return;
      case 'timer': await keep('a:run'); await keep('a:tl:' + A.ym(A.today())); return AW.timer(d.op);
      case 'exp': a.after = async function () { if (d.open) return EX.open(null, d.open); return EX.run(d.secs, d.keys, d.fmt, (await A.get('a:me', {})).name, d.sids ? { sids: d.sids } : {}); }; return;
    }
  }
  function seder(d, k, id) {
    return editDay(k, function (q) {
      var s = SD.eff(k, SD.byId(id)), o = rec(q, k, id); delete o.abs;
      if (d.brk) { o.brk = d.brk; return; }
      if (s.kind === 'flex') {
        if (d.in && d.out) { (o.list = o.list || []).push({ s: d.in, e: d.out }); } else if (d.in) o.open = d.in; else if (d.out) { if (o.open) { (o.list = o.list || []).push({ s: o.open, e: d.out }); delete o.open; } } else if (d.min) o.min = (o.min || 0) + d.min; else if (d.full) o.min = s.max || s.min || o.min;
      } else {
        if (d.full) { o.in = s.from; delete o.min; var a = A.toMin(s.from), b = A.toMin(s.to); if (k === A.today() && A.nowMin() < (b < a ? b + 1440 : b)) delete o.out; else o.out = s.to; }
        if (d.late && !d.in) o.in = A.hhmm(A.toMin(s.from) + d.late); if (d.in) o.in = d.in; if (d.out) o.out = d.out; if (d.fill && !o.in) o.in = s.from; if (d.min) { o.min = d.min; delete o.in; delete o.out; }
      }
      if (d.why) o.why = d.why; if (d.w) addW(q, id, d.w);
    });
  }
  async function runAll(list) {
    undoL = []; var done = [], bad = null; for (var i = 0; i < list.length; i++) { try { await exec(list[i]); done.push(list[i]); } catch (e) { console.error(e); bad = list[i]; } }
    await A.refresh(); if (bad) A.toast('לא הצלחתי לרשום: ' + bad.title, 'error'); bar(done.filter(function (a) { return a.type !== 'exp' && a.type !== 'timer' && !/^(?:dial|otz|ctl)$/.test(a.type); }));
    for (i = 0; i < done.length; i++) if (done[i].after) await done[i].after();
  }
  async function undo() { var l = undoL || []; undoL = null; for (var i = 0; i < l.length; i++) { if (l[i][1] == null) await A.del(l[i][0]); else await A.set(l[i][0], JSON.parse(l[i][1])); } RM.later(); AW.applyNav(); await A.refresh(); A.toast('בוטל. הכול חזר למה שהיה', 'ok'); }

  // פס בתחתית המסך: מה נרשם, ביטול ותיקון
  function closeBar() { clearTimeout(barT); var x = A.$('ft-bar'); if (x) x.remove(); }
  function bar(l) {
    closeBar(); if (!l.length) return; document.querySelectorAll('.a-toast').forEach(function (x) { x.remove(); }); var b = document.createElement('div'); b.id = 'ft-bar'; b.className = 'ft-bar'; b.setAttribute('role', 'status');
    b.innerHTML = IC('check') + '<span>' + A.esc(l.length === 1 ? 'נרשם. ' + l[0].title : 'נרשמו ' + l.length + ' דברים') + '</span><button type="button" class="a-btn is-s" data-fb-act="undo">ביטול</button>' + (l.length === 1 && l[0].fix ? '<button type="button" class="a-btn is-s" data-fb-act="fix">תיקון</button>' : '') + '<button type="button" class="a-btn is-s" data-fb-act="rep">התכוונתי אחרת</button>' + '<button type="button" class="a-x" data-fb-act="x" aria-label="סגירה">' + IC('x') + '</button>';
    b.onclick = function (e) { var q = e.target.closest('[data-fb-act]'); if (!q) return; closeBar(); if (q.dataset.fbAct === 'undo') undo(); else if (q.dataset.fbAct === 'fix') l[0].fix(); else if (q.dataset.fbAct === 'rep') undo().then(function () { report(l.map(function (a) { return a.src || ''; }).filter(function (x, i, z) { return x && z.indexOf(x) === i; }).join(', '), l); }); }; document.body.appendChild(b); barT = setTimeout(closeBar, 20000);
  }

  // ------------------------------------------------------------ המסך
  function ready() { var l = acts.filter(function (a) { return !off[a.src + a.title] && !/^(?:open|ask)$/.test(a.type); }); return l.length && l.every(function (a) { return !a.need.length; }) ? l : null; }
  function card(a, i) {
    var x = off[a.src + a.title], h = '<div class="ft-c' + (x ? ' is-off' : '') + (a.need.length || a.d.no ? ' is-need' : '') + '"><div class="ft-ch"><b>' + A.esc(a.title) + '</b>' + (/^(?:open|ask)$/.test(a.type) ? '' : '<button type="button" class="a-link" data-fo="' + i + '">' + (x ? 'להחזיר' : 'לא לרשום') + '</button>') + '</div>'; if (x) return h + '</div>';
    h += a.lines.filter(Boolean).map(function (l) { return '<p>' + A.esc(l) + '</p>'; }).join('') + (a.type === 'ask' ? '<div data-fa="' + i + '"></div>' : '');
    h += a.ask.map(function (q) { return '<div class="ft-q"><span>' + A.esc(q.q) + '</span><span class="a-seg">' + q.opts.map(function (o) { return '<button type="button" data-fk="' + A.esc(q.key) + '" data-fv="' + A.esc(o[0]) + '" class="' + (String(o[0]) === String(q.cur == null ? '\u0000' : q.cur) ? 'is-on' : '') + '">' + A.esc(o[1]) + '</button>'; }).join('') + '</span></div>'; }).join('');
    h += a.need.filter(function (q) { return q.input; }).map(function (q) { return '<label class="ft-q"><span>' + A.esc(q.q) + '</span><input type="' + q.input + '" data-fi="' + A.esc(q.key) + '"' + (q.input === 'number' ? ' min="1"' : '') + '></label>'; }).join('');
    if (a.type === 'open') h += AW.find(a.d.q || '').slice(0, 3).map(function (it, j) { return '<button type="button" class="a-link" data-fj="' + i + '|' + j + '">לפתוח: ' + A.esc(it[1]) + '</button>'; }).join(' · ');
    return h + '</div>';
  }
  async function open(text) {
    if (typeof text === 'string') draft = text; choices = {}; off = {}; acts = []; closeBar(); await preload(); var page = A.cur(), jump = null;
    var help = '<details class="ft-help"' + (draft ? '' : ' open') + '><summary>מה אפשר לכתוב?</summary>' + HELP.map(function (g) { return '<div><small>' + g[0] + '</small>' + g[1].map(function (x) { return '<button type="button" class="ft-ex">' + A.esc(x) + '</button>'; }).join('') + '</div>'; }).join('') + '</details>';
    var r = await A.dialog('כתיבה חופשית', '<div class="ft"><textarea id="ft-t" rows="2" placeholder="' + A.esc('למשל: ' + (EX1[page] || EX1.home)) + '">' + A.esc(draft) + '</textarea><div id="ft-p" aria-live="polite"></div>' + help + '<p><button type="button" class="a-link" data-rep="1">התכוונתי אחרת? לדווח</button></p></div>', [['סגירה', ''], ['לרשום', 'ok']], function (box) {
      var t = box.querySelector('#ft-t'), p = box.querySelector('#ft-p'), ok = box.querySelector('.a-dlg-f [data-v=ok]'), tm;
      var draw = function () {
        clearTimeout(tm); if (t.value.trim() && !draft.trim()) box.querySelector('.ft-help').open = false; draft = t.value; try { acts = draft.trim() ? FP.parse(draft, { choices: choices, page: page }) : []; } catch (e) { console.error(e); acts = []; }
        p.innerHTML = acts.map(card).join(''); var l = ready(); ok.disabled = !l; ok.textContent = l && l.every(function (a) { return a.type === 'exp'; }) ? 'ליצא' : l && l.every(function (a) { return /^(?:otz|dial|ctl)$/.test(a.type); }) ? 'לבצע' : 'לרשום';
        acts.forEach(function (a, i) { if (a.type === 'ask') answer(a.d).then(function (o) { var e = p.querySelector('[data-fa="' + i + '"]'); if (e && acts[i] === a) e.innerHTML = o.map(function (x) { return '<p>' + A.esc(x) + '</p>'; }).join(''); }); });
      };
      t.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(draw, 180); });
      t.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); draw(); if (!ok.disabled) ok.click(); } });
      box.addEventListener('click', function (e) { if (e.target.closest('[data-rep]')) return report(t.value, acts); var b = e.target.closest('[data-fk],[data-fo],.ft-ex,[data-fj]'); if (!b) return; if (b.dataset.fk) choices[b.dataset.fk] = b.dataset.fv; else if (b.dataset.fo) { var a = acts[+b.dataset.fo]; off[a.src + a.title] = !off[a.src + a.title]; } else if (b.dataset.fj) { var j = b.dataset.fj.split('|'); jump = AW.find(acts[+j[0]].d.q || '')[+j[1]]; box.querySelector('.a-x').click(); return; } else { t.value = b.textContent; box.querySelector('.ft-help').open = false; t.focus(); } draw(); });
      box.addEventListener('change', function (e) { if (e.target.dataset.fi && e.target.value) { choices[e.target.dataset.fi] = e.target.value; draw(); } });
      ok.addEventListener('click', function (e) { if (t.value !== draft) { draw(); if (ok.disabled) e.stopPropagation(); } });
      draw(); setTimeout(function () { t.focus(); t.setSelectionRange(t.value.length, t.value.length); }, 0);
    });
    if (jump) { draft = ''; return AW.jump(jump); } if (r.v !== 'ok') return; var l = ready(); if (!l) return; draft = ''; await runAll(l);
  }
  // ------------------------------------------------------------ דיווח על משפט שהובן אחרת
  function said(l) { return (l || []).map(function (a) { return a.title + (a.lines && a.lines.filter(Boolean).length ? ' (' + a.lines.filter(Boolean).join('; ') + ')' : ''); }).join(' | ') || 'לא הובן'; }
  async function report(text, l, hits) {
    var r = await A.dialog('התכוונתי אחרת', '<div class="a-form"><label>מה כתבתם <textarea id="fr-t" rows="2">' + A.esc(text || '') + '</textarea></label><p class="muted">התוסף הבין: ' + A.esc(said(l)) + '</p><label>למה התכוונתם? <textarea id="fr-m" rows="3" maxlength="1500" placeholder="למשל: התכוונתי שזה יירשם כשעת יציאה מסדר ב׳"></textarea></label><p class="muted">הדיווח נשלח למפתח, ובעזרתו הכתיבה החופשית משתפרת בגרסאות הבאות. הפנייה ציבורית: כדאי למחוק מהמשפט שמות ופרטים אישיים.</p></div>', [['ביטול', ''], ['שליחה', 'ok']]);
    if (r.v !== 'ok') return; var t = PL.val(r.box, '#fr-t'), m = PL.val(r.box, '#fr-m'); if (!m) { A.toast('צריך לכתוב למה התכוונתם', 'error'); return report(t, l, hits); }
    return AW.sendFb('כתבתי: ' + t + '\nהתוסף הבין: ' + said(l) + (hits && hits.length ? '\nתוצאות החיפוש: ' + hits.map(function (h) { return h[1]; }).join(', ') : '') + '\nהתכוונתי: ' + m, 'כתיבה חופשית', 'other');
  }
  // ------------------------------------------------------------ התיבה: כתיבה וחיפוש פונקציה יחד. משמשת בסרגל העליון ובעמוד הבית הנקי
  var loaded = false;
  function read(q) { try { var n = q.trim().split(/\s+/).length, l = FP.parse(q, { page: A.cur() }).filter(function (a) { return a.type !== 'open'; }); return l.length && (n > 2 || l.every(function (a) { return !a.need.length; })) ? l : null; } catch (e) { return null; } }
  function direct(l) { return l && l.every(function (a) { return a.type !== 'ask' && !a.fz && !a.need.length && !a.d.no && a.ask.every(function (x) { return x.cur != null; }); }); }
  var TRY = ['הייתי בסדר א׳ מ9 עד 1', 'חברותא עם משה בימים א׳ עד ה׳ בשעה 4', 'כמה למדתי השבוע?'];
  function attach(inp, pan) {
    var tm, seq = 0, l = null, hits = [], cur = -1;
    var close = function () { clearTimeout(tm); seq++; pan.hidden = true; inp.setAttribute('aria-expanded', 'false'); }, btns = function () { return [].slice.call(pan.querySelectorAll('.cmd-i')); };
    var sel = function (i) { var b = btns(); cur = b.length ? (i + b.length) % b.length : -1; b.forEach(function (x, j) { x.classList.toggle('is-on', j === cur); if (j === cur) x.scrollIntoView({ block: 'nearest' }); }); };
    var row = function (a, i, ic, t, s) { return '<button type="button" class="cmd-i" data-c="' + a + '" data-i="' + i + '">' + IC(ic) + '<span><b>' + t + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</span></button>'; };
    var draw = async function () {
      clearTimeout(tm); var my = ++seq, q = inp.value.trim(); if (!loaded) { await preload(); loaded = true; } if (my !== seq || !inp.isConnected) return; l = q ? read(q) : null; hits = q ? AW.find(q, !!l && q.split(/\s+/).length > 2).slice(0, 6) : []; var h = '';
      if (!q) h = '<p class="cmd-h">כותבים משפט והוא נרשם, או שם של פונקציה והיא נפתחת. למשל:</p>' + TRY.map(function (x, i) { return row('try', i, 'done', A.esc(x)); }).join('') + row('all', 0, 'about', 'כל מה שאפשר לכתוב');
      else {
        var act = ''; if (l) { var isQ = l[0].type === 'ask', dr = direct(l); act = l.length === 1 && l[0].d.op === 'link' ? '<a class="cmd-i" data-c="lnk" data-i="0" href="' + A.esc(CTL.href(l[0].d)) + '">' + IC('daily') + '<span><b>' + A.esc(l[0].title) + '</b><small>' + A.esc(l[0].lines[0] || 'נפתח באוצריא') + '</small></span></a>' : isQ ? '<div class="cmd-a"><b>' + A.esc(l[0].title) + '</b><div id="cmd-ans"></div></div>' : row('do', 0, 'check', (l.every(function (a) { return /^(?:otz|dial|ctl)$/.test(a.type); }) ? '' : dr ? 'לרשום: ' : 'להמשיך: ') + A.esc(l.map(function (a) { return a.title; }).join(' · ')), A.esc(l.reduce(function (o, a) { return o.concat(a.lines); }, []).filter(Boolean).join(' · ') + (dr ? '' : ' — חסר פרט')) + (dr && l.some(function (a) { return a.ask.length || a.type === 'exp'; }) ? row('edit', 0, 'gear', 'לשנות פרטים לפני הרישום', '') : '')); }
        var fs = hits.map(function (it, i) { return row('fn', i, 'search', A.esc(it[1]), A.esc(AW.where(it))); }).join(''), short = hits.length && !(l && l[0].type === 'ctl') && (q.split(/\s+/).length < 3 || hits.some(function (h) { return h[1] === q; }));
        h = (short ? fs + act : act + fs) || '<p class="cmd-h">לא הובן, ולא נמצאה פונקציה כזו.</p>' + row('feat', 0, 'mail', 'בקשה להוסיף תכונה כזו', 'הבקשה נשלחת למפתח'); h += '<div class="cmd-f"><button type="button" class="a-link" data-c="rep">התכוונתי אחרת? לדווח</button><button type="button" class="a-link" data-c="feat">בקשת תכונה</button><button type="button" class="a-link" data-c="all">כל מה שאפשר לכתוב</button></div>';
      }
      pan.innerHTML = h; pan.hidden = false; inp.setAttribute('aria-expanded', 'true'); sel(0); if (!q) sel(-1), cur = -1, btns().forEach(function (x) { x.classList.remove('is-on'); });
      if (l && l[0].type === 'ask') { var o = await answer(l[0].d), e = pan.querySelector('#cmd-ans'); if (e && my === seq) e.innerHTML = o.map(function (x) { return '<p>' + A.esc(x) + '</p>'; }).join(''); }
    };
    var go = async function (b) {
      var a = b.dataset.c, i = +b.dataset.i, q = inp.value.trim(), l0 = l, h0 = hits; if (a === 'try') { inp.value = TRY[i]; inp.focus(); return draw(); }
      close(); inp.value = ''; inp.blur(); if (a === 'rep') return report(q, l0, h0); if (a === 'feat') return CTL.feat(q); if (a === 'lnk') return b._go ? null : runAll(l0); if (a === 'all') { draft = ''; return open(q); } if (a === 'fn') return AW.jump(h0[i]);
      if (a !== 'edit' && direct(l0)) return runAll(l0); return open(q);
    };
    inp.addEventListener('focus', function () { loaded = false; draw(); }); inp.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(draw, 160); });
    inp.addEventListener('keydown', async function (e) { if (e.isComposing) return; if (e.key === 'Escape') { close(); inp.blur(); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (pan.hidden) return draw(); sel(cur + (e.key === 'ArrowDown' ? 1 : -1)); } else if (e.key === 'Enter') { e.preventDefault(); var i = cur; await draw(); if (!inp.value.trim() && i < 0) return; var b = btns(), k = i > 0 && b[i] ? i : 0; if (b[k]) go(b[k]); } });
    pan.addEventListener('pointerdown', function (e) { if (e.target.closest('button')) e.preventDefault(); }); pan.addEventListener('click', function (e) { var b = e.target.closest('[data-c]'); if (b) { b._go = true; go(b); } });
    document.addEventListener('pointerdown', function f(e) { if (!inp.isConnected) return document.removeEventListener('pointerdown', f); if (!pan.hidden && !pan.contains(e.target) && e.target !== inp) close(); });
  }
  function boxHtml(id, big) { return '<div class="a-cmd' + (big ? ' is-big' : '') + '" role="search">' + IC('done') + '<input type="text" id="' + id + '" autocomplete="off" spellcheck="false" maxlength="600" role="combobox" aria-expanded="false" aria-controls="' + id + '-p" aria-label="כתיבה חופשית וחיפוש פונקציה" placeholder="' + (big ? 'מה לרשום? כותבים במילים שלכם' : 'כותבים מה לרשום, או מחפשים פונקציה') + '"><button type="button" class="cmd-m need-br" data-mic="' + id + '" title="לדבר במקום לכתוב" aria-label="לדבר במקום לכתוב">' + IC('mic') + '</button>' + (big ? '' : '<kbd title="קיצור מקלדת">Ctrl+K</kbd>') + '<div class="cmd-p" id="' + id + '-p" hidden></div></div>'; }
  function top() { var h = A.$('a-cmdbox'); if (!h) return; h.innerHTML = boxHtml('a-q'); attach(A.$('a-q'), A.$('a-q-p')); }
  function focus(t) { var i = A.$('hm-q') || A.$('a-q'); if (!i) return open(t); if (t) i.value = t; i.focus(); i.dispatchEvent(new Event('input')); }
  // דיבור לתיבה (#212). הטקסט רק נכתב בתיבה; הרישום באישור הרגיל
  var ear = null;
  async function mic(b) {
    if (ear) return ear.stop(); var i = A.$(b.dataset.mic); b.classList.add('is-on'); try { ear = await CH.listen(function (t) { if (i.isConnected && t) { i.value = t; } }); A.toast('מקשיב. בסיום שותקים, או לוחצים שוב'); var t = await ear.done; ear = null; b.classList.remove('is-on'); if (!t) return A.toast('לא נקלט דיבור', 'error'); if (i.isConnected) { i.value = t.replace(/[.]$/, ''); i.focus(); i.dispatchEvent(new Event('input')); } }
    catch (e) { ear = null; b.classList.remove('is-on'); A.toast(e.code === 'own' ? e.message : EN.why(e), 'error'); }
  }
  // מסרגל הקורא של אוצריא (#252): הספר הפתוח מוצע לרישום ב״מה למדתי״, ובאותה חלונית כותבים בחופשיות
  async function fromReader(p) {
    var bk = String(p.book || p.bookId || '').slice(0, 120), at = bk ? bk + (p.ref ? ', ' + String(p.ref).replace(/<[^>]+>/g, '').replace(bk, '').replace(/^[\s,]+/, '').slice(0, 80) : '') : ''; if (!at) return focus();
    var r = await A.dialog('אברך, מתוך הספר', '<div class="a-form"><label>מה לרשום? <textarea id="rd-t" rows="3" placeholder="למדתי בסדר א׳ מ9 עד 1"></textarea></label><label class="sd-inl"><input type="checkbox" class="sw" id="rd-b" checked> לרשום ב״מה למדתי״ של היום: <b>' + A.esc(at) + '</b></label></div>', [['ביטול', ''], ['רישום', 'ok']]); if (r.v !== 'ok') return;
    if (r.box.querySelector('#rd-b').checked) { undoL = []; await editDay(A.today(), function (q) { addW(q, '*', at); }); await A.refresh(); bar([{ title: 'מה למדתי: ' + at }]); } var t = PL.val(r.box, '#rd-t'); if (t) return open(t);
  }
  function init() { document.addEventListener('click', function (e) { var m = e.target.closest('[data-mic]'); if (m) { e.preventDefault(); return mic(m); } if (e.target.closest('[data-free]')) focus(); }); }
  init();
  return { fromReader: fromReader, open: open, attach: attach, boxHtml: boxHtml, top: top, focus: focus, report: report, undo: undo, answer: answer, runAll: runAll, preload: preload };
})();
