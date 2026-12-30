/* אברך — ״בואו חשבון״: מעקב סדר היום במשבצות זמן (רבע/חצי שעה), לפי קטגוריות.
   הלימוד מתמלא מעצמו מהסדרים ומהטיימר; שאר היום — סימון בגרירה. שורת סיכום צבעונית מעל הטבלה. */
'use strict';

var HS = (function () {
  var DEF_CATS = [
    { id: 'study', name: 'לימוד', color: '#3E6B4F', study: true }, { id: 'tefila', name: 'תפילה', color: '#44608F' },
    { id: 'shiur', name: 'שיעור / חברותא', color: '#2F7470', study: true }, { id: 'meal', name: 'אכילה', color: '#9A7434' },
    { id: 'family', name: 'משפחה ובית', color: '#8E5670' }, { id: 'work', name: 'פרנסה וסידורים', color: '#6E5A3C' },
    { id: 'road', name: 'נסיעות', color: '#6B7448' }, { id: 'screen', name: 'טלפון / מחשב', color: '#A0483F', waste: true },
    { id: 'talk', name: 'שיחות', color: '#A56A4F', waste: true }, { id: 'smear', name: 'זמן שנמרח', color: '#E5141B', waste: true }, { id: 'rest', name: 'מנוחה', color: '#4F8285' },
    { id: 'sleep', name: 'שינה', color: '#5D6A7E' }, { id: 'other', name: 'אחר', color: '#7A7A7A' }
  ];
  var QUOTE = 'על כן יאמרו המושלים בואו חשבון (במדבר כא, כז) — בואו ונחשב חשבונו של עולם (בבא בתרא עח ע״ב).';
  var day = null, dt = '', brush = 'study', painting = false;
  function conf() { return A.peek('a:conf') || {}; }
  function cats() { return (conf().cats && conf().cats.length) ? conf().cats : DEF_CATS; }
  function cat(id) { return cats().filter(function (c) { return c.id === id; })[0]; }
  function cfg() { var h = conf().hesbon || {}; return { slot: h.slot || 30, from: h.from || '05:00', to: h.to || '01:00' }; }
  function slots() { var c = cfg(), a = A.toMin(c.from), b = A.toMin(c.to); if (b <= a) b += 1440; var o = []; for (var m = a; m < b; m += c.slot) o.push(m); return o; }
  // לכל יום נשמר ב-_s גודל המשבצת שבו סומן. כשהחלוקה משתנה, הסימונים מתורגמים לחלוקה החדשה ולא נעלמים
  function conv(o, sl) {
    var from = o._s || (conf().hesbon || {}).s0 || sl, r = {}, five = {}; if (from === sl) { Object.keys(o).forEach(function (m) { if (m !== '_s') r[m] = o[m]; }); return r; }
    Object.keys(o).forEach(function (m) { if (m === '_s') return; for (var i = 0; i < from; i++) five[+m + i] = o[m]; });
    slots().forEach(function (m) { var n = {}, best = ''; for (var i = 0; i < sl; i++) { var c = five[m + i]; if (c) { n[c] = (n[c] || 0) + 1; if (!best || n[c] > n[best]) best = c; } } if (best && n[best] >= sl / 2) r[m] = best; }); return r;
  }
  function marks(k) { var o = ((A.peek('a:sl:' + A.ym(k)) || {})[k]); return o ? conv(o, cfg().slot) : {}; }
  // היום לכתיבה, בחלוקה הנוכחית. all — הנתונים של החודש
  function own(all, k) { var o = all[k] ? conv(all[k], cfg().slot) : {}; o._s = cfg().slot; return (all[k] = o); }
  async function setSlot(n) { var c = await A.get('a:conf', {}), h = c.hesbon = Object.assign({}, c.hesbon); if (!h.s0) h.s0 = h.slot || 30; h.slot = n; await A.set('a:conf', c); }

  // אוטומטי: רגעי לימוד מהסדרים (כניסה–יציאה, קטעים גמישים) ומהטיימר
  function studyAt(k) {
    var iv = []; if (!MK.show('hsAuto')) return iv;
    SD.on(k).forEach(function (s) { iv = iv.concat(SD.spans(k, s)); });
    (((A.peek('a:tl:' + A.ym(k)) || {})[k]) || []).forEach(function (x) { if (x.s && x.e) iv = iv.concat(SD.tSpans(x)); });
    return iv;
  }
  function catAt(k, m, iv, mk) {
    var own = (mk || marks(k))[m]; if (own) return { id: own, auto: false };
    var sl = cfg().slot, mm = m % 1440;
    for (var i = 0; i < iv.length; i++) { var a = iv[i][0], b = iv[i][1]; var ov = Math.min(b, m + sl) - Math.max(a, m); var ov2 = Math.min(b, mm + 1440 + sl) - Math.max(a, mm + 1440); if (ov >= sl / 2 || ov2 >= sl / 2) return { id: 'study', auto: true }; }
    return null;
  }
  function totals(k) { var mk = marks(k), iv = studyAt(k), sl = cfg().slot, t = {}; slots().forEach(function (m) { var c = catAt(k, m, iv, mk); if (c) t[c.id] = (t[c.id] || 0) + sl; }); return t; }

  // כמה מהיום מולא ביד: 'none' — כלום, 'part' — חלק, 'full' — הכול, עד שעה שלא סומנה
  function fill(k) { var mk = marks(k); if (!Object.keys(mk).length) return 'none'; var iv = studyAt(k), n = slots().filter(function (m) { return !catAt(k, m, iv, mk); }).length * cfg().slot; return n > 60 ? 'part' : 'full'; }
  // שעת הקימה והשינה לפי מה שסומן: סוף השינה של הבוקר, ותחילת השינה של הלילה. בדקות, או null
  function sleep(k) {
    var L = slots(), sl = cfg().slot, mk = marks(k), z = function (i) { return mk[L[i]] === 'sleep'; }, o = { up: null, bed: null }, i = 0, n = L.length;
    while (i < n && !mk[L[i]]) i++; if (i < n && z(i) && L[i] < 600) { while (i < n && z(i)) i++; if (i < n) o.up = L[i]; }
    i = n - 1; while (i > 0 && !mk[L[i]]) i--; if (z(i) && L[i] + sl > 1200) { while (i > 0 && z(i - 1)) i--; if (L[i] >= 1200) o.bed = L[i]; } return o;
  }
  // משבצת בכל גודל: מהרשימה, או ״אחר…״ במספר דקות חופשי
  var SIZES = [[5, 'חמש דקות'], [10, 'עשר דקות'], [15, 'רבע שעה'], [20, 'עשרים דקות'], [30, 'חצי שעה'], [60, 'שעה']];
  function sizes(v) { return (SIZES.some(function (x) { return x[0] === v; }) ? SIZES : SIZES.concat([[v, v === 1 ? 'דקה' : v + ' דקות']]).sort(function (a, b) { return a[0] - b[0]; })).concat([['x', 'אחר…']]); }
  async function askSize() { var r = await A.dialog('חלוקת השעה', '<div class="a-form"><label>דקות בכל משבצת <input type="number" id="hs-sz" min="1" max="120" value="' + cfg().slot + '"></label><p class="muted">מה שכבר סומן נשמר, ומתורגם לחלוקה החדשה.</p></div>', [['ביטול', ''], ['אישור', 'ok']]), n = r.v === 'ok' ? Math.round(+r.box.querySelector('#hs-sz').value) : 0; return n >= 1 && n <= 120 ? n : 0; }
  function bar(t, days) {
    // ״לא סומן״ — כל המשבצות שבטווח השעות פחות מה שסומן
    var used = 0, L = cats().filter(function (c) { return t[c.id]; }); L.forEach(function (c) { used += t[c.id]; });
    var free = MK.show('hsNone') ? slots().length * cfg().slot * (days || 1) - used : 0, all = used + Math.max(0, free);
    if (!all) return '<div class="hs-bar is-empty">עוד לא סומן כלום ביום הזה</div>';
    if (free > 0) { t = Object.assign({ '-': free }, t); L = L.concat([{ id: '-', name: 'לא סומן' }]); }
    return '<div class="hs-bar" id="hs-bar">' + L.map(function (c) {
      return '<span' + (c.color ? '' : ' class="is-none"') + ' style="flex:' + t[c.id] + (c.color ? ';background:' + c.color : '') + '" title="' + A.esc(c.name + ' ' + A.dur(t[c.id])) + '">' + (t[c.id] / all > 0.12 ? A.esc(c.name) + ' ' + A.dur(t[c.id]) : '') + '</span>'; }).join('') + '</div><div class="hs-leg">' + L.map(function (c) { return '<span><i' + (c.color ? ' style="background:' + c.color + '"' : ' class="is-none"') + '></i>' + A.esc(c.name) + ' <b>' + A.dur(t[c.id]) + '</b></span>'; }).join('') + '</div>';
  }

  // סתירות והצעות: לימוד בזמן שסומן אחרת, לימוד בסדר שלא נרשמה בו כניסה, וזמן שהלך
  function tips(k) {
    var o = [], iv = studyAt(k), own0 = marks(k), own = own0, sl = cfg().slot, t = totals(k), seen = {};
    Object.keys(own).map(Number).sort(function (a, b) { return a - b; }).forEach(function (m) { var c = cat(own[m]); if (!c || c.study || seen[c.id]) return; if (iv.some(function (x) { return Math.min(x[1], m + sl) - Math.max(x[0], m) >= sl / 2; })) { seen[c.id] = 1; o.push('ב־' + A.hhmm(m) + ' סומן ״' + c.name + '״, אבל לפי הסדרים או הטיימר זה זמן לימוד.'); } });
    if (k <= A.today()) SD.on(k).forEach(function (s0) { var s = SD.eff(k, s0), r = SD.rec(k, s.id), a = A.toMin(s.from), b = A.toMin(s.to); if (s.kind === 'flex' || r.in || r.abs || a == null || b == null) return; if (Object.keys(own).some(function (m) { var c = cat(own[m]); return c && c.study && +m >= a && +m < b; })) o.push('סומן לימוד בשעות ' + s.name + ', אבל לא נרשמה בו כניסה.'); });
    cats().forEach(function (c) { if (c.waste && t[c.id] >= 60) o.push('״' + c.name + '״ לקח ' + A.dur(t[c.id]) + ' שעות.'); });
    return o;
  }
  // פס דק של כל היום, שעה אחרי שעה — לייצוא
  function strip(k) { var mk = marks(k), iv = studyAt(k), L = slots(); return '<div class="hs-strip">' + L.map(function (m) { var c = catAt(k, m, iv, mk), cc = c && cat(c.id); return '<i title="' + A.hhmm(m) + (cc ? ' · ' + A.esc(cc.name) : '') + '"' + (cc ? ' style="background:' + cc.color + '"' : '') + '></i>'; }).join('') + '</div>'; }
  // הגרף הצבעוני לייצוא: סיכום הטווח, ופס לכל יום
  function chart(keys) {
    var sum = {}, act = keys.filter(function (k) { var t = totals(k), any = false; Object.keys(t).forEach(function (c) { sum[c] = (sum[c] || 0) + t[c]; any = true; }); return any; }); if (!act.length) return '';
    var L = slots(), hr = L.filter(function (m) { return m % 180 === 0; });
    return bar(sum, act.length) + (act.length > 1 || keys.length === 1 ? '<table class="hs-strips"><tr><td></td><td><div class="hs-hrs">' + hr.map(function (m) { return '<span style="inset-inline-start:' + 100 * (m - L[0]) / (L[L.length - 1] + cfg().slot - L[0]) + '%">' + A.hhmm(m) + '</span>'; }).join('') + '</div></td></tr>' + act.map(function (k) { return '<tr><td>' + A.DOWS[A.wd(k)] + ' ' + A.esc(A.heb(k)) + '</td><td>' + strip(k) + '</td></tr>'; }).join('') + '</table>' : '');
  }

  async function render(el, opts) {
    if (opts && opts.day) { day = opts.day; delete opts.day; } day = day || A.today();
    var wk = A.range(A.add(day, -6), day);
    await SD.load(wk); for (var i = 0, ms = A.yms(wk); i < ms.length; i++) { await A.get('a:sl:' + ms[i], {}); await A.get('a:tl:' + ms[i], {}); }
    var t = totals(day), study = 0, waste = 0; cats().forEach(function (c) { if (c.study) study += t[c.id] || 0; if (c.waste) waste += t[c.id] || 0; });
    var note = (SD.day(day).note) || '';
    var h = '<div class="a-head"><h2>בואו חשבון</h2><div class="a-tools"><button type="button" class="a-btn" data-hd="-1" title="יום קודם">›</button><b class="a-mlabel">' + A.esc(A.dayTitle(day)) + '</b><button type="button" class="a-btn" data-hd="1" title="יום הבא">‹</button>' +
      '<button type="button" class="a-btn" data-hd="0">היום</button><input type="date" id="hs-date" value="' + day + '" title="מעבר ליום"><select id="hs-slot" title="חלוקת השעה">' + PL.opts(sizes(cfg().slot), cfg().slot) + '</select><button type="button" class="a-btn" data-hcp="1" id="hs-copy">העתקה מיום אחר</button></div></div>';
    // שורת הסיכום — מעל הטבלה
    h += '<div class="a-card hs-sum" id="hs-sum">' + bar(t) + '<div class="hs-nums"><span><b>' + A.dur(study) + '</b> לימוד</span>' + (waste ? '<span class="is-warn"><b>' + A.dur(waste) + '</b> בזבוז</span>' : '') +
      '<span><b>' + A.dur(SD.dayMin(day)) + '</b> בסדרים ובטיימר</span></div><label class="hs-note">מה היה היום <input type="text" id="hs-note" value="' + A.esc(note) + '" placeholder="הערה חופשית ליום"></label></div>';
    if (MK.show('hsText')) h += '<div class="a-card" id="hs-dt"><label class="hs-dtl"><b>מה עשיתי היום</b><textarea id="hs-dtx" rows="2" maxlength="3000" placeholder="קמתי ב7, התפללתי עד 8 וחצי, אכלתי רבע שעה, למדתי מ9 עד 1, נסעתי חצי שעה">' + A.esc(dt) + '</textarea></label><p class="f-src"><button type="button" class="a-btn is-pri" id="hs-dtb">למלא את היום</button> <span class="muted">כותבים ברצף, והתוסף מחלק לקטגוריות. לפני הרישום רואים מה הובן, ואפשר לתקן.</span></p></div>';
    h += '<div class="hs-brushes" id="hs-brushes">' + cats().map(function (c) { return '<button type="button" class="hs-brush' + (c.id === brush ? ' is-on' : '') + '" data-brush="' + c.id + '" style="--c:' + c.color + '">' + A.esc(c.name) + '</button>'; }).join('') +
      '<button type="button" class="hs-brush' + (brush === '' ? ' is-on' : '') + '" data-brush="">מחיקה</button><button type="button" class="a-link" data-newcat="1" id="hs-newcat">הוספת קטגוריה</button></div><p class="muted">בוחרים קטגוריה ומסמנים בגרירה. משבצות מקווקוות — מולאו מעצמן מהסדרים ומהטיימר (סימון ידני גובר).</p>';
    var tp = MK.show('hsTips') ? tips(day) : []; if (tp.length) h += '<div class="a-card hs-tips" id="hs-tips"><b>שימו לב</b><ul>' + tp.map(function (x) { return '<li>' + A.esc(x) + '</li>'; }).join('') + '</ul></div>';
    var mkD = marks(day), iv = studyAt(day), rows = {}, sl = cfg().slot;
    slots().forEach(function (m) { var hr = Math.floor((m % 1440) / 60); (rows[Math.floor(m / 60)] = rows[Math.floor(m / 60)] || { hr: hr, ms: [] }).ms.push(m); });
    h += '<div class="hs-grid" id="hs-grid">';
    Object.keys(rows).forEach(function (r) { var R = rows[r];
      h += '<div class="hs-row"><span class="hs-h ltr">' + A.pad(R.hr) + ':00</span>' + R.ms.map(function (m) { var c = catAt(day, m, iv, mkD), cc = c && cat(c.id);
        return '<span class="hs-slot' + (c && c.auto ? ' is-auto' : '') + '" data-m="' + m + '"' + (cc ? ' style="--c:' + cc.color + '"' : '') + ' title="' + A.hhmm(m) + (cc ? ' · ' + A.esc(cc.name) : '') + '"></span>'; }).join('') + '</div>'; });
    h += '</div>' + week(wk) + '<p class="hs-quote">' + A.esc(QUOTE) + '</p>';
    el.innerHTML = h; wire(el);
  }

  function week(wk) {
    if (!MK.show('hsWeek')) return ''; var full = slots().length * cfg().slot, tot = {};
    var cols = wk.map(function (k) { var t = totals(k); Object.keys(t).forEach(function (c) { tot[c] = (tot[c] || 0) + t[c]; });
      return '<button type="button" class="hs-wb" data-go-day="' + k + '" title="' + A.esc(A.dayTitle(k)) + '"><span class="hs-ws">' + cats().filter(function (c) { return t[c.id]; }).map(function (c) { return '<i style="height:' + (100 * t[c.id] / full) + '%;background:' + c.color + '" title="' + A.esc(c.name + ' ' + A.dur(t[c.id])) + '"></i>'; }).join('') + '</span><small>' + A.DOWS[A.wd(k)] + '</small></button>'; }).join('');
    return '<div class="a-card hs-week" id="hs-week"><h3>השבוע לפי קטגוריות</h3><div class="hs-wbars">' + cols + '</div><div class="hs-leg">' + cats().filter(function (c) { return tot[c.id]; }).map(function (c) { return '<span><i style="background:' + c.color + '"></i>' + A.esc(c.name) + ' <b>' + A.dur(tot[c.id]) + '</b></span>'; }).join('') + '</div></div>';
  }
  async function newCat() {
    var r = await A.dialog('קטגוריה חדשה', '<div class="a-form"><label>שם <input type="text" id="nc-n" maxlength="24"></label><label>צבע <input type="color" id="nc-c" value="#3a6ea5"></label><label class="sd-inl"><input type="checkbox" class="sw" id="nc-s"> נחשבת לימוד</label><label class="sd-inl"><input type="checkbox" class="sw" id="nc-w"> נחשבת בזבוז</label></div>', [['ביטול', ''], ['הוספה', 'ok']]), n = r.box.querySelector('#nc-n').value.trim(); if (r.v !== 'ok') return; if (!n) return A.toast('צריך לכתוב שם', 'error');
    var c = await A.get('a:conf', {}); c.cats = cats().concat([{ id: A.uid('c'), name: n, color: r.box.querySelector('#nc-c').value, study: r.box.querySelector('#nc-s').checked || undefined, waste: r.box.querySelector('#nc-w').checked || undefined }]); await A.set('a:conf', c); brush = c.cats[c.cats.length - 1].id; A.refresh();
  }

  async function paint(el) {
    if (!el || el.dataset.m == null) return;
    var key = 'a:sl:' + A.ym(day), m = A.peek(key) || {}; if (!m[day] || m[day]._s !== cfg().slot) own(m, day);
    if (brush) m[day][el.dataset.m] = brush; else delete m[day][el.dataset.m];
    var c = brush && cat(brush); el.classList.remove('is-auto'); if (c) el.style.setProperty('--c', c.color); else el.style.removeProperty('--c');
  }
  // יום שדומה לקודם: מעתיקים את הסימונים, ומתקנים רק מה שהיה אחרת
  async function copyDay() {
    var r = await A.dialog('העתקה מיום אחר', '<div class="a-form"><label>מהיום <input type="date" id="hc-d" value="' + A.add(day, -1) + '"></label><label class="sd-inl"><input type="checkbox" class="sw" id="hc-o"> להחליף גם משבצות שכבר סומנו ביום הזה</label><label class="sd-inl"><input type="checkbox" class="sw" id="hc-a"> להעתיק גם לימוד שהתמלא מעצמו מהסדרים ומהטיימר</label><p class="muted">אחרי ההעתקה משנים בגרירה את מה שהיה אחרת. אפשר לבטל.</p></div>', [['ביטול', ''], ['העתקה', 'ok']]); if (r.v !== 'ok') return;
    var f = r.box.querySelector('#hc-d').value; if (!f || f === day) return A.toast('צריך לבחור יום אחר', 'error'); await SD.load([f, day]); await A.get('a:tl:' + A.ym(f), {}); var src = await A.get('a:sl:' + A.ym(f), {}), key = 'a:sl:' + A.ym(day), all = await A.get(key, {}), a = own(src, f), b = own(all, day), was = JSON.stringify(b), over = r.box.querySelector('#hc-o').checked, auto = r.box.querySelector('#hc-a').checked, iv = studyAt(f), mk = marks(f), n = 0;
    slots().forEach(function (m) { var v = a[m]; if (!v && auto) { var c = catAt(f, m, iv, mk); v = c && c.id; } if (!v || b[m] && !over || b[m] === v) return; b[m] = v; n++; }); if (!n) return A.toast('אין ביום ההוא סימונים להעתקה', ''); await A.set(key, all); await A.refresh();
    var u = await A.dialog('הועתק', '<p>הועתקו ' + n + ' משבצות מ' + A.esc(A.dayTitle(f)) + '.</p>', [['ביטול ההעתקה', 'undo'], ['אישור', 'ok']]); if (u.v === 'undo') { all = await A.get(key, {}); all[day] = JSON.parse(was); await A.set(key, all); A.refresh(); }
  }
  function wire(el) {
    el.onclick = async function (e) {
      if (e.target.closest('[data-hcp]')) return copyDay();
      var b = e.target.closest('[data-hd],[data-brush],[data-go-day],[data-newcat]'); if (!b) return; if (b.dataset.newcat) return newCat();
      if (b.dataset.brush != null) { brush = b.dataset.brush; el.querySelectorAll('.hs-brush').forEach(function (x) { x.classList.toggle('is-on', x === b); }); return; }
      if (b.dataset.goDay) { day = b.dataset.goDay; return A.refresh(); }
      var n = +b.dataset.hd; day = n ? A.add(day, n) : A.today(); A.refresh();
    };
    el.querySelector('#hs-slot').onchange = async function (e) { var n = e.target.value === 'x' ? await askSize() : +e.target.value; if (n) await setSlot(n); A.refresh(); };
    var dx = el.querySelector('#hs-dtx'); if (dx) { dx.oninput = function () { dt = dx.value; }; el.querySelector('#hs-dtb').onclick = async function () { if (await DT.run(day, dx.value)) { dt = ''; A.refresh(); } }; }
    el.querySelector('#hs-date').onchange = function (e) { if (e.target.value) { day = e.target.value; A.refresh(); } };
    el.querySelector('#hs-note').onchange = async function (e) { var v = e.target.value.trim(); await SD.edit(day, function (x) { if (v) x.note = v; else delete x.note; }); };
    var g = el.querySelector('#hs-grid');
    g.addEventListener('pointerdown', function (e) { var s = e.target.closest('.hs-slot'); if (!s) return; painting = true; paint(s); e.preventDefault(); });
    g.addEventListener('pointerover', function (e) { if (painting) paint(e.target.closest('.hs-slot')); });
    if (!wire.up) { wire.up = 1; document.addEventListener('pointerup', async function () { if (!painting) return; painting = false; var key = 'a:sl:' + A.ym(day); await A.set(key, A.peek(key)); A.refresh(); }); }
  }

  A.page({ id: 'hesbon', title: 'בואו חשבון', set: ['hesbon', 'cats', 'show'], exp: ['hesbon'], render: render });
  return { sleep: sleep, sizes: sizes, askSize: askSize, own: own, slots: slots, cfg: cfg, cats: cats, DEF_CATS: DEF_CATS, totals: totals, fill: fill, chart: chart };
})();
