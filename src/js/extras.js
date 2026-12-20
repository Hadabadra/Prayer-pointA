/* ---------------------------------------------------------------------------
   שמירת סדרים — הרחבות (בסיס: יעקבישראל; מורחב בתוסף ״אברך״).

   הכל בקובץ הזה, מעל הקוד המקורי ובלי לשנות את הלוגיקה שלו. app.js חושף ממשק
   קטן (window.SDA) ושואל את הקובץ הזה בכמה נקודות (טווח הימים, ציור החודש,
   מעבר לשוניות). מה שלא הופעל בהגדרות — לא מופיע במסך הראשי בכלל.

   אחסון (באחסון התוסף של אוצריא, ובקובץ העצמאי ב-localStorage):
     x:conf        ההגדרות של ההרחבות
     x:mk:YYYY-MM  סימונים לפי יום   { 'YYYY-MM-DD': { <markId>: true } }
     x:tm:YYYY-MM  זמני טיימר לפי יום { 'YYYY-MM-DD': [ {s:'HH:MM', e:'HH:MM', m:דקות, n:'הערה'} ] }
     x:tmrun       טיימר פעיל        { at: <ms>, day: 'YYYY-MM-DD' }
--------------------------------------------------------------------------- */
'use strict';

var SDX = (function () {
  var VERSION = '0.0.2';
  var STANDALONE_URL = 'https://github.com/Hadabadra/Prayer-pointA/releases/download/kollel-latest/kollel-standalone.html';
  var PLUGIN_URL = 'https://github.com/Hadabadra/Prayer-pointA/releases/download/kollel-latest/kollel.otzplugin';
  var DOW = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  var DOW_S = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
  var FEATURES = [
    ['range', 'טווח תאריכים חופשי לתצוגה', 'במקום חודש שלם: מתאריך עד תאריך, בלוח העברי או הלועזי.'],
    ['presets', 'תצוגות מוגדרות בסרגל', 'כפתורים בסרגל העליון: סדר מסוים לבד, צירוף סדרים, יום שישי לבד וכדומה.'],
    ['marks', 'סימונים יומיים', 'תענ״ד, סדר מוסר וכל סימון אחר שתגדירו — בכל יום בלוח ובטבלה.'],
    ['tests', 'מבחנים', 'מבחן שבועי, חודשי או חד-פעמי: החומר, תזכורות, הוספה ליומן אוצריא ופתיחת החומר בספרייה.'],
    ['timer', 'טיימר לימוד כללי', 'מסך נפרד: לימוד גם שלא בשעות הסדרים, נשמר ונספר בסיכומים.'],
    ['stats', 'גרפים והתקדמות', 'זמני הלימוד לפי יום, שבוע או חודש, בטווח לבחירה, כולל הסדרים והטיימר.'],
    ['goals', 'יעד שעות', 'יעד לכל יום בשבוע (קבוע או לשבוע אחד), התראה כשלא דווח או כשלא עומדים ביעד.'],
    ['autoIn', 'סימון הגעה אוטומטי בפתיחת אוצריא', 'כשפותחים את אוצריא בזמן סדר ועוד לא נרשמה הגעה — נרשמת הגעה בשעת הפתיחה.'],
    ['askTime', 'רישום הגעה בשעה אחרת', 'בראש המסך, בזמן סדר בלי הגעה: ״התחלתי ב־___״ — למי שהתחיל ללמוד לפני שפתח את המחשב.'],
    ['decline', 'התראה על ירידה עקבית', 'כשזמן הלימוד יורד שלושה שבועות ברציפות.']
  ];

  var conf = defaults();
  var loaded = false;
  var tmTick = null;

  function defaults() {
    return {
      v: 1,
      features: { range: true, presets: true, marks: true, tests: true, timer: true, stats: true, goals: true, autoIn: false, askTime: true, decline: true },
      range: { on: false, from: '', to: '' },
      presets: [
        { id: 'p1', name: 'סדר א׳ לבד', sedarim: ['a'], days: null },
        { id: 'p2', name: 'יום שישי', sedarim: null, days: [5] }
      ],
      activePreset: null,
      marks: [
        { id: 'taanad', name: 'תענ״ד', icon: '✦', on: true, perSeder: true },
        { id: 'musarAm', name: 'מוסר בוקר', icon: '✧', on: true },
        { id: 'musarPm', name: 'מוסר ערב', icon: '✧', on: false }
      ],
      tests: [],
      goals: { week: [0, 0, 0, 0, 0, 0, 0], friShabCombined: false, overrides: {}, alertMissing: true, alertBehind: true },
      statsRange: { from: '', to: '', unit: 'day' }
    };
  }

  // ------------------------------------------------------------------ storage
  function unwrap(r) { return r && r.data !== undefined ? r.data : r; }
  async function sget(key) {
    try { var r = await Otzaria.call('storage.get', { key: key }); if (!r || r.success === false) return null; return unwrap(r); }
    catch (e) { return null; }
  }
  async function sset(key, v) {
    try { var r = await Otzaria.call('storage.set', { key: key, value: v }); return !!(r && r.success !== false); }
    catch (e) { return false; }
  }
  function mergeDeep(base, over) {
    if (!over || typeof over !== 'object' || Array.isArray(over)) return over === undefined ? base : over;
    var out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    Object.keys(over).forEach(function (k) {
      out[k] = (base && typeof base[k] === 'object' && base[k] && !Array.isArray(base[k])) ? mergeDeep(base[k], over[k]) : over[k];
    });
    return out;
  }
  async function loadConf() {
    var raw = await sget('x:conf');
    if (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch (e) { raw = null; } }
    conf = mergeDeep(defaults(), raw || {});
    loaded = true;
    return conf;
  }
  async function saveConf() { await sset('x:conf', JSON.parse(JSON.stringify(conf))); }
  var monthStore = {};
  async function loadM(prefix, ym) {
    var k = prefix + ym;
    if (monthStore[k]) return monthStore[k];
    var v = await sget(k);
    if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) { v = null; } }
    monthStore[k] = v && typeof v === 'object' ? v : {};
    return monthStore[k];
  }
  async function saveM(prefix, ym) { await sset(prefix + ym, monthStore[prefix + ym] || {}); }

  // ------------------------------------------------------------------ helpers
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function on(f) { return !!(conf.features && conf.features[f]); }
  function S() { return window.SDA ? SDA.S() : Model.getSettings(); }
  function nowMin() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  function hhmm(m) { return Calc.toHHMM(m); }
  function fmt(m) { return Calc.formatHM(Math.max(0, Math.round(m || 0))); }
  function addDays(key, n) { return Hebcal.absoluteToKey(Hebcal.keyToAbsolute(key) + n); }
  function keysBetween(a, b) {
    var out = [], x = Hebcal.keyToAbsolute(a), y = Hebcal.keyToAbsolute(b);
    if (y < x) { var t = x; x = y; y = t; }
    for (var i = x; i <= y && out.length < 800; i++) out.push(Hebcal.absoluteToKey(i));
    return out;
  }
  function heb(key) { var h = Hebcal.hebrewOf(key); return Hebcal.gematria(h.day) + ' ' + h.monthName; }
  function greg(key) { var g = Hebcal.keyToYmd(key); return g.day + '/' + g.month + '/' + g.year; }
  function dayName(key) { return 'יום ' + DOW[Hebcal.weekday(key)] + ' ' + heb(key) + ' (' + greg(key) + ')'; }
  function uid() { return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function toast(msg, kind) { try { Otzaria.call(kind === 'error' ? 'ui.showError' : kind === 'success' ? 'ui.showSuccess' : 'ui.showMessage', { message: msg }); } catch (e) {} }
  function sederLabel(id) { var s = S().sedarim && S().sedarim[id]; return (s && s.label) || ('סדר ' + id); }

  // ------------------------------------------------- range / presets (app.js)
  function activePreset() {
    if (!on('presets') || !conf.activePreset) return null;
    for (var i = 0; i < conf.presets.length; i++) if (conf.presets[i].id === conf.activePreset) return conf.presets[i];
    return null;
  }
  /** Called by app.js monthDayKeys(). Null = the regular month. */
  function dayKeys(kind, ptr) {
    var keys = null;
    if (on('range') && conf.range.on && conf.range.from && conf.range.to) keys = keysBetween(conf.range.from, conf.range.to);
    var p = activePreset();
    if (p && p.days && p.days.length && S().viewMode === 'table') {
      var base = keys || Hebcal.monthDays(kind, ptr.year, ptr.month);
      keys = base.filter(function (k) { return p.days.indexOf(Hebcal.weekday(k)) >= 0; });
      if (!keys.length) keys = null;
    }
    return keys;
  }
  function rangeLabel() {
    if (!(on('range') && conf.range.on && conf.range.from && conf.range.to)) return null;
    var kind = S().calendarKind;
    var f = conf.range.from, t = conf.range.to;
    return 'מ־' + (kind === 'hebrew' ? heb(f) : greg(f)) + ' עד ' + (kind === 'hebrew' ? heb(t) : greg(t));
  }

  function topbarHtml() {
    var h = '';
    if (on('presets') && conf.presets.length) {
      h += '<div class="sdx-presets" role="group" aria-label="תצוגות">';
      h += '<button type="button" class="sdx-chip' + (!conf.activePreset ? ' is-on' : '') + '" data-xpreset="">הכל</button>';
      conf.presets.forEach(function (p) {
        h += '<button type="button" class="sdx-chip' + (conf.activePreset === p.id ? ' is-on' : '') + '" data-xpreset="' + esc(p.id) + '">' + esc(p.name) + '</button>';
      });
      h += '</div>';
    }
    if (on('range')) {
      h += '<button type="button" class="sdx-chip' + (conf.range.on ? ' is-on' : '') + '" id="sdx-range-btn" title="טווח תאריכים לתצוגה">📅 ' +
        (conf.range.on && rangeLabel() ? esc(rangeLabel()) + ' ✕' : 'טווח') + '</button>';
    }
    return h;
  }
  function renderTopbar() {
    var slot = $('sdx-topbar');
    if (!slot) {
      // אברך 0.0.3: הבחירה מה להציג (סדרים / הכל / טווח) — בעמוד שמירת הסדרים, לא בסרגל העליון
      var page = document.getElementById('view-month'); if (!page) return;
      slot = document.createElement('div'); slot.id = 'sdx-topbar'; slot.className = 'sdx-topbar sdx-pagebar';
      var head = page.querySelector('.month-head');
      page.insertBefore(slot, head || page.firstChild);
    }
    slot.innerHTML = topbarHtml();
    renderTabs();
  }
  async function applyPreset(id) {
    conf.activePreset = id || null;
    var p = activePreset();
    S().display = S().display || {};
    S().display.sedarim = p && p.sedarim && p.sedarim.length ? p.sedarim.slice() : null;
    try { await Model.saveSettings(); } catch (e) {}
    await saveConf();
    renderTopbar();
    if (window.SDA) await SDA.refresh();
  }
  function openRangeDialog() {
    if (conf.range.on) { conf.range.on = false; saveConf().then(function () { renderTopbar(); SDA.refresh(); }); return; }
    var today = Hebcal.todayKey();
    var f = conf.range.from || addDays(today, -30), t = conf.range.to || today;
    dialog('טווח תאריכים לתצוגה',
      '<div class="field-row"><label>מתאריך</label><input type="date" id="sdx-rf" value="' + esc(f) + '"> <span class="muted" id="sdx-rfh">' + esc(heb(f)) + '</span></div>' +
      '<div class="field-row"><label>עד תאריך</label><input type="date" id="sdx-rt" value="' + esc(t) + '"> <span class="muted" id="sdx-rth">' + esc(heb(t)) + '</span></div>' +
      '<div class="field-row"><label>תצוגה לפי</label><select id="sdx-rk"><option value="hebrew">הלוח העברי</option><option value="gregorian">הלוח הלועזי</option></select>' +
      '<span class="muted">(בכל יום מוצגים שני התאריכים — משולב)</span></div>' +
      '<div class="field-row"><button type="button" class="btn is-small" data-rq="7">שבוע אחרון</button><button type="button" class="btn is-small" data-rq="30">30 יום</button><button type="button" class="btn is-small" data-rq="90">3 חודשים</button><button type="button" class="btn is-small" data-rq="365">שנה</button></div>',
      [['ביטול', null], ['הצגה', 'ok']], function (box) {
        box.querySelector('#sdx-rk').value = S().calendarKind || 'hebrew';
        box.addEventListener('input', function () {
          var a = box.querySelector('#sdx-rf').value, b = box.querySelector('#sdx-rt').value;
          if (a) box.querySelector('#sdx-rfh').textContent = heb(a);
          if (b) box.querySelector('#sdx-rth').textContent = heb(b);
        });
        box.addEventListener('click', function (e) {
          var q = e.target.closest('[data-rq]'); if (!q) return;
          box.querySelector('#sdx-rt').value = today; box.querySelector('#sdx-rf').value = addDays(today, -(+q.dataset.rq) + 1);
          box.dispatchEvent(new Event('input'));
        });
      }, async function (box) {
        var a = box.querySelector('#sdx-rf').value, b = box.querySelector('#sdx-rt').value;
        if (!a || !b) { toast('נא לבחור שני תאריכים', 'error'); return false; }
        if (keysBetween(a, b).length > 750) { toast('טווח עד שנתיים', 'error'); return false; }
        conf.range = { on: true, from: a <= b ? a : b, to: a <= b ? b : a };
        var k = box.querySelector('#sdx-rk').value;
        if (k && k !== S().calendarKind) { S().calendarKind = k; try { await Model.saveSettings(); } catch (e) {} }
        await saveConf(); renderTopbar(); await SDA.refresh();
      });
  }

  // ------------------------------------------------------------- tiny dialog
  function dialog(title, body, actions, onOpen, onOk) {
    var sc = document.createElement('div'); sc.className = 'scrim sdx-scrim';
    sc.innerHTML = '<div class="panel is-narrow" role="dialog" aria-modal="true"><header class="panel-head"><h2 class="panel-title">' + esc(title) + '</h2></header>' +
      '<div class="panel-body">' + body + '</div><footer class="panel-foot">' +
      actions.map(function (a) { return '<button type="button" class="btn' + (a[1] === 'ok' ? ' is-primary' : '') + '" data-xa="' + (a[1] || '') + '">' + esc(a[0]) + '</button>'; }).join('') +
      '</footer></div>';
    document.body.appendChild(sc);
    var box = sc.querySelector('.panel-body');
    if (onOpen) onOpen(box);
    sc.addEventListener('click', async function (e) {
      if (e.target === sc) { sc.remove(); return; }
      var b = e.target.closest('[data-xa]'); if (!b) return;
      if (b.dataset.xa === 'ok' && onOk) { var r = await onOk(box); if (r === false) return; }
      sc.remove();
    });
    return sc;
  }

  // ------------------------------------------------------------------- tabs
  var EXTRA_TABS = [['timer', 'טיימר'], ['stats', 'גרפים'], ['goals', 'יעדים'], ['tests', 'מבחנים']];
  function renderTabs() {
    var nav = $('view-tabs'); if (!nav) return;
    var settingsTab = nav.querySelector('[data-view="settings"]');
    EXTRA_TABS.forEach(function (t) {
      var b = nav.querySelector('[data-view="x-' + t[0] + '"]');
      if (on(t[0])) {
        if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'tab'; b.setAttribute('data-view', 'x-' + t[0]); b.textContent = t[1]; nav.insertBefore(b, settingsTab); }
      } else if (b) b.remove();
    });
    var view = $('sdx-view');
    if (!view) {
      view = document.createElement('section'); view.className = 'view is-hidden'; view.id = 'sdx-view';
      $('content').appendChild(view);
    }
  }
  var current = 'month';
  function onView(v) {
    current = v;
    var view = $('sdx-view');
    var isX = v.indexOf('x-') === 0;
    if (view) view.classList.toggle('is-hidden', !isX);
    if (isX) renderX(v.slice(2));
    if (v === 'settings') setTimeout(addSettingsEntry, 0);
    if (window.KL && KL.onView) KL.onView(v);
  }
  function reSettings() { if (window.KL && current === 'k-settings') return KL.onView('k-settings'); return renderX('settings'); }   // 0.0.3: תוקנה קריאה רקורסיבית
  function renderX(name) {
    var view = $('sdx-view'); if (!view) return;
    if (name === 'timer') return renderTimer(view);
    if (name === 'stats') return renderStats(view);
    if (name === 'goals') return renderGoals(view);
    if (name === 'tests') return renderTests(view);
    if (name === 'settings') return renderSettings(view);
  }

  // -------------------------------------------------- study minutes per day
  async function loadDays(keys) {
    try { await Model.loadRange(keys); } catch (e) {}
    var months = {};
    keys.forEach(function (k) { months[k.slice(0, 7)] = 1; });
    for (var ym in months) { await loadM('x:tm:', ym); await loadM('x:mk:', ym); }
    if (window.KL && KL.loadDays) await KL.loadDays(keys);
  }
  function sederMinutes(key) {
    var ids = Model.sederIdsOn(key) || [], sum = 0, today = Hebcal.todayKey(), now = nowMin();
    for (var i = 0; i < ids.length; i++) {
      var rec = Model.sederRecord(key, ids[i]); if (!rec || !rec.events || !rec.events.length) continue;
      try {
        var ev = Calc.evaluate(Model.defFor(ids[i], key), rec, key === today ? now : 24 * 60);
        sum += ev.studyMinutes || 0;
      } catch (e) {}
    }
    return sum;
  }
  function timerMinutes(key) {
    var m = monthStore['x:tm:' + key.slice(0, 7)] || {};
    var list = m[key] || [], sum = 0;
    for (var i = 0; i < list.length; i++) sum += list[i].m || 0;
    if (window.KL && KL.flexMinutes) sum += KL.flexMinutes(key);
    return sum;
  }
  function reported(key) {
    var ids = Model.sederIdsOn(key) || [];
    for (var i = 0; i < ids.length; i++) { var r = Model.sederRecord(key, ids[i]); if (r && ((r.events && r.events.length) || r.absent)) return true; }
    return timerMinutes(key) > 0;
  }

  // ------------------------------------------------------------- month hook
  async function afterMonth(keys) {
    renderTopbar();
    var p = activePreset();
    if (p && p.days && p.days.length && S().viewMode === 'calendar') {
      document.querySelectorAll('.cal-cell[data-day]').forEach(function (c) {
        c.classList.toggle('sdx-dim', p.days.indexOf(Hebcal.weekday(c.dataset.day)) < 0);
      });
    }
    if (on('marks')) {
      var marks = conf.marks.filter(function (m) { return m.on; });
      if (marks.length) {
        var months = {}; (keys || []).forEach(function (k) { months[k.slice(0, 7)] = 1; });
        for (var ym in months) await loadM('x:mk:', ym);
        document.querySelectorAll('.cal-cell[data-day], tr[data-day]').forEach(function (el) {
          if (el.querySelector('.sdx-marks')) return;
          var k = el.dataset.day, rec = (monthStore['x:mk:' + k.slice(0, 7)] || {})[k] || {};
          var ids = []; try { ids = Model.sederIdsOn(k) || []; } catch (x) {}
          var html = '<span class="sdx-marks">' + marks.map(function (m) {
            var list = m.perSeder ? ids.filter(function (id) { return !m.sedarim || !m.sedarim.length || m.sedarim.indexOf(id) >= 0; }).map(function (id) { return [m.id + '@' + id, m.name + ' — ' + sederLabel(id), (S().sedarim[id] && S().sedarim[id].label || id).replace(/^סדר\s*/, '')]; }) : [[m.id, m.name, '']];
            return list.map(function (it) {
              var v = !!rec[it[0]];
              return '<button type="button" class="sdx-mark' + (v ? ' is-on' : '') + '" data-xmark="' + esc(it[0]) + '" data-xday="' + esc(k) + '" title="' + esc(it[1]) + (v ? ' ✓' : '') + '" aria-pressed="' + v + '">' + esc(m.icon || '•') + (it[2] ? '<sub>' + esc(it[2]) + '</sub>' : '') + '<span class="sdx-mark-n">' + esc(it[1]) + '</span></button>';
            }).join('');
          }).join('') + '</span>';
          var host = el.tagName === 'TR' ? el.lastElementChild : el;
          if (host) host.insertAdjacentHTML('beforeend', html);
        });
      }
    }
    // שורת פעולות מעל החודש: רישום הגעה בשעה אחרת, טיימר פעיל, מבחן קרוב, יעד
    var slot = $('sdx-strip');
    if (!slot) { slot = document.createElement('div'); slot.id = 'sdx-strip'; var pb = $('punch-bar'); if (pb) pb.parentNode.insertBefore(slot, pb.nextSibling); }
    slot.innerHTML = await stripHtml();
    if (window.KL && KL.afterMonth) { try { await KL.afterMonth(keys); } catch (x) {} }
  }
  async function stripHtml() {
    var h = '', today = Hebcal.todayKey(), now = nowMin();
    if (on('askTime')) {
      var ids = Model.sederIdsOn(today) || [];
      for (var i = 0; i < ids.length; i++) {
        var d = Model.defFor(ids[i], today), s = Calc.toMinutes(d.start), e = Calc.toMinutes(d.end);
        var rec = Model.sederRecord(today, ids[i]);
        if (s != null && e != null && now >= s - 30 && now <= e && !(rec && rec.events && rec.events.length) && !(rec && rec.absent)) {
          h += '<div class="sdx-ask"><span>' + esc(d.label || sederLabel(ids[i])) + ' — התחלתי ללמוד ב־</span>' +
            '<input type="time" id="sdx-at-' + esc(ids[i]) + '" value="' + esc(d.start) + '">' +
            '<button type="button" class="btn is-small is-primary" data-xarrive="' + esc(ids[i]) + '">רישום</button>' +
            '<span class="muted">(למי שהתחיל לפני שפתח את המחשב)</span></div>';
        }
      }
    }
    // 0.0.9 (#126): כל הודעה בלוח — ✕ סוגר אותה עד מחר
    var dis = (await sget('x:dismiss')) || {}, X = function (k) { return ' <button type="button" class="link-btn sdx-x" data-xdis="' + k + '" title="סגירה עד מחר" aria-label="סגירה">✕</button>'; }, shown = function (k) { return dis[k] !== today; };
    if (on('timer') && shown('timer')) {
      var run = await sget('x:tmrun');
      if (run && (run.at || run.acc)) h += '<div class="sdx-info">⏱ טיימר לימוד ' + (run.at ? 'פועל' : 'מושהה') + ': ' + fmt(el(run) / 60000) + ' <button type="button" class="link-btn" data-xgo="timer">לטיימר</button>' + X('timer') + '</div>';
    }
    if (on('tests') && shown('tests')) {
      var t = nextTests(14)[0];
      if (t) h += '<div class="sdx-info">📝 מבחן: ' + esc(t.t.title) + ' — ' + esc(dayName(t.day)) + (t.t.time ? ' ' + esc(t.t.time) : '') + ' <button type="button" class="link-btn" data-xgo="tests">למבחנים</button>' + X('tests') + '</div>';
    }
    if (on('goals') && shown('goals')) {
      var g = await goalStatus(today);
      if (g) h += '<div class="sdx-info' + (g.behind ? ' is-warn' : '') + '">🎯 ' + esc(g.text) + ' <button type="button" class="link-btn" data-xgo="goals">ליעדים</button>' + X('goals') + '</div>';
    }
    return h;
  }

  // --------------------------------------------------------------- timer
  async function renderTimer(view) {
    var today = Hebcal.todayKey();
    await loadM('x:tm:', today.slice(0, 7));
    var run = await sget('x:tmrun');
    var list = (monthStore['x:tm:' + today.slice(0, 7)] || {})[today] || [];
    var h = '<div class="sdx-page"><h2 class="sdx-h">⏱ טיימר לימוד</h2>' +
      '<p class="muted">ללימוד שלא בשעות הסדרים. כל מה שנמדד כאן נספר בגרפים וביעדים, יחד עם זמני הסדרים.</p>' +
      '<div class="sdx-timer"><div class="sdx-clock" id="sdx-clock">' + (run && (run.at || run.acc) ? fmtClock(el(run)) : '0:00:00') + '</div>' +
      '<div class="field-row sdx-center">' + (run && (run.at || run.acc)
        ? (run.at ? '<button type="button" class="btn" data-xtimer="pause">⏸ השהיה</button>' : '<button type="button" class="btn" data-xtimer="resume">▶ המשך</button>') +
          '<button type="button" class="btn" data-xtimer="save" title="שומר את הזמן עד עכשיו, והטיימר ממשיך">💾 שמירה וממשיך</button><button type="button" class="btn is-primary" data-xtimer="stop">⏹ עצירה ושמירה</button><button type="button" class="btn" data-xtimer="cancel">ביטול</button>'
        : '<button type="button" class="btn is-primary" data-xtimer="start">▶ התחלה</button>') + '</div>' +
      '<div class="field-row sdx-center"><input type="text" id="sdx-tnote" placeholder="מה למדתי (רשות)" maxlength="80"></div></div>' +
      '<div class="card"><h3 class="card-title">היום — ' + esc(heb(today)) + ' · סך הכל ' + fmt(timerMinutes(today)) + '</h3>';
    if (!list.length) h += '<p class="muted">עוד לא נמדד היום.</p>';
    list.forEach(function (x, i) {
      h += '<div class="ev-row"><span class="ltr">' + esc(x.s) + '–' + esc(x.e) + '</span><span>' + fmt(x.m) + '</span><span class="muted">' + esc(x.n || '') + '</span><button type="button" class="btn is-small is-danger" data-xtdel="' + i + '">מחיקה</button></div>';
    });
    h += '<div class="field-row"><span>הוספה ידנית:</span><input type="time" id="sdx-ms"> <span>עד</span> <input type="time" id="sdx-me"> <button type="button" class="btn is-small" data-xtimer="manual">הוספה</button></div></div>';
    h += await timerHistory(today) + '</div>';
    view.innerHTML = h;
    clearInterval(tmTick);
    if (run && run.at) tmTick = setInterval(function () { var c = $('sdx-clock'); if (c && current === 'x-timer') c.textContent = fmtClock(el(run)); else clearInterval(tmTick); }, 1000);
  }
  // 0.0.9 (#126): היסטוריית הטיימר — 60 הימים האחרונים, יום־יום עם סך הכל והמדידות
  async function timerHistory(today) {
    var ym = today.slice(0, 7), d = new Date(today + 'T12:00:00'); d.setDate(d.getDate() - 60);
    var yms = [ym], p = d.toISOString().slice(0, 7); while (p < ym && yms.indexOf(p) < 0) { yms.push(p); var q = new Date(p + '-15T12:00:00'); q.setMonth(q.getMonth() + 1); p = q.toISOString().slice(0, 7); }
    var days = [];
    for (var i = 0; i < yms.length; i++) { await loadM('x:tm:', yms[i]); var m = monthStore['x:tm:' + yms[i]] || {}; Object.keys(m).forEach(function (k) { if (k < today && (m[k] || []).length) days.push([k, m[k]]); }); }
    days.sort(function (a, b) { return a[0] < b[0] ? 1 : -1; }); days = days.slice(0, 60);
    if (!days.length) return '<div class="card"><h3 class="card-title">היסטוריה</h3><p class="muted">אין עדיין מדידות מימים קודמים.</p></div>';
    var tot = days.reduce(function (a, x) { return a + x[1].reduce(function (s, e) { return s + (e.m || 0); }, 0); }, 0);
    return '<div class="card"><h3 class="card-title">היסטוריה — ' + days.length + ' ימים · ' + fmt(tot) + ' שעות</h3>' + days.map(function (x) {
      var t = x[1].reduce(function (s, e) { return s + (e.m || 0); }, 0);
      return '<details class="sdx-hist"><summary><b>' + esc(heb(x[0])) + '</b> · ' + fmt(t) + '</summary>' + x[1].map(function (e) { return '<div class="ev-row"><span class="ltr">' + esc(e.s) + '–' + esc(e.e) + '</span><span>' + fmt(e.m) + '</span><span class="muted">' + esc(e.n || '') + '</span></div>'; }).join('') + '</details>';
    }).join('') + '</div>';
  }
  function el(run) { return (run.acc || 0) + (run.at ? Date.now() - run.at : 0); }
  function fmtClock(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
  async function addTimerEntry(day, s, e, n) {
    var a = Calc.toMinutes(s), b = Calc.toMinutes(e); if (a == null || b == null) return false;
    if (b < a) b += 24 * 60;
    var ym = day.slice(0, 7); await loadM('x:tm:', ym);
    var m = monthStore['x:tm:' + ym]; (m[day] = m[day] || []).push({ s: s, e: e, m: b - a, n: n || '' });
    await saveM('x:tm:', ym); return true;
  }
  async function timerAction(act) {
    var today = Hebcal.todayKey();
    if (act === 'save') { await timerAction('stop'); return timerAction('start'); }   // 0.0.9 (#126): שמירה — נשמר עד עכשיו, והטיימר ממשיך
    if (window.KL && KL.timerOp && act !== 'manual') { await KL.timerOp(act, ($('sdx-tnote') || {}).value || ''); return renderX('timer'); }
    if (act === 'start') { await sset('x:tmrun', { at: Date.now(), day: today }); }
    else if (act === 'stop' || act === 'cancel') {
      var run = await sget('x:tmrun');
      await sset('x:tmrun', null);
      if (act === 'stop' && run && run.at) {
        var mins = Math.round((Date.now() - run.at) / 60000);
        if (mins >= 1) {
          var st = new Date(run.at); var s = hhmm(st.getHours() * 60 + st.getMinutes()); var e = hhmm(nowMin());
          var note = ($('sdx-tnote') || {}).value || '';
          await addTimerEntry(run.day || today, s, e, note);
          toast('נשמרו ' + fmt(mins) + ' שעות לימוד', 'success');
        }
      }
    } else if (act === 'manual') {
      var a = $('sdx-ms').value, b = $('sdx-me').value;
      if (!a || !b) { toast('נא למלא שעת התחלה וסיום', 'error'); return; }
      await addTimerEntry(today, a, b, ($('sdx-tnote') || {}).value || '');
    }
    renderX('timer');
  }

  // --------------------------------------------------------------- stats
  function bucketOf(key, unit) {
    if (unit === 'day') return key;
    if (unit === 'week') return addDays(key, -Hebcal.weekday(key));
    if (S().calendarKind === 'hebrew') { var h = Hebcal.hebrewOf(key); return 'h' + h.year + '-' + h.month; }
    return key.slice(0, 7);
  }
  function bucketLabel(b, unit) {
    if (unit === 'day') return DOW_S[Hebcal.weekday(b)] + ' ' + (S().calendarKind === 'hebrew' ? heb(b) : greg(b).replace(/\/\d+$/, ''));
    if (unit === 'week') return 'שבוע ' + (S().calendarKind === 'hebrew' ? heb(b) : greg(b).replace(/\/\d+$/, ''));
    if (b[0] === 'h') { var p = b.slice(1).split('-'); return Hebcal.monthName(+p[0], +p[1]); }
    return b;
  }
  async function series(from, to, unit) {
    var keys = keysBetween(from, to);
    await loadDays(keys);
    var map = {}, order = [];
    keys.forEach(function (k) {
      var b = bucketOf(k, unit);
      if (!map[b]) { map[b] = { b: b, seder: 0, timer: 0, goal: 0, days: 0 }; order.push(b); }
      map[b].seder += sederMinutes(k); map[b].timer += timerMinutes(k); map[b].goal += goalFor(k); map[b].days++;
    });
    return order.map(function (b) { return map[b]; });
  }
  async function renderStats(view) {
    var today = Hebcal.todayKey(), r = conf.statsRange;
    var from = r.from || addDays(today, -27), to = r.to || today, unit = r.unit || 'day';
    view.innerHTML = '<div class="sdx-page"><h2 class="sdx-h">📊 גרפים והתקדמות</h2><p class="muted">טוען…</p></div>';
    var data = await series(from, to, unit);
    var max = 60; data.forEach(function (d) { max = Math.max(max, d.seder + d.timer, d.goal); });
    var W = Math.max(320, data.length * 26), H = 200, bw = Math.max(6, Math.floor(W / Math.max(1, data.length)) - 6);
    var svg = '<svg class="sdx-chart" viewBox="0 0 ' + (W + 40) + ' ' + (H + 40) + '" role="img" aria-label="זמני לימוד">';
    for (var g = 0; g <= 4; g++) { var y = H - H * g / 4 + 10; svg += '<line class="sdx-grid" x1="0" x2="' + W + '" y1="' + y + '" y2="' + y + '"/><text class="sdx-ax" x="' + (W + 4) + '" y="' + (y + 4) + '">' + fmt(max * g / 4) + '</text>'; }
    var lines = conf.statsType === 'line';   // 0.0.9 (#126): גרף קווים או עמודות
    if (lines) {
      var px = function (i) { return W - (i + 0.5) * (W / data.length); }, py = function (v) { return H + 10 - H * v / max; };
      var pl = function (f, cls) { return '<polyline class="' + cls + '" fill="none" points="' + data.map(function (d, i) { return px(i).toFixed(1) + ',' + py(f(d)).toFixed(1); }).join(' ') + '"/>'; };
      svg += pl(function (d) { return d.seder + d.timer; }, 'sdx-ln-tot') + pl(function (d) { return d.seder; }, 'sdx-ln-s');
      if (data.some(function (d) { return d.goal; })) svg += pl(function (d) { return d.goal; }, 'sdx-ln-g');
      data.forEach(function (d, i) { svg += '<circle class="sdx-dot" cx="' + px(i).toFixed(1) + '" cy="' + py(d.seder + d.timer).toFixed(1) + '" r="3"><title>' + esc(bucketLabel(d.b, unit)) + ' — ' + fmt(d.seder + d.timer) + ' (סדרים ' + fmt(d.seder) + ', טיימר ' + fmt(d.timer) + ')</title></circle>'; });
    }
    if (!lines) data.forEach(function (d, i) {
      var x = W - (i + 1) * (W / data.length) + 3; // מימין לשמאל
      var hs = H * d.seder / max, ht = H * d.timer / max;
      svg += '<rect class="sdx-bar-s" x="' + x + '" y="' + (H + 10 - hs) + '" width="' + bw + '" height="' + hs + '"><title>' + esc(bucketLabel(d.b, unit)) + ' — סדרים ' + fmt(d.seder) + '</title></rect>';
      svg += '<rect class="sdx-bar-t" x="' + x + '" y="' + (H + 10 - hs - ht) + '" width="' + bw + '" height="' + ht + '"><title>' + esc(bucketLabel(d.b, unit)) + ' — טיימר ' + fmt(d.timer) + '</title></rect>';
      if (d.goal) { var gy = H + 10 - H * d.goal / max; svg += '<line class="sdx-goal" x1="' + x + '" x2="' + (x + bw) + '" y1="' + gy + '" y2="' + gy + '"/>'; }
    });
    svg += '</svg>';
    var tot = data.reduce(function (a, d) { return a + d.seder + d.timer; }, 0), goalTot = data.reduce(function (a, d) { return a + d.goal; }, 0);
    var half = Math.floor(data.length / 2), A = 0, B = 0;
    data.forEach(function (d, i) { if (i < half) A += d.seder + d.timer; else if (i >= data.length - half) B += d.seder + d.timer; });
    var trend = half ? (B > A * 1.05 ? '📈 התקדמות לעומת החצי הראשון של הטווח' : B < A * 0.95 ? '📉 נסיגה לעומת החצי הראשון של הטווח' : '➖ יציב') : '';
    var rows = data.slice().reverse().map(function (d) {
      return '<tr><td>' + esc(bucketLabel(d.b, unit)) + '</td><td>' + fmt(d.seder) + '</td><td>' + fmt(d.timer) + '</td><td><b>' + fmt(d.seder + d.timer) + '</b></td>' + (goalTot ? '<td>' + (d.goal ? fmt(d.goal) : '—') + '</td>' : '') + '</tr>';
    }).join('');
    view.innerHTML = '<div class="sdx-page"><h2 class="sdx-h">📊 גרפים והתקדמות</h2>' +
      '<div class="field-row"><label>מתאריך</label><input type="date" id="sdx-sf" value="' + esc(from) + '"><label>עד</label><input type="date" id="sdx-st" value="' + esc(to) + '">' +
      '<div class="seg" id="sdx-su">' + [['day', 'יום'], ['week', 'שבוע'], ['month', 'חודש']].map(function (u) { return '<button type="button" class="seg-btn' + (u[0] === unit ? ' is-active' : '') + '" data-xunit="' + u[0] + '">' + u[1] + '</button>'; }).join('') + '</div>' +
      '<div class="seg">' + [['bar', 'עמודות'], ['line', 'קווים']].map(function (u) { return '<button type="button" class="seg-btn' + ((conf.statsType || 'bar') === u[0] ? ' is-active' : '') + '" data-xstype="' + u[0] + '">' + u[1] + '</button>'; }).join('') + '</div>' +
      '<button type="button" class="btn is-small" data-xstats="go">הצגה</button></div>' +
      '<div class="cards-row"><div class="card"><h3 class="card-title">סך הכל בטווח</h3><p class="sdx-big">' + fmt(tot) + '</p>' + (goalTot ? '<p class="muted">היעד: ' + fmt(goalTot) + ' · ' + Math.round(100 * tot / goalTot) + '%</p>' : '') + '<p>' + esc(trend) + '</p></div></div>' +
      '<div class="card sdx-chart-wrap">' + svg + '<p class="sdx-legend"><span class="sdx-lg-s"></span> סדרים <span class="sdx-lg-t"></span> ' + (lines ? 'סך הכל (סדרים + טיימר)' : 'טיימר') + (goalTot ? ' <span class="sdx-lg-g"></span> יעד' : '') + '</p></div>' +
      '<div class="card"><table class="sdx-table"><thead><tr><th>תקופה</th><th>סדרים</th><th>טיימר</th><th>סך הכל</th>' + (goalTot ? '<th>יעד</th>' : '') + '</tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  // --------------------------------------------------------------- goals
  function weekStart(key) { return addDays(key, -Hebcal.weekday(key)); }
  function goalFor(key) {
    if (!on('goals')) return 0;
    var ov = conf.goals.overrides && conf.goals.overrides[weekStart(key)];
    var arr = ov || conf.goals.week || [];
    return Math.round((+arr[Hebcal.weekday(key)] || 0) * 60);
  }
  async function goalStatus(today) {
    var ws = weekStart(today), keys = keysBetween(ws, today);
    await loadDays(keys);
    var done = 0, goal = 0, weekGoal = 0;
    keys.forEach(function (k) { done += sederMinutes(k) + timerMinutes(k); goal += goalFor(k); });
    for (var i = 0; i < 7; i++) weekGoal += goalFor(addDays(ws, i));
    if (!weekGoal) return null;
    var left = Math.max(0, weekGoal - done);
    return { done: done, goal: goal, weekGoal: weekGoal, behind: done < goal,
      text: 'השבוע: ' + fmt(done) + ' מתוך ' + fmt(weekGoal) + ' · נשאר ' + fmt(left) + (done < goal ? ' · מאחורי היעד עד היום ב־' + fmt(goal - done) : ' · עומדים ביעד') };
  }
  async function renderGoals(view) {
    var today = Hebcal.todayKey(), ws = weekStart(today);
    var g = conf.goals, ov = g.overrides[ws];
    var keys = []; for (var i = 0; i < 7; i++) keys.push(addDays(ws, i));
    await loadDays(keys);
    var rows = '', sumD = 0, sumG = 0, fsD = 0, fsG = 0;
    keys.forEach(function (k, i) {
      var d = sederMinutes(k) + timerMinutes(k), t = goalFor(k); sumD += d; sumG += t;
      if (i >= 5) { fsD += d; fsG += t; }
      if (g.friShabCombined && i >= 5) return;
      rows += '<tr' + (k === today ? ' class="is-today"' : '') + '><td>' + esc(DOW[i]) + ' ' + esc(heb(k)) + '</td><td>' + (t ? fmt(t) : '—') + '</td><td>' + fmt(d) + '</td><td class="' + (t && d < t && k <= today ? 'sdx-neg' : '') + '">' + (t ? (d >= t ? '✓' : '−' + fmt(t - d)) : '') + '</td></tr>';
    });
    if (g.friShabCombined) rows += '<tr><td>שישי ושבת (יחד)</td><td>' + (fsG ? fmt(fsG) : '—') + '</td><td>' + fmt(fsD) + '</td><td class="' + (fsG && fsD < fsG ? 'sdx-neg' : '') + '">' + (fsG ? (fsD >= fsG ? '✓' : '−' + fmt(fsG - fsD)) : '') + '</td></tr>';
    var arr = ov || g.week;
    var inputs = DOW.map(function (n, i) { return '<label class="sdx-gi">' + esc(n) + '<input type="number" min="0" max="18" step="0.25" data-xg="' + i + '" value="' + (+arr[i] || 0) + '"></label>'; }).join('');
    view.innerHTML = '<div class="sdx-page"><h2 class="sdx-h">🎯 יעד שעות</h2>' +
      '<div class="card"><h3 class="card-title">השבוע — מ־' + esc(heb(ws)) + '</h3><table class="sdx-table"><thead><tr><th>יום</th><th>יעד</th><th>בפועל</th><th>הפרש</th></tr></thead><tbody>' + rows + '</tbody>' +
      '<tfoot><tr><th>סך הכל</th><th>' + fmt(sumG) + '</th><th>' + fmt(sumD) + '</th><th>' + (sumG ? (sumD >= sumG ? '✓' : 'נשאר ' + fmt(sumG - sumD)) : '') + '</th></tr></tfoot></table>' +
      '<p class="muted">נספרים זמני הלימוד בסדרים (לפי הרישום) וזמני הטיימר.</p></div>' +
      '<div class="card"><h3 class="card-title">הגדרת היעד (שעות ביום)</h3><div class="sdx-goals">' + inputs + '</div>' +
      '<div class="field-row"><label><input type="radio" name="sdx-gm" value="fixed"' + (!ov ? ' checked' : '') + '> קבוע לכל שבוע</label><label><input type="radio" name="sdx-gm" value="week"' + (ov ? ' checked' : '') + '> לשבוע הזה בלבד</label></div>' +
      '<div class="field-row"><label><input type="checkbox" id="sdx-fs"' + (g.friShabCombined ? ' checked' : '') + '> יעד אחד לשישי ושבת יחד</label></div>' +
      '<div class="field-row"><label><input type="checkbox" id="sdx-am"' + (g.alertMissing ? ' checked' : '') + '> התראה כשיום עבר בלי דיווח</label><label><input type="checkbox" id="sdx-ab"' + (g.alertBehind ? ' checked' : '') + '> התראה כשלא עומדים ביעד</label></div>' +
      '<div class="field-row"><span class="muted">מוכן מראש:</span><button type="button" class="btn is-small" data-xgp="9">9 שעות א׳–ה׳</button><button type="button" class="btn is-small" data-xgp="10">10 שעות א׳–ה׳ (חבורת מקבלי עול תורה)</button><button type="button" class="btn is-small" data-xgp="0">איפוס</button></div>' +
      '<button type="button" class="btn is-primary" data-xgsave="1">שמירה</button></div></div>';
  }
  async function saveGoals(preset) {
    var vals = [];
    document.querySelectorAll('[data-xg]').forEach(function (inp) { vals[+inp.dataset.xg] = Math.max(0, +inp.value || 0); });
    if (preset != null) vals = [preset, preset, preset, preset, preset, 0, 0];
    var mode = (document.querySelector('input[name=sdx-gm]:checked') || {}).value || 'fixed';
    var ws = weekStart(Hebcal.todayKey());
    if (mode === 'week') conf.goals.overrides[ws] = vals; else { conf.goals.week = vals; delete conf.goals.overrides[ws]; }
    conf.goals.friShabCombined = !!($('sdx-fs') || {}).checked;
    conf.goals.alertMissing = !!($('sdx-am') || {}).checked;
    conf.goals.alertBehind = !!($('sdx-ab') || {}).checked;
    await saveConf(); toast('היעד נשמר', 'success'); renderX('goals');
  }

  // --------------------------------------------------------------- tests
  function occurrences(t, fromKey, days) {
    var out = [], end = addDays(fromKey, days);
    if (!t.date) return out;
    if (t.kind === 'once') { if (t.date >= fromKey && t.date <= end) out.push(t.date); return out; }
    var k = t.date, n = 0;
    while (k < fromKey && n++ < 2000) k = nextOcc(t, k);
    while (k <= end && n++ < 2100) { out.push(k); k = nextOcc(t, k); }
    return out;
  }
  function nextOcc(t, k) {
    if (t.kind === 'weekly') return addDays(k, 7);
    if (S().calendarKind === 'hebrew') {
      var h = Hebcal.hebrewOf(k), y = h.year, m = h.month + 1;
      if (m > Hebcal.monthsInYear(y)) { m = 1; y++; }
      var d = Math.min(h.day, Hebcal.daysInMonth(y, m));
      return Hebcal.absoluteToKey(Hebcal.hebToAbsolute(y, m, d));
    }
    var g = Hebcal.keyToYmd(k), gm = g.month + 1, gy = g.year; if (gm > 12) { gm = 1; gy++; }
    var dim = new Date(gy, gm, 0).getDate();
    return Hebcal.ymdToKey(gy, gm, Math.min(g.day, dim));
  }
  function nextTests(days) {
    var today = Hebcal.todayKey(), out = [];
    (conf.tests || []).forEach(function (t) { occurrences(t, today, days).forEach(function (d) { out.push({ t: t, day: d }); }); });
    return out.sort(function (a, b) { return a.day < b.day ? -1 : a.day > b.day ? 1 : 0; });
  }
  function renderTests(view) {
    var up = nextTests(60);
    var h = '<div class="sdx-page"><h2 class="sdx-h">📝 מבחנים</h2><button type="button" class="btn is-primary" data-xtest="new">+ מבחן חדש</button>';
    h += '<div class="card"><h3 class="card-title">הקרובים (60 יום)</h3>';
    if (!up.length) h += '<p class="muted">אין מבחנים קרובים.</p>';
    up.slice(0, 20).forEach(function (o) {
      h += '<div class="ev-row"><b>' + esc(o.t.title) + '</b><span>' + esc(dayName(o.day)) + (o.t.time ? ' ' + esc(o.t.time) : '') + '</span></div>';
    });
    h += '</div>';
    (conf.tests || []).forEach(function (t) {
      var learned = (t.material || []).filter(function (m) { return m.done; }).length;
      h += '<div class="card sdx-test"><h3 class="card-title">' + esc(t.title) + ' <span class="muted">· ' + ({ once: 'חד-פעמי', weekly: 'שבועי', monthly: 'חודשי' }[t.kind] || '') + '</span></h3>' +
        '<p class="muted">' + esc(dayName(t.date)) + (t.time ? ' ' + esc(t.time) : '') + (t.remind ? ' · תזכורת ' + t.remind + ' ימים לפני' : '') + '</p>';
      if ((t.material || []).length) {
        h += '<p>החומר — נלמד ' + learned + ' מתוך ' + t.material.length + ':</p><ul class="sdx-mat">';
        t.material.forEach(function (m, i) {
          h += '<li><label><input type="checkbox" data-xmat="' + esc(t.id) + ':' + i + '"' + (m.done ? ' checked' : '') + '> ' + esc(m.text) + '</label> <button type="button" class="link-btn" data-xopen="' + esc(t.id) + ':' + i + '">פתיחה באוצריא ↗</button></li>';
        });
        h += '</ul>';
      }
      h += '<div class="field-row"><button type="button" class="btn is-small" data-xtest="edit:' + esc(t.id) + '">עריכה</button><button type="button" class="btn is-small" data-xtest="cal:' + esc(t.id) + '">הוספה ליומן אוצריא</button><button type="button" class="btn is-small" data-xtest="ics:' + esc(t.id) + '">קובץ ליומן (ics)</button><button type="button" class="btn is-small is-danger" data-xtest="del:' + esc(t.id) + '">מחיקה</button></div></div>';
    });
    h += '<p class="muted">כתיבת החומר: שורה לכל פריט, למשל ״שולחן ערוך אורח חיים תקמ-תקמד״, ״ביצה פרק חמישי״ או ״ביצה לו.-לז:״. ״פתיחה באוצריא״ מחפש את הספר ופותח אותו, ואם לא נמצא — פותח חיפוש.</p></div>';
    view.innerHTML = h;
  }
  function testForm(t) {
    var isNew = !t; t = t || { id: uid(), title: '', kind: 'monthly', date: Hebcal.todayKey(), time: '', remind: 2, material: [] };
    dialog(isNew ? 'מבחן חדש' : 'עריכת מבחן',
      '<div class="field-row"><label>שם</label><input type="text" id="xt-title" value="' + esc(t.title) + '" placeholder="למשל: מבחן חודשי — הלכות יום טוב"></div>' +
      '<div class="field-row"><label>סוג</label><select id="xt-kind"><option value="once">חד-פעמי</option><option value="weekly">שבועי</option><option value="monthly">חודשי</option></select></div>' +
      '<div class="field-row"><label>תאריך (הראשון)</label><input type="date" id="xt-date" value="' + esc(t.date) + '"><label>שעה</label><input type="time" id="xt-time" value="' + esc(t.time) + '"></div>' +
      '<div class="field-row"><label>תזכורת</label><input type="number" min="0" max="30" id="xt-rem" value="' + esc(t.remind) + '"> ימים לפני</div>' +
      '<label>החומר (שורה לכל פריט)</label><textarea id="xt-mat" rows="5">' + esc((t.material || []).map(function (m) { return m.text; }).join('\n')) + '</textarea>',
      [['ביטול', null], ['שמירה', 'ok']], function (box) { box.querySelector('#xt-kind').value = t.kind; },
      async function (box) {
        t.title = box.querySelector('#xt-title').value.trim() || 'מבחן';
        t.kind = box.querySelector('#xt-kind').value; t.date = box.querySelector('#xt-date').value; t.time = box.querySelector('#xt-time').value;
        t.remind = Math.max(0, +box.querySelector('#xt-rem').value || 0);
        var old = {}; (t.material || []).forEach(function (m) { old[m.text] = m.done; });
        t.material = box.querySelector('#xt-mat').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) { return { text: x, done: !!old[x] }; });
        if (!t.date) { toast('נא לבחור תאריך', 'error'); return false; }
        if (isNew) conf.tests.push(t);
        await saveConf(); renderX('tests'); renderTopbar();
      });
  }
  function testById(id) { return (conf.tests || []).filter(function (t) { return t.id === id; })[0]; }
  function isoAt(day, time) { return day + 'T' + (time || '09:00') + ':00'; }
  async function testToCalendar(t) {
    var occ = occurrences(t, Hebcal.todayKey(), t.kind === 'once' ? 400 : 120), ok = 0;
    for (var i = 0; i < occ.length; i++) {
      var r = await Otzaria.call('publishedData.upsert', { type: 'calendar.event', scope: 'global', key: 'seder:test:' + t.id + ':' + occ[i],
        payload: { title: '📝 ' + t.title, startsAt: isoAt(occ[i], t.time), source: 'אברך', importance: 'normal',
          description: (t.material || []).map(function (m) { return '• ' + m.text; }).join('\n') } }).catch(function () { return null; });
      if (r && r.success !== false && !r.error) ok++;
    }
    toast(ok ? 'נוסף ליומן של אוצריא (' + ok + ')' : 'לא ניתן להוסיף ליומן — נסו ״קובץ ליומן (ics)״', ok ? 'success' : 'error');
  }
  function testIcs(t) {
    var occ = occurrences(t, Hebcal.todayKey(), t.kind === 'once' ? 400 : 120);
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//shmirat-sedarim//HE'];
    occ.forEach(function (d) {
      var dt = d.replace(/-/g, '') + 'T' + (t.time || '09:00').replace(':', '') + '00';
      lines.push('BEGIN:VEVENT', 'UID:' + t.id + '-' + d + '@shmirat-sedarim', 'DTSTAMP:' + dt, 'DTSTART:' + dt, 'SUMMARY:' + t.title,
        'DESCRIPTION:' + (t.material || []).map(function (m) { return m.text; }).join('\\n'));
      if (t.remind) lines.push('BEGIN:VALARM', 'TRIGGER:-P' + t.remind + 'D', 'ACTION:DISPLAY', 'DESCRIPTION:' + t.title, 'END:VALARM');
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    saveFile(lines.join('\r\n'), (t.title || 'מבחן') + '.ics', 'text/calendar');
  }
  async function saveFile(text, name, type) {
    var blob = new Blob([text], { type: type || 'text/plain;charset=utf-8' });
    if (!window.SD_STANDALONE) {
      try {
        var b = unwrap(await Otzaria.call('fs.beginBinaryWrite', { purpose: 'user-file', expectedSize: blob.size }));
        if (b && b.uploadUrl) {
          var put = await fetch(b.uploadUrl, { method: 'PUT', headers: { 'Content-Type': blob.type }, body: blob });
          if (put.ok) { var ext = name.split('.').pop(); await Otzaria.call('fs.commitUserFileWrite', { writeToken: b.writeToken, suggestedName: name.replace(/\.[^.]+$/, ''), extension: ext, title: 'שמירת קובץ' }); return; }
        }
      } catch (e) {}
    }
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }
  async function openMaterial(text) {
    if (window.SD_STANDALONE) { toast('פתיחה בספרייה עובדת רק בתוך אוצריא'); return; }
    // ״ביצה לו.-לז:״ / ״שולחן ערוך אורח חיים תקמ-תקמד״ → שם ספר + מקום
    var m = String(text).match(/^(.*?)[\s,]+((?:פרק|סימן|דף)?\s*[א-ת"״׳']{1,5}[.:]?(?:\s*[-–]\s*.*)?)$/);
    var book = (m ? m[1] : text).replace(/^(שו"ע|שו״ע)\s*/, 'שולחן ערוך ').replace(/או"ח|או״ח/, 'אורח חיים').trim();
    var ref = m ? m[2].split(/[-–]/)[0].trim() : '';
    try {
      var res = unwrap(await Otzaria.call('library.findBooks', { query: book, limit: 5 }));
      var hit = Array.isArray(res) ? res[0] : (res && res.books && res.books[0]);
      if (hit && hit.bookId) {
        var r = await Otzaria.call('reader.openBookAtRef', { bookId: hit.bookId, ref: ref, index: 0 }).catch(function () { return null; });
        if (r && r.success !== false) return;
        await Otzaria.call('reader.openBook', { bookId: hit.bookId }).catch(function () {});
        return;
      }
    } catch (e) {}
    Otzaria.call('reader.openSearchTab', { query: text, autoSearch: true }).catch(function () {});
  }

  // ------------------------------------------------------------- settings
  function addSettingsEntry() {
    var body = $('settings-body'); if (!body || $('sdx-set-entry')) return;
    var d = document.createElement('div'); d.id = 'sdx-set-entry'; d.className = 'card sdx-entry';
    d.innerHTML = '<h3 class="card-title">הרחבות</h3><p class="muted">טווח תאריכים, תצוגות בסרגל, סימונים, מבחנים, טיימר, גרפים ויעדים — כל אחד מופעל לבד. מה שלא מופעל לא מופיע במסך הראשי.</p>' +
      '<button type="button" class="btn is-primary" data-xgo="settings">להגדרות ההרחבות ←</button>';
    body.insertBefore(d, body.firstChild);
  }
  var setPage = 'features';
  function renderSettings(view) {
    var pages = [['features', 'מה מופעל'], ['presets', 'תצוגות בסרגל'], ['marks', 'סימונים'], ['about', 'קובץ עצמאי ועל ההרחבות']];
    var h = '<div class="sdx-page"><h2 class="sdx-h">⚙ הגדרות ההרחבות</h2><div class="seg sdx-pages">' +
      pages.map(function (p) { return '<button type="button" class="seg-btn' + (p[0] === setPage ? ' is-active' : '') + '" data-xpage="' + p[0] + '">' + p[1] + '</button>'; }).join('') + '</div>';
    if (setPage === 'features') {
      h += '<div class="card">' + FEATURES.map(function (f) {
        return '<label class="sdx-feat"><input type="checkbox" data-xfeat="' + f[0] + '"' + (on(f[0]) ? ' checked' : '') + '><span><b>' + esc(f[1]) + '</b><br><span class="muted">' + esc(f[2]) + '</span></span></label>';
      }).join('') + '</div><p class="muted">יעד שעות, מבחנים וטיימר — ההגדרות שלהם בלשונית שלהם, שמופיעה אחרי ההפעלה.</p>';
    } else if (setPage === 'presets') {
      var ids = Model.sederIds();
      h += '<div class="card"><p class="muted">כל תצוגה = אילו סדרים ואילו ימים. כפתור לכל תצוגה מופיע בסרגל העליון. סינון ימים מוצג במלואו בתצוגת ״טבלה״; בתצוגת ״לוח״ הימים האחרים מעומעמים.</p>';
      conf.presets.forEach(function (p, i) {
        h += '<div class="sdx-preset"><input type="text" data-xpn="' + i + '" value="' + esc(p.name) + '" maxlength="24">' +
          '<span class="muted">סדרים:</span>' + ids.map(function (id) { return '<label><input type="checkbox" data-xps="' + i + ':' + esc(id) + '"' + (!p.sedarim || p.sedarim.indexOf(id) >= 0 ? ' checked' : '') + '>' + esc(sederLabel(id)) + '</label>'; }).join('') +
          '<span class="muted">ימים:</span>' + DOW_S.map(function (n, w) { return '<label><input type="checkbox" data-xpd="' + i + ':' + w + '"' + (!p.days || p.days.indexOf(w) >= 0 ? ' checked' : '') + '>' + n + '</label>'; }).join('') +
          '<button type="button" class="btn is-small is-danger" data-xpdel="' + i + '">מחיקה</button></div>';
      });
      h += '<div class="field-row"><button type="button" class="btn is-small" data-xpadd="1">+ תצוגה</button><button type="button" class="btn is-primary is-small" data-xpsave="1">שמירה</button></div></div>';
    } else if (setPage === 'marks') {
      h += '<div class="card"><p class="muted">סימון מופיע בכל יום בלוח ובטבלה, ולחיצה מסמנת או מבטלת. למשל תענ״ד, סדר מוסר, ״שיעור כללי״, ״חזרה״.</p>';
      conf.marks.forEach(function (m, i) {
        h += '<div class="sdx-preset"><label><input type="checkbox" data-xmon="' + i + '"' + (m.on ? ' checked' : '') + '> פעיל</label><input type="text" data-xmi="' + i + '" value="' + esc(m.icon) + '" maxlength="2" class="sdx-icon"><input type="text" data-xmn="' + i + '" value="' + esc(m.name) + '" maxlength="20"><button type="button" class="btn is-small is-danger" data-xmdel="' + i + '">מחיקה</button></div>';
      });
      h += '<div class="field-row"><button type="button" class="btn is-small" data-xmadd="1">+ סימון</button><button type="button" class="btn is-primary is-small" data-xmsave="1">שמירה</button></div></div>';
    } else {
      h += '<div class="card"><h3 class="card-title">קובץ עצמאי — בלי אוצריא</h3><p>אותו כלי כקובץ HTML אחד שנפתח בכל דפדפן. הנתונים נשמרים בדפדפן שבו פותחים אותו (נפרד מהנתונים שבאוצריא; אפשר להעביר בגיבוי ושחזור).</p>' +
        '<button type="button" class="btn is-primary" data-xurl="' + esc(STANDALONE_URL) + '">הורדת הקובץ העצמאי העדכני ↗</button></div>' +
        '<div class="card"><h3 class="card-title">על ההרחבות</h3><p>גרסה ' + VERSION + '. התוסף ״שמירת סדרים״ נכתב בידי יעקבישראל; ההרחבות נכתבו בידי Claude.</p>' +
        '<p class="muted">הורדת הגרסה המורחבת העדכנית של התוסף: <button type="button" class="link-btn" data-xurl="' + esc(PLUGIN_URL) + '">קובץ ההתקנה ↗</button></p>' +
        '<p class="muted">© כל הזכויות שמורות — ״אברך״: חד בדרא (Hadabadra), על בסיס ״שמירת סדרים״ מאת יעקבישראל.</p></div>';
    }
    view.innerHTML = h + '</div>';
  }
  function openUrl(u) {
    if (window.SD_STANDALONE) { window.open(u, '_blank', 'noopener'); return; }
    Otzaria.call('app.openUrl', { url: u }).catch(function () { window.open(u, '_blank'); });
  }

  // --------------------------------------------------------------- events
  function wire() {
    document.addEventListener('click', async function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var b;
      if ((b = t.closest('[data-xpreset]'))) return applyPreset(b.dataset.xpreset);
      if (t.closest('#sdx-range-btn')) return openRangeDialog();
      if ((b = t.closest('[data-xmark]'))) {
        e.stopPropagation(); e.preventDefault();
        var k = b.dataset.xday, ym = k.slice(0, 7); await loadM('x:mk:', ym);
        var mm = monthStore['x:mk:' + ym]; mm[k] = mm[k] || {};
        if (mm[k][b.dataset.xmark]) delete mm[k][b.dataset.xmark]; else mm[k][b.dataset.xmark] = true;
        if (!Object.keys(mm[k]).length) delete mm[k];
        await saveM('x:mk:', ym);
        var v = !!(mm[k] && mm[k][b.dataset.xmark]); b.classList.toggle('is-on', v); b.setAttribute('aria-pressed', v);
        return;
      }
      if ((b = t.closest('[data-xarrive]'))) {
        var id = b.dataset.xarrive, at = ($('sdx-at-' + id) || {}).value;
        if (!at) return;
        await Model.recordArrival(Hebcal.todayKey(), id, at);
        toast('נרשמה הגעה ב־' + at, 'success'); return SDA.refresh();
      }
      if ((b = t.closest('[data-xgo]'))) {
        var go = b.dataset.xgo;
        if (go === 'settings' && window.KL) return SDA.setView('k-settings');
        if (go === 'settings') { document.querySelectorAll('#view-tabs .tab').forEach(function (x) { x.classList.remove('is-active'); }); ['view-month', 'view-report', 'view-settings'].forEach(function (x) { $(x).classList.add('is-hidden'); }); onView('x-settings'); return; }
        return SDA.setView('x-' + go);
      }
      if ((b = t.closest('[data-xstype]'))) { conf.statsType = b.dataset.xstype; await saveConf(); return renderX('stats'); }
      if ((b = t.closest('[data-xdis]'))) { var dd = (await sget('x:dismiss')) || {}; dd[b.dataset.xdis] = Hebcal.todayKey(); await sset('x:dismiss', dd); var row = b.closest('.sdx-info'); if (row) row.remove(); return; }
      if ((b = t.closest('[data-xtimer]'))) return timerAction(b.dataset.xtimer);
      if ((b = t.closest('[data-xtdel]'))) {
        var day = Hebcal.todayKey(), ym2 = day.slice(0, 7); var list = monthStore['x:tm:' + ym2][day] || [];
        list.splice(+b.dataset.xtdel, 1); await saveM('x:tm:', ym2); return renderX('timer');
      }
      if ((b = t.closest('[data-xunit]'))) { conf.statsRange.unit = b.dataset.xunit; }
      if ((b = t.closest('[data-xunit]')) || t.closest('[data-xstats]')) {
        conf.statsRange.from = ($('sdx-sf') || {}).value || ''; conf.statsRange.to = ($('sdx-st') || {}).value || '';
        await saveConf(); return renderX('stats');
      }
      if ((b = t.closest('[data-xgp]'))) return saveGoals(+b.dataset.xgp);
      if (t.closest('[data-xgsave]')) return saveGoals(null);
      if ((b = t.closest('[data-xtest]'))) {
        var a = b.dataset.xtest.split(':'), tt = testById(a[1]);
        if (a[0] === 'new') return testForm(null);
        if (!tt) return;
        if (a[0] === 'edit') return testForm(tt);
        if (a[0] === 'cal') return testToCalendar(tt);
        if (a[0] === 'ics') return testIcs(tt);
        if (a[0] === 'del') { conf.tests = conf.tests.filter(function (x) { return x !== tt; }); await saveConf(); return renderX('tests'); }
      }
      if ((b = t.closest('[data-xopen]'))) { var p = b.dataset.xopen.split(':'), t2 = testById(p[0]); if (t2) openMaterial(t2.material[+p[1]].text); return; }
      if ((b = t.closest('[data-xpage]'))) { setPage = b.dataset.xpage; return renderX('settings'); }
      if ((b = t.closest('[data-xurl]'))) return openUrl(b.dataset.xurl);
      if (t.closest('[data-xpadd]')) { conf.presets.push({ id: uid(), name: 'תצוגה חדשה', sedarim: null, days: null }); await saveConf(); return reSettings(); }
      if ((b = t.closest('[data-xpdel]'))) { var pd = conf.presets.splice(+b.dataset.xpdel, 1)[0]; if (pd && conf.activePreset === pd.id) conf.activePreset = null; await saveConf(); renderTopbar(); return reSettings(); }
      if (t.closest('[data-xpsave]')) {
        var ids = Model.sederIds();
        conf.presets.forEach(function (p, i) {
          p.name = (document.querySelector('[data-xpn="' + i + '"]') || {}).value || p.name;
          var s = ids.filter(function (id) { var c = document.querySelector('[data-xps="' + i + ':' + id + '"]'); return c && c.checked; });
          p.sedarim = s.length === ids.length || !s.length ? null : s;
          var d = []; for (var w = 0; w < 7; w++) { var c = document.querySelector('[data-xpd="' + i + ':' + w + '"]'); if (c && c.checked) d.push(w); }
          p.days = d.length === 7 || !d.length ? null : d;
        });
        await saveConf(); renderTopbar(); toast('נשמר', 'success'); return;
      }
      if (t.closest('[data-xmadd]')) { conf.marks.push({ id: uid(), name: 'סימון', icon: '•', on: true }); await saveConf(); return reSettings(); }
      if ((b = t.closest('[data-xmdel]'))) { conf.marks.splice(+b.dataset.xmdel, 1); await saveConf(); return reSettings(); }
      if (t.closest('[data-xmsave]')) {
        conf.marks.forEach(function (m, i) {
          m.on = !!(document.querySelector('[data-xmon="' + i + '"]') || {}).checked;
          m.icon = (document.querySelector('[data-xmi="' + i + '"]') || {}).value || '•';
          m.name = (document.querySelector('[data-xmn="' + i + '"]') || {}).value || m.name;
          var ps = document.querySelector('[data-xmps="' + i + '"]');
          if (ps) { m.perSeder = !!ps.value; m.sedarim = ps.value && ps.value !== 'all' ? [ps.value] : null; }
        });
        await saveConf(); toast('נשמר', 'success'); return;
      }
    }, true);
    document.addEventListener('change', async function (e) {
      var t = e.target; if (!t) return;
      if (t.dataset && t.dataset.xfeat) {
        conf.features[t.dataset.xfeat] = t.checked;
        if (t.dataset.xfeat === 'presets' && !t.checked) { conf.activePreset = null; S().display = S().display || {}; S().display.sedarim = null; try { await Model.saveSettings(); } catch (x) {} }
        if (t.dataset.xfeat === 'range' && !t.checked) conf.range.on = false;
        await saveConf(); renderTopbar(); return;
      }
      if (t.dataset && t.dataset.xmat) {
        var p = t.dataset.xmat.split(':'), tt = testById(p[0]); if (!tt) return;
        tt.material[+p[1]].done = t.checked; await saveConf(); return;
      }
    });
  }

  // ------------------------------------------------- alerts (tab + background)
  async function alerts(fromBackground) {
    if (!loaded) await loadConf();
    var today = Hebcal.todayKey(), msgs = [];
    var mark = await sget('x:alerted'); if (mark === today) return [];
    if (on('goals')) {
      var y = addDays(today, -1);
      await loadDays([y, today]);
      if (conf.goals.alertMissing && goalFor(y) && !reported(y)) msgs.push('לא דווח לימוד אתמול (' + heb(y) + ') — אפשר להשלים בשמירת סדרים');
      if (conf.goals.alertBehind) { var g = await goalStatus(today); if (g && g.behind) msgs.push('יעד השבוע: ' + g.text); }
    }
    if (on('tests')) {
      nextTests(31).forEach(function (o) {
        var daysLeft = Hebcal.keyToAbsolute(o.day) - Hebcal.keyToAbsolute(today);
        if (daysLeft <= (o.t.remind || 0)) msgs.push('📝 ' + o.t.title + (daysLeft === 0 ? ' — היום' : ' — בעוד ' + daysLeft + ' ימים') + (o.t.time ? ' ב־' + o.t.time : ''));
      });
    }
    if (on('decline')) {
      var ws = addDays(today, -Hebcal.weekday(today) - 21), tot = [];
      for (var w = 0; w < 3; w++) { var ks = keysBetween(addDays(ws, w * 7), addDays(ws, w * 7 + 6)); await loadDays(ks); tot.push(ks.reduce(function (a, k) { return a + sederMinutes(k) + timerMinutes(k); }, 0)); }
      if (tot[0] > tot[1] && tot[1] > tot[2]) msgs.push('📉 זמן הלימוד ירד שלושה שבועות ברציפות (' + tot.map(fmt).join(' ← ') + ')');
    }
    if (msgs.length) {
      await sset('x:alerted', today);
      for (var i = 0; i < msgs.length; i++) {
        try { await Otzaria.call('notifications.showInApp', { message: 'אברך: ' + msgs[i], type: 'info' }); } catch (e) { toast(msgs[i]); }
      }
    }
    return msgs;
  }
  /** Background: auto arrival when Otzaria opens during a seder. */
  async function autoArrival() {
    if (!loaded) await loadConf();
    if (!on('autoIn')) return false;
    await Model.loadSettings(); Model.clearCache();
    var today = Hebcal.todayKey(); await Model.loadMonth(today.slice(0, 7));
    var now = nowMin(), ids = Model.sederIdsOn(today) || [], wrote = false;
    for (var i = 0; i < ids.length; i++) {
      var d = Model.defFor(ids[i], today), s = Calc.toMinutes(d.start), e = Calc.toMinutes(d.end);
      if (s == null || e == null || now < s || now > e) continue;
      if (await Model.recordArrival(today, ids[i], hhmm(now))) {
        wrote = true;
        try { await Otzaria.call('notifications.showInApp', { message: 'אברך: נרשמה הגעה אוטומטית ל' + (d.label || sederLabel(ids[i])) + ' ב־' + hhmm(now) + ' (אפשר לתקן בתוסף)', type: 'success' }); } catch (x) {}
      }
    }
    return wrote;
  }

  async function boot() {
    await loadConf();
    if (!wire.done) { wire(); wire.done = true; }
    renderTopbar();
    // ההגדרות נטענות אחרי הציור הראשון של app.js: טווח/תצוגה פעילים — ציור מחדש
    if (window.SDA && ((on('range') && conf.range.on) || activePreset())) await SDA.refresh();
    else if (window.SDA && SDA.state && SDA.state.view === 'month') await afterMonth(null);
    alerts(false).catch(function () {});
  }

  // --- ממשק ל-js/kollel.js
  function timerList(key) { return ((monthStore['x:tm:' + key.slice(0, 7)] || {})[key]) || []; }
  function dayMinutes(key) { return sederMinutes(key) + timerMinutes(key); }
  function marksOf(key) { return ((monthStore['x:mk:' + key.slice(0, 7)] || {})[key]) || {}; }
  function currentKeys() { try { var k = dayKeys(SDA.kind(), SDA.state.ptr); if (k && k.length) return k; } catch (e) {} try { return Hebcal.monthDays(SDA.kind(), SDA.state.ptr.year, SDA.state.ptr.month); } catch (e) { return null; } }
  function featuresHtml() {
    return FEATURES.map(function (f) { return '<label class="sdx-feat"><input type="checkbox" data-xfeat="' + f[0] + '"' + (on(f[0]) ? ' checked' : '') + '><span><b>' + esc(f[1]) + '</b><br><span class="muted">' + esc(f[2]) + '</span></span></label>'; }).join('');
  }
  function presetsHtml() {
    var ids = Model.sederIds(), h = '';
    conf.presets.forEach(function (p, i) {
      h += '<div class="sdx-preset"><input type="text" data-xpn="' + i + '" value="' + esc(p.name) + '" maxlength="24">' +
        '<span class="muted">סדרים:</span>' + ids.map(function (id) { return '<label><input type="checkbox" data-xps="' + i + ':' + esc(id) + '"' + (!p.sedarim || p.sedarim.indexOf(id) >= 0 ? ' checked' : '') + '>' + esc(sederLabel(id)) + '</label>'; }).join('') +
        '<span class="muted">ימים:</span>' + DOW_S.map(function (n, w) { return '<label><input type="checkbox" data-xpd="' + i + ':' + w + '"' + (!p.days || p.days.indexOf(w) >= 0 ? ' checked' : '') + '>' + n + '</label>'; }).join('') +
        '<button type="button" class="btn is-small is-danger" data-xpdel="' + i + '">מחיקה</button></div>';
    });
    return h + '<div class="field-row"><button type="button" class="btn is-small" data-xpadd="1">+ כפתור</button><button type="button" class="btn is-primary is-small" data-xpsave="1">שמירה</button></div>';
  }
  function marksHtml() {
    var ids = Model.sederIds();
    return conf.marks.map(function (m, i) {
      return '<div class="sdx-preset"><label><input type="checkbox" data-xmon="' + i + '"' + (m.on ? ' checked' : '') + '> פעיל</label><input type="text" data-xmi="' + i + '" value="' + esc(m.icon) + '" maxlength="2" class="sdx-icon"><input type="text" data-xmn="' + i + '" value="' + esc(m.name) + '" maxlength="20">' +
        '<select data-xmps="' + i + '"><option value="">ליום כולו</option><option value="all"' + (m.perSeder && (!m.sedarim || !m.sedarim.length) ? ' selected' : '') + '>לכל סדר בנפרד</option>' +
        ids.map(function (id) { return '<option value="' + esc(id) + '"' + (m.perSeder && m.sedarim && m.sedarim.length === 1 && m.sedarim[0] === id ? ' selected' : '') + '>רק ב' + esc(sederLabel(id)) + '</option>'; }).join('') + '</select>' +
        '<button type="button" class="btn is-small is-danger" data-xmdel="' + i + '">מחיקה</button></div>';
    }).join('') + '<div class="field-row"><button type="button" class="btn is-small" data-xmadd="1">+ סימון</button><button type="button" class="btn is-primary is-small" data-xmsave="1">שמירה</button></div>';
  }
  async function seedPresets() {
    var ids = Model.sederIds(), list = ids.map(function (id) { return { id: 'ps-' + id, name: sederLabel(id) + ' לבד', sedarim: [id], days: null }; });
    if (ids.length > 1) list.push({ id: 'ps-ab', name: ids.slice(0, 2).map(function (id) { return sederLabel(id).replace(/^סדר\s*/, ''); }).join('–'), sedarim: ids.slice(0, 2), days: null });
    list.push({ id: 'ps-fri', name: 'יום שישי', sedarim: null, days: [5] });
    var have = {}; conf.presets.forEach(function (p) { have[p.name] = 1; });
    list.forEach(function (p) { if (!have[p.name]) conf.presets.push(p); });
    await saveConf(); renderTopbar();
  }
  async function seedMarks() {
    var have = {}; conf.marks.forEach(function (m) { have[m.id] = m; });
    if (have.taanad) have.taanad.perSeder = true;
    if (have.musar && !have.musarAm) { have.musar.id = 'musarAm'; have.musar.name = 'מוסר בוקר'; }
    if (!have.musarPm) conf.marks.push({ id: 'musarPm', name: 'מוסר ערב', icon: '✧', on: false });
    await saveConf();
  }
  async function setGoalHours(h) { conf.features.goals = true; conf.goals.week = [h, h, h, h, h, 0, 0]; await saveConf(); renderTopbar(); }

  return { VERSION: VERSION, boot: boot, timerList: timerList, dayMinutes: dayMinutes, marksOf: marksOf, addTimerEntry: addTimerEntry, openMaterial: openMaterial, loadDays: loadDays,
    featuresHtml: featuresHtml, presetsHtml: presetsHtml, marksHtml: marksHtml, seedPresets: seedPresets, seedMarks: seedMarks, setGoalHours: setGoalHours, currentKeys: currentKeys, dayKeys: dayKeys, rangeLabel: rangeLabel, afterMonth: afterMonth, onView: onView,
    autoArrival: autoArrival, alerts: alerts, loadConf: loadConf, STANDALONE_URL: STANDALONE_URL };
})();
