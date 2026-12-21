/* אברך — ״בואו חשבון״: מעקב סדר היום במשבצות זמן (רבע/חצי שעה), לפי קטגוריות.
   הלימוד מתמלא מעצמו מהסדרים ומהטיימר; שאר היום — סימון בגרירה. שורת סיכום צבעונית מעל הטבלה. */
'use strict';

var HS = (function () {
  var DEF_CATS = [
    { id: 'study', name: 'לימוד', color: '#3E6B4F', study: true }, { id: 'tefila', name: 'תפילה', color: '#44608F' },
    { id: 'shiur', name: 'שיעור / חברותא', color: '#2F7470', study: true }, { id: 'meal', name: 'אכילה', color: '#9A7434' },
    { id: 'family', name: 'משפחה ובית', color: '#8E5670' }, { id: 'work', name: 'פרנסה וסידורים', color: '#6E5A3C' },
    { id: 'road', name: 'נסיעות', color: '#6B7448' }, { id: 'screen', name: 'טלפון / מחשב', color: '#A0483F', waste: true },
    { id: 'talk', name: 'שיחות', color: '#A56A4F', waste: true }, { id: 'rest', name: 'מנוחה', color: '#4F8285' },
    { id: 'sleep', name: 'שינה', color: '#5D6A7E' }, { id: 'other', name: 'אחר', color: '#7A7A7A' }
  ];
  var QUOTE = 'על כן יאמרו המושלים בואו חשבון (במדבר כא, כז) — בואו ונחשב חשבונו של עולם (בבא בתרא עח ע״ב).';
  var day = null, brush = 'study', painting = false;
  function conf() { return A.peek('a:conf') || {}; }
  function cats() { return (conf().cats && conf().cats.length) ? conf().cats : DEF_CATS; }
  function cat(id) { return cats().filter(function (c) { return c.id === id; })[0]; }
  function cfg() { var h = conf().hesbon || {}; return { slot: h.slot || 30, from: h.from || '05:00', to: h.to || '01:00' }; }
  function slots() { var c = cfg(), a = A.toMin(c.from), b = A.toMin(c.to); if (b <= a) b += 1440; var o = []; for (var m = a; m < b; m += c.slot) o.push(m); return o; }
  function marks(k) { return ((A.peek('a:sl:' + A.ym(k)) || {})[k]) || {}; }

  // אוטומטי: רגעי לימוד מהסדרים (כניסה–יציאה, קטעים גמישים) ומהטיימר
  function studyAt(k) {
    var iv = [];
    SD.on(k).forEach(function (s0) { var s = SD.eff(k, s0), r = SD.rec(k, s.id); if (r.abs) return;
      if (r.in) iv.push([A.toMin(r.in), A.toMin(r.out || (k === A.today() ? A.hhmm(A.nowMin()) : s.to))]);
      (r.list || []).forEach(function (x) { iv.push([A.toMin(x.s), A.toMin(x.e)]); }); });
    (((A.peek('a:tl:' + A.ym(k)) || {})[k]) || []).forEach(function (x) { if (x.s && x.e) iv.push([A.toMin(x.s), A.toMin(x.e)]); });
    return iv.filter(function (x) { return x[0] != null && x[1] != null; }).map(function (x) { return x[1] < x[0] ? [x[0], x[1] + 1440] : x; });
  }
  function catAt(k, m, iv) {
    var own = marks(k)[m]; if (own) return { id: own, auto: false };
    var sl = cfg().slot, mm = m % 1440;
    for (var i = 0; i < iv.length; i++) { var a = iv[i][0], b = iv[i][1]; var ov = Math.min(b, m + sl) - Math.max(a, m); var ov2 = Math.min(b, mm + 1440 + sl) - Math.max(a, mm + 1440); if (ov >= sl / 2 || ov2 >= sl / 2) return { id: 'study', auto: true }; }
    return null;
  }
  function totals(k) { var iv = studyAt(k), sl = cfg().slot, t = {}; slots().forEach(function (m) { var c = catAt(k, m, iv); if (c) t[c.id] = (t[c.id] || 0) + sl; }); return t; }

  function bar(t) {
    // ״לא סומן״ — כל המשבצות שבטווח השעות פחות מה שסומן
    var used = 0, L = cats().filter(function (c) { return t[c.id]; }); L.forEach(function (c) { used += t[c.id]; });
    var free = MK.show('hsNone') ? slots().length * cfg().slot - used : 0, all = used + Math.max(0, free);
    if (!all) return '<div class="hs-bar is-empty">עוד לא סומן כלום ביום הזה</div>';
    if (free > 0) { t = Object.assign({ '-': free }, t); L = L.concat([{ id: '-', name: 'לא סומן' }]); }
    return '<div class="hs-bar" id="hs-bar">' + L.map(function (c) {
      return '<span' + (c.color ? '' : ' class="is-none"') + ' style="flex:' + t[c.id] + (c.color ? ';background:' + c.color : '') + '" title="' + A.esc(c.name + ' ' + A.dur(t[c.id])) + '">' + (t[c.id] / all > 0.12 ? A.esc(c.name) + ' ' + A.dur(t[c.id]) : '') + '</span>'; }).join('') + '</div><div class="hs-leg">' + L.map(function (c) { return '<span><i' + (c.color ? ' style="background:' + c.color + '"' : ' class="is-none"') + '></i>' + A.esc(c.name) + ' <b>' + A.dur(t[c.id]) + '</b></span>'; }).join('') + '</div>';
  }

  async function render(el, opts) {
    if (opts && opts.day) day = opts.day; day = day || A.today();
    var wk = A.range(A.add(day, -6), day);
    await SD.load(wk); for (var i = 0, ms = A.yms(wk); i < ms.length; i++) { await A.get('a:sl:' + ms[i], {}); await A.get('a:tl:' + ms[i], {}); }
    var t = totals(day), study = 0, waste = 0; cats().forEach(function (c) { if (c.study) study += t[c.id] || 0; if (c.waste) waste += t[c.id] || 0; });
    var note = (SD.day(day).note) || '';
    var h = '<div class="a-head"><h2>בואו חשבון</h2><div class="a-tools"><button type="button" class="a-btn" data-hd="-1" title="יום קודם">›</button><b class="a-mlabel">' + A.esc(A.dayTitle(day)) + '</b><button type="button" class="a-btn" data-hd="1" title="יום הבא">‹</button>' +
      '<button type="button" class="a-btn" data-hd="0">היום</button><input type="date" id="hs-date" value="' + day + '" title="מעבר ליום"></div></div>';
    // שורת הסיכום — מעל הטבלה
    h += '<div class="a-card hs-sum" id="hs-sum">' + bar(t) + '<div class="hs-nums"><span><b>' + A.dur(study) + '</b> לימוד</span>' + (waste ? '<span class="is-warn"><b>' + A.dur(waste) + '</b> בזבוז</span>' : '') +
      '<span><b>' + A.dur(SD.dayMin(day)) + '</b> בסדרים ובטיימר</span></div><label class="hs-note">📝 מה היה היום <input type="text" id="hs-note" value="' + A.esc(note) + '" placeholder="הערה חופשית ליום"></label></div>';
    h += '<div class="hs-brushes" id="hs-brushes">' + cats().map(function (c) { return '<button type="button" class="hs-brush' + (c.id === brush ? ' is-on' : '') + '" data-brush="' + c.id + '" style="--c:' + c.color + '">' + A.esc(c.name) + '</button>'; }).join('') +
      '<button type="button" class="hs-brush' + (brush === '' ? ' is-on' : '') + '" data-brush="">מחיקה</button></div><p class="muted">בוחרים קטגוריה ומסמנים בגרירה. משבצות מקווקוות — מולאו מעצמן מהסדרים ומהטיימר (סימון ידני גובר).</p>';
    var iv = studyAt(day), rows = {}, sl = cfg().slot;
    slots().forEach(function (m) { var hr = Math.floor((m % 1440) / 60); (rows[Math.floor(m / 60)] = rows[Math.floor(m / 60)] || { hr: hr, ms: [] }).ms.push(m); });
    h += '<div class="hs-grid" id="hs-grid">';
    Object.keys(rows).forEach(function (r) { var R = rows[r];
      h += '<div class="hs-row"><span class="hs-h ltr">' + A.pad(R.hr) + ':00</span>' + R.ms.map(function (m) { var c = catAt(day, m, iv), cc = c && cat(c.id);
        return '<span class="hs-slot' + (c && c.auto ? ' is-auto' : '') + '" data-m="' + m + '"' + (cc ? ' style="--c:' + cc.color + '"' : '') + ' title="' + A.hhmm(m) + (cc ? ' · ' + A.esc(cc.name) : '') + '"></span>'; }).join('') + '</div>'; });
    h += '</div>' + week(wk) + '<p class="hs-quote">' + A.esc(QUOTE) + '</p>';
    el.innerHTML = h; wire(el);
  }

  function week(wk) {
    var max = 1, data = wk.map(function (k) { var t = totals(k), s = 0; cats().forEach(function (c) { if (c.study) s += t[c.id] || 0; }); max = Math.max(max, s); return [k, s]; });
    return '<div class="a-card hs-week"><b>לימוד בשבוע האחרון</b><div class="hs-wbars">' + data.map(function (x) { return '<button type="button" class="hs-wb" data-go-day="' + x[0] + '" title="' + A.esc(A.heb(x[0]) + ' · ' + A.dur(x[1])) + '"><i style="height:' + Math.round(100 * x[1] / max) + '%"></i><small>' + A.DOWS[A.wd(x[0])] + '</small></button>'; }).join('') + '</div></div>';
  }

  async function paint(el) {
    if (!el || el.dataset.m == null) return;
    var key = 'a:sl:' + A.ym(day), m = A.peek(key) || {}; m[day] = m[day] || {};
    if (brush) m[day][el.dataset.m] = brush; else delete m[day][el.dataset.m];
    var c = brush && cat(brush); el.classList.remove('is-auto'); if (c) el.style.setProperty('--c', c.color); else el.style.removeProperty('--c');
  }
  function wire(el) {
    el.onclick = async function (e) {
      var b = e.target.closest('[data-hd],[data-brush],[data-go-day]'); if (!b) return;
      if (b.dataset.brush != null) { brush = b.dataset.brush; el.querySelectorAll('.hs-brush').forEach(function (x) { x.classList.toggle('is-on', x === b); }); return; }
      if (b.dataset.goDay) { day = b.dataset.goDay; return A.refresh(); }
      var n = +b.dataset.hd; day = n ? A.add(day, n) : A.today(); A.refresh();
    };
    el.querySelector('#hs-date').onchange = function (e) { if (e.target.value) { day = e.target.value; A.refresh(); } };
    el.querySelector('#hs-note').onchange = async function (e) { var v = e.target.value.trim(); await SD.edit(day, function (x) { if (v) x.note = v; else delete x.note; }); };
    var g = el.querySelector('#hs-grid');
    g.addEventListener('pointerdown', function (e) { var s = e.target.closest('.hs-slot'); if (!s) return; painting = true; paint(s); e.preventDefault(); });
    g.addEventListener('pointerover', function (e) { if (painting) paint(e.target.closest('.hs-slot')); });
    if (!wire.up) { wire.up = 1; document.addEventListener('pointerup', async function () { if (!painting) return; painting = false; var key = 'a:sl:' + A.ym(day); await A.set(key, A.peek(key)); A.refresh(); }); }
  }

  A.page({ id: 'hesbon', title: 'בואו חשבון', set: ['hesbon', 'cats'], exp: ['hesbon'], render: render });
  return { cats: cats, DEF_CATS: DEF_CATS, totals: totals };
})();
