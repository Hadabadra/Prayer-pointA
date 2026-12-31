/* אברך — הטלפון בשקט או ברטט בזמן הלימוד. conf.chPf: '' | 'silent' | 'vibrate'. conf.chPfW: '' בשעות הסדרים | 'in' אחרי שנרשמה כניסה.
   ההעברה נעשית ב״אחת שאלתי״ 1.0.20 (/phone/profile), ורק חלק מהטלפונים מקבלים אותה. כשהטלפון אינו מקבל: תזכורת בתחילת הסדר ובסופו.
   x:pf = { m: המצב שהופעל, ok: הטלפון קיבל } */
'use strict';

var PF = (function () {
  var N = { silent: 'שקט', vibrate: 'רטט', normal: 'צלצול' }, busy = false, bg = false;
  function conf() { return A.peek('a:conf') || {}; }
  // האם עכשיו זמן לימוד, לפי הבחירה
  function on() {
    var c = conf(), n = A.nowMin(), k = A.today(), kn = A.keyOf(new Date()); if (kn !== k) n += 1440;
    return SD.on(k).some(function (s0) {
      var s = SD.eff(k, s0), r = SD.rec(k, s.id), a = A.toMin(s.from), b = A.toMin(s.to); if (r.abs) return false; if (s.kind === 'flex') return c.chPfW === 'in' && !!r.open; if (a == null || b == null) return false; if (b < a) b += 1440;
      return c.chPfW === 'in' ? !!r.in && !r.out && n < b : n >= a && n < b && !r.out;
    });
  }
  async function send(mode) { var p = ((await A.get('x:cont', {})) || {}).phone; await EN.call('/phone/profile', p ? { mode: mode, id: p.id } : { mode: mode }, 60000); }
  // הסימן ל״אחת שאלתי״ 1.0.21 שהתוסף חי. כשהוא נפסק, היא ממשיכה במקומנו
  async function tick() {
    if (bg) { A.fresh(); await A.get('a:conf', {}); } var c = conf(); if (c.chPf && A.has() && !window.AVRECH_STANDALONE) EN.call('/phone/watch/alive', {}, 5000).catch(function () {}); if (busy || !A.has() || window.AVRECH_STANDALONE) return; var st = (await A.call('storage.get', { key: 'x:pf' })) || {}; if (!c.chPf && !st.m || EN.quiet()) return; busy = true;
    try {
      await SD.load([A.today()]); var want = c.chPf && on() ? c.chPf : ''; if (want === (st.m || '')) return; var was = st; st = { m: want, ok: false }; await A.call('storage.set', { key: 'x:pf', value: st });
      try { await send(want || 'normal'); st.ok = true; await A.call('storage.set', { key: 'x:pf', value: st }); } catch (e) {}
      if (want && !st.ok) say('מתחיל הלימוד. להעביר את הטלפון ל' + N[want]); else if (!want && !st.ok) say('הסדר הסתיים. אפשר להחזיר את הטלפון לצלצול' + (was.ok ? ', כי הוא לא חזר מעצמו' : '')); else if (want) say('הטלפון הועבר ל' + N[want]);
    } finally { busy = false; }
  }
  function say(t) { A.raw('notifications.showInApp', { message: 'אברך: ' + t, type: 'info' }); if (document.hidden) A.raw('notifications.sendSystem', { title: 'אברך', body: t }); }
  async function test() {
    var m = conf().chPf || 'silent', L = { offline: 1, unpaired: 1, forbidden: 1 }; try { await EN.ensure(); A.toast('מנסה להעביר את הטלפון…'); await send(m); } catch (e) { return A.dialog('הטלפון לא הועבר', '<p>' + (L[e.code] ? A.esc(EN.why(e)) : e.code === 'not_found' ? 'צריך לעדכן את ״אחת שאלתי״ לגרסה 1.0.20.' : 'הטלפון הזה אינו מקבל פקודה כזאת מהמחשב. ״אברך״ יזכיר בתחילת הלימוד ובסופו.') + '</p>', [['סגירה', '']]); }
    var r = await A.dialog('הטלפון אישר', '<p>הטלפון אישר שעבר ל' + N[m] + '. כדאי לבדוק בו שהמצב באמת השתנה.</p>', [['להשאיר', ''], ['להחזיר לצלצול', 'ok']]); if (r.v === 'ok') send('normal').catch(function () {});
  }
  function html(sel) { var c = conf(); return '<h4>הטלפון בזמן הלימוד</h4><p class="ch-set" id="ph-pf">' + sel('chPf', 'להעביר את הטלפון', [['', 'לא'], ['silent', 'לשקט'], ['vibrate', 'לרטט']]) + (c.chPf ? sel('chPfW', 'מתי', [['', 'בשעות הסדרים'], ['in', 'אחרי שנרשמה כניסה לסדר']]) + '<button type="button" class="a-btn is-s" data-ph="pf">ניסיון עכשיו</button>' : '') + '</p><p class="muted">ניסיוני: רק חלק מהטלפונים מקבלים את הפקודה מהמחשב, וזה עוד לא נבדק בטלפון אמיתי. בשאר הטלפונים תופיע תזכורת בתחילת הלימוד ובסופו. צריך ״אחת שאלתי״ 1.0.20. עם 1.0.21 ההעברה לפי שעות הסדרים נמשכת גם כשאוצריא סגורה.</p>'; }
  // העמוד ומופע הרקע רצים יחד: הרקע מתחיל חצי דקה אחרי העמוד, ומוצא שכבר טופל
  function start(inBg) { bg = !!inBg; setTimeout(function () { var f = function () { tick().catch(function () {}); }; f(); setInterval(f, 60000); }, bg ? 39000 : 9000); }
  return { html: html, test: test, tick: tick, on: on, start: start };
})();
