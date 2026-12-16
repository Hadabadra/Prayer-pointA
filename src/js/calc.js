/* ---------------------------------------------------------------------------
   Calculation engine.

   The spec insists on one thing above all: lateness, early departure, and
   mid-seder absence are three independent quantities that must never bleed into
   each other. Everything here is built around keeping them separate, and around
   clamping all reasoning to the official seder window so arriving early or
   staying late can never inflate a total.

   Times are integer minutes past midnight. Events are a flat chronological list
   of {k:'in'|'out', t:'HH:MM'}; a trailing 'in' with no 'out' means the user is
   currently inside the seder.
--------------------------------------------------------------------------- */

'use strict';

var Calc = (function () {

  function toMinutes(hhmm) {
    if (typeof hhmm !== 'string') return null;
    var p = hhmm.split(':');
    if (p.length !== 2) return null;
    var h = parseInt(p[0], 10), m = parseInt(p[1], 10);
    if (isNaN(h) || isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
    return h * 60 + m;
  }

  function toHHMM(mins) {
    if (mins == null) return '';
    var m = Math.max(0, Math.round(mins));
    return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  }

  /**
   * A duration as 'H.MM' - hours before the dot, minutes after it.
   *
   * Not decimal hours: 90 minutes is 1.30, an hour and thirty, not 1.5. This is
   * the way the user writes a time, and it is used for every duration in the
   * plugin so that two numbers on the screen always mean the same thing.
   */
  function formatHM(mins) {
    var m = Math.max(0, Math.round(mins || 0));
    return Math.floor(m / 60) + '.' + String(m % 60).padStart(2, '0');
  }

  /**
   * A duration that was taken *off* the seder - lateness, an early departure,
   * time spent outside - carries a minus. On a calendar cell the number stands
   * alone with no label, so the sign is the only thing saying which direction
   * it points; a plus there read as though the time had been earned.
   */
  function formatDeficit(mins) {
    var m = Math.max(0, Math.round(mins || 0));
    // The leading U+200E (left-to-right mark) is not decoration. Inside Hebrew
    // text the bidi algorithm treats a minus between a word and a number as a
    // right-to-left character and draws it on the number's *right*: "1.00-".
    // A strong LTR mark before it anchors the sign to the left where it belongs,
    // and it works the same in HTML and in an Excel cell, so every place that
    // shows a deficit gets it for free rather than each remembering to wrap.
    return (m ? '‎-' : '') + formatHM(m);
  }

  /**
   * Structural validation of an event list (spec section 20).
   * Returns an array of human-readable problems; empty means valid.
   */
  function validateEvents(events) {
    var errors = [];
    if (!events || !events.length) return errors;
    var prev = null;
    for (var i = 0; i < events.length; i++) {
      var e = events[i];
      var t = toMinutes(e.t);
      if (t == null) {
        errors.push('שעה לא תקינה: ' + (e.t || '(ריק)'));
        continue;
      }
      var expected = (i % 2 === 0) ? 'in' : 'out';
      if (e.k !== expected) {
        errors.push(expected === 'in'
          ? 'חסרה כניסה לפני היציאה ב־' + e.t
          : 'חסרה יציאה לפני הכניסה ב־' + e.t);
      }
      // Only a decreasing time is invalid. Two records in the same minute are
      // legitimate - stepping out and straight back in during a single minute
      // is a zero-length gap, not a contradiction - and rejecting it would
      // punish the user for tapping both buttons quickly.
      if (prev != null && t < prev) {
        errors.push('סדר הזמנים אינו כרונולוגי: ' + e.t + ' מוקדם מהרישום שלפניו');
      }
      prev = t;
    }
    return errors;
  }

  /** Pairs of [inMinutes, outMinutes]; a trailing open entry gets out = null. */
  function toSegments(events) {
    var segs = [];
    for (var i = 0; i < events.length; i += 2) {
      var a = toMinutes(events[i] && events[i].t);
      var b = events[i + 1] ? toMinutes(events[i + 1].t) : null;
      if (a != null) segs.push([a, b]);
    }
    return segs;
  }

  function isOpen(events) {
    return !!(events && events.length && events.length % 2 === 1);
  }

  /**
   * Pick the lateness grade for a raw lateness in minutes.
   * Grades are ordered bands; the last may have maxMinutes null (open-ended).
   * Exactly one band matches - a lateness is never counted in two grades.
   */
  function gradeFor(grades, rawLateMinutes) {
    if (!grades || !grades.length) return null;
    for (var i = 0; i < grades.length; i++) {
      var g = grades[i];
      if (g.maxMinutes == null || rawLateMinutes <= g.maxMinutes) {
        return { index: i, grade: g };
      }
    }
    return { index: grades.length - 1, grade: grades[grades.length - 1] };
  }

  /**
   * Evaluate one seder.
   *
   * `def` is { start:'HH:MM', end:'HH:MM', shortExitMinutes:Number, grades:[...] }.
   * `record` is { events:[...], absent:Bool, note:String }.
   * `nowMinutes` closes an open segment for live display only; it is never
   * written back, so a seder in progress reports honest running totals.
   */
  function evaluate(def, record, nowMinutes) {
    var start = toMinutes(def.start);
    var end = toMinutes(def.end);
    var events = (record && record.events) || [];
    var out = {
      hasRecord: events.length > 0,
      open: isOpen(events),
      lateRaw: 0,
      lateMinutes: 0,
      gradeIndex: null,
      gradeName: null,
      isLate: false,
      earlyLeaveMinutes: 0,
      outsideMinutes: 0,
      shortExitMinutes: 0,
      studyMinutes: 0,
      firstIn: null,
      lastOut: null,
      // The stretches actually spent inside the seder, short breaks healed
      // over. What the detail table prints instead of a first-in/last-out
      // pair, which reads as one unbroken sitting even when it was not.
      presence: [],
      presenceOpen: false,
      // A record that never overlaps the official window: counted as nothing,
      // and flagged so the UI can say so instead of showing a 5-hour lateness.
      noOverlap: false,
      errors: validateEvents(events),
      warnings: []
    };
    if (start == null || end == null || end <= start) {
      out.errors.push('שעות הסדר אינן מוגדרות כראוי');
      return out;
    }
    if (!events.length) return out;

    var segs = toSegments(events);

    // Close an open segment at "now" so a live seder shows running numbers,
    // but never past the official end - staying late adds nothing.
    var liveIndex = -1;
    if (segs.length && segs[segs.length - 1][1] == null) {
      var live = (nowMinutes == null) ? null : Math.min(nowMinutes, end);
      segs[segs.length - 1][1] = live;
      if (segs[segs.length - 1][1] == null) segs.pop();
      else liveIndex = segs.length - 1;
    }
    if (!segs.length) return out;

    // Clamp every segment into the official window. Early arrival and late
    // departure are discarded here, once, so nothing downstream re-adds them.
    var clamped = [];
    // Whether the segment still running survived the clamp. `open` only says
    // the events end on an arrival; this says the last stretch printed is that
    // arrival, which is a different thing on a record closed at "now" and on
    // one whose live segment fell outside the window and was dropped.
    var liveClamped = false;
    for (var i = 0; i < segs.length; i++) {
      var a = Math.max(segs[i][0], start);
      var b = Math.min(segs[i][1], end);
      // The live segment is allowed to be zero minutes long: the user pressed
      // "הגעתי" this very minute and the clock has not moved yet. Dropping it
      // emptied `clamped` and the record was declared outside the seder hours
      // - for the first minute after arriving, which is exactly when the user
      // is looking at it. A closed zero-length segment survives too when its
      // minute lies inside the window: הגעתי and יצאתי in the same minute is
      // a pair validateEvents accepts, and dropping it here deleted the
      // arrival - the day then began at the return from the "break" and read
      // as late. One at the very end (13:00 sharp for a seder that ended at
      // 13:00) or wholly before the start stays dropped: that really is outside.
      var inside = segs[i][0] >= start && segs[i][0] < end;
      if (b > a || (b === a && (i === liveIndex || inside))) {
        clamped.push([a, b]);
        if (i === liveIndex) liveClamped = true;
      }
    }

    out.firstIn = segs[0][0];
    out.lastOut = segs[segs.length - 1][1];

    // Nothing inside the window - the user was there at 14:30 for a seder that
    // ended at 13:00, or tapped the wrong seder in the morning. Grading that as
    // "5.30 late" or "6.30 early" would be arithmetic without meaning, so the
    // deficits stay zero and the record is flagged for the UI to explain.
    if (!clamped.length) {
      // Except when the user is sitting there waiting for it to start: arriving
      // early and punching in leaves an open segment that has not reached the
      // window yet. Nothing has been earned, but nothing is wrong either, and
      // telling someone already in their seat that their record "does not count"
      // is both alarming and false - it starts counting the minute the seder does.
      if (liveIndex >= 0 && segs[liveIndex][1] <= start) return out;
      out.noOverlap = true;
      out.warnings.push('הרישום כולו מחוץ לשעות הסדר (' + def.start + '–' + def.end + ') ולכן אינו נספר');
      return out;
    }

    // --- lateness: first arrival vs official start, then the grace band
    // Measured on the clamped list, not the raw one. A stray pair recorded
    // outside the window - the wrong seder tapped at 07:00, a leftover morning
    // record - was already discarded above as contributing nothing, so letting
    // it stand in as "the arrival" would wipe out a real hour of lateness.
    var rawLate = Math.max(0, clamped[0][0] - start);
    out.lateRaw = rawLate;
    var g = gradeFor(def.grades, rawLate);
    if (g) {
      out.gradeIndex = g.index;
      out.gradeName = g.grade.name || null;
      // Arriving exactly on time is never late, whatever the first band says -
      // otherwise deleting the grace band would turn every punctual day red.
      out.isLate = rawLate > 0 && !!g.grade.isLate;
    } else {
      out.isLate = rawLate > 0;
    }
    // Inside the grace band nothing is recorded at all - not even the real
    // minutes - because the user declared that window as "not late".
    out.lateMinutes = out.isLate ? rawLate : 0;

    // --- early departure: official end vs final departure
    // Only once the user has actually left. While a segment is still open the
    // gap to the end of the seder is time they have not spent yet, not time
    // they skipped - reporting it as an early departure accuses them of
    // something they have not done, and the number shrinks every minute.
    // The departure is read off the clamped list for the same reason as the
    // arrival: a record that lies past the end of the seder is not a departure
    // from it, and treating it as one turned a real early leave into zero.
    var lastInside = clamped[clamped.length - 1][1];
    out.earlyLeaveMinutes = out.open ? 0 : Math.max(0, end - Math.min(lastInside, end));

    // --- mid-seder gaps, each judged on its own
    var threshold = def.shortExitMinutes || 0;
    var counted = 0, shortTotal = 0;
    for (var j = 0; j < clamped.length - 1; j++) {
      var gap = clamped[j + 1][0] - clamped[j][1];
      if (gap <= 0) continue;
      // Short exits are never summed together - three 4-minute breaks are
      // three short breaks, not one 12-minute absence.
      if (gap <= threshold) shortTotal += gap;
      else counted += gap;
    }
    out.outsideMinutes = counted;
    out.shortExitMinutes = shortTotal;

    // The same stretches, cut at the gaps that were counted and only at those.
    // A short exit is forgiven by every total above, so letting it split a
    // stretch here would have the detail contradict the numbers beside it.
    for (var p = 0; p < clamped.length; p++) {
      var prev = out.presence.length ? out.presence[out.presence.length - 1] : null;
      if (prev && clamped[p][0] - prev[1] <= threshold) { prev[1] = clamped[p][1]; continue; }
      out.presence.push([clamped[p][0], clamped[p][1]]);
    }
    out.presenceOpen = liveClamped;

    // --- study time: presence inside the window, with short breaks forgiven
    if (clamped.length) {
      var span = clamped[clamped.length - 1][1] - clamped[0][0];
      out.studyMinutes = Math.max(0, span - counted);
    }
    return out;
  }

  /**
   * Status of a seder cell (spec section 39).
   * `dayKey` is 'YYYY-MM-DD'; `todayKey` and `nowMinutes` locate the present.
   */
  function statusOf(def, record, dayKey, todayKeyStr, nowMinutes, isNoSederDay) {
    // "No seder today" describes an empty day. A day the user actually wrote
    // something on is not empty, whatever the timetable says now - marking it
    // noSeder would hide a real record behind a setting changed afterwards, and
    // there would be no way back to it. Records outrank the calendar.
    var written = !!(record && ((record.events && record.events.length) || record.absent || record.note));
    if (isNoSederDay && !written) return 'noSeder';
    // An absence is a deliberate statement and outranks whatever else is on the
    // record: the seder took place and the user was not there. That is a
    // different fact from "no record yet", so it is counted separately rather
    // than folded into it. Whatever the reason was belongs in the note - a seder
    // is a fixed obligation, so there is no such thing as one that "did not
    // happen"; there is only a day the user was not there and why.
    if (record && record.absent) return 'absent';
    var hasEvents = record && record.events && record.events.length;
    if (hasEvents && isOpen(record.events) && dayKey === todayKeyStr) return 'active';
    if (hasEvents) return 'recorded';
    if (dayKey > todayKeyStr) return 'future';
    if (dayKey === todayKeyStr) {
      var start = toMinutes(def.start);
      if (nowMinutes != null && start != null && nowMinutes < start) return 'future';
    }
    return 'missing';
  }

  /**
   * Roll a set of evaluated sedarim into the monthly totals.
   * `entries` is a list of { evaluation, status, def }.
   */
  function summarize(entries, grades) {
    var s = {
      days: 0,
      recorded: 0,
      missing: 0,
      absent: 0,
      noSeder: 0,
      noOverlap: 0,
      lateCount: 0,
      lateMinutes: 0,
      earlyLeaveMinutes: 0,
      outsideMinutes: 0,
      shortExitMinutes: 0,
      studyMinutes: 0,
      gradeCounts: []
    };
    var i;
    for (i = 0; i < (grades || []).length; i++) s.gradeCounts.push(0);

    for (i = 0; i < entries.length; i++) {
      var e = entries[i];
      if (e.status === 'noSeder') { s.noSeder++; continue; }
      // Before the plugin started keeping score there was nothing to keep.
      if (e.status === 'future' || e.status === 'untracked') continue;
      // An absence still counts as a seder that was supposed to happen, so it
      // belongs in `days` - it just contributes no study time.
      s.days++;
      if (e.status === 'absent') { s.absent++; continue; }
      if (e.status === 'missing') { s.missing++; continue; }
      var v = e.evaluation;
      // A record that never touched the official window was deliberately graded
      // as nothing, so counting it among the sedarim that were kept would credit
      // the user for a day that contributed no minute and no grade. The day
      // itself still stands - the seder was required and something was written.
      if (v && v.noOverlap) { s.noOverlap++; continue; }
      s.recorded++;
      s.lateMinutes += v.lateMinutes;
      s.earlyLeaveMinutes += v.earlyLeaveMinutes;
      s.outsideMinutes += v.outsideMinutes;
      s.shortExitMinutes += v.shortExitMinutes;
      s.studyMinutes += v.studyMinutes;
      if (v.isLate) s.lateCount++;
      // Each lateness lands in exactly one band, including the "not late" one,
      // so the grade counts always sum to the number of recorded sedarim.
      if (v.gradeIndex != null && s.gradeCounts[v.gradeIndex] != null) {
        s.gradeCounts[v.gradeIndex]++;
      }
    }
    return s;
  }

  function addSummaries(a, b) {
    var s = {};
    var keys = ['days', 'recorded', 'missing', 'absent', 'noSeder', 'noOverlap',
                'lateCount', 'lateMinutes', 'earlyLeaveMinutes', 'outsideMinutes',
                'shortExitMinutes', 'studyMinutes'];
    for (var i = 0; i < keys.length; i++) s[keys[i]] = (a[keys[i]] || 0) + (b[keys[i]] || 0);
    // Grade bands are defined per seder and are not comparable across sedarim,
    // so the combined view deliberately carries no merged grade breakdown.
    s.gradeCounts = null;
    return s;
  }

  return {
    toMinutes: toMinutes,
    toHHMM: toHHMM,
    formatHM: formatHM,
    formatDeficit: formatDeficit,
    validateEvents: validateEvents,
    toSegments: toSegments,
    isOpen: isOpen,
    gradeFor: gradeFor,
    evaluate: evaluate,
    statusOf: statusOf,
    summarize: summarize,
    addSummaries: addSummaries
  };
})();
