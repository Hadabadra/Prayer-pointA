/* ---------------------------------------------------------------------------
   כולל — שכבה מעל ״שמירת סדרים״ (הבסיס מאת יעקבישראל).

   כאן: עמוד ״בואו חשבון״ (מעקב סדר היום ברבעי/חצאי שעה), סדרים גמישים
   (טווח שעות + מינימום/מקסימום, או כמות שעות בלי שעון), משימות לימוד, חומר
   לסיכום, כוללים, פרטים אישיים ודף חירום להדפסה, טיימר מהיר עם השהיה, חשבון
   כספי משוער, מסלולי כולל (חבורת מקבלי עול תורה, דוח נוכחות), גיבוי אוטומטי,
   תזכורות, דיווח, קישור לתוספים קשורים ומסך פתיחה.

   נטען גם בדף הרקע (background.html) — לכן שום דבר כאן לא נוגע ב-DOM בזמן
   הטעינה. אחסון:
     k:conf          ההגדרות
     k:sl:YYYY-MM    סימוני השעות  { 'YYYY-MM-DD': { '<דקה>': '<קטגוריה>' } }
     k:fx:YYYY-MM    סדרים גמישים { 'YYYY-MM-DD': { '<id>': { m, list:[{s,e}] } } }
     k:td:YYYY-MM    משימות שבוצעו { 'YYYY-MM-DD': { '<id>': true } }
     k:kollelim      רשימת כוללים
     k:me            פרטים אישיים (נשמרים מקומית בלבד)
--------------------------------------------------------------------------- */
'use strict';

var KL = (function () {
  var VERSION = '0.0.7';
  var REL = 'https://github.com/Hadabadra/Prayer-pointA/releases/download/kollel-latest/';
  var PLUGIN_URL = REL + 'kollel.otzplugin';
  var STANDALONE_URL = REL + 'kollel-standalone.html';
  var REPO = 'https://github.com/Hadabadra/Prayer-pointA';
  var ORIGINAL_STORE = 'https://otzaria.org/plugins/6a99d30f45c872077744587e';
  var DOW = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  var DOW_S = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
  var QUOTE = '״המושלים״ – אלו המושלים ביצרם. ״בואו חשבון״ – בואו ונחשב חשבונו של עולם; הפסד מצוה כנגד שכרה, ושכר עבירה כנגד הפסדה.';
  var QUOTE_REF = 'בבא בתרא עח ע״ב, על הפסוק ״על כן יאמרו המושלים בואו חשבון״ (במדבר כא כז)';
  var RELATED = [
    { id: 'com.otzaria.seder-tracker', name: 'שמירת סדרים (המקורי)', store: '6a99d30f45c872077744587e', what: 'התוסף המקורי של יעקבישראל — פשוט וממוקד' },
    { id: 'com.imreykodesh.hadrana', name: 'הדרנא', store: '6ac8e189c5408f26b6a7b362', what: 'חזרות על הלימוד' },
    { id: 'app.lishkod.otzaria', name: 'לשקוד', store: '6acd7058b9775d9e1a5ce96d', what: 'סימון חומר שנלמד ותכנון לימוד' },
    { id: 'org.vshinantem.shas-review', name: 'ושננתם', store: '6af3b7b03d1fe1481c661b49', what: 'חזרה על הש״ס' },
    { id: 'org.otzaria.study-hours-tracker', name: 'מעקב שעות', store: '6ae7b0d99f8b919ec601ae06', what: 'מעקב שעות לימוד' },
    { id: 'com.study_tracker_combined.newplugin', name: 'מעקב לימוד +', store: '6a065bf973017aa99d98e4a1', what: 'מעקב לימוד' },
    { id: 'focus-for-learning', name: 'מיקוד ללימוד', store: '6b0b272709fee7cddff206b9', what: 'ריכוז בזמן הלימוד' }
  ];
  var CHAVURA_REPORT_URL = 'https://www.matara.pro/nedarimplus/online/?mosad=7006676';

  var conf = defaults();
  var loaded = false;
  var store = {};
  var brush = 'study';
  var hDay = null;
  var painting = false;

  function defaults() {
    return {
      v: 1,
      splash: { on: true, sec: 3, bg: false },
      home: 'hesbon',
      hesbon: { slot: 30, from: '05:00', to: '01:00', auto: true, tips: true, showWeek: true },
      cats: [
        { id: 'study', name: 'לימוד', color: '#3E7C59', study: true },
        { id: 'tefila', name: 'תפילה', color: '#4F68A8' },
        { id: 'shiur', name: 'שיעור / חברותא', color: '#2F8F8F', study: true },
        { id: 'meal', name: 'אכילה', color: '#B9853A' },
        { id: 'family', name: 'משפחה ובית', color: '#A8607F' },
        { id: 'work', name: 'פרנסה וסידורים', color: '#80653F' },
        { id: 'road', name: 'נסיעות', color: '#788650' },
        { id: 'screen', name: 'טלפון / מחשב', color: '#BF5146', waste: true },
        { id: 'talk', name: 'שיחות', color: '#C07A5A', waste: true },
        { id: 'rest', name: 'מנוחה', color: '#5E9CA0' },
        { id: 'sleep', name: 'שינה', color: '#69788E' },
        { id: 'other', name: 'אחר', color: '#8F8F8F' }
      ],
      flex: [],
      tasks: [],
      notes: [],
      econ: { on: false, perHour: 0, perSeder: 0, base: 0, lateFine: 0, absentFine: 0, from: '', payDay: '' },
      late: { mode: 'off' },
      sumCats: {},
      track: { kind: 'none', hours: 10, monthTarget: 150, musarMin: 10, absentAfter: 5, reportUrl: '' },
      backup: { auto: 'weekly', keep: 8, last: '' },
      remind: { submit: false, submitDay: 1, submitCal: 'hebrew', submitTime: '20:00', system: true, calendar: true },
      email: { to: '' },
      related: true,
      presetsSeeded: false,
      marksSeeded: false
    };
  }

  // ------------------------------------------------------------------ storage
  function unwrap(r) { return r && r.data !== undefined ? r.data : r; }
  async function sget(key) {
    try { var r = await Otzaria.call('storage.get', { key: key }); if (!r || r.success === false) return null; var v = unwrap(r); if (typeof v === 'string' && /^[{\[]/.test(v)) { try { v = JSON.parse(v); } catch (e) {} } return v; }
    catch (e) { return null; }
  }
  async function sset(key, v) {
    try { var r = v == null ? await Otzaria.call('storage.remove', { key: key }) : await Otzaria.call('storage.set', { key: key, value: v }); return !!(r && r.success !== false); }
    catch (e) { return false; }
  }
  function mergeDeep(base, over) {
    if (!over || typeof over !== 'object' || Array.isArray(over)) return over === undefined ? base : over;
    var out = Object.assign({}, base);
    Object.keys(over).forEach(function (k) {
      out[k] = (base && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) ? mergeDeep(base[k], over[k]) : over[k];
    });
    return out;
  }
  async function loadConf() { conf = mergeDeep(defaults(), (await sget('k:conf')) || {}); loaded = true; return conf; }
  async function saveConf() { await sset('k:conf', JSON.parse(JSON.stringify(conf))); }
  async function loadM(prefix, ym) {
    var k = prefix + ym;
    if (store[k]) return store[k];
    var v = await sget(k);
    store[k] = v && typeof v === 'object' ? v : {};
    return store[k];
  }
  async function saveM(prefix, ym) { await sset(prefix + ym, store[prefix + ym] || {}); }
  async function loadDays(keys) {
    var months = {};
    (keys || []).forEach(function (k) { months[k.slice(0, 7)] = 1; });
    for (var ym in months) { await loadM('k:sl:', ym); await loadM('k:fx:', ym); await loadM('k:td:', ym); }
  }

  // ------------------------------------------------------------------ helpers
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function S() { return window.SDA ? SDA.S() : Model.getSettings(); }
  function nowMin() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  function toMin(t) { if (!t) return null; var m = String(t).match(/^(\d{1,2}):(\d{2})$/); return m ? (+m[1]) * 60 + (+m[2]) : null; }
  function hhmm(m) { m = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
  function fmt(m) { m = Math.max(0, Math.round(m || 0)); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); }
  function addDays(key, n) { return Hebcal.absoluteToKey(Hebcal.keyToAbsolute(key) + n); }
  function keysBetween(a, b) { var out = [], x = Hebcal.keyToAbsolute(a), y = Hebcal.keyToAbsolute(b); for (; x <= y && out.length < 800; x++) out.push(Hebcal.absoluteToKey(x)); return out; }
  function heb(key) { var h = Hebcal.hebrewOf(key); return Hebcal.gematria(h.day) + ' ' + h.monthName; }
  function greg(key) { var g = Hebcal.keyToYmd(key); return g.day + '/' + g.month + '/' + g.year; }
  function dayName(key) { return 'יום ' + DOW[Hebcal.weekday(key)] + ', ' + heb(key) + ' (' + greg(key) + ')'; }
  function uid() { return 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function toast(msg, kind) { try { Otzaria.call(kind === 'error' ? 'ui.showError' : kind === 'success' ? 'ui.showSuccess' : 'ui.showMessage', { message: msg }); } catch (e) {} }
  function sederLabel(id) { var s = S().sedarim && S().sedarim[id]; return (s && s.label) || ('סדר ' + id); }
  function catById(id) { return conf.cats.filter(function (c) { return c.id === id; })[0]; }
  function openUrl(u) {
    if (window.SD_STANDALONE) { window.open(u, '_blank', 'noopener'); return; }
    Otzaria.call('app.openUrl', { url: u }).catch(function () { window.open(u, '_blank'); });
  }
  function storePage(id) { openUrl('https://otzaria.org/plugins/' + id); }
  function cleanFile(s) { return String(s).replace(/[\\/:*?"<>|]/g, '-'); }

  // ----------------------------------------------------- study intervals
  /** קטעי לימוד ביום (בדקות מתחילת היום): סדרים שנרשמו, טיימר וסדרים גמישים עם שעות. */
  function studyIntervals(key) {
    var out = [];
    try {
      var ids = Model.sederIdsOn(key) || [];
      ids.forEach(function (id) {
        var rec = Model.sederRecord(key, id); if (!rec || !rec.events) return;
        var open = null;
        rec.events.forEach(function (ev) {
          var t = toMin(ev.t); if (t == null) return;
          if (ev.k === 'in') open = t;
          else if (open != null) { out.push({ s: open, e: t < open ? t + 1440 : t, src: sederLabel(id) }); open = null; }
        });
        if (open != null && key === Hebcal.todayKey()) out.push({ s: open, e: Math.max(open, nowMin()), src: sederLabel(id) });
      });
    } catch (e) {}
    var tm = window.SDX && SDX.timerList ? SDX.timerList(key) : [];
    tm.forEach(function (x) { var a = toMin(x.s), b = toMin(x.e); if (a != null && b != null) out.push({ s: a, e: b < a ? b + 1440 : b, src: 'טיימר' }); });
    var fx = (store['k:fx:' + key.slice(0, 7)] || {})[key] || {};
    Object.keys(fx).forEach(function (fid) {
      (fx[fid].list || []).forEach(function (x) { var a = toMin(x.s), b = toMin(x.e); if (a != null && b != null) out.push({ s: a, e: b < a ? b + 1440 : b, src: flexName(fid) }); });
    });
    return out;
  }
  function flexName(fid) { var f = conf.flex.filter(function (x) { return x.id === fid; })[0]; return f ? f.name : 'סדר גמיש'; }
  function flexMinutes(key) {
    var fx = (store['k:fx:' + key.slice(0, 7)] || {})[key] || {}, sum = 0;
    Object.keys(fx).forEach(function (fid) { sum += flexOf(fx[fid]); });
    return sum;
  }
  function flexOf(rec) {
    if (!rec) return 0;
    var s = rec.m || 0;
    (rec.list || []).forEach(function (x) { var a = toMin(x.s), b = toMin(x.e); if (a != null && b != null) s += (b < a ? b + 1440 : b) - a; });
    return s;
  }

  // ------------------------------------------------------------- slots
  function slotRange() {
    var a = toMin(conf.hesbon.from) || 0, b = toMin(conf.hesbon.to); if (b == null) b = 1440;
    if (b <= a) b += 1440;
    var st = +conf.hesbon.slot || 30, out = [];
    for (var m = a; m < b; m += st) out.push(m);
    return out;
  }
  function daySlots(key) { var m = store['k:sl:' + key.slice(0, 7)] || {}; return m[key] || {}; }
  function slotCat(key, m, auto) {
    var v = daySlots(key)[m];
    if (v) return { cat: v, manual: true };
    if (conf.hesbon.auto && auto) {
      var st = +conf.hesbon.slot || 30;
      for (var i = 0; i < auto.length; i++) {
        var ov = Math.min(auto[i].e, m + st) - Math.max(auto[i].s, m);
        if (ov >= st / 2) return { cat: 'study', manual: false, src: auto[i].src };
      }
    }
    return null;
  }
  function dayTotals(key) {
    var auto = studyIntervals(key), st = +conf.hesbon.slot || 30, tot = {}, marked = 0;
    slotRange().forEach(function (m) { var c = slotCat(key, m, auto); if (c) { tot[c.cat] = (tot[c.cat] || 0) + st; marked += st; } });
    return { tot: tot, marked: marked, all: slotRange().length * st, auto: auto };
  }
  function studyOf(tot) { var s = 0; conf.cats.forEach(function (c) { if (c.study) s += tot[c.id] || 0; }); return s; }
  function conflicts(key) {
    var auto = studyIntervals(key), st = +conf.hesbon.slot || 30, out = [], sl = daySlots(key);
    Object.keys(sl).forEach(function (k) {
      var m = +k, c = catById(sl[k]); if (!c || c.study) return;
      for (var i = 0; i < auto.length; i++) {
        if (Math.min(auto[i].e, m + st) - Math.max(auto[i].s, m) >= st / 2) { out.push(hhmm(m) + ' — סומן ״' + c.name + '״ אבל לפי ' + auto[i].src + ' זה זמן לימוד'); break; }
      }
    });
    // סימון לימוד בזמן סדר שלא נרשמה בו הגעה
    try {
      (Model.sederIdsOn(key) || []).forEach(function (id) {
        var d = Model.defFor(id, key), s = toMin(d.start), e = toMin(d.end); if (s == null || e == null) return;
        var rec = Model.sederRecord(key, id); if (rec && ((rec.events && rec.events.length) || rec.absent)) return;
        var studyMarked = Object.keys(sl).some(function (k) { var c = catById(sl[k]); return c && c.study && +k >= s && +k < e; });
        if (studyMarked) out.push('סומן לימוד בשעות ' + sederLabel(id) + ' אבל לא נרשמה הגעה — אפשר לרשום ב״שמירת סדרים״');
      });
    } catch (e) {}
    return out;
  }

  // ------------------------------------------------------------- hesbon page
  async function renderHesbon(view) {
    var today = Hebcal.todayKey();
    hDay = hDay || today;
    var week = keysBetween(addDays(hDay, -6), hDay);
    try { await Model.loadRange(week); } catch (e) {}
    if (window.SDX && SDX.loadDays) await SDX.loadDays(week);
    await loadDays(week);
    var dt = dayTotals(hDay), st = +conf.hesbon.slot || 30;
    var h = '<div class="kl-page kl-hesbon">' +
      '<div class="kl-quote"><span class="kl-quote-t">' + esc(QUOTE) + '</span><span class="kl-quote-r">' + esc(QUOTE_REF) + '</span></div>' +
      '<div class="kl-dayhead"><button type="button" class="nav-btn" data-kday="-1" title="יום קודם">‹</button><b>' + esc(dayName(hDay)) + '</b>' +
      '<button type="button" class="nav-btn" data-kday="1" title="יום הבא">›</button>' + (hDay !== today ? '<button type="button" class="link-btn" data-kday="0">היום</button>' : '') +
      '<input type="date" class="kl-hdate" data-kdate="1" value="' + esc(hDay) + '" title="מעבר לתאריך">' +
      '<span class="topbar-spacer"></span><span class="muted">כל משבצת = ' + st + ' דקות · גוררים לסימון</span></div>';
    // מברשות
    h += '<div class="kl-brushes" role="toolbar" aria-label="קטגוריות">' + conf.cats.map(function (c) {
      return '<button type="button" class="kl-brush' + (brush === c.id ? ' is-on' : '') + '" data-kbrush="' + esc(c.id) + '"><i style="background:' + esc(c.color) + '"></i>' + esc(c.name) + '</button>';
    }).join('') + '<button type="button" class="kl-brush' + (brush === '' ? ' is-on' : '') + '" data-kbrush=""><i class="kl-erase"></i>מחיקה</button></div>';
    // הגריד
    var slots = slotRange(), per = 60 / st, auto = dt.auto, rows = {};
    slots.forEach(function (m) { var hr = Math.floor(m / 60); (rows[hr] = rows[hr] || []).push(m); });
    h += '<div class="kl-grid" id="kl-grid" style="--per:' + per + '">';
    Object.keys(rows).map(Number).sort(function (a, b) { return a - b; }).forEach(function (hr) {
      h += '<div class="kl-hr ltr">' + hhmm(hr * 60) + '</div>';
      rows[hr].forEach(function (m) {
        var c = slotCat(hDay, m, auto), cat = c && catById(c.cat);
        h += '<div class="kl-slot' + (c && !c.manual ? ' is-auto' : '') + '" data-kslot="' + m + '" title="' + esc(hhmm(m) + '–' + hhmm(m + st) + (cat ? ' · ' + cat.name + (c.manual ? '' : ' (אוטומטי: ' + c.src + ')') : '')) + '"' +
          (cat ? ' style="--c:' + esc(cat.color) + '"' : '') + '></div>';
      });
      for (var pad = rows[hr].length; pad < per; pad++) h += '<div class="kl-slot is-pad"></div>';
    });
    h += '</div>';
    // 0.0.5: מה היה היום — הערה חופשית לכל יום
    var notes = (await sget('k:hnote:' + hDay.slice(0, 7))) || {};
    h += '<div class="card kl-hnote"><h3 class="card-title">📝 מה היה היום</h3><textarea rows="3" data-khnote="' + esc(hDay) + '" placeholder="מה למדתי, מה עשיתי, מה לשפר מחר…">' + esc(notes[hDay] || '') + '</textarea></div>';
    // סיכום היום
    var tot = dt.tot, study = studyOf(tot);
    h += '<div class="card kl-sum"><h3 class="card-title">חשבון היום</h3>' + barHtml(tot, dt.all) +
      '<div class="kl-legend">' + conf.cats.filter(function (c) { return tot[c.id]; }).map(function (c) {
        return '<span><i style="background:' + esc(c.color) + '"></i>' + esc(c.name) + ' <b class="ltr">' + fmt(tot[c.id]) + '</b></span>';
      }).join('') + '<span class="muted">לא סומן: <b class="ltr">' + fmt(dt.all - dt.marked) + '</b></span></div>';
    var sedM = window.SDX && SDX.dayMinutes ? SDX.dayMinutes(hDay) : 0;
    h += '<p class="muted">לימוד לפי הסימון: <b class="ltr">' + fmt(study) + '</b> · לפי הסדרים, הטיימר והסדרים הגמישים: <b class="ltr">' + fmt(sedM) + '</b></p></div>';
    // סתירות והצעות
    if (conf.hesbon.tips) {
      var tips = tipsFor(hDay, week);
      if (tips.length) h += '<div class="card kl-tips"><h3 class="card-title">שימו לב</h3><ul>' + tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>';
    }
    // סדרים גמישים של היום
    h += flexCard(hDay);
    // משימות
    h += tasksCard(hDay);
    // חומר לסיכום
    h += notesCard();
    // שבוע
    if (conf.hesbon.showWeek) h += weekCard(week);
    // מסלול כולל / חשבון כספי
    var trk = await trackCard(hDay); if (trk) h += trk;
    if (conf.econ.on) h += await econCard(hDay);
    if (conf.related) h += relatedCard();
    view.innerHTML = h + footer() + '</div>';
  }
  function barHtml(tot, all) {
    return '<div class="kl-bar">' + conf.cats.filter(function (c) { return tot[c.id]; }).map(function (c) {
      return '<span style="flex:' + tot[c.id] + ';background:' + esc(c.color) + '" title="' + esc(c.name + ' ' + fmt(tot[c.id])) + '"></span>';
    }).join('') + '<span class="kl-bar-empty" style="flex:' + Math.max(0, all - Object.keys(tot).reduce(function (a, k) { return a + tot[k]; }, 0)) + '"></span></div>';
  }
  function tipsFor(key, week) {
    var out = conflicts(key), dt = dayTotals(key), st = +conf.hesbon.slot || 30;
    var waste = conf.cats.filter(function (c) { return c.waste && dt.tot[c.id] >= 60; });
    waste.forEach(function (c) { out.push('״' + c.name + '״ לקח היום ' + fmt(dt.tot[c.id]) + ' שעות — אולי אפשר לצמצם ולהוסיף לימוד'); });
    var prev = week.slice(0, -1).map(function (k) { return studyOf(dayTotals(k).tot); }).filter(function (x) { return x > 0; });
    if (prev.length >= 3) {
      var avg = prev.reduce(function (a, b) { return a + b; }, 0) / prev.length, now = studyOf(dt.tot);
      if (key !== Hebcal.todayKey() && now < avg * 0.8) out.push('הלימוד המסומן היום (' + fmt(now) + ') נמוך מהממוצע של הימים הקודמים (' + fmt(avg) + ')');
    }
    // זמן לא מסומן בתוך שעות הסדרים
    try {
      (Model.sederIdsOn(key) || []).forEach(function (id) {
        var d = Model.defFor(id, key), s = toMin(d.start), e = toMin(d.end); if (s == null || e == null) return;
        var free = 0; slotRange().forEach(function (m) { if (m >= s && m < e && !slotCat(key, m, dt.auto)) free += st; });
        if (free >= 60 && key < Hebcal.todayKey()) out.push('בשעות ' + sederLabel(id) + ' נשארו ' + fmt(free) + ' לא מסומנות ולא רשומות');
      });
    } catch (e) {}
    return out;
  }
  function weekCard(week) {
    var max = 0, data = week.map(function (k) { var t = dayTotals(k).tot, s = 0; Object.keys(t).forEach(function (x) { s += t[x]; }); if (s > max) max = s; return { k: k, t: t }; });
    max = Math.max(max, 60);
    var W = 560, H = 170, bw = 48, gap = (W - 20 - bw * 7) / 6;
    var svg = '<svg viewBox="0 0 ' + W + ' ' + (H + 30) + '" class="kl-chart" role="img" aria-label="השבוע לפי קטגוריות">';
    data.forEach(function (d, i) {
      var x = W - 10 - bw - i * (bw + gap), y = H;
      conf.cats.forEach(function (c) {
        var v = d.t[c.id]; if (!v) return; var hh = v / max * (H - 10); y -= hh;
        svg += '<rect x="' + x + '" y="' + y.toFixed(1) + '" width="' + bw + '" height="' + hh.toFixed(1) + '" rx="3" fill="' + esc(c.color) + '"><title>' + esc(c.name + ' ' + fmt(v)) + '</title></rect>';
      });
      var sv = studyOf(d.t);
      svg += '<text x="' + (x + bw / 2) + '" y="' + (H + 14) + '" text-anchor="middle" class="kl-ax">' + DOW_S[Hebcal.weekday(d.k)] + '</text>' +
        '<text x="' + (x + bw / 2) + '" y="' + (H + 27) + '" text-anchor="middle" class="kl-ax kl-ax-s">' + (sv ? fmt(sv) : '') + '</text>';
    });
    return '<div class="card"><h3 class="card-title">השבוע — כמה זמן לכל דבר</h3>' + svg + '</svg><p class="muted">מתחת לכל יום: שעות הלימוד המסומנות.</p></div>';
  }

  // ------------------------------------------------------------ flex sedarim
  function flexToday(key) { var w = Hebcal.weekday(key); return conf.flex.filter(function (f) { return !f.days || !f.days.length || f.days.indexOf(w) >= 0; }); }
  function flexCard(key) {
    var list = flexToday(key); if (!list.length) return '';
    var fx = (store['k:fx:' + key.slice(0, 7)] || {})[key] || {};
    return '<div class="card"><h3 class="card-title">סדרים גמישים</h3>' + list.map(function (f) {
      var rec = fx[f.id] || {}, m = flexOf(rec), ok = !f.min || m >= f.min, over = f.max && m > f.max;
      var h = '<div class="kl-flex"><b>' + esc(f.name) + '</b> <span class="muted">' + (f.from && f.to ? 'בין <span class="ltr">' + esc(f.from) + '–' + esc(f.to) + '</span>' : 'בכל שעה') +
        (f.min ? ' · לפחות ' + fmt(f.min) : '') + (f.max ? ' · עד ' + fmt(f.max) : '') + '</span>' +
        ' · <span class="kl-flex-st' + (ok ? ' is-ok' : '') + '">היום: ' + fmt(over ? f.max : m) + (over ? ' (נספר עד ' + fmt(f.max) + ')' : '') + (ok ? ' ✓' : '') + '</span><div class="field-row">';
      if (f.mode === 'amount') h += '<label>כמה שעות למדתי</label><input type="text" class="kl-hm" id="kl-fa-' + esc(f.id) + '" value="' + (rec.m ? fmt(rec.m) : '') + '" placeholder="1:45"><button type="button" class="btn is-small is-primary" data-kflexamt="' + esc(f.id) + '">שמירה</button>';
      else {
        (rec.list || []).forEach(function (x, i) { h += '<span class="kl-pill ltr">' + esc(x.s) + '–' + esc(x.e) + ' <button type="button" class="link-btn" data-kflexdel="' + esc(f.id) + ':' + i + '">✕</button></span>'; });
        h += '<input type="time" id="kl-fs-' + esc(f.id) + '"><span>עד</span><input type="time" id="kl-fe-' + esc(f.id) + '"><button type="button" class="btn is-small" data-kflexadd="' + esc(f.id) + '">הוספה</button>' +
          '<button type="button" class="btn is-small is-primary" data-kflexnow="' + esc(f.id) + '">' + (rec.open ? '⏹ יצאתי (' + esc(rec.open) + ')' : '▶ נכנסתי עכשיו') + '</button>';
      }
      return h + '</div></div>';
    }).join('') + '</div>';
  }
  function parseHM(s) { s = String(s || '').trim(); if (!s) return 0; var m = s.match(/^(\d{1,2})(?::|\.)(\d{1,2})$/); if (m) return (+m[1]) * 60 + (+m[2]); if (/^\d+$/.test(s)) return (+s) * 60; return null; }
  async function flexEdit(fid, fn) {
    var key = hDay || Hebcal.todayKey(), ym = key.slice(0, 7); await loadM('k:fx:', ym);
    var m = store['k:fx:' + ym]; m[key] = m[key] || {}; m[key][fid] = m[key][fid] || {};
    fn(m[key][fid]);
    if (!m[key][fid].m && !(m[key][fid].list || []).length && !m[key][fid].open) delete m[key][fid];
    if (!Object.keys(m[key]).length) delete m[key];
    await saveM('k:fx:', ym);
  }

  // ------------------------------------------------------------------ tasks
  function tasksFor(key) {
    var w = Hebcal.weekday(key);
    return conf.tasks.filter(function (t) { return t.date ? t.date === key : (!t.days || !t.days.length || t.days.indexOf(w) >= 0); });
  }
  function taskDone(key, id) { return !!(((store['k:td:' + key.slice(0, 7)] || {})[key] || {})[id]); }
  function tasksCard(key) {
    var list = tasksFor(key);
    var h = '<div class="card"><h3 class="card-title">מה צריך ללמוד היום <button type="button" class="link-btn" data-kgo="settings:tasks">עריכה</button></h3>';
    if (!list.length) return h + '<p class="muted">אין משימות. אפשר להגדיר חומר קבוע ליום או לסדר (למשל ״דף יומי בסדר ג׳״) — עם תזכורת וקישור לחומר.</p></div>';
    return h + list.map(function (t) {
      var d = taskDone(key, t.id);
      return '<label class="kl-task' + (d ? ' is-done' : '') + '"><input type="checkbox" data-ktask="' + esc(t.id) + '"' + (d ? ' checked' : '') + '><span>' + esc(t.title) +
        (t.seder ? ' <span class="muted">· ' + esc(sederLabel(t.seder)) + '</span>' : '') + (t.time ? ' <span class="muted ltr">· ' + esc(t.time) + '</span>' : '') + '</span>' +
        (t.link ? '<button type="button" class="btn is-small" data-kopen="' + esc(t.link) + '">פתיחה</button>' : '') + '</label>';
    }).join('') + '</div>';
  }

  // ------------------------------------------------------------- notes/links
  function notesCard() {
    var today = Hebcal.todayKey();
    var h = '<div class="card"><h3 class="card-title">חומר לסיכום ומסמכים <button type="button" class="link-btn" data-kgo="settings:notes">עריכה</button></h3>';
    if (!conf.notes.length) return h + '<p class="muted">קישורים לקבצי Word שבהם סיכמתם, לספרים באוצריא, ותזכורת על חומר שעוד צריך לסכם.</p></div>';
    return h + conf.notes.map(function (n, i) {
      var due = n.due && !n.done && n.due <= today;
      return '<div class="kl-note' + (n.done ? ' is-done' : '') + (due ? ' is-due' : '') + '"><input type="checkbox" data-knotedone="' + i + '"' + (n.done ? ' checked' : '') + ' title="סוכם"><span>' + esc(n.title) +
        (n.due ? ' <span class="muted">· לסכם עד ' + esc(heb(n.due)) + '</span>' : '') + '</span>' +
        (n.target ? '<button type="button" class="btn is-small" data-kopen="' + esc(n.target) + '">' + (/\.(docx?|rtf|odt|pdf|txt)$/i.test(n.target) ? 'פתיחת הקובץ' : 'פתיחה') + '</button>' : '') + '</div>';
    }).join('') + '</div>';
  }
  /** פתיחת יעד: כתובת, קובץ במחשב או ספר/מקור באוצריא. */
  async function openTarget(t) {
    t = String(t || '').trim(); if (!t) return;
    if (/^https?:\/\//i.test(t)) return openUrl(t);
    if (/^[a-z]:[\\/]|^\\\\|^\//i.test(t) || /\.(docx?|rtf|odt|pdf|txt|xlsx?)$/i.test(t)) {
      var u = 'file:///' + t.replace(/\\/g, '/').replace(/^\/+/, '');
      try {
        var r = await Otzaria.call('app.openUrl', { url: u });
        if (r && r.success !== false) return;
      } catch (e) {}
      try { await navigator.clipboard.writeText(t); toast('לא ניתן לפתוח קובץ ישירות מהתוסף — הנתיב הועתק; הדביקו אותו בסייר הקבצים'); } catch (e) { toast('נתיב הקובץ: ' + t); }
      return;
    }
    if (window.SDX && SDX.openMaterial) return SDX.openMaterial(t);
  }

  // -------------------------------------------------- track (kollel formats)
  async function monthKeys(key) {
    var kind = S().calendarKind || 'hebrew', m = Hebcal.monthOf(kind, key);
    return Hebcal.monthDays(kind, m.year, m.month);
  }
  function musarDone(key) {
    var mk = window.SDX && SDX.marksOf ? SDX.marksOf(key) : {};
    return Object.keys(mk).some(function (k) { return /musar|מוסר/.test(k); });
  }
  async function trackCard(key) {
    var t = conf.track; if (t.kind === 'none') return '';
    var keys = await monthKeys(key);
    try { await Model.loadRange(keys); } catch (e) {}
    if (window.SDX && SDX.loadDays) await SDX.loadDays(keys);
    await loadDays(keys);
    var done = 0, musar = 0, dayAbs = 0, today = Hebcal.todayKey();
    keys.forEach(function (k) {
      if (k > today) return;
      var m = window.SDX && SDX.dayMinutes ? SDX.dayMinutes(k) : 0; done += m;
      if (musarDone(k)) musar++;
      var w = Hebcal.weekday(k);
      if (t.kind === 'chavura' && w < 5 && m < (t.hours * 60 - t.absentAfter * 60) && k < today) dayAbs++;
    });
    var target = t.monthTarget * 60, pct = Math.min(100, Math.round(done / Math.max(1, target) * 100));
    var title = t.kind === 'chavura' ? 'מסלול ' + t.hours + ' שעות (חבורת מקבלי עול תורה)' : 'יעד חודשי';
    var h = '<div class="card"><h3 class="card-title">' + esc(title) + ' — ' + esc(Hebcal.monthLabel(S().calendarKind || 'hebrew', Hebcal.monthOf(S().calendarKind || 'hebrew', key).year, Hebcal.monthOf(S().calendarKind || 'hebrew', key).month)) + '</h3>' +
      '<div class="kl-prog"><span style="width:' + pct + '%"></span></div>' +
      '<p>נלמדו <b class="ltr">' + fmt(done) + '</b> מתוך <b class="ltr">' + fmt(target) + '</b> (' + pct + '%) · נשאר <b class="ltr">' + fmt(Math.max(0, target - done)) + '</b></p>';
    if (t.kind === 'chavura') h += '<p>ימים עם מוסר מסומן: <b>' + musar + '</b> (נדרש ' + t.musarMin + ' דקות ביום) · ימי חול שבהם חסרו ' + t.absentAfter + ' שעות ויותר (נחשב חיסור יום): <b>' + dayAbs + '</b></p>';
    h += '<div class="field-row"><button type="button" class="btn is-small" data-kexport="chavura">טבלה חודשית (Excel)</button>' +
      (t.reportUrl || t.kind === 'chavura' ? '<button type="button" class="btn is-small is-primary" data-kurl="' + esc(t.reportUrl || CHAVURA_REPORT_URL) + '">לדיווח השעות באתר הכולל ↗</button>' : '') + '</div></div>';
    return h;
  }
  async function econCard(key) {
    var e = conf.econ, keys = await monthKeys(key), today = Hebcal.todayKey(), mins = 0, full = 0, late = 0, abs = 0;
    try { await Model.loadRange(keys); } catch (x) {}
    keys.forEach(function (k) {
      if (k > today || (e.from && k < e.from)) return;
      mins += window.SDX && SDX.dayMinutes ? SDX.dayMinutes(k) : 0;
      (Model.sederIdsOn(k) || []).forEach(function (id) {
        var rec = Model.sederRecord(k, id); if (!rec) return;
        if (rec.absent) { abs++; return; }
        if (!rec.events || !rec.events.length) return;
        try { var ev = Calc.evaluate(Model.defFor(id, k), rec, k === today ? nowMin() : 1440); if (ev.isLate) late++; else if (!ev.earlyLeaveMinutes && !ev.outsideMinutes) full++; } catch (x) {}
      });
    });
    var sum = (+e.base || 0) + mins / 60 * (+e.perHour || 0) + full * (+e.perSeder || 0) - late * (+e.lateFine || 0) - abs * (+e.absentFine || 0);
    function row(a, b) { return '<dt>' + a + '</dt><dd class="ltr">' + b + '</dd>'; }
    return '<div class="card"><h3 class="card-title">חשבון כספי משוער לחודש</h3><dl class="kv">' +
      (e.base ? row('מלגת בסיס', (+e.base).toFixed(0) + ' ₪') : '') +
      (e.perHour ? row('שעות לימוד × ' + e.perHour + ' ₪', fmt(mins) + ' → ' + (mins / 60 * e.perHour).toFixed(0) + ' ₪') : '') +
      (e.perSeder ? row('סדרים מלאים × ' + e.perSeder + ' ₪', full + ' → ' + (full * e.perSeder).toFixed(0) + ' ₪') : '') +
      (e.lateFine ? row('קנס איחור × ' + e.lateFine + ' ₪', late + ' → −' + (late * e.lateFine).toFixed(0) + ' ₪') : '') +
      (e.absentFine ? row('קנס חיסור × ' + e.absentFine + ' ₪', abs + ' → −' + (abs * e.absentFine).toFixed(0) + ' ₪') : '') +
      row('<b>סך הכל משוער</b>', '<b>' + sum.toFixed(0) + ' ₪</b>') + '</dl>' +
      (e.payDay ? '<p class="muted">מועד התשלום בדרך כלל: ' + esc(e.payDay) + '</p>' : '') +
      '<p class="muted">הערכה בלבד, לפי הכללים שהוזנו בהגדרות. הכולל קובע.</p></div>';
  }
  function relatedCard() {
    return '<div class="card kl-related"><h3 class="card-title">תוספים קשורים</h3><div class="kl-rel">' + RELATED.map(function (r) {
      return '<button type="button" class="kl-chip" data-krel="' + esc(r.id) + '" title="' + esc(r.what) + '">' + esc(r.name) + '</button>';
    }).join('') + '</div><p class="muted">לחיצה פותחת את התוסף אם הוא מותקן, ואם לא — את דף החנות שלו.</p></div>';
  }
  async function openRelated(id) {
    var r = RELATED.filter(function (x) { return x.id === id; })[0]; if (!r) return;
    if (!window.SD_STANDALONE) {
      try { var res = await Otzaria.call('plugin.openOther', { pluginId: r.id, param: { from: 'kollel' } }); if (res && res.success !== false) return; } catch (e) {}
    }
    storePage(r.store);
  }

  // ------------------------------------------------------------ kollelim
  // 0.0.4 (#114): ״מסגרות״ — כל כולל / חבורה / סדר ג׳ / שישי־שבת כמסגרת: פרטים, מקום ישיבה, הסדרים השייכים לה,
  // כללי תשלום ומבחנים — וחישוב חודשי לכל מסגרת לחוד ולכולן יחד.
  async function frameCalc(k, key) {
    var keys = await monthKeys(key), today = Hebcal.todayKey(), r = { mins: 0, full: 0, late: 0, abs: 0, days: 0, flex: 0 };
    try { await Model.loadRange(keys); } catch (x) {}
    var sed = k.sedarim || [], fl = k.flex || [];
    for (var i = 0; i < keys.length; i++) {
      var d = keys[i]; if (d > today) continue;
      if (fl.length) { try { await loadM('k:fx:', d.slice(0, 7)); } catch (x) {} }
      var any = false;
      (Model.sederIdsOn(d) || []).forEach(function (id) {
        if (sed.indexOf(String(id)) < 0) return;
        var rec = Model.sederRecord(d, id); if (!rec) return;
        if (rec.absent) { r.abs++; return; }
        if (!rec.events || !rec.events.length) return;
        try {
          var ev = Calc.evaluate(Model.defFor(id, d), rec, d === today ? nowMin() : 1440);
          r.mins += ev.studyMinutes || 0; any = true;
          if (ev.isLate) r.late++; else if (!ev.earlyLeaveMinutes && !ev.outsideMinutes) r.full++;
        } catch (x) {}
      });
      var fx = (store['k:fx:' + d.slice(0, 7)] || {})[d] || {};
      fl.forEach(function (fid) { var m = flexOf(fx[fid]); if (m) { r.flex += m; any = true; } });
      if (any) r.days++;
    }
    var ym = key.slice(0, 7), tests = +((k.tests || {})[ym]) || 0, hrs = (r.mins + r.flex) / 60;
    r.tests = tests;
    r.money = (+k.base || 0) + hrs * (+k.perHour || 0) + r.full * (+k.perSeder || 0) - r.late * (+k.lateFine || 0) - r.abs * (+k.absentFine || 0) + tests * (+k.testPay || 0);
    return r;
  }
  function calcRows(r, k) {
    function row(a, b) { return '<dt>' + a + '</dt><dd class="ltr">' + b + '</dd>'; }
    return row('זמן לימוד בסדרים', fmt(r.mins)) + (r.flex ? row('סדרים גמישים', fmt(r.flex)) : '') + row('סך הכול', '<b>' + fmt(r.mins + r.flex) + '</b>') +
      row('ימי לימוד', r.days) + row('סדרים מלאים', r.full) + row('איחורים', r.late) + row('חיסורים', r.abs) + row('מבחנים', r.tests) +
      ((k ? (k.base || k.perHour || k.perSeder || k.testPay || k.lateFine || k.absentFine) : r.money) ? row('<b>תשלום משוער</b>', '<b>' + Math.round(r.money) + ' ₪</b>') : '');
  }
  async function renderKollelim(view) {
    var list = (await sget('k:kollelim')) || [], key = Hebcal.todayKey(), ym = key.slice(0, 7);
    var kind = S().calendarKind || 'hebrew', mo = Hebcal.monthOf(kind, key), mlabel = Hebcal.monthLabel(kind, mo.year, mo.month);
    var h = '<div class="kl-page"><h2 class="sdx-h">🏛 מסגרות</h2><p class="muted">כל מסגרת שבה אתם לומדים — כולל, חבורה, סדר ג׳, שישי־שבת. לכל מסגרת: הפרטים, מקום הישיבה, הסדרים השייכים לה, כללי התשלום והמבחנים — ומתחת חישוב לחודש ' + esc(mlabel) + '. הכול נשמר אצלכם בלבד; החישוב הערכה, המסגרת קובעת.</p>';
    var tot = { mins: 0, flex: 0, full: 0, late: 0, abs: 0, days: 0, tests: 0, money: 0 }, cards = '';
    for (var i = 0; i < list.length; i++) {
      var k = list[i], r = await frameCalc(k, key);
      Object.keys(tot).forEach(function (x) { tot[x] += r[x] || 0; });
      var sedN = (k.sedarim || []).map(sederLabel).concat((k.flex || []).map(flexName));
      cards += '<div class="card kl-kollel"><h3 class="card-title">' + esc(k.name || 'מסגרת') + '</h3><dl class="kv">' +
        kv('סוג המסגרת', k.frame) + kv('ראש המסגרת', k.head) + kv('מיקום', [k.city, k.street, k.shul].filter(Boolean).join(', ')) + kv('מקום ישיבה', k.seat) +
        kv('הסדרים במסגרת', sedN.join(' · ')) + kv('שעות', k.hours) + kv('תשלום (תנאים)', k.pay) + kv('יצירת קשר', k.contact) +
        kv('לומדים עכשיו', k.now) + kv('סדר קבוע', k.fixed) + kv('התכנון הבא', k.next) + kv('הערות', k.notes) + '</dl>' +
        '<h4 class="kl-fcalc">חישוב — ' + esc(mlabel) + '</h4><dl class="kv">' + calcRows(r, k) + '</dl>' +
        '<div class="field-row"><label>מבחנים החודש</label><input type="number" min="0" max="99" class="kl-hm" data-ktests="' + i + '" value="' + (((k.tests || {})[ym]) || 0) + '"></div>' +
        '<div class="field-row"><button type="button" class="btn is-small" data-kkol="edit:' + i + '">עריכה</button><button type="button" class="btn is-small" data-kkol="share:' + i + '">שיתוף לעדכון בגרסה הבאה</button>' +
        '<button type="button" class="btn is-small is-danger" data-kkol="del:' + i + '">מחיקה</button></div></div>';
    }
    if (list.length > 1) h += '<div class="card kl-ftotal"><h3 class="card-title">סיכום כולל — כל המסגרות, ' + esc(mlabel) + '</h3><dl class="kv">' + calcRows(tot, null) + '</dl></div>';
    if (!list.length) h += '<p class="hint">עדיין אין מסגרות. הוסיפו את הכולל או החבורה שלכם.</p>';
    h += cards + '<button type="button" class="btn is-primary" data-kkol="new:-1">+ הוספת מסגרת</button>' + footer() + '</div>';
    view.innerHTML = h;
  }
  function kv(a, b) { return b ? '<dt>' + esc(a) + '</dt><dd>' + esc(b) + '</dd>' : ''; }
  var KFIELDS = [['name', 'שם המסגרת (כולל, חבורה…)'], ['frame', 'סוג (יום שלם, חצי יום, סדר ג׳, שישי, שבת, מוצ״ש, ערב שבת…)'], ['head', 'ראש המסגרת'], ['city', 'עיר'], ['street', 'שכונה / רחוב'], ['shul', 'בית הכנסת / בית המדרש'], ['seat', 'מקום ישיבה (שולחן, מקום)'],
    ['pay', 'תשלום (מלגה, תנאים)'], ['hours', 'שעות'], ['contact', 'יצירת קשר עם ההנהלה'], ['now', 'מה לומדים עכשיו (מסכת, סוגיא)'], ['fixed', 'יש סדר קבוע? מה?'], ['next', 'התכנון הבא'], ['notes', 'הערות']];
  var KNUM = [['base', 'מלגת בסיס לחודש (₪)'], ['perHour', 'לשעת לימוד (₪)'], ['perSeder', 'לסדר מלא (₪)'], ['lateFine', 'קנס איחור (₪)'], ['absentFine', 'קנס חיסור (₪)'], ['testPay', 'למבחן (₪)']];
  async function kollelAction(act, i) {
    var list = (await sget('k:kollelim')) || [];
    if (act === 'del') { list.splice(i, 1); await sset('k:kollelim', list); return renderX('kollelim'); }
    if (act === 'share') return shareKollel(list[i]);
    var k = act === 'edit' ? list[i] : {};
    var sids = []; try { sids = Model.sederIds() || []; } catch (x) {}
    dialog(act === 'edit' ? 'עריכת מסגרת' : 'מסגרת חדשה', KFIELDS.map(function (f) {
      return '<div class="field-row kl-fr"><label>' + esc(f[1]) + '</label><input type="text" data-kf="' + f[0] + '" value="' + esc(k[f[0]] || '') + '" maxlength="200"></div>';
    }).join('') +
      '<div class="field-row kl-fr"><label>הסדרים השייכים למסגרת</label><span class="kl-days">' +
      sids.map(function (id) { return '<label><input type="checkbox" data-kfs="' + esc(id) + '"' + ((k.sedarim || []).indexOf(String(id)) >= 0 ? ' checked' : '') + '>' + esc(sederLabel(id)) + '</label>'; }).join('') +
      conf.flex.map(function (f) { return '<label><input type="checkbox" data-kff="' + esc(f.id) + '"' + ((k.flex || []).indexOf(f.id) >= 0 ? ' checked' : '') + '>' + esc(f.name) + '</label>'; }).join('') + '</span></div>' +
      '<h4>כללי תשלום (לחישוב — לא חובה)</h4>' + KNUM.map(function (f) {
        return '<div class="field-row kl-fr"><label>' + esc(f[1]) + '</label><input type="number" min="0" step="any" data-kn="' + f[0] + '" value="' + esc(k[f[0]] || '') + '"></div>';
      }).join(''), [['ביטול', null], ['שמירה', 'ok']], null, async function (box) {
      var o = {}; KFIELDS.forEach(function (f) { o[f[0]] = box.querySelector('[data-kf="' + f[0] + '"]').value.trim(); });
      KNUM.forEach(function (f) { var v = parseFloat(box.querySelector('[data-kn="' + f[0] + '"]').value); if (v) o[f[0]] = v; });
      o.sedarim = [].map.call(box.querySelectorAll('[data-kfs]:checked'), function (c) { return c.dataset.kfs; });
      o.flex = [].map.call(box.querySelectorAll('[data-kff]:checked'), function (c) { return c.dataset.kff; });
      o.tests = k.tests || {};
      if (!o.name) { toast('נא למלא שם', 'error'); return false; }
      if (act === 'edit') list[i] = o; else list.push(o);
      await sset('k:kollelim', list); renderX('kollelim');
    });
  }
  async function shareKollel(k) {
    if (!k) return;
    var text = 'פרטי כולל לעדכון ברשימה המשותפת (תוסף אברך ' + VERSION + '):\n' + KFIELDS.map(function (f) { return f[1].replace(/ \(.*$/, '') + ': ' + (k[f[0]] || ''); }).join('\n');
    var sent = false;
    if (false) {   // 0.0.5: לא דרך אוצריא עד שהתוסף בחנות
      try { var r = await Otzaria.call('feedback.report', { details: text, reportType: 'suggestion' }); var v = unwrap(r); sent = v === 'sent' || v === 'queued'; } catch (e) {}
    }
    if (sent) { toast('נשלח — תודה!', 'success'); return; }
    openUrl(REPO + '/issues/new?title=' + encodeURIComponent('אברך — פרטי כולל: ' + (k.name || '')) + '&body=' + encodeURIComponent(text + '\n\n(נא לא לכתוב כאן פרטים אישיים — הדף ציבורי)'));
  }

  // ------------------------------------------------------------ me / emergency
  var MEFIELDS = [['name', 'שם'], ['idno', 'ת.ז. (נשמר רק במחשב הזה)'], ['kollel', 'כולל / ישיבה'], ['place', 'מקום הישיבה (קומה, אגף, עזרה)'], ['bench', 'מספר ספסל / מקום'],
    ['address', 'כתובת המקום'], ['phoneHere', 'טלפון במקום הלימוד / הנהלה'], ['phoneMe', 'הטלפון שלי'], ['emerg1', 'טלפון לחירום 1 (שם ומספר)'], ['emerg2', 'טלפון לחירום 2 (שם ומספר)'], ['resp', 'אחראי / גבאי (שם וטלפון)'], ['note', 'הערה (למשל: בימי שישי לומדים ב…)']];
  async function renderMe(view) {
    var me = (await sget('k:me')) || {};
    var h = '<div class="kl-page"><h2 class="sdx-h">🪪 פרטים אישיים ודף ״היכן אני לומד״</h2><p class="muted">נשמר רק במחשב הזה (לא נשלח לשום מקום). מזה מודפס דף מעוצב לתלייה בבית — כדי שבמקרה חירום ידעו היכן אתם ולמי להתקשר.</p><div class="card">' +
      MEFIELDS.map(function (f) { return '<div class="field-row kl-fr"><label>' + esc(f[1]) + '</label><input type="text" data-kme="' + f[0] + '" value="' + esc(me[f[0]] || '') + '" maxlength="200"></div>'; }).join('') +
      '<div class="field-row"><button type="button" class="btn is-primary" data-kmesave="1">שמירה</button><button type="button" class="btn" data-kmeprint="1">הדפסה / PDF</button><button type="button" class="btn" data-kmehtml="1">הורדה כקובץ</button></div></div>' + footer() + '</div>';
    view.innerHTML = h;
  }
  function sederTable() {
    var key = Hebcal.todayKey(), rows = [];
    try {
      Model.sederIds().forEach(function (id) {
        var days = []; for (var w = 0; w < 7; w++) { var k = addDays(key, w - Hebcal.weekday(key)); if ((Model.sederIdsOn(k) || []).indexOf(id) >= 0) days.push(DOW_S[w]); }
        var d = Model.defFor(id, key); rows.push([sederLabel(id), (d.start || '') + '–' + (d.end || ''), days.join(' ')]);
      });
    } catch (e) {}
    conf.flex.forEach(function (f) { rows.push([f.name, f.from && f.to ? f.from + '–' + f.to : 'גמיש', (f.days || []).map(function (w) { return DOW_S[w]; }).join(' ') || 'כל יום']); });
    return rows;
  }
  function meSheet(me) {
    var rows = sederTable();
    return '<div class="kl-sheet"><div class="kl-sheet-head">' + logoSvg(64) + '<div><h1>היכן אני לומד</h1><div class="kl-sheet-name">' + esc(me.name || '') + '</div></div></div>' +
      '<table class="kl-sheet-t"><tbody>' +
      [['כולל / ישיבה', me.kollel], ['כתובת', me.address], ['מקום הישיבה', [me.place, me.bench ? 'ספסל ' + me.bench : ''].filter(Boolean).join(' · ')], ['טלפון במקום', me.phoneHere], ['הטלפון שלי', me.phoneMe], ['אחראי / גבאי', me.resp]]
        .filter(function (r) { return r[1]; }).map(function (r) { return '<tr><th>' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table>' +
      (rows.length ? '<h2>זמני הלימוד</h2><table class="kl-sheet-t"><thead><tr><th>סדר</th><th>שעות</th><th>ימים</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td class="ltr">' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td></tr>'; }).join('') + '</tbody></table>' : '') +
      ((me.emerg1 || me.emerg2) ? '<div class="kl-sheet-emerg"><h2>בשעת חירום</h2>' + [me.emerg1, me.emerg2].filter(Boolean).map(function (x) { return '<div>☎ ' + esc(x) + '</div>'; }).join('') + '</div>' : '') +
      (me.note ? '<p>' + esc(me.note) + '</p>' : '') +
      '<div class="kl-sheet-foot">הופק בתוסף ״אברך״ · ' + esc(dayName(Hebcal.todayKey())) + '</div></div>';
  }
  async function meAction(kind) {
    var me = (await sget('k:me')) || {};
    if (kind === 'save' || kind === 'print' || kind === 'html') {
      document.querySelectorAll('[data-kme]').forEach(function (i) { me[i.dataset.kme] = i.value.trim(); });
      await sset('k:me', me);
    }
    if (kind === 'save') return toast('נשמר', 'success');
    var html = meSheet(me);
    if (kind === 'print') {
      var p = document.createElement('div'); p.className = 'kl-print'; p.innerHTML = html; document.body.appendChild(p);
      document.body.classList.add('kl-printing');
      setTimeout(function () { try { window.print(); } catch (e) {} setTimeout(function () { document.body.classList.remove('kl-printing'); p.remove(); }, 500); }, 50);
      return;
    }
    var css = document.getElementById('kl-sheet-css'); css = css ? css.textContent : '';
    var doc = '<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>היכן אני לומד</title><style>' + SHEET_CSS + '</style></head><bo' + 'dy>' + html + '</bo' + 'dy></html>';
    Exporter.downloadText(cleanFile('היכן אני לומד - ' + (me.name || '') + '.html'), doc, 'text/html');
  }
  var SHEET_CSS = 'body{font-family:David,"Frank Ruehl",serif;margin:2em;color:#222}.kl-sheet{max-width:720px;margin:auto;border:3px double #7a5c2e;border-radius:14px;padding:1.6em 2em}' +
    '.kl-sheet-head{display:flex;gap:1em;align-items:center;border-bottom:2px solid #7a5c2e;padding-bottom:.6em}.kl-sheet h1{margin:0;font-size:2.2em;color:#3e2f17}.kl-sheet-name{font-size:1.4em}' +
    '.kl-sheet-t{width:100%;border-collapse:collapse;margin:1em 0;font-size:1.15em}.kl-sheet-t th,.kl-sheet-t td{border:1px solid #bba57d;padding:.35em .6em;text-align:right}.kl-sheet-t th{background:#f4ecd9;width:35%}' +
    '.kl-sheet-emerg{border:2px solid #a33;border-radius:10px;padding:.6em 1em;font-size:1.4em}.kl-sheet-emerg h2{margin:.1em 0;color:#a33}.kl-sheet-foot{margin-top:1.2em;font-size:.8em;color:#777;text-align:center}.ltr{direction:ltr;unicode-bidi:isolate}';

  // ------------------------------------------------------------- logo / splash
  // אברך 0.0.3: הסמל הרשמי של אוצריא (הספר הפתוח, כמו בשומר המסך) במקום ציור SVG
  var OTZ_LOGO = 'data:image/png;base64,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';
  // 0.0.5: אברך יושב ליד סטנדר, ועליו הספר הזהוב של אוצריא (כמו בשומר המסך)
  var AVRECH_LOGO = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB2aWV3Qm94PSIwIDAgMTIwIDEyMCI+CjxkZWZzPjxsaW5lYXJHcmFkaWVudCBpZD0idyIgeDE9IjAiIHgyPSIxIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiM4YTVhMmIiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM2YjQyMjAiLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz4KPGVsbGlwc2UgY3g9IjYwIiBjeT0iMTEzIiByeD0iNTAiIHJ5PSI0IiBmaWxsPSIjMDAwIiBvcGFjaXR5PSIuMTIiLz4KPCEtLSDXm9eZ16HXkCAtLT4KPHJlY3QgeD0iODAiIHk9IjY2IiB3aWR0aD0iNSIgaGVpZ2h0PSI0NCIgcng9IjEuNSIgZmlsbD0iIzVhM2ExYyIvPjxyZWN0IHg9IjU4IiB5PSI3NiIgd2lkdGg9IjMwIiBoZWlnaHQ9IjUiIHJ4PSIyIiBmaWxsPSIjNmI0MjIwIi8+PHJlY3QgeD0iNjAiIHk9IjgwIiB3aWR0aD0iNCIgaGVpZ2h0PSIzMCIgZmlsbD0iIzVhM2ExYyIvPgo8IS0tINeS15XXozog157XoteZ15wg16nXl9eV16gg15DXqNeV15ogLS0+CjxwYXRoIGQ9Ik02NCA0NiBRNzggNDQgODAgNTggTDg0IDc4IEw2MCA4MCBMNTYgNjAgUTU2IDQ4IDY0IDQ2WiIgZmlsbD0iIzFkMWQyMiIvPgo8cGF0aCBkPSJNNTggNzggTDg2IDc4IEw4NCA4NCBMNjAgODZaIiBmaWxsPSIjMWQxZDIyIi8+CjxwYXRoIGQ9Ik02MCA4NCBMNTQgMTA4IEw2MCAxMTAgTDY2IDg2WiIgZmlsbD0iIzE2MTYxYSIvPjxwYXRoIGQ9Ik02MCAxMDggTDUwIDExMCBMNTAgMTEzIEw2MSAxMTJaIiBmaWxsPSIjMDAwIi8+CjwhLS0g15bXqNeV16Ig15DXnCDXlNeh15jXoNeT16ggLS0+CjxwYXRoIGQ9Ik02NCA1MiBRNTQgNjAgNDYgNTggTDQ1IDYzIFE1NiA2NyA2OCA1OFoiIGZpbGw9IiMyNjI2MmMiLz48Y2lyY2xlIGN4PSI0NC41IiBjeT0iNjAuNSIgcj0iMyIgZmlsbD0iI2U5YzlhOCIvPgo8IS0tINem15XXldeQ16jXldefINec15HXnyAtLT4KPHBhdGggZD0iTTY2IDQ0IEw3MiA1MCBMNzYgNDRaIiBmaWxsPSIjZjRmNGY0Ii8+CjwhLS0g16jXkNepIC0tPgo8Y2lyY2xlIGN4PSI3MCIgY3k9IjM2IiByPSI4LjUiIGZpbGw9IiNlZmNmYWUiLz4KPCEtLSDXlten158g15XXpNeQ15QgLS0+CjxwYXRoIGQ9Ik02MyA0MCBRNjMgNTEgNzAgNTMgUTc3IDUxIDc3IDQwIFE3MyA0NSA3MCA0NSBRNjYgNDUgNjMgNDBaIiBmaWxsPSIjM2EyYTFlIi8+CjxwYXRoIGQ9Ik02My41IDM2IHEtMSA2IDAuNSA5IiBzdHJva2U9IiMzYTJhMWUiIHN0cm9rZS13aWR0aD0iMS42IiBmaWxsPSJub25lIi8+CjwhLS0g15vXldeR16Ig16nXl9eV16gg16jXl9eRINep15XXnNeZ15nXnSAtLT4KPGVsbGlwc2UgY3g9IjcwIiBjeT0iMjkiIHJ4PSIxNCIgcnk9IjMuMiIgZmlsbD0iIzBkMGQxMCIvPjxwYXRoIGQ9Ik02MS41IDI5IFE2MSAxOSA3MCAxOCBRNzkgMTkgNzguNSAyOVoiIGZpbGw9IiMwZDBkMTAiLz48cmVjdCB4PSI2MS42IiB5PSIyNiIgd2lkdGg9IjE2LjgiIGhlaWdodD0iMiIgZmlsbD0iIzJiMmIzMyIvPgo8IS0tINei15nXnyAtLT4KPGNpcmNsZSBjeD0iNjQuNiIgY3k9IjM0LjIiIHI9IjAuOTUiIGZpbGw9IiMyYTFkMTIiLz48cGF0aCBkPSJNNjIuNCAzNi42IGwtMS4zIDEuNCBsMS42IC4zIiBmaWxsPSIjZTJiOTk0Ii8+CjwhLS0g16HXmNeg15PXqCAtLT4KPHBhdGggZD0iTTE0IDU0IEw0OCA0NiBMNTAgNTIgTDE2IDYwWiIgZmlsbD0idXJsKCN3KSIvPjxyZWN0IHg9IjI5IiB5PSI1NiIgd2lkdGg9IjUiIGhlaWdodD0iNTAiIGZpbGw9IiM2YjQyMjAiLz48cmVjdCB4PSIxOCIgeT0iMTA0IiB3aWR0aD0iMjciIGhlaWdodD0iNSIgcng9IjIiIGZpbGw9IiM1YTNhMWMiLz4KPCEtLSDXlNeh16TXqCDXlNeW15TXldeRINep15wg15DXldem16jXmdeQINei15wg15TXodeY16DXk9eoIC0tPgo8aW1hZ2UgeD0iMTAiIHk9IjIyIiB3aWR0aD0iNDAiIGhlaWdodD0iMzQiIHByZXNlcnZlQXNwZWN0UmF0aW89InhNaWRZTWlkIG1lZXQiIHhsaW5rOmhyZWY9ImRhdGE6aW1hZ2UvcG5nO2Jhc2U2NCxpVkJPUncwS0dnb0FBQUFOU1VoRVVnQUFBRkFBQUFCVkNBWUFBQURlM0dNZUFBQW9ya2xFUVZSNFh1MThlWXhkMTNuZjc1eHoxN2ZNbXpmRG1TSEhRNUdpU1VVbUxSdUtJcXRCaW9SQkhDTkpYVFJGemFCQWc2SkJVUDlUSkdpS29rWFJBcUxRSXY4a0tJb1lYUUswZnhSRlVTQnMwU1JGVXpoSWF5VnBiYWV4a3RnS0tVZWhLRkdpdUEySHM3enRMbWNwdnUrY2U5OGJrckprUkVwU1FFZDhtcmZkZDgvOW5XLzVmY3U1QW4vT2hnUEVPMDFKZ0Q3K2NIdzRQaHdmamcvSGgrUEQ4ZUg0Y0h3NFBoei8zNDkzWlAxL21zTzViMzhlUXZ6NWlFcitUQUE4Qk5nTEYrZHpPSHY1M2VkejVkemhjTzc1aSszclB3dFEzMzNDNzlOb1FXc0FhOEJhT3plZlEvL21lNXZQYUhNTzR2WmwvN3dCTmdENnB3WG1lNXZ3bjJBd2NBdWd2WGpsbk9nZnV5bWVlUWE0ZkcxWG5EdDdEbGZmM09GNVJQa296T2ZrSTg3NEJyK25aMzBHN1BSanErN3lsY3M0ZDJyb0FXeEFKVUFYd1JTY25makFraEFmR0lBdGNDeHBGL0RTN20vSWJMZ3IwdDdSQU5hcWlOSjlmcTZTZ1pBN1l6K1hvNEM4UDMxb1huYWw0M0RiNDJwWGV3NjNic0tzZHAwdUIwN1BkZ0tvdHgyS29XTXdmeFBBMlFEbTh4ZmRCeVdSN3l1QWg5U1VnQ1AxN044VVYrKytKYU44UTBUcFVEUmd5V1FxeEVGUDdNVXpzUUpBeEtVQWh0Z2ZsMko1R1RpWTBPdkR3OWFwRy9TbWJuY1hXTzZsemk3bHp0VmpaNnVPSTFCTnRkOENXbzV2dStMVTBEMXpiZGVTUkw2QWkzaitlYnp2UUg3YkFQN0NUNTFPdDg0K05SaDArakhRT1hTRk9hYVloWGRTdmVSc1Vya3NqUng5eXd5c05mdWxLeUROc2JodkI3M1V5ZkpBaWlnVG82Z1NVdFVDNkVQTUtpSDQrZUhoVE14UzVrekpmM3Q1N0d4cXJkT3BvOGVOdXdjeXpxV3NZSlRTVWhaS2k2TFMvRHRTYVNHclJORGMwaVJ5WmFVRi9VV2VRMVphV0ZPN1YxNi9lZkNULy9CWFI5K3V0ZnEyQUx4NDhXeHlVaStmWDExYnVaQmw4VEVaSlE1Q09qZ25JQnlFY3haT09nZHBuTE8xRlpoQjRDQVc4a0FJdVd2aDlxeXg5N3VwMjh2aWJLS3lwSWhVVmlSR0Y0Tk1hM1E2UUtHRktMVjRZRzNnVE9UdG1LM2NaQUxZTEU0bUx1NElVYVZsTWMyS1diMmtiWHhFU0xzS1d3OEJzU3dnbDZ4enVWUXlVMExHZ0JhUUVMR0tJTlBNS1JsQlJVN0FPWGR2Vy8vR1d5OWYvN2QvOCtkL2ZmTHRnQmk5MXk5VHB2am5YcytQcjN5SCt3ZXkzUDJCdWhha3NVSktFVmFCWDBGSUNVa3FLUVNVRXBCU09FbnZTWVZJS0RpaHJOSFJaT2JzTFZ1VVYyczMvc05NaWxkR05yK1o2ZkorYk1SK044bDBPZEVpUzRHaUJETENUVGs3bW9uY3BtSlk2SEk0M3AwOUxvRlB4Z3JuQUgxYzJHb3RjZU5VR2d0ck5hd2x2SVZRTkNjTG5wZFNDa29vUkZHQ0pGWklNb2s0aVYyVWRzVEdWdmN2WFgzbHhzc0F2a1NDL2w1eGVjOEEwb2lqOGRIYURQc2tiVW9vVWN4cUJrMHEveEFzenphY095VG5DVmVHbUo4UW9Fb3AwWmNDZlNIRkUxR2MvSWlPczNxOFgxMmZxUGovSkNyK1N0a1JyL1VVYnR1cU50MU9iUGVtNkJXbDJad1drN1AxVEgrL2RQbzdoUzdXVEYyZ01wWVZ3TUhCR0VlclN0TWo3QmcwWGxCK09NaElRR3FKU0ZzVVpRRXhLdEh0ZDhXUnpSVjBCa3RDeGVManp1RkwvanJlMjNqdkFEckEvS1FUUmxzaGhZQzJGamV2N3dCeGhqaU5FVEdBelprOWVQU2FkWWFBVXhJcWtvZ2lpVGlDWU9rVUZrSVVVS3BNb2dpbjR5UStiWlBlWHl2cjhuOFhXZjVyYVJML2daQnFkVHplZjFiYjZrZGROVDVielNad0ZxaTFFNGFrekVsWU9HanRvR3NMclEyc05nUW1hV2FRUklLWGx4RGs2YXl4cUNxTjJXaUNyUk1iK0lFZk84SFNhWTFwTHNDditIc1kzeExBbi92N24rbCtwRmNkNy9ZNjYxLzhna2kySHR2N3VCRDFFcG02c25Jb2Fva2s3Y0hKQkVZcWtxNGdoZjc4M3VvN09HdGhhdzNIcWxXU1FlUHZKV21NTkl1UnBRcFJEQkhYRmVKcXR4L0gwUStOZGY5VFpkcjV6MjQ2L2dTcTZYY1YwLzNJV0NtcTBzSllnYXEyS0dZR1pWRkIxNFpFRGtJcUNCbUJ6QjA5OXlzM3g0UkJkQTdHR1JpcG9VMkpxcXo5Y1pBNGNmcjQyZGRmK3FjLytFZGZsdWJtOVh2N0wzLzVhOWQvK2d1L3ZmMnRjSHduWVJYLy9HZStlM001MXAvSmN2V1pMSTNQcUVoMW5iRjlYUmRINEpCYWtlTFdkb3lsclU4Z3pidEJoY242aGFVak1TSGdqSVkxTmF3dVlVMEZwd3QrRGxNQ3RvU3RaN0NhcEJEb2RCTmttVUNhQ0VRUjBGM3F1Mm82SWJzcEpsT1NLb25KcEVZeEtRRnlBR2tQa0FtY2lDRlVBcUV5L2lzamVwNUFLZzhrcWJFdjl2bkxKUUdvdGNiZW0zK0lJNTE5L05DUC95aXliZ2YzZDhiN1NacHVHeGZWMDBsMWMzOTM3N2ZlK09iVlgvbXJQL1VmdmlFRUc0YUh4aU1sOEdmL3pxZFd1cUs4a01UNHU5S2F4M1NoWVZRQXh6a2hwSUNLSXd6V2orSG82YWVSTDYxQUtUbVhlUzk2L2grcERFa2h2RG9Sb0xvcVVFMFBVSTUzVUU5Mm9HZDdzT1UreHRQN0dJMEs5UG9KK2oyRnFDaEVyUVZtcGNGNGJGRE9TaVNkRmNURFBtUzZoTGl6Z3FTN2lxUzdqQ1RyUXNVcHBGTGVkQVJ6NHMwSWpTQXIvTWVocm1za1pENE92Z0VWSmNUbTBWOWVYcElxVzRxU0ZLc2I2c25oWlBnY2hEcjlyMy9tMHhjQlhIdXZBSXFlSForTlJQVFhsWXdlY3lJU281bkZaRnBBd0dKNWtDTFBJemJNZVNkRHA5ZERwNy9FRTE4UVA1QUVra0ZuNkFoQWZ2alZkd1RrOEFpTVBRRmpES3BpaXVuOVc1anVYRWMxdW9QSjJJY2N0ZlVPNG1DL1FwU3RJRnRmUno3WVFyNzZHTEwrQ3VJa2dTSktRazZDR1FDQnhjYlhBOGovL0hQdlYveG5MSUZsZ2J5VHcwd2p5RGhEbFBid3BmLzIzNFZGaEY0L3gwZlBuY0hHMW9uZVk2ZFBmdnJOTTF1Lzd4eit4YU9pbVljazhNS0ZDekpTcjV5QXdEa1J4UmlOREc2OHRZL2R2UmtiL1hNZlcwTzNreUNLRmFKdWptNnZoNnpiNHd2eHBzK0RSUjZ5R1F5ZURZYWNVQXoyeWxoRGhoczY3NkxURzZEZU9JbkozbDFNdDYraXVQZE5IQnlNR0pqdTJwTkloNmZRM3ppTnZMZk0wazlVUkVVZVBENnQwY0grZW1IekV1aWRob3BqVm1mK2doQjh6a2hGNkhRN21CM1E3MlNRYVJlLzlXdS9oZW0wUUwrWDQrM1hQNDdQZmY1dlFUb2NXZGxZLzU0di9QUVAveXZnZjVRUFN1RWpWUGd5ZVlPZVZLSkRhamtaVDdDM04wTzJ2SWtzenhCbkdtVHFhUEpKSjBmVzZTRE5jbjd0OFNQd1N0eDkrVmQ1Z3Q3KzBMd2IreWlRREUraHUvNUo2THBpQ1RSYTgzT2RkWkIxZXVpdEhNVm9zQVk3ZWhzcTdhTjc5R1BvTEI5RmtxU0lndFI1OEJUYlhqMjlqOTAzZnh1RDVZNEhsR2xWeEErU05zUW5vZEl0ZmsyQUdtdWhoRUNXZDFESFpEOWpDQkdocy9ZWVVFaE10bC9IYTVldm9TNHJPSUVvenFLbEc5ZmpCRUQxb0hkK0NNQ2o0MG9vMlJIZWtnQnhIUEVGSFRuekxMcXBRbzVYSWRXWUo1NGtDVXRDRkJPTmlYaUJXZEowZ2YzWC95ZXdNb1NLNkNMSmtDdnZFRlVDZEZMRTBkTlFLdk1lMmxnWWswSHJtaDk1cDRPbHdSQzZPRUNVOVJERmRJNDBTQjJ0cnlmbXBMTDAxMDBLMUR0ZlE5SmQ1N2tvbWZpSElnY0RsR0xORTJueVRCVGFHUXRoTEpLVWJDYXB2dGVlOWNlZWdNdU80YTNmcjVERVUxaEwzcDA0THkzK3ppT2Q4U09kaUZDQ0hKK1RTb280ampGWVhjZmEwY2NRaXhuU1NZcEl6Sml5RURCME1TbzhDRUZqaWE1WVJGSEUzTXJKR050M1I4VDR2UVpGQnFZelFxK2FJazc3RUNRbEVUa1lpOGpFUEdsNmtDU0x3VENvT3hGd05iZDNKR1hCU2RCM3kyS0dnNE1aMUsxZElwaVVHRU92MzhYNjFqRWtuUjVxRzdQOVpkSWZqcU81MCtKNnpmRHFQaGdzSTFuWnd1ek9jY2p4TmJiNTlJbDhCdzlNNDlFQStuQUJFWjBrVmtoRmlxeVRROUZGMWhFaWVPQzhTV2tNTm9lVTdIRzExdDVPcFNtbWhjTTNYcnFPOVdNcnpQbkl3NkZ6Z0NOVmdTVHRoOStoWXdWVTVCME1PNXJneVJ1ZytIeU5zK0R2RTlCRW5EV200ekh1M3h0aGQyY0VVMnRNSnhYV2poN0JZTzBvOHBVZTNGUjRhZkxCcDU4em1SYWV1LzlMQU9hZExyTCtFanE5RG5SSllhZTNvWDR1ang0UEEzZ2FGRldROURFSWNld1F5eGdwaWJ1dEVWVXhFc1J3dE5JUHhEeWVxcEJqMEt4S2Nab0J0Y1BkWGFDenZnS0xESW5NVUtNUGE3MW5KQTVZSHJ3T1U5eG1ndTN0WmVCci9HSit3ZlBGU3VEU2s4aTY1TWtOTkdKVWNnTzYxaWlMQXZzSEI4aVdTR3lKQzJZTUFEa09YaGlLakVLV2xXSGpVeEZRQW1tZW85UHBJRXRqbERHUjY4QnBBd1B5VW53WXlBY0JGS3UzRTRmVHprU1J0SEVTcVRoeFNFemtWWkQrcGpFU21VSmJjaHJ6WDV2VEZaSWlpeWlKL1lSRWd1TlBmZ0pIeno3SHRxM1Q3V080ZGd3cTZYQmtvZzh1dyszL0FhUXJRNnpzaVcvN1FHTS9LY0lJVXFoaWFKU1lqQ1JrbktPN2ZBd25udjRzcHVNUml0a1V2YjBkRERzSHpPL1l2algwS2ZCUmZxUFJudURrNkhVVXhVeU42Rm9OcVRkZm4xZmoxU1B2UVFJSjRTLzhTQ1ZpMVVWQ0FHUXBoVmhzUk1sZVVOeEo0VmNXNVpnVmpadFpHRHhSVDFUVExFT1NaOGhVanMzSGp1UG9pVE5JOHc3eVRwOUJWRkdNdmR0dklKcjlNWmFYNk1ETU94cTZJTGF0Sk9FTm1QUTY4bHlQbkpVVXFNb3Bybjd6S3pqKzFBOGk3L2F4ZHZ3TVpwTVIyOFB1MGwxaytyb1A1K0FURFE5TXN4V3RoZ1o1WVNlNzdyTTJqWWxpSnV1c21KVkxBcUFDMkx5STlTZ2JLUHJQYllrNE1pck5jMGwyTDRvTWhDRnZKK0dFUkVaU2xRbVVXcy9admNkc1lRZ2tlWThwU1lVSS9RRjUxUlVrV1FkSm12RXFrekd2cG50UXRrTGFYV1lWOG1IWEhEU1NQckN0OVE5NnppQlNNa09YME5OYlBtMFdSY2c2RkU0cU5odkNscERUakIxZEc4TDViRUk3ejBaOXZTME1GN0JBdk9rOC9ycklIbXRrM1ZxOCtNS0xsT3c4bE5WdVZaalQ4WmN1aU4zTE44VHFjMzJiZHpzdTczZEZGQmNRWlRDMlVqRW9lUy9GL3VqQUcxbTJId0c3ZVlFUlNiNkVwTk5IcEEwNm5SaWRiZzl4bW51YVFXRmZVQ2VWNUVqelpYWStUVDZSSmE4QmphK0s3Rll3K2lGaHdRTHFKSitiSlVaazdLVWpGY09WSTFpVDhIR2tOVTI2aXloTk84SmMyemlaOGc0aGFtbWlHSlkrU29BWW9uL0ErZTg3RDd4dy9wQVVIcktCTDE3WkZ0Z0NzazVpdS8yK3pYdExVc1VqNzIxOWVoSXBxV0RQUXNqcE8zb25tbHVTOVJEbmZVU3pBbGtlTXdsbXlXTXU1bUMxaHRVT2dzaHgybU9QMmppTUJyQTJpcFZOS09hbGhlY2lEVHNOWncyYkF4RjdXa1dmMVZrR1hTU1VRL00wS0tEVnBnTVd0SVVBYkVKMzcwN0NmOHhwTlJ5Qlp5eUlVSEhaOWZsTnVPZmI2SkNUeDM2OGNGSDBqNDFFZDFDSk9PdXJwTnVYV1hjQUZhV0g3QWNSMjZRNzhLdyt6Q1RrTHcvcHNVZ3pxS1RMeHhNSkp1QTRJeHpVa0VmY2djeUhFREhadnhpU0h4UmhrSjFyMUpsRWpkUzJBVU93NU11c0ErMlU1NHVCV1BQdlIxNEs2YmZnV0V6WkJucnc1c2pObFlVZ2FJejNQT0hnUFhjSlhVNkZNMXIySGwrWGw2OXRDbHc2WFB4bkNhUTVYUHF4eStMczJWTmllR3RiQ3BuSU9PMktPT3NGaWZIdW0xUkFjZUR0MDBRVUpmbFZDMXhwZ1g0UXdCUUowSVZ3MkJXNEY5bFNDcVZvZEZlTzRwWC8rMlhjZW5XQ001OThpdVByZWRxcElSR04zakVNZk56a1lJVGYrODB2NC9Ibi9rYWdObk0rU3JaTGh1akhKdzdvQXIwTU5nN09qd1pDQVhCaU5uQlBIeTd6cDZhY29DN0dWTWlDZHBGTW45NFJ1SEZPNEFWcUJ2RE9wRlhoQ3hlb2pncGN1UUtvTERVeVRZMk0wc2l2ZkVpYmsvZVBZazRiMGZ1TE5LYVpWQ09OTEZGa2p3TDFJQWZBc1Z4SUw5R3hSRFB5L2pxKzhlVmZ4di82NVM5Q1Y1NGNrejNrMVFvNjUxTlNqc0dKRW9uaHNJK3RKNTlHWjNsei9wdUNWSkhzS0dXNkF3cE1WNW9jdndkczhmK3NzSFFjOFU5YmgzS0VEd3dvK0tqS0NhcnB2dFBGMkFFcG9oc2o4ZEtycFhqbStVMkFFbHlMQUpMOTIrbzlKZEs4RkNyT2hWQ3BJQ255b1E3WnA2Yk9FTEsrTFlQMzE5cGViTEFqRUJSZkJyVUxaUCtRR29WUWNPV2p6K0dFVFpHOCtudVlIT3pCVUZFb1pIUWErYVlocWVvbmZHeStldXd4blBqdXY4S0pVMDRvc0lvSGV0ZUExemc0RW5aZURMOGdMYVZwTWpZaHFpRXBZeUxmZUdJQTVYU002Y0UrcGhNS1JRY2lTcnZpbVdjbXdLV3p2cUltNEx3RXN2MjdLYWkxd2laU09ZZFVpVWhSVGF0SkFUV2kzYWJOMi94YVkwS0NtdkJMT293TEh3dXhaZ01IVitvNFRMUnhqRHpMY1BUeHMxZytlaEoxUmRrWkgwczNaRGR3WGdhQXdDSkgxT24xT1kzbTQyM0t1dmlVVnVOaG1oRHprS3I2c09ZaHhzRENUbGx6WFhFWTZjTU53dHFobUV3eEcwL2RiRkxZckZNNHRRTnhlYllwempGbTNzWkVqZjI3OE5raDNoaWR4TFI0TmN5bDRWOEJRMUlpRmpVQ3hZZHhuTnRiNUgvRTVYaWVqUW9GRzlUcWptQnd6T3d0b0hnZE1SRjBXSFJ5QzV1U21WaVFrSEM5RFhkcmZwY3JnSEtmYVkwc0pXU3Q0S0llZFBSUnFEUVBvRFVIaHdRdUdldkZ1Q3prSkgxdWt0SnZNemhES3R3NEV4L1RsOU1DeFhRbTZscUxQTTZFVEdZaVZUc0MrWlgyMTFnQzJmNWQyeFhSVmxjTUJ2Uk95QzYzbVlyNThCRDVETWFjVnZubkMzelUxOXJEaWpjNCs5S2pRUlJMTEMwdFFiS0tQekFhcnNGck02ODV0d2dzSkVyOVdqbVVOc2I5L1FvcXllWmsyYWUvMmI0eGdBM3ZhOWQ4enFxcjJRRWs1b0dCY0pSMHRRUWVGWjBjSFZQYkdUT1c2TTVJdkZTVjRwa3c3VU04VU8xTVJGVFV3cklvelYxNkEwNmpub3ZlMXEvYVlhYzJWNTJnMXFTU2xHVXhQbFUxMmIyUHUzdVhnMXNNR1krNXN6MHNMUTJIQzlyWExscmpaS2hHbmE0aFhWMUhSQW1EaFdxZ0wyeDU1ekNYN2NOaEhiMHN4cnVVMVlDenkwRjdhTG9PWlZtaExHdmltMjRqalp4TWNvR1RVK0JWQU05ZmhMdDRrU3c5dkFQNVZDNjZab2hwb2NYUzRTRHRrQ2w1SUdhYmY4amVidjdWTmpocGFpRkJMV2hpTjY3Znh1Ly8raGQ1aFNrZDFYeW5IU0YvOUNCcmF6Mm9BeUl1YkNra1NZVE5VMmZ4M1ovN2krekJmVHFNejhZa215cUNUWmFISlhKQjRQbTVGQ2hHZTdCMUNlZVdncWI3aGErcm1yUFNScHREcUZOclh1Q0RMaUpqZVA3N2dLc3pZRHVaQ1JCNnJGbHN5RDJmYU1CcFFwTEdWanlRS0h2RTlOcDhHZ0ZIUklNcWM4dWJUK0NKNy8xeDdPOXVlNmZ4Z0ZENEsydDQzMXk4dmNrS3hKaWJoaVE2blQ0MnRrNTZseGlLV09HTGNMYUcwYjRTK05CY3ZWSGw5NHZKRExxYXNuM21hd2lDUUpFT0ZlcTF0Vkl0cCtMK1FTRzY1VVJjM3A1NFIrSnBEQkdhRi9uRkJqYXdUVWV6cW1rWVhaUFZud3RHNDhVV2FFYmdxWE9KV3hES2RzWG54cEl6SG5tbmgvV3RFK2d2RDZGYkFCOXdTQTA5NGlmaE0zKzlRUXNjaDI2ZDdoS1dWM3pLZmc2aWR4NkdFZzRsMWFQck51UmFsR0lPS2ExRE9adWhyc3EyL09ycEkzVTZlQUNOTVhZOG5tQjFFRDlnc0ZzaWZSN0E3N1FmMW5vR1UxSEJ1K1JWOGR3cVNFSXd5dXpCRm9CNWFIRHlrc0NuNDhseit4V25ZazRhVlJqMlN5emxDallrQkx4SGZPZlJmTzdkSDNsc242ZUxvZ0t4T29DZzFyaTU4MmYxMWZVTWdwTUJBY0RHeXkwTzV6Q2JGakM2QXFpRExreURpMk5VOERMV1dXcnh5a0ozMkFQamdZVHFIZWlzY0lsUnhwUlRhNnFwZEZZTDRuU051Sk94QmRjczVwN3RrQk5walo4SGI5SEowUHpKVG1YeEdNdURQUWhKY1haREpCY01iNlBDRFRrT0pvTVhoRXVrMUNJU3VKc3BVYnNCRHFvalhId0t6SVFYdmk2bnNDaGdaTjNHckY2aW13ZWwraDBxa2o3U2hIanV5ZWg5cmFuVGkyMnE2ZWpDNFJCTmFsWDQ4T2ptc1hPMk5IVTVzZFVza1d5RUc1eTVNYWVDMVpJdmduc0NGeDFPSTVUTUlCcVFGNEQyeVVtTTl2WXh2dlVHQktYbUE5MW9OYis5QnI4U0hrTTZUMU9jcDdETE93aXljUlR3aStRSWttTlArNHhPTUMvazdYVlJ3SmdKVEs0WHZQT2lqZkdxcm10cVBURkEzcHBQQnBuRFNtb0NjUFlkZFMxSUlObkFPUW10cGhOWnhFNm1lUXpEQU5Jdis0dWhtcTh1S2MxVEExSFQ5VFFmbnZEVDJlazdaTHc5dFdEd3VkUEE0ZDdkQTd6K2V5K2pJZzhYUXJmMnNwcElvSkdVQmtWKzdVRmtodWg4ZUUwMmRXWFQ0ZU9ibnRqUEpaQnNXQWxiemVBUzhzU1BKaEFlUU1NVWk4eU96MTgzblYwZVFEYU9JMkRsV09iSzdjTk5yQkUxWUwvNHdubHNmWXFhUDNPSC9UR20wNG1NbEJWWk4rTzhYVU1OYUhhNm5LQ2NrWDJvbTBEd2djbjVtVHBxSERKa1EybGlDMW9EZ1hUcE9Eckhua1cxc3cybjZlSVcvUGNoQ3NOSnVkWjZCQXhEbllKU1F3cDV0NGVsNDJjNEJjYW5ia2tyUlJoRVEwcElrcTRHMmVDVG1vWGhTaUl0b3JiZ2RIUDRnQlhETHppMUF6bVQrUlpqR3J3ejROb3VQMmNKUEg5MnpXRU1keXVuM3VQRTNkMnZUVG1ETFNaVFJaNm9zYXlXMnRwbUl4U3g5OUxjemVndmF5NUI0U1ZWMnloRXNrUmtXd1h3MlkvT1lBV2JweitCcGJYNzVPbkRpbnRWUFVUVUdxa0xCR2t1bFg2UktOblI3UzlqWmUzWWdoZHUvQ3lWUEd2b3FrYk05Q1RNdEhWK1lhSEpXelBySUFEbndzRG45THlTT3BmYks5QnJYZmZTUzhBem42Y05QNWNlTG12dTBWNE1iVVJWT1ZITVpueUJEZitqSDZVTXhVd1F2ekxoNEdiQ0MxeWZWcitjUUhNdXJXcVBieklsa2FqUVNVdEV5MVJJOTBuUkJqbHZWUi93eUVFeUZxSThQaHNsSmRMRUlaSUZsQno0NWlKZkdXWFZKTzBoQVZEYzdodCtkWUhzODdEc2FYMWh2MUZmUHQ1VEhIcE9STVJRVTNzMWNyaXA4TXdUbXc0dlhHVDltSHZoVTBObnJ1MDZvRXNPUU9qS0NtcGVKS0NhMEppbVVNNEtSRzdLd0ZMYUpxeWp0M3NMSHJpYWpsRk85MEZtc0czMDRjbGJLTE9OSmZWSGNMbWE4N0kyRFRZUElUbmVidHJqMmw1RDM1REVqVWxWQlZkUVIrb20wUDFCcjFCQmhiMXRJeDZua1lRRTdueVI1b003eGRqV3pmbHVTM2REWkVNYy9lQUF3QURRRzM2alR6TjhSOURGYys2bDNadFlmYUxyOHFxMlJoTzlsYmF1YXNXdHNoeVplQU5Ob1UxaENjQVFuTGE4cVJGL2I0REwyUmpGOUFDbVNsb0gxTkFZbURFU2Q0YzJoL2lEMm5iZ2NQVUxQcTgxNk5SVjZtb1lReDJwTmZYNHdwWDB2QUIwQmJOUmM2SzNNU25PZU85S0lKTHBhUTF4STRvaDhkSzIyelZSeU1JRnRlODVJcXZlUjV4K2ZOWGh5bG1INStFb0Jva0N1UmNrbGxkbk8rNU9PWEc2TkZaWTZ3eDVweERSTldHVXJqUXE2alExODVxSUgzUFZJd0NyMlJUVlpBcE56Q0lLeWZoZ24rN2RIZU90cjcrQ2dobzNUVk1YOEtoUmVFWjVQc29xdHozTnpNbUlFUHRrQk5rc0FraVJINUhBMGtZWFQzMjBRU1FvQTMyUEpMQ21ZeHJ2ZmRnNnNOSUVUK3ZwMUZ5L1d5Y0NSNTNjc3BzbnpxemVjeWdJNGJNTEVrZ2plT0x6bjF0elYxNHVxV0ZiS09rRVQ5UTI5VkV2Z1JUYUNHN2I5U24wWnNVYStKcXNjMVhVcUlvQ210U0tyYk9mSExlZGR6NkN1dnVkMkJ2ZkRNbUU0QnBEeDc4eVBzdE1yNzJYOUdyTGtzUXBmeTlSQ2NYQy9RRzZteDhMWVZ5UU5QcVVKWkRDMFNaQnU2REFMZGErRmNWTFlaakRBdDN4cFFVSTZ5QnYzYW5FMW1iWHZmUXlPWkFyN1FiZDFnYXlKeTZHYmwvT3JEWFhyYllDUnBPSE9yeHFCS3B3cEJhKzE2NGx6MkYxRzVVajlhbUtFcFo2bUdPS1h1amhWenp0RHJIKytDY1I5NCsxVVVCVEY2YVdNNm9iKzlLbUI1M3NIZG1xcWlwOEkyWElodFBPZ0tYaEt0YTJUdmhRTVRRUStReXpCNDhXZk82a0ZyMTg0S2JrUUVKSC96d3JGSnhPNEsxc3VyS1owN05WTjNwaTFlR0ZlVzZiQWVSRXhzVkxEbXNYM1hEeWtydXBoSFhPT3UvZUYycWZ0TldCRUtXd1J4QkJYaVRvSk96dDNoQk9CVkhUWk5LaHlPRWF4bTlTNkJaTWtUVllGaHE5SVlWa0lXTGhvcEhDWG4wY2NXOFRNWFZ4aFVHMmFIeHdnTWZFUzZpWlZqWFpjQWVGVzZqdlhzWHVqdWVCOUYzcWpqV3pPd3lxMTZMR1VEY21NZ0RFT2h5STg2Sng5QlkvcUw2bm92djdRRGxlZGVmSFpQOHVPRnowVmFXNUZ5YWorT0tMbU8ydk9VTVVRQkpPQkNEM0JMUTJqbGFNSXd6SjR1UlBHeWJXd01rVHA5V3ZpQ1R2d1UxSHFBNWVEOXNnUEJma0xsZk9uUG1XSi9MVUpGSDdaZ1ZKbXFQYkgvRDNTU3BxWFdPMHQ0dkVYZ2RLb2xBa05aNjdWZGFoWUU5S0Fqam5kQVFhcGNwNHZqekJwbGM2TEhJVGd0Tm5IRzAyYld6Qk1ERncvc0lvNGptV1RkMjUzWnNPbnora2N3c0EwZy8rMHBxYjdHNDcxN1BPU3NHYlZVSjR5VGxkZWxCTlY1Sm5VSE43dzI3L2dXaHg5MzZKU3U4SDAwZDlMNzdjMkZiTmVFMFdWRW9BYVJ3Qkc0NGJtNUxVTjVDVHZYT0ZRNXpudVBQS05zcEtRM09pZEw2Unh0T05ocnQ1U3RLQVJrbUNvYWFNVUpDK0JackpISytSd0NZSnUwQ3NtaG9USFZOMzFoMlkvNUhQYUpWakRpQjc0eXVYM0ViL3RIdU5PMFVwWWRBMGg4ODluRjlaQzhrcTdOdFBtandyWjltbFJKUjJjZUw3L2g1ZWUva3JuR2ZqWkFDSk5JZVZZYlhiaW9lblEvUTZUanQ0dkhlYzk1MVFxeGwzd0xJcVdTd3ZyK0FLdmd1VGdrSW9uOHJ5VVU5SXNITFBURk9KOEl0TG5Rb2JIem1GMWNjLzVWdmRRbHVJbDBlcVM0YnJheWxOTURIdHJvS2cyQTdZcFQyMjI3c096MTk2ZEhNUkRRSVh0eE8zdkRKWENmWjRmcVorMHJ6WGd6ZGwrb0MrNVhEY0NzdXRjSFR4eXhzbnNGVWJ6S2FqdVMxcGtnRk5CME9qK2xTeVZERTZ2V1VzcjIreUk0bGkzNEhQWGppS3VIdjArTm5uTU43ZjVYMG1UZW1Ud1dpcHJhOGROOFY3NnVGZVhkOUUxaHR5VzV6UFBqUUZNSzgyZEgyTkZNNERvR1pMUm9oRTZOSjNoN2lFWFZEOWJYRWN5Z2RTbmVRTFAxVUpxUlBxa3BaTk9tZFJySG0xU0gzSUJnYTdRaUJTb3BUZWllaWk0NGhydDBlUG4wTEpHV0V2RVY1TkdudnE1K3V2bC9vUGZVY3JkZnpITWFtdjc5R2pCWXRwaTBMcXNIYjBPSlpvZjBsZGh5VEZuTi9OTzBmREdRVHR5YU91c0M1U2FtRGlEaTdmSHNlNXpMbFo5N2FPVmJCWmllRC9td1YyY04xODRpNWMrQ1g3NEk2bFF3RFNiL3hpT2JCRlhGaEZ5WHllb0FlSzlaTlh6TnZCd2NvUUVoU0RSb2k0bFZiNmJFWm9pcVRzaUpJcDByeG1UdWExWTc3NWhUMVQwQjFXSitxbG9VSTVrV2h1UXZJTm5KeEVwWFpiN3JwWDNMaEp1VHRhM0daVFRhUEtqVGVqUldGdGlId2hucnY4NmJkREF5ZmJjMkZSVDNjeFhGdkd3ZjNiUWFKRGdUNEE1M21nYjE2YUkvNHRKSkFHWlJvKzlxeTJWa2hISHBoK3JLbjdVN3NhRVFkU244bjliZXJteDlXdi9rc2tTYzkzbGpiUlhIZ3liOUh3VG9TOUwwa0NkVThwMmx2U2cwcUhTSHUwQTJtRG05TDlqcVBRRjAxOThzSHhrRWVtSFo0T0NjcnhMdXJKYlZUVGJlaHFGNmFhY0djQlozYWErRFZJR0crQTVFYkxSakk5S0hVMUFmUVl1emR2TURuWHB1WTVOQnh6NFdKSXRXU1NWUSs0U1Q4ZTJhVnZMRms0ejBxNGRVeVJiUU95d1RwdWkxVVllNU43a2FldnZ3WXBpWjVRV3l4MUREUkFlYlZzOXFuNS9Sd0xuMUUwd2pzQVlwYU9hWlJpTCswakg1N0JZUE5UNkF4UFFDalBBMmtpSkRHaXJqRzU4ekwyM3Y1ZEZMdHZ3bFZqVkxPQ2liaXVLbERsc1lrb0drTGM1SWY0ZFJNT2g0aUtGcGNUQ0R6M0NHWFp4OHJXYVVhTEZZVjhuamNSemhobnI3eWQrSDdTZDVQQXpWTXpJVVVVT1dkSkl4bThLS0srTzlwWUUrUHg3L3JMZVAxM0hVWjN2NEZZV3BZSzltNWs1N2d6S29BSHY2WFZyMElBTCt4dUo3REpwaXZqSUFxcXgxS3J4bDNNZHQ3RytQYlgwVmw3RWh0bmZvZzN6dER4TzllL2l0MDN2b1RaM2cwVTR3T1kyb1p0M2RRcVI2eUFXbjdKdVhrNTQ0N1V3UDJhS05IM3ZZVFBXVVBvbHhXb1U3a3lTM2pxaHovUFBlR1VhYWNOQ014Qmd6TVJNQzZmakZwWDlZNU9oTVpsQUgrQlRCa2xraHp0dC9FQTBvWWIzdGtqSEI1LzlyTzRkK01zOXU3ZVFEbWJzT3FZSnAxT2cyMzB2TG03bFFpV0JNclRrYnFWY0dhR0NGUDBjbzNoVW95a0xqQ2QzTURCdmRzWTNiMktqM3ppYzdqLzl0ZXgvK2J2WUx4L0Q4NVFpMXlFMlF5NGYyQlI2QlFnTXhCM3VZblRkL0V2N05SY3NGek4xZ21pTHV6MXBXUm50Yks4aXZVVDM0SHVZSlc5Tm1XWnlGNXk4eFBYMDNtYlBUQjhkSnYrUXlvOHZKWTcrZXk0OXFHR2tMNlR5cmVWOGU1SUVqRm5jZVFqcDlBWkhFRXhtL2c5YiszeUgrNks5eEl3NTFNTVlzam5VYVJBVVVZNW5lSE4vVzI0eVEwYzZXdjB1aVhxVzYraG5QNGlpc21FTjJ2WGRZUzc5MnFNZEIvNTZ1UG9uMXpITXNmTmMrZkFUZVZoZzNXcmJlSGNiWm94dEsveFZyVTA5OG1JcFJWME9yUVExTmxLMnVHRnBxSU43R3crSDJuK0htMERYKzMzM1pOMllweUVvWHBta2taUWJnUlQzb2VyanpCNEJDSnR2SUZZNHNaeFNwMzc3TzFjVFpyOFlaT0Q4WDZsc1ZQa3lTa3R4Y1Y3bEVXSi9uQU5kWFVLbzUyM1VZK3ZvUnNmb0N4M2ZCM0d4TGk5UDBCODVBa2NIWktreEx5MWdUcittKzJ1VFV2YjNFNDFzWm8vYjdBa0xmV2lWbU9TUVBMcWNVUUJKWVdvTmJYMHdrN3Y4SlplNmlzdzF0Sy9hVDdyUHJUUk1QaXBoNGI0K1o5NDhqTnhJbjRoUzlXWi9zcUs2QThHa0hFZmFmOGp2RUdHYkMrbFhJbVA2UkNUZXV6YTFvR1dWN1haNkJiQ0FHV0lOU2xtcm1vRGthMmpNenpLQUV6MzdtTDgxbGZSVVdOV28zMjdoZUdwNzBTU2R4blE2ZDFYRVN2RFpvV29UZE93eGRMV05yYjZwV3VsZjVHQkVoOWs1eWg1a3lSdENxTGZJZ1l3M2IyT3liMXJNTGJHOXEwN2RLMzNKNVg1Ti8vbzMvM1JQM25VcnZWSGVXRzNPNnV2ckVUeHJ6cmdiNDkyZHdiVDhRRmkyczRxYUtmbWZJOVowMjFBcy9ZOTBONWgrTldlOXhVMjl1ZHd4NWR2MjZWdlU1L2c3cTNYRUVmZmcrWE5NOGl5SEhsM0NjWDJkZmJHVzJzbmtIYjduRVM0LzlwWEVSZXZRQ20vWVlOeU03eDRISlkxTCtiNzJ4ckwzMFpCaHo3ek5ya0pKZGwyQzUrRW9INFpDRkZiaUpjblJmUXIzOWFXLzMvMm42N2UrTm1mT1BjZmxkRDlPSmJmcjNXNVVjczZsWUlHVFpaN2lFTTdKYi9uT1hMVE5oc1V4UU1wSFZXMUZqOXIwMUgwUzc3WldpVVV5Ung4RTdNc2drd0diSi9TNHgvelBTN1dvWjdlUjdsL0UrNysxNkJSb3lKVGFtMU5ucTR0KzdWb3plTnRMNFdodTljbkQ2ak00aEZ1V0VKSVJsUE5udTRiUkpHN2dOalRCbGVLUXZ6N1YrdHpMd0ZYSHRiVk5rMzg2Q0grOFlVbk52UFVmVythNHBOeExKY1VzV0NhUU9oNklVQ1ZwTncxaExVRUVtTXA2YVlLa3R5UHorWUtSenRueWEzVEJ4NXVhYmhjU0FCaUs4L1VkMFNSN0NaWkRtMHBBVHRFMGpuQ1cvR1o5QllIbU83ZlFoYk5ZQ3Z5K3NhVnRkbXBhbnpGdDlkelVPbTdvWnNXQnBJdFdqcG1GTTdRNTZFUDNWRzdpN0hPU1FHcmhHaXJGa1FsTkl4VlVsVld5T3Y3UmYyaU9uWDE2eGN2dGpmRGVkamV2UU40RGJqaUFpQzJ6ME9NUmhDejJWbXhQcDNLL21vbFJkWlhNaTVWamlUcUxpVXFzaXBTaVl4a1hFZlN5aWlMQkxuSFNGZ1JxWWcyKzRwSThncFFqS2JwRmpoK0gxYzlmV0tRdXgvdDVIaFdDWFRKMDZjZDJ1a2VlUUxONW9FU3RBV21CMk1XclVLN082T3gvVFd0K3YrRmduSXJySEdHU0k0elJraGpOVmVnZEsyY2RzWnAvNS9WTTJtMXJheldoZEgxdE5hbHkvVnVQVE5tMERHaksxMjduVzNid2RXcnRrOW5PUStjZnhIMjRnSjFmTlI0WkNUeTRQRGdRVXluVitTb2dzUU1NdG9kU3Bkb05VMDZzalJHVmpaUmVUZVdzVk5TT1NYenhFZ1pTV25veGsrUlZOSktwV0xMbS9IRFZqN3A2SXRPWHFzcTgxK1hhbmVubThtbnRDNjN5cUxzOFQ2dUpnS2pHQnlDN3ZWenI2cnQxZDJSL2Rxc2lsNjAwVVNpcHMrb1prZDlVSmFqZGFPdG8zMzNTbHRwaFpXMnR0SlVSazdvUFJoWlRDcFZqQ28zemFkT1Z4UFVPd3JyRzVuRG5adHkrVFJ3ZHdCN3lvUDNydU5iU1dBek9GdEVaWURMRnlDMnR4dHBoRmlmbm1ScHpQcTFSTlJYU3lwVEt0RXlGNG1TVmtVbXIxWGkvWnl5cVZZcVZpcmxsbm9yYVVjeTM5eUFubHNuakhQZFhGWm5zdGlkamlKc1NJa2VCR0t5R0ZRT3NWYnNXc2pyZTFOM0pWSGRHOFpXQXBHMHVxTGI4VkNHVmRxYXhFeEVSbGZHS0dvK0tTSkQzVGNLdFNsY1phWUhzWkdtTVBVc3N0dXprUmwwWXp2ZXp1ejE1S3BiWDRkZFc0TTdkOGxiMGlCNXdTdTk4M2d2QUw3YjRBNlBTejhHdVhidXZOakdtbng2NWFqWTFyZmxWYk12ajNjR1ltWVNXWnFKekYwc2ExdElsV1NpdHFWY2lsUCtXOWFwVUpFUmFheWN0a3J1MzkvcjdFL0dQVlF1RnBHME5zcXFvOFBsL1d4RmxYcFNTYU9WUytQU1dSMjVTS1RXMUlWTGxqSzdTMzlsYnFjSHRVMUZhVE5aMkdxU3VoNVc3V3puam51cnZHdUhuejVscjF5NTVNSzlCTjhWb0hjYjd3ZUE3V0JiVGgwUFp5LzRteSsrZWxQZ2V6WUYzZUx6ZEw0cWJvMXZTcGtzQ1grWHlwNFE4VlRJYUNiRXFDT2FHeStLU1NsR1VmYlF2UHE2Y0s2YnNuVHM3UUYwSTBaWHA4N1d1WE5MNFNhTTFZRXpzNjdUazExMzh0bVRGc1ZOZnpkTHVpM29oWFBjamtHMW4vZnpicGJ2SzRETjhFQmVGSWR1Tk10M3NrejlWb0Y4eEhlenBPZnQ3VDhYYnYxSmQ3YmszMW9OdjhnM3pMZ0h0NVI1b3JJTjJFSEhNV0RoTnFBbnQzYmMxVCtteXRsdFYrd08zVE5Qdk9xd3ZmYUJBZGZhdDNjVDBUL0pZQ0RaZ0FZdzE3WUZ5TDMxYjRyRkc5Q2VQZ084Y1dPMW5VdTB2Yy9iYnR0eHd6L1RhNFBBOU43Z205SFNqV2o1ZzBiU3FNL3hBZEFDMTN0a0p1WDlHQjhvZ0l2RDM1U1d6bmVSYmc3cno3c0FhUE5kQXBhZW41dDNUK0J5NExEdEhYdEQ0cmVWTWhvTEt2cEJnN1k0L3RRQWZBaE1HZzhDdWpnWTNBY0dTZGZpdUhMSnY2YWF0bzhxUGpCSmU2Zngvd0I3VkJzcVlZT24vZ0FBQUFCSlJVNUVya0pnZ2c9PSIgdHJhbnNmb3JtPSJyb3RhdGUoLTEyIDMwIDQwKSIvPgo8L3N2Zz4=';
  function logoSvg(size) {
    return '<img class="kl-logo" src="' + AVRECH_LOGO + '" width="' + size + '" height="' + size + '" alt="">';
  }

  function sceneSvg() {
    return '<svg class="kl-scene" viewBox="0 0 420 260" aria-hidden="true">' +
      '<defs><linearGradient id="klw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBF5E6"/><stop offset="1" stop-color="#EFE2C3"/></linearGradient></defs>' +
      '<rect x="4" y="4" width="412" height="252" rx="18" fill="url(#klw)" stroke="#7A5C2E" stroke-width="3"/>' +
      '<rect x="12" y="12" width="396" height="236" rx="13" fill="none" stroke="#B89A62" stroke-width="1.2" stroke-dasharray="2 4"/>' +
      // bookshelf
      '<g transform="translate(26,40)"><rect width="92" height="120" rx="4" fill="#8B6A3C"/><rect x="5" y="5" width="82" height="52" fill="#5C4527"/><rect x="5" y="63" width="82" height="52" fill="#5C4527"/>' +
      [0, 1, 2, 3, 4, 5, 6].map(function (i) { return '<rect x="' + (8 + i * 11) + '" y="' + (12 + (i % 3) * 3) + '" width="9" height="' + (42 - (i % 3) * 3) + '" fill="' + ['#7A2E2E', '#2E4A7A', '#3E7C59', '#7A5C2E', '#5B3E7A', '#7A2E2E', '#2E6A6A'][i] + '"/><rect x="' + (8 + i * 11) + '" y="' + (70 + (i % 2) * 4) + '" width="9" height="' + (40 - (i % 2) * 4) + '" fill="' + ['#2E4A7A', '#7A5C2E', '#7A2E2E', '#3E7C59', '#2E6A6A', '#5B3E7A', '#7A5C2E'][i] + '"/>'; }).join('') + '</g>' +
      // clock
      '<g transform="translate(350,62)"><circle r="30" fill="#FFFDF6" stroke="#7A5C2E" stroke-width="3"/>' +
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function (i) { var a = i * Math.PI / 6; return '<circle cx="' + (24 * Math.sin(a)).toFixed(1) + '" cy="' + (-24 * Math.cos(a)).toFixed(1) + '" r="1.6" fill="#7A5C2E"/>'; }).join('') +
      '<line class="kl-hand-h" x1="0" y1="0" x2="0" y2="-14" stroke="#3E2F17" stroke-width="3" stroke-linecap="round"/><line class="kl-hand-m" x1="0" y1="0" x2="0" y2="-22" stroke="#3E7C59" stroke-width="2" stroke-linecap="round"/><circle r="2.5" fill="#3E2F17"/></g>' +
      // timer
      '<g transform="translate(350,150)"><rect x="-22" y="-16" width="44" height="40" rx="8" fill="#FFFDF6" stroke="#3E7C59" stroke-width="2.5"/><rect x="-6" y="-22" width="12" height="6" rx="2" fill="#3E7C59"/><text y="10" text-anchor="middle" font-size="13" fill="#3E2F17" font-family="monospace" class="kl-timer-t">1:45</text></g>' +
      // summary table
      '<g transform="translate(300,190)"><rect width="90" height="48" rx="5" fill="#FFFDF6" stroke="#7A5C2E" stroke-width="1.6"/>' +
      [0, 1, 2].map(function (i) { return '<rect x="8" y="' + (8 + i * 13) + '" width="' + [60, 44, 70][i] + '" height="8" rx="2" fill="' + ['#3E7C59', '#4F68A8', '#B9853A'][i] + '" class="kl-sumbar" style="animation-delay:' + (i * .3) + 's"/>'; }).join('') + '</g>' +
      // 0.0.6: אברך עם כובע וחליפה ליד סטנדר, ועליו הספר הזהוב של אוצריא — אותו ציור כמו בסרגל ובאייקון
      '<g class="kl-learner"><image x="105" y="52" width="200" height="200" href="' + AVRECH_LOGO + '"/></g>' +
      '</svg>';
  }
  function showSplash() {
    if (!conf.splash.on || document.getElementById('kl-splash')) return;
    var d = document.createElement('div'); d.id = 'kl-splash'; d.className = 'kl-splash';
    d.innerHTML = '<div class="kl-splash-box">' + sceneSvg() + '<div class="kl-splash-title">' + logoSvg(42) + '<span>אברך</span></div>' +
      '<div class="kl-splash-sub">בואו חשבון · שמירת סדרים · טיימר · מסגרות</div><div class="kl-splash-skip">לחיצה לדילוג</div></div>';
    document.body.appendChild(d);
    var close = function () { d.classList.add('is-out'); setTimeout(function () { d.remove(); }, 450); };
    d.addEventListener('click', close);
    setTimeout(close, Math.max(1, +conf.splash.sec || 3) * 1000);
  }
  function applyBg() {
    var old = document.getElementById('kl-bg');
    if (!conf.splash.bg) { if (old) old.remove(); return; }
    if (old) return;
    var b = document.createElement('div'); b.id = 'kl-bg'; b.className = 'kl-bg'; b.innerHTML = sceneSvg();
    document.body.insertBefore(b, document.body.firstChild);
  }
  function footer() {
    return '<div class="kl-foot">© כל הזכויות שמורות — ״אברך״: חד בדרא (Hadabadra), על בסיס ״שמירת סדרים״ מאת יעקבישראל.' + VERSION +
      ' · <button type="button" class="link-btn" data-kurl="' + esc(STANDALONE_URL) + '">קובץ עצמאי</button> · <button type="button" class="link-btn" data-kurl="' + esc(PLUGIN_URL) + '">התוסף</button> · <button type="button" class="link-btn" data-kurl="' + esc(REPO + '/tree/' + encodeURIComponent('כולל')) + '">GitHub</button></div>';
  }

  // ------------------------------------------------------------------ dialog
  function dialog(title, body, actions, onOpen, onOk) {
    var sc = document.createElement('div'); sc.className = 'scrim sdx-scrim';
    sc.innerHTML = '<div class="panel is-narrow" role="dialog" aria-modal="true"><header class="panel-head"><h2 class="panel-title">' + esc(title) + '</h2></header>' +
      '<div class="panel-body">' + body + '</div><footer class="panel-foot">' +
      actions.map(function (a) { return '<button type="button" class="btn' + (a[1] === 'ok' ? ' is-primary' : '') + '" data-ka="' + (a[1] || '') + '">' + esc(a[0]) + '</button>'; }).join('') + '</footer></div>';
    document.body.appendChild(sc);
    var box = sc.querySelector('.panel-body'); if (onOpen) onOpen(box);
    sc.addEventListener('click', async function (e) {
      if (e.target === sc) { sc.remove(); return; }
      var b = e.target.closest('[data-ka]'); if (!b) return;
      if (b.dataset.ka === 'ok' && onOk) { var r = await onOk(box); if (r === false) return; }
      sc.remove();
    });
  }

  // -------------------------------------------------------------- settings
  var SETPAGES = [
    ['general', 'כללי ותצוגה'], ['features', 'מה מופעל'], ['hesbon', 'בואו חשבון'], ['sedarim', 'סדרים וכפתורים'], ['flex', 'סדרים גמישים'], ['marks', 'סימונים'],
    ['summary', 'סיכום ואיחורים'], ['tasks', 'משימות לימוד'], ['notes', 'חומר לסיכום'], ['track', 'מסלול הכולל'], ['econ', 'חשבון כספי'], ['remind', 'תזכורות'],
    ['backup', 'גיבוי'], ['report', 'דיווח ושליחה'], ['about', 'אודות']];
  var setPage = 'general';
  function chk(id, v, label, sub) { return '<label class="sdx-feat"><input type="checkbox" data-kset="' + id + '"' + (v ? ' checked' : '') + '><span><b>' + esc(label) + '</b>' + (sub ? '<br><span class="muted">' + esc(sub) + '</span>' : '') + '</span></label>'; }
  function inp(id, v, label, type, extra) { return '<div class="field-row kl-fr"><label>' + esc(label) + '</label><input type="' + (type || 'text') + '" data-kset="' + id + '" value="' + esc(v == null ? '' : v) + '"' + (extra || '') + '></div>'; }
  function sel(id, v, label, opts) { return '<div class="field-row kl-fr"><label>' + esc(label) + '</label><select data-kset="' + id + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></div>'; }
  function getPath(p) { return p.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, conf); }
  function setPath(p, v) { var a = p.split('.'), o = conf; for (var i = 0; i < a.length - 1; i++) o = o[a[i]] = o[a[i]] || {}; o[a[a.length - 1]] = v; }
  async function renderSettings(view) {
    var h = '<div class="kl-page kl-settings"><h2 class="sdx-h">⚙ הגדרות ״אברך״</h2><p class="muted">כל דבר כאן אפשר להפעיל או לבטל. מה שלא מופעל — לא מופיע במסך. ההגדרות של ״שמירת סדרים״ עצמה (שעות הסדרים, דרגות, ימים) בלשונית ״הגדרות סדרים״.</p><div class="kl-set"><nav class="kl-setnav">' +
      SETPAGES.map(function (p) { return '<button type="button" class="' + (p[0] === setPage ? 'is-on' : '') + '" data-kpage="' + p[0] + '">' + esc(p[1]) + '</button>'; }).join('') + '</nav><div class="kl-setbody">';
    h += await settingsPage(setPage);
    view.innerHTML = h + '</div></div>' + footer() + '</div>';
  }
  async function settingsPage(p) {
    var c = conf, h = '';
    if (p === 'general') {
      h += '<div class="card"><h3 class="card-title">פתיחה</h3>' + sel('home', c.home, 'העמוד שנפתח בכניסה', [['hesbon', 'בואו חשבון'], ['month', 'שמירת סדרים (החודש)']]) +
        chk('splash.on', c.splash.on, 'מסך פתיחה מצויר', 'לכמה שניות בכניסה; לחיצה מדלגת') + inp('splash.sec', c.splash.sec, 'משך מסך הפתיחה (שניות)', 'number', ' min="1" max="15"') +
        chk('splash.bg', c.splash.bg, 'הציור כרקע חלש מאחורי התוסף') + chk('related', c.related, 'כרטיס ״תוספים קשורים״ בעמוד בואו חשבון') + '</div>';
      h += '<div class="card"><h3 class="card-title">קבצים שיורדים</h3><p class="muted">שם הקובץ כולל אוטומטית את תאריך ההתחלה והסיום של התקופה המוצגת (גם בטווח תאריכים חופשי).</p></div>';
    } else if (p === 'features') {
      h += '<div class="card"><p class="muted">ההרחבות של ״שמירת סדרים״: מה שמסומן מופיע במסך הראשי ובסרגל.</p>' + ((window.SDX && SDX.featuresHtml) ? SDX.featuresHtml() : '') + '</div>';
    } else if (p === 'hesbon') {
      h += '<div class="card">' + sel('hesbon.slot', c.hesbon.slot, 'חלוקת היום', [[30, 'כל חצי שעה'], [15, 'כל רבע שעה'], [60, 'כל שעה']]) +
        inp('hesbon.from', c.hesbon.from, 'היום מתחיל ב־', 'time') + inp('hesbon.to', c.hesbon.to, 'ומסתיים ב־ (אפשר אחרי חצות)', 'time') +
        chk('hesbon.auto', c.hesbon.auto, 'מילוי אוטומטי של זמני הלימוד', 'מהסדרים שנרשמו, מהטיימר ומהסדרים הגמישים — אפשר לדרוס בסימון ידני') +
        chk('hesbon.tips', c.hesbon.tips, 'מעקב חכם: סתירות, הצעות והתראות') + chk('hesbon.showWeek', c.hesbon.showWeek, 'גרף השבוע לפי קטגוריות') + '</div>';
      h += '<div class="card"><h3 class="card-title">קטגוריות</h3>' + c.cats.map(function (x, i) {
        return '<div class="sdx-preset"><input type="color" data-kcat="color:' + i + '" value="' + esc(x.color) + '"><input type="text" data-kcat="name:' + i + '" value="' + esc(x.name) + '" maxlength="24">' +
          '<label><input type="checkbox" data-kcat="study:' + i + '"' + (x.study ? ' checked' : '') + '> נספר כלימוד</label><label><input type="checkbox" data-kcat="waste:' + i + '"' + (x.waste ? ' checked' : '') + '> להתריע כשמתארך</label>' +
          '<button type="button" class="btn is-small is-danger" data-kcatdel="' + i + '">מחיקה</button></div>';
      }).join('') + '<button type="button" class="btn is-small" data-kcatadd="1">+ קטגוריה</button></div>';
    } else if (p === 'sedarim') {
      h += '<div class="card"><h3 class="card-title">כפתורי הסדרים בסרגל</h3><p class="muted">בחרו אילו כפתורי תצוגה יופיעו בסרגל העליון: סדר מסוים לבד, צירוף סדרים, יום שישי וכדומה. כאן גם מוסיפים כפתור לכולל נוסף.</p>' +
        ((window.SDX && SDX.presetsHtml) ? SDX.presetsHtml() : '') + '</div>' +
        '<div class="card"><p>שעות הסדרים, הימים, הדרגות וסדר נוסף (עד 4) — <button type="button" class="link-btn" data-kgo="sdsettings">בהגדרות הסדרים ←</button></p></div>';
    } else if (p === 'flex') {
      h += '<div class="card"><p class="muted">סדר בלי שעת התחלה קבועה: ״סדר ג׳ — לפחות 1:45 בין 19:00 ל־02:00״, או ״שישי־שבת — עד 5 שעות, מתי שרוצים״. אין בו איחורים — רק כמה למדתם. אפשר לרשום שעות (נכנסתי/יצאתי) או רק כמות.</p>' +
        c.flex.map(function (f, i) {
          return '<div class="kl-flexset"><input type="text" data-kflex="name:' + i + '" value="' + esc(f.name) + '" maxlength="30">' +
            '<label>בין</label><input type="time" data-kflex="from:' + i + '" value="' + esc(f.from || '') + '"><label>ל־</label><input type="time" data-kflex="to:' + i + '" value="' + esc(f.to || '') + '">' +
            '<label>מינימום</label><input type="text" class="kl-hm" data-kflex="min:' + i + '" value="' + (f.min ? fmt(f.min) : '') + '" placeholder="1:45"><label>מקסימום</label><input type="text" class="kl-hm" data-kflex="max:' + i + '" value="' + (f.max ? fmt(f.max) : '') + '" placeholder="5:00">' +
            '<select data-kflex="mode:' + i + '"><option value="times"' + (f.mode !== 'amount' ? ' selected' : '') + '>רישום שעות</option><option value="amount"' + (f.mode === 'amount' ? ' selected' : '') + '>כמות בלבד</option></select>' +
            '<span class="kl-days">' + DOW_S.map(function (n, w) { return '<label><input type="checkbox" data-kflexday="' + i + ':' + w + '"' + (!f.days || f.days.indexOf(w) >= 0 ? ' checked' : '') + '>' + n + '</label>'; }).join('') + '</span>' +
            '<button type="button" class="btn is-small is-danger" data-kflexrm="' + i + '">מחיקה</button></div>';
        }).join('') +
        '<div class="field-row"><button type="button" class="btn is-small" data-kflexnew="g">+ סדר ג׳ (19:00–02:00, לפחות 1:45)</button><button type="button" class="btn is-small" data-kflexnew="fs">+ שישי־שבת (עד 5 שעות)</button><button type="button" class="btn is-small" data-kflexnew="">+ סדר גמיש</button>' +
        '<button type="button" class="btn is-small is-primary" data-kflexsave="1">שמירה</button></div></div>';
    } else if (p === 'marks') {
      h += '<div class="card"><p class="muted">סימונים יומיים: תענ״ד, מוסר בוקר/ערב, וכל סימון אחר. לכל סימון בוחרים אם הוא ליום כולו או לכל סדר בנפרד (למשל תענית דיבור בסדר א׳ ובסדר ב׳).</p>' + ((window.SDX && SDX.marksHtml) ? SDX.marksHtml() : '') + '</div>';
    } else if (p === 'summary') {
      h += '<div class="card"><h3 class="card-title">איחורים וחיסורים</h3>' + sel('late.mode', c.late.mode, 'סימון איחורים וחיסורים', [['off', 'כבוי — לא מוצג בכלל (ברירת מחדל)'], ['summary', 'רק בסיכום, לא בלוח'], ['all', 'בלוח ובסיכום']]) + '</div>';
      var cats = [['studyMinutes', 'סך זמן לימוד'], ['lateCount', 'מספר איחורים'], ['lateMinutes', 'סך איחורים'], ['earlyLeaveMinutes', 'יציאה מוקדמת'], ['outsideMinutes', 'זמן מחוץ לסדר'], ['shortExitMinutes', 'יציאות קצרות'], ['absent', 'חיסורים'], ['missing', 'רישומים חסרים'], ['noSeder', 'ימים ללא סדר'], ['gradeCounts', 'דרגות']];
      h += '<div class="card"><h3 class="card-title">מה יופיע בסיכום החודשי — לכל סדר לחוד</h3><table class="kl-mat"><thead><tr><th></th>' + Model.sederIds().map(function (id) { return '<th>' + esc(sederLabel(id)) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        cats.map(function (ct) {
          return '<tr><th>' + esc(ct[1]) + '</th>' + Model.sederIds().map(function (id) {
            var v = c.sumCats[id] && c.sumCats[id][ct[0]]; if (v === undefined) v = S().categories[ct[0]] !== false;
            return '<td><input type="checkbox" data-ksum="' + esc(id) + ':' + ct[0] + '"' + (v ? ' checked' : '') + '></td>';
          }).join('') + '</tr>';
        }).join('') + '</tbody></table><p class="muted">הסיכום הכולל (כל הסדרים יחד) — לפי ההגדרה הכללית בהגדרות הסדרים.</p></div>';
    } else if (p === 'tasks') {
      h += '<div class="card"><p class="muted">חומר שצריך ללמוד ביום מסוים או בכל יום, או בסדר מסוים — עם סימון ״נעשה״, תזכורת בשעה, וקישור לחומר (שם ספר ומקום באוצריא, כתובת או קובץ).</p>' +
        c.tasks.map(function (t, i) {
          return '<div class="kl-flexset"><input type="text" data-ktk="title:' + i + '" value="' + esc(t.title) + '" placeholder="מה ללמוד" maxlength="80">' +
            '<select data-ktk="seder:' + i + '"><option value="">כל היום</option>' + Model.sederIds().map(function (id) { return '<option value="' + esc(id) + '"' + (t.seder === id ? ' selected' : '') + '>' + esc(sederLabel(id)) + '</option>'; }).join('') + '</select>' +
            '<label>תאריך (ריק = קבוע)</label><input type="date" data-ktk="date:' + i + '" value="' + esc(t.date || '') + '"><label>תזכורת</label><input type="time" data-ktk="time:' + i + '" value="' + esc(t.time || '') + '">' +
            '<input type="text" data-ktk="link:' + i + '" value="' + esc(t.link || '') + '" placeholder="קישור לחומר: ביצה פרק ה / קובץ / כתובת">' +
            '<span class="kl-days">' + DOW_S.map(function (n, w) { return '<label><input type="checkbox" data-ktkday="' + i + ':' + w + '"' + (!t.days || t.days.indexOf(w) >= 0 ? ' checked' : '') + '>' + n + '</label>'; }).join('') + '</span>' +
            '<button type="button" class="btn is-small is-danger" data-ktkrm="' + i + '">מחיקה</button></div>';
        }).join('') + '<div class="field-row"><button type="button" class="btn is-small" data-ktknew="1">+ משימה</button><button type="button" class="btn is-small is-primary" data-ktksave="1">שמירה</button></div></div>';
    } else if (p === 'notes') {
      h += '<div class="card"><p class="muted">קובץ Word שבו סיכמתם (נתיב מלא, למשל C:\\סיכומים\\ביצה.docx), ספר ומקום באוצריא, או כתובת. אם יש ״לסכם עד״ — תגיע תזכורת.</p>' +
        c.notes.map(function (n, i) {
          return '<div class="kl-flexset"><input type="text" data-knt="title:' + i + '" value="' + esc(n.title) + '" placeholder="נושא" maxlength="80"><input type="text" class="kl-wide" data-knt="target:' + i + '" value="' + esc(n.target || '') + '" placeholder="נתיב קובץ / ספר באוצריא / כתובת">' +
            '<label>לסכם עד</label><input type="date" data-knt="due:' + i + '" value="' + esc(n.due || '') + '"><button type="button" class="btn is-small" data-kntpick="' + i + '">בחירת קובץ…</button><button type="button" class="btn is-small is-danger" data-kntrm="' + i + '">מחיקה</button></div>';
        }).join('') + '<div class="field-row"><button type="button" class="btn is-small" data-kntnew="1">+ חומר</button><button type="button" class="btn is-small is-primary" data-kntsave="1">שמירה</button></div></div>';
    } else if (p === 'track') {
      h += '<div class="card">' + sel('track.kind', c.track.kind, 'מסלול', [['none', 'בלי'], ['chavura', 'חבורת מקבלי עול תורה (יעד חודשי, מוסר, חיסור יום)'], ['month', 'יעד חודשי כללי']]) +
        sel('track.hours', c.track.hours, 'מסלול שעות ביום', [[10, '10 שעות (150 בחודש)'], [9, '9 שעות (130 בחודש)'], [8, '8 שעות'], [7, '7 שעות'], [6, '6 שעות'], [5, '5 שעות']]) +
        inp('track.monthTarget', c.track.monthTarget, 'יעד שעות לחודש', 'number', ' min="1" max="400"') + inp('track.musarMin', c.track.musarMin, 'מוסר — דקות ביום', 'number') +
        inp('track.absentAfter', c.track.absentAfter, 'כמה שעות חסרות נחשבות חיסור יום', 'number') + inp('track.reportUrl', c.track.reportUrl, 'קישור לדיווח באתר הכולל (נדרים פלוס / קהילות וכד׳)', 'url') +
        '<p class="muted">לפי הכללים שנשלחו בטבלת החבורה: מסלול 10 שעות — 150 שעות בחודש ומוסר 10 דקות ביום; מסלול 9 שעות — 130 שעות; 5 שעות חיסור נחשבות חיסור יום. אין חיבור ישיר למערכות נדרים פלוס או קהילות — יש כפתור שפותח את דף הדיווח, וטבלה חודשית להורדה.</p>' +
        '<div class="field-row"><button type="button" class="btn is-small" data-ktrack="10">הגדרה מהירה: 10 שעות</button><button type="button" class="btn is-small" data-ktrack="9">9 שעות</button></div></div>' +
        '<div class="card"><h3 class="card-title">דוח נוכחות לכולל (תיקוני נוכחות)</h3><p class="muted">קובץ Excel בטור ״תאריך / סדר / כניסה / יציאה / תענית דיבור״ — כמו גיליון ״תיקוני נוכחות״ שהכולל שולח — מתוך מה שנרשם כאן. אפשר להעתיק ממנו לגיליון שלהם.</p><button type="button" class="btn is-small" data-kexport="attendance">הורדת דוח נוכחות לחודש</button></div>';
    } else if (p === 'econ') {
      h += '<div class="card">' + chk('econ.on', c.econ.on, 'הצגת חשבון כספי משוער בעמוד בואו חשבון') + inp('econ.base', c.econ.base, 'מלגת בסיס לחודש (₪)', 'number') + inp('econ.perHour', c.econ.perHour, 'תוספת לכל שעת לימוד (₪)', 'number') +
        inp('econ.perSeder', c.econ.perSeder, 'תוספת לכל סדר מלא (₪)', 'number') + inp('econ.lateFine', c.econ.lateFine, 'קנס לכל איחור (₪)', 'number') + inp('econ.absentFine', c.econ.absentFine, 'קנס לכל חיסור (₪)', 'number') +
        inp('econ.from', c.econ.from, 'מתאריך', 'date') + inp('econ.payDay', c.econ.payDay, 'מועד התשלום בדרך כלל (טקסט חופשי)') + '</div>';
    } else if (p === 'remind') {
      h += '<div class="card">' + chk('remind.system', c.remind.system, 'התראות במגש המערכת (Windows)', 'בנוסף להודעה בתוך אוצריא') + chk('remind.calendar', c.remind.calendar, 'הוספה ללוח השנה של אוצריא') +
        chk('remind.submit', c.remind.submit, 'תזכורת חודשית להגיש את דף שמירת הסדרים') + inp('remind.submitDay', c.remind.submitDay, 'ביום (בחודש)', 'number', ' min="1" max="30"') +
        sel('remind.submitCal', c.remind.submitCal, 'לפי', [['hebrew', 'החודש העברי'], ['gregorian', 'החודש הלועזי']]) + inp('remind.submitTime', c.remind.submitTime, 'בשעה', 'time') +
        '<p class="muted">תזכורות למבחנים — בלשונית ״מבחנים״ (לכל מבחן: כמה ימים לפני). תזכורות למשימות — לפי השעה שבמשימה. סיכום חומר — לפי ״לסכם עד״.</p><button type="button" class="btn is-small" data-kremindnow="1">תזמון כל התזכורות עכשיו</button></div>';
    } else if (p === 'backup') {
      var list = await backupList();
      h += '<div class="card">' + sel('backup.auto', c.backup.auto, 'גיבוי אוטומטי', [['off', 'כבוי'], ['daily', 'כל יום'], ['weekly', 'כל שבוע'], ['monthly', 'כל חודש']]) + inp('backup.keep', c.backup.keep, 'כמה גיבויים לשמור', 'number', ' min="1" max="60"') +
        '<p class="muted">הגיבויים נשמרים בתיקייה הפרטית של התוסף באוצריא. כל נתוני התוסף נשמרים באחסון התוספים של אוצריא, ולכן נכללים גם בגיבוי של אוצריא עצמה (הגדרות ← גיבוי) — לא אומת בכל הגרסאות.</p>' +
        '<div class="field-row"><button type="button" class="btn is-primary is-small" data-kbak="now">גיבוי עכשיו</button><button type="button" class="btn is-small" data-kbak="download">הורדת גיבוי מלא לקובץ</button><button type="button" class="btn is-small" data-kbak="import">שחזור מקובץ…</button></div>' +
        (list.length ? '<h4>גיבויים שמורים</h4>' + list.map(function (f) { return '<div class="ev-row"><span class="ltr">' + esc(f) + '</span><button type="button" class="btn is-small" data-kbak="restore:' + esc(f) + '">שחזור</button></div>'; }).join('') : '<p class="muted">עוד אין גיבויים שמורים.</p>') +
        (c.backup.last ? '<p class="muted">גיבוי אחרון: ' + esc(c.backup.last) + '</p>' : '') + '</div>';
    } else if (p === 'report') {
      h += '<div class="card"><h3 class="card-title">דיווח על תקלה או בקשה</h3><p>כל עוד התוסף אינו בחנות — דיווח נכתב ב-GitHub (שם רואים גם את התשובה): <button type="button" class="btn is-small" data-kurl="' + esc(REPO + '/issues/new?labels=kollel&title=' + encodeURIComponent('אברך: ')) + '">פתיחת פנייה ב-GitHub ↗</button><br><span class="muted">הדף ציבורי — לא לכתוב שם פרטים אישיים.</span></p></div>' +
        '<div class="card"><h3 class="card-title">שליחת הסיכום למייל</h3>' + inp('email.to', c.email.to, 'כתובת המייל שלי', 'email') +
        '<button type="button" class="btn is-small" data-kmail="1">שליחת סיכום החודש עכשיו</button><p class="muted">נשלח דרך אוצריא (דורש הרשאת ״שליחת מייל״). לא אומת בכל הגרסאות.</p></div>' +
        '<div class="card"><h3 class="card-title">שימוש בכמה מחשבים / בטלפון</h3><p>אין סנכרון בענן. להעברה: ״הורדת גיבוי מלא לקובץ״ ושחזור במחשב השני. <b>הקובץ העצמאי</b> נפתח בכל דפדפן (גם בטלפון) — <button type="button" class="link-btn" data-kurl="' + esc(STANDALONE_URL) + '">הורדה ↗</button>.</p></div>';
    } else if (p === 'about') {
      h += '<div class="card"><div class="kl-about">' + logoSvg(56) + '<div><h3>אברך ' + VERSION + '</h3><p>מעקב סדר היום (״בואו חשבון״), שמירת סדרים, טיימר, כוללים ודף ״היכן אני לומד״.</p></div></div>' +
        '<p>הבסיס — התוסף ״שמירת סדרים״ מאת <b>יעקבישראל</b> (<button type="button" class="link-btn" data-kurl="' + ORIGINAL_STORE + '">בחנות התוספים ↗</button>). ההרחבות נכתבו בידי Claude (בינה מלאכותית).</p>' +
        '<p>© כל הזכויות שמורות — ״אברך״: חד בדרא (Hadabadra), על בסיס ״שמירת סדרים״ מאת יעקבישראל.</p>' +
        '<p><button type="button" class="btn is-small" data-kurl="' + esc(PLUGIN_URL) + '">הורדת התוסף העדכני ↗</button> <button type="button" class="btn is-small" data-kurl="' + esc(STANDALONE_URL) + '">הקובץ העצמאי ↗</button> <button type="button" class="btn is-small" data-kurl="' + esc(REPO + '/blob/' + encodeURIComponent('כולל') + '/docs/CHANGELOG.md') + '">יומן שינויים ↗</button></p></div>' +
        '<div class="card"><h3 class="card-title">יומן שינויים</h3>' + CHANGELOG_HTML + '</div>';
    }
    return h;
  }
  var CHANGELOG_HTML = '<h4>0.0.7 — י״ח טבת תשפ״ז</h4><ul><li>״הוספת סדר״ — בחירה בין סדר עם שעות קבועות לסדר גמיש.</li></ul><h4>0.0.6 — י״ח טבת תשפ״ז</h4><ul><li>מסך הפתיחה — הציור החדש של האברך עם כובע וחליפה ליד הסטנדר.</li></ul><h4>0.0.5 — י״ח טבת תשפ״ז</h4><ul><li>מחבר: חד בדרא, על בסיס ״שמירת סדרים״.</li><li>בואו חשבון: בורר תאריך והערה לכל יום; ״📝״ מלוח שמירת הסדרים.</li><li>ציור חדש: אברך ליד סטנדר עם הספר הזהוב של אוצריא.</li><li>תפריט צד במסך רחב.</li><li>דיווח — דרך GitHub בלבד עד שהתוסף בחנות.</li></ul><h4>0.0.4 — י״ח טבת תשפ״ז</h4><ul><li>עמוד ״מסגרות״: לכל מסגרת פרטים, מקום ישיבה, סדרים, כללי תשלום ומבחנים, חישוב חודשי וסיכום כולל.</li></ul><h4>0.0.3 — י״ח טבת תשפ״ז</h4><ul><li>שם חדש: ״אברך״.</li><li>הסרגל העליון מסודר, בלי קו שחוצה את הלשוניות.</li><li>הסמל הרשמי של אוצריא.</li><li>הבחירה מה להציג — בעמוד שמירת סדרים.</li></ul><h4>0.0.2 — י״ז טבת תשפ״ז</h4><ul><li>שם חדש: ״כולל״; עמוד ראשי ״בואו חשבון״ — מעקב סדר היום ברבעי/חצאי שעה, צבע לכל קטגוריה, מילוי אוטומטי מהסדרים, סתירות והצעות, גרף שבועי.</li>' +
    '<li>סדרים גמישים (טווח שעות + מינימום/מקסימום, או כמות בלבד, בלי איחורים).</li><li>משימות לימוד ליום/לסדר, חומר לסיכום עם קישור לקובץ או לספר.</li>' +
    '<li>כוללים, פרטים אישיים ודף ״היכן אני לומד״ לתלייה בבית.</li><li>טיימר מהיר בסרגל של אוצריא ובתוסף: התחלה, השהיה, המשך, עצירה, ״נכנסתי לסדר״.</li>' +
    '<li>סימונים לכל סדר (תענ״ד), מוסר בוקר/ערב; איחורים כבויים כברירת מחדל; מה יופיע בסיכום — לכל סדר לחוד.</li>' +
    '<li>מסלול חבורת מקבלי עול תורה, דוח נוכחות לכולל, חשבון כספי משוער, תזכורות במגש ובלוח השנה, גיבוי אוטומטי, דיווח, שליחה למייל, תוספים קשורים, מסך פתיחה.</li></ul>' +
    '<h4>0.0.1</h4><ul><li>הבסיס: ״שמירת סדרים״ 2.4.7 מאת יעקבישראל, עם ההרחבות: טווח תאריכים, תצוגות בסרגל, סימונים, מבחנים, טיימר, גרפים, יעד שעות, הגעה אוטומטית.</li></ul>';
  async function saveSetInput(el) {
    var p = el.dataset.kset, v;
    if (el.type === 'checkbox') v = el.checked;
    else if (el.type === 'number') v = el.value === '' ? 0 : +el.value;
    else v = el.value;
    if (p === 'hesbon.slot' || p === 'track.hours') v = +v;
    setPath(p, v);
    if (p === 'track.hours') conf.track.monthTarget = v === 10 ? 150 : v === 9 ? 130 : conf.track.monthTarget;
    await saveConf();
    if (p === 'late.mode') applyLate();
    if (p === 'splash.bg') applyBg();
    if (p === 'late.mode' || p === 'track.hours') renderX('settings');
    if (p.indexOf('remind.') === 0) scheduleReminders().catch(function () {});
  }

  // -------------------------------------------------- late / summary hooks
  function applyLate() { try { document.body.classList.toggle('kl-nolate', conf.late.mode !== 'all'); } catch (e) {} }
  var LATE_CATS = { lateCount: 1, lateMinutes: 1, gradeCounts: 1, absent: 1 };
  function catOn(name, sederId) {
    if (!loaded) return undefined;
    if (conf.late.mode === 'off' && LATE_CATS[name]) return false;
    if (sederId && conf.sumCats[sederId] && conf.sumCats[sederId][name] !== undefined) return !!conf.sumCats[sederId][name];
    return undefined;
  }
  function fileLabel() {
    try {
      var keys = SDA && SDA.state && SDA.state.keys;
      var r = window.SDX && SDX.currentKeys ? SDX.currentKeys() : null;
      keys = r || keys; if (!keys || !keys.length) return '';
      var a = keys[0], b = keys[keys.length - 1];
      return 'כולל ' + heb(a) + ' - ' + heb(b) + ' (' + a + ' עד ' + b + ')';
    } catch (e) { return ''; }
  }

  // ------------------------------------------------------------- timer ops
  async function timerRun() { var r = await sget('x:tmrun'); return r && typeof r === 'object' ? r : null; }
  function elapsed(run) { if (!run) return 0; return (run.acc || 0) + (run.at ? Date.now() - run.at : 0); }
  async function timerOp(act, note) {
    var run = await timerRun(), today = Hebcal.todayKey();
    if (act === 'start') { if (run && (run.at || run.acc)) return toast('הטיימר כבר פועל'); await sset('x:tmrun', { at: Date.now(), acc: 0, day: today, startedAt: Date.now() }); toast('▶ הטיימר התחיל', 'success'); }
    else if (act === 'pause') { if (!run || !run.at) return; await sset('x:tmrun', { at: null, acc: elapsed(run), day: run.day, startedAt: run.startedAt, pausedAt: Date.now() }); toast('⏸ הטיימר הושהה (' + fmt(elapsed(run) / 60000) + ')'); }
    else if (act === 'resume') { if (!run || run.at) return; await sset('x:tmrun', { at: Date.now(), acc: run.acc || 0, day: run.day, startedAt: run.startedAt }); toast('▶ ממשיכים'); }
    else if (act === 'stop' || act === 'cancel') {
      await sset('x:tmrun', null);
      if (act === 'stop' && run) {
        var mins = Math.round(elapsed(run) / 60000);
        if (mins >= 1 && window.SDX && SDX.addTimerEntry) {
          var end = nowMin(), s = hhmm(end - mins);
          await SDX.addTimerEntry(run.day || today, s, hhmm(end), note || '');
          toast('נשמרו ' + fmt(mins) + ' שעות לימוד', 'success');
        }
      }
    }
    if (window.SDA && SDA.state && document.getElementById('kl-tbar')) renderQuick();
  }
  async function arriveSeder(id, at) {
    var today = Hebcal.todayKey();
    try { await Model.loadSettings(); await Model.loadMonth(today.slice(0, 7)); } catch (e) {}
    var ids = Model.sederIdsOn(today) || [];
    if (!id) {
      var now = nowMin(), best = null, bestD = 1e9;
      ids.forEach(function (x) { var d = Model.defFor(x, today), s = toMin(d.start), e = toMin(d.end); if (s == null) return; var dist = now < s ? s - now : (e != null && now <= e ? 0 : now - e); if (dist < bestD) { bestD = dist; best = x; } });
      id = best;
    }
    if (!id) return toast('אין סדר היום', 'error');
    var ok = await Model.recordArrival(today, id, at || hhmm(nowMin()));
    toast(ok ? 'נרשמה הגעה ל' + sederLabel(id) + ' ב־' + (at || hhmm(nowMin())) : 'ל' + sederLabel(id) + ' כבר נרשמה הגעה', ok ? 'success' : null);
    if (window.SDA && SDA.refresh) SDA.refresh();
  }
  /** סרגל מהיר בראש התוסף: טיימר + נכנסתי לסדר. */
  async function renderQuick() {
    var slot = document.getElementById('kl-tbar'); if (!slot) return;
    var run = await timerRun(), on = run && (run.at || run.acc);
    slot.innerHTML = '<button type="button" class="kl-qbtn' + (on ? (run.at ? ' is-run' : ' is-pause') : '') + '" id="kl-qbtn" title="טיימר ונכנסתי לסדר">⏱ <span id="kl-qclock">' + (on ? fmtClock(elapsed(run)) : 'טיימר') + '</span> ▾</button>' +
      '<div class="kl-qmenu is-hidden" id="kl-qmenu">' +
      (!on ? '<button type="button" data-kq="start">▶ התחלה</button>' : (run.at ? '<button type="button" data-kq="pause">⏸ השהיה</button>' : '<button type="button" data-kq="resume">▶ המשך</button>') + '<button type="button" data-kq="stop">⏹ עצירה ושמירה</button><button type="button" data-kq="cancel">✕ ביטול בלי לשמור</button>') +
      '<hr>' + (function () { var t = Hebcal.todayKey(), ids = []; try { ids = Model.sederIdsOn(t) || []; } catch (e) {} return ids.map(function (id) { return '<button type="button" data-kqin="' + esc(id) + '">נכנסתי ל' + esc(sederLabel(id)) + ' עכשיו</button>'; }).join(''); })() +
      '<button type="button" data-kqat="1">נכנסתי לסדר בשעה…</button></div>';
    clearInterval(renderQuick.t);
    if (run && run.at) renderQuick.t = setInterval(function () { var c = document.getElementById('kl-qclock'); if (c) c.textContent = fmtClock(elapsed(run)); }, 1000);
  }
  function fmtClock(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
  /** לחיצה על הכפתור בסרגל של הקורא באוצריא (גם מדף הרקע). */
  async function toolbar(d) {
    if (!d || !d.itemId || d.itemId.indexOf('kl-') !== 0) return false;
    var last = await sget('k:tbclick'); var stamp = d.itemId + ':' + Math.floor(Date.now() / 3000);
    if (last === stamp) return true; await sset('k:tbclick', stamp);
    if (!loaded) await loadConf();
    var id = d.itemId;
    if (id === 'kl-timer') { var run = await timerRun(); return timerOp(run && (run.at || run.acc) ? (run.at ? 'pause' : 'resume') : 'start'); }
    if (id === 'kl-start') return timerOp('start');
    if (id === 'kl-pause') return timerOp('pause');
    if (id === 'kl-resume') return timerOp('resume');
    if (id === 'kl-stop') return timerOp('stop', d.currentRef ? 'לימוד ב' + d.currentRef : '');
    if (id === 'kl-in') return arriveSeder(null, null);
    if (id === 'kl-in-at' || id === 'kl-open') { try { await Otzaria.call('plugin.openSelf', { param: { view: id === 'kl-in-at' ? 'month' : 'hesbon' } }); } catch (e) {} return true; }
    return true;
  }

  // -------------------------------------------------------------- reminders
  function hashId(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return 700000 + Math.abs(h) % 200000; }
  async function remindAt(key, time, title, body, tag) {
    var iso = key + 'T' + (time || '09:00') + ':00';
    var when = new Date(iso); if (isNaN(when) || when.getTime() < Date.now() + 30000) return;
    if (conf.remind.system && !window.SD_STANDALONE) {
      try { await Otzaria.call('notifications.cancel', { id: hashId(tag) }); } catch (e) {}
      try { await Otzaria.call('notifications.scheduleSystem', { title: title, body: body, scheduledTime: when.toISOString(), id: hashId(tag) }); } catch (e) {}
    }
    if (conf.remind.calendar && !window.SD_STANDALONE) {
      try { await Otzaria.call('publishedData.upsert', { type: 'calendar.event', scope: 'global', key: 'kollel:' + tag, payload: { title: title, startsAt: iso, source: 'אברך', importance: 'normal', description: body } }); } catch (e) {}
    }
  }
  async function scheduleReminders() {
    if (!loaded) await loadConf();
    var today = Hebcal.todayKey(), n = 0;
    if (conf.remind.submit) {
      for (var i = 0; i < 70; i++) {
        var k = addDays(today, i), day = conf.remind.submitCal === 'hebrew' ? Hebcal.hebrewOf(k).day : Hebcal.keyToYmd(k).day;
        if (day === +conf.remind.submitDay) { await remindAt(k, conf.remind.submitTime, 'אברך: להגיש את דף שמירת הסדרים', 'הדף מוכן בתוסף ״אברך״ ← סיכום ← הורדה', 'submit:' + k); n++; }
      }
    }
    for (var d = 0; d < 7; d++) {
      var kk = addDays(today, d);
      for (var t = 0; t < conf.tasks.length; t++) { var tk = conf.tasks[t]; if (tk.time && tasksFor(kk).indexOf(tk) >= 0) { await remindAt(kk, tk.time, 'אברך: ' + tk.title, tk.seder ? sederLabel(tk.seder) : 'משימת לימוד', 'task:' + tk.id + ':' + kk); n++; } }
    }
    for (var j = 0; j < conf.notes.length; j++) { var nt = conf.notes[j]; if (nt.due && !nt.done) { await remindAt(nt.due, '19:00', 'אברך: לסכם — ' + nt.title, nt.target || '', 'note:' + j + ':' + nt.due); n++; } }
    return n;
  }
  async function bgAlerts() {
    if (!loaded) await loadConf();
    var today = Hebcal.todayKey(), mark = await sget('k:alerted'); if (mark === today) return;
    var msgs = [];
    conf.notes.forEach(function (n) { if (n.due && !n.done && n.due <= today) msgs.push('לסכם: ' + n.title); });
    var y = addDays(today, -1); await loadDays([y]);
    try { await Model.loadRange([y]); } catch (e) {}
    if (conf.hesbon.tips) conflicts(y).slice(0, 2).forEach(function (c) { msgs.push('אתמול: ' + c); });
    if (!msgs.length) return;
    await sset('k:alerted', today);
    for (var i = 0; i < msgs.length; i++) { try { await Otzaria.call('notifications.showInApp', { message: 'אברך: ' + msgs[i], type: 'info' }); } catch (e) {} }
  }

  // ------------------------------------------------------------------ backup
  async function allData() {
    var out = { kollel: VERSION, at: new Date().toISOString(), storage: {} };
    try { var r = await Otzaria.call('storage.list', {}); var keys = unwrap(r) || []; if (keys.keys) keys = keys.keys;
      for (var i = 0; i < keys.length; i++) { if (/^(k:tbclick|k:alerted|x:alerted)$/.test(keys[i])) continue; out.storage[keys[i]] = await sget(keys[i]); }
    } catch (e) {}
    if (!Object.keys(out.storage).length) { try { out.model = await Model.exportAll(); } catch (e) {} }
    return out;
  }
  async function backupList() {
    if (window.SD_STANDALONE) return [];
    try { var r = unwrap(await Otzaria.call('fs.listDir', { path: 'backups' })); return ((r && r.entries) || []).map(function (e) { return e.name || e; }).filter(function (n) { return /\.json$/.test(n); }).sort().reverse(); } catch (e) { return []; }
  }
  async function backupNow(silent) {
    var data = JSON.stringify(await allData());
    if (window.SD_STANDALONE) { Exporter.downloadText('kollel-backup-' + Hebcal.todayKey() + '.json', data, 'application/json'); return true; }
    try {
      try { await Otzaria.call('fs.makeDir', { path: 'backups' }); } catch (e) {}
      var r = await Otzaria.call('fs.writeFile', { path: 'backups/kollel-' + Hebcal.todayKey() + '.json', content: data });
      if (!r || r.success === false) throw new Error('write');
      conf.backup.last = dayName(Hebcal.todayKey()); await saveConf();
      var list = await backupList();
      for (var i = +conf.backup.keep || 8; i < list.length; i++) { try { await Otzaria.call('fs.deleteEntry', { path: 'backups/' + list[i] }); } catch (e) {} }
      if (!silent) toast('הגיבוי נשמר', 'success');
      return true;
    } catch (e) { if (!silent) toast('הגיבוי נכשל', 'error'); return false; }
  }
  async function autoBackup() {
    if (!loaded) await loadConf();
    var a = conf.backup.auto; if (!a || a === 'off' || window.SD_STANDALONE) return;
    var list = await backupList(), last = list[0] ? list[0].replace(/^kollel-|\.json$/g, '') : '';
    var gap = a === 'daily' ? 1 : a === 'weekly' ? 7 : 30;
    if (!last || Hebcal.keyToAbsolute(Hebcal.todayKey()) - Hebcal.keyToAbsolute(last) >= gap) await backupNow(true);
  }
  async function restoreData(obj) {
    if (!obj || typeof obj !== 'object') return toast('קובץ לא תקין', 'error');
    var ok = window.confirm('השחזור יחליף את כל הנתונים הנוכחיים בנתונים מהגיבוי. להמשיך?');
    if (!ok) return;
    if (obj.storage) { for (var k in obj.storage) await sset(k, obj.storage[k]); }
    else if (obj.model || obj.version) { try { await Model.importAll(obj.model || obj); } catch (e) { return toast('השחזור נכשל', 'error'); } }
    toast('השחזור הושלם — התוסף נטען מחדש', 'success');
    setTimeout(function () { location.reload(); }, 800);
  }

  // ------------------------------------------------------------------ exports
  async function exportFor(kind) {
    var key = window.SDA && SDA.state && SDA.state.view === 'month' ? Hebcal.todayKey() : (hDay || Hebcal.todayKey());
    var keys = await monthKeys(key), me = (await sget('k:me')) || {};
    try { await Model.loadRange(keys); } catch (e) {}
    if (window.SDX && SDX.loadDays) await SDX.loadDays(keys);
    await loadDays(keys);
    var label = Hebcal.monthLabel(S().calendarKind || 'hebrew', Hebcal.monthOf(S().calendarKind || 'hebrew', key).year, Hebcal.monthOf(S().calendarKind || 'hebrew', key).month);
    var rows;
    if (kind === 'chavura') {
      rows = [[label + (me.name ? ' — ' + me.name : '')], ['תאריך בחודש', 'יום בשבוע', 'סך הכל', 'מוסר (V)']];
      var tot = 0;
      keys.forEach(function (k) { var m = SDX.dayMinutes(k); tot += m; rows.push([heb(k), DOW[Hebcal.weekday(k)], m ? fmt(m) : '', musarDone(k) ? 'V' : '']); });
      rows.push([], ['סך הכל בחודש', '', fmt(tot), '']);
    } else {
      rows = [['תאריך ISO', 'תאריך עברי', 'יום בשבוע', 'סדר', 'כניסה', 'יציאה', 'הפסקות (דקות)', 'תענית דיבור', 'מוסר בוקר', 'מוסר ערב', 'הערה']];
      keys.forEach(function (k) {
        var mk = SDX.marksOf ? SDX.marksOf(k) : {};
        (Model.sederIdsOn(k) || []).forEach(function (id) {
          var rec = Model.sederRecord(k, id) || {}, ev = rec.events || [], ins = ev.filter(function (e) { return e.k === 'in'; }), outs = ev.filter(function (e) { return e.k === 'out'; });
          var brk = 0; for (var i = 0; i < outs.length && i + 1 < ins.length; i++) { var a = toMin(outs[i].t), b = toMin(ins[i + 1].t); if (a != null && b != null && b > a) brk += b - a; }
          var td = Object.keys(mk).some(function (x) { return /taanad|תענ/.test(x) && (x.indexOf('@') < 0 || x.split('@')[1] === id); });
          rows.push([k, heb(k), 'יום ' + DOW[Hebcal.weekday(k)], sederLabel(id).replace(/^סדר\s*/, ''), ins[0] ? ins[0].t : '', outs.length ? outs[outs.length - 1].t : '', brk || '', td ? 'כן' : (ev.length ? 'לא' : ''),
            mk.musarAm ? 'כן' : '', mk.musarPm ? 'כן' : '', rec.absent ? 'חיסור' : (rec.note || '')]);
        });
      });
    }
    var bytes = Exporter.buildXlsx([{ name: kind === 'chavura' ? 'טבלה חודשית' : 'דוח נוכחות', rows: rows }]);
    Exporter.download(cleanFile('אברך - ' + (kind === 'chavura' ? 'טבלה חודשית' : 'דוח נוכחות') + ' - ' + label + (me.name ? ' - ' + me.name : '') + '.xlsx'), bytes, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  }
  async function mailSummary() {
    if (!conf.email.to) return toast('נא למלא כתובת מייל', 'error');
    var key = Hebcal.todayKey(), keys = await monthKeys(key);
    try { await Model.loadRange(keys); } catch (e) {}
    if (window.SDX && SDX.loadDays) await SDX.loadDays(keys);
    var tot = 0, lines = [];
    keys.forEach(function (k) { if (k > key) return; var m = SDX.dayMinutes(k); tot += m; if (m) lines.push(heb(k) + ' (' + DOW_S[Hebcal.weekday(k)] + '): ' + fmt(m)); });
    var body = 'סיכום לימוד — ' + Hebcal.monthLabel(S().calendarKind || 'hebrew', Hebcal.monthOf(S().calendarKind || 'hebrew', key).year, Hebcal.monthOf(S().calendarKind || 'hebrew', key).month) + '\n\nסך הכל: ' + fmt(tot) + ' שעות\n\n' + lines.join('\n') + '\n\n— נשלח מהתוסף ״אברך״';
    try { var r = await Otzaria.call('feedback.sendEmail', { to: conf.email.to, subject: 'סיכום לימוד — אברך', body: body }); if (r && r.success !== false && unwrap(r) !== false) return toast('נשלח', 'success'); } catch (e) {}
    try { await navigator.clipboard.writeText(body); } catch (e) {}
    openUrl('mailto:' + encodeURIComponent(conf.email.to) + '?subject=' + encodeURIComponent('סיכום לימוד — אברך') + '&body=' + encodeURIComponent(body));
  }
  async function report() {
    // 0.0.5: כל עוד התוסף אינו בחנות, דיווח דרך אוצריא לא מגיע לאף אחד — רק GitHub
    return openUrl(REPO + '/issues/new?labels=kollel');
  }

  // ------------------------------------------------------------------ views
  var KTABS = [['hesbon', 'בואו חשבון'], ['kollelim', 'מסגרות'], ['me', 'פרטים אישיים'], ['settings', 'הגדרות']];
  function renderTabs() {
    var nav = document.getElementById('view-tabs'); if (!nav) return;
    var first = nav.firstElementChild;
    var b = nav.querySelector('[data-view="k-hesbon"]');
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'tab'; b.setAttribute('data-view', 'k-hesbon'); b.textContent = 'בואו חשבון'; nav.insertBefore(b, first); }
    var month = nav.querySelector('[data-view="month"]'); if (month) month.textContent = 'שמירת סדרים';
    var sset_ = nav.querySelector('[data-view="settings"]'); if (sset_) { sset_.textContent = 'הגדרות סדרים'; sset_.classList.remove('kl-hide-tab'); }
    ['kollelim', 'me'].forEach(function (t) {
      if (!nav.querySelector('[data-view="k-' + t + '"]')) { var x = document.createElement('button'); x.type = 'button'; x.className = 'tab kl-more'; x.setAttribute('data-view', 'k-' + t); x.textContent = t === 'me' ? 'פרטים אישיים' : 'מסגרות'; nav.appendChild(x); }
    });
    if (!nav.querySelector('[data-view="k-settings"]')) { var s2 = document.createElement('button'); s2.type = 'button'; s2.className = 'tab'; s2.setAttribute('data-view', 'k-settings'); s2.textContent = 'הגדרות'; nav.appendChild(s2); }
    var view = document.getElementById('kl-view');
    if (!view) { view = document.createElement('section'); view.className = 'view is-hidden'; view.id = 'kl-view'; document.getElementById('content').appendChild(view); }
    var bar = document.querySelector('.topbar');
    if (bar && !document.getElementById('kl-tbar')) { var q = document.createElement('div'); q.id = 'kl-tbar'; q.className = 'kl-tbar'; var tabs = document.getElementById('view-tabs'); bar.insertBefore(q, tabs); renderQuick(); }
    var title = document.querySelector('.topbar-title'); if (title && !title.dataset.kl) { title.dataset.kl = 1; title.innerHTML = logoSvg(26) + '<span>אברך</span>'; }
    document.title = 'אברך';
  }
  var current = null;
  // 0.0.3: הסדרים הגמישים מוצגים גם בעמוד ״הגדרות סדרים״ (שמירת סדרים), ומתעדכנים מיד בהוספה ובמחיקה
  async function injectFlex() {
    var body = document.getElementById('settings-body'); if (!body) return;
    var old = document.getElementById('kl-flex-in-settings'); if (old) old.remove();
    var d = document.createElement('div'); d.id = 'kl-flex-in-settings';
    d.className = 'card'; d.innerHTML = '<h3 class="card-title">סדרים גמישים</h3><p class="muted">סדר בלי שעה קבועה (סדר ג׳, שישי־שבת, חבורה) — נספר לפי הזמן שמסמנים. ההוספה והמחיקה מתעדכנות מיד.</p>' + await settingsPage('flex');
    body.appendChild(d);
  }
  function reFlex() { return document.getElementById('kl-flex-in-settings') && current === 'settings' ? injectFlex() : renderX('settings'); }
  document.addEventListener('click', function (e) {   // 0.0.5: מלוח שמירת הסדרים — ״📝״ ליום → בואו חשבון של אותו יום
    var b = e.target && e.target.closest && e.target.closest('[data-khday]'); if (!b) return;
    e.preventDefault(); e.stopPropagation(); hDay = b.dataset.khday; SDA.setView('k-hesbon');
  }, true);
  // 0.0.7: ״הוספת סדר״ — בחירה בין סדר עם שעות קבועות לסדר גמיש
  var addSederOk = false;
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('#add-seder'); if (!b) return;
    if (addSederOk) { addSederOk = false; return; }
    e.preventDefault(); e.stopPropagation();
    var opt = function (v, t, d, on) { return '<label class="kl-addopt"><input type="radio" name="kladd" value="' + v + '"' + (on ? ' checked' : '') + '> <b>' + t + '</b><br><span class="muted">' + d + '</span></label>'; };
    dialog('הוספת סדר', opt('hours', 'סדר עם שעות קבועות', 'שעת התחלה וסיום — נכנס ללוח שמירת הסדרים, עם איחורים ויציאות.', true) +
      opt('g', 'סדר ג׳ גמיש', 'בערב, בלי שעה קבועה (<span class="ltr">19:00–02:00</span>, לפחות <span class="ltr">1:45</span>).') + opt('fs', 'שישי־שבת גמיש', 'עד 5 שעות.') + opt('', 'סדר גמיש אחר', 'שם ומשך לבחירתכם — נספר לפי הזמן שמסמנים.'),
      [['ביטול', null], ['המשך', 'ok']], null, function (box) {
        var c = box.querySelector('input[name="kladd"]:checked'), v = c ? c.value : 'hours';
        setTimeout(function () {
          if (v === 'hours') { addSederOk = true; var ab = document.getElementById('add-seder'); if (ab) ab.click(); return; }
          var t = document.createElement('button'); t.type = 'button'; t.hidden = true; t.setAttribute('data-kflexnew', v); document.body.appendChild(t); t.click(); t.remove();
        }, 0);
      });
  }, true);
  function onView(v) {
    current = v;
    var view = document.getElementById('kl-view'); if (!view) return;
    var isK = v.indexOf('k-') === 0;
    view.classList.toggle('is-hidden', !isK);
    if (isK) renderX(v.slice(2));
  }
  function renderX(name) {
    var view = document.getElementById('kl-view'); if (!view) return;
    if (name === 'hesbon') return renderHesbon(view);
    if (name === 'kollelim') return renderKollelim(view);
    if (name === 'me') return renderMe(view);
    if (name === 'settings') return renderSettings(view);
  }

  // ------------------------------------------------------------------ wiring
  function paintAt(el) {
    if (!el || !el.dataset || el.dataset.kslot == null) return;
    var key = hDay, ym = key.slice(0, 7), m = store['k:sl:' + ym] = store['k:sl:' + ym] || {};
    m[key] = m[key] || {};
    if (brush) m[key][el.dataset.kslot] = brush; else delete m[key][el.dataset.kslot];
    var c = brush && catById(brush);
    el.classList.remove('is-auto');
    if (c) el.style.setProperty('--c', c.color); else el.style.removeProperty('--c');
  }
  function wire() {
    document.addEventListener('pointerdown', function (e) {
      var s = e.target.closest && e.target.closest('[data-kslot]'); if (!s) return;
      e.preventDefault(); painting = true; paintAt(s);
    });
    document.addEventListener('pointerover', function (e) { if (!painting) return; var s = e.target.closest && e.target.closest('[data-kslot]'); if (s) paintAt(s); });
    document.addEventListener('pointerup', async function () {
      if (!painting) return; painting = false;
      var ym = hDay.slice(0, 7), m = store['k:sl:' + ym] || {}; if (m[hDay] && !Object.keys(m[hDay]).length) delete m[hDay];
      await saveM('k:sl:', ym); renderX('hesbon');
    });
    document.addEventListener('click', async function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var b;
      if (!t.closest('#kl-tbar')) { var mm = document.getElementById('kl-qmenu'); if (mm) mm.classList.add('is-hidden'); }
      if ((b = t.closest('#kl-qbtn'))) { document.getElementById('kl-qmenu').classList.toggle('is-hidden'); return; }
      if ((b = t.closest('[data-kq]'))) return timerOp(b.dataset.kq);
      if ((b = t.closest('[data-kqin]'))) return arriveSeder(b.dataset.kqin, null);
      if (t.closest('[data-kqat]')) {
        var ids = []; try { ids = Model.sederIdsOn(Hebcal.todayKey()) || []; } catch (x) {}
        return dialog('נכנסתי לסדר בשעה', '<div class="field-row"><select id="kl-ats">' + ids.map(function (id) { return '<option value="' + esc(id) + '">' + esc(sederLabel(id)) + '</option>'; }).join('') + '</select><input type="time" id="kl-att" value="' + hhmm(nowMin()) + '"></div>',
          [['ביטול', null], ['רישום', 'ok']], null, function (box) { return arriveSeder(box.querySelector('#kl-ats').value, box.querySelector('#kl-att').value); });
      }
      if ((b = t.closest('[data-kday]'))) { var d = +b.dataset.kday; hDay = d === 0 ? Hebcal.todayKey() : addDays(hDay, d); return renderX('hesbon'); }
      if ((b = t.closest('[data-kbrush]'))) { brush = b.dataset.kbrush; document.querySelectorAll('[data-kbrush]').forEach(function (x) { x.classList.toggle('is-on', x === b); }); return; }
      if ((b = t.closest('[data-kgo]'))) {
        var g = b.dataset.kgo.split(':');
        if (g[0] === 'settings') { if (g[1]) setPage = g[1]; return SDA.setView('k-settings'); }
        if (g[0] === 'sdsettings') return SDA.setView('settings');
      }
      if ((b = t.closest('[data-kurl]'))) return openUrl(b.dataset.kurl);
      if ((b = t.closest('[data-kopen]'))) return openTarget(b.dataset.kopen);
      if ((b = t.closest('[data-krel]'))) return openRelated(b.dataset.krel);
      if ((b = t.closest('[data-kpage]'))) { setPage = b.dataset.kpage; return renderX('settings'); }
      if ((b = t.closest('[data-kkol]'))) { var kk = b.dataset.kkol.split(':'); return kollelAction(kk[0], +kk[1]); }
      if (t.closest('[data-kmesave]')) return meAction('save');
      if (t.closest('[data-kmeprint]')) return meAction('print');
      if (t.closest('[data-kmehtml]')) return meAction('html');
      if ((b = t.closest('[data-kexport]'))) return exportFor(b.dataset.kexport);
      if (t.closest('[data-kreport]')) return report();
      if (t.closest('[data-kmail]')) return mailSummary();
      if (t.closest('[data-kremindnow]')) { var n = await scheduleReminders(); return toast('תוזמנו ' + n + ' תזכורות', 'success'); }
      if ((b = t.closest('[data-ktrack]'))) { conf.track.kind = 'chavura'; conf.track.hours = +b.dataset.ktrack; conf.track.monthTarget = conf.track.hours === 10 ? 150 : 130; await saveConf(); toast('הוגדר מסלול ' + conf.track.hours + ' שעות', 'success'); if (window.SDX && SDX.setGoalHours) await SDX.setGoalHours(conf.track.hours); return renderX('settings'); }
      if ((b = t.closest('[data-kbak]'))) {
        var a = b.dataset.kbak;
        if (a === 'now') { await backupNow(false); return renderX('settings'); }
        if (a === 'download') { Exporter.downloadText('kollel-backup-' + Hebcal.todayKey() + '.json', JSON.stringify(await allData()), 'application/json'); return; }
        if (a === 'import') {
          if (window.SD_STANDALONE) { var fi = document.createElement('input'); fi.type = 'file'; fi.accept = '.json'; fi.onchange = function () { var r = new FileReader(); r.onload = function () { try { restoreData(JSON.parse(r.result)); } catch (x) { toast('קובץ לא תקין', 'error'); } }; r.readAsText(fi.files[0]); }; fi.click(); return; }
          try { var pick = unwrap(await Otzaria.call('fs.pickUserFile', { title: 'בחירת קובץ גיבוי', extensions: ['json'] })); if (!pick || pick.cancelled) return; var rd = unwrap(await Otzaria.call('fs.readTextFile', { token: pick.token })); var txt = typeof rd === 'string' ? rd : rd && (rd.content || rd.text); if (txt) return restoreData(JSON.parse(txt)); } catch (x) {}
          return toast('לא ניתן לקרוא את הקובץ — אפשר לשחזר גם מ״הגדרות סדרים ← שחזור״', 'error');
        }
        if (a.indexOf('restore:') === 0) { try { var rf = unwrap(await Otzaria.call('fs.readFile', { path: 'backups/' + a.slice(8) })); return restoreData(JSON.parse(rf.content)); } catch (x) { return toast('השחזור נכשל', 'error'); } }
      }
      // flex
      if ((b = t.closest('[data-kflexamt]'))) { var fid = b.dataset.kflexamt, v = parseHM(document.getElementById('kl-fa-' + fid).value); if (v == null) return toast('כתבו כך: 1:45', 'error'); await flexEdit(fid, function (r) { r.m = v; }); return renderX('hesbon'); }
      if ((b = t.closest('[data-kflexadd]'))) { var f2 = b.dataset.kflexadd, s1 = document.getElementById('kl-fs-' + f2).value, e1 = document.getElementById('kl-fe-' + f2).value; if (!s1 || !e1) return toast('נא למלא שעות', 'error'); await flexEdit(f2, function (r) { (r.list = r.list || []).push({ s: s1, e: e1 }); }); return renderX('hesbon'); }
      if ((b = t.closest('[data-kflexdel]'))) { var p = b.dataset.kflexdel.split(':'); await flexEdit(p[0], function (r) { (r.list || []).splice(+p[1], 1); }); return renderX('hesbon'); }
      if ((b = t.closest('[data-kflexnow]'))) { var f3 = b.dataset.kflexnow; await flexEdit(f3, function (r) { if (r.open) { (r.list = r.list || []).push({ s: r.open, e: hhmm(nowMin()) }); delete r.open; } else r.open = hhmm(nowMin()); }); return renderX('hesbon'); }
      if ((b = t.closest('[data-kflexnew]'))) {
        var kind = b.dataset.kflexnew;
        conf.flex.push(kind === 'g' ? { id: uid(), name: 'סדר ג׳', from: '19:00', to: '02:00', min: 105, max: 0, days: [0, 1, 2, 3, 4], mode: 'times' } :
          kind === 'fs' ? { id: uid(), name: 'שישי־שבת', from: '', to: '', min: 0, max: 300, days: [5, 6], mode: 'amount' } : { id: uid(), name: 'סדר גמיש', from: '', to: '', min: 0, max: 0, days: null, mode: 'times' });
        await saveConf(); return reFlex();
      }
      if ((b = t.closest('[data-kflexrm]'))) { conf.flex.splice(+b.dataset.kflexrm, 1); await saveConf(); return reFlex(); }
      if (t.closest('[data-kflexsave]')) {
        conf.flex.forEach(function (f, i) {
          function g(n) { var el = document.querySelector('[data-kflex="' + n + ':' + i + '"]'); return el ? el.value : ''; }
          f.name = g('name') || f.name; f.from = g('from'); f.to = g('to'); f.min = parseHM(g('min')) || 0; f.max = parseHM(g('max')) || 0; f.mode = g('mode') || 'times';
          var ds = []; for (var w = 0; w < 7; w++) { var c = document.querySelector('[data-kflexday="' + i + ':' + w + '"]'); if (c && c.checked) ds.push(w); } f.days = ds.length === 7 ? null : ds;
        });
        await saveConf(); return toast('נשמר', 'success');
      }
      // tasks
      if (t.closest('[data-ktknew]')) { conf.tasks.push({ id: uid(), title: '', days: null, seder: '', date: '', time: '', link: '' }); await saveConf(); return renderX('settings'); }
      if ((b = t.closest('[data-ktkrm]'))) { conf.tasks.splice(+b.dataset.ktkrm, 1); await saveConf(); return renderX('settings'); }
      if (t.closest('[data-ktksave]')) {
        conf.tasks.forEach(function (tk, i) {
          ['title', 'seder', 'date', 'time', 'link'].forEach(function (n) { var el = document.querySelector('[data-ktk="' + n + ':' + i + '"]'); if (el) tk[n] = el.value.trim(); });
          var ds = []; for (var w = 0; w < 7; w++) { var c = document.querySelector('[data-ktkday="' + i + ':' + w + '"]'); if (c && c.checked) ds.push(w); } tk.days = ds.length === 7 ? null : ds;
        });
        conf.tasks = conf.tasks.filter(function (x) { return x.title; });
        await saveConf(); scheduleReminders().catch(function () {}); return toast('נשמר', 'success');
      }
      // notes
      if (t.closest('[data-kntnew]')) { conf.notes.push({ title: '', target: '', due: '', done: false }); await saveConf(); return renderX('settings'); }
      if ((b = t.closest('[data-kntrm]'))) { conf.notes.splice(+b.dataset.kntrm, 1); await saveConf(); return renderX('settings'); }
      if ((b = t.closest('[data-kntpick]'))) {
        try { var pk = unwrap(await Otzaria.call('fs.pickUserFile', { title: 'בחירת קובץ הסיכום', extensions: ['docx', 'doc', 'pdf', 'txt', 'rtf', 'odt'] })); var pth = pk && (pk.path || pk.name); if (pth) document.querySelector('[data-knt="target:' + b.dataset.kntpick + '"]').value = pth; } catch (x) { toast('לא ניתן לבחור קובץ — אפשר להדביק את הנתיב', 'error'); }
        return;
      }
      if (t.closest('[data-kntsave]')) {
        conf.notes.forEach(function (n, i) { ['title', 'target', 'due'].forEach(function (k) { var el = document.querySelector('[data-knt="' + k + ':' + i + '"]'); if (el) n[k] = el.value.trim(); }); });
        conf.notes = conf.notes.filter(function (x) { return x.title || x.target; });
        await saveConf(); scheduleReminders().catch(function () {}); return toast('נשמר', 'success');
      }
      // categories
      if (t.closest('[data-kcatadd]')) { conf.cats.push({ id: uid(), name: 'קטגוריה', color: '#777777' }); await saveConf(); return renderX('settings'); }
      if ((b = t.closest('[data-kcatdel]'))) { conf.cats.splice(+b.dataset.kcatdel, 1); await saveConf(); return renderX('settings'); }
    }, true);
    document.addEventListener('change', async function (e) {
      if (e.target && e.target.dataset && e.target.dataset.kdate) { if (e.target.value) { hDay = e.target.value; return renderX('hesbon'); } return; }
      if (e.target && e.target.dataset && e.target.dataset.khnote) {   // 0.0.5: הערת היום
        var dk = e.target.dataset.khnote, nk = 'k:hnote:' + dk.slice(0, 7), nn = (await sget(nk)) || {};
        if (e.target.value.trim()) nn[dk] = e.target.value; else delete nn[dk];
        await sset(nk, nn); toast('נשמר', 'success'); return;
      }
      if (e.target && e.target.dataset && e.target.dataset.ktests !== undefined) {   // 0.0.4 (#114): מבחנים החודש לכל מסגרת
        var fl = (await sget('k:kollelim')) || [], fi = +e.target.dataset.ktests, ym0 = Hebcal.todayKey().slice(0, 7);
        if (fl[fi]) { fl[fi].tests = fl[fi].tests || {}; fl[fi].tests[ym0] = Math.max(0, +e.target.value || 0); await sset('k:kollelim', fl); return renderX('kollelim'); }
      }
      var t = e.target; if (!t || !t.dataset) return;
      if (t.dataset.kset) return saveSetInput(t);
      if (t.dataset.kcat) { var p = t.dataset.kcat.split(':'), c = conf.cats[+p[1]]; if (!c) return; c[p[0]] = t.type === 'checkbox' ? t.checked : t.value; return saveConf(); }
      if (t.dataset.ksum) { var q = t.dataset.ksum.split(':'); conf.sumCats[q[0]] = conf.sumCats[q[0]] || {}; conf.sumCats[q[0]][q[1]] = t.checked; return saveConf(); }
      if (t.dataset.ktask) {
        var key = hDay || Hebcal.todayKey(), ym = key.slice(0, 7); await loadM('k:td:', ym);
        var m = store['k:td:' + ym]; m[key] = m[key] || {}; if (t.checked) m[key][t.dataset.ktask] = true; else delete m[key][t.dataset.ktask];
        if (!Object.keys(m[key]).length) delete m[key];
        await saveM('k:td:', ym); t.closest('.kl-task').classList.toggle('is-done', t.checked); return;
      }
      if (t.dataset.knotedone) { conf.notes[+t.dataset.knotedone].done = t.checked; await saveConf(); return renderX('hesbon'); }
    });
  }

  // ------------------------------------------------------- month cell hook
  async function afterMonth(keys) {
    if (!keys || !conf.flex.length) return;
    await loadDays(keys);
    document.querySelectorAll('.cal-cell[data-day], tr[data-day]').forEach(function (el) {
      if (el.querySelector('.kl-fxb')) return;
      var k = el.dataset.day, fx = (store['k:fx:' + k.slice(0, 7)] || {})[k]; if (!fx) return;
      var html = Object.keys(fx).map(function (fid) { var f = conf.flex.filter(function (x) { return x.id === fid; })[0]; var m = flexOf(fx[fid]); if (!m) return ''; return '<span class="kl-fxb' + (f && f.min && m < f.min ? ' is-low' : '') + '" title="' + esc(flexName(fid)) + '">' + esc((f ? f.name : '').replace(/^סדר\s*/, '')) + ' ' + fmt(f && f.max ? Math.min(m, f.max) : m) + '</span>'; }).join('');
      var host = el.tagName === 'TR' ? el.lastElementChild : el; if (host && html) host.insertAdjacentHTML('beforeend', html);
    });
  }

  // ------------------------------------------------------------------ boot
  async function seed() {
    var changed = false;
    if (!conf.presetsSeeded && window.SDX && SDX.seedPresets) { await SDX.seedPresets(); conf.presetsSeeded = true; changed = true; }
    if (!conf.marksSeeded && window.SDX && SDX.seedMarks) { await SDX.seedMarks(); conf.marksSeeded = true; changed = true; }
    if (changed) await saveConf();
  }
  async function boot(payload) {
    await loadConf();
    if (!wire.done) { wire(); wire.done = true; }
    renderTabs(); applyLate(); applyBg();
    await seed();
    var param = payload && (payload.param || (payload.openParam));
    showSplash();
    var start = (param && param.view) ? param.view : conf.home;
    if (start === 'hesbon') SDA.setView('k-hesbon'); else if (start === 'month') SDA.setView('month');
    Otzaria.on('reader.toolbar_item_clicked', function (d) { toolbar(d).catch(function () {}); });
    Otzaria.on('plugin.page_opened', function (d) { var v = d && d.param && d.param.view; if (v === 'hesbon') SDA.setView('k-hesbon'); else if (v === 'month') SDA.setView('month'); });
    autoBackup().catch(function () {});
    scheduleReminders().catch(function () {});
    bgAlerts().catch(function () {});
  }
  async function bgBoot() {
    await loadConf();
    autoBackup().catch(function () {});
    scheduleReminders().catch(function () {});
    bgAlerts().catch(function () {});
  }

  return { VERSION: VERSION, injectFlex: injectFlex, boot: boot, bgBoot: bgBoot, onView: onView, renderTabs: renderTabs, catOn: catOn, fileLabel: fileLabel, toolbar: toolbar,
    timerOp: timerOp, renderQuick: renderQuick, flexMinutes: flexMinutes, loadDays: loadDays, afterMonth: afterMonth, conf: function () { return conf; },
    loadConf: loadConf, STANDALONE_URL: STANDALONE_URL, PLUGIN_URL: PLUGIN_URL, logoSvg: logoSvg, footer: footer, elapsed: elapsed, timerRun: timerRun };
})();
