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
  var VERSION = '0.0.9';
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
  function flexToday(key) { var w = Hebcal.weekday(key); return conf.flex.filter(function (f) { return (!f.since || key >= f.since) && (!f.days || !f.days.length || f.days.indexOf(w) >= 0); }); }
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

  // 0.0.9 (#126): תוסף ניסיוני — חלונית בפתיחה הראשונה, ושליחת תגובה דרך אוצריא (מה מיותר, מה חסר)
  function fbBody(intro) {
    return (intro ? '<p><b>זהו תוסף ניסיוני.</b> הוא פורסם כדי לשמוע מכם: מה מיותר, מה חסר, מה לא ברור. כל תגובה עוזרת.</p>' : '<p>מה מיותר, מה חסר, מה לא עובד — נשמח לשמוע.</p>') +
      '<div class="field-row kl-fr"><label>התגובה שלכם</label><textarea data-kfb rows="4" maxlength="3000" placeholder="למשל: חסר לי… / מיותר בעיניי… / לא הבנתי איך…"></textarea></div>' +
      '<p class="muted">התגובה נשלחת דרך אוצריא, בלי פרטים אישיים.</p>';
  }
  async function sendFb(text) {
    text = String(text || '').trim(); if (!text) { toast('נא לכתוב תגובה', 'error'); return false; }
    var details = 'תגובה על התוסף ״אברך״ ' + VERSION + ':\n' + text, ok = false;
    try { var r = await Otzaria.call('feedback.report', { details: details, reportType: 'suggestion' }); var v = unwrap(r); ok = !(r && r.success === false) && v !== 'cancelled'; } catch (e) { ok = false; }
    if (ok) toast('תודה! התגובה נשלחה.', 'success');
    else openUrl(REPO + '/issues/new?title=' + encodeURIComponent('אברך — תגובה') + '&body=' + encodeURIComponent(details));
    return true;
  }
  async function expNotice() {
    if (await sget('k:exp1')) return; await sset('k:exp1', 1);
    dialog('אברך — תוסף ניסיוני', fbBody(true), [['שליחת תגובה', 'send'], ['הבנתי', 'ok']], null, async function (box, act) {
      if (act === 'send') return sendFb(box.querySelector('[data-kfb]').value);
    });
  }
  function feedbackDialog() {
    dialog('תגובה על התוסף', fbBody(false), [['שליחה', 'send'], ['ביטול', '']], null, async function (box, act) { if (act === 'send') return sendFb(box.querySelector('[data-kfb]').value); });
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
  var AVRECH_LOGO = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB2aWV3Qm94PSIwIDAgMTIwIDEyMCI+CjxkZWZzPgo8bGluZWFyR3JhZGllbnQgaWQ9IndkIiB4MT0iMCIgeDI9IjEiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iIzhmNjIzNCIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzVmM2MxYyIvPjwvbGluZWFyR3JhZGllbnQ+CjxsaW5lYXJHcmFkaWVudCBpZD0iY3QiIHgxPSIwIiB5MT0iMCIgeDI9IjEiIHkyPSIxIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiMzNDM0M2MiLz48c3RvcCBvZmZzZXQ9Ii41NSIgc3RvcC1jb2xvcj0iIzE4MTgxZCIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzBjMGMwZiIvPjwvbGluZWFyR3JhZGllbnQ+CjxsaW5lYXJHcmFkaWVudCBpZD0idHIiIHgxPSIwIiB5MT0iMCIgeDI9IjAiIHkyPSIxIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiMyMDIwMjYiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMwZTBlMTEiLz48L2xpbmVhckdyYWRpZW50Pgo8cmFkaWFsR3JhZGllbnQgaWQ9InNrIiBjeD0iLjQyIiBjeT0iLjQiIHI9Ii43Ij48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNmNmRjYzAiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNkOWFkODYiLz48L3JhZGlhbEdyYWRpZW50Pgo8bGluZWFyR3JhZGllbnQgaWQ9ImJkIiB4MT0iMCIgeTE9IjAiIHgyPSIwIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjNGEzNDI0Ii8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMmMxZTE0Ii8+PC9saW5lYXJHcmFkaWVudD4KPC9kZWZzPgo8ZWxsaXBzZSBjeD0iNjIiIGN5PSIxMTMiIHJ4PSI1MiIgcnk9IjMuNiIgZmlsbD0iIzAwMCIgb3BhY2l0eT0iLjE0Ii8+CjwhLS0g15vXmdeh15Ag16LXpSAtLT4KPHBhdGggZD0iTTg2IDUwIEw5MCA1MCBMOTIgMTEwIEw4OCAxMTBaIiBmaWxsPSJ1cmwoI3dkKSIvPgo8cmVjdCB4PSI2NCIgeT0iNzciIHdpZHRoPSIyOCIgaGVpZ2h0PSI0LjUiIHJ4PSIxLjUiIGZpbGw9IiM2ZDQ2MjIiLz4KPHBhdGggZD0iTTY2IDgxIEw2OSA4MSBMNjggMTEwIEw2NSAxMTBaIiBmaWxsPSIjNWEzOTFiIi8+PHBhdGggZD0iTTg3IDgxIEw5MCA4MSBMOTEgMTEwIEw4OCAxMTBaIiBmaWxsPSIjNWEzOTFiIi8+CjwhLS0g16jXktec15nXmdedOiDXnteb16DXodeZ15nXnSDXqdeX15XXqNeZ150g15XXoNei15zXmdeZ150gLS0+CjxwYXRoIGQ9Ik04MCA3MyBRODEgODAgNzQgODEuNSBMNTcgODIgUTUyIDgxLjUgNTIuNSA3NyBRNTMgNzMuNSA1OCA3My41WiIgZmlsbD0idXJsKCN0cikiLz4KPHBhdGggZD0iTTUyLjUgNzcgUTUxIDc5IDUyIDg0IEw1NC41IDEwNiBMNjAgMTA2IEw1OSA4MyBRNTguNSA4MCA1NyA3OVoiIGZpbGw9InVybCgjdHIpIi8+CjxwYXRoIGQ9Ik01NCAxMDUgUTQ4IDEwNS41IDQ2IDEwOC41IFE0Ni41IDExMC42IDUwIDExMC42IEw2MSAxMTAuNSBMNjAuNSAxMDVaIiBmaWxsPSIjMDUwNTA2Ii8+CjwhLS0g16TXnNeSINeS15XXoyDXotec15nXldefIOKAlCDXoNeiINen15zXldeqINen15PXmdee15Qg15XXkNeX15XXqNeUICjXm9ee15Ug15HXnNeZ157XldeTKSwg15TXm9eZ16HXkCDXldeU16HXmNeg15PXqCDXoNep15DXqNeZ150g15HXnten15XXntedIC0tPgo8Zz4KPGFuaW1hdGVUcmFuc2Zvcm0gYXR0cmlidXRlTmFtZT0idHJhbnNmb3JtIiB0eXBlPSJyb3RhdGUiIHZhbHVlcz0iMCA3OSA4MDsgLTMuNSA3OSA4MDsgMCA3OSA4MCIgZHVyPSIyLjZzIiByZXBlYXRDb3VudD0iaW5kZWZpbml0ZSIgY2FsY01vZGU9InNwbGluZSIga2V5U3BsaW5lcz0iLjQ1IDAgLjU1IDE7IC40NSAwIC41NSAxIi8+CjwhLS0g157XoteZ15wg15DXqNeV15ogKNen16TXldeY15QpIC0tPgo8cGF0aCBkPSJNNjggNDQgUTgwIDQyIDg0IDUyIFE4NyA2MiA4NSA3NCBMODQgODIgUTcyIDg0IDYyIDgxIEw2MyA2NiBRNjEgNTIgNjggNDRaIiBmaWxsPSJ1cmwoI2N0KSIvPgo8cGF0aCBkPSJNNjYgNjAgUTcyIDYzIDc2IDYxIiBzdHJva2U9IiMzYzNjNDYiIHN0cm9rZS13aWR0aD0iLjYiIGZpbGw9Im5vbmUiLz4KPCEtLSDXpteV15XXkNeo15XXnyDXl9eV15zXpteUINec15HXoNeUIC0tPgo8cGF0aCBkPSJNNjYuNSA0NC41IEw3MC41IDUwLjUgTDczLjUgNDUuNSBMNzYuNiA1MCBMNzggNDQgUTcyIDQyIDY2LjUgNDQuNVoiIGZpbGw9IiNmN2Y3ZjUiLz4KPHBhdGggZD0iTTcwLjUgNTAuNSBMNzIgNTggTDczLjUgNTAuNVoiIGZpbGw9IiNlN2U3ZTMiLz4KPCEtLSDXlNeW16jXldeiINeQ15wg15TXodek16ggLS0+CjxwYXRoIGQ9Ik03MCA0OSBRNjIgNTUgNTUgNTYuNSBMNDQgNTUgUTQyLjUgNTcuOCA0NC4zIDU5LjYgTDU2IDYxLjUgUTY2IDYxIDczIDU1WiIgZmlsbD0iIzIwMjAyNyIvPgo8cGF0aCBkPSJNNDQuOCA1NC41IFE0MSA1NC44IDQwLjIgNTYuOCBRNDAuNiA1OS4yIDQzLjYgNTkuNCBRNDUuNiA1OC44IDQ1LjggNTdaIiBmaWxsPSJ1cmwoI3NrKSIvPgo8cGF0aCBkPSJNNDQgNTUuNCBMNDYuMiA1NS4yIiBzdHJva2U9IiNmM2YzZjAiIHN0cm9rZS13aWR0aD0iMS4zIi8+CjwhLS0g16jXkNepOiDXpNeg15nXnSwg15bXp9efLCDXpNeQ15XXqiAtLT4KPHBhdGggZD0iTTY0LjMgMzMgUTY0IDI1LjUgNzEgMjQuNSBRNzguNCAyNSA3OC42IDMyLjggUTc4LjggMzkuNSA3Mi44IDQxLjQgUTY2IDQxLjYgNjQuMyAzM1oiIGZpbGw9InVybCgjc2spIi8+CjxwYXRoIGQ9Ik02NC4zIDM0IFE2My4yIDQ0LjUgNzAuMiA0Ny42IFE3Ni44IDQ2IDc4LjQgMzcuNSBRNzUuNiA0MC42IDcxLjYgNDAuOCBRNjYuOCA0MC42IDY0LjMgMzRaIiBmaWxsPSJ1cmwoI2JkKSIvPgo8cGF0aCBkPSJNNzQuNiAyNy44IFE3Mi42IDMxLjUgNzQuNCAzNS40IFE3NiAzOC42IDc0LjIgNDIiIHN0cm9rZT0iIzJjMWUxNCIgc3Ryb2tlLXdpZHRoPSIxLjYiIGZpbGw9Im5vbmUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxlbGxpcHNlIGN4PSI3Ni40IiBjeT0iMzIiIHJ4PSIxLjYiIHJ5PSIyLjMiIGZpbGw9IiNlM2I4OTIiLz4KPHBhdGggZD0iTTY1LjQgMzAuMiBRNjYuOSAyOS40IDY4LjIgMzAiIHN0cm9rZT0iIzNhMjgxYiIgc3Ryb2tlLXdpZHRoPSIuNTUiIGZpbGw9Im5vbmUiLz4KPGVsbGlwc2UgY3g9IjY2LjYiIGN5PSIzMS42IiByeD0iLjgiIHJ5PSIuNTUiIGZpbGw9IiMyYTFkMTIiLz4KPHBhdGggZD0iTTY0LjEgMzIuNiBRNjIuNiAzNC42IDYzLjkgMzUuNSIgc3Ryb2tlPSIjYzg5Yzc2IiBzdHJva2Utd2lkdGg9Ii43IiBmaWxsPSJub25lIi8+CjxwYXRoIGQ9Ik02NS42IDM3LjYgUTY3IDM4LjIgNjguNCAzNy44IiBzdHJva2U9IiM4YTVhNDAiIHN0cm9rZS13aWR0aD0iLjUiIGZpbGw9Im5vbmUiLz4KPCEtLSDXm9eV15HXoiDXqdeX15XXqCDXqNeX15Eg16nXldec15nXmdedIC0tPgo8cGF0aCBkPSJNNTguOCAyNS42IFE3MS41IDIyLjYgODQuMiAyNi4yIFE4NSAyNy42IDgzLjIgMjcuOSBRNzEuNCAyNS41IDU5LjYgMjcuNiBRNTcuOSAyNi45IDU4LjggMjUuNloiIGZpbGw9IiMwNzA3MDkiLz4KPHBhdGggZD0iTTYzLjIgMjUuMyBRNjIuOCAxNi40IDcxLjIgMTUuNCBRODAgMTYuMiA3OS42IDI1LjYgUTcxLjMgMjMuOCA2My4yIDI1LjNaIiBmaWxsPSIjMGQwZDExIi8+CjxwYXRoIGQ9Ik02Ni42IDE2LjggUTcxLjQgMTkuNCA3Ni4yIDE2LjkiIHN0cm9rZT0iIzI2MjYyZSIgc3Ryb2tlLXdpZHRoPSIuOSIgZmlsbD0ibm9uZSIvPgo8cGF0aCBkPSJNNjMuMyAyMy40IFE3MS4zIDIxLjkgNzkuNiAyMy42IEw3OS42IDI1LjQgUTcxLjMgMjMuOCA2My4zIDI1LjJaIiBmaWxsPSIjMmEyYTMzIi8+CjwvZz4KPCEtLSDXodeY16DXk9eoIC0tPgo8cGF0aCBkPSJNMTIgNTIgTDQ2IDQ0LjUgTDQ4LjQgNTAuNiBMMTQuNCA1OC40WiIgZmlsbD0idXJsKCN3ZCkiLz4KPHBhdGggZD0iTTE0LjQgNTguNCBMNDguNCA1MC42IEw0OC42IDUyLjQgTDE0LjggNjAuMloiIGZpbGw9IiM0YzJmMTUiLz4KPHJlY3QgeD0iMjguNSIgeT0iNTYiIHdpZHRoPSI1IiBoZWlnaHQ9IjQ5IiBmaWxsPSIjNmI0MjIwIi8+CjxyZWN0IHg9IjE3IiB5PSIxMDQiIHdpZHRoPSIyOCIgaGVpZ2h0PSI1IiByeD0iMiIgZmlsbD0iIzVhM2ExYyIvPgo8IS0tINeU16HXpNeoINeU15bXlNeV15Eg16nXnCDXkNeV16bXqNeZ15Ag16LXnCDXlNeh15jXoNeT16ggLS0+CjxpbWFnZSB4PSI5IiB5PSIyMSIgd2lkdGg9IjQwIiBoZWlnaHQ9IjM0IiBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJ4TWlkWU1pZCBtZWV0IiB4bGluazpocmVmPSJkYXRhOmltYWdlL3BuZztiYXNlNjQsaVZCT1J3MEtHZ29BQUFBTlNVaEVVZ0FBQUZBQUFBQlZDQVlBQUFEZTNHTWVBQUFvcmtsRVFWUjRYdTE4ZVl4ZDEzbmY3NXh6MTdmTW16ZkRtU0hIUTVHaVNVVW1MUnVLSXF0QmlvUkJIQ05KWFRSRnphQkFnNkpCVVA5VEpHaUtva1hSQXFMUUl2OGtLSW9ZWFFLMGZ4UkZVU0JzMFNSRlV6aElheVZwYmFleGt0Z0tLVWVoS0ZHaXVBMkhzN3p0TG1jcHZ1K2NlOThia3JKa1JFcFNRRWQ4bXJmZGQ4LzluVy81ZmN1NUFuL09oZ1BFTzAxSmdENytjSHc0UGh3ZmpnL0hoK1BEOGVINGNIdzRQaHovMzQ5M1pQMS9tc081YjM4ZVF2ejVpRXIrVEFBOEJOZ0xGK2R6T0h2NTNlZHo1ZHpoY083NWkrM3JQd3RRMzMzQzc5Tm9RV3NBYThCYU96ZWZRLy9tZTV2UGFITU80dlpsLzd3Qk5nRDZwd1htZTV2d24yQXdjQXVndlhqbG5PZ2Z1eW1lZVFhNGZHMVhuRHQ3RGxmZjNPRjVSUGtvek9ma0k4NzRCcituWjMwRzdQUmpxKzd5bGNzNGQycm9BV3hBSlVBWHdSU2NuZmpBa2hBZkdJQXRjQ3hwRi9EUzdtL0liTGdyMHQ3UkFOYXFpTko5ZnE2U2daQTdZeitYbzRDOFAzMW9YbmFsNDNEYjQycFhldzYzYnNLc2RwMHVCMDdQZGdLb3R4MktvV013ZnhQQTJRRG04eGZkQnlXUjd5dUFoOVNVZ0NQMTdOOFVWKysrSmFOOFEwVHBVRFJneVdRcXhFRlA3TVV6c1FKQXhLVUFodGdmbDJKNUdUaVkwT3ZEdzlhcEcvU21ibmNYV082bHppN2x6dFZqWjZ1T0kxQk50ZDhDV281dnUrTFUwRDF6YmRlU1JMNkFpM2orZWJ6dlFIN2JBUDdDVDUxT3Q4NCtOUmgwK2pIUU9YU0ZPYWFZaFhkU3ZlUnNVcmtzalJ4OXl3eXNOZnVsS3lETnNiaHZCNzNVeWZKQWlpZ1RvNmdTVXRVQzZFUE1LaUg0K2VIaFRNeFM1a3pKZjN0NTdHeHFyZE9wbzhlTnV3Y3l6cVdzWUpUU1VoWktpNkxTL0R0U2FTR3JSTkRjMGlSeVphVUYvVVdlUTFaYVdGTzdWMTYvZWZDVC8vQlhSOSt1dGZxMkFMeDQ4V3h5VWkrZlgxMWJ1WkJsOFRFWkpRNUNPamduSUJ5RWN4Wk9PZ2RwbkxPMUZaaEI0Q0FXOGtBSXVXdmg5cXl4OTd1cDI4dmliS0t5cEloVVZpUkdGNE5NYTNRNlFLR0ZLTFY0WUczZ1RPVHRtSzNjWkFMWUxFNG1MdTRJVWFWbE1jMktXYjJrYlh4RVNMc0tXdzhCc1N3Z2w2eHp1VlF5VTBMR2dCYVFFTEdLSU5QTUtSbEJSVTdBT1hkdlcvL0dXeTlmLzdkLzgrZC9mZkx0Z0JpOTF5OVRwdmpuWHMrUHIzeUgrd2V5M1AyQnVoYWtzVUpLRVZhQlgwRklDVWtxS1FTVUVwQlNPRW52U1lWSUtEaWhyTkhSWk9ic0xWdVVWMnMzL3NOTWlsZEdOcitaNmZKK2JNUitOOGwwT2RFaVM0R2lCRExDVFRrN21vbmNwbUpZNkhJNDNwMDlMb0ZQeGdybkFIMWMyR290Y2VOVUdndHJOYXdsdklWUU5DY0xucGRTQ2tvb1JGR0NKRlpJTW9rNGlWMlVkc1RHVnZjdlhYM2x4c3NBdmtTQy9sNXhlYzhBMG9pajhkSGFEUHNrYlVvb1VjeHFCazBxL3hBc3p6YWNPeVRuQ1ZlR21KOFFvRW9wMFpjQ2ZTSEZFMUdjL0lpT3MzcThYMTJmcVBqL0pDcitTdGtSci9VVWJ0dXFOdDFPYlBlbTZCV2wyWndXazdQMVRIKy9kUG83aFM3V1RGMmdNcFlWd01IQkdFZXJTdE1qN0JnMFhsQitPTWhJUUdxSlNGc1VaUUV4S3RIdGQ4V1J6UlYwQmt0Q3hlTGp6dUZML2pyZTIzanZBRHJBL0tRVFJsc2hoWUMyRmpldjd3QnhoamlORVRHQXpaazllUFNhZFlhQVV4SXFrb2dpaVRpQ1lPa1VGa0lVVUtwTW9naW40eVErYlpQZVh5dnI4bjhYV2Y1cmFSTC9nWkJxZFR6ZWYxYmI2a2RkTlQ1YnpTWndGcWkxRTRha3pFbFlPR2p0b0dzTHJRMnNOZ1FtYVdhUVJJS1hseERrNmF5eHFDcU4yV2lDclJNYitJRWZPOEhTYVkxcExzQ3YrSHNZM3hMQW4vdjduK2wrcEZjZDcvWTY2MS84Z2tpMkh0djd1QkQxRXBtNnNuSW9hb2trN2NISkJFWXFrcTRnaGY3ODN1bzdPR3RoYXczSHFsV1NRZVB2SldtTU5JdVJwUXBSREJIWEZlSnF0eC9IMFErTmRmOVRaZHI1ejI0Ni9nU3E2WGNWMC8zSVdDbXEwc0pZZ2FxMktHWUdaVkZCMTRaRURrSXFDQm1CekIwOTl5czN4NFJCZEE3R0dSaXBvVTJKcXF6OWNaQTRjZnI0MmRkZitxYy8rRWRmbHVibTlYdjdMMy81YTlkLytndS92ZjJ0Y0h3bllSWC8vR2UrZTNNNTFwL0pjdldaTEkzUHFFaDFuYkY5WFJkSDRKQmFrZUxXZG95bHJVOGd6YnRCaGNuNmhhVWpNU0hnaklZMU5hd3VZVTBGcHd0K0RsTUN0b1N0WjdDYXBCRG9kQk5rbVVDYUNFUVIwRjNxdTJvNklic3BKbE9TS29uSnBFWXhLUUZ5QUdrUGtBbWNpQ0ZVQXFFeS9pc2plcDVBS2c4a3FiRXY5dm5MSlFHb3RjYmVtMytJSTUxOS9OQ1AveWl5YmdmM2Q4YjdTWnB1R3hmVjAwbDFjMzkzNzdmZStPYlZYL21yUC9VZnZpRUVHNGFIeGlNbDhHZi96cWRXdXFLOGtNVDR1OUtheDNTaFlWUUF4emtocElDS0l3eldqK0hvNmFlUkw2MUFLVG1YZVM5Ni9oK3BERWtodkRvUm9Mb3FVRTBQVUk1M1VFOTJvR2Q3c09VK3h0UDdHSTBLOVBvSitqMkZxQ2hFclFWbXBjRjRiRkRPU2lTZEZjVERQbVM2aExpemdxUzdpcVM3akNUclFzVXBwRkxlZEFSejRzMElqU0FyL01laHJtc2taRDRPdmdFVkpjVG0wVjllWHBJcVc0cVNGS3NiNnNuaFpQZ2NoRHI5cjMvbTB4Y0JYSHV2QUlxZUhaK05SUFRYbFl3ZWN5SVNvNW5GWkZwQXdHSjVrQ0xQSXpiTWVTZERwOWREcDcvRUUxOFFQNUFFa2tGbjZBaEFmdmpWZHdUazhBaU1QUUZqREtwaWl1bjlXNWp1WEVjMXVvUEoySWNjdGZVTzRtQy9RcFN0SUZ0ZlJ6N1lRcjc2R0xMK0N1SWtnU0pLUWs2Q0dRQ0J4Y2JYQThqLy9IUHZWL3huTElGbGdieVR3MHdqeURoRGxQYndwZi8yMzRWRmhGNC94MGZQbmNIRzFvbmVZNmRQZnZyTk0xdS83eHoreGFPaW1ZY2s4TUtGQ3pKU3I1eUF3RGtSeFJpTkRHNjh0WS9kdlJrYi9YTWZXME8za3lDS0ZhSnVqbTZ2aDZ6YjR3dnhwcytEUlI2eUdReWVEWWFjVUF6MnlsaERoaHM2NzZMVEc2RGVPSW5KM2wxTXQ2K2l1UGROSEJ5TUdKanUycE5JaDZmUTN6aU52TGZNMGs5VVJFVWVQRDZ0MGNIK2VtSHpFdWlkaG9walZtZitnaEI4emtoRjZIUTdtQjNRNzJTUWFSZS85V3UvaGVtMFFMK1g0KzNYUDQ3UGZmNXZRVG9jV2RsWS81NHYvUFFQL3l2Z2Y1UVBTdUVqVlBneWVZT2VWS0pEYWprWlQ3QzNOME8ydklrc3p4Qm5HbVRxYVBKSkowZlc2U0ROY243dDhTUHdTdHg5K1ZkNWd0NyswTHdiK3lpUURFK2h1LzVKNkxwaUNUUmE4M09kZFpCMWV1aXRITVZvc0FZN2Voc3E3YU43OUdQb0xCOUZrcVNJZ3RSNThCVGJYajI5ajkwM2Z4dUQ1WTRIbEdsVnhBK1NOc1Fub2RJdGZrMkFHbXVoaEVDV2QxREhaRDlqQ0JHaHMvWVlVRWhNdGwvSGE1ZXZvUzRyT0lFb3pxS2xHOWZqQkVEMW9IZCtDTUNqNDBvbzJSSGVrZ0J4SFBFRkhUbnpMTHFwUW81WElkV1lKNTRrQ1V0Q0ZCT05pWGlCV2RKMGdmM1gveWV3TW9TSzZDTEprQ3Z2RUZVQ2RGTEUwZE5RS3ZNZTJsZ1lrMEhybWg5NXA0T2x3UkM2T0VDVTlSREZkSTQwU0IydHJ5Zm1wTEwwMTAwSzFEdGZROUpkNTdrb21maUhJZ2NEbEdMTkUybnlUQlRhR1F0aExKS1ViQ2FwdnRlZTljZWVnTXVPNGEzZnI1REVVMWhMM3AwNEx5Myt6aU9kOFNPZGlGQ0NISitUU29vNGpqRllYY2ZhMGNjUWl4blNTWXBJekppeUVEQjBNU284Q0VGamlhNVlSRkhFM01ySkdOdDNSOFQ0dlFaRkJxWXpRcSthSWs3N0VDUWxFVGtZaThqRVBHbDZrQ1NMd1RDb094RndOYmQzSkdYQlNkQjN5MktHZzRNWjFLMWRJcGlVR0VPdjM4WDYxakVrblI1cUc3UDlaZElmanFPNTArSjZ6ZkRxUGhnc0kxblp3dXpPY2NqeE5iYjU5SWw4Qnc5TTQ5RUErbkFCRVowa1ZraEZpcXlUUTlGRjFoRWllT0M4U1drTU5vZVU3SEcxMXQ1T3BTbW1oY00zWHJxTzlXTXJ6UG5JdzZGemdDTlZnU1R0aDkraFl3VlU1QjBNTzVyZ3lSdWcrSHlOcytEdkU5QkVuRFdtNHpIdTN4dGhkMmNFVTJ0TUp4WFdqaDdCWU8wbzhwVWUzRlI0YWZMQnA1OHptUmFldS85TEFPYWRMckwrRWpxOURuUkpZYWUzb1g0dWp4NFBBM2dhRkZXUTlERUljZXdReXhncGlidXRFVlV4RXNSd3ROSVB4RHllcXBCajBLeEtjWm9CdGNQZFhhQ3p2Z0tMREluTVVLTVBhNzFuSkE1WUhyd09VOXhtZ3UzdFplQnIvR0ord2ZQRlN1RFNrOGk2NU1rTk5HSlVjZ082MWlpTEF2c0hCOGlXU0d5SkMyWU1BRGtPWGhpS2pFS1dsV0hqVXhGUUFtbWVvOVBwSUV0amxER1I2OEJwQXdQeVVud1l5QWNCRkt1M0U0ZlR6a1NSdEhFU3FUaHhTRXprVlpEK3BqRVNtVUpiY2hyelg1dlRGWklpaXlpSi9ZUkVndU5QZmdKSHp6N0h0cTNUN1dPNGRnd3E2WEJrb2c4dXcrMy9BYVFyUTZ6c2lXLzdRR00vS2NJSVVxaGlhSlNZakNSa25LTzdmQXdubnY0c3B1TVJpdGtVdmIwZEREc0h6Ty9ZdmpYMEtmQlJmcVBSbnVEazZIVVV4VXlONkZvTnFUZGZuMWZqMVNQdlFRSUo0Uy84U0NWaTFVVkNBR1FwaFZoc1JNbGVVTnhKNFZjVzVaZ1ZqWnRaR0R4UlQxVFRMRU9TWjhoVWpzM0hqdVBvaVROSTh3N3lUcDlCVkZHTXZkdHZJSnI5TVphWDZNRE1PeHE2SUxhdEpPRU5tUFE2OGx5UG5KVVVxTW9wcm43ekt6aisxQThpNy9heGR2d01acE1SMjhQdTBsMWsrcm9QNStBVERROU1zeFd0aGdaNVlTZTc3ck0yallsaUp1dXNtSlZMQXFBQzJMeUk5U2diS1ByUGJZazRNaXJOYzBsMkw0b01oQ0Z2SitHRVJFWlNsUW1VV3MvWnZjZHNZUWdrZVk4cFNZVUkvUUY1MVJVa1dRZEptdkVxa3pHdnBudFF0a0xhWFdZVjhtSFhIRFNTUHJDdDlROTZ6aUJTTWtPWDBOTmJQbTBXUmNnNkZFNHFOaHZDbHBEVGpCMWRHOEw1YkVJN3owWjl2UzBNRjdCQXZPazgvcnJJSG10azNWcTgrTUtMbE93OGxOVnVWWmpUOFpjdWlOM0xOOFRxYzMyYmR6c3U3M2RGRkJjUVpUQzJVakVvZVMvRi91akFHMW0ySHdHN2VZRVJTYjZFcE5OSHBBMDZuUmlkYmc5eG1udWFRV0ZmVUNlVjVFanpaWFkrVFQ2UkphOEJqYStLN0ZZdytpRmh3UUxxSkorYkpVWms3S1VqRmNPVkkxaVQ4SEdrTlUyNml5aE5POEpjMnppWjhnNGhhbW1pR0pZK1NvQVlvbi9BK2U4N0Q3eHcvcEFVSHJLQkwxN1pGdGdDc2s1aXUvMit6WHRMVXNVajcyMTllaElwcVdEUFFzanBPM29ubWx1UzlSRG5mVVN6QWxrZU13bG15V011NW1DMWh0VU9nc2h4Mm1PUDJqaU1CckEyaXBWTktPYWxoZWNpRFRzTlp3MmJBeEY3V2tXZjFWa0dYU1NVUS9NMEtLRFZwZ01XdElVQWJFSjM3MDdDZjh4cE5SeUJaeXlJVUhIWjlmbE51T2ZiNkpDVHgzNjhjRkgwajQxRWQxQ0pPT3VycE51WFdYY0FGYVdIN0FjUjI2UTc4S3crekNUa0x3L3BzVWd6cUtUTHh4TUpKdUE0SXh6VWtFZmNnY3lIRURIWnZ4aVNIeFJoa0oxcjFKbEVqZFMyQVVPdzVNdXNBKzJVNTR1QldQUHZSMTRLNmJmZ1dFelpCbnJ3NXNqTmxZVWdhSXozUE9IZ1BYY0pYVTZGTTFyMkhsK1hsNjl0Q2x3NlhQeG5DYVE1WFBxeHkrTHMyVk5pZUd0YkNwbklPTzJLT09zRmlmSHVtMVJBY2VEdDAwUVVKZmxWQzF4cGdYNFF3QlFKMElWdzJCVzRGOWxTQ3FWb2RGZU80cFgvKzJYY2VuV0NNNTk4aXVQcmVkcXBJUkdOM2pFTWZOemtZSVRmKzgwdjQvSG4va2FnTm5NK1NyWkxodWpISnc3b0FyME1OZzdPandaQ0FYQmlObkJQSHk3enA2YWNvQzdHVk1pQ2RwRk1uOTRSdUhGTzRBVnFCdkRPcEZYaEN4ZW9qZ3BjdVFLb0xEVXlUWTJNMHNpdmZFaWJrL2VQWWs0YjBmdUxOS2FaVkNPTkxGRmtqd0wxSUFmQXNWeElMOUd4UkRQeS9qcSs4ZVZmeHYvNjVTOUNWNTRja3ozazFRbzY1MU5TanNHSkVvbmhzSSt0SjU5R1ozbHovcHVDVkpIc0tHVzZBd3BNVjVvY3Z3ZHM4Zitzc0hRYzhVOWJoM0tFRHd3bytLaktDYXJwdnRQRjJBRXBvaHNqOGRLcnBYam0rVTJBRWx5TEFKTDkyK285SmRLOEZDck9oVkNwSUNueW9RN1pwNmJPRUxLK0xZUDMxOXBlYkxBakVCUmZCclVMWlArUUdvVlFjT1dqeitHRVRaRzgrbnVZSE96QlVGRW9aSFFhK2FZaHFlb25mR3krZXV3eG5QanV2OEtKVTA0b3NJb0hldGVBMXpnNEVuWmVETDhnTGFWcE1qWWhxaUVwWXlMZmVHSUE1WFNNNmNFK3BoTUtSUWNpU3J2aW1XY213S1d6dnFJbTRMd0VzdjI3S2FpMXdpWlNPWWRVaVVoUlRhdEpBVFdpM2FiTjIveGFZMEtDbXZCTE9vd0xId3V4WmdNSFYrbzRUTFJ4akR6TGNQVHhzMWcrZWhKMVJka1pIMHMzWkRkd1hnYUF3Q0pIMU9uMU9ZM200MjNLdXZpVVZ1TmhtaER6a0tyNnNPWWh4c0RDVGxselhYRVk2Y01Od3RxaG1Fd3hHMC9kYkZMWXJGTTR0UU54ZWJZcHpqRm0zc1pFamYyNzhOa2gzaGlkeExSNE5jeWw0VjhCUTFJaUZqVUN4WWR4bk50YjVIL0U1WGllalFvRkc5VHFqbUJ3ek93dG9IZ2RNUkYwV0hSeUM1dVNtVmlRa0hDOURYZHJmcGNyZ0hLZmFZMHNKV1N0NEtJZWRQUlJxRFFQb0RVSGh3UXVHZXZGdUN6a0pIMXVrdEp2TXpoREt0dzRFeC9UbDlNQ3hYUW02bHFMUE02RVRHWWlWVHNDK1pYMjExZ0MyZjVkMnhYUlZsY01CdlJPeUM2M21ZcjU4QkQ1RE1hY1Z2bm5DM3pVMTlyRGlqYzQrOUtqUVJSTExDMHRRYktLUHpBYXJzRnJNNjg1dHdnc0pFcjlXam1VTnNiOS9Rb3F5ZVprMmFlLzJiNHhnQTN2YTlkOHpxcXIyUUVrNW9HQmNKUjB0UVFlRlowY0hWUGJHVE9XNk01SXZGU1Y0cGt3N1VNOFVPMU1SRlRVd3JJb3pWMTZBMDZqbm92ZTFxL2FZYWMyVjUyZzFxU1NsR1V4UGxVMTJiMlB1M3VYZzFzTUdZKzVzejBzTFEySEM5clhMbHJqWktoR25hNGhYVjFIUkFtRGhXcWdMMng1NXpDWDdjTmhIYjBzeHJ1VTFZQ3p5MEY3YUxvT1pWbWhMR3ZpbTI0ampaeE1jb0dUVStCVkFNOWZoTHQ0a1N3OXZBUDVWQzY2Wm9ocG9jWFM0U0R0a0NsNUlHYWJmOGplYnY3Vk5qaHBhaUZCTFdoaU42N2Z4dS8vK2hkNWhTa2QxWHluSFNGLzlDQnJhejJvQXlJdWJDa2tTWVROVTJmeDNaLzdpK3pCZlRxTXo4WWtteXFDVFphSEpYSkI0UG01RkNoR2U3QjFDZWVXZ3FiN2hhK3JtclBTUnB0RHFGTnJYdUNETGlKamVQNzdnS3N6WUR1WkNSQjZyRmxzeUQyZmFNQnBRcExHVmp5UUtIdkU5TnA4R2dGSFJJTXFjOHViVCtDSjcvMXg3Tzl1ZTZmeGdGRDRLMnQ0MzF5OHZja0t4SmliaGlRNm5UNDJ0azU2bHhpS1dPR0xjTGFHMGI0UytOQmN2VkhsOTR2SkRMcWFzbjNtYXdpQ1FKRU9GZXExdFZJdHArTCtRU0c2NVVSYzNwNTRSK0pwREJHYUYvbkZCamF3VFVlenFta1lYWlBWbnd0RzQ4VVdhRWJncVhPSld4REtkc1hueHBJekhubW5oL1d0RStndkQ2RmJBQjl3U0EwOTRpZmhNMys5UVFzY2gyNmQ3aEtXVjN6S2ZnNmlkeDZHRWc0bDFhUHJOdVJhbEdJT0thMURPWnVocnNxMi9PcnBJM1U2ZUFDTk1YWThubUIxRUQ5Z3NGc2lmUjdBNzdRZjFub0dVMUhCdStSVjhkd3FTRUl3eXV6QkZvQjVhSER5a3NDbjQ4bHoreFduWWs0YVZSajJTeXpsQ2pZa0JMeEhmT2ZSZk83ZEgzbHNuNmVMb2dLeE9vQ2cxcmk1ODJmMTFmVU1ncE1CQWNER3l5ME81ekNiRmpDNkFxaURMa3lEaTJOVThETFdXV3J4eWtKMzJBUGpnWVRxSGVpc2NJbFJ4cFJUYTZxcGRGWUw0blNOdUpPeEJkY3M1cDd0a0JOcGpaOEhiOUhKMFB6SlRtWHhHTXVEUFFoSmNYWkRKQmNNYjZQQ0RUa09Kb01YaEV1azFDSVN1SnNwVWJzQkRxb2pYSHdLeklRWHZpNm5zQ2hnWk4zR3JGNmltd2VsK2gwcWtqN1NoSGp1eWVoOXJhblRpMjJxNmVqQzRSQk5hbFg0OE9qbXNYTzJOSFU1c2RVc2tXeUVHNXk1TWFlQzFaSXZnbnNDRngxT0k1VE1JQnFRRjREMnlVbU05dll4dnZVR0JLWG1BOTFvTmIrOUJyOFNIa002VDFPY3A3RExPd2l5Y1JUd2krUUlrbU5QKzR4T01DL2s3WFZSd0pnSlRLNFh2UE9pamZHcXJtdHFQVEZBM3BwUEJwbkRTbW9DY1BZZGRTMUlJTm5BT1FtdHBoTlp4RTZtZVF6REFOSXYrNHVobXE4dUtjMVRBMUhUOVRRZm52RFQyZWs3Wkx3OXRXRHd1ZFBBNGQ3ZEE3eitleStqSWc4WFFyZjJzcHBJb0pHVUJrVis3VUZraHVoOGVFMDJkV1hUNGVPYm50alBKWkJzV0FsYnplQVM4c1NQSmhBZVFNTVVpOHlPejE4M25WMGVRRGFPSTJEbFdPYks3Y05OckJFMVlMLzR3bmxzZllxYVAzT0gvVEdtMDRtTWxCVlpOK084WFVNTmFIYTZuS0Nja1gyb20wRHdnY241bVRwcUhESmtRMmxpQzFvRGdYVHBPRHJIbmtXMXN3Mm42ZUlXL1BjaENzTkp1ZFo2QkF4RG5ZSlNRd3A1dDRlbDQyYzRCY2FuYmtrclJSaEVRMHBJa3E0RzJlQ1Rtb1hoU2lJdG9yYmdkSFA0Z0JYREx6aTFBem1UK1Jaakdyd3o0Tm91UDJjSlBIOTJ6V0VNZHl1bjN1UEUzZDJ2VFRtRExTWlRSWjZvc2F5VzJ0cG1JeFN4OTlMY3plZ3ZheTVCNFNWVjJ5aEVza1JrV3dYdzJZL09ZQVdicHorQnBiWDc1T25EaW50VlBVVFVHcWtMQkdrdWxYNlJLTm5SN1M5alplM1lnaGR1L0N5VlBHdm9xa2JNOUNUTXRIVitZYUhKV3pQcklBRG53c0RuOUx5U09wZmJLOUJyWGZmU1M4QXpuNmNOUDVjZUxtdnUwVjRNYlVSVk9WSE1abnlCRGYrakg2VU14VXdRdnpMaDRHYkNDMXlmVnIrY1FITXVyV3FQYnpJbGthalFTVXRFeTFSSTkwblJCamx2VlIvd3lFRXlGcUk4UGhzbEpkTEVJWklGbEJ6NDVpSmZHV1hWSk8waEFWRGM3aHQrZFlIczg3RHNhWDFodjFGZlB0NVRISHBPUk1SUVUzczFjcmlwOE13VG13NHZYR1Q5bUh2aFUwTm5ydTA2b0VzT1FPaktDbXBlSktDYTBKaW1VTTRLUkc3S3dGTGFKcXlqdDNzTEhyaWFqbEZPOTBGbXNHMzA0Y2xiS0xPTkpmVkhjTG1hODdJMkRUWVBJVG5lYnRyajJsNUQzNURFalVsVkJWZFFSK29tMFAxQnIxQkJoYjF0SXg2bmtZUUU3bnlSNW9NN3hkald6Zmx1UzNkRFpFTWMvZUFBd0FEUUczNmpUek44UjlERmMrNmwzWnRZZmFMcjhxcTJSaE85bGJhdWFzV3RzaHlaZUFOTm9VMWhDY0FRbkxhOHFSRi9iNERMMlJqRjlBQ21TbG9IMU5BWW1ERVNkNGMyaC9pRDJuYmdjUFVMUHE4MTZOUlY2bW9ZUXgycE5mWDR3cFgwdkFCMEJiTlJjNkszTVNuT2VPOUtJSkxwYVExeEk0b2g4ZEsyMnpWUnlNSUZ0ZTg1SXF2ZVI1eCtmTlhoeWxtSDUrRW9Cb2tDdVJja2xsZG5PKzVPT1hHNk5GWlk2d3g1cHhEUk5XR1VyalFxNmpRMTg1cUlIM1BWSXdDcjJSVFZaQXBOekNJS3lmaGduKzdkSGVPdHI3K0NnaG8zVFZNWDhLaFJlRVo1UHNvcXR6M056TW1JRVB0a0JOa3NBa2lSSDVIQTBrWVhUMzIwUVNRb0EzMlBKTENtWXhydmZkZzZzTklFVCt2cDFGeS9XeWNDUjUzY3Nwc256cXplY3lnSTRiTUxFa2dqZU9Mem4xdHpWMTR1cVdGYktPa0VUOVEyOVZFdmdSVGFDRzdiOVNuMFpzVWErSnFzYzFYVXFJb0NtdFNLcmJPZkhMZWRkejZDdXZ1ZDJCdmZETW1FNEJwRHg3OHlQc3RNcjcyWDlHckxrc1FwZnk5UkNjWEMvUUc2bXg4TFlWeVFOUHFVSlpEQzBTWkJ1NkRBTGRhK0ZjVkxZWmpEQXQzeHBRVUk2eUJ2M2FuRTFtYlh2ZlF5T1pBcjdRYmQxZ2F5Snk2R2JsL09yRFhYcmJZQ1JwT0hPcnhxQktwd3BCYSsxNjRsejJGMUc1VWo5YW1LRXBaNm1HT0tYdWpoVnp6dERySCsrQ2NSOTQrMVVVQlRGNmFXTTZvYis5S21CNTNzSGRtcXFpcDhJMlhJaHRQT2dLWGhLdGEyVHZoUU1UUVErUXl6QjQ4V2ZPNmtGcjE4NEtia1FFSkgvendyRkp4TzRLMXN1cktaMDdOVk4zcGkxZUdGZVc2YkFlUkV4c1ZMRG1zWDNYRHlrcnVwaEhYT091L2VGMnFmdE5XQkVLV3dSeEJCWGlUb0pPenQzaEJPQlZIVFpOS2h5T0VheG05UzZCWk1rVFZZRmhxOUlZVmtJV0xob3BIQ1huMGNjVzhUTVhWeGhVRzJhSHh3Z01mRVM2aVpWalhaY0FlRlc2anZYc1h1anVlQjlGM3Fqald6T3d5cTE2TEdVRGNtTWdERU9oeUk4Nkp4OUJZL3FMNm5vdnY3UURsZWRlZkhaUDh1T0Z6MFZhVzVGeWFqK09LTG1PMnZPVU1VUUJKT0JDRDNCTFEyamxhTUl3eko0dVJQR3liV3dNa1RwOVd2aUNUdndVMUhxQTVlRDlzZ1BCZmtMbGZPblBtV0ovTFVKRkg3WmdWSm1xUGJIL0QzU1NwcVhXTzB0NHZFWGdkS29sQWtOWjY3VmRhaFlFOUtBampuZEFRYXBjcDR2anpCcGxjNkxISVRndE5uSEcwMmJXekJNREZ3L3NJbzRqbVdUZDI1M1pzT256K2tjd3NBMGcvKzBwcWI3RzQ3MTdQT1NzR2JWVUo0eVRsZGVsQk5WNUpuVUhON3cyNy9nV2h4OTM2SlN1OEgwMGQ5TDc3YzJGYk5lRTBXVkVvQWFSd0JHNDRibTVMVU41Q1R2WE9GUTV6bnVQUEtOc3BLUTNPaWRMNlJ4dE9OaHJ0NVN0S0FSa21Db2FhTVVKQytCWnJKSEsrUndDWUp1MENzbWhvVEhWTjMxaDJZLzVIUGFKVmpEaUI3NHl1WDNFYi90SHVOTzBVcFlkQTBoODg5bkY5WkM4a3E3TnRQbWp3clo5bWxSSlIyY2VMNy9oNWVlL2tybkdmalpBQ0pOSWVWWWJYYmlvZW5RL1E2VGp0NHZIZWM5NTFRcXhsM3dMSXFXU3d2citBS3ZndVRna0lvbjhyeVVVOUlzSExQVEZPSjhJdExuUW9iSHptRjFjYy81VnZkUWx1SWwwZXFTNGJyYXlsTk1ESHRyb0tnMkE3WXBUMjIyN3NPejE5NmRITVJEUUlYdHhPM3ZESlhDZlo0ZnFaKzByelhnemRsK29DKzVYRGNDc3V0Y0hUeHl4c25zRlViekthanVTMXBrZ0ZOQjBPaitsU3lWREU2dldVc3IyK3lJNGxpMzRIUFhqaUt1SHYwK05ubk1ON2Y1WDBtVGVtVHdXaXByYThkTjhWNzZ1RmVYZDlFMWh0eVc1elBQalFGTUs4MmRIMk5GTTREb0daTFJvaEU2TkozaDdpRVhWRDliWEVjeWdkU25lUUxQMVVKcVJQcWtwWk5PbWRSckhtMVNIM0lCZ2E3UWlCU29wVGVpZWlpNDRocnQwZVBuMExKR1dFdkVWNU5HbnZxNSt1dmwvb1BmVWNyZGZ6SE1hbXY3OUdqQll0cGkwTHFzSGIwT0pab2YwbGRoeVRGbk4vTk8wZkRHUVR0eWFPdXNDNVNhbURpRGk3ZkhzZTV6TGxaOTdhT1ZiQlppZUQvbXdWMmNOMTg0aTVjK0NYNzRJNmxRd0RTYi94aU9iQkZYRmhGeVh5ZW9BZUs5Wk5Yek52Qndjb1FFaFNEUm9pNGxWYjZiRVpvaXFUc2lKSXAwcnhtVHVhMVk3NzVoVDFUMEIxV0orcWxvVUk1a1dodVF2SU5uSnhFcFhaYjdycFgzTGhKdVR0YTNHWlRUYVBLalRlalJXRnRpSHdobnJ2ODZiZERBeWZiYzJGUlQzY3hYRnZHd2YzYlFhSkRnVDRBNTNtZ2IxNmFJLzR0SkpBR1pSbys5cXkyVmtoSEhwaCtyS243VTdzYUVRZFNuOG45YmVybXg5V3Yva3NrU2M5M2xqYlJYSGd5YjlId1RvUzlMMGtDZFU4cDJsdlNnMHFIU0h1MEEybURtOUw5anFQUUYwMTk4c0h4a0VlbUhaNE9DY3J4THVySmJWVFRiZWhxRjZhYWNHY0JaM2FhK0RWSUdHK0E1RWJMUmpJOUtIVTFBZlFZdXpkdk1EblhwdVk1TkJ4ejRXSkl0V1NTVlErNFNUOGUyYVZ2TEZrNHowcTRkVXlSYlFPeXdUcHVpMVVZZTVON2thZXZ2d1lwaVo1UVd5eDFERFJBZWJWczlxbjUvUndMbjFFMHdqc0FZcGFPYVpSaUwrMGpINTdCWVBOVDZBeFBRQ2pQQTJraUpER2lyakc1OHpMMjN2NWRGTHR2d2xWalZMT0NpYml1S2xEbHNZa29Ha0xjNUlmNGRSTU9oNGlLRnBjVENEejNDR1haeDhyV2FVYUxGWVY4bmpjUnpoaG5yN3lkK0g3U2Q1UEF6Vk16SVVVVU9XZEpJeG04S0tLK085cFlFK1B4Ny9yTGVQMTNIVVozdjRGWVdwWUs5bTVrNTdnektvQUh2NlhWcjBJQUwreHVKN0RKcGl2aklBcXF4MUtyeGwzTWR0N0crUGJYMFZsN0VodG5mb2czenREeE85ZS9pdDAzdm9UWjNnMFU0d09ZMm9adDNkUXFSNnlBV243SnVYazU0NDdVd1AyYUtOSDN2WVRQV1VQb2x4V29VN2t5UzNqcWh6L1BQZUdVYWFjTkNNeEJnek1STUM2ZmpGcFg5WTVPaE1abEFIK0JUQmtsa2h6dHQvRUEwb1liM3RrakhCNS85ck80ZCtNczl1N2VRRG1ic09xWUpwMU9nMjMwdkxtN2xRaVdCTXJUa2JxVmNHYUdDRlAwY28zaFVveWtMakNkM01EQnZkc1kzYjJLajN6aWM3ai85dGV4LytidllMeC9EODVRaTF5RTJReTRmMkJSNkJRZ014QjN1WW5UZC9FdjdOUmNzRnpOMWdtaUx1ejFwV1JudGJLOGl2VVQzNEh1WUpXOU5tV1p5RjV5OHhQWDAzbWJQVEI4ZEp2K1F5bzh2Slk3K2V5NDlxR0drTDZUeXJlVjhlNUlFakZuY2VRanA5QVpIRUV4bS9nOWIrM3lIKzZLOXhJdzUxTU1Zc2puVWFSQVVVWTVuZUhOL1cyNHlRMGM2V3YwdWlYcVc2K2huUDRpaXNtRU4ydlhkWVM3OTJxTWRCLzU2dVBvbjF6SE1zZk5jK2ZBVGVWaGczV3JiZUhjYlpveHRLL3hWclUwOThtSXBSVjBPclFRMU5sSzJ1R0ZwcUlON0d3K0gybitIbTBEWCszMzNaTjJZcHlFb1hwbWtrWlFiZ1JUM29lcmp6QjRCQ0p0dklGWTRzWnhTcDM3N08xY1RacjhZWk9EOFg2bHNWUGt5U2t0eGNWN2xFV0ovbkFOZFhVS281MjNVWSt2b1JzZm9DeDNmQjNHeExpOVAwQjg1QWtjSFpLa3hMeTFnVHIrbSsydVRVdmIzRTQxc1pvL2I3QWtMZldpVm1PU1FQTHFjVVFCSllXb05iWDB3azd2OEpaZTZpc3cxdEsvYVQ3clByVFJNUGlwaDRiNCtaOTQ4ak54SW40aFM5V1ovc3FLNkE4R2tIRWZhZjhqdkVHR2JDK2xYSW1QNlJDVGV1emExb0dXVjdYWjZCYkNBR1dJTlNsbXJtb0RrYTJqTXp6S0FFejM3bUw4MWxmUlVXTldvMzI3aGVHcDcwU1NkeG5RNmQxWEVTdkRab1dvVGRPd3hkTFdOcmI2cFd1bGY1R0JFaDlrNXloNWt5UnRDcUxmSWdZdzNiMk95YjFyTUxiRzlxMDdkSzMzSjVYNU4vL28zLzNSUDNuVXJ2VkhlV0czTzZ1dnJFVHhyenJnYjQ5MmR3YlQ4UUZpMnM0cWFLZm1mSTlaMDIxQXMvWTkwTjVoK05XZTl4VTI5dWR3eDVkdjI2VnZVNS9nN3EzWEVFZmZnK1hOTThpeUhIbDNDY1gyZGZiR1cyc25rSGI3bkVTNC85cFhFUmV2UUNtL1lZTnlNN3g0SEpZMUwrYjcyeHJMMzBaQmh6N3pOcmtKSmRsMkM1K0VvSDRaQ0ZGYmlKY25SZlFyMzlhVy8zLzJuNjdlK05tZk9QY2ZsZEQ5T0piZnIzVzVVY3M2bFlJR1RaWjdpRU03SmIvbk9YTFROaHNVeFFNcEhWVzFGajlyMDFIMFM3N1pXaVVVeVJ4OEU3TXNna3dHYkovUzR4L3pQUzdXb1o3ZVI3bC9FKzcrMTZCUm95SlRhbTFObnE0dCs3Vm96ZU50TDRXaHU5Y25ENmpNNGhGdVdFSklSbFBObnU0YlJKRzdnTmpUQmxlS1F2ejdWK3R6THdGWEh0YlZOazM4NkNIKzhZVW5OdlBVZlcrYTRwTnhMSmNVc1dDYVFPaDZJVUNWcE53MWhMVUVFbU1wNmFZS2t0eVB6K1lLUnp0bnlhM1RCeDV1YWJoY1NBQmlLOC9VZDBTUjdDWlpEbTBwQVR0RTBqbkNXL0daOUJZSG1PN2ZRaGJOWUN2eStzYVZ0ZG1wYW56RnQ5ZHpVT203b1pzV0JwSXRXanBtRk03UTU2RVAzVkc3aTdIT1NRR3JoR2lyRmtRbE5JeFZVbFZXeU92N1JmMmlPblgxNnhjdnRqZkRlZGpldlFONERiamlBaUMyejBPTVJoQ3oyVm14UHAzSy9tb2xSZFpYTWk1VmppVHFMaVVxc2lwU2lZeGtYRWZTeWlpTEJMbkhTRmdScVlnMis0cEk4Z3BRakticEZqaCtIMWM5ZldLUXV4L3Q1SGhXQ1hUSjA2Y2QydWtlZVFMTjVvRVN0QVdtQjJNV3JVSzdPNk94L1RXdCt2K0ZnbklyckhHR1NJNHpSa2hqTlZlZ2RLMmNkc1pwLzUvVk0ybTFyYXpXaGRIMXROYWx5L1Z1UFRObTBER2pLMTI3blczYndkV3J0azluT1ErY2Z4SDI0Z0oxZk5SNFpDVHk0UERnUVV5blYrU29nc1FNTXRvZFNwZG9OVTA2c2pSR1ZqWlJlVGVXc1ZOU09TWHp4RWdaU1dub3hrK1JWTkpLcFdMTG0vSERWajdwNkl0T1hxc3E4MStYYW5lbm04bW50QzYzeXFMczhUNnVKZ0tqR0J5Qzd2VnpyNnJ0MWQyUi9kcXNpbDYwMFVTaXBzK29aa2Q5VUphamRhT3RvMzMzU2x0cGhaVzJ0dEpVUms3b1BSaFpUQ3BWakNvM3phZE9WeFBVT3dyckc1bkRuWnR5K1RSd2R3Qjd5b1AzcnVOYlNXQXpPRnRFWllETEZ5QzJ0eHRwaEZpZm5tUnB6UHExUk5SWFN5cFRLdEV5RjRtU1ZrVW1yMVhpL1p5eXFWWXFWaXJsbG5vcmFVY3kzOXlBbmxzbmpIUGRYRlpuc3RpZGppSnNTSWtlQkdLeUdGUU9zVmJzV3NqcmUxTjNKVkhkRzhaV0FwRzB1cUxiOFZDR1ZkcWF4RXhFUmxmR0tHbytLU0pEM1RjS3RTbGNaYVlIc1pHbU1QVXNzdHV6a1JsMFl6dmV6dXoxNUtwYlg0ZGRXNE03ZDhsYjBpQjV3U3U5ODNndkFMN2I0QTZQU3o4R3VYYnV2TmpHbW54NjVhalkxcmZsVmJNdmozY0dZbVlTV1pxSnpGMHNhMXRJbFdTaXRxVmNpbFArVzlhcFVKRVJhYXljdGtydTM5L3I3RS9HUFZRdUZwRzBOc3FxbzhQbC9XeEZsWHBTU2FPVlMrUFNXUjI1U0tUVzFJVkxsaks3UzM5bGJxY0h0VTFGYVROWjJHcVN1aDVXN1d6bmpudXJ2R3VIbno1bHIxeTU1TUs5Qk44Vm9IY2I3d2VBN1dCYlRoMFBaeS80bXkrK2VsUGdlellGM2VMemRMNHFibzF2U3Brc0NYK1h5cDRROFZUSWFDYkVxQ09hR3krS1NTbEdVZmJRdlBxNmNLNmJzblRzN1FGMEkwWlhwODdXdVhOTDRTYU0xWUV6czY3VGsxMTM4dG1URnNWTmZ6ZEx1aTNvaFhQY2prRzFuL2Z6YnBidks0RE44RUJlRklkdU5NdDNza3o5Vm9GOHhIZXpwT2Z0N1Q4WGJ2MUpkN2JrMzFvTnY4ZzN6TGdIdDVSNW9ySU4yRUhITVdEaE5xQW50M2JjMVQrbXl0bHRWK3dPM1ROUHZPcXd2ZmFCQWRmYXQzY1QwVC9KWUNEWmdBWXcxN1lGeUwzMWI0ckZHOUNlUGdPOGNXTzFuVXUwdmMvYmJ0dHh3ei9UYTRQQTlON2dtOUhTaldqNWcwYlNxTS94QWRBQzEzdGtKdVg5R0I4b2dJdkQzNVNXem5lUmJnN3J6N3NBYVBOZEFwYWVuNXQzVCtCeTRMRHRIWHRENHJlVk1ob0xLdnBCZzdZNC90UUFmQWhNR2c4Q3VqZ1kzQWNHU2RmaXVITEp2NmFhdG84cVBqQkplNmZ4L3dCN1ZCc3FZWU9uL2dBQUFBQkpSVTVFcmtKZ2dnPT0iIHRyYW5zZm9ybT0icm90YXRlKC0xMiAzMCA0MCkiLz4KPC9zdmc+';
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
      ' · <button type="button" class="link-btn" data-kfbopen="1">💬 תגובה (ניסיוני)</button> · <button type="button" class="link-btn" data-kurl="' + esc(STANDALONE_URL) + '">קובץ עצמאי</button> · <button type="button" class="link-btn" data-kurl="' + esc(PLUGIN_URL) + '">התוסף</button> · <button type="button" class="link-btn" data-kurl="' + esc(REPO + '/tree/' + encodeURIComponent('כולל')) + '">GitHub</button></div>';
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
      if (b.dataset.ka && onOk) { var r = await onOk(box, b.dataset.ka); if (r === false) return; }   // 0.0.8: כל פעולה (לא רק ״ok״) מגיעה ל-onOk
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
      h += '<div class="card"><p class="muted">סדר בלי שעת התחלה קבועה: ״סדר ג׳ — עד 1:45 בין 19:00 ל־02:00״, או ״שישי־שבת — עד 5 שעות, מתי שרוצים״. אין בו איחורים — רק כמה למדתם. אפשר לרשום שעות (נכנסתי/יצאתי) או רק כמות.</p>' +
        c.flex.map(function (f, i) {
          return '<div class="kl-flexset"><input type="text" data-kflex="name:' + i + '" value="' + esc(f.name) + '" maxlength="30">' +
            '<label>בין</label><input type="time" data-kflex="from:' + i + '" value="' + esc(f.from || '') + '"><label>ל־</label><input type="time" data-kflex="to:' + i + '" value="' + esc(f.to || '') + '">' +
            '<label>מינימום</label><input type="text" class="kl-hm" data-kflex="min:' + i + '" value="' + (f.min ? fmt(f.min) : '') + '" placeholder="1:45"><label>מקסימום</label><input type="text" class="kl-hm" data-kflex="max:' + i + '" value="' + (f.max ? fmt(f.max) : '') + '" placeholder="5:00">' +
            '<select data-kflex="mode:' + i + '"><option value="times"' + (f.mode !== 'amount' ? ' selected' : '') + '>רישום שעות</option><option value="amount"' + (f.mode === 'amount' ? ' selected' : '') + '>כמות בלבד</option></select>' +
            '<span class="kl-days">' + DOW_S.map(function (n, w) { return '<label><input type="checkbox" data-kflexday="' + i + ':' + w + '"' + (!f.days || f.days.indexOf(w) >= 0 ? ' checked' : '') + '>' + n + '</label>'; }).join('') + '</span>' +
            '<button type="button" class="btn is-small is-danger" data-kflexrm="' + i + '">מחיקה</button></div>';
        }).join('') +
        '<div class="field-row"><button type="button" class="btn is-small" data-kflexnew="g">+ סדר ג׳ (19:00–02:00, עד 1:45)</button><button type="button" class="btn is-small" data-kflexnew="fs">+ שישי־שבת (עד 5 שעות)</button><button type="button" class="btn is-small" data-kflexnew="">+ סדר גמיש</button>' +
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
  var CHANGELOG_HTML = '<h4>0.0.9 — ט׳ טבת תשפ״ז</h4><ul><li>הכיסא לא מתנדנד — רק פלג הגוף העליון נע קלות.</li><li>תוסף ניסיוני: חלונית בפתיחה הראשונה ו״💬 תגובה״ בתחתית — שליחת תגובה דרך אוצריא.</li><li>הודעות הלוח נסגרות ב-✕ עד מחר.</li><li>טיימר: היסטוריה, ״שמירה וממשיך״, ובסרגל — אייקון בלבד.</li><li>גרפים: קווים או עמודות.</li><li>סדר גמיש: בוחרים ממתי הוא חל; סדר ג׳ — עד 1:45.</li></ul><h4>0.0.8 — ט׳ טבת תשפ״ז</h4><ul><li>סדר גמיש נוסף לאותה רשימת סדרים למעלה, ומופיע בלוח שמירת הסדרים עם מקום למילוי בכל יום; גם ב״טיימר ← נכנסתי״.</li><li>בכל עמוד כפתור ⚙ — ההגדרות של אותו עמוד בחלונית צד.</li><li>🔍 חיפוש מהיר בפונקציות ובהגדרות (Ctrl+K).</li><li>ציור חדש: אברך יושב ליד הסטנדר, מתנדנד ולומד.</li></ul><h4>0.0.7 — י״ח טבת תשפ״ז</h4><ul><li>״הוספת סדר״ — בחירה בין סדר עם שעות קבועות לסדר גמיש.</li></ul><h4>0.0.6 — י״ח טבת תשפ״ז</h4><ul><li>מסך הפתיחה — הציור החדש של האברך עם כובע וחליפה ליד הסטנדר.</li></ul><h4>0.0.5 — י״ח טבת תשפ״ז</h4><ul><li>מחבר: חד בדרא, על בסיס ״שמירת סדרים״.</li><li>בואו חשבון: בורר תאריך והערה לכל יום; ״📝״ מלוח שמירת הסדרים.</li><li>ציור חדש: אברך ליד סטנדר עם הספר הזהוב של אוצריא.</li><li>תפריט צד במסך רחב.</li><li>דיווח — דרך GitHub בלבד עד שהתוסף בחנות.</li></ul><h4>0.0.4 — י״ח טבת תשפ״ז</h4><ul><li>עמוד ״מסגרות״: לכל מסגרת פרטים, מקום ישיבה, סדרים, כללי תשלום ומבחנים, חישוב חודשי וסיכום כולל.</li></ul><h4>0.0.3 — י״ח טבת תשפ״ז</h4><ul><li>שם חדש: ״אברך״.</li><li>הסרגל העליון מסודר, בלי קו שחוצה את הלשוניות.</li><li>הסמל הרשמי של אוצריא.</li><li>הבחירה מה להציג — בעמוד שמירת סדרים.</li></ul><h4>0.0.2 — י״ז טבת תשפ״ז</h4><ul><li>שם חדש: ״כולל״; עמוד ראשי ״בואו חשבון״ — מעקב סדר היום ברבעי/חצאי שעה, צבע לכל קטגוריה, מילוי אוטומטי מהסדרים, סתירות והצעות, גרף שבועי.</li>' +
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
  // 0.0.9 (#126): בסרגל העליון — אייקון שעון־עצר בלבד (והזמן רק כשהטיימר פועל)
  var TIMER_ICO = '<svg class="kl-tico" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5M10 2.5h4M12 2.5V6M18.2 6.8l1.4-1.4"/></svg>';
  /** סרגל מהיר בראש התוסף: טיימר + נכנסתי לסדר. */
  async function renderQuick() {
    var slot = document.getElementById('kl-tbar'); if (!slot) return;
    var run = await timerRun(), on = run && (run.at || run.acc);
    slot.innerHTML = '<button type="button" class="kl-qbtn' + (on ? (run.at ? ' is-run' : ' is-pause') : '') + '" id="kl-qbtn" title="טיימר ונכנסתי לסדר" aria-label="טיימר">' + TIMER_ICO + (on ? ' <span id="kl-qclock" class="ltr">' + fmtClock(elapsed(run)) + '</span>' : '') + '</button>' +
      '<div class="kl-qmenu is-hidden" id="kl-qmenu">' +
      (!on ? '<button type="button" data-kq="start">▶ התחלה</button>' : (run.at ? '<button type="button" data-kq="pause">⏸ השהיה</button>' : '<button type="button" data-kq="resume">▶ המשך</button>') + '<button type="button" data-kq="stop">⏹ עצירה ושמירה</button><button type="button" data-kq="cancel">✕ ביטול בלי לשמור</button>') +
      '<hr>' + (function () { var t = Hebcal.todayKey(), ids = []; try { ids = Model.sederIdsOn(t) || []; } catch (e) {} return ids.map(function (id) { return '<button type="button" data-kqin="' + esc(id) + '">נכנסתי ל' + esc(sederLabel(id)) + ' עכשיו</button>'; }).join(''); })() +
      (function () { var t = Hebcal.todayKey(), fx = (store['k:fx:' + t.slice(0, 7)] || {})[t] || {}; return flexToday(t).filter(function (f) { return f.mode !== 'amount'; }).map(function (f) { var o = fx[f.id] && fx[f.id].open; return '<button type="button" data-kqflex="' + esc(f.id) + '">' + (o ? '⏹ יצאתי מ' + esc(f.name) + ' (מ־' + esc(o) + ')' : '▶ נכנסתי ל' + esc(f.name) + ' (גמיש) עכשיו') + '</button>'; }).join(''); })() +   // 0.0.8 (#122)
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
  // 0.0.8 (#122): הסדרים הגמישים — באותה רשימת סדרים למעלה (טבלת ״ימי הסדרים ושעותיהם״), לא בקטגוריה נפרדת למטה.
  // הפרטים (שעות, מינימום, מקסימום, ימים) — בהרחבה מתחת לטבלה, ומתעדכנים מיד בהוספה ובמחיקה.
  async function injectFlex() {
    var body = document.getElementById('settings-body'); if (!body) return;
    var old = document.getElementById('kl-flex-in-settings'); if (old) old.remove();
    body.querySelectorAll('tr.kl-flexrow').forEach(function (r) { r.remove(); });
    var tb = body.querySelector('.hours-tbl tbody');
    if (tb) {
      var cols = (body.querySelector('.hours-tbl thead tr') || {}).children ? body.querySelector('.hours-tbl thead tr').children.length : 3;
      conf.flex.forEach(function (f, i) {
        var tr = document.createElement('tr'); tr.className = 'kl-flexrow';
        tr.innerHTML = '<td><b>' + esc(f.name) + '</b> <span class="kl-flextag">גמיש</span></td>' +
          '<td class="hg-hours">' + (f.from && f.to ? 'בין <span class="ltr">' + esc(f.from) + '–' + esc(f.to) + '</span>' : 'בכל שעה') + (f.min ? ' · לפחות <span class="ltr">' + fmt(f.min) + '</span>' : '') + (f.max ? ' · עד <span class="ltr">' + fmt(f.max) + '</span>' : '') + '</td>' +
          '<td class="hg-days">' + (f.days && f.days.length ? f.days.map(function (w) { return DOW_S[w]; }).join(' ') : 'כל יום') + '</td>' +
          (cols > 3 ? '<td><button class="icon-btn is-small" type="button" data-kflexrm="' + i + '" title="מחיקת הסדר הגמיש">✕</button></td>' : '');
        tb.appendChild(tr);
      });
    }
    var d = document.createElement('details'); d.id = 'kl-flex-in-settings';
    d.className = 'card kl-flexdet'; if (conf.flex.length && injectFlex.open) d.open = true;
    d.innerHTML = '<summary class="card-title">פרטי הסדרים הגמישים (' + conf.flex.length + ') — שעות, מינימום, מקסימום וימים</summary>' + await settingsPage('flex');
    d.addEventListener('toggle', function () { injectFlex.open = d.open; });
    var card = tb && tb.closest('.card');
    if (card && card.parentNode) card.parentNode.insertBefore(d, card.nextSibling); else body.appendChild(d);
  }
  function reFlex() { SIDX = null; afterMonth(); refreshDrawer(); return document.getElementById('kl-flex-in-settings') && current === 'settings' ? injectFlex() : renderX('settings'); }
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
      opt('g', 'סדר ג׳ גמיש', 'בערב, בלי שעה קבועה (<span class="ltr">19:00–02:00</span>, עד <span class="ltr">1:45</span>).') + opt('fs', 'שישי־שבת גמיש', 'עד 5 שעות.') + opt('', 'סדר גמיש אחר', 'שם ומשך לבחירתכם — נספר לפי הזמן שמסמנים.'),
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
      if ((b = t.closest('[data-kfbopen]'))) return feedbackDialog();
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
        // 0.0.9 (#126): כמו בסדר רגיל — בוחרים ממתי הסדר הגמיש חל (גם אחורה), והלוח מתעדכן מיד
        var since = SDA.askApplyFrom ? await SDA.askApplyFrom('הוספת סדר גמיש', 'הסדר הגמיש יופיע בלוח מהיום שתבחרו (אפשר גם תאריך שעבר), ויחושב בבואו חשבון ובסיכומים.') : Hebcal.todayKey();
        if (!since) return;
        var nf = kind === 'g' ? { id: uid(), name: 'סדר ג׳', from: '19:00', to: '02:00', min: 0, max: 105, days: [0, 1, 2, 3, 4], mode: 'times' } :
          kind === 'fs' ? { id: uid(), name: 'שישי־שבת', from: '', to: '', min: 0, max: 300, days: [5, 6], mode: 'amount' } : { id: uid(), name: 'סדר גמיש', from: '', to: '', min: 0, max: 0, days: null, mode: 'times' };
        nf.since = since; conf.flex.push(nf);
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
  // 0.0.8 (#122): הסדרים הגמישים בלוח שמירת הסדרים — עמודה (בטבלה) או שורה (בלוח שנה) לכל סדר גמיש, עם מקום למילוי בכל יום
  var lastKeys = null;
  async function afterMonth(keys) {
    if (keys) lastKeys = keys; keys = lastKeys;
    document.querySelectorAll('.kl-fxcell, .kl-fxcol, .kl-fxb').forEach(function (x) { x.remove(); });
    if (!keys || !conf.flex.length) return;
    await loadDays(keys);
    var cellHtml = function (k, f) {
      var w = Hebcal.weekday(k); if (f.days && f.days.length && f.days.indexOf(w) < 0) return ''; if (f.since && k < f.since) return '';
      var rec = ((store['k:fx:' + k.slice(0, 7)] || {})[k] || {})[f.id], m = rec ? flexOf(rec) : 0;
      var cls = 'kl-fxcell' + (m ? ' is-set' : '') + (m && f.min && m < f.min ? ' is-low' : '') + (rec && rec.open ? ' is-open' : '');
      return '<button type="button" class="' + cls + '" data-kfxday="' + esc(k) + '" data-kfxid="' + esc(f.id) + '" title="' + esc(f.name) + ' — לחצו למילוי">' +
        '<span class="kl-fxn">' + esc(f.name) + '</span> ' + (rec && rec.open ? '▶ ' + esc(rec.open) : m ? '<span class="ltr">' + fmt(m) + '</span>' : '+') + '</button>';
    };
    var tbl = document.querySelector('#month-body table');
    if (tbl) {
      var hr = tbl.querySelector('thead tr');
      conf.flex.forEach(function (f) { var th = document.createElement('th'); th.className = 'seder-col kl-fxcol'; th.textContent = f.name + ' (גמיש)'; hr.appendChild(th); });
      tbl.querySelectorAll('tbody tr[data-day]').forEach(function (tr) {
        conf.flex.forEach(function (f) { var td = document.createElement('td'); td.className = 'seder-col kl-fxcol'; td.innerHTML = cellHtml(tr.dataset.day, f); tr.appendChild(td); });
      });
    } else {
      document.querySelectorAll('#month-body .cal-cell[data-day]').forEach(function (el) {
        var h = conf.flex.map(function (f) { return cellHtml(el.dataset.day, f); }).join(''); if (h) el.insertAdjacentHTML('beforeend', h);
      });
    }
  }
  function flexDayDialog(k, fid) {
    var f = conf.flex.filter(function (x) { return x.id === fid; })[0]; if (!f) return;
    var rec = ((store['k:fx:' + k.slice(0, 7)] || {})[k] || {})[fid] || {};
    var lbl = k.split('-').reverse().join('.');
    var body = '<p class="muted">' + esc(f.name) + ' · ' + esc(typeof lbl === 'string' ? lbl : k) + (f.from && f.to ? ' · בין <span class="ltr">' + esc(f.from) + '–' + esc(f.to) + '</span>' : '') + (f.min ? ' · לפחות <span class="ltr">' + fmt(f.min) + '</span>' : '') + '</p>' +
      '<div class="field-row"><label>כמה זמן למדתי</label><input type="text" class="kl-hm" id="kl-dlg-m" value="' + (rec.m ? fmt(rec.m) : '') + '" placeholder="1:45"></div>' +
      '<div class="field-row"><label>או משעה</label><input type="time" id="kl-dlg-s"><span>עד</span><input type="time" id="kl-dlg-e"></div>' +
      ((rec.list || []).length ? '<p>נרשם: ' + rec.list.map(function (x, i) { return '<span class="kl-pill ltr">' + esc(x.s) + '–' + esc(x.e) + ' <button type="button" class="link-btn" data-kdlgdel="' + i + '">✕</button></span>'; }).join(' ') + '</p>' : '') +
      '<p class="muted">סה״כ היום: <b class="ltr">' + fmt(flexOf(rec)) + '</b></p>';
    dialog('סדר גמיש — מילוי ליום', body, [['ביטול', null], ['ניקוי היום', 'clear'], ['שמירה', 'ok']], function (box) {
      box.addEventListener('click', async function (e) { var b = e.target.closest('[data-kdlgdel]'); if (!b) return; var keep = hDay; hDay = k; await flexEdit(fid, function (r) { (r.list || []).splice(+b.dataset.kdlgdel, 1); }); hDay = keep; b.closest('.kl-pill').remove(); afterMonth(); });
    }, async function (box, act) {
      var keep = hDay; hDay = k;
      if (act === 'clear') { await flexEdit(fid, function (r) { delete r.m; r.list = []; delete r.open; }); }
      else {
        var mv = box.querySelector('#kl-dlg-m').value, sv = box.querySelector('#kl-dlg-s').value, ev = box.querySelector('#kl-dlg-e').value, pm = parseHM(mv);
        if (mv && pm == null) { hDay = keep; toast('כתבו כך: 1:45', 'error'); return false; }
        await flexEdit(fid, function (r) { if (mv) r.m = pm; else if (!sv) delete r.m; if (sv && ev) (r.list = r.list || []).push({ s: sv, e: ev }); });
      }
      hDay = keep; afterMonth(); toast('נשמר');
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-kfxday]'); if (!b) return;
    e.preventDefault(); e.stopPropagation(); flexDayDialog(b.dataset.kfxday, b.dataset.kfxid);
  }, true);

  // ------------------------------------------------------------------ boot
  async function seed() {
    var changed = false;
    if (!conf.presetsSeeded && window.SDX && SDX.seedPresets) { await SDX.seedPresets(); conf.presetsSeeded = true; changed = true; }
    if (!conf.marksSeeded && window.SDX && SDX.seedMarks) { await SDX.seedMarks(); conf.marksSeeded = true; changed = true; }
    if (changed) await saveConf();
  }

  // ------------------------------------------------------------------ 0.0.8 (#123): הגדרות לכל עמוד + חיפוש מהיר
  // לכל עמוד — כפתור ⚙ שפותח בחלונית צד רק את ההגדרות של אותו עמוד; 🔍 (או Ctrl+K) — חיפוש חכם בכל העמודים, ההגדרות והפעולות.
  var PAGE_SETS = { 'k-hesbon': ['hesbon', 'remind'], 'month': ['marks', 'summary', 'flex'], 'settings': ['flex', 'sedarim'], 'k-kollelim': ['econ', 'track'], 'k-me': ['general', 'report'], 'k-settings': ['general', 'features'] };
  var VIEW_NAMES = { 'k-hesbon': 'בואו חשבון', 'month': 'שמירת סדרים', 'settings': 'הגדרות סדרים', 'k-kollelim': 'מסגרות', 'k-me': 'פרטים אישיים', 'k-settings': 'הגדרות' };
  function curView() { return current || (window.SDA && SDA.state && SDA.state.view) || 'month'; }
  async function openDrawer(pages, title) {
    var dr = document.getElementById('kl-drawer');
    if (!dr) { dr = document.createElement('aside'); dr.id = 'kl-drawer'; document.body.appendChild(dr); }
    pages = pages || PAGE_SETS[curView()] || ['general'];
    var nm = function (id) { var x = SETPAGES.filter(function (q) { return q[0] === id; })[0]; return x ? x[1] : id; };
    var h = '<div class="kl-drhead"><b>⚙ ' + esc(title || ('הגדרות — ' + (VIEW_NAMES[curView()] || 'העמוד'))) + '</b><button type="button" class="icon-btn" data-kdrx="1" title="סגירה">✕</button></div><div class="kl-drbody">';
    for (var i = 0; i < pages.length; i++) h += '<section class="kl-drsec"><h3>' + esc(nm(pages[i])) + '</h3>' + await settingsPage(pages[i]) + '</section>';
    h += '<p class="kl-drmore"><button type="button" class="link-btn" data-kdrall="1">כל ההגדרות ←</button></p></div>';
    dr.innerHTML = h; dr.dataset.pages = pages.join(','); dr.dataset.title = title || '';
    dr.classList.add('is-on');
  }
  function closeDrawer() { var dr = document.getElementById('kl-drawer'); if (dr) dr.classList.remove('is-on'); }
  function refreshDrawer() { var dr = document.getElementById('kl-drawer'); if (dr && dr.classList.contains('is-on')) setTimeout(function () { openDrawer(dr.dataset.pages.split(','), dr.dataset.title || null); }, 350); }
  // אינדקס החיפוש: עמודים, דפי הגדרות, כותרות ושדות בתוכם, ופעולות
  var SIDX = null;
  async function buildIndex() {
    var out = [];
    Object.keys(VIEW_NAMES).forEach(function (v) { out.push({ t: VIEW_NAMES[v], sub: 'עמוד', go: { view: v } }); });
    for (var i = 0; i < SETPAGES.length; i++) {
      var id = SETPAGES[i][0], d = document.createElement('div');
      out.push({ t: SETPAGES[i][1], sub: 'הגדרות', go: { set: id } });
      try { d.innerHTML = await settingsPage(id); } catch (e) { continue; }
      d.querySelectorAll('.card-title, label b, label, .kl-fr > label, h3, h4').forEach(function (x) {
        var t = (x.textContent || '').replace(/\s+/g, ' ').trim(); if (t.length < 3 || t.length > 70) return;
        out.push({ t: t, sub: 'הגדרות ← ' + SETPAGES[i][1], go: { set: id } });
      });
    }
    [['הוספת סדר', { view: 'settings', click: '#add-seder' }], ['הוספת סדר גמיש', { view: 'settings', click: '#add-seder' }], ['סדר ג׳', { set: 'flex' }], ['טיימר / נכנסתי לסדר', { click: '#kl-qbtn' }],
     ['גיבוי ושחזור', { set: 'backup' }], ['הדפסה', { view: 'month' }], ['דיווח על תקלה', { set: 'report' }], ['תזכורות', { set: 'remind' }], ['קנסות ותשלום', { set: 'econ' }]].forEach(function (a) { out.push({ t: a[0], sub: 'פעולה', go: a[1] }); });
    var seen = {}; SIDX = out.filter(function (x) { var k = x.t + '|' + x.sub; if (seen[k]) return false; seen[k] = 1; return true; });
  }
  function normS(s) { return String(s || '').replace(/[\u0591-\u05C7״׳"'.,:()\-–—]/g, '').replace(/[ךםןףץ]/g, function (c) { return { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' }[c]; }).toLowerCase(); }
  function score(item, q) {
    var t = normS(item.t), words = normS(q).split(/\s+/).filter(Boolean), sc = 0;
    for (var i = 0; i < words.length; i++) {
      var w = words[i], ix = t.indexOf(w);
      if (ix < 0 && w.length > 3) ix = t.indexOf(w.slice(0, -1));          // ״סדרים״ ↔ ״סדר״
      if (ix < 0 && w.length > 2 && /^[והבכלמש]/.test(w)) ix = t.indexOf(w.slice(1));   // אות שימוש
      if (ix < 0) return 0;
      sc += ix === 0 ? 3 : 1;
    }
    return sc + (item.sub === 'עמוד' ? 2 : item.sub === 'הגדרות' ? 1 : 0) - t.length / 100;
  }
  async function openSearch() {
    var sc = document.getElementById('kl-search');
    if (!sc) {
      sc = document.createElement('div'); sc.id = 'kl-search'; sc.className = 'scrim sdx-scrim';
      sc.innerHTML = '<div class="panel is-narrow kl-sbox" role="dialog" aria-label="חיפוש מהיר"><input type="search" id="kl-sq" placeholder="חיפוש פונקציה או הגדרה… (למשל: סדר גמיש, קנס, גיבוי, טיימר)" autocomplete="off"><div id="kl-sres"></div><p class="muted kl-shint">Ctrl+K פותח את החיפוש מכל מקום · ↑↓ ו-Enter לבחירה</p></div>';
      document.body.appendChild(sc);
      sc.addEventListener('click', function (e) { if (e.target === sc) sc.classList.add('is-hidden'); var r = e.target.closest('[data-ksr]'); if (r) pickRes(+r.dataset.ksr); });
      var q = sc.querySelector('#kl-sq'); q.addEventListener('input', drawRes);
      q.addEventListener('keydown', function (e) {
        var list = sc.querySelectorAll('[data-ksr]'), on = sc.querySelector('[data-ksr].is-on'), i = on ? [].indexOf.call(list, on) : -1;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); i = Math.max(0, Math.min(list.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1))); list.forEach(function (x, j) { x.classList.toggle('is-on', j === i); }); }
        else if (e.key === 'Enter') { e.preventDefault(); var b = on || list[0]; if (b) pickRes(+b.dataset.ksr); }
        else if (e.key === 'Escape') sc.classList.add('is-hidden');
      });
    }
    sc.classList.remove('is-hidden'); var qi = sc.querySelector('#kl-sq'); qi.value = ''; qi.focus();
    if (!SIDX) { sc.querySelector('#kl-sres').innerHTML = '<p class="muted">טוען…</p>'; await buildIndex(); }
    drawRes();
  }
  var RES = [];
  function drawRes() {
    var q = document.getElementById('kl-sq').value.trim(), box = document.getElementById('kl-sres');
    RES = q ? SIDX.map(function (x) { return { x: x, s: score(x, q) }; }).filter(function (r) { return r.s > 0; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 12).map(function (r) { return r.x; })
      : SIDX.filter(function (x) { return x.sub === 'עמוד'; });
    box.innerHTML = RES.length ? RES.map(function (x, i) { return '<button type="button" class="kl-sres' + (i === 0 && q ? ' is-on' : '') + '" data-ksr="' + i + '"><b>' + esc(x.t) + '</b><span class="muted">' + esc(x.sub) + '</span></button>'; }).join('') : '<p class="muted">לא נמצא. נסו מילה אחרת.</p>';
  }
  function pickRes(i) {
    var x = RES[i]; if (!x) return; var g = x.go; document.getElementById('kl-search').classList.add('is-hidden');
    if (g.set) { setPage = g.set; openDrawer([g.set], 'הגדרות — ' + x.t); return; }
    if (g.view) SDA.setView(g.view);
    if (g.click) setTimeout(function () { var el = document.querySelector(g.click); if (el) { el.scrollIntoView({ block: 'center' }); el.click(); } }, 250);
  }
  function initUX() {
    if (initUX.done) return; initUX.done = true;
    var bar = document.querySelector('.topbar');
    if (bar && !document.getElementById('kl-ux')) {
      var u = document.createElement('div'); u.id = 'kl-ux'; u.className = 'kl-ux';
      u.innerHTML = '<button type="button" class="icon-btn" id="kl-sbtn" title="חיפוש מהיר בפונקציות ובהגדרות (Ctrl+K)">🔍</button><button type="button" class="icon-btn" id="kl-gear" title="הגדרות העמוד הזה">⚙</button>';
      bar.appendChild(u);
    }
    document.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#kl-sbtn')) return openSearch();
      if (t.closest('#kl-gear')) { var dr = document.getElementById('kl-drawer'); if (dr && dr.classList.contains('is-on')) return closeDrawer(); return openDrawer(); }
      if (t.closest('[data-kdrx]')) return closeDrawer();
      if (t.closest('[data-kdrall]')) { closeDrawer(); return SDA.setView('k-settings'); }
      if (t.closest('#kl-drawer') && t.closest('button')) refreshDrawer();
      var qf = t.closest('[data-kqflex]');
      if (qf) { var keep = hDay; hDay = Hebcal.todayKey(); flexEdit(qf.dataset.kqflex, function (r) { if (r.open) { (r.list = r.list || []).push({ s: r.open, e: hhmm(nowMin()) }); delete r.open; } else r.open = hhmm(nowMin()); }).then(function () { hDay = keep; renderQuick(); afterMonth(); toast('נשמר'); }); }
    });
    document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'ל')) { e.preventDefault(); openSearch(); } });
  }
  async function boot(payload) {
    await loadConf();
    if (!wire.done) { wire(); wire.done = true; }
    renderTabs(); applyLate(); applyBg(); initUX();
    await seed();
    var param = payload && (payload.param || (payload.openParam));
    showSplash(); setTimeout(function () { expNotice().catch(function () {}); }, Math.max(1, +conf.splash.sec || 3) * 1000 + 600);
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
