/* ---------------------------------------------------------------------------
   Hebrew <-> Gregorian conversion.

   Why local arithmetic instead of the host API: calendar.getJewishDate converts
   only the date currently selected in Otzaria - it takes no date argument. A
   month grid needs ~30 conversions plus reverse lookup (which Gregorian days
   make up Elul?), which that API cannot answer at all. The arithmetic here is
   the standard molad-based algorithm, is fully offline, costs no RPC calls, and
   avoids requesting the calendar.read permission for something we can compute.

   Internal month numbering starts at Tishrei = 1, matching the year boundary,
   and runs to 12 in a regular year or 13 in a leap year.
--------------------------------------------------------------------------- */

'use strict';

var Hebcal = (function () {

  var MONTHS_REGULAR = [null, 'תשרי', 'חשוון', 'כסלו', 'טבת', 'שבט', 'אדר',
                        'ניסן', 'אייר', 'סיוון', 'תמוז', 'אב', 'אלול'];
  var MONTHS_LEAP    = [null, 'תשרי', 'חשוון', 'כסלו', 'טבת', 'שבט', 'אדר א׳',
                        'אדר ב׳', 'ניסן', 'אייר', 'סיוון', 'תמוז', 'אב', 'אלול'];

  // Months that always run 30 days. The rest are 29, except Cheshvan and
  // Kislev, which flex to make the year come out to a legal length.
  var LONG_MONTHS = ['תשרי', 'שבט', 'אדר א׳', 'ניסן', 'סיוון', 'אב'];

  function isLeapYear(y) {
    return ((y * 7 + 1) % 19) < 7;
  }

  function monthsInYear(y) {
    return isLeapYear(y) ? 13 : 12;
  }

  function monthNames(y) {
    return isLeapYear(y) ? MONTHS_LEAP : MONTHS_REGULAR;
  }

  function monthName(y, m) {
    return monthNames(y)[m];
  }

  /** Days elapsed from the epoch to 1 Tishrei of `y`, before the postponements. */
  function elapsedDaysRaw(y) {
    var months = Math.floor((235 * y - 234) / 19);
    var parts  = 12084 + 13753 * months;
    var day    = months * 29 + Math.floor(parts / 25920);
    // Molad Zaken / Lo ADU Rosh: never let 1 Tishrei fall on Sun, Wed or Fri.
    if (((3 * (day + 1)) % 7) < 3) day++;
    return day;
  }

  /** Postponement so no year is an illegal length (356 or 382 days). */
  function elapsedDays(y) {
    var last = elapsedDaysRaw(y - 1);
    var cur  = elapsedDaysRaw(y);
    var next = elapsedDaysRaw(y + 1);
    if (next - cur === 356) return cur + 2;
    if (cur - last === 382) return cur + 1;
    return cur;
  }

  function daysInYear(y) {
    return elapsedDays(y + 1) - elapsedDays(y);
  }

  function isLongCheshvan(y) { return daysInYear(y) % 10 === 5; }
  function isShortKislev(y)  { return daysInYear(y) % 10 === 3; }

  function daysInMonth(y, m) {
    var name = monthName(y, m);
    if (name === 'חשוון') return isLongCheshvan(y) ? 30 : 29;
    if (name === 'כסלו')  return isShortKislev(y)  ? 29 : 30;
    return LONG_MONTHS.indexOf(name) >= 0 ? 30 : 29;
  }

  // -------------------------------------------------------------- absolute
  // "Absolute" (Rata Die) = days since the proleptic Gregorian 31 Dec, 1 BCE,
  // so absolute 1 is 1 Jan of year 1. Both calendars convert through it.

  var CUMULATIVE_DAYS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];

  function isGregLeap(y) {
    return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  }

  function gregToAbsolute(y, m, d) {
    var abs = 365 * (y - 1) +
              Math.floor((y - 1) / 4) -
              Math.floor((y - 1) / 100) +
              Math.floor((y - 1) / 400) +
              CUMULATIVE_DAYS[m - 1] + d;
    if (m > 2 && isGregLeap(y)) abs += 1;
    return abs;
  }

  function absoluteToGreg(abs) {
    // Estimate the year low, then walk forward - at most a couple of steps.
    var y = Math.floor(abs / 366);
    while (abs >= gregToAbsolute(y + 1, 1, 1)) y++;
    var m = 1;
    while (m < 12 && abs >= gregToAbsolute(y, m + 1, 1)) m++;
    var d = abs - gregToAbsolute(y, m, 1) + 1;
    return { year: y, month: m, day: d };
  }

  // Days elapsed before absolute date 1. elapsedDays() counts the days that
  // precede 1 Tishrei, so 1 Tishrei of year y sits at elapsedDays(y) + 1 - epoch;
  // the constant is 1373428 rather than the 1373429 quoted for formulations that
  // fold that +1 in elsewhere. Verified against the anchors in _hebcal_test.html.
  var HEBREW_EPOCH_OFFSET = 1373428;

  function hebToAbsolute(y, m, d) {
    var dayOfYear = d;
    for (var i = 1; i < m; i++) dayOfYear += daysInMonth(y, i);
    return elapsedDays(y) + dayOfYear - HEBREW_EPOCH_OFFSET;
  }

  function absoluteToHeb(abs) {
    // Start below the answer and advance; elapsedDays is monotonic in y.
    var y = Math.floor((abs + HEBREW_EPOCH_OFFSET) / 366);
    while (hebToAbsolute(y + 1, 1, 1) <= abs) y++;
    var m = 1;
    var total = monthsInYear(y);
    while (m < total && hebToAbsolute(y, m + 1, 1) <= abs) m++;
    var d = abs - hebToAbsolute(y, m, 1) + 1;
    return { year: y, month: m, day: d, monthName: monthName(y, m) };
  }

  // ------------------------------------------------------------ public API
  // Dates cross this boundary as 'YYYY-MM-DD' local strings, never as Date
  // objects and never through toISOString(), which would shift the day.

  function ymdToKey(y, m, d) {
    return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }

  function keyToYmd(key) {
    var p = key.split('-');
    return { year: +p[0], month: +p[1], day: +p[2] };
  }

  function todayKey() {
    var n = new Date();
    return ymdToKey(n.getFullYear(), n.getMonth() + 1, n.getDate());
  }

  function keyToAbsolute(key) {
    var g = keyToYmd(key);
    return gregToAbsolute(g.year, g.month, g.day);
  }

  function absoluteToKey(abs) {
    var g = absoluteToGreg(abs);
    return ymdToKey(g.year, g.month, g.day);
  }

  /** Day of week, 0 = Sunday, for a 'YYYY-MM-DD' key. */
  function weekday(key) {
    return keyToAbsolute(key) % 7;
  }

  function hebrewOf(key) {
    return absoluteToHeb(keyToAbsolute(key));
  }

  /** Gematria form of a day/year number, e.g. 15 -> 'ט״ו'. */
  var GEM_ONES = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'];
  var GEM_TENS = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'];
  var GEM_HUNDREDS = ['', 'ק', 'ר', 'ש', 'ת'];

  function gematria(n, withPunctuation) {
    var out = '';
    var v = n;
    while (v >= 400) { out += 'ת'; v -= 400; }
    if (v >= 100) { out += GEM_HUNDREDS[Math.floor(v / 100)]; v %= 100; }
    // 15 and 16 are written טו/טז, never as the Divine Name.
    if (v === 15) { out += 'טו'; v = 0; }
    else if (v === 16) { out += 'טז'; v = 0; }
    else {
      if (v >= 10) { out += GEM_TENS[Math.floor(v / 10)]; v %= 10; }
      if (v > 0) out += GEM_ONES[v];
    }
    if (withPunctuation === false) return out;
    if (out.length === 1) return out + '׳';
    return out.slice(0, -1) + '״' + out.slice(-1);
  }

  /** Hebrew year without the millennium, e.g. 5786 -> 'תשפ״ו'. */
  function hebrewYearLabel(y) {
    return gematria(y % 1000, true);
  }

  /**
   * All days of a month as 'YYYY-MM-DD' keys.
   * `kind` is 'hebrew' or 'gregorian'; for Hebrew, y/m are Hebrew year/month.
   */
  function monthDays(kind, y, m) {
    var keys = [];
    var i;
    if (kind === 'hebrew') {
      var len = daysInMonth(y, m);
      var start = hebToAbsolute(y, m, 1);
      for (i = 0; i < len; i++) keys.push(absoluteToKey(start + i));
    } else {
      var glen = [31, isGregLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
      for (i = 1; i <= glen; i++) keys.push(ymdToKey(y, m, i));
    }
    return keys;
  }

  /** Step a month pointer by `delta` months, wrapping years correctly. */
  function shiftMonth(kind, y, m, delta) {
    var yy = y, mm = m;
    var step = delta > 0 ? 1 : -1;
    var n = Math.abs(delta);
    for (var i = 0; i < n; i++) {
      mm += step;
      if (kind === 'hebrew') {
        if (mm > monthsInYear(yy)) { yy++; mm = 1; }
        else if (mm < 1) { yy--; mm = monthsInYear(yy); }
      } else {
        if (mm > 12) { yy++; mm = 1; }
        else if (mm < 1) { yy--; mm = 12; }
      }
    }
    return { year: yy, month: mm };
  }

  function monthLabel(kind, y, m) {
    if (kind === 'hebrew') return monthName(y, m) + ' ' + hebrewYearLabel(y);
    var G = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני',
             'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
    return G[m - 1] + ' ' + y;
  }

  /** The month of `kind` that contains the given Gregorian key. */
  function monthOf(kind, key) {
    if (kind === 'hebrew') {
      var h = hebrewOf(key);
      return { year: h.year, month: h.month };
    }
    var g = keyToYmd(key);
    return { year: g.year, month: g.month };
  }

  return {
    isLeapYear: isLeapYear,
    monthsInYear: monthsInYear,
    monthName: monthName,
    daysInMonth: daysInMonth,
    daysInYear: daysInYear,
    gregToAbsolute: gregToAbsolute,
    absoluteToGreg: absoluteToGreg,
    hebToAbsolute: hebToAbsolute,
    absoluteToHeb: absoluteToHeb,
    ymdToKey: ymdToKey,
    keyToYmd: keyToYmd,
    todayKey: todayKey,
    keyToAbsolute: keyToAbsolute,
    absoluteToKey: absoluteToKey,
    weekday: weekday,
    hebrewOf: hebrewOf,
    gematria: gematria,
    hebrewYearLabel: hebrewYearLabel,
    monthDays: monthDays,
    shiftMonth: shiftMonth,
    monthLabel: monthLabel,
    monthOf: monthOf
  };
})();
