/* אברך — זמני תפילות: התפילות שלי עם תזכורות, הזמנים של היום, ובתי כנסת קרובים.
   a:tef = { l: [{ id, n: התפילה, t: 'HH:MM' או z: זמן היום + o: דקות (לפני = מינוס), d: [0–6], p: מקום, bef: דקות לפני, pop, snd, off, src }] }
   הזמנים מלוח השנה של אוצריא (calendar.getDailyTimes), לפי העיר שנבחרה בה. x:tefz שומר אותם לשבועיים, ולכן התזכורות פועלות גם ברקע.
   בתי הכנסת: נדרים פלוס – פרויקט זמני תפילות הארצי, דרך ״אחת שאלתי״ 1.0.20 (/web/minyan). */
'use strict';

var TF = (function () {
  var P = ['שחרית', 'מנחה', 'ערבית', 'סליחות', 'אחר'], SRC = 'https://www.matara.pro/nedarimplus/zmanim/', MAPS = 'https://github.com/yossi8765/MapsOffline';
  var Z = [['alos72Degrees', 'עלות השחר'], ['misheyakir10point2', 'זמן ציצית ותפילין'], ['sunrise', 'הנץ החמה'], ['sofZmanShmaMGA72Degrees', 'סוף זמן ק״ש, מג״א'], ['sofZmanShmaGRA', 'סוף זמן ק״ש, גר״א'], ['sofZmanTfilaMGA72Degrees', 'סוף זמן תפילה, מג״א'], ['sofZmanTfilaGRA', 'סוף זמן תפילה, גר״א'], ['chatzos', 'חצות היום'], ['minchaGedola30', 'מנחה גדולה'], ['minchaKetanaGRA', 'מנחה קטנה'], ['plagGRA', 'פלג המנחה'], ['sunset', 'שקיעה'], ['tzeitGeonim8point5', 'צאת הכוכבים'], ['chatzosLayla', 'חצות הלילה']];
  var near = null, q = { km: 1, p: '', n: '', now: true }, wait = false;
  function app() { return A.has() && !window.AVRECH_STANDALONE; }
  async function data() { var d = (await A.get('a:tef', {})) || {}; d.l = d.l || []; return d; }
  function mins(s) { var m = String(s || '').match(/(\d{1,2}):(\d\d)/); return m ? +m[1] * 60 + +m[2] : null; }
  function zn(id) { return (Z.filter(function (x) { return x[0] === id; })[0] || ['', ''])[1]; }

  // ------------------------------------------------------------ הזמנים
  async function city() { if (!app()) return ''; var s = await A.raw('settings.getMany', { keys: ['key-selected-city'] }); return (s.ok && (s.data || {})['key-selected-city']) || ''; }
  // { יום: { מזהה: דקות } }. מביא מאוצריא רק ימים שחסרים, ומתחיל מחדש כשהעיר הוחלפה
  async function times(ks) {
    var c = await city(), S = (await A.get('x:tefz', {})) || {}, ch = false; if (app() && c !== (S.c || '')) { S = { c: c, d: {} }; ch = true; } S.d = S.d || {};
    if (app()) for (var i = 0; i < ks.length; i++) { if (S.d[ks[i]]) continue; var r = await A.raw('calendar.getDailyTimes', c ? { date: ks[i], city: c } : { date: ks[i] }); if (!r.ok || !r.data) break; var o = {}; Z.forEach(function (z) { var m = mins(r.data[z[0]]); if (m != null) o[z[0]] = m; }); if (!Object.keys(o).length) break; S.d[ks[i]] = o; ch = true; }
    if (ch) { var y = A.add(A.keyOf(new Date()), -1); Object.keys(S.d).forEach(function (k) { if (k < y) delete S.d[k]; }); await A.set('x:tefz', S); } return S;
  }
  // השעה של תפילה ביום מסוים, בדקות. null כשהזמן אינו ידוע
  function at(x, z) { if (!x.z) return A.toMin(x.t); return z && z[x.z] != null ? z[x.z] + (+x.o || 0) : null; }
  function on(x, k) { return !x.off && (!x.d || !x.d.length || x.d.indexOf(A.wd(k)) >= 0); }
  // לתזכורות: [{ x, k, m }]
  async function due(ks) { var d = await data(), l = d.l.filter(function (x) { return !x.off; }), o = []; if (!l.length || A.hidden('tef')) return o; var S = l.some(function (x) { return x.z; }) ? await times(ks) : { d: {} }; ks.forEach(function (k) { l.forEach(function (x) { if (!on(x, k)) return; var m = at(x, S.d[k]); if (m != null) o.push({ x: x, k: k, m: m }); }); }); return o; }
  function whenT(x) { return x.z ? (x.o ? Math.abs(x.o) + ' דקות ' + (x.o < 0 ? 'לפני ' : 'אחרי ') : 'ב') + zn(x.z) : x.t; }
  // הערכה מול הזמנים: עובדות בלבד, בלי הכרעה
  function notes(x, m, z) {
    var o = [], T = function (id) { return zn(id) + ' ' + A.hhmm(z[id]); }, has = function (id) { return z && z[id] != null; }; if (!z || m == null) return o;
    if (x.n === 'שחרית') { if (has('misheyakir10point2') && m < z.misheyakir10point2) o.push('לפני ' + T('misheyakir10point2')); var ids = ['chatzos', 'sofZmanTfilaGRA', 'sofZmanTfilaMGA72Degrees', 'sofZmanShmaGRA', 'sofZmanShmaMGA72Degrees'].filter(function (i) { return has(i) && m >= z[i]; }); ids.slice(0, 2).forEach(function (i) { o.push('אחרי ' + T(i)); }); if (!ids.length && has('sofZmanShmaMGA72Degrees') && z.sofZmanShmaMGA72Degrees - m < 40) o.push(T('sofZmanShmaMGA72Degrees') + ', ' + (z.sofZmanShmaMGA72Degrees - m) + ' דקות אחרי תחילת התפילה'); }
    if (x.n === 'מנחה') { if (has('minchaGedola30') && m < z.minchaGedola30) o.push('לפני ' + T('minchaGedola30')); if (has('sunset') && m >= z.sunset) o.push('אחרי ' + T('sunset')); else if (has('sunset') && z.sunset - m < 25) o.push(T('sunset') + ', ' + (z.sunset - m) + ' דקות אחרי תחילת התפילה'); }
    if (x.n === 'ערבית') { if (has('tzeitGeonim8point5') && m > 720 && m < z.tzeitGeonim8point5) o.push('לפני ' + T('tzeitGeonim8point5')); if (has('chatzosLayla')) { var h = z.chatzosLayla < 720 ? z.chatzosLayla + 1440 : z.chatzosLayla, n = m < 720 ? m + 1440 : m; if (n >= h) o.push('אחרי ' + T('chatzosLayla')); } }
    return o;
  }

  // ------------------------------------------------------------ עריכה
  async function edit(x) {
    var isNew = !x || !x.id; x = Object.assign({ n: 'שחרית', t: '07:00', d: [0, 1, 2, 3, 4, 5], bef: 10 }, x); var other = P.indexOf(x.n) < 0;
    var r = await A.dialog(isNew ? 'תפילה חדשה' : 'עריכת התפילה', '<div class="a-form"><label>תפילה <select id="tf-n">' + PL.opts(P.map(function (p) { return [p, p]; }), other ? 'אחר' : x.n) + '</select></label><label id="tf-ol">שם <input type="text" id="tf-o" maxlength="40" value="' + A.esc(other ? x.n : '') + '"></label>' +
      (app() ? '<label>השעה <select id="tf-m">' + PL.opts([['t', 'שעה קבועה'], ['z', 'לפי זמני היום']], x.z ? 'z' : 't') + '</select></label>' : '') + '<label id="tf-tl">בשעה <input type="time" id="tf-t" value="' + A.esc(x.t || '07:00') + '"></label><div class="f-row" id="tf-zl"><label><input type="number" id="tf-q" min="0" max="240" value="' + Math.abs(x.o || 0) + '"> דקות</label><label><select id="tf-s" aria-label="לפני או אחרי">' + PL.opts([['-1', 'לפני'], ['1', 'אחרי']], (x.o || 0) > 0 ? '1' : '-1') + '</select></label><label><select id="tf-z" aria-label="הזמן">' + PL.opts(Z, x.z || 'sunset') + '</select></label></div>' +
      '<div class="chips">' + A.DOWS.map(function (d, i) { return '<label class="chip"><input type="checkbox" data-td="' + i + '"' + (!x.d || x.d.indexOf(i) >= 0 ? ' checked' : '') + '>' + d + '</label>'; }).join('') + '</div><label>מקום (לא חובה) <input type="text" id="tf-p" maxlength="120" value="' + A.esc(x.p || '') + '" placeholder="בית הכנסת, כתובת"></label><label>תזכורת <select id="tf-b">' + PL.opts([['', 'בלי'], ['0', 'בשעת התפילה'], ['5', '5 דקות לפני'], ['10', '10 דקות לפני'], ['15', '15 דקות לפני'], ['20', '20 דקות לפני'], ['30', 'חצי שעה לפני'], ['45', '45 דקות לפני'], ['60', 'שעה לפני']], x.bef == null ? '' : x.bef) + '</select></label><label class="sd-inl"><input type="checkbox" class="sw" id="tf-pop"' + (x.pop ? ' checked' : '') + '> תזכורת קופצת, עם צליל ונודניק</label><label>צליל <select id="tf-sn">' + PL.opts(AL.sounds(), x.snd || 'soft') + '</select></label></div>', isNew ? [['ביטול', ''], ['הוספה', 'ok']] : [['מחיקה', 'del'], ['ביטול', ''], ['שמירה', 'ok']], function (b) {
      var g = function (i) { return b.querySelector('#tf-' + i); }, f = function () { g('ol').hidden = g('n').value !== 'אחר'; var z = g('m') && g('m').value === 'z'; g('tl').hidden = z; g('zl').hidden = !z; }; b.addEventListener('change', f); f(); });
    if (!r.v) return; var d = await data(), v = function (i) { return PL.val(r.box, '#tf-' + i); }; if (r.v === 'del') { d.l = d.l.filter(function (y) { return y.id !== x.id; }); await A.set('a:tef', d); return A.refresh(); }
    var z = v('m') === 'z', ds = [].slice.call(r.box.querySelectorAll('[data-td]:checked')).map(function (e) { return +e.dataset.td; }); if (!ds.length) return A.toast('צריך לבחור לפחות יום אחד', 'error'); if (!z && !v('t')) return A.toast('צריך לבחור שעה', 'error');
    var o = { id: x.id || A.uid('tf'), n: v('n') === 'אחר' ? v('o') || 'תפילה' : v('n'), t: z ? undefined : v('t'), z: z ? v('z') : undefined, o: z ? (Math.min(240, +v('q') || 0) * +v('s')) || 0 : undefined, d: ds, p: v('p') || undefined, bef: v('b') === '' ? undefined : +v('b'), pop: v('pop') || undefined, snd: v('sn'), off: x.off, src: x.src };
    var i = d.l.findIndex(function (y) { return y.id === o.id; }); if (i >= 0) d.l[i] = o; else d.l.push(o); await A.set('a:tef', d); await A.refresh();
  }
  // קבלה מתוך תפילה: הנוסח נפתח לעריכה
  async function toKab(x) {
    var S = x.z ? await times([A.today()]) : { d: {} }, m = at(x, S.d[A.today()]), h = x.z ? whenT(x) : x.t, r = await A.dialog('קבלה: ' + x.n, '<p>מה לקבל?</p>', [['ביטול', ''], ['להתפלל עד השעה', 'till'], ['להגיע חמש דקות קודם', 'early'], ['להתפלל במניין הזה', 'at']]); if (!r.v) return;
    var t = r.v === 'till' ? 'להתפלל ' + x.n + (x.z ? ' ' + h : ' עד ' + h) : r.v === 'early' ? 'להיות בבית הכנסת חמש דקות לפני ' + x.n + (x.z ? '' : ' של ' + h) : 'להתפלל ' + x.n + (x.z ? ' ' + h : ' ב־' + h) + (x.p ? ', ב' + x.p : ''); return KB.edit({ t: t, days: x.d && x.d.length < 7 ? x.d : null, rem: m == null ? undefined : A.hhmm(m - (x.bef == null ? 15 : x.bef)) });
  }

  // ------------------------------------------------------------ בתי כנסת קרובים
  async function place(gps) {
    if (gps) { await EN.ensure(); var l = await EN.call('/location', {}, 60000); return { lat: l.lat, lng: l.lon, n: 'המיקום שלי' }; }
    var c = await city(), r = await A.raw('calendar.getCities'), x = r.ok && Array.isArray(r.data) && r.data.filter(function (y) { return y.name === c; })[0]; if (!x) throw Object.assign(new Error('לא נבחרה עיר בלוח השנה של אוצריא'), { code: 'own' }); return { lat: x.lat, lng: x.lng, n: x.name };
  }
  function why(e) { return e.code === 'not_found' ? 'צריך לעדכן את ״אחת שאלתי״ לגרסה 1.0.20' : /^(?:offline|unpaired|forbidden)$/.test(e.code) ? EN.why(e) : e.message || EN.why(e); }
  async function search(gps) {
    if (wait) return; wait = true; note('מחפש…');
    try { var p = await place(gps), off = await MN.info(), on = null; if (BR.on() && navigator.onLine !== false) try { await EN.ensure(); on = await EN.call('/web/minyan', { lat: p.lat, lng: p.lng, km: q.km }, 30000); } catch (e) { if (!off) throw e; }
      near = on ? { at: p.n, l: on.minyanim || [], t: Date.now() } : off ? { at: p.n, l: await MN.near(p.lat, p.lng, q.km) || [], t: Date.now(), off: off } : null; if (!near) throw Object.assign(new Error('אין אינטרנט. אפשר להכניס קובץ זמנים, למטה'), { code: 'own' }); note(near.off ? 'מהקובץ שהוכנס, נתונים מ־' + A.heb(near.off.d) : ''); list(); }
    catch (e) { note(why(e)); } finally { wait = false; }
  }
  function note(t) { var e = A.$('tf-st'); if (e) e.textContent = t; }
  function kindOf(p) { return /שחרית|ותיקין|הנץ/.test(p) ? 'שחרית' : /מנחה/.test(p) ? 'מנחה' : /ערבית|מעריב/.test(p) ? 'ערבית' : /סליחות/.test(p) ? 'סליחות' : p; }
  function list() {
    var b = A.$('tf-near'); if (!b || !near) return; var n = A.nowMin(), w = q.n.replace(/["״׳']/g, ''), by = {}, o = [];
    near.l.forEach(function (x) { if (q.p && kindOf(x.prayer) !== q.p) return; if (w && (x.name + ' ' + x.address).replace(/["״׳']/g, '').indexOf(w) < 0) return; if (!by[x.id]) { by[x.id] = { x: x, t: [] }; o.push(by[x.id]); } by[x.id].t.push(x); });
    b.innerHTML = '<p class="muted">סביב ' + A.esc(near.at) + ': ' + (o.length ? PL.cnt(o.length, 'בית כנסת אחד', 'בתי כנסת') : 'לא נמצאו תפילות. אפשר להגדיל את המרחק') + '</p>' + o.slice(0, 60).map(function (g) { return '<div class="ch-r"><div class="kb-m"><b data-i18n-skip>' + A.esc(g.x.name) + '</b><small class="muted"><span data-i18n-skip>' + A.esc(g.x.address) + '</span> · ' + (g.x.km < 1 ? Math.round(g.x.km * 1000) + ' מטר' : g.x.km.toFixed(1) + ' ק״מ') + '</small><small>' + g.t.slice(0, 12).map(function (y) { return '<span class="sd-chip">' + A.esc(y.prayer) + ' <span class="ltr">' + A.esc(y.time) + '</span></span>'; }).join(' ') + '</small></div><span class="ch-b"><button type="button" class="a-btn is-s" data-tf="table" data-id="' + A.esc(g.x.id) + '">כל הזמנים</button>' + (g.x.address ? '<button type="button" class="a-link" data-tf="map" data-id="' + A.esc(g.x.id) + '">במפה</button>' : '') + '</span></div>'; }).join('');
  }
  async function table(id) {
    var x = near.l.filter(function (y) { return y.id === id; })[0], r; try { r = near.off ? await MN.table(id) : await EN.call('/web/minyan', { id: id }, 30000); } catch (e) { return A.toast(why(e), 'error'); } var l = r.minyanim || [];
    var z = await A.dialog(x.name, '<p class="muted" data-i18n-skip>' + A.esc([x.address, r.message].filter(Boolean).join(' · ')) + '</p>' + (l.map(function (m, i) { return '<div class="ch-r"><div class="kb-m"><b>' + A.esc(m.prayer) + ' <span class="ltr">' + A.esc(m.time) + '</span></b><small class="muted">' + A.esc([m.days.length === 7 ? 'כל יום' : 'ימים ' + m.days.split('').join(' '), m.hall, m.note].filter(Boolean).join(' · ')) + '</small></div><button type="button" class="a-btn is-s" data-v="' + i + '">לתפילות שלי</button></div>'; }).join('') || '<p class="muted">לא פורסמו זמנים קבועים.</p>') + '<p class="f-src"><button type="button" class="a-btn is-s" data-v="sv">לשמור בבתי הכנסת שלי, לעריכה</button> <button type="button" class="a-link" data-v="fx">יש כאן טעות: שליחת תיקון</button></p>' + '<p class="muted">לפי מה שפורסם בנדרים פלוס. כדאי לוודא במקום.</p>', [['סגירה', '']]); if (z.v === '') return; if (z.v === 'sv' || z.v === 'fx') { var sh = { n: x.name, a: x.address, np: id, z: l.map(function (q) { return { p: q.prayer, t: q.time, d: q.days.length === 7 ? undefined : q.days.split('').map(function (c) { return c + '׳'; }).join(' ') }; }) }; return SU.edit(sh, z.v === 'fx'); } var m = l[+z.v];
    return edit({ n: kindOf(m.prayer), t: m.time, d: m.days.split('').map(function (c) { return 'אבגדהוש'.indexOf(c); }), p: [x.name, x.address].filter(Boolean).join(', '), src: 'np' + id });
  }

  // ------------------------------------------------------------ העמוד
  async function render(el) {
    var d = await data(), k = A.keyOf(new Date()), S = await times([k]), z = S.d[k], n = A.nowMin(), rows = d.l.map(function (x) { return { x: x, m: at(x, z) }; }).sort(function (a, b) { return (a.m == null ? 9999 : a.m) - (b.m == null ? 9999 : b.m); });
    el.innerHTML = '<div class="a-head"><h2>' + A.esc(A.titleOf('tef')) + '</h2><div class="a-tools"><button type="button" class="a-btn is-pri" data-tf="add" id="tf-add">תפילה חדשה</button></div></div>' +
      '<section class="a-card" id="tf-my"><h3>התפילות שלי</h3>' + (rows.map(function (r) { var x = r.x, N = notes(x, r.m, z), up = on(x, k) && r.m != null && r.m >= n; return '<div class="ch-r' + (x.off ? ' is-off' : '') + '"><span class="ch-i">' + IC('tef') + '</span><div class="kb-m"><b>' + A.esc(x.n) + ' <span class="ltr">' + (r.m == null ? '' : A.hhmm(r.m)) + '</span></b>' + (up ? ' <small class="sd-chip">' + (r.m === n ? 'עכשיו' : 'בעוד ' + (r.m - n < 60 ? PL.cnt(r.m - n, 'דקה', 'דקות') : A.dur(r.m - n) + ' שעות')) + '</small>' : '') + '<small class="muted">' + A.esc([x.z ? whenT(x) : '', !x.d || x.d.length === 7 ? 'כל יום' : 'ימים ' + x.d.map(function (i) { return A.DOWS[i]; }).join(' '), x.p, x.bef == null ? '' : x.bef ? 'תזכורת ' + x.bef + ' דקות לפני' : 'תזכורת בשעת התפילה', x.off ? 'מושהית' : ''].filter(Boolean).join(' · ')) + '</small>' + (N.length ? '<small class="tf-w">' + A.esc(N.join(' · ')) + '</small>' : '') + '</div><span class="ch-b"><button type="button" class="a-btn is-s" data-tf="kab" data-id="' + x.id + '">לעשות קבלה</button>' + (x.p ? '<button type="button" class="a-link" data-tf="go" data-id="' + x.id + '">במפה</button>' : '') + '<button type="button" class="a-link" data-tf="off" data-id="' + x.id + '">' + (x.off ? 'להפעיל שוב' : 'להשהות') + '</button><button type="button" class="a-link" data-tf="edit" data-id="' + x.id + '">עריכה</button></span></div>'; }).join('') || '<p class="muted">רושמים מתי מתפללים, ומקבלים תזכורת לפני כל תפילה. אפשר גם לפי זמני היום, למשל מנחה 20 דקות לפני השקיעה.</p>') + '</section>' +
      (await SU.html()) + (z ? '<section class="a-card" id="tf-z"><h3>זמני היום' + (S.c ? ', <span data-i18n-skip>' + A.esc(S.c) + '</span>' : '') + '</h3><div class="tf-g">' + Z.filter(function (x) { return z[x[0]] != null; }).map(function (x) { var p = x[0] !== 'chatzosLayla' && z[x[0]] < n; return '<div class="' + (p ? 'is-past' : '') + '"><span>' + x[1] + '</span><b class="ltr">' + A.hhmm(z[x[0]]) + '</b></div>'; }).join('') + '</div><p class="muted">מלוח השנה של אוצריא, לפי העיר שנבחרה בו. לא סומכים על הדקות האחרונות.</p></section>' : app() ? '<p class="muted">אוצריא לא מסרה את זמני היום. בוחרים עיר בלוח השנה שלה.</p>' : '<p class="muted">זמני היום מופיעים כשהתוסף פועל בתוך אוצריא.</p>') +
      (app() ? '<section class="a-card" id="tf-find"><h3>בתי כנסת קרובים</h3><p class="f-src"><label>עד <select id="tf-km">' + PL.opts([[.5, 'חצי ק״מ'], [1, 'ק״מ אחד'], [2, '2 ק״מ'], [5, '5 ק״מ']], q.km) + '</select></label> <label>תפילה <select id="tf-kp">' + PL.opts([['', 'הכול'], ['שחרית', 'שחרית'], ['מנחה', 'מנחה'], ['ערבית', 'ערבית']], q.p) + '</select></label> <label>שם או רחוב <input type="search" id="tf-kn" value="' + A.esc(q.n) + '" autocomplete="off"></label></p><p class="f-src"><button type="button" class="a-btn is-pri" data-tf="city">חיפוש לפי העיר שלי</button> <button type="button" class="a-btn" data-tf="gps">חיפוש סביב המחשב</button></p><p class="muted" id="tf-st" role="status"></p><div id="tf-near"></div><p class="muted">התפילות של 24 השעות הקרובות. המקור: <a href="#" data-tu="' + SRC + '">נדרים פלוס – פרויקט זמני תפילות הארצי</a>. בחיפוש באינטרנט המיקום נשלח לאתר שלהם, וצריך ״אחת שאלתי״ 1.0.20. בלי אינטרנט: מהקובץ שמכניסים כאן למטה.</p></section>' : '') + (await MN.html()) +
      '<section class="a-card" id="tf-maps"><h3>בתי כנסת במפה</h3><p>ב־MapsOffline, מפות וניווט מאת יוסי מחשבים, אפשר לראות בתי כנסת במפה: כותבים בחיפוש שם את שם בית הכנסת, ומופיעים המקום וזמני התפילות.</p><p class="f-src">' + (app() ? '<button type="button" class="a-btn is-s need-br" data-tf="maps">פתיחת MapsOffline</button> ' : '') + '<button type="button" class="a-link" data-dl="maps">הורדה</button></p></section>';
    list();
    el.oninput = function (e) { if (e.target.id === 'tf-kn') { q.n = e.target.value.trim(); list(); } };
    el.onchange = async function (e) { if (await MN.change(e)) return; if (e.target.id === 'tf-km') q.km = +e.target.value; else if (e.target.id === 'tf-kp') { q.p = e.target.value; list(); } };
    el.onclick = async function (e) {
      if (await SU.click(e) || await MN.click(e)) return; var u = e.target.closest('[data-tu]'); if (u) { e.preventDefault(); return A.openUrl(u.dataset.tu); } var b = e.target.closest('[data-tf]'); if (!b) return; var a = b.dataset.tf, x = d.l.filter(function (y) { return y.id === b.dataset.id; })[0];
      if (a === 'add') return edit(); if (a === 'edit') return edit(x); if (a === 'kab') return toKab(x); if (a === 'go') return AP.map(x.p); if (a === 'off') { x.off = x.off ? undefined : true; await A.set('a:tef', d); return A.refresh(); }
      if (a === 'city' || a === 'gps') return search(a === 'gps'); if (a === 'maps') return AP.open('maps'); if (a === 'table') return table(b.dataset.id); if (a === 'map') { var m = near.l.filter(function (y) { return y.id === b.dataset.id; })[0]; return AP.map(m.address); }
    };
  }
  A.page({ id: 'tef', title: 'זמני תפילות', render: render });
  return { due: due, notes: notes, times: times, at: at, edit: edit, data: data, kindOf: kindOf };
})();
