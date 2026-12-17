/* Background instance entry point.
 *
 * Everything here exists to answer one question at the right moments: has a
 * seder started that the user has not recorded an arrival for. This instance is
 * raised by the triggers declared under `contributes.startup.activationEvents`
 * in the manifest - Otzaria finishing its own startup, and the two "somebody is
 * at the keyboard" events - which buys the two things the reminder needs: a
 * clock of its own, and a listener for the tap on the message it shows.
 *
 * Three things wake the check, and each covers a case the others miss:
 *
 *   plugin.boot   Otzaria was opened (the `app.startup` trigger). Covers the
 *                 case the feature was asked for - first thing after turning
 *                 the computer on, mid-seder.
 *   the timer     Fires at the minute the next seder begins, for the user who
 *                 opened Otzaria before it and left the app running.
 *   user movement navigation.changed and reader.current_ref_changed say
 *                 "somebody is at the keyboard". A machine that slept through
 *                 the timer is caught here, at the user's first move back. From
 *                 0.9.98 these are also activation triggers: if the host has
 *                 shut this instance down, the same events raise it again and
 *                 `plugin.boot` runs the check before the event itself does.
 *
 * Only user movement passes `present`. The first two put the question up as
 * they always did - that is what reaches someone reading the same page without
 * moving - but nothing tells them whether anyone could see it: the host draws
 * it inside its own window for six seconds and calls it shown even when that
 * window is minimised, hidden, or on a screen asleep. So what they put up is
 * marked not seen, and the user's next move puts it up once more (see
 * Reminder.check).
 *
 * The timer is re-armed rather than left to run long: a laptop that sleeps
 * stretches a pending timeout by however long it was away, so no single
 * timeout is trusted for more than a few minutes and each one re-plans from the
 * clock it wakes up to.
 *
 * Nothing this instance must remember lives only in a JS variable. From 0.9.98
 * the host may shut a background instance down after about three minutes
 * without an API call, or evict it to make room for another plugin's; the mark
 * saying which seder has already been asked about is therefore kept in
 * storage (see Reminder), and everything else here is recomputed on boot.
 */
(function () {

  // The longest a single timeout is allowed to be. Short enough that a machine
  // waking from sleep re-plans quickly - and short enough that a timetable the
  // user edited in the visible tab is picked up within the minute. It was five
  // minutes until a seder moved to a minute away went unnoticed for the whole
  // five: this instance is never told about a settings change, so the cap is
  // the only thing that brings it back to read them.
  var MAX_SLEEP_MS = 60000;
  var timer = null;

  /**
   * Sleep until the next thing worth looking at: the start of the next seder
   * today, or the cap, whichever comes first.
   *
   * Falls back to the cap whenever the answer is not knowable yet - before the
   * settings have been read, or once the day's sedarim are behind us, where the
   * next event of interest is tomorrow and the cap will walk us there.
   */
  async function plan() {
    if (timer) clearTimeout(timer);
    var wait = MAX_SLEEP_MS;
    try {
      var s = Model.getSettings();
      if (s) {
        var now = Reminder.nowMinutes();
        var dayKey = Hebcal.todayKey();
        var enabled = !!(s.reminder && s.reminder.enabled);
        var running = enabled && Reminder.windowNow(dayKey, now);
        var start = enabled ? Reminder.nextStart(dayKey, now) : null;
        // Nothing left to say today - the last seder is over, the day has none,
        // or the reminder is off. The minute-by-minute read that keeps this
        // instance awake is only worth paying while a seder is ahead; the rest
        // of the time the host is told the work is done and puts the instance
        // to sleep. The user's next movement, or Otzaria's startup, raises it
        // again, and boot re-reads everything.
        if (!running && start === null) {
          await Otzaria.call('plugin.backgroundDone');
          return;
        }
        // Measured to the second, not to the minute. `now` is whole minutes, so
        // planning at 09:13:40 for a 09:14 seder used to mean a 65-second sleep
        // landing at 09:14:45 - most of the opening minute already gone. The
        // seconds already spent in this minute come off the wait, and the few
        // added back put the wake-up just past the boundary, where the seder
        // has genuinely begun.
        if (start !== null) {
          var sec = new Date().getSeconds();
          wait = Math.min(wait, (start - now) * 60000 - sec * 1000 + 3000);
        }
      }
    } catch (e) {
      // Settings unreadable - the cap alone is a perfectly good schedule.
      if (typeof console !== 'undefined' && console.error) console.error('reminder plan', e);
    }
    timer = setTimeout(tick, Math.max(1000, wait));
  }

  async function tick() {
    await Reminder.wake(false, false);
    plan();
  }

  Otzaria.on('plugin.boot', async function () {
    // 3.0.0 (הרחבות): הגעה אוטומטית בפתיחת אוצריא בזמן סדר (אם הופעל), והתראות יעד/מבחן/ירידה
    if (window.SDX) { try { await SDX.autoArrival(); } catch (e) {} SDX.alerts(true).catch(function () {}); }
    if (window.KL) { KL.bgBoot().catch(function () {}); }
    await Reminder.wake(true, false);
    plan();
  });
  Otzaria.on('navigation.changed', function () { Reminder.wake(false, true); });
  Otzaria.on('reader.current_ref_changed', function () { Reminder.wake(false, true); });
  Otzaria.on('reader.toolbar_item_clicked', function (d) { if (window.KL) KL.toolbar(d).catch(function () {}); });
  Otzaria.on('ui.messageClicked', function (data) {
    Reminder.handleTap(data).catch(function (e) {
      if (typeof console !== 'undefined' && console.error) console.error('reminder tap', e);
    });
  });
})();
