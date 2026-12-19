/* ---------------------------------------------------------------------------
   UI and wiring.

   Rendering is plain string templating with every dynamic value passed through
   esc(). Interaction uses event delegation on stable containers so re-rendering
   a whole view never leaves stale listeners behind.
--------------------------------------------------------------------------- */

'use strict';

(function () {

  var state = {
    view: 'month',
    ptr: null,          // { year, month } in the active calendar system
    ptrKind: null,      // which system ptr was built in - see syncPtr()
    panel: null,        // { dayKey, sederId }
    filter: 'all',
    gradesSeder: null,  // which seder's bands the one grades card is showing
    editPeriod: null,   // the period the form is editing, or null for a new one
    // What has been typed on the settings screen and not confirmed yet, by the
    // card the fields sit in: `sched` is the timetable and `grades` is the
    // lateness table. See setPending().
    pendingEdits: { sched: {}, grades: {} },
    // The day the screens were last drawn for. The tick compares it with the
    // clock so a tab left open over midnight moves on with the calendar.
    today: null,
    // Sedarim with a punch in flight, so a double tap cannot write twice.
    punching: {},
    // The permissions the host granted, from plugin.boot. Null until then.
    permissions: null,

    ready: false
  };
  var tickTimer = null;
  // Set while the "from when" dialog is open, so Escape reaches it rather than
  // the day panel underneath it.
  var askCancel = null;
  // Which "how many days are recorded" request is the current one. The count
  // comes from storage, and a user clicking through dates faster than storage
  // answers must not be left looking at an older date's number.
  var askSeq = 0;

  // ------------------------------------------------------------- helpers
  /**
   * Escape a value for HTML - as text *and* inside a quoted attribute.
   *
   * innerHTML of a text node escapes & < > and stops there, which is enough for
   * text between tags and not enough for `value="..."` or `title="..."`: a
   * quote in a seder's name or a grade's name closed the attribute and the rest
   * of the string was parsed as more attributes, an event handler included.
   * The names come back out of a restored backup file too, so the string is not
   * always one the user typed themselves.
   */
  function esc(s) {
    var d = document.createElement('div');
    d.textContent = s == null ? '' : String(s);
    return d.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function $(id) { return document.getElementById(id); }
  function nowMinutes() {
    var n = new Date();
    return n.getHours() * 60 + n.getMinutes();
  }
  function nowHHMM() { return Calc.toHHMM(nowMinutes()); }
  function S() { return Model.getSettings(); }
  function kind() { return S().calendarKind; }

  /**
   * Is a summary category shown?
   *
   * A category this build added is missing from settings written before it
   * existed, and missing is not the same as off: nobody has decided yet. It
   * therefore starts visible, while the `false` that unticking the box writes
   * is honoured. A count of days that were recorded and counted as nothing is
   * exactly the kind of fact that must not wait to be discovered.
   */
  var catSeder = null;
  function catOn(name) {
    if (window.KL && KL.catOn) { var o = KL.catOn(name, catSeder); if (o !== undefined) return o; }
    var v = S().categories[name];
    return v === undefined ? true : !!v;
  }

  /**
   * The short name a seder wears where there is no room for its full one.
   *
   * A calendar cell is about 96px wide and fits its chips with a few pixels to
   * spare, so this has to be short by construction - but short is not the same
   * as anonymous. The ordinal alone was both: someone who names their sedarim
   * 'מוצ״ש' and 'יום שישי' read a calendar of chips marked 'ב׳' and 'ג׳' and had
   * no way at all to tell which was which, because the ordinal describes the
   * seder's position in a list the calendar does not show.
   *
   * So the name is cut down rather than replaced, and the ordinal is kept only
   * for the cases where cutting it down says nothing: a label of 'סדר א׳' comes
   * out as 'א׳' exactly as before, so nothing changes for the default setup.
   */
  // The words a seder's name is introduced by rather than identified by.
  var SHORT_DROP = ['סדר', 'שיעור', 'יום', 'ליל', 'לילה', 'ערב', 'מוצאי'];

  function shortFromLabel(label) {
    var words = String(label == null ? '' : label).trim().split(/\s+/).filter(Boolean);
    // What tells 'יום שישי' from 'יום ראשון' is the second word, not the first,
    // so the introducing word goes first - as long as a name is left standing
    // afterwards. A seder actually called 'ערב' keeps its name.
    while (words.length > 1 && SHORT_DROP.indexOf(words[0]) >= 0) words.shift();
    var s = words.join(' ');
    if (!s) return '';
    // A name too long for a chip gives up its later words before its letters.
    if (s.length > 6) s = words[0];
    return s.length > 6 ? s.slice(0, 6) : s;
  }

  function sederShort(sederId) {
    var ids = Model.sederIds();
    var st = S().sedarim[sederId] || {};
    if (st.short) return st.short;
    var mine = shortFromLabel(st.label);
    // Two sedarim that shorten to the same thing are worse than two ordinals:
    // the calendar would be showing one name for two different columns. Both
    // fall back rather than one of them silently winning the name.
    if (mine) {
      var clash = false;
      for (var i = 0; i < ids.length && !clash; i++) {
        if (ids[i] === sederId) continue;
        var other = S().sedarim[ids[i]] || {};
        clash = (other.short || shortFromLabel(other.label)) === mine;
      }
      if (!clash) return mine;
    }
    var k = ids.indexOf(sederId);
    return k >= 0 ? Hebcal.gematria(k + 1) : String(sederId);
  }

  /**
   * The sedarim the screens have been narrowed to, or null for all of them.
   *
   * Someone who learns in two kollels records every seder and wants one month
   * sheet per kollel - which with three sedarim means picking two of them, not
   * one. That is a question about the view: nothing is hidden from the data,
   * and turning them all back on shows everything again.
   */
  function pickedIds() {
    var pick = (S().display || {}).sedarim;
    if (!Array.isArray(pick)) return null;
    var live = Model.sederIds().filter(function (id) { return pick.indexOf(id) >= 0; });
    // All of them, or none left standing, both mean "no filter" - the second
    // because a filter that hides everything has nothing to show for itself.
    return (!live.length || live.length === Model.sederIds().length) ? null : live;
  }

  function visible(ids) {
    var pick = pickedIds();
    return pick ? ids.filter(function (id) { return pick.indexOf(id) >= 0; }) : ids;
  }

  /** The sedarim to draw on one day - those that run, plus any recorded. */
  function dayIds(dayKey) { return visible(Model.sederIdsOn(dayKey)); }

  /** The columns the displayed month needs: the union over its days. */
  function monthIds() { return visible(Model.sederIdsIn(monthDayKeys())); }

  /**
   * The sedarim the filter may offer: the ones the displayed month actually
   * has, running or recorded.
   *
   * Not every seder that was ever declared. Stopping a seder deliberately keeps
   * its name and its months - that is what makes a mis-clicked ✕ recoverable -
   * so a plugin that once had four sedarim goes on knowing four names for ever.
   * Offered as filter buttons, those became four chips over a month with two
   * columns, and two of them switched nothing on or off.
   */
  function filterIds() { return Model.sederIdsIn(monthDayKeys()); }

  /**
   * The sedarim the settings screen edits: every one the shown month runs.
   *
   * Deliberately the period's list and not the first day's. A seder that does
   * not run on the weekday the month happens to open on is still a seder of
   * that month, and asking the day's question here dropped it off the screen
   * along with the only controls that could bring it back.
   */
  function editIds() { return Model.sederIdsOfPeriod(viewDay()); }

  /**
   * The control that narrows the screens to one seder, or nothing at all.
   *
   * Nothing at all is the point: with one seder there is no choice to offer,
   * and a dropdown reading "הכל" beside a single item is clutter that every
   * user pays for so that a few can have the filter.
   */
  function renderSederFilter() {
    var ids = filterIds();
    var slots = [$('seder-filter-slot'), $('r-seder-filter-slot')];
    var html = '';
    if (ids.length > 1) {
      var pick = pickedIds();
      // One toggle per seder rather than a dropdown: any combination has to be
      // reachable, and a dropdown can only offer one at a time. They wear the
      // same short names the calendar chips do, so the row reads as the same
      // sedarim the grid below is drawn from.
      html = '<div class="seg is-multi" id="seder-filter">';
      for (var i = 0; i < ids.length; i++) {
        var on = !pick || pick.indexOf(ids[i]) >= 0;
        html += '<button class="seg-btn' + (on ? ' is-active' : '') + '" type="button" ' +
          'data-sfilter="' + esc(ids[i]) + '" aria-pressed="' + (on ? 'true' : 'false') + '" ' +
          'title="' + esc(S().sedarim[ids[i]].label) + '">' + esc(sederShort(ids[i])) + '</button>';
      }
      html += '</div>';
    }
    for (var j = 0; j < slots.length; j++) if (slots[j]) slots[j].innerHTML = html;
  }

  /**
   * Turn one seder's column on or off.
   *
   * The last one standing cannot be turned off - a screen with no sedarim on it
   * is not a view anyone asked for - and turning them all on stores null rather
   * than the full list, so a seder added next month appears instead of being
   * filtered out by a list written before it existed.
   */
  async function toggleSederFilter(id) {
    var ids = filterIds();
    var pick = pickedIds();
    // What is on right now, among the ones this month can show.
    var on = ids.filter(function (x) { return !pick || pick.indexOf(x) >= 0; });
    var next = on.indexOf(id) >= 0
      ? on.filter(function (x) { return x !== id; })
      : ids.filter(function (x) { return x === id || on.indexOf(x) >= 0; });
    if (!next.length) return;
    S().display.sedarim = next.length === ids.length ? null : next;
    await Model.saveSettings();
    await refresh();
  }

  async function toast(msg, type) {
    await Otzaria.call(type === 'error' ? 'ui.showError'
                     : type === 'success' ? 'ui.showSuccess' : 'ui.showMessage',
                     { message: msg });
  }

  async function confirmDialog(title, content) {
    var res = await Otzaria.call('ui.showConfirm', { title: title, content: content });
    return !!(res.success && res.data && res.data.confirmed);
  }

  /**
   * From which day does the change being made right now take effect?
   *
   * Put up in front of every change to the dated rules, and answered for that
   * change alone. Moving seder א from today and correcting last week's grade
   * table are two decisions; one answer taken at the top of the visit could
   * only ever get one of them right.
   *
   * Two answers. Today - what almost every change means, and which never
   * reaches back over a day already gone by. Or a date the user picks, past or
   * future: past for a change that was really made three weeks ago and whose
   * three weeks have to be judged by it, future for a zman that starts next
   * month.
   *
   * Either answer says its price before it is paid - how many days that are
   * already filled in will be judged again. Today says it too, because a seder
   * recorded this morning is re-judged by hours changed this afternoon, and
   * that is exactly the case nobody expects.
   *
   * Not the host's confirm dialog: that offers yes and no, and this is a
   * question with a date in it.
   *
   * Resolves with the day to write from, or null if the user backed out - and
   * then the caller must write nothing and put the screen back as it was.
   */
  function askApplyFrom(what, detail, opts) {
    return new Promise(function (resolve) {
      var scrim = $('ask-scrim');
      var body = $('ask-body');
      var today = Hebcal.todayKey();
      $('ask-title').textContent = what || 'מאיזה יום יחול השינוי?';
      body.innerHTML =
        (detail ? '<div class="ask-what">' + detail + '</div>' : '') +
        '<div class="ask-opt" data-opt="now">' +
          '<label class="ask-head"><input type="radio" name="ask-when" value="now" checked>' +
          '<span>מיד — מ' + esc(dayLabels(today).full) + ' (היום) ואילך</span></label>' +
          '<span class="ask-sub">מה שנרשם עד אתמול נשאר בדיוק כפי שהוא.</span>' +
          '<span class="ask-count" id="ask-now-count"></span>' +
        '</div>' +
        '<div class="ask-opt" data-opt="date">' +
          '<label class="ask-head"><input type="radio" name="ask-when" value="date">' +
          '<span>מתאריך אחר — עבר או עתיד</span></label>' +
          '<div class="ask-date">' + datePicker('ask-from', today) + '</div>' +
          '<span class="ask-count" id="ask-date-count"></span>' +
        '</div>';

      function pick() {
        var r = body.querySelector('input[name="ask-when"]:checked');
        return r ? r.value : 'now';
      }
      function sync() {
        var opts = body.querySelectorAll('.ask-opt');
        for (var i = 0; i < opts.length; i++) {
          opts[i].classList.toggle('is-on', opts[i].getAttribute('data-opt') === pick());
        }
      }
      /** Touching the date is choosing the second answer; no need to say it twice. */
      function tickDate() {
        var r = body.querySelector('input[value="date"]');
        if (r && !r.checked) { r.checked = true; return true; }
        return false;
      }
      /**
       * Fill in what each answer would cost, in recorded days.
       *
       * Both lines at once, because both are on screen at once: the user is
       * comparing them, not reading whichever radio happens to be ticked.
       */
      // What each answer costs. By default the count is of every recorded day
      // the change would re-judge; a caller with a narrower question - the
      // removal of one seder counts that seder's records, which it deletes -
      // hands over its own counter and its own sentence.
      var counter = opts && opts.count ? opts.count : null;
      var phrase = opts && opts.phrase ? opts.phrase : null;
      async function countFrom(from) {
        if (counter) return counter(from);
        return from === today ? Model.daysRecordedIn(today, today) : Model.daysRecordedFrom(from);
      }
      function sentence(n, from, isNow) {
        if (phrase) return phrase(n, from, isNow);
        if (isNow) return n ? 'היום כבר נרשם — החישוב שלו יתעדכן לפי השינוי.' : '';
        return n ? countPhrase(n) + HE.spFrom + dayLabelYear(from) + HE.spOnward + '. ' + HE.effBody
                 : 'אין ימים שנרשמו מ' + dayLabelYear(from) + ' ואילך.';
      }
      async function recount() {
        var seq = ++askSeq;
        var n = await countFrom(today);
        var nowBox = $('ask-now-count');
        var dateBox = $('ask-date-count');
        // The dialog can be closed and reopened while storage is answering, and
        // the boxes this count was asked for are then gone.
        if (seq !== askSeq || !nowBox || !dateBox) return;
        nowBox.className = 'ask-count' + (n ? ' is-warn' : '');
        nowBox.textContent = sentence(n, today, true);
        var from = readDate('ask-from');
        if (from === null) {
          dateBox.className = 'ask-count is-warn';
          dateBox.textContent = 'התאריך אינו קיים בשנה זו.';
          return;
        }
        if (!from) { dateBox.className = 'ask-count'; dateBox.textContent = ''; return; }
        if (from > today) {
          dateBox.className = 'ask-count';
          dateBox.textContent = 'השינוי ימתין ויתחיל ב' + dayLabelYear(from) +
            '. עד אז נשארים הכללים הנוכחיים.';
          return;
        }
        var k = await countFrom(from);
        if (seq !== askSeq || !$('ask-date-count')) return;
        dateBox.className = 'ask-count' + (k ? ' is-warn' : '');
        dateBox.textContent = sentence(k, from, false);
      }

      function close(val) {
        scrim.classList.add('is-hidden');
        body.onchange = null;
        body.onclick = null;
        scrim.onmousedown = null;
        $('ask-ok').onclick = null;
        $('ask-cancel').onclick = null;
        askCancel = null;
        resolve(val);
      }

      body.onchange = function (e) {
        var t = e.target;
        // A leap year has thirteen months and shifts Nisan on by one, so the
        // month list is rebuilt whenever the year moves.
        if (t.getAttribute && t.getAttribute('data-part') === 'y') {
          var pickEl = $('ask-from');
          if (pickEl) fillMonthOptions(pickEl.querySelector('[data-part="m"]'), +t.value);
        }
        if (t.name !== 'ask-when' && t.closest('.ask-date')) tickDate();
        sync();
        recount();
      };
      body.onclick = function (e) {
        if (e.target.closest && e.target.closest('.ask-date') && tickDate()) {
          sync();
          recount();
        }
      };
      $('ask-ok').onclick = function () {
        if (pick() === 'now') { close(today); return; }
        var from = readDate('ask-from');
        if (from === null) { toast('התאריך אינו קיים בשנה זו', 'error'); return; }
        if (!from) { toast('יש לבחור תאריך', 'error'); return; }
        close(from);
      };
      $('ask-cancel').onclick = function () { close(null); };
      // Only the dark area around the panel, so a drag that ends outside a
      // dropdown is not read as backing out.
      scrim.onmousedown = function (e) { if (e.target === scrim) close(null); };
      askCancel = function () { close(null); };

      scrim.classList.remove('is-hidden');
      sync();
      recount();
      var first = body.querySelector('input[name="ask-when"]');
      if (first) first.focus();
    });
  }

  var DOW = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת קודש'];
  var DOW_SHORT = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];

  /** Both calendar labels for one day, whichever is primary. */
  function dayLabels(dayKey) {
    var h = Hebcal.hebrewOf(dayKey);
    var g = Hebcal.keyToYmd(dayKey);
    var heb = Hebcal.gematria(h.day) + ' ' + h.monthName;
    var greg = g.day + '/' + g.month;
    return kind() === 'hebrew' ? { main: Hebcal.gematria(h.day), sub: greg, full: heb }
                               : { main: String(g.day), sub: heb, full: greg };
  }

  /**
   * A day's name, carrying its year whenever that year is not this one.
   *
   * Day names on this screen are written the way a person says them - "י׳
   * תשרי", "14/9" - and inside one month that says everything. The day a
   * change starts on is not inside one month: the picker reaches two years
   * either way, and "י׳ תשרי" alone then names three different days.
   */
  function dayLabelYear(dayKey) {
    var name = dayLabels(dayKey).full;
    if (kind() === 'hebrew') {
      var y = Hebcal.hebrewOf(dayKey).year;
      return y === Hebcal.hebrewOf(Hebcal.todayKey()).year
        ? name : name + ' ' + Hebcal.hebrewYearLabel(y);
    }
    var g = Hebcal.keyToYmd(dayKey);
    return g.year === Hebcal.keyToYmd(Hebcal.todayKey()).year ? name : name + '/' + g.year;
  }

  // ---------------------------------------------------------------- theme
  function applyTheme(theme) {
    if (!theme || !theme.colorScheme) return;
    var cs = theme.colorScheme;
    var root = document.documentElement;
    function set(n, v) { if (v) root.style.setProperty(n, v); }
    set('--color-primary', cs.primary);
    set('--color-on-primary', cs.onPrimary);
    set('--color-secondary', cs.secondary);
    set('--color-on-secondary', cs.onSecondary);
    set('--color-surface', cs.surface);
    set('--color-on-surface', cs.onSurface);
    set('--color-on-surface-variant', cs.onSurfaceVariant);
    set('--color-surface-container-high', cs.surfaceContainerHigh);
    set('--color-surface-container-highest', cs.surfaceContainerHighest);
    set('--color-error', cs.error);
    set('--color-on-error', cs.onError);
    set('--color-outline', cs.outline);
    if (cs.primary) {
      set('--color-primary-subtle', hexToRgba(cs.primary, 0.12));
      // A wash rather than a colour: the settings cards were flat grey slabs,
      // and the month behind them carries the theme in its chips and in the
      // outline round today. Weak enough that a white field sitting on it still
      // reads as the thing to type in.
      set('--color-card-tint', hexToRgba(cs.primary, 0.14));
      set('--color-secondary-subtle', hexToRgba(cs.secondary || cs.primary, 0.10));
      // The overlay dims toward the theme's own foreground, so it reads
      // correctly in dark mode instead of always being black.
      set('--color-scrim', hexToRgba(cs.onSurface || '#000000', 0.35));
    }
    document.body.classList.toggle('dark-mode', theme.mode === 'dark');
    if (theme.typography) {
      var t = theme.typography;
      if (t.uiFontFamily) set('--font-ui', "'" + t.uiFontFamily + "', system-ui, sans-serif");
      if (t.fontFamily) set('--font-main', "'" + t.fontFamily + "', 'David', serif");
      // The book font can reach 36px; it must not drive the plugin chrome.
      if (t.fontSize) set('--font-size-reading', t.fontSize + 'px');
    }
  }
  function hexToRgba(hex, a) {
    if (typeof hex !== 'string' || hex.charAt(0) !== '#' || hex.length < 7) return hex;
    return 'rgba(' + parseInt(hex.slice(1, 3), 16) + ',' + parseInt(hex.slice(3, 5), 16) +
           ',' + parseInt(hex.slice(5, 7), 16) + ',' + a + ')';
  }

  // The sentences the dated-rule dialogs are built from.
  //
  // Written as whole phrases with the joins spelled out, rather than as one
  // string per dialog: the same day name and the same "there are N recorded
  // days" run through four of them, and a phrase that appears once appears the
  // same everywhere. Every piece here is a complete Hebrew clause - the spaces
  // between the pieces are the concatenation's, so nothing depends on where a
  // space sits inside a right-to-left literal.
  var BR = '\n\n';
  var HE = {
    oneRecorded: 'יש יום אחד שנרשם',
    manyRecorded: 'ימים שנרשמו',
    thereAre: 'יש',
    spFrom: ' מ־',
    spOnward: ' ואילך',
    effBody: 'החישובים שלהם יתעדכנו. מה שנרשם לפני התאריך הזה לא ישתנה.',
    goOn: 'להמשיך?',
    perAffects: 'התקופה משפיעה על ',
    perRejudge: ' שכבר נרשמו, והחישובים שלהם יתעדכנו.',
    perKeep: 'הרישומים שכבר הוזנו בתאריכים האלה יישארו כפי שהם.',
    perDrop: 'למחוק את הרישומים שהוזנו בתאריכים האלה?'
  };

  /** "There is one recorded day" / "There are N recorded days". */
  function countPhrase(n) {
    return n === 1 ? HE.oneRecorded : HE.thereAre + ' ' + n + ' ' + HE.manyRecorded;
  }

  /** "one day" / "N days", for a sentence that already says what about them. */
  function daysPhrase(n) {
    return n === 1 ? 'יום אחד' : n + ' ימים';
  }

  // ------------------------------------------------------- month plumbing
  /**
   * Keep the month pointer in the calendar system that is actually in force.
   *
   * state.ptr is a bare { year, month } with no note of which system it was
   * built in, so once the kind changes underneath it the old pair is read as
   * the new system's: Elul, Hebrew month 12, came back as December, and 5786
   * was printed as a Gregorian year. That can happen from the settings
   * dropdown or from restoring a backup taken in the other calendar, so the
   * pointer is re-derived here - at the one place every path passes through -
   * rather than at each of them. A kind that did not change leaves whatever
   * month the user was browsing alone.
   */
  function syncPtr() {
    if (state.ptr && state.ptrKind === kind()) return;
    state.ptrKind = kind();
    state.ptr = Hebcal.monthOf(state.ptrKind, Hebcal.todayKey());
  }

  function monthDayKeys() {
    // 3.0.0 (הרחבה): טווח תאריכים חופשי וסינון ימים מוגדר (js/extras.js)
    var x = window.SDX && SDX.dayKeys ? SDX.dayKeys(kind(), state.ptr) : null;
    if (x && x.length) return x;
    return Hebcal.monthDays(kind(), state.ptr.year, state.ptr.month);
  }

  /**
   * The day whose rules the settings screen is showing.
   *
   * Reading only. Always today, whatever month the calendar is on. It used to
   * follow the month on screen, so browsing back to Elul in Tishrei showed
   * Elul's hours and looked as if the settings had been reset - and two notes
   * above the cards were needed to explain it. Correcting a past month does
   * not need the screen to be in it: the "from which day" dialog takes any
   * date.
   *
   * From which day a *change* starts is a different question entirely, and it
   * is put to the user for each change in askApplyFrom(). The answer there is
   * not tied to this month: it can be any day, past or future. This screen
   * used to carry that answer as a per-visit setting, which meant one date
   * governed every edit made in a row - and the date could only be a day of
   * the month on screen.
   */
  function viewDay() {
    return Hebcal.todayKey();
  }


  /** Everything the views need about one seder on one day. */
  function cellData(dayKey, sederId) {
    var def = Model.defFor(sederId, dayKey);
    def.short = sederShort(sederId);
    var rec = Model.sederRecord(dayKey, sederId);
    // "No seder here" is asked of this seder on this day, not of the day alone.
    // The day-level question is what let a seder that runs only on Fridays be
    // reported as a missing record on every Sunday of the month: the calendar
    // knew not to draw it, but the summary built a cell for every seder on
    // every day and counted each one against the user.
    var off = Model.isOffDay(dayKey) || Model.sederIdsFor(dayKey).indexOf(sederId) < 0;
    var today = Hebcal.todayKey();
    var status = Calc.statusOf(def, rec, dayKey, today, nowMinutes(), off);
    // Before the day the plugin started keeping score, a seder nobody recorded
    // is not "missing" - it was never asked for. Anything actually written on
    // such a day still stands, whatever the date.
    var tf = S().trackingFrom;
    if (status === 'missing' && tf && dayKey < tf) status = 'untracked';
    var evaluation = Calc.evaluate(def, rec || { events: [] },
                                   dayKey === today ? nowMinutes() : null);
    return { def: def, rec: rec, status: status, evaluation: evaluation, dayKey: dayKey, sederId: sederId };
  }

  /** Did the user write anything at all on this day, in either seder? */
  function hasRecord(dayKey) {
    var ids = Model.sederIds();
    for (var s = 0; s < ids.length; s++) {
      var rec = Model.sederRecord(dayKey, ids[s]);
      if (rec && ((rec.events && rec.events.length) || rec.absent || rec.note)) return true;
    }
    return false;
  }

  /**
   * A day that has no seder and nothing written on it.
   *
   * The same rule Calc.statusOf follows: a record outranks the calendar, so a
   * day the user actually wrote on stays a full day - punchable, drawn, listed
   * and exported - even after its weekday was dropped from the timetable or a
   * holiday range was drawn over it. Asked once here so the punch bar, the
   * calendar, the table and the workbook cannot answer it differently.
   */
  function isBlankOffDay(dayKey) {
    return Model.isOffDay(dayKey) && !hasRecord(dayKey);
  }

  /**
   * The little star a day carries when a period is shaping it, with the
   * period's name in the tooltip.
   *
   * Without it a day shows hours the user did not set on any screen they can
   * see, and nothing anywhere says why. A word would not fit in a 96px calendar
   * cell and would crowd out the chips that are the point of the cell, so it is
   * one character - enough to make the day look deliberate, and enough to hover.
   */
  function periodMark(dayKey) {
    var p = Model.periodFor(dayKey);
    if (!p) return '';
    var name = p.label || rangeLabel(p);
    return '<span class="period-mark" title="' + esc(name) + '">✦</span>';
  }

  /** What an off day is called: the name of its range, or the plain words. */
  function offDayLabel(dayKey) {
    var r = Model.isNoSederRange(dayKey);
    return r ? (r.label || 'אין סדר') : 'אין סדר';
  }

  /**
   * The displayed month, evaluated once, as one list of cells per seder.
   *
   * Held in a map keyed by seder id rather than in a field per seder: every
   * view then walks the month's own list of sedarim instead of naming the two
   * that happened to exist when this was written.
   */
  function monthEntries() {
    var keys = monthDayKeys();
    var ids = monthIds();
    var out = { keys: keys, ids: ids, bySeder: {} };
    for (var s = 0; s < ids.length; s++) {
      var list = [];
      for (var i = 0; i < keys.length; i++) list.push(cellData(keys[i], ids[s]));
      out.bySeder[ids[s]] = list;
    }
    return out;
  }

  /**
   * One day's cells, in the order the sedarim are defined.
   *
   * Not every day carries every column: a Friday that runs only the morning
   * seder has one cell, and a seder that stopped in Elul still has cells in Av.
   */
  function dayCells(entries, i) {
    var ids = dayIds(entries.keys[i]);
    var cells = [];
    for (var s = 0; s < ids.length; s++) {
      if (entries.bySeder[ids[s]]) cells.push(entries.bySeder[ids[s]][i]);
    }
    return cells;
  }

  async function ensureMonthLoaded() {
    var keys = monthDayKeys();
    await Model.loadRange(keys);
    // Yesterday too, for the "not recorded yesterday" line under the punch
    // cards: on the first of a month it lives in the previous storage month.
    await Model.loadMonth(Hebcal.absoluteToKey(Hebcal.keyToAbsolute(Hebcal.todayKey()) - 1).slice(0, 7));
    // Any seder in this month that was left open and is now over gets its exit
    // written at the official end, before anything is drawn from it.
    await Model.autoClose(keys, Hebcal.todayKey(), nowMinutes());
  }

  /**
   * The rules in force for the displayed month.
   *
   * Read-only: writes go through editRules(), which is what creates the dated
   * entry. Merely looking at a month must never add one.
   */
  function rules() { return Model.scheduleFor(viewDay()); }

  /**
   * Change the rules, from a day the user is asked for first.
   *
   * Every change asks, and every answer covers that change alone. `what` names
   * the change in the dialog's title and `detail` says what it will do; between
   * them they take the place of the separate confirmation boxes some of these
   * edits used to put up on their own, so a change costs one dialog, not two.
   *
   * The entry is created at the day that comes back, so whatever lies before it
   * goes on being judged by the rule it was recorded under.
   *
   * Returns false when the user backs out, and then nothing is written - the
   * caller has to redraw, because the field that was typed into is already
   * showing a value that is not going to be stored.
   */
  async function editRules(what, apply, detail) {
    var from = await askApplyFrom(what, detail);
    if (!from) return false;
    Model.updateSchedule(from, apply, false);
    await Model.saveSettings();
    await sayIfLater(from);
    return true;
  }

  /**
   * A change dated after today is saved but not on the screen yet - the
   * fields show today's rules - so with nothing said it looked as if the save
   * had failed. Said once, when it is saved, rather than left standing above
   * the cards.
   */
  async function sayIfLater(from) {
    if (from > Hebcal.todayKey()) await toast('השינוי נשמר ויחול מ־' + dayLabelYear(from), 'success');
  }

  // ==================================================== unconfirmed edits
  /*
     Fields on the settings screen do not save themselves.

     A field is a thing the user is in the middle of. A seder that moves from
     01:00 to 08:10 is one decision and four keystrokes, and a time field
     announces a change on every one of them - so saving on the spot asked
     "from which day?" about 01:00, then about 08:00, then about 08:10, none of
     which the user had finished asking for. Number fields do the same on every
     press of a spinner arrow.

     So a typed or ticked field is held: the card it sits in grows a line
     saying how much is waiting, with שמירה and ביטול. שמירה is what opens
     the "from which day" dialog, once, for everything that was changed
     together. A button is different and stays immediate - a ✕ or "הוספת
     סדר" is complete the moment it is clicked, and nothing is half-typed.

     Held edits survive a redraw, because every field on this screen is drawn
     through shownVal(): they are what is on screen until שמירה or ביטול
     says otherwise, and leaving the screen and coming back does not throw away
     work the user has done.
  */

  /** What a field shows: what was typed and not yet confirmed, else what is stored. */
  function shownVal(card, key, stored) {
    var p = state.pendingEdits[card];
    return Object.prototype.hasOwnProperty.call(p, key) ? p[key] : stored;
  }

  function isPending(card, key) {
    return Object.prototype.hasOwnProperty.call(state.pendingEdits[card], key);
  }

  /**
   * Hold one field's new value, or let it go when it is typed back to what is
   * stored - a change and its undo are not two changes to confirm.
   */
  function setPending(card, key, value, stored) {
    if (value === stored) delete state.pendingEdits[card][key];
    else state.pendingEdits[card][key] = value;
    refreshPendingBar(card);
  }

  function clearPending(card) { state.pendingEdits[card] = {}; }

  /** Forget what was typed for one seder, in both cards - it has just been removed. */
  function dropPendingFor(sederId) {
    var sched = state.pendingEdits.sched, grades = state.pendingEdits.grades, k;
    for (k in sched) {
      if (Object.prototype.hasOwnProperty.call(sched, k) &&
          (k.indexOf(sederId + '.') === 0 || k.indexOf('day:' + sederId + ':') === 0)) delete sched[k];
    }
    for (k in grades) {
      if (Object.prototype.hasOwnProperty.call(grades, k) && k.indexOf(sederId + ':') === 0) delete grades[k];
    }
  }

  function hasPendingGrades(sederId) {
    var p = state.pendingEdits.grades;
    for (var k in p) {
      if (Object.prototype.hasOwnProperty.call(p, k) && k.indexOf(sederId + ':') === 0) return true;
    }
    return false;
  }

  function pendingGradesMsg(sederId) {
    return 'יש שינויים שטרם נשמרו בדרגות של ' + S().sedarim[sederId].label + ' — יש לשמור או לבטל אותם קודם';
  }

  /** The hours one seder would have if what is held now were confirmed. */
  function heldHours(sederId) {
    var e = rules()[sederId] || {};
    return {
      start: shownVal('sched', sederId + '.start', e.start),
      end: shownVal('sched', sederId + '.end', e.end)
    };
  }

  /**
   * What is waiting, one line per thing - the same lines the bar counts and the
   * dialog lists, so the number on the card and the list in the dialog can
   * never disagree.
   */
  function pendingSummary(card) {
    var out = [];
    var p = state.pendingEdits[card];
    var i, ids;
    if (card === 'sched') {
      ids = editIds();
      for (i = 0; i < ids.length; i++) {
        var id = ids[i], label = esc(S().sedarim[id].label);
        if (isPending('sched', id + '.start') || isPending('sched', id + '.end')) {
          var h = heldHours(id);
          out.push(label + ': <span class="ltr">' + esc(h.start || '—') + '–' +
            esc(h.end || '—') + '</span>');
        }
        for (var w = 0; w < 7; w++) {
          var dk = 'day:' + id + ':' + w;
          if (!isPending('sched', dk)) continue;
          out.push(label + (p[dk] ? ' מתקיים' : ' לא מתקיים') + ' ביום ' + DOW[w]);
        }
      }
      return out;
    }
    var keys = Object.keys(p).sort();
    for (i = 0; i < keys.length; i++) {
      var a = keys[i].split(':');            // <sederId>:<index>:<field>, or <sederId>:shortExitMinutes
      if (a.length === 2) {
        out.push(esc(S().sedarim[a[0]].label) + ': יציאה קצרה עד ' + esc(p[keys[i]]) + ' דק׳');
        continue;
      }
      var band = 'דרגה ' + (+a[1] + 1) + ' של ' + esc(S().sedarim[a[0]].label) + ': ';
      out.push(band + (a[2] === 'name' ? 'השם "' + esc(p[keys[i]]) + '"'
        : a[2] === 'maxMinutes' ? 'עד ' + esc(p[keys[i]]) + ' דק׳'
        : p[keys[i]] ? 'נחשבת איחור' : 'אינה נחשבת איחור'));
    }
    return out;
  }

  /**
   * The line at the foot of a card that has unconfirmed edits in it.
   *
   * Always in the markup, hidden while there is nothing to say, so a field that
   * deliberately does not redraw the card can still make it appear.
   */
  function pendingBar(card) {
    return '<div class="pending-bar' + (pendingSummary(card).length ? '' : ' is-hidden') +
      '" id="pending-' + card + '">' +
      '<span class="pending-txt">' + pendingPhrase(card) + '</span>' +
      '<button class="btn is-primary is-small" type="button" data-pending-save="' + card +
        '">שמירה</button>' +
      '<button class="btn is-small" type="button" data-pending-cancel="' + card +
        '">ביטול</button></div>';
  }

  function pendingPhrase(card) {
    var n = pendingSummary(card).length;
    return n === 1 ? 'שינוי אחד שטרם נשמר' : n + ' שינויים שטרם נשמרו';
  }

  function refreshPendingBar(card) {
    var bar = $('pending-' + card);
    if (!bar) return;
    var n = pendingSummary(card).length;
    bar.classList.toggle('is-hidden', !n);
    var txt = bar.querySelector('.pending-txt');
    if (txt) txt.textContent = pendingPhrase(card);
    if (card === 'sched') refreshHoursNotes();
  }

  /**
   * Say, under the hours of any seder whose held pair does not read correctly,
   * that it does not - rather than letting שמירה be the first anyone hears
   * of it.
   *
   * Nothing is refused while typing. Moving a seder from 09:00-13:00 to
   * 02:00-03:30 takes two edits and there is no order in which both of them sit
   * inside the old window, so the pair is allowed to read backwards for as long
   * as it takes to finish it.
   */
  function refreshHoursNotes() {
    var ids = editIds();
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      var note = $('hours-pending-' + id);
      if (!note) continue;
      var h = heldHours(id);
      var bad = !h.start || !h.end || Calc.toMinutes(h.end) <= Calc.toMinutes(h.start);
      note.classList.toggle('is-hidden', !bad);
      var body = $('settings-body');
      var fields = [body.querySelector('[data-d="' + id + '.start"]'),
                    body.querySelector('[data-d="' + id + '.end"]')];
      for (var f = 0; f < fields.length; f++) {
        if (fields[f]) fields[f].classList.toggle('is-pending', bad);
      }
      if (!bad) continue;
      note.textContent = (!h.start || !h.end)
        ? 'צריך גם שעת התחלה וגם שעת סיום.'
        : 'שעת הסיום (' + h.end + ') לפני שעת ההתחלה (' + h.start + ').';
    }
  }

  /** Write every held timetable edit onto one schedule entry. */
  function applySchedPending(entry) {
    var p = state.pendingEdits.sched;
    var keys = Object.keys(p);
    // Day boxes last: they read the day's seder list off the entry, and a list
    // read before the hours land is the same list either way - but the order
    // being fixed is what keeps two runs of the same batch identical.
    keys.sort();
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k.indexOf('day:') === 0) continue;
      var path = k.split('.');
      if (!entry[path[0]]) continue;       // a seder removed since it was typed
      // A seder switched off keeps its hours on the entry; an edit typed into
      // them before the ✕ must not land there unseen.
      var runs = Array.isArray(entry.sedarim) ? entry.sedarim : Model.sederIds();
      if (runs.indexOf(path[0]) < 0) continue;
      entry[path[0]][path[1]] = p[k];
    }
    for (var j = 0; j < keys.length; j++) {
      if (keys[j].indexOf('day:') !== 0) continue;
      var a = keys[j].split(':');          // day:<sederId>:<weekday>
      if (!entry[a[1]]) continue;
      Model.setSederDayOn(entry, a[1], +a[2], p[keys[j]]);
    }
  }

  /**
   * The held grade edits, each pinned to the band it was typed against.
   *
   * By the band's own name and ceiling as they stood when the field was
   * edited, not by its position: the same edit is written to every later
   * dated entry too, and a later entry with a band more or fewer had the
   * change land on the wrong row.
   */
  function gradesPlan() {
    var p = state.pendingEdits.grades;
    var keys = Object.keys(p).sort(), plan = [];
    for (var i = 0; i < keys.length; i++) {
      var a = keys[i].split(':');          // <sederId>:<index>:<field>
      // The short exit belongs to the seder, not to a band.
      if (a.length === 2) {
        if (rules()[a[0]]) plan.push({ sid: a[0], field: a[1], value: p[keys[i]] });
        continue;
      }
      var band = (rules()[a[0]] || {}).grades;
      if (!band || !band[+a[1]]) continue;
      plan.push({ sid: a[0], index: +a[1], count: band.length,
                  name: band[+a[1]].name || '', maxMinutes: band[+a[1]].maxMinutes,
                  field: a[2], value: p[keys[i]] });
    }
    return plan;
  }

  /** The band an edit was typed against, on one entry - or -1 when that entry has no such band. */
  function findBand(grades, item) {
    for (var i = 0; i < grades.length; i++) {
      if ((grades[i].name || '') === item.name && grades[i].maxMinutes == item.maxMinutes) return i;
    }
    // Same shape as the table the user was looking at: the position is safe.
    return grades.length === item.count ? item.index : -1;
  }

  /** Write the planned grade edits onto one schedule entry, then keep the bands in order. */
  function applyGradesPlan(entry, plan) {
    var touched = {};
    // Located first, written after: an edit to a name or a ceiling would
    // otherwise change what the next edit on the same band is looking for.
    var targets = [];
    for (var i = 0; i < plan.length; i++) {
      if (plan[i].field === 'shortExitMinutes') {
        // A seder switched off on this entry keeps its settings there; an edit
        // must not land on it unseen, as with the hours.
        var runs = Array.isArray(entry.sedarim) ? entry.sedarim : Model.sederIds();
        if (entry[plan[i].sid] && runs.indexOf(plan[i].sid) >= 0) {
          entry[plan[i].sid].shortExitMinutes = plan[i].value;
        }
        targets.push(-1);
        continue;
      }
      var g = entry[plan[i].sid] && entry[plan[i].sid].grades;
      targets.push(g ? findBand(g, plan[i]) : -1);
    }
    for (var j = 0; j < plan.length; j++) {
      if (targets[j] < 0) continue;
      var band = entry[plan[j].sid].grades[targets[j]];
      if (plan[j].field === 'isLate') band.isLate = plan[j].value;
      else if (plan[j].field === 'name') band.name = plan[j].value;
      else band.maxMinutes = plan[j].value;
      touched[plan[j].sid] = true;
    }
    for (var sid in touched) {
      if (!Object.prototype.hasOwnProperty.call(touched, sid)) continue;
      var grades = entry[sid].grades;
      // Bands must stay ordered or a lateness could match the wrong one. The
      // table the user edited was checked before the dialog; this guards the
      // other dated entries the same edit reaches.
      for (var b = 1; b < grades.length - 1; b++) {
        if (grades[b].maxMinutes != null && grades[b - 1].maxMinutes != null &&
            grades[b].maxMinutes <= grades[b - 1].maxMinutes) {
          grades[b].maxMinutes = grades[b - 1].maxMinutes + 1;
        }
      }
    }
  }

  /**
   * Refuse held ceilings that are not in rising order, naming the band.
   *
   * Checked here, on the table the user is looking at, rather than fixed up
   * silently on write: the dialog used to confirm "עד 5 דק׳" and the table
   * then showed 11, because the write had bumped it past the band before.
   */
  function gradesOrderError() {
    var plan = gradesPlan(), bySeder = {};
    for (var i = 0; i < plan.length; i++) bySeder[plan[i].sid] = true;
    for (var sid in bySeder) {
      if (!Object.prototype.hasOwnProperty.call(bySeder, sid)) continue;
      var held = Model.clone((rules()[sid] || {}).grades || []);
      for (var j = 0; j < plan.length; j++) {
        if (plan[j].sid !== sid || plan[j].field !== 'maxMinutes') continue;
        held[plan[j].index].maxMinutes = plan[j].value;
      }
      for (var b = 1; b < held.length - 1; b++) {
        if (held[b].maxMinutes != null && held[b - 1].maxMinutes != null &&
            held[b].maxMinutes <= held[b - 1].maxMinutes) {
          return S().sedarim[sid].label + ': דרגה ' + (b + 1) + ' (עד ' + held[b].maxMinutes +
            ' דק׳) חייבת להיות מעל דרגה ' + b + ' (עד ' + held[b - 1].maxMinutes + ' דק׳)';
        }
      }
    }
    return null;
  }

  /**
   * Confirm everything held in one card: check it, ask from which day, write it.
   *
   * Refused rather than written when a pair of hours does not read correctly -
   * and named, because the card can hold four sedarim and "the hours are wrong"
   * does not say which.
   */
  async function savePending(card) {
    var lines = pendingSummary(card);
    if (!lines.length) return;
    if (card === 'sched') {
      var ids = editIds();
      for (var i = 0; i < ids.length; i++) {
        if (!isPending('sched', ids[i] + '.start') && !isPending('sched', ids[i] + '.end')) continue;
        var h = heldHours(ids[i]);
        if (!h.start || !h.end || Calc.toMinutes(h.end) <= Calc.toMinutes(h.start)) {
          await toast(S().sedarim[ids[i]].label + ': שעת הסיום חייבת להיות אחרי שעת ההתחלה', 'error');
          return;
        }
      }
    }
    var plan = null;
    if (card === 'grades') {
      var orderErr = gradesOrderError();
      if (orderErr) { await toast(orderErr, 'error'); return; }
      plan = gradesPlan();
    }
    var detail = '<ul class="ask-list"><li>' + lines.join('</li><li>') + '</li></ul>';
    var ok = await editRules(
      card === 'sched' ? 'עדכון לוח הזמנים' : 'עדכון דרגות האיחור',
      card === 'sched' ? applySchedPending : function (entry) { applyGradesPlan(entry, plan); },
      detail);
    // Backing out leaves everything held exactly as it was, so שמירה can be
    // pressed again with a different date instead of retyping the lot.
    if (!ok) return;
    clearPending(card);
    await renderSettings();
  }

  async function cancelPending(card) {
    clearPending(card);
    await renderSettings();
  }

  function inWindow(def, now) {
    var s = Calc.toMinutes(def.start), e = Calc.toMinutes(def.end);
    return s != null && e != null && now >= s && now <= e;
  }

  // ============================================================ month view
  function renderPunchBar() {
    var today = Hebcal.todayKey();
    var host = $('punch-bar');
    // Only a day with nothing on it is denied. Once something is recorded the
    // buttons have to be here: a seder left open on a day that later became an
    // off day would otherwise have no "יצאתי" anywhere to close it.
    if (isBlankOffDay(today)) {
      host.style.setProperty('--punch-count', 1);
      host.innerHTML = '<div class="punch-card"><div class="punch-info">' +
        '<div class="punch-name">היום אין סדר</div>' +
        '<div class="punch-meta">' + esc(dayLabels(today).full) + '</div>' +
        '</div></div>';
      return;
    }
    var html = '';
    // Deliberately not filtered. The filter is about which month you are
    // reading - one kollel's sheet at a time - and hiding a seder's "הגעתי"
    // because of it would quietly stop the user recording a seder they are
    // still learning.
    var ids = Model.sederIdsOn(today);
    // The bar's width cap is the room this many cards want; see .punch-bar.
    host.style.setProperty('--punch-count', ids.length);
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      var c = cellData(today, id);
      var open = c.evaluation.open;
      var meta;
      if (c.status === 'absent') meta = 'סומן כחיסור';
      // The seder that does not run today, on a day the other one was recorded
      // on: the button stays, since the user is evidently here, but the line
      // says why nothing is expected of it.
      else if (c.status === 'noSeder') meta = 'אין סדר היום';
      else if (open) meta = 'בפנים מ־' + esc(openSince(c.evaluation, c.rec)) +
                            ' · לימוד ' + esc(Calc.formatHM(c.evaluation.studyMinutes));
      else if (c.evaluation.hasRecord) meta = 'נרשם · לימוד ' + esc(Calc.formatHM(c.evaluation.studyMinutes));
      else meta = 'טרם נרשם';

      html += '<div class="punch-card' + (inWindow(c.def, nowMinutes()) ? ' is-now' : '') + '">' +
        '<div class="punch-info">' +
          '<div class="punch-name">' + esc(c.def.label) + ' · ' +
            '<span class="ltr">' + esc(c.def.start) + '–' + esc(c.def.end) + '</span></div>' +
          '<div class="punch-meta">' + meta + '</div>' +
        '</div>' +
        '<button class="punch-btn' + (open ? ' is-out' : '') + '" type="button" data-punch="' + id + '">' +
          (open ? 'יצאתי' : 'הגעתי') + '</button>' +
        '</div>';
    }
    host.innerHTML = html;
  }

  /**
   * The one-time card above the punch bar. A fresh install opens on hours the
   * user never chose, and nothing said so; this says so, once, and points at
   * the settings.
   */
  function renderWelcome() {
    var box = $('welcome');
    if (!box) return;
    if (S().welcomeSeen) { box.classList.add('is-hidden'); return; }
    var ids = editIds(), sched = rules(), parts = [];
    for (var i = 0; i < ids.length; i++) {
      parts.push(esc(S().sedarim[ids[i]].label) + ' <span class="ltr">' +
        esc(sched[ids[i]].start) + '–' + esc(sched[ids[i]].end) + '</span>');
    }
    box.innerHTML = '<div class="card welcome-card"><h3 class="card-title">ברוכים הבאים לשמירת סדרים</h3>' +
      '<p>השעות שלמטה הן ברירת מחדל — ' + parts.join(', ') + ', בימים ' + esc(weekDaysLabel(sched)) +
      '. כדאי להתאים אותן לכולל שלך.</p>' +
      '<p class="hint">ימים שלפני ' + esc(dayLabelYear(S().trackingFrom || Hebcal.todayKey())) +
      ' (יום ההתקנה) אינם נספרים; את תאריך תחילת המעקב אפשר לשנות בהגדרות.</p>' +
      '<div class="row-actions"><button class="btn is-primary is-small" type="button" id="welcome-settings">לעדכון בהגדרות</button>' +
      '<button class="btn is-small" type="button" id="welcome-ok">זה נכון, סגור</button></div></div>';
    box.classList.remove('is-hidden');
  }

  function weekDaysLabel(sched) {
    var days = sched.weekDays || [];
    if (!days.length) return 'ללא ימי לימוד';
    return days.map(function (w) { return DOW_SHORT[w] + '׳'; }).join(' ');
  }

  /**
   * How a recorded seder turned out, as one word.
   *
   * A day can go wrong in several ways at once, so the order matters: arriving
   * late is the fact the user is judged on first, then leaving in the middle,
   * then leaving early. Exactly one outcome is reported, which is what lets a
   * single border colour say it.
   *
   * A seder still being sat cannot be called full. What has already happened
   * still counts - arriving late is a fact the moment it happens, and so is a
   * gap in the middle - but "nothing went wrong" is a verdict on a seder that
   * has ended, and this one has not. It said "סדר מלא · לימוד 0.01" one minute
   * into a seder, which is a promise the rest of the morning can still break.
   */
  function outcomeOf(v) {
    if (v.noOverlap) return 'void';
    if (v.isLate) return 'late';
    if (v.outsideMinutes) return 'split';
    if (v.earlyLeaveMinutes) return 'early';
    if (v.open) return 'open';
    return 'full';
  }

  function chipHtml(c) {
    var label = esc(c.def.short);
    var right = '', outcome = '';
    if (c.status === 'recorded' || c.status === 'active') {
      // The same hours the table shows. The border says how they went, so the
      // number that used to sit here is not needed to tell the day apart.
      outcome = ' o-' + outcomeOf(c.evaluation);
      right = '<span class="chip-hours ltr">' + timeRangeHtml(c.evaluation) + '</span>';
    } else if (c.status === 'missing') right = '<span>חסר</span>';
    else if (c.status === 'absent') right = '<span>חיסור</span>';
    // Reached only on an off day the other seder was recorded on. It says its
    // word like every other chip rather than standing there as a bare letter,
    // and it keeps the pair the same shape - dropping it would slide the
    // recorded chip beside it up into its place.
    else if (c.status === 'noSeder') right = '<span>אין סדר</span>';
    return '<button class="chip s-' + c.status + outcome + '" type="button" ' +
      'title="' + esc(chipTitle(c)) + '" ' + chipNoteAttr(c) +
      'data-day="' + esc(c.dayKey) + '" data-seder="' + esc(c.sederId) + '">' +
      '<span class="chip-name">' + label + '</span>' + right + '</button>';
  }

  /**
   * The note a seder carries, handed to the chip as an attribute so the pointer
   * can raise it above the chip (see wireChipNotes). It is not folded into
   * `title`: a native tooltip opens under the pointer, after its own delay and
   * in the host's styling, and the ask was for the note to stand above the
   * chip. A chip with no note gets nothing - the marker and the hover are keyed
   * off the attribute being there at all.
   */
  function chipNoteAttr(c) {
    var note = c.rec && c.rec.note;
    return note ? 'data-note="' + esc(note) + '" ' : '';
  }

  /** Hover text, since the colours themselves carry no words. */
  function chipTitle(c) {
    // The chip carries a cut-down name, so the full one belongs here - it is
    // the only place in the calendar that has room for it.
    var t = c.def.label + ' · ' + chipOutcomeTitle(c);
    // The outline names one outcome and a lateness takes that place from a
    // mid-seder exit. The range is drawn broken either way, so the words under
    // the pointer have to account for a gap the chip is already showing.
    var v = c.evaluation;
    if ((c.status === 'recorded' || c.status === 'active') &&
        v.outsideMinutes && outcomeOf(v) !== 'split') {
      t += ' · יציאה באמצע ' + Calc.formatDeficit(v.outsideMinutes);
    }
    return t;
  }

  function chipOutcomeTitle(c) {
    if (c.status !== 'recorded' && c.status !== 'active') return statusText(c);
    var v = c.evaluation;
    switch (outcomeOf(v)) {
      case 'void':  return 'הרישום מחוץ לשעות הסדר ואינו נספר';
      case 'late':  return 'איחור ' + Calc.formatDeficit(v.lateMinutes) +
                           (v.gradeName ? ' · ' + v.gradeName : '');
      case 'split': return 'יציאה באמצע ' + Calc.formatDeficit(v.outsideMinutes);
      case 'early': return 'יציאה מוקדמת ' + Calc.formatDeficit(v.earlyLeaveMinutes);
      // The same words the punch card uses, so the chip and the button that
      // made it do not describe the same seder differently.
      case 'open':  return 'בפנים מ־' + openSince(v, null) +
                           ' · לימוד ' + Calc.formatHM(v.studyMinutes);
      default:      return 'סדר מלא · לימוד ' + Calc.formatHM(v.studyMinutes);
    }
  }

  function renderCalendar(entries) {
    var keys = entries.keys;
    var today = Hebcal.todayKey();
    var html = '<div class="cal">';
    var i;
    for (i = 0; i < 7; i++) html += '<div class="cal-dow">' + esc(DOW_SHORT[i]) + '</div>';

    // Pad so the first day lands under its weekday column.
    var lead = Hebcal.weekday(keys[0]);
    for (i = 0; i < lead; i++) html += '<div class="cal-cell is-empty"></div>';

    for (i = 0; i < keys.length; i++) {
      var k = keys[i];
      var lbl = dayLabels(k);
      // An off day that carries a record is drawn like any other day, at full
      // strength: hiding it would strand whatever was written there with no way
      // to reach or edit it, and dimming data that is live and counted says the
      // opposite of the truth. Only a genuinely empty off day goes quiet.
      var blank = isBlankOffDay(k);
      var cls = 'cal-cell' + (k === today ? ' is-today' : '') + (blank ? ' is-off' : '');
      html += '<div class="' + cls + '" data-day="' + esc(k) + '">' +
        '<div class="cal-date"><button type="button" class="kl-hlink" data-khday="' + esc(k) + '" title="בואו חשבון ליום זה">📝</button><span class="cal-date-main">' + esc(lbl.main) + '</span>' +
        periodMark(k) +
        '<span class="cal-date-sub">' + esc(lbl.sub) + '</span></div>';
      if (blank) {
        // Only a named range is worth a word here; a weekday that simply has no
        // seder is left silent, or the column fills with "אין סדר".
        html += '<div class="cal-date-sub">' +
          esc(Model.isNoSederRange(k) ? offDayLabel(k) : '') + '</div>';
      } else {
        var cells = dayCells(entries, i);
        for (var c = 0; c < cells.length; c++) html += chipHtml(cells[c]);
      }
      html += '</div>';
    }
    return html + '</div>';
  }

  /**
   * "09:07–12:42" for a finished seder, or the entry alone while still inside.
   *
   * Returns HTML, because the dash between the two times is carrying a claim:
   * that they are the ends of one sitting. On a day the user left in the middle
   * and came back they are not, and a solid line said they were - 09:00–13:00
   * for someone who was gone for an hour of it. There the line is drawn broken.
   *
   * Drawn, not typed: a dotted character is at the mercy of whatever font the
   * host webview falls back to, and a missing glyph would put a box in the
   * middle of every such day. A rule with a dotted border cannot fail that way
   * and stays legible at the size a 96px calendar cell forces on it.
   *
   * It reads the absence itself rather than the outcome the outline shows.
   * Exactly one outcome is drawn and lateness outranks a mid-seder exit, so a
   * day that was both used to leave the gap with nothing at all to show it.
   */
  function timeRangeHtml(v) {
    // The stretches inside the seder's hours, like the report: a stray pair
    // punched before the seder made the chip say 07:00 while the report said
    // 10:00 for the same day. A record with nothing inside the hours keeps
    // its raw times - they are the only clue to what was punched by mistake.
    var segs = v.presence || [];
    var first = segs.length ? segs[0][0] : v.firstIn;
    var last = segs.length ? segs[segs.length - 1][1] : v.lastOut;
    if (first == null) return '';
    var sep = v.outsideMinutes ? '<i class="rng-cut"></i>' : '–';
    var open = segs.length ? v.presenceOpen : v.open;
    if (open || last == null) return esc(Calc.toHHMM(first)) + sep + ' ';
    return esc(Calc.toHHMM(first)) + sep + esc(Calc.toHHMM(last));
  }

  /**
   * When the sitting now under way began, inside the seder's hours - or the
   * raw arrival while it has not reached them yet. The punch card and the
   * chip both say "בפנים מ־" and used to name different times for the same
   * seder: the card the last arrival, the chip the first.
   */
  function openSince(v, rec) {
    var segs = v.presence || [];
    if (v.presenceOpen && segs.length) return Calc.toHHMM(segs[segs.length - 1][0]);
    var evs = (rec && rec.events) || [];
    if (evs.length) return evs[evs.length - 1].t;
    return v.firstIn == null ? '' : Calc.toHHMM(v.firstIn);
  }

  /**
   * The sittings a record is actually made of: "09:00–10:30 · 11:30–13:00".
   *
   * The detail table used to print a first arrival and a last departure in two
   * columns, which on a day with an hour missing from the middle read as one
   * unbroken 09:00–13:00. The table has the room for the stretches themselves,
   * so nothing has to be inferred from the "בחוץ" column three places away.
   *
   * A record with nothing inside the seder's hours has no stretches to print
   * and falls back to the raw times: that row exists precisely so the user can
   * see what they punched by mistake and go and fix it.
   */
  function presenceText(v) {
    var segs = v.presence || [];
    if (!segs.length) {
      if (v.firstIn == null) return '—';
      return Calc.toHHMM(v.firstIn) + '–' + (v.lastOut == null ? '' : Calc.toHHMM(v.lastOut));
    }
    var parts = [];
    for (var i = 0; i < segs.length; i++) {
      var live = v.presenceOpen && i === segs.length - 1;
      parts.push(Calc.toHHMM(segs[i][0]) + '–' + (live ? '' : Calc.toHHMM(segs[i][1])));
    }
    return parts.join(' · ');
  }

  function statusText(c) {
    switch (c.status) {
      case 'future': return 'עתידי';
      case 'active': return 'פעיל כעת';
      case 'missing': return 'חסר רישום';
      case 'absent': return 'חיסור';
      case 'noSeder': return 'אין סדר';
      case 'untracked': return 'לפני המעקב';
      default: return 'נרשם';
    }
  }

  /**
   * The notes a row carries, in column order: one per seder that is on screen
   * and has one.
   *
   * Filtered by the same list the columns are. A note belongs to a seder, and
   * a seder the filter has hidden - or that does not run that day - has no
   * column for its note to answer to, so the note goes with it.
   */
  function rowNotes(entries, i) {
    var onDay = dayIds(entries.keys[i]);
    var out = [];
    for (var c = 0; c < entries.ids.length; c++) {
      var id = entries.ids[c];
      if (onDay.indexOf(id) < 0) continue;
      var cd = entries.bySeder[id][i];
      var note = cd.rec && cd.rec.note;
      if (note) out.push({ label: S().sedarim[id].label, note: note });
    }
    return out;
  }

  /**
   * One day's notes, as the last cell of its row. Each is named when the month
   * shows more than one seder - otherwise the name is the column heading over
   * it repeated on every line.
   */
  function noteCell(list, named) {
    if (!list.length) return '<td class="note-col"></td>';
    var parts = [];
    for (var i = 0; i < list.length; i++) {
      parts.push('<span class="note-line">' +
        (named ? '<b>' + esc(list[i].label) + ':</b> ' : '') +
        esc(list[i].note) + '</span>');
    }
    return '<td class="note-col">' + parts.join('') + '</td>';
  }

  function renderTable(entries) {
    var keys = entries.keys;
    var today = Hebcal.todayKey();

    // Gathered before the head is written, because the head has to know: a
    // month with nothing written in it gets no notes column at all rather than
    // an empty strip down the side of every row.
    var notes = [], hasNotes = false;
    for (var n = 0; n < keys.length; n++) {
      notes.push(rowNotes(entries, n));
      if (notes[n].length) hasNotes = true;
    }
    var named = entries.ids.length > 1;

    var html = '<div class="tbl-wrap tbl-a5"><table class="tbl' +
      (hasNotes ? ' has-notes' : '') + '"><thead><tr>' +
      '<th>תאריך</th><th>יום</th>';
    for (var s = 0; s < entries.ids.length; s++) {
      html += '<th class="seder-col">' + esc(S().sedarim[entries.ids[s]].label) + '</th>';
    }
    // After every seder, not beside the one it belongs to: the notes read as a
    // column of sentences down the end of the page, and the columns of hours
    // stay unbroken.
    if (hasNotes) html += '<th class="note-col">הערות</th>';
    html += '</tr></thead><tbody>';

    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var lbl = dayLabels(k);
      html += '<tr data-day="' + esc(k) + '"' + (k === today ? ' class="is-today"' : '') + '>' +
        '<td><button type="button" class="kl-hlink" data-khday="' + esc(k) + '" title="בואו חשבון ליום זה">📝</button>' + esc(lbl.main) + ' <span class="muted">' + esc(lbl.sub) + '</span></td>' +
        '<td>' + esc(DOW[Hebcal.weekday(k)]) + '</td>';
      if (isBlankOffDay(k)) {
        // The label sits in the first seder's column, centred there; the other
        // seder columns stay empty rather than one wide cell spanning them all.
        html += '<td class="seder-col muted off-day">' + esc(offDayLabel(k)) + '</td>';
        for (var x = 1; x < entries.ids.length; x++) html += '<td class="seder-col"></td>';
      } else {
        // Walked by column rather than by cell: a Friday that runs only the
        // morning seder still has to leave the evening column standing, or
        // every row below it slides one place to the left.
        var onDay = dayIds(k);
        for (var c = 0; c < entries.ids.length; c++) {
          if (onDay.indexOf(entries.ids[c]) < 0) {
            html += '<td class="seder-col muted">—</td>';
            continue;
          }
          var cd = entries.bySeder[entries.ids[c]][i];
          // For a recorded seder the hours are the useful fact - "נרשם" says
          // nothing the colour doesn't already say. Other statuses have no
          // hours to show, so they keep their wording.
          var label, outcome = '';
          if (cd.status === 'recorded' || cd.status === 'active') {
            // The table keeps the numbers as well as the border: it has the room,
            // and it is the view people read when they want the detail.
            outcome = ' o-' + outcomeOf(cd.evaluation);
            label = '<span class="ltr">' + timeRangeHtml(cd.evaluation) + '</span>';
            var bits = [];
            if (cd.evaluation.noOverlap) bits.push('מחוץ לשעות הסדר');
            if (cd.evaluation.lateMinutes) bits.push('איחור ' + Calc.formatDeficit(cd.evaluation.lateMinutes));
            if (cd.evaluation.earlyLeaveMinutes) bits.push('מוקדם ' + Calc.formatDeficit(cd.evaluation.earlyLeaveMinutes));
            if (cd.evaluation.outsideMinutes) bits.push('בחוץ ' + Calc.formatDeficit(cd.evaluation.outsideMinutes));
            if (bits.length) label += '<span class="muted"> · ' + esc(bits.join(' · ')) + '</span>';
          } else {
            label = esc(statusText(cd));
          }
          // No data-note here, unlike the calendar's chip: the note is written
          // out at the end of the row, and a dot promising a second copy of it
          // under the pointer is a dot with nothing to say.
          html += '<td class="seder-col"><button class="chip s-' + cd.status + outcome + '" type="button" ' +
            'title="' + esc(chipTitle(cd)) + '" ' +
            'data-day="' + esc(k) + '" data-seder="' + esc(cd.sederId) + '">' +
            label + '</button></td>';
        }
      }
      if (hasNotes) html += noteCell(notes[i], named);
      html += '</tr>';
    }
    return html + '</tbody></table></div>';
  }

  async function renderMonth() {
    await ensureMonthLoaded();
    var label = (window.SDX && SDX.rangeLabel && SDX.rangeLabel()) || Hebcal.monthLabel(kind(), state.ptr.year, state.ptr.month);
    $('month-label').textContent = label;
    $('print-title').textContent = 'שמירת סדרים · ' + label;
    renderPunchBar();
    renderWelcome();
    var entries = monthEntries();
    $('month-body').innerHTML = S().viewMode === 'calendar'
      ? renderCalendar(entries) : renderTable(entries);
    if (window.SDX && SDX.afterMonth) { try { SDX.afterMonth(entries.keys); } catch (e) { if (window.console) console.error(e); } }
  }

  // ========================================================== detail panel
  function renderPanel() {
    if (!state.panel) return;
    // What is typed in the note box survives a redraw: the tick, and a change
    // written elsewhere, redraw the panel under the user's hands.
    //
    // Only a box of this same seder on this same day, and only if something
    // was typed in it. The last panel's content used to stay in the page,
    // hidden, and its box was taken for this one's draft: a note turned up on
    // the next seder opened and was written there on close, and an empty box
    // wiped the next seder's note the same way - by opening it and nothing more.
    var key = panelKey(state.panel);
    var prevNote = $('seder-note');
    var draft = (prevNote && prevNote.dataset.key === key &&
                 prevNote.value !== (prevNote.dataset.orig || '')) ? prevNote.value : null;
    var noteFocused = draft != null && document.activeElement === prevNote;
    var c = cellData(state.panel.dayKey, state.panel.sederId);
    var lbl = dayLabels(c.dayKey);
    var h = Hebcal.hebrewOf(c.dayKey);
    var g = Hebcal.keyToYmd(c.dayKey);
    $('panel-title').textContent = c.def.label + ' · ' +
      Hebcal.gematria(h.day) + ' ' + h.monthName + ' (' + g.day + '/' + g.month + '/' + g.year + ')';

    var v = c.evaluation;
    var events = (c.rec && c.rec.events) || [];
    var html = '';

    html += '<div class="field-row"><label>שעות הסדר</label>' +
      '<span class="ltr">' + esc(c.def.start) + '–' + esc(c.def.end) + '</span>' +
      '<span class="muted">· ' + esc(statusText(c)) + '</span></div>';

    // --- events editor
    html += '<div class="card"><h3 class="card-title">רישומים</h3><div id="ev-list">';
    if (!events.length) {
      html += '<div class="muted">אין רישומים. אפשר להוסיף ידנית.</div>';
    }
    // One row per segment, not per event. The user thinks in terms of
    // "from 10 to 12", so that is the unit they edit and delete - and it
    // removes the trap where deleting half a pair left an orphaned record.
    var segs = segmentsOf(events);
    for (var i = 0; i < segs.length; i++) {
      html += '<div class="ev-row">' +
        '<span class="ev-kind">כניסה ב־</span>' +
        '<input type="time" value="' + esc(segs[i].inT) + '" data-seg="' + i + '" data-edge="in">' +
        '<span class="ev-kind is-out">יציאה ב־</span>' +
        (segs[i].outT
          ? '<input type="time" value="' + esc(segs[i].outT) + '" data-seg="' + i + '" data-edge="out">'
          : '<span class="muted">טרם יצאת</span>') +
        (segs[i].outAuto ? '<span class="ev-auto">נרשם אוטומטית בסיום הסדר</span>' : '') +
        '<button class="btn is-small is-danger" type="button" data-del-seg="' + i + '">מחיקה</button>' +
        '</div>';
    }
    html += '</div>';
    if (v.warnings.length) {
      html += '<div class="warn">' + esc(v.warnings.join(' · ')) + '</div>';
    }

    // Filling a past day means typing the hours, so offer them directly rather
    // than inserting the current clock time and making the user correct it.
    // An open segment can only be closed, so only the exit field is shown then.
    if (v.open) {
      // On today's open segment the honest suggestion is the clock, not the
      // official end - the user is closing it now, not at the end of seder.
      var closeAt = c.def.end;
      var openIn = segs.length ? Calc.toMinutes(segs[segs.length - 1].inT) : null;
      if (c.dayKey === Hebcal.todayKey() && openIn != null && nowMinutes() > openIn) {
        closeAt = nowHHMM();
      }
      html += '<div class="ev-row" style="margin-top:12px">' +
        '<span class="ev-kind is-out">יציאה ב־</span>' +
        '<input type="time" id="new-out" value="' + esc(closeAt) + '">' +
        '<button class="btn is-small is-primary" type="button" id="close-seg">סגירת המקטע</button>' +
        '</div>';
    } else if (segs.length && !state.panel.addOpen) {
      // Once an arrival and an exit are recorded, an empty row under them read
      // as something still to fill in. A second segment is only for leaving
      // mid-seder and coming back, so it waits behind a button - and once the
      // last exit is at or past the end of the seder there is nothing left to
      // come back to, so not even the button is offered.
      var lastOut = Calc.toMinutes(segs[segs.length - 1].outT);
      for (var so = 0; so < segs.length; so++) {
        lastOut = Math.max(lastOut, Calc.toMinutes(segs[so].outT));
      }
      if (lastOut < Calc.toMinutes(c.def.end)) {
        html += '<div class="row-actions" style="margin-top:12px">' +
          '<button class="btn is-small" type="button" id="show-add-seg">כניסה נוספת</button>' +
          '</div>';
      }
    } else {
      var suggestIn = c.def.start;
      if (events.length) suggestIn = events[events.length - 1].t;
      // Never propose an exit that precedes the entry - that happens once a
      // record already runs past the official end. Blank is honest there.
      var suggestOut = c.def.end;
      if (Calc.toMinutes(suggestOut) <= Calc.toMinutes(suggestIn)) suggestOut = '';
      // Today, before the seder has ended, the user has not left yet: an exit
      // prefilled with the official end would be saved as if they had.
      if (c.dayKey === Hebcal.todayKey() && nowMinutes() < Calc.toMinutes(c.def.end)) suggestOut = '';
      html += '<div class="ev-row" style="margin-top:12px">' +
        '<span class="ev-kind">כניסה ב־</span>' +
        '<input type="time" id="new-in" value="' + esc(suggestIn) + '">' +
        '<span class="ev-kind is-out">יציאה ב־</span>' +
        '<input type="time" id="new-out" value="' + esc(suggestOut) + '">' +
        '<button class="btn is-small is-primary" type="button" id="add-seg">שמירה</button>' +
        '</div>' +
        (c.dayKey === Hebcal.todayKey()
          ? '<div class="hint">אפשר להשאיר את שעת היציאה ריקה אם עדיין לא יצאת.</div>'
          : '<div class="hint">ביום שעבר צריך גם שעת יציאה; כניסה בלי יציאה נסגרת מאליה בשעת סיום הסדר.</div>');
    }
    if (v.errors.length) {
      html += '<div class="warn">' + esc(v.errors.join(' · ')) + '</div>';
    }
    html += '</div>';

    // --- absence, kept next to the records it overrides
    // There is deliberately no "the seder was cancelled" state: a seder is a
    // standing obligation, so the only fact to record is that the user was not
    // there. Why - a chasunah, illness, a bein hazmanim day the calendar does
    // not know about - is a sentence, and it belongs in the note below.
    html += '<div class="card"><h3 class="card-title">חיסור</h3>' +
      '<div class="row-actions" style="justify-content:center">' +
      '<button class="btn is-small' + (c.rec && c.rec.absent ? ' is-primary' : '') + '" type="button" id="toggle-absent">' +
        (c.rec && c.rec.absent ? 'ביטול סימון חיסור' : 'סימון חיסור') + '</button>' +
      '</div>' +
      '<div class="hint">סימון שלא היית בסדר הזה. את הסיבה אפשר לכתוב בהערה שלמטה.</div>' +
      (c.rec && c.rec.absent && events.length
        ? '<div class="warn">היום מסומן כחיסור, ולכן הרישומים שלמעלה אינם נכללים בחישוב.</div>'
        : '') +
      '</div>';

    // --- computed values
    // Nothing on an absence reaches a total: Calc.summarize stops at the status
    // and never opens the evaluation, so a lateness or four hours of study
    // printed here would be a number no other screen in the plugin holds - and
    // it stood two centimetres under the line saying the records are not
    // counted. The records themselves stay above, where they belong; what goes
    // is only the arithmetic that was never counted.
    html += '<div class="card"><h3 class="card-title">חישוב</h3>';
    if (c.status === 'absent') {
      html += '<div class="muted">אין חישוב ליום המסומן כחיסור.</div>';
    } else {
      html += '<dl class="kv">' +
        row('איחור', v.isLate ? (Calc.formatDeficit(v.lateMinutes) + (v.gradeName ? ' · ' + v.gradeName : '')) : ('אין' + (v.gradeName ? ' · ' + v.gradeName : ''))) +
        row('יציאה מוקדמת', v.earlyLeaveMinutes ? Calc.formatDeficit(v.earlyLeaveMinutes) : 'אין') +
        row('זמן מחוץ לסדר', v.outsideMinutes ? Calc.formatDeficit(v.outsideMinutes) : 'אין') +
        (v.shortExitMinutes ? row('יציאות קצרות (לא נספרו)', Calc.formatHM(v.shortExitMinutes)) : '') +
        row('זמן לימוד', Calc.formatHM(v.studyMinutes)) +
        '</dl>';
    }
    html += '</div>';

    // --- note
    html += '<div class="card"><h3 class="card-title">הערה</h3>' +
      '<textarea id="seder-note" rows="2" placeholder="הערה לסדר זה">' +
      esc((c.rec && c.rec.note) || '') + '</textarea>' +
      '<div class="row-actions" style="margin-top:10px">' +
      '<button class="btn is-small" type="button" id="save-note">שמירת הערה</button>' +
      '</div></div>';

    $('panel-body').innerHTML = html;
    var storedNote = (c.rec && c.rec.note) || '';
    var box = $('seder-note');
    if (box) {
      // The box says whose it is and what it showed when it was drawn, so that
      // closing asks the box what changed - not the cache, which is empty for a
      // moment whenever a month is re-read, and read as "no note" then.
      box.dataset.key = key;
      box.dataset.orig = storedNote;
      if (draft != null && draft !== storedNote) {
        box.value = draft;
        if (noteFocused) box.focus();
      }
    }
  }

  function panelKey(p) { return p.dayKey + '|' + p.sederId; }

  function row(k, v) {
    return '<dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd>';
  }

  async function openPanel(dayKey, sederId) {
    // Should a panel be opened over another one - a chip behind the dark area
    // reached from the keyboard - what was typed in the one being left is
    // kept, as closing it would keep it.
    var prev = state.panel, prevBox = $('seder-note');
    try {
      if (prev) await keepTypedNote(prev, prevBox);
      // The month is in memory almost always. Not for the moment it is being
      // re-read (the tick, a write), and a panel drawn then showed the seder
      // empty - and a note typed into that empty box replaced one never seen.
      await Model.loadMonth(dayKey.slice(0, 7));
    } finally {
      state.panel = { dayKey: dayKey, sederId: sederId };
      // Drawn from nothing: whatever the last panel left in the page is not
      // this seder's.
      $('panel-body').innerHTML = '';
      $('scrim').classList.remove('is-hidden');
      renderPanel();
      // Keyboard users land inside the panel, not on the page behind it.
      var close = $('panel-close');
      if (close && close.focus) close.focus();
    }
  }
  /**
   * Close the panel, keeping a note that was typed and not saved. What is in
   * the box is what the user meant, and losing it to a click on the dark area
   * was the easiest way to lose work here.
   */
  async function closePanel() {
    var p = state.panel;
    var box = $('seder-note');
    state.panel = null;
    $('scrim').classList.add('is-hidden');
    await keepTypedNote(p, box);
  }

  /**
   * Write a panel's note box if something was typed in it. Asked of the box
   * itself - whose seder it is, and what it showed when it was drawn - so a
   * box that belongs to another seder, or one nobody typed in, writes nothing.
   */
  async function keepTypedNote(p, box) {
    if (!p || !box || box.dataset.key !== panelKey(p)) return;
    var typed = box.value;
    if (typed === (box.dataset.orig || '')) return;
    await Model.updateSeder(p.dayKey, p.sederId, function (s) { s.note = typed; });
    await toast('ההערה נשמרה', 'success');
    if (state.view === 'month') await renderMonth();
  }

  /** Flat event list -> segment pairs. A trailing entry has outT null. */
  function segmentsOf(events) {
    var segs = [];
    for (var i = 0; i < events.length; i += 2) {
      var o = events[i + 1];
      segs.push({ inT: events[i].t, outT: o ? o.t : null, outAuto: !!(o && o.auto) });
    }
    return segs;
  }

  /** Segment pairs -> flat event list, ordered by start time. */
  function eventsOf(segs) {
    var sorted = segs.slice().sort(function (a, b) {
      return Calc.toMinutes(a.inT) - Calc.toMinutes(b.inT);
    });
    var out = [];
    sorted.forEach(function (s) {
      out.push({ k: 'in', t: s.inT });
      if (s.outT) {
        var ev = { k: 'out', t: s.outT };
        // The "closed automatically" mark survives untouched rows and is dropped
        // the moment the user types their own exit time.
        if (s.outAuto) ev.auto = true;
        out.push(ev);
      }
    });
    return out;
  }

  /** Write a segment list back, refusing anything that would be inconsistent. */
  async function saveSegments(segs) {
    var next = eventsOf(segs);
    var errs = Calc.validateEvents(next);
    if (errs.length) {
      await toast(errs[0], 'error');
      renderPanel();
      return false;
    }
    await mutateEvents(function (evts) {
      evts.length = 0;
      next.forEach(function (e) { evts.push(e); });
    });
    return true;
  }

  /**
   * Insert a segment, keeping the day ordered however the user enters it.
   *
   * Someone filling in a past day remembers the afternoon before the morning
   * as often as not, so segments are re-sorted by start time rather than
   * appended blindly. Sorting also makes an overlap show up as a decreasing
   * pair, which validateEvents already rejects - so two overlapping study
   * blocks are refused instead of silently double-counting.
   */
  async function addSegment(inT, outT) {
    var p = state.panel;
    var rec = Model.sederRecord(p.dayKey, p.sederId);
    var existing = (rec && rec.events) || [];

    // Rebuilt through the shared segment shape so that adding a row keeps the
    // "closed automatically" mark on the rows it did not touch; spelling the
    // pairs out here used to drop it and pass off the plugin's exit as the
    // user's own.
    var segs = segmentsOf(existing);
    segs.push({ inT: inT, outT: outT || null, outAuto: false });
    var next = eventsOf(segs);

    var errs = Calc.validateEvents(next);
    if (errs.length) {
      await toast(errs[0], 'error');
      return false;
    }
    // Saved: the extra row folds back behind its button.
    p.addOpen = false;
    await mutateEvents(function (evts) { evts.length = 0; next.forEach(function (e) { evts.push(e); }); });
    return true;
  }

  async function mutateEvents(fn) {
    var p = state.panel;
    try {
      await Model.updateSeder(p.dayKey, p.sederId, function (s) {
        s.events = s.events || [];
        fn(s.events, s);
      });
    } catch (err) {
      // Nothing landed. Redraw from what is stored, then let the error surface.
      try { await Model.loadMonth(p.dayKey.slice(0, 7)); } catch (e2) { /* surfaced by the caller */ }
      if (state.panel) renderPanel();
      if (state.view === 'month') await renderMonth();
      throw err;
    }
    // The month first, the panel after it. Drawing the month runs the automatic
    // close over the day, and a panel drawn before that showed an open segment
    // the plugin had just closed - its "סגירת המקטע" then wrote a second exit
    // over the first.
    if (state.view === 'month') await renderMonth();
    else await Model.autoClose([p.dayKey], Hebcal.todayKey(), nowMinutes());
    if (state.panel) renderPanel();
  }

  // ========================================================== report view
  function summarizeMonth() {
    var entries = monthEntries();
    var out = { entries: entries, bySeder: {}, segments: {}, all: null };
    var sums = [];
    for (var s = 0; s < entries.ids.length; s++) {
      var id = entries.ids[s];
      // No bands handed over: every other total is the same either way, and the
      // grade counts are built per period below, where each one can be printed
      // against the list it was actually graded by.
      var sum = Calc.summarize(entries.bySeder[id], null);
      out.bySeder[id] = sum;
      out.segments[id] = gradeSegments(entries, id);
      sums.push(sum);
    }
    out.all = totalOf(sums);
    return out;
  }

  /** Every seder's totals rolled into one, however many sedarim there are. */
  function totalOf(sums) {
    var all = {};
    for (var i = 0; i < sums.length; i++) all = Calc.addSummaries(all, sums[i]);
    return all;
  }

  /**
   * The month cut into runs of days that share one list of lateness bands.
   *
   * `gradeIndex` is an index into the bands of the day it was computed for, and
   * the bands are versioned with the rest of the schedule - an entry anchored
   * to the first of a Hebrew month starts in the middle of a Gregorian one - so
   * one displayed month can hold days graded against two different lists.
   * Summing those counts and printing them against either list puts a count
   * under a label that does not describe it: the same 45 minutes reported as
   * "21+" for one day and as "11-20" for the next. Grouping first is what keeps
   * every count and its label talking about the same thing, and it keeps the
   * numbers rather than withholding them in the one month they explain most.
   */
  function gradeSegments(entries, sederId) {
    var cells = entries.bySeder[sederId], keys = entries.keys;
    var segs = [];
    var i;
    for (i = 0; i < keys.length; i++) {
      // The very bands the day was graded against, off the cell that was graded
      // by them - not looked up a second time and hoped to be the same one.
      var grades = cells[i].def.grades;
      var sig = gradesSignature(grades);
      var seg = segs.length ? segs[segs.length - 1] : null;
      // Compared by what the bands say, not by which object holds them: editing
      // the hours mid-month clones the whole schedule entry, bands and all, and
      // two identical lists are one configuration however many copies exist.
      if (!seg || seg.sig !== sig) {
        seg = { from: keys[i], to: keys[i], sig: sig, grades: grades, cells: [] };
        segs.push(seg);
      }
      seg.to = keys[i];
      seg.cells.push(cells[i]);
    }
    for (i = 0; i < segs.length; i++) {
      segs[i].counts = Calc.summarize(segs[i].cells, segs[i].grades).gradeCounts;
    }
    return segs;
  }

  function gradesSignature(grades) {
    var norm = [];
    for (var i = 0; i < (grades || []).length; i++) {
      norm.push([grades[i].name || '',
                 grades[i].maxMinutes == null ? null : grades[i].maxMinutes,
                 !!grades[i].isLate]);
    }
    return JSON.stringify(norm);
  }

  /** The stretch of days a grade period covers, in words. */
  function periodLabel(seg) {
    var from = dayLabels(seg.from).full, to = dayLabels(seg.to).full;
    return seg.from === seg.to ? from : from + ' – ' + to;
  }

  function summaryCard(title, sum, segments) {
    var html = '<div class="card"><h3 class="card-title">' + esc(title) + '</h3><dl class="kv">';
    if (catOn('lateCount')) html += row('מספר איחורים', sum.lateCount);
    if (catOn('lateMinutes')) html += row('סך איחורים', Calc.formatDeficit(sum.lateMinutes));
    if (catOn('earlyLeaveMinutes')) html += row('סך יציאה מוקדמת', Calc.formatDeficit(sum.earlyLeaveMinutes));
    if (catOn('outsideMinutes')) html += row('זמן מחוץ לסדר', Calc.formatDeficit(sum.outsideMinutes));
    if (catOn('shortExitMinutes')) html += row('יציאות קצרות (נסלחו)', Calc.formatHM(sum.shortExitMinutes));
    if (catOn('studyMinutes')) html += row('סך זמן לימוד', Calc.formatHM(sum.studyMinutes));
    if (catOn('absent')) html += row('מספר חיסורים', sum.absent);
    if (catOn('missing')) html += row('רישומים חסרים', sum.missing);
    if (catOn('noSeder')) html += row('ימים ללא סדר', sum.noSeder);
    if (catOn('noOverlap')) html += row('רישומים מחוץ לשעות הסדר', sum.noOverlap);
    html += row('סדרים שנרשמו', sum.recorded + ' מתוך ' + sum.days);
    html += '</dl>';

    if (catOn('gradeCounts') && segments && segments.length) {
      // A month graded by one list of bands - which is nearly every month - gets
      // exactly the table it always got. Only a month the bands changed inside
      // is split, and then each table says which days it speaks for.
      var many = segments.length > 1;
      if (many) {
        html += '<div class="card-sub" style="margin-top:10px">דרגות האיחור השתנו במהלך החודש, ' +
          'ולכן כל תקופה מוצגת לפי הדרגות שנהגו בה.</div>';
      }
      for (var i = 0; i < segments.length; i++) html += gradeTable(segments[i], many);
    }
    return html + '</div>';
  }

  function gradeTable(seg, withPeriod) {
    var grades = seg.grades;
    var html = '';
    if (withPeriod) {
      // The two dates are isolated one by one rather than as a pair: in Hebrew
      // they are words, and forcing the whole phrase left-to-right would swap
      // which end of the range comes first.
      html += '<div class="sub-label">הדרגות שנהגו ' +
        (seg.from === seg.to
          ? 'ב־<span class="ltr">' + esc(dayLabels(seg.from).full) + '</span>'
          : 'מ־<span class="ltr">' + esc(dayLabels(seg.from).full) + '</span>' +
            ' עד <span class="ltr">' + esc(dayLabels(seg.to).full) + '</span>') +
        '</div>';
    }
    html += '<table class="tbl" style="margin-top:10px"><thead><tr><th>דרגת איחור</th><th>טווח</th><th>פעמים</th></tr></thead><tbody>';
    for (var i = 0; i < grades.length; i++) {
      var g = grades[i];
      var range = (i === 0 ? '0' : ((grades[i - 1].maxMinutes + 1))) +
                  (g.maxMinutes == null ? '+' : '–' + g.maxMinutes);
      html += '<tr><td>' + esc(g.name || ('דרגה ' + (i + 1))) + '</td>' +
              '<td class="muted"><span class="ltr">' + esc(range) + '</span> דק׳</td>' +
              '<td class="num">' + seg.counts[i] + '</td></tr>';
    }
    return html + '</tbody></table>';
  }

  function matchesFilter(c) {
    switch (state.filter) {
      case 'late': return c.evaluation.isLate;
      case 'early': return c.evaluation.earlyLeaveMinutes > 0;
      case 'outside': return c.evaluation.outsideMinutes > 0;
      case 'missing': return c.status === 'missing';
      case 'absent': return c.status === 'absent';
      default: return c.status === 'recorded' || c.status === 'active' ||
                      c.status === 'missing' || c.status === 'absent';
    }
  }

  function detailRows() {
    var e = monthEntries();
    var rows = [];
    for (var i = 0; i < e.keys.length; i++) {
      var cells = dayCells(e, i);
      for (var s = 0; s < cells.length; s++) {
        var c = cells[s];
        if (c.status === 'noSeder' || c.status === 'future' || c.status === 'untracked') continue;
        if (!matchesFilter(c)) continue;
        rows.push(c);
      }
    }
    return rows;
  }

  async function renderReport() {
    await ensureMonthLoaded();
    var label = (window.SDX && SDX.rangeLabel && SDX.rangeLabel()) || Hebcal.monthLabel(kind(), state.ptr.year, state.ptr.month);
    $('r-month-label').textContent = label;
    $('r-print-title').textContent = 'שמירת סדרים · סיכום ' + label;
    var s = summarizeMonth();
    var html = '<div class="cards-row">';
    var rIds = s.entries.ids;
    for (var si = 0; si < rIds.length; si++) {
      catSeder = rIds[si];
      html += summaryCard(S().sedarim[rIds[si]].label, s.bySeder[rIds[si]], s.segments[rIds[si]]);
      catSeder = null;
    }
    // Bands are defined per seder and are not comparable across them, so the
    // combined card carries no grade breakdown - Calc.addSummaries says so too.
    html += summaryCard('סיכום כולל', s.all, null) + '</div>';

    html += '<div class="card"><h3 class="card-title">פירוט</h3>' +
      '<div class="field-row"><label>סינון</label><select id="filter-sel">' +
      opt('all', 'הכל') + opt('late', 'רק ימים עם איחור') +
      opt('early', 'רק יציאה מוקדמת') + opt('outside', 'רק יציאה באמצע') +
      opt('missing', 'רק רישום חסר') + opt('absent', 'רק חיסורים') + '</select></div>';

    var rows = detailRows();
    if (!rows.length) {
      html += '<div class="empty">אין רשומות מתאימות</div>';
    } else {
      html += '<div class="tbl-wrap"><table class="tbl"><thead><tr>' +
        '<th>תאריך</th><th>סדר</th><th>נוכחות</th>' +
        '<th>איחור</th><th>מוקדם</th><th>בחוץ</th><th>לימוד</th></tr></thead><tbody>';
      for (var i = 0; i < rows.length; i++) {
        var c = rows[i], v = c.evaluation, l = dayLabels(c.dayKey);
        // An absence contributes nothing to the cards above it, so its record's
        // numbers are not printed beside them either. This table has no status
        // column, so the word goes next to the seder's name - otherwise the row
        // would be blank with nothing saying why.
        var counted = c.status !== 'absent';
        html += '<tr><td>' + esc(l.main) + ' <span class="muted">' + esc(l.sub) + '</span></td>' +
          '<td>' + esc(c.def.label) +
            (counted ? '' : ' <span class="muted">· ' + esc(statusText(c)) + '</span>') + '</td>' +
          '<td><span class="ltr">' + esc(presenceText(v)) + '</span></td>' +
          '<td class="num ltr">' + (counted && v.lateMinutes ? Calc.formatDeficit(v.lateMinutes) : '') + '</td>' +
          '<td class="num ltr">' + (counted && v.earlyLeaveMinutes ? Calc.formatDeficit(v.earlyLeaveMinutes) : '') + '</td>' +
          '<td class="num ltr">' + (counted && v.outsideMinutes ? Calc.formatDeficit(v.outsideMinutes) : '') + '</td>' +
          '<td class="num">' + esc(counted && v.hasRecord ? Calc.formatHM(v.studyMinutes) : '—') + '</td></tr>';
      }
      html += '</tbody></table></div>';
    }
    html += '</div>';
    $('report-body').innerHTML = html;
    var sel = $('filter-sel');
    if (sel) {
      sel.value = state.filter;
      sel.addEventListener('change', function () { state.filter = sel.value; renderReport(); });
    }
  }

  function opt(v, label) { return '<option value="' + esc(v) + '">' + esc(label) + '</option>'; }

  // ========================================================= settings view
  async function renderSettings() {
    var s = S();
    var stats = await Model.dataStats();
    var undoAt = await Model.hasUndo();
    var sched = rules();
    // Cards in a grid row share a height, so a row only looks right when the
    // cards in it carry comparable weight. The previous split had a card with a
    // single dropdown standing beside a ten-row form, and the stretch turned
    // that into an empty box the size of a page. So the content is regrouped
    // rather than the grid loosened: display settings join the summary
    // categories, the timetable splits from the per-day exceptions, and the two
    // grade tables - identical by construction - sit together with the holiday
    // ranges, which run to about the same depth.
    var html = '<div class="settings-grid">';

    // -- the timetable, full width -----------------------------------------
    // One row per seder rather than three, and the full width of the page to
    // put it in. Stacked, four sedarim filled twelve rows and the day boxes sat
    // under the hours they belong beside; as a table every seder is one line
    // and the columns say once what each field is.
    var ids = editIds();
    html += '<div class="settings-pair">' +
      '<div class="card"><h3 class="card-title">ימי הסדרים ושעותיהם</h3>' +
      '<div class="card-sub">כל סדר וימיו. יום שאין בו אף סדר הוא יום ללא לימוד.</div>' +
      '<div class="tbl-wrap"><table class="tbl hours-tbl"><thead><tr>' +
      '<th>סדר</th><th>שעות</th><th>מתקיים בימים</th>' +
      (ids.length > 1 ? '<th></th>' : '') +
      '</tr></thead><tbody>';
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      html += '<tr>' +
        '<td><input type="text" class="hg-name-input" data-sname="' + esc(id) + '" value="' +
          esc(s.sedarim[id].label) + '" maxlength="20"></td>' +
        '<td class="hg-hours"><input type="time" data-d="' + id + '.start" value="' +
          esc(shownVal('sched', id + '.start', sched[id].start)) + '">' +
          '<span class="hg-sep">עד</span>' +
          '<input type="time" data-d="' + id + '.end" value="' +
          esc(shownVal('sched', id + '.end', sched[id].end)) + '">' +
          '<div class="hint is-pending-note is-hidden" id="hours-pending-' + id + '"></div></td>' +
        '<td class="hg-days">' + sederDayBoxes(sched, id) + '</td>' +
        (ids.length > 1 ? '<td><button class="icon-btn is-small" type="button" data-sdel="' + esc(id) +
          '" title="הסרת הסדר מהתאריך שנבחר ואילך">✕</button></td>' : '') +
        '</tr>';
    }
    html += '</tbody></table></div>' + pendingBar('sched');
    // Adding is a link rather than a button: it is the rarest action on the
    // card and must not compete with the hours for attention.
    if (ids.length < Model.MAX_SEDARIM) {
      html += '<div class="row-center"><button class="link-btn" type="button" id="add-seder">הוספת סדר</button></div>';
    }
    html += '<div class="hint">הסרת סדר (✕) שואלת מאיזה יום היא חלה. מאותו יום הסדר ורישומיו יורדים מהלוח; ' +
      'הימים שלפניו ממשיכים להציג אותו על כל מה שנרשם בו.</div>' +
      '</div>';

    html += '<div class="card"><h3 class="card-title">שעות שונות ליום מסוים</h3>' +
      '<div class="card-sub">ערב שבת לרוב קצר יותר. יום שאין לו שעות משלו נוהג לפי השעות הרגילות.</div>' +
      byDayBlock(sched, sched.weekDays) + '</div></div>';

    // One grades card however many sedarim there are. A card per seder was fine
    // at two and unreadable at four, and the bands are the one setting people
    // almost never differ on between sedarim - so the others sit behind a
    // picker rather than each taking a screenful.
    html += gradesCard(gradesFor(ids));

    html += periodsCard();

    html += '<div class="card"><h3 class="card-title">תצוגה וסיכום</h3>' +
      '<div class="form-grid">' +
        '<label for="set-calendar">לוח שנה</label>' +
        '<select id="set-calendar">' + opt('hebrew', 'עברי') + opt('gregorian', 'לועזי') + '</select>' +
      '</div>' +
      '<div class="sub-label">תזכורת הגעה</div>' +
      '<div class="check-grid is-wide">' +
        '<label><input type="checkbox" id="set-reminder"' + (s.reminder.enabled ? ' checked' : '') +
        '><span>להזכיר בתוך אוצריא כשסדר התחיל וטרם נרשמה הגעה</span></label>' +
      '</div>' +
      '<div class="hint">התזכורת מופיעה כשהסדר כבר התחיל וטרם נרשם בו דבר, ופעם נוספת בפעולה הראשונה באוצריא אחריה, למקרה שאוצריא הייתה אז ממוזערת או מוסתרת. ' +
      'היא נשענת על ההרשאה "הרצה ברקע" של התוסף באוצריא.</div>' +
      // Read off what the host granted at boot, so the reason there is no
      // reminder is on the screen that promises one.
      (state.permissions && state.permissions.indexOf('app.run_on_startup') < 0
        ? '<div class="warn">ההרשאה "הרצה ברקע" כבויה כרגע, ולכן התזכורת לא תופיע. להדלקה: תוספים ← שמירת סדרים ← הרשאות.</div>'
        : '') +
      '<div class="sub-label">תחילת המעקב</div>' +
      '<div class="hint">ימים שלפני התאריך הזה אינם נספרים כרישומים חסרים.</div>' +
      '<div class="date-row">' + datePicker('set-tracking', s.trackingFrom || '') + '</div>' +
      '<div class="sub-label">מה יופיע בסיכום החודשי</div>' +
      '<div class="check-grid is-wide">' + categoryBoxes() + '</div></div>';

    // -- row 3 --------------------------------------------------------------
    html += '<div class="card"><h3 class="card-title">נתונים, גיבוי ושחזור</h3>' +
      '<div class="card-sub">הגיבוי כולל את כל הרישומים, ההגדרות, הדרגות והימים ללא סדר.</div>' +
      '<dl class="kv">' +
      row('חודשים שמורים', stats.months == null ? '—' : stats.months) +
      row('גיבוי אחרון', stats.lastBackupAt ? shortDate(stats.lastBackupAt) : 'טרם נעשה') +
      '</dl>' +
      '<div class="row-actions" style="margin-top:10px">' +
      '<button class="btn" type="button" id="do-backup">הורדת גיבוי</button>' +
      '<button class="btn" type="button" id="do-restore">שחזור מקובץ</button>' +
      (undoAt ? '<button class="btn is-danger" type="button" id="undo-restore">ביטול השחזור האחרון</button>' : '') +
      '</div>' +
      (undoAt ? '<div class="hint">אפשר לחזור למצב שהיה לפני השחזור מ־' + esc(shortDate(undoAt)) + '.</div>' : '') +
      '<div class="hint">הנתונים נשמרים אצל אוצריא לפי מזהה התוסף ולא לפי הגרסה, ולכן ' +
      'התקנת גרסה חדשה על גבי הקיימת שומרת על הרישומים וההגדרות. הסרת התוסף כן מוחקת אותם — ' +
      'לפני הסרה כדאי להוריד גיבוי.</div>' +
      '</div>';

    html += '</div>';
    $('settings-body').innerHTML = html;
    $('set-calendar').value = s.calendarKind;
    // Held edits are already in the fields, drawn there by shownVal(); the note
    // under a pair that reads backwards is written once the markup has landed.
    refreshHoursNotes();
    if (window.KL && KL.injectFlex) KL.injectFlex();   // אברך 0.0.3: הסדרים הגמישים — כאן, בהגדרות הסדרים
  }


  /**
   * The days one seder actually runs on, beside its hours.
   *
   * Until this row existed the only way to say "this seder is a Friday seder"
   * was buried in the per-weekday hours card, and nothing on this screen said
   * so. What people did instead was name the seder after its day - and then
   * every study day showed every seder, so a month of Sundays reported a
   * missing 'יום שישי' seder that was never supposed to happen. The setting was
   * always there; it just was not where anyone looks.
   *
   * All seven days, because this is now the only place the week is said. There
   * used to be a row of study days above the table and these boxes chose from
   * within it - two settings for one question, and the top row could switch off
   * a day the seder below still claimed to run on. A day nobody ticks anywhere
   * is simply a day without seder.
   */
  function sederDayBoxes(sched, sederId) {
    var html = '';
    for (var w = 0; w < 7; w++) {
      html += '<label class="day-box" title="' + esc(DOW[w]) + '">' +
        '<input type="checkbox" class="tick" data-sday="' + esc(sederId) + '" data-sdayw="' + w + '"' +
        (shownVal('sched', 'day:' + sederId + ':' + w,
                  Model.sederRunsOn(sched, sederId, w)) ? ' checked' : '') + '><span>' +
        esc(DOW_SHORT[w]) + '</span></label>';
    }
    return html;
  }

  /**
   * Per-weekday hours. Erev Shabbos usually runs a shorter seder, and before
   * this the week had one timetable, so a Friday was judged as if it ran to the
   * usual hour and every Friday looked like an early departure.
   */
  /** Does this weekday carry hours of its own, as opposed to only a seder list? */
  function dayHasHours(sched, w) {
    var o = sched.byDay && sched.byDay[String(w)];
    if (!o) return false;
    var ids = Model.sederIds();
    for (var i = 0; i < ids.length; i++) {
      if (o[ids[i]] && o[ids[i]].start && o[ids[i]].end) return true;
    }
    return false;
  }

  function byDayBlock(sched, weekDays) {
    var html = '<div class="sub-label">שעות שונות ליום מסוים</div>';
    // Only days that really carry different hours. Switching a seder off for a
    // weekday is stored as an exception too, so this table used to list a row
    // for every such day - under a heading about hours, saying nothing about
    // hours, and repeating what the tick boxes in the timetable already say.
    var days = Object.keys(sched.byDay || {}).filter(function (w) {
      return dayHasHours(sched, w);
    }).sort();
    if (!days.length) {
      html += '<div class="muted" style="font-size:0.85em">כל הימים לפי השעות שלמעלה.</div>';
    } else {
      html += '<table class="tbl"><tbody>';
      for (var i = 0; i < days.length; i++) {
        var o = sched.byDay[days[i]];
        var parts = [];
        var run = editIds();
        for (var j = 0; j < run.length; j++) {
          var sid = run[j];
          if (o[sid] && o[sid].start && o[sid].end) {
            parts.push(esc(S().sedarim[sid].label) + ' <span class="ltr">' +
              esc(o[sid].start) + '–' + esc(o[sid].end) + '</span>');
          }
        }
        html += '<tr><td>' + esc(DOW[+days[i]]) + '</td>' +
          '<td>' + (parts.join('<br>') || '<span class="muted">—</span>') + '</td>' +
          '<td><button class="btn is-small is-danger" type="button" data-byday-del="' + esc(days[i]) + '">מחיקה</button></td></tr>';
      }
      html += '</tbody></table>';
    }
    html += '<div class="form-grid" style="margin-top:8px">' +
      '<label for="bd-day">יום</label><select id="bd-day">';
    // Every study day stays listed, including one that already has hours -
    // hiding it read as "the day I just added never arrived". Choosing a day
    // that is already in the table above simply replaces its hours.
    for (var w = 0; w < 7; w++) {
      if (weekDays.indexOf(w) < 0) continue;
      html += '<option value="' + w + '">' + esc(DOW[w]) +
        (dayHasHours(sched, w) ? ' (מוגדר)' : '') + '</option>';
    }
    html += '</select>';
    var run2 = editIds();
    for (var k = 0; k < run2.length; k++) {
      var id2 = run2[k];
      // Hours only. Which sedarim run on a day is the timetable's question and
      // is answered there, in one place, by the boxes on the seder's own row.
      html += '<label>' + esc(S().sedarim[id2].label) + '</label>' +
        '<span class="hg-num"><input type="time" id="bd-' + id2 + '-start" value="' + esc(sched[id2].start) + '">' +
        '<span class="hg-sep">עד</span>' +
        '<input type="time" id="bd-' + id2 + '-end" value="' + esc(sched[id2].end) + '"></span>';
    }
    return html + '</div><button class="btn is-small" type="button" id="bd-add">הוספת יום</button>';
  }

  /** An ISO timestamp shown as a local date - the stored value is UTC. */
  function shortDate(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear();
  }

  function categoryBoxes() {
    var labels = {
      gradeCounts: 'טבלת דרגות איחור', lateCount: 'מספר איחורים', lateMinutes: 'סך איחורים',
      earlyLeaveMinutes: 'יציאה מוקדמת', outsideMinutes: 'זמן מחוץ לסדר',
      shortExitMinutes: 'יציאות קצרות', studyMinutes: 'זמן לימוד',
      absent: 'מספר חיסורים', missing: 'רישומים חסרים', noSeder: 'ימים ללא סדר',
      noOverlap: 'רישומים מחוץ לשעות'
    };
    var html = '';
    for (var k in labels) {
      if (!Object.prototype.hasOwnProperty.call(labels, k)) continue;
      // Ticked through the same question the card asks, so the box and the
      // summary can never disagree about a category nobody has decided on yet.
      html += '<label><input type="checkbox" data-cat="' + esc(k) + '"' +
        (catOn(k) ? ' checked' : '') + '><span>' + esc(labels[k]) + '</span></label>';
    }
    return html;
  }

  /** Which seder's bands the card is showing: the chosen one, or the first. */
  function gradesFor(ids) {
    return ids.indexOf(state.gradesSeder) >= 0 ? state.gradesSeder : ids[0];
  }

  function gradesCard(sederId) {
    var ids = editIds();
    var g = (rules()[sederId] || {}).grades || Model.defaultGrades();
    var picker = '';
    if (ids.length > 1) {
      picker = '<select id="grades-seder" class="title-select">';
      for (var p = 0; p < ids.length; p++) {
        picker += '<option value="' + esc(ids[p]) + '"' + (ids[p] === sederId ? ' selected' : '') +
          '>' + esc(S().sedarim[ids[p]].label) + '</option>';
      }
      picker += '</select>';
    } else {
      picker = esc(S().sedarim[sederId].label);
    }
    var html = '<div class="card"><h3 class="card-title">דרגות איחור · ' + picker + '</h3>' +
      '<div class="card-sub">הדרגה הראשונה היא זמן החסד: איחור בתוכה נרשם כאפס. הדרגה האחרונה פתוחה מלמעלה.</div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>שם</th><th>עד (דק׳)</th><th>נחשב איחור</th><th></th></tr></thead><tbody>';
    for (var i = 0; i < g.length; i++) {
      var last = (i === g.length - 1);
      html += '<tr>' +
        '<td><input type="text" data-g="' + esc(sederId) + '" data-gi="' + i + '" data-gf="name" value="' +
          esc(shownVal('grades', sederId + ':' + i + ':name', g[i].name || '')) + '" style="width:6.5em"></td>' +
        '<td>' + (last ? '<span class="muted">ומעלה</span>' :
          '<input type="number" min="0" max="600" data-g="' + esc(sederId) + '" data-gi="' + i + '" data-gf="maxMinutes" value="' +
          esc(shownVal('grades', sederId + ':' + i + ':maxMinutes', g[i].maxMinutes)) + '" style="width:3.6em">') + '</td>' +
        // The first band is the grace window; it is what "not late" means here,
        // so its box is shown unticked and locked rather than left as a trap.
        '<td><input type="checkbox" class="tick" data-g="' + esc(sederId) + '" data-gi="' + i + '" data-gf="isLate"' +
          (i === 0 ? ' disabled title="הדרגה הראשונה היא זמן החסד"'
            : (shownVal('grades', sederId + ':' + i + ':isLate', g[i].isLate) ? ' checked' : '')) + '></td>' +
        '<td>' + (g.length > 1 ? '<button class="btn is-small is-danger" type="button" data-gdel="' + esc(sederId) + '" data-gi="' + i + '">מחיקה</button>' : '') + '</td>' +
        '</tr>';
    }
    // The short exit sits with the lateness rules: both say how strictly a
    // seder is counted, and neither is part of when it runs.
    var sx = (rules()[sederId] || {}).shortExitMinutes;
    html += '</tbody></table></div>' +
      '<div class="short-exit"><label for="short-exit-' + esc(sederId) + '">יציאה קצרה עד</label>' +
      '<input type="number" id="short-exit-' + esc(sederId) + '" data-gx="' + esc(sederId) + '" min="0" max="120" value="' +
        esc(shownVal('grades', sederId + ':shortExitMinutes', sx)) + '"><span>דק׳</span></div>' +
      '<div class="hint">יציאה באמצע הסדר שאינה ארוכה מזה נסלחת ואינה נספרת.</div>';
    return html + pendingBar('grades') +
      '<button class="btn is-small" type="button" data-gadd="' + esc(sederId) + '" style="margin-top:10px">הוספת דרגה</button>' +
      '</div>';
  }

  /**
   * A date field in the calendar the user actually works in.
   *
   * Typing 'YYYY-MM-DD' meant knowing the Gregorian date of yud-zayin b'Tammuz,
   * which nobody does. In Hebrew mode this is three dropdowns off the same
   * arithmetic the calendar grid uses; in Gregorian mode it is the browser's
   * own date picker. Either way the value read back is a 'YYYY-MM-DD' key.
   */
  function datePicker(id, dayKey) {
    if (kind() !== 'hebrew') {
      return '<input type="date" id="' + esc(id) + '" value="' + esc(dayKey || '') + '">';
    }
    var h = dayKey ? Hebcal.hebrewOf(dayKey) : Hebcal.hebrewOf(Hebcal.todayKey());
    var thisYear = Hebcal.hebrewOf(Hebcal.todayKey()).year;
    // An empty field starts greyed, so it reads as "nothing chosen" rather than
    // as a date that happens to be today's.
    var html = '<span class="date-heb' + (dayKey ? '' : ' is-empty') + '" id="' + esc(id) + '" data-heb="1">';

    html += '<select data-part="d">';
    for (var d = 1; d <= 30; d++) {
      html += '<option value="' + d + '"' + (d === h.day ? ' selected' : '') + '>' +
        esc(Hebcal.gematria(d)) + '</option>';
    }
    html += '</select><select data-part="m">';
    // Month numbering shifts in a leap year, so the list is rebuilt per year
    // by the change handler; this is the initial fill.
    // An empty picker opens on today's month and day, not on Tishrei: the
    // period being typed is almost always this month's or next month's.
    html += hebMonthOptions(dayKey ? h.year : thisYear, h.month);
    html += '</select><select data-part="y">';
    for (var y = thisYear - 2; y <= thisYear + 2; y++) {
      html += '<option value="' + y + '"' + ((dayKey ? h.year : thisYear) === y ? ' selected' : '') + '>' +
        esc(Hebcal.hebrewYearLabel(y)) + '</option>';
    }
    html += '</select>';
    if (!dayKey) html += '<label class="date-none"><input type="checkbox" class="tick" data-part="none" checked><span>ללא תאריך</span></label>';
    return html + '</span>';
  }

  function hebMonthOptions(year, selected) {
    var html = '';
    for (var m = 1; m <= Hebcal.monthsInYear(year); m++) {
      html += '<option value="' + m + '"' + (m === selected ? ' selected' : '') + '>' +
        esc(Hebcal.monthName(year, m)) + '</option>';
    }
    return html;
  }

  /**
   * Rebuild a month dropdown for a different year, in place.
   *
   * A leap year has thirteen months and shifts Nisan onward by one, so the list
   * has to change when the year does. Built as nodes rather than as markup:
   * the month name only ever reaches the page through textContent, which is
   * safe by construction instead of safe by remembering to escape.
   */
  function fillMonthOptions(sel, year) {
    // Kept by name, not by number: a leap year pushes Nisan onward by one, so
    // keeping the number turned Elul into Av the moment the year changed. Adar
    // is the one name that changes with the year - a regular year's Adar and a
    // leap year's Adar II (Purim's month) stand in for each other.
    var keepName = sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].textContent : '';
    function sameMonth(a, b) {
      if (a === b) return true;
      var adar = { 'אדר': 1, 'אדר ב׳': 1 };
      if (adar[a] && adar[b]) return true;
      return a === 'אדר א׳' && b === 'אדר';
    }
    sel.textContent = '';
    var chosen = false;
    for (var m = 1; m <= Hebcal.monthsInYear(year); m++) {
      var o = document.createElement('option');
      o.value = String(m);
      o.textContent = Hebcal.monthName(year, m);
      if (!chosen && sameMonth(keepName, o.textContent)) { o.selected = true; chosen = true; }
      sel.appendChild(o);
    }
  }

  /** Read a picker built by datePicker(); '' when deliberately left empty. */
  function readDate(id) {
    var el = $(id);
    if (!el) return '';
    if (!el.hasAttribute('data-heb')) return el.value || '';
    var none = el.querySelector('[data-part="none"]');
    if (none && none.checked) return '';
    var d = +el.querySelector('[data-part="d"]').value;
    var m = +el.querySelector('[data-part="m"]').value;
    var y = +el.querySelector('[data-part="y"]').value;
    if (d > Hebcal.daysInMonth(y, m)) return null;   // e.g. 30 Kislev in a short year
    return Hebcal.absoluteToKey(Hebcal.hebToAbsolute(y, m, d));
  }

  /** A stored range, written in whichever calendar is on screen. */
  function rangeLabel(r) {
    function one(k) {
      var l = dayLabels(k);
      return kind() === 'hebrew' ? l.main + ' ' + Hebcal.hebrewOf(k).monthName : k;
    }
    return r.from === r.to ? one(r.from) : one(r.from) + ' – ' + one(r.to);
  }

  /** What one period changes, in words. Empty fields say nothing and print nothing. */
  function periodSummary(p) {
    if (p.noSeder) return 'אין סדר כלל';
    var parts = [];
    var ids = Model.sederIds();
    if (Array.isArray(p.sedarim)) {
      parts.push('רק ' + (ids.filter(function (id) { return p.sedarim.indexOf(id) >= 0; })
        .map(function (id) { return esc(S().sedarim[id].label); }).join(', ') || 'ללא סדרים'));
    }
    for (var i = 0; i < ids.length; i++) {
      var h = p.hours && p.hours[ids[i]];
      if (!h) continue;
      parts.push(esc(S().sedarim[ids[i]].label) + ' <span class="ltr">' +
        esc(h.start) + '–' + esc(h.end) + '</span>');
    }
    return parts.length ? parts.join(' · ') : '<span class="muted">ללא שינוי</span>';
  }

  /**
   * Periods: a stretch of dates that runs differently from the timetable.
   *
   * זמן אלול, בין הזמנים, a week of sheva brachos - one card for all of them.
   * It replaces the card that could only ever say "no seder here", which is why
   * a stretch that merely ran at a different hour had to be entered as a change
   * forward plus a second change back that the user had to remember to make.
   *
   * A period may be dated into the past on purpose: correcting a stretch that
   * was recorded under the wrong hours is exactly what it is for.
   */
  function periodsCard() {
    var list = Model.periodList();
    var today = Hebcal.todayKey();
    var past = list.filter(function (p) { return p.to < today; });
    var live = list.filter(function (p) { return p.to >= today; });
    var html = '<div class="card"><h3 class="card-title">תקופות</h3>' +
      '<div class="card-sub">טווח תאריכים שהזמנים בו שונים - זמן אלול, בין הזמנים, ' +
      'שבוע של שמחה. הטווח כולל את שני התאריכים, ואפשר לקבוע גם תאריכים שכבר עברו.</div>';
    html += live.length ? periodRows(live)
                        : '<div class="muted">לא הוגדרו תקופות.</div>';
    // Finished periods fold away rather than being deleted. They are what keeps
    // their own days judged as they were - the hours are worked out from the
    // rules whenever a month is drawn, not stored on the day - so deleting one
    // to tidy the screen would quietly re-judge every day in it.
    if (past.length) {
      html += '<details class="past-periods"><summary>' + past.length +
        (past.length === 1 ? ' תקופה שהסתיימה' : ' תקופות שהסתיימו') + '</summary>' +
        periodRows(past) +
        '<div class="hint">הן כבר לא משפיעות על ימים חדשים, אבל הן אלה ששומרות ' +
        'על הימים שלהן כפי שנשפטו. מחיקה תשנה את החישובים של אותם ימים.</div>' +
        '</details>';
    }
    return html + periodForm() + '</div>';
  }

  function periodRows(list) {
    var html = '<table class="tbl"><tbody>';
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      html += '<tr><td>' + esc(p.label || '—') + '</td>' +
        // Isolated, like every other range in the plugin: two numeric runs
        // either side of a neutral dash get reordered by bidi in RTL text.
        '<td><span class="ltr">' + esc(rangeLabel(p)) + '</span></td>' +
        '<td>' + periodSummary(p) + '</td>' +
        '<td class="sched-act">' +
          '<button class="btn is-small" type="button" data-peredit="' + esc(p.id) + '">עריכה</button> ' +
          '<button class="btn is-small is-danger" type="button" data-perdel="' + esc(p.id) + '">מחיקה</button>' +
        '</td></tr>';
    }
    return html + '</tbody></table>';
  }

  /** The form for adding a period, or for changing one that already exists. */
  function periodForm() {
    var editing = state.editPeriod ? Model.findPeriod(state.editPeriod) : null;
    var ids = editIds();
    var html = '<div class="sub-label" style="margin-top:12px">' +
      (editing ? 'עריכת ' + esc(editing.label || 'התקופה') : 'הוספת תקופה') + '</div>' +
      '<div class="form-grid">' +
        '<label for="per-label">שם</label><input type="text" id="per-label" placeholder="זמן אלול" value="' +
          esc(editing ? (editing.label || '') : '') + '">' +
        // Both dates start empty on a new period. Prefilling "from" with today
        // made the form look like a range already half-entered, and a stray
        // click on הוספה then wrote today off as a day with no seder.
        '<label>מתאריך</label>' + datePicker('per-from', editing ? editing.from : '') +
        '<label>עד תאריך</label>' + datePicker('per-to', editing ? editing.to : '') +
        // Right under the field it explains, in the field's column.
        '<div class="hint grid-note">אם משאירים את "עד תאריך" ריק, הטווח הוא יום אחד.</div>' +
      '</div>' +
      '<label class="check"><input type="checkbox" class="tick" id="per-noseder"' +
        (editing && editing.noSeder ? ' checked' : '') +
        '><span>אין סדר כלל בתקופה הזאת</span></label>' +
      '<div id="per-detail"' + (editing && editing.noSeder ? ' hidden' : '') + '>' +
      '<div class="sub-label">אילו סדרים מתקיימים</div>' +
      '<div class="check-grid is-inline">';
    var only = editing && Array.isArray(editing.sedarim) ? editing.sedarim : null;
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      html += '<label class="check"><input type="checkbox" class="tick" data-persed="' + esc(id) + '"' +
        (!only || only.indexOf(id) >= 0 ? ' checked' : '') + '><span>' +
        esc(S().sedarim[id].label) + '</span></label>';
    }
    html += '</div><div class="sub-label">שעות</div><div class="form-grid">';
    for (var j = 0; j < ids.length; j++) {
      var sid = ids[j];
      var h = (editing && editing.hours && editing.hours[sid]) || {};
      html += '<label>' + esc(S().sedarim[sid].label) + '</label>' +
        '<span class="hg-num"><input type="time" id="per-' + sid + '-start" value="' +
          esc(h.start || '') + '">' +
        '<span class="hg-sep">עד</span>' +
        '<input type="time" id="per-' + sid + '-end" value="' + esc(h.end || '') + '"></span>';
    }
    // Deliberately does not quote the current hours. They are on this same
    // screen, a card away, and repeating them here made a second place showing
    // the same numbers - which promptly went stale the moment the first was
    // edited, because this card is not redrawn by an edit to that one.
    html += '</div><div class="hint">שעה שנשארת ריקה נוהגת לפי ההגדרות הרגילות. ' +
      'אפשר לשנות רק סדר אחד ולהשאיר את השאר כמות שהם.</div></div>';
    if (!editing) {
      return html + '<button class="btn is-small" type="button" id="per-add">הוספה</button>';
    }
    return html +
      '<button class="btn is-small" type="button" id="per-save">שמירה</button> ' +
      '<button class="btn is-small is-ghost" type="button" id="per-cancel">ביטול</button>';
  }

  // ============================================================== exports
  function monthFileLabel() {
    if (window.KL && KL.fileLabel) { var fl = KL.fileLabel(); if (fl) return fl.replace(/[\\/:*?"<>|]/g, '-'); }
    return Hebcal.monthLabel(kind(), state.ptr.year, state.ptr.month).replace(/[\\/:*?"<>|]/g, '-');
  }

  /**
   * The month as it is shown on screen, as a workbook.
   *
   * Deliberately not the same sheet as the report's export: this one mirrors
   * the calendar/table view - one row per day, one column per seder, the hours
   * the user actually sees - so downloading from the month screen produces the
   * page they were looking at rather than a different report.
   */
  async function exportMonthXlsx() {
    var name = await askName();
    if (name === null) return;
    await ensureMonthLoaded();
    var e = monthEntries();
    var head = ['תאריך עברי', 'תאריך לועזי', 'יום'];
    for (var s = 0; s < e.ids.length; s++) {
      var lbl = S().sedarim[e.ids[s]].label;
      head.push(lbl, lbl + ' — פירוט');
    }
    var rows = name ? [[name], head] : [head];

    for (var i = 0; i < e.keys.length; i++) {
      var k = e.keys[i];
      var h = Hebcal.hebrewOf(k);
      var row = [Hebcal.gematria(h.day) + ' ' + h.monthName, k, DOW[Hebcal.weekday(k)]];
      // The same question and the same words as renderTable(), asked through the
      // same two functions: a day whose hours are on screen must not come out of
      // the workbook as "אין סדר".
      if (isBlankOffDay(k)) {
        var text = offDayLabel(k);
        for (var o = 0; o < e.ids.length; o++) row.push(text, '');
      } else {
        // By column, like the table: a day that runs fewer sedarim than the
        // month does still has to fill its cells, or every column after it
        // shifts and the sheet stops meaning anything.
        var onDay = dayIds(k);
        for (var c = 0; c < e.ids.length; c++) {
          if (onDay.indexOf(e.ids[c]) < 0) { row.push('אין סדר', ''); continue; }
          var cd = e.bySeder[e.ids[c]][i], v = cd.evaluation;
          if (cd.status === 'recorded' || cd.status === 'active') {
            var bits = [];
            if (v.lateMinutes) bits.push('איחור ' + Calc.formatDeficit(v.lateMinutes));
            if (v.earlyLeaveMinutes) bits.push('מוקדם ' + Calc.formatDeficit(v.earlyLeaveMinutes));
            if (v.outsideMinutes) bits.push('בחוץ ' + Calc.formatDeficit(v.outsideMinutes));
            // The stretches, not a first-in/last-out range: a cell cannot draw
            // the broken line the screen draws, and a plain "09:00-13:00" here
            // would be the very claim about the day that the screen refuses to
            // make. Spelling them out says the same thing in text.
            row.push(presenceText(v), bits.join(' · '));
          } else {
            row.push(statusText(cd), (cd.rec && cd.rec.note) || '');
          }
        }
      }
      rows.push(row);
    }

    var bytes = Exporter.buildXlsx([{ name: 'לוח החודש', rows: rows }]);
    var ok = Exporter.download('שמירת סדרים - ' + monthFileLabel() + '.xlsx', bytes,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    await toast(ok ? 'הקובץ נשמר בתיקיית ההורדות' : 'לא ניתן היה לשמור את הקובץ',
                ok ? 'success' : 'error');
  }

  async function exportXlsx() {
    var name = await askName();
    if (name === null) return;
    await ensureMonthLoaded();
    var s = summarizeMonth();

    var summary = (name ? [[name]] : []).concat(
      [['סיכום שמירת סדרים'], [Hebcal.monthLabel(kind(), state.ptr.year, state.ptr.month)], []]);
    var head = ['קטגוריה'];
    for (var hi = 0; hi < s.entries.ids.length; hi++) {
      head.push(S().sedarim[s.entries.ids[hi]].label);
    }
    head.push('סיכום כולל');
    summary.push(head);
    // `fmt` renders a minutes total the way the screen does - 'H.MM', with a
    // minus for time taken off the seder - so the sheet matches the app.
    function line(label, key, fmt) {
      var r = [label];
      for (var i = 0; i < s.entries.ids.length; i++) {
        var val = s.bySeder[s.entries.ids[i]][key];
        r.push(fmt ? fmt(val) : val);
      }
      r.push(fmt ? fmt(s.all[key]) : s.all[key]);
      summary.push(r);
    }
    if (catOn('lateCount')) line('מספר איחורים', 'lateCount');
    if (catOn('lateMinutes')) line('סך איחורים (שעות)', 'lateMinutes', Calc.formatDeficit);
    if (catOn('earlyLeaveMinutes')) line('סך יציאה מוקדמת (שעות)', 'earlyLeaveMinutes', Calc.formatDeficit);
    if (catOn('outsideMinutes')) line('זמן מחוץ לסדר (שעות)', 'outsideMinutes', Calc.formatDeficit);
    if (catOn('shortExitMinutes')) line('יציאות קצרות שנסלחו (שעות)', 'shortExitMinutes', Calc.formatHM);
    if (catOn('studyMinutes')) line('זמן לימוד (שעות)', 'studyMinutes', Calc.formatHM);
    if (catOn('absent')) line('מספר חיסורים', 'absent');
    if (catOn('missing')) line('רישומים חסרים', 'missing');
    if (catOn('noSeder')) line('ימים ללא סדר', 'noSeder');
    if (catOn('noOverlap')) line('רישומים מחוץ לשעות הסדר', 'noOverlap');
    line('סדרים שנרשמו', 'recorded');

    if (catOn('gradeCounts')) {
      for (var si = 0; si < s.entries.ids.length; si++) {
        var id = s.entries.ids[si];
        var segs = s.segments[id];
        for (var sg = 0; sg < segs.length; sg++) {
          var seg = segs[sg];
          summary.push([]);
          // The period is named only when the month holds more than one, so an
          // ordinary month's sheet reads exactly as it did.
          summary.push(['דרגות איחור · ' + S().sedarim[id].label +
            (segs.length > 1 ? ' · ' + periodLabel(seg) : ''), 'פעמים']);
          for (var gi = 0; gi < seg.grades.length; gi++) {
            summary.push([seg.grades[gi].name || ('דרגה ' + (gi + 1)), seg.counts[gi]]);
          }
        }
      }
    }

    // 'נוכחות' is added beside the two hour columns rather than replacing them
    // as it does on screen. Those two are honest here - their headers say
    // "first" and "last" rather than drawing a range - and they are the ones a
    // spreadsheet can sort and filter on, which a list of stretches cannot.
    var detail = [['תאריך עברי', 'תאריך לועזי', 'יום', 'סדר', 'כניסה ראשונה', 'יציאה אחרונה', 'נוכחות',
                   'איחור (שעות)', 'דרגה', 'יציאה מוקדמת (שעות)', 'זמן בחוץ (שעות)', 'זמן לימוד (שעות)', 'סטטוס', 'הערה']];
    var e = monthEntries();
    for (var i = 0; i < e.keys.length; i++) {
      var cells = dayCells(e, i);
      for (var sd = 0; sd < cells.length; sd++) {
        var c = cells[sd];
        if (c.status === 'noSeder') continue;
        var h = Hebcal.hebrewOf(c.dayKey);
        var v = c.evaluation;
        // A row whose status column says "חיסור" carried a lateness, a grade and
        // four hours of study that no total in this workbook contains. The hours
        // the user wrote stay - they are the record, not a conclusion drawn from
        // it - and every column that is a conclusion is left empty, exactly as a
        // day with no record is.
        var counted = c.status !== 'absent' && v.hasRecord;
        detail.push([
          Hebcal.gematria(h.day) + ' ' + h.monthName + ' ' + Hebcal.hebrewYearLabel(h.year),
          c.dayKey,
          DOW[Hebcal.weekday(c.dayKey)],
          c.def.label,
          v.firstIn == null ? '' : Calc.toHHMM(v.firstIn),
          v.lastOut == null ? '' : Calc.toHHMM(v.lastOut),
          v.hasRecord ? presenceText(v) : '',
          counted ? Calc.formatDeficit(v.lateMinutes) : '',
          counted ? (v.gradeName || '') : '',
          counted ? Calc.formatDeficit(v.earlyLeaveMinutes) : '',
          counted ? Calc.formatDeficit(v.outsideMinutes) : '',
          counted ? Calc.formatHM(v.studyMinutes) : '',
          statusText(c),
          (c.rec && c.rec.note) || ''
        ]);
      }
    }

    var bytes = Exporter.buildXlsx([
      { name: 'סיכום', rows: summary },
      { name: 'פירוט', rows: detail }
    ]);
    var ok = Exporter.download('שמירת סדרים - ' + monthFileLabel() + '.xlsx', bytes,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    await toast(ok ? 'קובץ ה-Excel נשמר בתיקיית ההורדות' : 'לא ניתן היה לשמור את הקובץ',
                ok ? 'success' : 'error');
  }

  /**
   * "מעוניין להזין את שמך?" - asked on the way to a download or a print, so
   * the sheet that leaves the plugin says whose it is. Remembered for next
   * time and offered back; left empty, the sheet stays anonymous. Not shown
   * anywhere on screen. Resolves with the name ('' for none) or null when
   * the user backs out.
   */
  function askName() {
    return new Promise(function (resolve) {
      var scrim = $('name-scrim'), input = $('name-input');
      input.value = S().reporterName || '';
      function close(val) {
        scrim.classList.add('is-hidden');
        $('name-ok').onclick = null; $('name-skip').onclick = null; $('name-cancel').onclick = null;
        input.onkeydown = null; scrim.onmousedown = null; askCancel = null;
        resolve(val);
      }
      async function accept() {
        var name = input.value.trim();
        if (name !== (S().reporterName || '')) { S().reporterName = name; await Model.saveSettings(); }
        close(name);
      }
      $('name-ok').onclick = accept;
      $('name-skip').onclick = function () { close(''); };
      $('name-cancel').onclick = function () { close(null); };
      input.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); accept(); } };
      scrim.onmousedown = function (e) { if (e.target === scrim) close(null); };
      askCancel = function () { close(null); };
      scrim.classList.remove('is-hidden');
      input.focus();
      input.select();
    });
  }

  /** The name at the head of both printable views. */
  function setPrintName(name) {
    $('print-name').textContent = name || '';
    $('r-print-name').textContent = name || '';
  }

  async function exportPdf() {
    var name = await askName();
    if (name === null) return;
    setPrintName(name);
    // The browser's own print dialog: "Print to PDF" produces the file. The
    // host's ui.exportPdf / ui.print exist from 0.9.97 - which minAppVersion
    // now is - and would write a file without the dialog; not adopted yet.
    try {
      window.print();
    } catch (e) {
      await toast('ההדפסה אינה זמינה בגרסה זו', 'error');
    }
  }

  async function doBackup() {
    var payload = await Model.exportAll();
    var ok = Exporter.downloadText(
      'seder-backup-' + Hebcal.todayKey() + '.json',
      JSON.stringify(payload, null, 2), 'application/json');
    if (ok) await Model.noteBackupTaken();
    await toast(ok ? 'קובץ הגיבוי נשמר בתיקיית ההורדות' : 'לא ניתן היה לשמור את הגיבוי',
                ok ? 'success' : 'error');
    await renderSettings();
  }

  async function undoRestore() {
    var ok = await confirmDialog('ביטול השחזור',
      'הנתונים יחזרו למצב שהיה לפני השחזור האחרון, ומה שיובא יימחק. להמשיך?');
    if (!ok) return;
    try {
      await Model.undoRestore();
      await toast('הנתונים הוחזרו למצב שלפני השחזור', 'success');
      await refresh();
    } catch (err) {
      await toast(err.message || 'ביטול השחזור נכשל', 'error');
    }
  }

  async function doRestore() {
    var pick = await Otzaria.call('fs.pickUserFile', { title: 'בחירת קובץ גיבוי', extensions: ['json'] });
    if (!pick.success || !pick.data || pick.data.cancelled) return;
    var read = await Otzaria.call('fs.readTextFile', { token: pick.data.token });
    if (!read.success) { await toast('לא ניתן לקרוא את הקובץ', 'error'); return; }
    var payload;
    try { payload = JSON.parse(read.data); }
    catch (e) { await toast('הקובץ אינו קובץ JSON תקין', 'error'); return; }

    var ok = await confirmDialog('שחזור מגיבוי',
      'השחזור יחליף את ההגדרות ואת כל החודשים שנמצאים בקובץ. להמשיך?');
    if (!ok) return;
    try {
      var n = await Model.importAll(payload);
      await toast('שוחזרו ' + n + ' חודשים', 'success');
      await refresh();
    } catch (err) {
      await toast(err.message || 'שחזור נכשל', 'error');
    }
  }

  // ================================================================ wiring
  /** The tracking-start picker on the settings screen, saved as it is changed. */
  async function saveTracking() {
    var v = readDate('set-tracking');
    if (v === null) { await toast('התאריך אינו קיים בשנה זו', 'error'); return; }
    S().trackingFrom = v || null;
    await Model.saveSettings();
  }

  function setView(v) {
    state.view = v;
    var tabs = $('view-tabs').querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].classList.toggle('is-active', tabs[i].getAttribute('data-view') === v);
    }
    $('view-month').classList.toggle('is-hidden', v !== 'month');
    $('view-report').classList.toggle('is-hidden', v !== 'report');
    $('view-settings').classList.toggle('is-hidden', v !== 'settings');
    if (window.SDX && SDX.onView) SDX.onView(v);
    if (v !== 'month' && v !== 'report' && v !== 'settings') return;
    refresh();
  }

  async function refresh() {
    if (!state.ready) return;
    syncPtr();
    if (state.view === 'settings') { await renderSettings(); return; }
    // The month is read before the filter is drawn, not after: the filter now
    // offers what the month has, and a month still in storage has nothing.
    await ensureMonthLoaded();
    renderSederFilter();
    if (state.view === 'month') await renderMonth();
    else await renderReport();
  }

  function shiftMonth(delta) {
    var next = Hebcal.shiftMonth(kind(), state.ptr.year, state.ptr.month, delta);
    state.ptr = next;
    refresh();
  }

  function gotoToday() {
    state.ptr = Hebcal.monthOf(kind(), Hebcal.todayKey());
    refresh();
  }

  function wire() {
    // Delegated from the document: the filter is redrawn into the month and the
    // report headers on every refresh, so nothing it is attached to survives to
    // hold a listener of its own.
    document.addEventListener('click', async function (e) {
      var btn = e.target && e.target.closest && e.target.closest('[data-sfilter]');
      if (!btn) return;
      await toggleSederFilter(btn.getAttribute('data-sfilter'));
    });

    wireChipNotes();

    $('view-tabs').addEventListener('click', function (e) {
      var b = e.target.closest('.tab');
      if (b) setView(b.getAttribute('data-view'));
    });
    $('prev-month').addEventListener('click', function () { shiftMonth(-1); });
    $('next-month').addEventListener('click', function () { shiftMonth(1); });
    $('r-prev-month').addEventListener('click', function () { shiftMonth(-1); });
    $('r-next-month').addEventListener('click', function () { shiftMonth(1); });
    $('today-btn').addEventListener('click', gotoToday);
    $('r-today-btn').addEventListener('click', gotoToday);

    $('view-mode').addEventListener('click', async function (e) {
      var b = e.target.closest('.seg-btn');
      if (!b) return;
      var mode = b.getAttribute('data-mode');
      var btns = $('view-mode').querySelectorAll('.seg-btn');
      for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('is-active', btns[i] === b);
      S().viewMode = mode;
      await Model.saveSettings();
      renderMonth();
    });

    // Punch and cell clicks share one delegated handler on the month view.
    $('view-month').addEventListener('click', async function (e) {
      var punch = e.target.closest('[data-punch]');
      if (punch && !punch.disabled) {
        var pid = punch.getAttribute('data-punch');
        // One tap at a time per seder. Two taps in the same instant both read
        // "not open" and both wrote an arrival; a tap while the confirm dialog
        // was up did the same.
        if (state.punching[pid]) return;
        state.punching[pid] = true;
        punch.disabled = true;
        try {
          await punchSeder(pid, Hebcal.todayKey());
        } finally {
          delete state.punching[pid];
          punch.disabled = false;
        }
        return;
      }
      if (e.target.id === 'welcome-ok' || e.target.id === 'welcome-settings') {
        S().welcomeSeen = true;
        await Model.saveSettings();
        if (e.target.id === 'welcome-settings') setView('settings'); else renderWelcome();
        return;
      }
      var chip = e.target.closest('.chip[data-day]');
      if (chip) openPanel(chip.getAttribute('data-day'), chip.getAttribute('data-seder'));
    });

    $('export-xlsx').addEventListener('click', exportXlsx);
    $('export-pdf').addEventListener('click', exportPdf);
    wirePanelAndSettings();
  }

  /** The הגעתי / יצאתי tap for one seder. */
  async function punchSeder(pid, today) {
    var prec = Model.sederRecord(today, pid);
    // Arriving is the tap worth a second look: after the seder has ended,
    // or hours before it starts, the most likely explanation is the wrong
    // button. Leaving never asks - a wrong "out" is just an extra row.
    // A tap always writes the clock, so a record already standing later
    // than the clock would make the day non-chronological - every total on
    // it turns to nonsense, and there is nothing in the panel that reads as
    // the cause. It only happens after an hour was typed in by hand, so the
    // fix is to say so and send the user to that row.
    var pevs = (prec && prec.events) || [];
    var pLast = pevs.length ? pevs[pevs.length - 1] : null;
    if (pLast && nowMinutes() < Calc.toMinutes(pLast.t)) {
      await toast('הרישום האחרון היום הוא ' + pLast.t + ', מאוחר מהשעה הנוכחית. יש לתקן אותו בפרטי הסדר.', 'error');
      return;
    }
    if (!(prec && Calc.isOpen(prec.events))) {
      var pdef = Model.defFor(pid, today);
      var now = nowMinutes(), ps = Calc.toMinutes(pdef.start), pe = Calc.toMinutes(pdef.end);
      var why = null;
      if (now > pe) why = pdef.label + ' הסתיים ב־' + pdef.end + '.';
      else if (now < ps - 60) why = pdef.label + ' מתחיל רק ב־' + pdef.start + '.';
      if (why) {
        // Asked directly rather than through confirmDialog: "not confirmed"
        // and "could not ask" (another dialog is up) are different answers,
        // and the second one used to end in silence.
        var res = await Otzaria.call('ui.showConfirm', { title: 'מחוץ לשעות הסדר', content: why + ' לרשום הגעה בכל זאת?' });
        if (!res || !res.success) { await toast('לא ניתן היה לשאול, והרישום לא נעשה. נסו שוב.', 'error'); return; }
        if (!(res.data && res.data.confirmed)) return;
      }
    }
    try {
      await Model.punch(today, pid, nowHHMM());
    } catch (err) {
      // Nothing landed. Redraw from what is stored, then let the error surface.
      try { await Model.loadMonth(today.slice(0, 7)); } catch (e2) { /* surfaced below */ }
      await renderMonth();
      throw err;
    }
    await renderMonth();
    // Said back, with the undo riding on the message itself: a tap on it
    // takes the punch back while it is still the last thing written.
    var after = Model.sederRecord(today, pid);
    var last = after && after.events && after.events[after.events.length - 1];
    if (last) {
      await Otzaria.call('ui.showSuccess', {
        message: (last.k === 'in' ? 'נרשמה הגעה ב־' : 'נרשמה יציאה ב־') + last.t + ' · לחצו לביטול',
        tapPayload: { kind: 'undo', dayKey: today, sederId: pid, k: last.k, t: last.t }
      });
    }
  }

  /** The rest of the page: the month's export buttons, the day panel, the settings screen. */
  function wirePanelAndSettings() {
    $('month-xlsx').addEventListener('click', exportMonthXlsx);
    $('month-print').addEventListener('click', exportPdf);

    $('panel-close').addEventListener('click', closePanel);
    // On mousedown, and only when it began on the dark area: a text selection
    // dragged out of the note box and released outside used to close the panel.
    $('scrim').addEventListener('mousedown', function (e) { if (e.target === $('scrim')) closePanel(); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      // The "from when" dialog sits on top of everything, so Escape is its.
      if (askCancel) { askCancel(); return; }
      closePanel();
    });

    wirePanel();
    wireSettings();
  }

  /**
   * The note above the chip. One floating element for the whole page, moved
   * over whichever chip the pointer (or keyboard focus) is on, and hidden the
   * moment it leaves. Delegated from the month container: the chips are
   * redrawn from a string on every refresh, so none of them can keep a
   * listener of its own.
   *
   * Positioned with `fixed` and viewport coordinates rather than inside the
   * cell: a calendar cell clips its overflow and is only ~60px wide in a narrow
   * tool tab, so anything drawn inside it would be cut off at the first line.
   * Above the chip, centred on it, and pulled back inside the viewport at the
   * edges; when there is no room above - the first row of a month at the top
   * of a scrolled pane - it drops below instead, and the arrow flips with it.
   */
  function wireChipNotes() {
    var tip = document.createElement('div');
    tip.className = 'chip-tip';
    tip.id = 'chip-tip';
    tip.setAttribute('role', 'tooltip');
    tip.hidden = true;
    document.body.appendChild(tip);
    var current = null;

    function show(chip) {
      var note = chip.getAttribute('data-note');
      if (!note) return;
      current = chip;
      tip.textContent = note;
      tip.classList.remove('is-below');
      tip.hidden = false;
      var r = chip.getBoundingClientRect();
      var w = tip.offsetWidth, h = tip.offsetHeight;
      var gap = 8;
      var left = r.left + r.width / 2 - w / 2;
      left = Math.max(6, Math.min(left, window.innerWidth - w - 6));
      var top = r.top - h - gap;
      if (top < 4) { top = r.bottom + gap; tip.classList.add('is-below'); }
      tip.style.left = left + 'px';
      tip.style.top = top + 'px';
      // The arrow keeps pointing at the chip even when the box itself had to
      // slide sideways to stay on screen.
      tip.style.setProperty('--tip-arrow', (r.left + r.width / 2 - left) + 'px');
    }
    function hide() {
      current = null;
      tip.hidden = true;
    }

    var host = $('month-body');
    host.addEventListener('mouseover', function (e) {
      var chip = e.target.closest && e.target.closest('.chip[data-note]');
      if (chip && chip !== current) show(chip);
    });
    host.addEventListener('mouseout', function (e) {
      if (!current) return;
      var to = e.relatedTarget;
      if (!to || !current.contains(to)) hide();
    });
    // Keyboard users reach the same note by tabbing onto the chip.
    host.addEventListener('focusin', function (e) {
      var chip = e.target.closest && e.target.closest('.chip[data-note]');
      if (chip) show(chip);
    });
    host.addEventListener('focusout', hide);
    // A click opens the panel over the month, and scrolling moves the chip
    // out from under the note; both leave a stale box hanging otherwise.
    host.addEventListener('click', hide);
    document.addEventListener('scroll', hide, true);
  }

  function wirePanel() {
    var body = $('panel-body');

    body.addEventListener('click', async function (e) {
      var t = e.target;
      if (t.id === 'show-add-seg') {
        state.panel.addOpen = true;
        renderPanel();
        var newIn = $('new-in');
        if (newIn) newIn.focus();
      } else if (t.id === 'add-seg') {
        var inT = $('new-in').value;
        var outT = $('new-out').value;
        if (!inT) { await toast('יש להזין שעת כניסה', 'error'); return; }
        if (outT && Calc.toMinutes(outT) < Calc.toMinutes(inT)) {
          await toast('שעת היציאה מוקדמת משעת הכניסה', 'error');
          return;
        }
        // The hours are in; nothing is left to do in the panel.
        if (await addSegment(inT, outT)) await closePanel();
      } else if (t.id === 'close-seg') {
        var closeT = $('new-out').value;
        if (!closeT) { await toast('יש להזין שעת יציאה', 'error'); return; }
        var recOpen = Model.sederRecord(state.panel.dayKey, state.panel.sederId);
        var segsOpen = segmentsOf((recOpen && recOpen.events) || []);
        var lastSeg = segsOpen.length ? segsOpen[segsOpen.length - 1] : null;
        // The panel can be behind the record: a past day's open arrival is
        // closed by the plugin the moment the month is drawn. Pushing an exit
        // regardless wrote a second one, and a third came from the next close.
        if (!lastSeg || lastSeg.outT) {
          await toast('המקטע כבר נסגר', 'error');
          renderPanel();
          return;
        }
        if (Calc.toMinutes(closeT) < Calc.toMinutes(lastSeg.inT)) {
          await toast('שעת היציאה מוקדמת משעת הכניסה (' + lastSeg.inT + ')', 'error');
          return;
        }
        lastSeg.outT = closeT;
        lastSeg.outAuto = false;
        if (await saveSegments(segsOpen)) await closePanel();
      } else if (t.hasAttribute && t.hasAttribute('data-del-seg')) {
        var segIdx = +t.getAttribute('data-del-seg');
        var recDel = Model.sederRecord(state.panel.dayKey, state.panel.sederId);
        var segsDel = segmentsOf((recDel && recDel.events) || []);
        var gone = segsDel[segIdx];
        segsDel.splice(segIdx, 1);
        // Removing the pair together keeps the record valid; deleting a single
        // side used to leave an entry with no exit.
        await saveSegments(segsDel);
        await toast('המקטע ' + gone.inT + (gone.outT ? '–' + gone.outT : '') + ' נמחק', 'success');
      } else if (t.id === 'save-note') {
        var val = $('seder-note').value;
        await Model.updateSeder(state.panel.dayKey, state.panel.sederId, function (s) { s.note = val; });
        await toast('ההערה נשמרה', 'success');
        renderPanel();
        if (state.view === 'month') await renderMonth();
      } else if (t.id === 'toggle-absent') {
        await Model.updateSeder(state.panel.dayKey, state.panel.sederId, function (s) {
          s.absent = !s.absent;
        });
        renderPanel();
        if (state.view === 'month') await renderMonth();
      }
    });

    // Enter submits the row being typed. Reaching for the mouse after typing
    // two times is the single most repeated motion in filling a past month.
    body.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      var t = e.target;
      // Only the row being typed. Enter in the time of an existing row used to
      // submit the suggestion row as well, adding a segment nobody asked for.
      if (!t.matches || !t.matches('#new-in, #new-out')) return;
      var btn = $('add-seg') || $('close-seg');
      if (btn) { e.preventDefault(); btn.click(); }
    });

    // Time edits are validated before they are written, so an impossible
    // record can never reach storage (spec section 20).
    // Edits are validated before they are written, so an impossible record can
    // never reach storage (spec section 20). A rejected edit re-renders from
    // the stored data, which visibly restores the previous value.
    body.addEventListener('change', async function (e) {
      var t = e.target;
      if (!t.hasAttribute || !t.hasAttribute('data-seg')) return;
      var idx = +t.getAttribute('data-seg');
      var edge = t.getAttribute('data-edge');
      if (!t.value) { await toast('אי אפשר להשאיר שעה ריקה. למחיקה יש כפתור מחיקה.', 'error'); renderPanel(); return; }

      var p = state.panel;
      var rec = Model.sederRecord(p.dayKey, p.sederId);
      var segs = segmentsOf((rec && rec.events) || []);
      if (edge === 'in') segs[idx].inT = t.value;
      else { segs[idx].outT = t.value; segs[idx].outAuto = false; }

      if (segs[idx].outT && Calc.toMinutes(segs[idx].outT) < Calc.toMinutes(segs[idx].inT)) {
        await toast('שעת היציאה מוקדמת משעת הכניסה', 'error');
        renderPanel();
        return;
      }
      await saveSegments(segs);
    });
  }

  /**
   * Read the period form and store it, as a new period or over an existing one.
   *
   * The two share every field and every check and differ only in the last line,
   * which is why they are one function: a validation that held for adding a
   * period and not for changing it would be a rule the user could not see.
   */
  async function savePeriod() {
    var from = readDate('per-from'), to = readDate('per-to');
    if (from === null || to === null) { await toast('התאריך אינו קיים בשנה זו', 'error'); return; }
    if (!from) { await toast('יש לבחור תאריך התחלה', 'error'); return; }
    // A single day is a common case - one chasunah, one yahrzeit - so an empty
    // "to" means "just that day" rather than an error.
    if (!to) to = from;
    if (to < from) { await toast('תאריך הסיום מוקדם מתאריך ההתחלה', 'error'); return; }

    var noSeder = $('per-noseder').checked;
    var ids = editIds();
    var hours = {}, running = [];
    if (!noSeder) {
      for (var i = 0; i < ids.length; i++) {
        var id = ids[i];
        var box = document.querySelector('[data-persed="' + id + '"]');
        if (!box || box.checked) running.push(id);
        var st = $('per-' + id + '-start').value, en = $('per-' + id + '-end').value;
        // Half a pair is the one thing that cannot be meant: leaving both empty
        // says "as usual", and filling both says what to do instead.
        if (!!st !== !!en) {
          await toast('צריך למלא גם שעת התחלה וגם שעת סיום, או להשאיר את שתיהן ריקות', 'error');
          return;
        }
        if (!st) continue;
        if (Calc.toMinutes(en) <= Calc.toMinutes(st)) {
          await toast('שעת הסיום חייבת להיות אחרי שעת ההתחלה', 'error');
          return;
        }
        hours[id] = { start: st, end: en };
      }
      if (!running.length) {
        await toast('צריך להשאיר סדר אחד לפחות, או לסמן "אין סדר כלל"', 'error');
        return;
      }
    }

    var overlap = overlappingPeriod(from, to, state.editPeriod);
    if (overlap && !(await confirmDialog('תקופות חופפות',
          'התקופה הזאת חופפת ל"' + (overlap.label || rangeLabel(overlap)) + '". ' +
          'בימים החופפים תקבע התקופה שמתחילה מאוחר יותר. להמשיך?'))) return;

    // The days already written inside the range are re-judged the moment this
    // is stored - their lateness, their grades, the minutes counted. Often that
    // is exactly the point, and it is never something to find out afterwards.
    var recorded = await Model.daysRecordedIn(from, to);
    if (recorded) {
      var body = HE.perAffects + daysPhrase(recorded) +
        HE.perRejudge + BR + (noSeder ? '' : HE.perKeep + BR) + HE.goOn;
      if (!(await confirmDialog('תקופה על ימים שנרשמו', body))) return;
    }

    var fields = {
      label: $('per-label').value,
      from: from, to: to, noSeder: noSeder,
      // Every seder ticked is the absence of a restriction, not a restriction
      // that happens to allow all - so it is stored as "says nothing", and a
      // seder added later is not silently excluded by a list written before it.
      sedarim: (noSeder || running.length === ids.length) ? null : running,
      hours: noSeder ? {} : hours
    };
    if (state.editPeriod) Model.updatePeriod(state.editPeriod, fields);
    else Model.addPeriod(fields);

    // Marking a stretch as having no seder does not by itself mean the learning
    // written there did not happen, so the records are kept unless the user
    // says otherwise - but a user who typed the wrong dates has to be able to.
    if (noSeder && recorded) {
      if (await confirmDialog('רישומים בתוך התקופה',
            countPhrase(recorded) + ' בתאריכים האלה. ' + HE.perDrop)) {
        await Model.clearRecordsIn(from, to);
      }
    }
    state.editPeriod = null;
    await Model.saveSettings();
    await refresh();
  }

  /** A stored period whose days overlap the given range, or null. */
  function overlappingPeriod(from, to, skipId) {
    var list = Model.periodList();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === skipId) continue;
      if (list[i].from <= to && from <= list[i].to) return list[i];
    }
    return null;
  }

  /**
   * Remove a period, saying first what it will do to the days inside it.
   *
   * Deleting a finished period is usually meant as tidying, and it is not: the
   * hours a day was judged by are worked out from the rules every time a month
   * is drawn, never stored on the day, so removing the period changes what
   * those days say. Which is why finished periods fold away instead, and why
   * this asks in so many words.
   */
  async function deletePeriod(id) {
    var p = Model.findPeriod(id);
    if (!p) return;
    var recorded = await Model.daysRecordedIn(p.from, p.to);
    var body = 'התקופה "' + (p.label || rangeLabel(p)) + '" תימחק, והימים שבה יחזרו ' +
      'לנהוג לפי ההגדרות הרגילות.';
    if (recorded) body += BR + HE.perAffects + daysPhrase(recorded) +
      HE.perRejudge;
    if (!(await confirmDialog('מחיקת תקופה', body + BR + HE.goOn))) return;
    Model.removePeriod(id);
    if (state.editPeriod === id) state.editPeriod = null;
    await Model.saveSettings();
    await refresh();
  }

  function wireSettings() {
    var body = $('settings-body');

    body.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      var t = e.target;
      if (!t.matches || !t.matches('input, select')) return;
      // Enter belongs to the form the field sits in, so it commits that card
      // rather than always hitting the first button on the page.
      var card = t.closest('.card');
      if (!card) return;
      // Let the field commit first. Enter arrives before the field's own
      // change event, so the value just typed was not yet held when the dialog
      // opened - the dialog listed one change and the save wrote two.
      if (t.blur) t.blur();
      // The card's own שמירה first, when there is something waiting in it:
      // Enter in a field means "I am done with this", and what that commits is
      // the edits, not the form at the bottom of the card.
      var btn = card.querySelector('.pending-bar:not(.is-hidden) [data-pending-save]') ||
                card.querySelector('#per-add') || card.querySelector('#per-save') ||
                card.querySelector('#bd-add');
      if (btn) { e.preventDefault(); btn.click(); }
    });

    body.addEventListener('click', async function (e) {
      var t = e.target;
      if (t.id === 'bd-add') {
        var wday = $('bd-day') && $('bd-day').value;
        if (wday === '' || wday == null) { await toast('אין יום פנוי להוספה', 'error'); return; }
        // Hours only, and only for the sedarim that run on the chosen day. Which
        // sedarim run is the timetable's business, so this form no longer says
        // anything about it - it used to, and the same fact was then stored and
        // shown in two places that could disagree.
        var over = {}, wrote = false;
        var bIds = editIds();
        for (var bi = 0; bi < bIds.length; bi++) {
          var bid = bIds[bi];
          if (!Model.sederRunsOn(rules(), bid, +wday)) continue;
          var bs = $('bd-' + bid + '-start').value, be = $('bd-' + bid + '-end').value;
          if (!bs || !be || Calc.toMinutes(be) <= Calc.toMinutes(bs)) {
            await toast('שעת הסיום חייבת להיות אחרי שעת ההתחלה', 'error');
            return;
          }
          over[bid] = { start: bs, end: be };
          wrote = true;
        }
        if (!wrote) {
          await toast('אין סדר שמתקיים ב' + DOW[+wday], 'error');
          return;
        }
        await editRules('שעות מיוחדות ליום ' + DOW[+wday],
          function (entry) {
            var cur = entry.byDay[String(wday)] || (entry.byDay[String(wday)] = {});
            // The day's seder list survives its hours being rewritten: it was
            // set on the timetable and this form has no opinion about it.
            for (var k in over) if (Object.prototype.hasOwnProperty.call(over, k)) cur[k] = over[k];
          },
          'לכל יום ' + DOW[+wday] + ' ייקבעו שעות משלו, במקום השעות הרגילות.');
        await renderSettings();
      } else if (t.hasAttribute && t.hasAttribute('data-byday-del')) {
        var delDay = t.getAttribute('data-byday-del');
        await editRules('מחיקת השעות המיוחדות ליום ' + DOW[+delDay],
          function (entry) {
            var over = entry.byDay[delDay];
            if (!over) return;
            // Only the hours. The question this button asks is about hours, and
            // taking the day's seder list with them would silently switch
            // sedarim back on that the user had switched off somewhere else.
            var all = Model.sederIds();
            for (var d = 0; d < all.length; d++) delete over[all[d]];
            if (!Object.keys(over).length) delete entry.byDay[delDay];
          },
          'השעות המיוחדות ל' + DOW[+delDay] + ' יימחקו, והיום יחזור לשעות הרגילות.');
        await renderSettings();
      } else if (t.hasAttribute && t.hasAttribute('data-gadd')) {
        var sid = t.getAttribute('data-gadd');
        // Held edits are keyed by row; adding or removing a row would move
        // them onto the wrong band. They are settled first.
        if (hasPendingGrades(sid)) { await toast(pendingGradesMsg(sid), 'error'); return; }
        await editRules('הוספת דרגה — ' + S().sedarim[sid].label,
          function (entry) {
            var g = entry[sid].grades;
            var prevMax = g.length > 1 ? g[g.length - 2].maxMinutes : 0;
            g.splice(g.length - 1, 0, { maxMinutes: (prevMax || 0) + 10, name: '', isLate: true });
          },
          'דרגה חדשה תיווסף לטבלת הדרגות של ' + esc(S().sedarim[sid].label) + '.');
        await renderSettings();
      } else if (t.hasAttribute && t.hasAttribute('data-gdel')) {
        var sid2 = t.getAttribute('data-gdel');
        var gi2 = +t.getAttribute('data-gi');
        if (hasPendingGrades(sid2)) { await toast(pendingGradesMsg(sid2), 'error'); return; }
        var goner = rules()[sid2].grades[gi2];
        var goneAt = { sid: sid2, index: gi2, count: rules()[sid2].grades.length,
                       name: goner.name || '', maxMinutes: goner.maxMinutes };
        // Bands decide how every recorded lateness is classified, so removing
        // one is not a typo-level edit - which is why the dialog that asks from
        // when it applies also names the band going away.
        await editRules('מחיקת דרגה — ' + S().sedarim[sid2].label,
          function (entry) {
            var gl = entry[sid2].grades;
            // The same band on every entry this reaches, found by what it is
            // rather than where it sits: a later entry with a band more used
            // to lose its neighbour instead.
            var at = findBand(gl, goneAt);
            if (at < 0) return;
            gl.splice(at, 1);
            // Whatever moved into first place is now the grace band.
            if (gl.length) gl[0].isLate = false;
          },
          'הדרגה "' + esc(goner.name || 'ללא שם') + '" תימחק, ואיחורים שנפלו בה יסווגו מחדש.');
        await renderSettings();
      } else if (t.id === 'add-seder') {
        // Checked before the dialog rather than after it: asking from when a
        // seder is added and only then saying there is no room for one is a
        // question that was never worth answering.
        // Room is "fewer than four running", not "a free id": a seder switched
        // off keeps its id, and the check on ids refused to switch it back on.
        if (Model.sederIdsOfPeriod(Hebcal.todayKey()).length >= Model.MAX_SEDARIM) {
          await toast('אפשר עד ' + Model.MAX_SEDARIM + ' סדרים', 'error');
          return;
        }
        var addFrom = await askApplyFrom('הוספת סדר',
          'סדר נוסף ייכנס ללוח הזמנים. חודשים שלפני היום שתבחר ימשיכו להציג את הסדרים שהיו בהם.');
        if (!addFrom) return;
        var added = Model.addSeder(addFrom, null);
        if (!added) { await toast('אפשר עד ' + Model.MAX_SEDARIM + ' סדרים', 'error'); return; }
        await Model.saveSettings();
        await sayIfLater(addFrom);
        state.gradesSeder = added;
        await refresh();
      } else if (t.hasAttribute && t.hasAttribute('data-sdel')) {
        var delId = t.getAttribute('data-sdel');
        var delLabel = S().sedarim[delId].label;
        if (Model.sederIdsOfPeriod(viewDay()).length <= 1) {
          await toast('צריך להשאיר לפחות סדר אחד', 'error');
          return;
        }
        // From the chosen day the seder is gone - its records on those days
        // with it, which is what "remove from here on" means to the person
        // asking; a record left behind kept the seder on the calendar and the
        // removal looked as if it had not worked. The days before it keep
        // everything. The dialog counts this seder's records, not every
        // recorded day, and says they will go.
        var delFrom = await askApplyFrom('הסרת ' + delLabel,
          esc(delLabel) + ' יורד מהלוח מהיום שתבחר ואילך, יחד עם הרישומים שלו מאותו יום. ' +
          'הימים שלפני כן ממשיכים להציג אותו על כל מה שנרשם בו.',
          {
            count: function (from) {
              return Model.sederRecordDays(from, delId).then(function (d) { return d.length; });
            },
            phrase: function (n, from, isNow) {
              if (!n) return isNow ? '' : 'אין רישומים על ' + delLabel + ' מ־' + dayLabelYear(from) + ' ואילך.';
              return isNow
                ? 'היום כבר נרשם על ' + delLabel + ' — הרישום הזה יימחק.'
                : 'יש ' + daysPhrase(n) + ' עם רישום על ' + delLabel + ' מ־' + dayLabelYear(from) +
                  ' ואילך — הרישומים האלה יימחקו.';
            }
          });
        if (!delFrom) return;
        if (!Model.removeSeder(delFrom, delId)) {
          await toast('צריך להשאיר לפחות סדר אחד', 'error');
          return;
        }
        // Edits typed into this seder's fields and not yet saved would have
        // been written by the next שמירה without ever appearing in its list.
        dropPendingFor(delId);
        await Model.saveSettings();
        await sayIfLater(delFrom);
        var gone = await Model.clearSederRecordsFrom(delFrom, delId);
        if (gone) await toast('נמחקו הרישומים של ' + delLabel + ' ב' + daysPhrase(gone), 'success');
        await refresh();
      } else if (t.hasAttribute && t.hasAttribute('data-pending-save')) {
        await savePending(t.getAttribute('data-pending-save'));
      } else if (t.hasAttribute && t.hasAttribute('data-pending-cancel')) {
        await cancelPending(t.getAttribute('data-pending-cancel'));
      } else if (t.id === 'per-add' || t.id === 'per-save') {
        await savePeriod();
      } else if (t.id === 'per-cancel') {
        state.editPeriod = null;
        await renderSettings();
      } else if (t.hasAttribute && t.hasAttribute('data-peredit')) {
        state.editPeriod = t.getAttribute('data-peredit');
        await renderSettings();
      } else if (t.hasAttribute && t.hasAttribute('data-perdel')) {
        await deletePeriod(t.getAttribute('data-perdel'));
      } else if (t.id === 'do-backup') {
        await doBackup();
      } else if (t.id === 'do-restore') {
        await doRestore();
      } else if (t.id === 'undo-restore') {
        await undoRestore();
      }
    });

    body.addEventListener('change', async function (e) {
      var t = e.target;
      if (t.id === 'set-calendar') {
        S().calendarKind = t.value;
        await Model.saveSettings();
        // Through refresh(), because the pointer now has to be re-derived in the
        // system just chosen - and that is refresh()'s job, not this handler's.
        await refresh();
      } else if (t.hasAttribute && t.hasAttribute('data-part')) {
        // Changing the year can change the month list (Adar I/II), and ticking
        // "empty" greys out the rest of the picker.
        var pick = t.closest('.date-heb');
        if (t.getAttribute('data-part') === 'y') {
          fillMonthOptions(pick.querySelector('[data-part="m"]'), +t.value);
        }
        var noneBox = pick.querySelector('[data-part="none"]');
        if (noneBox && t.getAttribute('data-part') !== 'none') noneBox.checked = false;
        pick.classList.toggle('is-empty', !!(noneBox && noneBox.checked));
        if (pick.id === 'set-tracking') await saveTracking();
      } else if (t.id === 'set-tracking') {
        // The Gregorian picker is one plain date field.
        await saveTracking();
      } else if (t.hasAttribute && t.hasAttribute('data-sname')) {
        var nameId = t.getAttribute('data-sname');
        var nextName = t.value.trim();
        if (!nextName) { await renderSettings(); return; }
        // The label is not dated: it is the seder's name, not a rule it was
        // judged by, and a month that shows the old name would just be wrong.
        S().sedarim[nameId].label = nextName;
        await Model.saveSettings();
        await renderSettings();
      } else if (t.hasAttribute && t.hasAttribute('data-sday')) {
        var dayId = t.getAttribute('data-sday');
        var dayW = +t.getAttribute('data-sdayw');
        // Nothing is refused here. Unticking the last seder of a day is how the
        // user says the day has no seder at all, which is what the row of study
        // days used to say.
        //
        // Held rather than saved, and deliberately no re-render: ticking three
        // days is one decision, and the card's שמירה is where it is made.
        setPending('sched', 'day:' + dayId + ':' + dayW, t.checked,
                   Model.sederRunsOn(rules(), dayId, dayW));
      } else if (t.id === 'per-noseder') {
        // The rest of the form says what runs and when; with no seder at all
        // there is nothing for it to say, so it is put away rather than left
        // to be filled in and silently ignored.
        var detail = $('per-detail');
        if (detail) detail.hidden = t.checked;
      } else if (t.id === 'grades-seder') {
        state.gradesSeder = t.value;
        await renderSettings();
      } else if (t.id === 'set-reminder') {
        S().reminder.enabled = t.checked;
        await Model.saveSettings();
      } else if (t.hasAttribute && t.hasAttribute('data-cat')) {
        S().categories[t.getAttribute('data-cat')] = t.checked;
        await Model.saveSettings();
      } else if (t.hasAttribute && t.hasAttribute('data-d')) {
        // A time field announces a change on every digit that lands, so
        // nothing here is written on the spot: 01:00 becoming 08:10 is one
        // decision and four of these events. The value is held, the card's
        // שמירה line appears, and that is what asks from which day.
        //
        // Nothing is refused while typing either. Moving a seder from
        // 09:00-13:00 to 02:00-03:30 takes two edits, and there is no order in
        // which both of them land inside the old window - so a pair that reads
        // backwards is allowed to stand, with a note under it, until the second
        // half arrives. שמירה is where it is checked.
        var path = t.getAttribute('data-d').split('.');
        var stored = rules()[path[0]];
        if (!stored) return;
        setPending('sched', t.getAttribute('data-d'),
                   path[1] === 'shortExitMinutes' ? Math.max(0, +t.value || 0) : t.value,
                   stored[path[1]]);
      } else if (t.hasAttribute && t.hasAttribute('data-gx')) {
        var xsid = t.getAttribute('data-gx');
        if (!rules()[xsid]) return;
        setPending('grades', xsid + ':shortExitMinutes', Math.max(0, +t.value || 0),
                   rules()[xsid].shortExitMinutes);
      } else if (t.hasAttribute && t.hasAttribute('data-g')) {
        var sid = t.getAttribute('data-g');
        var gi = +t.getAttribute('data-gi');
        var field = t.getAttribute('data-gf');
        // Held, like the timetable's fields and for the same reason: a number
        // field fires on every press of a spinner arrow, so 10 becoming 25 is
        // fifteen of these events. Reordering the bands is done once, when
        // שמירה writes them - never under the finger that is typing.
        var band = (rules()[sid] || {}).grades;
        if (!band || !band[gi]) return;
        setPending('grades', sid + ':' + gi + ':' + field,
                   field === 'isLate' ? t.checked
                     : field === 'name' ? t.value
                     : Math.max(0, +t.value || 0),
                   field === 'isLate' ? !!band[gi].isLate
                     : field === 'name' ? (band[gi].name || '')
                     : band[gi].maxMinutes);
      }
    });
  }

  // ================================================================== boot
  function startTick() {
    stopTick();
    // Refresh the live seder often enough that a running total stays honest,
    // rarely enough that it costs nothing.
    tickTimer = setInterval(async function () {
      var today = Hebcal.todayKey();
      if (state.today && today !== state.today) {
        // The day turned over while the tab stayed open. The header, the month
        // on screen and the outline round "today" all still said yesterday -
        // and on the first of a month the new day was not on the calendar at
        // all, while the punch bar was already recording on it.
        var wasCurrent = monthDayKeys().indexOf(state.today) >= 0;
        state.today = today;
        renderTodayHeader();
        if (wasCurrent) state.ptr = Hebcal.monthOf(kind(), today);
        Model.clearCache();
        await refresh();
        if (state.panel) renderPanel();
        return;
      }
      if (state.view !== 'month') return;
      // Re-read before drawing. The reminder runs in the background instance,
      // and the arrival a tap on it records lands in storage - not in this
      // tab's copy of the month. A tab the user is watching is never suspended,
      // so `plugin.resumed` does not bring it back either, and the day would go
      // on rendering without the arrival that was just made.
      var before = todaySignature(today);
      Model.clearCache();
      await ensureMonthLoaded();
      await Model.loadMonth(today.slice(0, 7));
      // The moment a seder ends, an open arrival is closed for the user; that
      // changes the record, so the whole month redraws rather than just the bar.
      var changed = await Model.autoClose([today], today, nowMinutes());
      if (changed || todaySignature(today) !== before) {
        await renderMonth();
        // The panel reads the same record; left alone it went on showing the
        // day as it was before the reminder (or the automatic close) wrote to it.
        if (state.panel && state.panel.dayKey === today) renderPanel();
      } else {
        renderPunchBar();
      }
    }, 30000);
  }
  function stopTick() {
    if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
  }

  /** Today's records, flattened - enough to tell "something was written". */
  function todaySignature(dayKey) {
    var ids = Model.sederIdsOn(dayKey), parts = [];
    for (var i = 0; i < ids.length; i++) {
      parts.push(ids[i] + ':' + JSON.stringify(Model.sederRecord(dayKey, ids[i]) || null));
    }
    return parts.join('|');
  }

  /**
   * Redraw from what is in storage right now.
   *
   * The write we are chasing belongs to another instance, so it may not have
   * landed when the tap reaches us. The second pass a moment later is what
   * covers that; both are cheap, and the thirty-second tick is behind them
   * anyway if the event never arrives at all.
   */
  async function reloadFromStorage() {
    Model.clearCache();
    await refresh();
    setTimeout(async function () {
      Model.clearCache();
      await refresh();
    }, 1200);
  }

  function renderTodayHeader() {
    var today = Hebcal.todayKey();
    var h = Hebcal.hebrewOf(today);
    $('hebrew-today').textContent = DOW[Hebcal.weekday(today)] + ', ' +
      Hebcal.gematria(h.day) + ' ' + h.monthName + ' ' + Hebcal.hebrewYearLabel(h.year);
  }

  /**
   * Settings that could not be read at all. Nothing is drawn from the
   * defaults in their place - the first save would have written the defaults
   * over the real ones - so the tab says what happened and offers to try again.
   */
  function showBootError(payload, err) {
    if (window.console) console.error('boot', err);
    var old = $('boot-error');
    if (old) old.parentNode.removeChild(old);
    var box = document.createElement('div');
    box.className = 'scope-note is-past';
    box.id = 'boot-error';
    box.innerHTML = '<span class="scope-icon" aria-hidden="true">◷</span>' +
      '<span><strong>לא ניתן לקרוא את ההגדרות מהאחסון.</strong> ' + esc((err && err.message) || '') +
      ' שום דבר לא נשמר ולא נמחק.</span>' +
      '<button class="link-btn" type="button" id="boot-retry">ניסיון נוסף</button>';
    $('content').insertBefore(box, $('content').firstChild);
    $('boot-retry').addEventListener('click', function () {
      box.parentNode.removeChild(box);
      boot(payload);
    });
  }

  var wired = false;

  async function boot(payload) {
    applyTheme(payload && payload.theme);
    try {
      await Model.loadSettings();
    } catch (err) {
      showBootError(payload, err);
      return;
    }
    state.permissions = (payload && payload.permissions) || null;
    syncPtr();
    state.ready = true;
    state.today = Hebcal.todayKey();
    renderTodayHeader();

    var modeBtns = $('view-mode').querySelectorAll('.seg-btn');
    for (var i = 0; i < modeBtns.length; i++) {
      modeBtns[i].classList.toggle('is-active', modeBtns[i].getAttribute('data-mode') === S().viewMode);
    }

    // Once: the listeners sit on elements that live as long as the page, and
    // a second plugin.boot (a retry, a host that re-sends it) must not double them.
    if (!wired) { wire(); wired = true; }
    await refresh();
    startTick();
    if (window.SDX && SDX.boot) { try { await SDX.boot(payload); } catch (e) { if (window.console) console.error(e); } }
    if (window.KL && KL.boot) { try { await KL.boot(payload); } catch (e) { if (window.console) console.error(e); } }
  }

  // 3.0.0 (הרחבה): ממשק קטן ל-js/extras.js — בלי לשכפל את הלוגיקה של הקובץ הזה
  window.SDA = { S: S, refresh: refresh, setView: setView, kind: kind, state: state, toast: toast, esc: esc, nowMinutes: nowMinutes, gotoToday: gotoToday, askApplyFrom: askApplyFrom };   // 0.0.9 (#126): גם לסדר גמיש

  Otzaria.on('plugin.boot', boot);
  Otzaria.on('theme.changed', applyTheme);
  // The settings screen says when "run in background" is off; it has to hear
  // when that changes without a reload.
  Otzaria.on('plugin.permissions_changed', function (d) {
    if (!d || !d.permissions) return;
    state.permissions = d.permissions;
    if (state.view === 'settings' && state.ready) renderSettings();
  });
  // The host freezes the tab when the user switches away and thaws it without
  // reloading; resumed does not fire on first load, which is why boot starts it.
  Otzaria.on('plugin.suspended', stopTick);
  // The cache is dropped on the way back in: the background instance may have
  // recorded an arrival from the reminder while this tab was frozen, and
  // rendering from memory would show the day as it was before that.
  Otzaria.on('plugin.resumed', function () {
    startTick();
    Model.clearCache();
    refresh();
  });
  // Every tap on one of this plugin's messages arrives as the SDK's own
  // ui.messageClicked - the host refuses a subscription to any other name -
  // and the payload's `kind` says which message it was.
  Otzaria.on('ui.messageClicked', function (data) {
    var p = (data && data.payload) || {};
    if (p.kind === 'arrival') arrivalTapped(data);
    else if (p.kind === 'undo') undoPunch(p);
  });

  // The tap on the reminder is answered by the background instance that
  // showed it; this tab first only catches up. But that instance may have been
  // evicted meanwhile (the host keeps four), so after a moment the tab checks
  // whether the arrival landed and records it itself if not. Both go through
  // recordArrival, which writes one arrival however many answer.
  function arrivalTapped(data) {
    setTimeout(async function () {
      try {
        var p = (data && data.payload) || {};
        if (p.dayKey && p.sederId) {
          Model.clearCache();
          await Model.loadMonth(p.dayKey.slice(0, 7));
          var rec = Model.sederRecord(p.dayKey, p.sederId);
          if (!(rec && rec.events && rec.events.length)) await Reminder.handleTap(data);
        }
      } catch (e) {
        if (window.console) console.error('arrival tap', e);
      }
      reloadFromStorage();
    }, 1500);
  }

  // A tap on the "recorded" toast takes the punch back, if it is still the
  // last thing written on that seder.
  async function undoPunch(p) {
    if (!p.dayKey || !p.sederId) return;
    var undone = false;
    await Model.updateSeder(p.dayKey, p.sederId, function (s) {
      var last = s.events && s.events[s.events.length - 1];
      if (last && last.k === p.k && last.t === p.t) { s.events.pop(); undone = true; }
    });
    await toast(undone ? 'הרישום בוטל' : 'הרישום כבר השתנה ולא בוטל', undone ? 'success' : 'error');
    await refresh();
  }


  // A storage call the host refused ends up here, from whichever handler was
  // running: the model throws rather than pretending, and this is the one
  // place that turns the throw into words on screen. Memory and storage may
  // disagree after such a failure, so the screens are redrawn from storage.
  window.addEventListener('unhandledrejection', async function (e) {
    var err = e && e.reason;
    if (!Model.isStorageError(err)) return;
    e.preventDefault();
    if (window.console) console.error('storage ' + err.storage + ' failed: ' + err.key, err.cause);
    await toast(err.message, 'error');
    try {
      Model.clearCache();
      if (err.storage === 'write' && err.key === 'settings') await Model.loadSettings();
      await refresh();
      if (state.panel) renderPanel();
    } catch (e2) { /* the re-read failed as well; the toast has said so */ }
  });

  /**
   * The legend and the three sentences that explain the screen, in the day
   * panel's frame. The outline colours carried no words anywhere before this.
   */
  function openHelp() {
    // Reached from the keyboard while a seder's panel is open, it takes that
    // panel's place; what was typed in its note box is kept, as closing would.
    var was = state.panel, box = $('seder-note');
    state.panel = null;
    keepTypedNote(was, box);
    $('panel-title').textContent = 'עזרה';
    function key(cls, text) {
      return '<div class="legend-row"><span class="chip ' + cls + ' legend-chip">' +
        '<span class="chip-name">א</span><span class="chip-hours ltr">09:00–13:00</span></span>' +
        '<span>' + text + '</span></div>';
    }
    $('panel-body').innerHTML =
      '<div class="card"><h3 class="card-title">איך זה עובד</h3>' +
      '<p>לוחצים <strong>הגעתי</strong> כשנכנסים לסדר ו<strong>יצאתי</strong> כשיוצאים — גם ליציאה באמצע. ' +
      'סדר שלא נסגר נסגר מאליו בשעת הסיום שלו. יום שעבר משלימים בלחיצה על השבב שלו בלוח.</p>' +
      '<p>האיחור נמדד מהכניסה הראשונה, יציאה מוקדמת מהיציאה האחרונה, וזמן מחוץ לסדר מכל יציאה שעברה את סף ' +
      'היציאה הקצרה. הכל נחתך לשעות הסדר הרשמיות.</p></div>' +
      '<div class="card"><h3 class="card-title">מקרא</h3>' +
      key('s-recorded o-full', 'סדר מלא') + key('s-recorded o-late', 'איחור') +
      key('s-recorded o-split', 'יציאה באמצע') + key('s-recorded o-early', 'יציאה מוקדמת') +
      key('s-active o-open', 'בפנים עכשיו') + key('s-recorded o-void', 'רישום מחוץ לשעות הסדר') +
      '<div class="legend-row"><span class="chip s-missing legend-chip"><span class="chip-name">א</span><span>חסר</span></span><span>לא נרשם</span></div>' +
      '<div class="legend-row"><span class="chip s-absent legend-chip"><span class="chip-name">א</span><span>חיסור</span></span><span>סומן כחיסור</span></div>' +
      '<p class="hint">נקודה בפינת שבב אומרת שיש עליו הערה; ✦ ליד תאריך אומר שתקופה קובעת את שעותיו.</p></div>' +
      '<p class="hint">שמירת סדרים · רישום ומעקב אישי אחר סדרי הלימוד. כל הנתונים נשמרים במחשב זה בלבד.</p>';
    $('scrim').classList.remove('is-hidden');
    var close = $('panel-close');
    if (close && close.focus) close.focus();
  }
  $('about-btn').addEventListener('click', openHelp);
})();
