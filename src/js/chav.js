/* אברך — חברותא: הקביעויות עם החברותות, חיוג דרך הטלפון שמחובר למחשב, הקלטה ותמלול.
   הקביעות עצמה היא אירוע מסוג chav ב-a:events, עם שדות נוספים: mode ('front' | 'phone' | 'pc'), phone, place.
   החיוג הישיר (1.0.15), וההקלטה (1.0.13), נעשים ב״אחת שאלתי״, והתמלול ב״קול סופר״ של חיים אליעזר שלמה, שמשרת גם את התוסף ״כתבן״.
   a:conf.chVia: '' ישיר | 'ext' תוכנה אחרת. chRec: 'auto' הקלטה בכל שיחה. chTx: '' ידני | 'live' תוך כדי | 'after' אחרי.
   a:rec = [{ id, ev, who, k: יום, t: שעה, sec, file, name, tx: התמלול }] */
'use strict';

var CH = (function () {
  var MODES = [['front', 'פנים אל פנים'], ['phone', 'בטלפון'], ['pc', 'משני מחשבים']], KS = 'http://127.0.0.1:47321', rec = null, job = null, st = {}, seq = 0;
  var PLUG = 'io.github.yehudazakesh.chavruta', PLUG_URL = 'https://otzaria.org/forum/topic/2412', KATVAN = ['ceshlomo.katvan', '6b21891582d3c9caf0e4162f'], DIB = 'https://mitmachim.top/topic/105521';
  var ERR = { no_phone: 'אין במחשב תוכנה שמחייגת. פרטים למטה, ב״מה צריך לחיוג ולהקלטה״', no_mic: 'לא נמצא מיקרופון במחשב', busy: 'כבר מתבצעת הקלטה', forbidden: 'ההקלטה לא אושרה בחלון של ״אחת שאלתי״', not_found: 'צריך לעדכן את ״אחת שאלתי״ לגרסה 1.0.13 ומעלה', bad_request: 'המספר אינו תקין', locked: 'המחשב נעול עכשיו' };
  function why(e) { return ERR[e && e.code] || EN.why(e); }
  function mode(e) { return e.mode || 'front'; }
  function digits(s) { var d = String(s || '').replace(/[^\d+]/g, ''); return /^\+?\d{3,15}$/.test(d) ? d : ''; }
  async function recs() { return (await A.get('a:rec', [])) || []; }

  function cf() { return A.peek('a:conf') || {}; }
  // ------------------------------------------------------------ שיחה ישירה: המחשב הוא הדיבורית
  var cur = null, OWN = /^(?:devmode|old_windows|windows_bug|not_setup|firewall_off|setup_failed|no_component|not_paired|phone_far|privacy|in_call|dial_failed|no_call|refused|too_many|locked|busy)$/;
  function lsay(e) { A.toast(OWN.test(e && e.code) && e.message ? e.message : e && e.code === 'forbidden' ? 'הבקשה לא אושרה בחלון של ״אחת שאלתי״' : why(e), 'error'); }
  // מחזיר true כשהחיוג הישיר מוכן, 'ext' כשצריך תוכנה אחרת, ו-false כשהמשתמש ביטל
  async function ready() {
    for (;;) {
      var s; try { s = await EN.call('/phone/line/status', {}, 15000); } catch (e) { if (e.code === 'not_found') return 'ext'; throw e; }
      if (s.ready) return true; if (s.missing === 'windows') return 'ext';
      var T = { windows_bug: ['בגרסת Windows שבמחשב יש תקלה בשיחות Bluetooth, והיא תוקנה בעדכון. מעדכנים את Windows וחוזרים לכאן.', 'לעדכון Windows', 'update'],
        devmode: ['כדי לדבר דרך המחשב בלי תוכנה אחרת, מפעילים פעם אחת ב־Windows את ״מצב מפתח״ (Developer Mode). המצב מאפשר התקנה של רכיבים שלא מהחנות של מיקרוסופט, והרכיב של ״אחת שאלתי״ הוא כזה. אפשר גם לוותר, ולחייג דרך תוכנה אחרת.', 'פתיחת ההגדרה', 'devmode'],
        setup: ['נתקין פעם אחת רכיב שיחות קטן של ״אחת שאלתי״. אחר כך החיוג נעשה מכאן, והקול ברמקול ובמיקרופון של המחשב.', 'התקנה', ''] }[s.missing] || ['הרכיב אינו מוכן', 'ניסיון נוסף', ''];
      var x = await A.dialog('חיוג מהמחשב', '<p>' + T[0] + '</p>', [['ביטול', ''], ['תמיד בתוכנה אחרת', 'ext'], [T[1], 'go']]); if (x.v === 'ext') { var c = await A.get('a:conf', {}); c.chVia = 'ext'; await A.set('a:conf', c); return 'ext'; } if (x.v !== 'go') return false;
      if (T[2]) { await EN.call('/phone/line/settings', { page: T[2] }, 15000); if ((await A.dialog('חיוג מהמחשב', '<p>אחרי שמסיימים בהגדרות של Windows, ממשיכים כאן.</p>', [['ביטול', ''], ['סיימתי, להמשיך', 'ok']])).v !== 'ok') return false; } else await slow('/phone/line/setup', {}, function (z) { return z.ready || z.missing !== s.missing; });
    }
  }
  // אוצריא מגבילה בקשה ל-120 שניות. פעולה ארוכה יותר ממשיכה ב״אחת שאלתי״, וכאן בודקים מתי הסתיימה (#210)
  async function slow(path, body, ok) { var t0 = Date.now(); try { return await EN.call(path, body, 120000); } catch (e) { if (e.code && e.code !== 'offline' || Date.now() - t0 < 100000) throw e; for (var i = 0; i < 40; i++) { await new Promise(function (r) { setTimeout(r, 5000); }); try { var s = await EN.call('/phone/line/status', {}, 15000); if (ok(s)) return s; } catch (x) {} } throw e; } }
  async function direct(d, o) {
    var r = await ready(); if (r !== true) return r; A.toast('מתחבר לטלפון ומחייג…');
    try { await slow('/phone/line/dial', { number: d }, function (z) { return !!z.call; }); }
    catch (e) { if (e.code !== 'choose_phone') throw e; var p = await CT.phone(true); if (!p) return false; await slow('/phone/line/connect', { id: p.id }, function (z) { return !!z.connected; }); await EN.call('/phone/line/dial', { number: d }, 120000); }
    cur = { n: d, who: (o && o.who) || CT.nameOf(d) || d, ev: o && o.ev, ext: (o && o.ext) || '', les: !!(o && o.les), at: Date.now(), s: { call: 'Dialing', seconds: 0 } }; PH.log(d, cur.who).catch(function () {}); var pg = cur.les ? 'lessons' : cur.ev ? 'chav' : 'phone'; if (A.cur() !== pg) await A.go(pg); else A.refresh(); watch(cur).catch(ER.log); return true;
  }
  var CALL = { Dialing: 'מחייג', Incoming: 'שיחה נכנסת', Talking: 'בשיחה', Held: 'בהמתנה' };
  function callTx(c) { var n = c.s.seconds || 0; if (c.s.hold) return 'ממתין ' + Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2) + ' · ' + HN0[c.s.hold]; return (CALL[c.s.call] || 'מחייג') + (c.s.call === 'Talking' ? ' ' + Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2) : ''); }
  async function watch(c) {
    var fails = 0, quiet = 0; while (cur === c) {
      await new Promise(function (r) { setTimeout(r, 1500); }); if (cur !== c) return; var s; try { s = await EN.call('/phone/line/status', {}, 15000); fails = 0; } catch (e) { if (++fails > 8) { DG.fault('אבד הקשר לשיחה'); break; } continue; }
      if (!s.call) { if (c.seen || ++quiet > 6) break; continue; } var was = c.s, first = s.call === 'Talking' && !c.talk; if (first) AL.hush(); c.seen = true; c.s = s; ['', 'f'].forEach(function (q) { var t = A.$('ch-call-t' + q); if (t) t.textContent = callTx(c); });
      if (first) { c.talk = true; if (c.ext) setTimeout(function () { if (cur === c && c.s.call === 'Talking' && c.ext) line('keys').catch(ER.log); }, 2500); if (cf().chRec === 'auto' && !rec && (!c.phone || s.onPc)) { c.rec = true; await start({ id: c.ev, who: c.who, les: c.les }); } } if (was.call !== s.call || was.muted !== s.muted || was.onPc !== s.onPc || was.auto !== s.auto || (was.hold || '') !== (s.hold || '')) refreshOn();
    }
    if (cur !== c) return; cur = null; paint(); await noted(c).catch(ER.log); await PH.done(c).catch(ER.log); if (rec && (c.rec || rec.n && c.n && CT.num(rec.n) === CT.num(c.n))) await stop(); else refreshOn(); if (c.seen) A.toast(c.rej ? 'השיחה נדחתה' : 'השיחה הסתיימה');
  }
  // שיחות שמגיעות דרך הטלפון, כשהמשתמש בחר להציג אותן (conf.chIn): נכנסת, או שיחה שחויגה בטלפון עצמו. צלצול לפי איש הקשר או הקבוצה, ושקט בזמן סדר (#228).
  // conf.chPop: '' תמיד | 'quiet' בלי חלונית בשעות הסדרים | 'no' בלי חלונית. conf.chStay: '' הקול של שיחה כזאת נשאר בטלפון | 'pc' עובר למחשב
  var iw = null;
  function inSeder() { var n = A.nowMin(), k = A.today(); return SD.on(k).map(function (s) { return SD.eff(k, s); }).some(function (s) { var a = A.toMin(s.from), b = A.toMin(s.to); if (s.kind === 'flex' || a == null || b == null) return false; if (b < a) b += 1440; return n >= a && n < b; }); }
  function inWatch() { if (iw || cf().chIn !== 'on' || !A.has() || window.AVRECH_STANDALONE) return; EN.call('/phone/line/status', {}, 15000).then(async function (s) { if (s.ready && !s.connected && !s.released) { var p = (await CT.load()).phone; if (p) await EN.call('/phone/line/connect', { id: p.id, auto: true }, 60000); } prefs(); }).catch(function () {}); iw = setInterval(incoming, 3000); }
  function prefs() { return EN.call('/phone/line/prefs', { stay: cf().chStay !== 'pc' }, 8000).catch(function () {}); }
  async function incoming() {
    if (cf().chIn !== 'on') { clearInterval(iw); iw = null; return; } if (cur || incoming.b) return; incoming.b = true;
    try {
      var s = await EN.call('/phone/line/status', {}, 10000); if (!s.call || cur || s.own && s.call !== 'Incoming') return; await CT.load(); var inc = s.call === 'Incoming', n = s.number || '', w = s.name || CT.nameOf(n) || n || 'מספר חסוי', g = CT.ringOf(n), foc = FC.on() && g.how !== 'ring', sed = inSeder() && g.how !== 'ring', hide = foc || cf().chPop === 'no' || cf().chPop === 'quiet' && sed, hush = hide || cf().qs === 'quiet' && sed;
      var c = cur = { n: n, who: w, ext: '', s: s, seen: true, inc: inc || s.direction === 'Incoming', phone: true, hid: hide, at: Date.now() - (s.seconds || 0) * 1000 }; A.call('storage.set', { key: 'x:inc', value: Date.now() });
      if (inc && !hush) { AL.play(g.snd || cf().chSnd || 'bell', 60, true); if (document.hidden) A.raw('notifications.sendSystem', { title: 'שיחה נכנסת', body: w }); } refreshOn(); watch(c).then(function () { AL.hush(); refreshOn(); }).catch(ER.log);
    } catch (e) {} finally { incoming.b = false; }
  }
  // חלונית השיחה: בכל עמוד שאין בו כרטיס שיחה, ובשיחה נכנסת בכל עמוד
  function paint() {
    var x = A.$('a-call'), on = cur && !cur.hid && (cur.s.call === 'Incoming' || !/^(?:chav|lessons|phone)$/.test(A.cur())); if (!on) { if (x) x.remove(); return; }
    if (!x) { x = document.createElement('div'); x.id = 'a-call'; x.setAttribute('role', 'dialog'); x.setAttribute('aria-label', 'שיחה'); x.addEventListener('click', function (e) { if (e.target.closest('[data-ln=hide]')) { cur.hid = true; AL.hush(); return paint(); } if (e.target.closest('[data-ln=min]')) { A.get('a:conf', {}).then(async function (c) { if (c.chMin) delete c.chMin; else c.chMin = true; await A.set('a:conf', c); x.dataset.c = ''; paint(); }); return; } liveClick(e).catch(ER.log); }); document.body.appendChild(x); }
    if (x.contains(document.activeElement) && document.activeElement.tagName === 'INPUT' && x.dataset.c === cur.s.call + (cur.s.hold || '')) return; x.dataset.c = cur.s.call + (cur.s.hold || ''); x.className = 'ch-on' + (cur.s.call === 'Incoming' ? ' is-in' : '') + (cf().chMin && cur.s.call !== 'Incoming' ? ' is-min' : ''); x.innerHTML = controls('f') + (rec && rec.live ? '<p id="ch-livef" class="ch-lv" aria-live="polite">' + A.esc(liveNow()) + '</p>' : '');
  }
  function refreshOn() { paint(); if (/^(?:chav|lessons|phone)$/.test(A.cur()) && !/^(?:INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) A.refresh(); }
  // כל הפעולות של שיחה, זהות בכל העמודים ובחלונית
  // f: בתוך החלונית. הכפתורים העגולים זהים בחלונית, בכרטיס שבעמוד ובחלונית של ״אחת שאלתי״ שמעל התוכנות
  function held() { return !!(cur && (cur.s.hold || cur.s.call === 'Held')); }
  var HN0 = { music: 'שומע מוזיקה', learn: 'שומע שאתם לומדים', file: 'שומע את הקובץ שלכם' };
  function controls(f) {
    var s = cur.s, st = s.call, inc = st === 'Incoming', live = st === 'Talking' || st === 'Held', hd = held(), nm = CT.nameOf(cur.n), ctx = CT.ctx(cur.n), last = !live && !s.auto ? CT.lastNote(cur.n) : '', id = f || '';
    var o = function (a, ic, t, cl, tip) { return '<button type="button" class="cl-o' + (cl ? ' ' + cl : '') + '" data-ln="' + a + '"' + (tip ? ' title="' + tip + '"' : '') + '><i>' + IC(ic) + '</i><span>' + t + '</span></button>'; }, end = o('end', 'hang', inc ? 'דחייה' : 'ניתוק', 'is-bad is-danger'), late = cur.late ? '' : o('later', 'clock', inSeder() ? 'אחרי הסדר' : 'בעוד שעה', '', 'תזכורת לחזור');
    var init = (nm || '').split(/[\s\-.]+/).filter(function (w) { return /^[א-תA-Za-z]/.test(w); }).slice(0, 2).map(function (w) { return w[0]; }).join('');
    var sub = s.auto ? 'המחשב עונה, והמתקשר שומע רק את ההודעה' : inc && ctx ? ctx : '', row = s.auto ? o('take', 'phone', 'לענות', 'is-good') + end : inc ? o('answer', 'phone', 'מענה', 'is-good', 'מענה במחשב') + o('msg', 'msg', 'הודעה', '', 'המענה האוטומטי עונה עכשיו לשיחה') + late + end :
      hd ? o('resume', 'phone', 'חזרה לשיחה', 'is-good') + (s.hold ? ['music', 'learn', 'file'].filter(function (k) { return k !== s.hold && (k !== 'file' || cf().hdFile); }).map(function (k) { return o('h:' + k, { music: 'music', learn: 'daily', file: 'file' }[k], { music: 'מוזיקה', learn: 'אני לומד', file: 'הקובץ שלי' }[k]); }).join('') : '') + end :
      live ? o('mute', 'micoff', s.muted ? 'ביטול ההשתקה' : 'השתקה', s.muted ? 'is-on' : '') + o('hold', 'pause', 'המתנה') + (rec ? o('rstop', 'rec', 'עצירת ההקלטה', 'is-on') : o('rec', 'rec', 'הקלטה')) + o('more', 'more', 'עוד', cur.more ? 'is-on' : '') + end : end;
    var more = live && !hd && !s.auto && cur.more ? '<div class="cl-b">' + o('h:music', 'music', 'מוזיקה', '', 'המתנה עם מוזיקה') + o('h:learn', 'daily', 'אני לומד', '', 'המתנה עם ההודעה שאתם באמצע ללמוד') + (cf().hdFile ? o('h:file', 'file', 'הקובץ שלי') : '') + o('h:off', 'pause', 'המתנה בשקט') + '</div><div class="cl-b">' + o('sound', s.onPc ? 'phone' : 'vol', s.onPc ? 'קול לטלפון' : 'קול למחשב') + (rec ? '' : o('rectx', 'plan', 'הקלטה ותמלול', '', 'הקלטה ותמלול תוך כדי')) + late + (cur.n && !nm ? o('add', 'chav', 'לאנשי הקשר') : '') + '</div>' : '';
    return '<div class="cl-h"><span class="cl-av" aria-hidden="true" data-i18n-skip>' + (init ? A.esc(init) : IC('phone')) + '</span><div class="cl-w"><b data-i18n-skip>' + A.esc(cur.who) + '</b><small><span class="cl-t" id="ch-call-t' + id + '">' + A.esc(callTx(cur)) + '</span>' + (sub ? ' · <span' + (s.auto ? '' : ' data-i18n-skip') + '>' + A.esc(sub) + '</span>' : live && !hd ? ' · <span>' + (s.muted ? 'מושתק' : s.onPc ? 'הקול במחשב' : 'הקול בטלפון') + '</span>' : '') + (rec ? ' · <span>מקליט</span>' : '') + (cur.who !== cur.n && cur.n && !live && !ctx ? ' · <span class="ltr">' + A.esc(cur.n) + '</span>' : '') + '</small></div>' + (f && !inc ? '<button type="button" class="a-x cl-m" data-ln="min" title="הקטנה או הגדלה" aria-label="הקטנה או הגדלה">' + IC('down') + '</button>' : '') + (f ? '<button type="button" class="a-x" data-ln="hide" title="' + (inc ? 'לענות בטלפון. החלונית נסגרת' : 'הסתרה. השיחה נמשכת') + '" aria-label="הסתרה">' + IC('x') + '</button>' : '') + '</div>' +
      (cur.late ? '<p class="cl-n">' + A.esc(cur.late) + '</p>' : last ? '<p class="cl-n"><span>בשיחה הקודמת:</span> <span data-i18n-skip>' + A.esc(last) + '</span></p>' : '') +
      (live && !s.auto ? '<input type="text" class="cl-i" id="ch-note' + id + '" maxlength="600" placeholder="הערה לשיחה, ו־Enter" aria-label="הערה לשיחה" autocomplete="off" value="' + A.esc(cur.note || '') + '">' : '') +
      '<div class="cl-b cl-main">' + row + '</div>' + more +
      (live && !hd && (cur.more || cur.ext || cur.les) ? '<div class="cl-k"><input type="text" id="ch-key' + id + '" class="ltr ch-key" size="8" maxlength="20" placeholder="שלוחה" aria-label="מקשים או שלוחה" value="' + A.esc(cur.ext) + '"><button type="button" class="a-btn is-s" data-ln="keys">הקשה</button><span class="cl-p ltr">' + '123456789*0#'.split('').map(function (k) { return '<button type="button" class="a-btn is-s" data-ln="k' + k + '">' + k + '</button>'; }).join('') + '</span></div>' : '');
  }
  async function noted(c) { var v = String(c.note || '').trim(); c.note = ''; if (v) await CT.addNote(c.n, c.who, v); return !!v; }
  document.addEventListener('input', function (e) { if (/^ch-notef?$/.test(e.target.id) && cur) cur.note = e.target.value; });
  document.addEventListener('keydown', function (e) { if (!/^ch-notef?$/.test(e.target.id) || e.key !== 'Enter' || !cur) return; e.preventDefault(); var i = e.target; noted(cur).then(function (y) { ['ch-note', 'ch-notef'].forEach(function (q) { var b = A.$(q); if (b) b.value = ''; }); if (y) i.placeholder = 'ההערה נשמרה. אפשר להוסיף עוד'; }).catch(ER.log); });
  function callHtml() { return cur ? '<section class="a-card ch-on" id="ch-call" role="status">' + controls('') + '</section>' : ''; }
  async function line(a) {
    var c = cur; if (!c) return; if (a === 'end' && c.s.call === 'Incoming') c.rej = true; try {
      if (a === 'more') { c.more = !c.more; var pg0 = A.$('a-call'); if (pg0) pg0.dataset.c = ''; return refreshOn(); }
      if (a === 'later') { var in0 = c.s.call === 'Incoming'; c.late = 'נזכיר לחזור ב־' + (await CT.later(c.n, c.who)); if (in0) { A.toast(c.late, 'ok'); return line('end'); } return refreshOn(); }
      if (a === 'msg') { AL.hush(); await PH.push(true); await EN.call('/phone/auto/now', {}, 120000); return A.toast('המחשב עונה לשיחה, ומשמיע את ההודעה'); }
      if (a === 'resume') { if (c.s.hold) { await EN.call('/phone/hold/stop', {}, 25000); c.s.hold = ''; } else { await EN.call('/phone/line/hold', { on: false }, 20000); c.s.call = 'Talking'; } return refreshOn(); }
      if (/^h:/.test(a) || a === 'hold') { var hk = a === 'hold' ? cf().hdKind || 'music' : a.slice(2); if (hk !== 'off') { A.toast('מעביר להמתנה…'); try { var hs = await EN.call('/phone/hold/start', { kind: hk }, 60000); c.s.hold = hs.on || hk; return refreshOn(); } catch (x) { if (x.code === 'no_voice' && hk === 'learn') { A.toast('ב־Windows אין קול בעברית, ולכן מושמעת מוזיקה. אפשר להקליט את ההודעה בקולכם בהגדרות הטלפון', 'error'); c.s.hold = (await EN.call('/phone/hold/start', { kind: 'music' }, 60000)).on; return refreshOn(); } if (x.code !== 'not_found') return A.toast(x.message || why(x), 'error'); if (a !== 'hold') return A.toast('להמתנה עם מוזיקה או הודעה צריך ״אחת שאלתי״ 1.0.22', 'error'); } } await EN.call('/phone/line/hold', { on: true }, 20000); c.s.call = 'Held'; return refreshOn(); }
      if (/^k.$/.test(a) && a !== 'keys') return void (await EN.call('/phone/line/key', { key: a[1] }, 15000)); if (a === 'rstop') return stop(); if (a === 'take') { await EN.call('/phone/auto/take', {}, 10000); return A.toast('השיחה עברה אליכם'); } if (a === 'add') return CT.edit('', { n: '', p: [c.n] });
      if (a === 'rec' || a === 'rectx') { if (!c.s.onPc) { if (!(await A.confirm('הקלטת השיחה', 'ההקלטה קולטת את מה שנשמע במחשב, ולכן הקול צריך לעבור אליו. להעביר את השיחה לרמקול של המחשב ולהתחיל?'))) return; await EN.call('/phone/line/sound', { pc: true }, 20000); c.s.onPc = true; } c.rec = true; return start({ id: c.ev, who: c.who, les: c.les }, a === 'rectx'); }
      if (a === 'keys') { var kb = [A.$('ch-keyf'), A.$('ch-key')].filter(function (q) { return q && q.value; })[0], k = kb ? kb.value : c.ext; for (var i = 0; i < k.length; i++) if (/[\d*#]/.test(k[i])) { await EN.call('/phone/line/key', { key: k[i] }, 15000); await new Promise(function (r) { setTimeout(r, 250); }); } else if (/[,;pw]/i.test(k[i])) await new Promise(function (r) { setTimeout(r, 2000); }); c.ext = ''; if (kb) kb.value = ''; return; }
      await EN.call('/phone/line/' + a, a === 'mute' ? { on: !c.s.muted } : a === 'sound' ? { pc: !c.s.onPc } : {}, 20000);
      if (a === 'answer') { AL.hush(); c.s.onPc = true; } if (a === 'mute') c.s.muted = !c.s.muted; if (a === 'sound') c.s.onPc = !c.s.onPc; refreshOn();
    } catch (e) { if (/^(?:hold|resume|h:)/.test(a) && e.code === 'not_found') return A.toast('להמתנה צריך ״אחת שאלתי״ 1.0.20', 'error'); if (a === 'msg') return A.toast(e.code === 'not_found' ? 'צריך ״אחת שאלתי״ 1.0.22' : e.message || why(e), 'error'); lsay(e); }
  }

  // ------------------------------------------------------------ חיוג
  async function dial(num, o) {
    if (/[,;]/.test(String(num || ''))) { var many = String(num).split(/[,;]/).map(function (x) { return x.trim(); }).filter(digits); if (many.length > 1) { var w = await A.dialog('לאיזה מספר?', many.map(function (x) { return '<button type="button" class="aw-hit" data-v="' + A.esc(x) + '"><b class="ltr">' + A.esc(x) + '</b></button>'; }).join(''), [['ביטול', '']]); if (!w.v) return; num = w.v; } else if (many.length) num = many[0]; }
    var d = digits(num); if (!d && String(num || '').trim()) { var hit = CT.find(num, 9); if (hit.length === 1 || hit.length && hit.every(function (c) { return c[1] === hit[0][1]; })) d = digits(hit[0][1]); else if (hit.length) { var q = await A.dialog('למי לחייג?', hit.map(function (c) { return '<button type="button" class="aw-hit" data-v="' + A.esc(c[1]) + '"><b>' + A.esc(c[0]) + '</b> <small class="muted ltr">' + A.esc(c[1]) + '</small></button>'; }).join(''), [['ביטול', '']]); if (!q.v) return; d = digits(q.v); } }
    if (!d) return A.toast('צריך לכתוב מספר טלפון, או שם מאנשי הקשר', 'error');
    if (o && o.timer && (A.peek('a:conf') || {}).chTimer && !(await A.get('a:run', null))) await AW.timer('start');
    if (window.AVRECH_STANDALONE || !A.has()) { location.href = 'tel:' + d; return; }
    try { await EN.ensure(); if (cf().chVia !== 'ext') { var ok; try { ok = await direct(d, o); } catch (x) { if (!/^(?:not_paired|phone_far|privacy|dial_failed|setup_failed|no_component|firewall_off)$/.test(x && x.code)) return lsay(x); var fx = await A.dialog('החיוג הישיר לא הצליח', '<p>' + A.esc(x.message || '') + '</p><p class="muted">חיוג ישיר נעשה דרך טלפון שמחובר למחשב ב־Bluetooth. תוכנת טלפון אחרת שבמחשב אינה קשורה אליו, ואפשר לחייג דרכה.</p>', [['ביטול', ''], ['לחייג בתוכנה אחרת', 'ext'], ['תמיד בתוכנה אחרת', 'all'], ['ניסיון נוסף', 'go']]); if (fx.v === 'go') return dial(num, o); if (!fx.v) return; if (fx.v === 'all') { var cx = await A.get('a:conf', {}); cx.chVia = 'ext'; await A.set('a:conf', cx); } ok = 'ext'; } if (ok !== 'ext') return; } var ap = cf().chApp || ''; try { await EN.call('/phone/call', ap ? { number: d, app: ap } : { number: d }, 20000); } catch (x) { if (!ap || x.code !== 'not_installed') throw x; var c0 = await A.get('a:conf', {}); delete c0.chApp; await A.set('a:conf', c0); await EN.call('/phone/call', { number: d }, 20000); } A.toast('המספר ' + d + ' נמסר לתוכנת החיוג. יש תוכנות שבהן צריך ללחוץ שם על ״חיוג״', 'ok'); if (cf().chRec === 'auto' && !rec) await start({ id: o && o.ev, who: (o && o.who) || CT.nameOf(d) || d, les: o && o.les }); }
    catch (e) { var c = await A.copy(d); A.toast(why(e) + (c ? '. המספר הועתק' : ''), 'error'); }
  }

  // ------------------------------------------------------------ הקלטה
  // הקלטה שנשארה רשומה כאן אחרי סגירה: בודקים ב״אחת שאלתי״ אם היא באמת פועלת (#213)
  var asked = false;
  async function saved() {
    var r = await A.get('x:rec', null); if (!r || asked) return asked ? null : r; asked = true; var d = null;
    try { var s = await EN.call('/rec/status', {}, 8000); if (s.recording) { asked = false; if (r.live) r.live = false; return r; } if (s.last) d = await EN.call('/rec/stop', {}, 8000); } catch (e) { if (e.code === 'offline') { asked = false; return null; } }
    await A.set('x:rec', null);
    // השיחה הסתיימה, או שאוצריא נסגרה, ו״אחת שאלתי״ עצרה ושמרה בעצמה (1.0.21): ההקלטה נכנסת לרשימה
    if (d && d.file) { if (r.les) await LS.fromRec(r, d); else await keep(r, d); A.toast('ההקלטה שנעצרה בזמן שאוצריא הייתה סגורה נוספה לרשימה', 'ok'); } return null;
  }
  // הקלטה עם ev היא של חברותא ומוצגת בעמוד החברותא; בלי ev היא שיחה, ומוצגת בעמוד הטלפון. שיעור נשמר בעמוד השיעורים
  async function chavOf(n) { if (!n) return ''; var x = (await A.get('a:events', [])).filter(function (v) { return v.kind === 'chav' && String(v.phone || '').split(/[,;]/).some(function (p) { return CT.num(p) === CT.num(n); }); })[0]; return x ? x.id : ''; }
  async function start(e, tx) {
    if (!e && cur) e = { id: cur.ev, who: cur.who, les: cur.les }; if (e && !e.id && !e.les && cur) e = { id: await chavOf(cur.n), who: e.who };
    if (rec || starting) return; starting = true;
    try { await EN.ensure(); var who = (e && (e.who || e.title)) || 'שיחה', body = { name: (e && e.les ? 'שיעור - ' : e && e.id ? 'חברותא - ' : who === 'שיחה' ? '' : 'שיחה - ') + who, system: true, kind: e && e.les ? 'lesson' : e && e.id ? 'chav' : 'phone', call: !!cur }; if (e && e.pc) body.mic = false;
      // הקלטה קודמת שלא נעצרה (החיבור נקטע בזמן העצירה) חסמה את ההקלטה הבאה: שומרים אותה, ומתחילים חדשה (סעיף 7)
      try { await EN.call('/rec/start', body, 120000); } catch (x0) { if (x0.code !== 'busy' || !/הקלטה/.test(x0.message || '')) throw x0; DG.fault('הקלטה קודמת לא נעצרה'); var old = await EN.call('/rec/stop', {}, 30000); if (old && old.file) await keep({ who: 'שיחה', k: A.today(), t: A.hhmm(A.nowMin()) }, old); await EN.call('/rec/start', body, 120000); }
      rec = { ref: await spot(e), ev: e && e.id, who: who, les: !!(e && e.les), n: cur ? cur.n : undefined, notes: [], k: A.today(), t: A.hhmm(A.nowMin()), at: Date.now() }; asked = false; A.toast('ההקלטה התחילה', 'ok'); if (tx || cf().chTx === 'live') rec.live = await liveOn(rec); await A.set('x:rec', rec); }
    catch (x) { DG.fault('ההקלטה לא התחילה: ' + (x.code || 'שגיאה')); A.toast(why(x), 'error'); } finally { starting = false; } A.refresh();
  }
  var starting = false, ending = null;
  // הקלטת חברותא או שיעור משויכת לספר שפתוח באוצריא
  async function spot(e) { if (!e || !(e.id || e.les)) return undefined; try { var b = await BK.current(); return b && b.b ? b : undefined; } catch (x) { return undefined; } }
  async function keep(r, d) { var l = await recs(), id = A.uid('r'); l.unshift({ id: id, ev: r.ev, who: r.who, k: r.k, t: r.t, sec: d.seconds || 0, file: d.file, name: d.name || '', n: r.n, ref: r.ref }); await A.set('a:rec', l); return id; }
  // עצירה. ״קול סופר״ מקבל עצירה בכל מקרה, גם אם שמירת ההקלטה נכשלה. שתי לחיצות, או לחיצה יחד עם סוף השיחה, הן עצירה אחת
  function stop() { return ending || (ending = halt().finally(function () { ending = null; })); }
  async function halt() {
    var r = rec || (await A.get('x:rec', null)) || { who: 'שיחה', k: A.today(), t: A.hhmm(A.nowMin()) }, d = null, id = '', put = null, bad = null;
    for (var i = 0; i < 3 && !d; i++) try { d = await EN.call('/rec/stop', {}, 30000); bad = null; } catch (x) { bad = x; if (x.code && x.code !== 'offline') break; await new Promise(function (q) { setTimeout(q, 1200); }); }
    try { if (d && d.file) { if (r.les) { id = (await LS.fromRec(r, d)).id; LS.show(id); put = function (l) { return LS.setTx(id, l); }; } else { id = await keep(r, d); put = sink(id); } A.toast(d.silent ? 'ההקלטה נשמרה, אבל לא נשמע בה קול. כדאי לבדוק את המיקרופון' : 'ההקלטה נשמרה', d.silent ? 'error' : 'ok'); } } catch (x) { bad = x; }
    if (bad) { DG.fault('עצירת ההקלטה נכשלה: ' + (bad.code || 'שגיאה')); A.toast(why(bad), 'error'); } if (d && d.silent) DG.fault('הקלטה בלי קול');
    rec = null; await A.set('x:rec', null); refreshOn(); A.refresh(); if (!id) { var v = live; live = null; if (r.live) await ksQuiet(r, v); return; }
    if (r.live) await liveOff(r, d.file, put); else if (!d.silent && cf().chTx === 'after') await transcribe({ id: id, who: r.who, file: d.file, name: d.name }, true, put);
  }
  // התמלול נשמר בהקלטה של החברותא כטקסט; בשיעור — שורות עם זמן (LS.setTx)
  function sink(id) { return async function (l) { var a = await recs(); a.forEach(function (q) { if (q.id !== id) return; q.tx = l.map(function (x) { return x.x; }).join('\n'); if (l.some(function (x) { return x.t != null; })) q.tl = l.map(function (x) { return { t: x.t, x: x.x }; }); else delete q.tl; }); await A.set('a:rec', a); }; }

  // ------------------------------------------------------------ תמלול ב״קול סופר״
  async function ks(path, body, ms, onLine) {
    var q = { url: KS + path, method: body ? 'POST' : 'GET', headers: { 'X-HLT-Client': 'otzaria-plugin', 'Content-Type': 'application/json' }, timeoutMs: ms || 8000 }, status = 0, t = ''; if (body) q.body = JSON.stringify(body);
    var it = Otzaria.call('network.fetchStream', q); if (it && !it[Symbol.asyncIterator] && it.then) it = await it; if (it && it.data && it.data[Symbol.asyncIterator]) it = it.data; if (!it || !it[Symbol.asyncIterator]) throw new Error('offline');
    for await (var c of it) { if (c.type === 'response') status = c.status; else if (c.type === 'error') throw new Error('offline'); else if (c.type === 'data' && typeof c.body === 'string') t += c.body; }
    if (onLine) { t.split('\n').forEach(function (l) { if (l.trim()) try { onLine(JSON.parse(l)); } catch (e) {} }); return { status: status }; } var j = null; try { j = JSON.parse(t); } catch (e) {} return { status: status, json: j };
  }
  // פתיחת ״קול סופר״ מעצמה כשצריך אותה (#215). מחזיר אם היא מוכנה
  async function ksUp() { try { return (await ks('/api/plugin/hello', null, 2500)).status === 200; } catch (e) { return false; } }
  var ksTry = 0;
  async function ksEnsure(quiet) {
    if (await ksUp()) return true; if (cf().ksAuto === 'no' || quiet && cf().ksAuto !== 'page' || Date.now() - ksTry < 60000) return false; ksTry = Date.now(); try { await EN.ensure(); await EN.call('/app/open', { id: 'kolscribe' }, 20000); } catch (e) { return false; }
    if (!quiet) A.toast('פותח את ״קול סופר״…'); for (var i = 0; i < 30; i++) { await new Promise(function (r) { setTimeout(r, 1500); }); if (await ksUp()) return true; } return false;
  }
  // מה ״קול סופר״ עושה עכשיו: { recording, busy }
  async function ksState() { var st0 = {}; await ks('/api/plugin/sync?after=0&wait=0', null, 15000, function (x) { if (x.state) st0 = x.state.state || x.state; }).catch(function () {}); return st0; }
  // דיבור לתיבה (#212): מתמלל מהמיקרופון עד שתיקה או לחיצה נוספת. on(טקסט) בכל שינוי; מחזיר { stop, done }
  async function listen(on) {
    if (rec && rec.live === 'mic') throw Object.assign(new Error('התמלול של ההקלטה משתמש עכשיו במיקרופון'), { code: 'own' }); if (!(await ksEnsure())) throw Object.assign(new Error('לדיבור צריך את התוכנה ״קול סופר״. היא לא נמצאה, או שעדיין עולה'), { code: 'own' });
    var g = await ks('/api/plugin/command', { action: 'live-start' }, 20000); if (g.status !== 200) throw Object.assign(new Error(KERR[g.json && g.json.error] || 'ההקשבה לא התחילה'), { code: 'own' });
    var v = liveNew({ at: Date.now() }), h = { stop: function () { v.end = true; } }, last = '', still = Date.now(); h.done = (async function () { while (!v.end && Date.now() - v.at < 60000) { try { await liveSync(v, 1); } catch (e) { break; } var t = liveTx(v).replace(/\n/g, ' '); if (t !== last) { last = t; still = Date.now(); on(t); } else if (last && Date.now() - still > 3500 || !last && Date.now() - v.at > 20000) break; } try { await ksStop(); for (var i = 0; i < 4; i++) { await liveSync(v, 1); if (!v.busy && !v.on) break; } } catch (e) {} last = liveTx(v).replace(/\n/g, ' ').trim(); on(last); return last; })(); return h;
  }
  var KERR = { page_not_ready: '״קול סופר״ עדיין עולה. מנסים שוב בעוד רגע', busy: '״קול סופר״ עסוק בתמלול אחר', bad_url: '״קול סופר״ לא הצליח לקרוא את הקובץ' };
  // תוך כדי, שני הצדדים: ״אחת שאלתי״ 1.0.16 מוסרת חלקים מההקלטה, שיש בה גם המיקרופון וגם מה שנשמע במחשב.
  // בגרסה ישנה יותר: ״קול סופר״ מקשיב למיקרופון בלבד, כמו ב״כתבן״, והשורות נאספות כאן
  var live = null;
  // עצירת ההאזנה החיה, עם בדיקה שהיא באמת נעצרה. מחזיר אם נעצרה
  async function ksStop() { for (var i = 0; i < 4; i++) { try { await ks('/api/plugin/command', { action: 'live-stop' }, 20000); } catch (e) { if (!(await ksUp())) return true; } await new Promise(function (r) { setTimeout(r, 700 + i * 800); }); if (!(await ksState()).recording) { ksMine(false); return true; } } DG.fault('קול סופר המשיך לתמלל אחרי ארבע עצירות'); return false; }
  // הגשר יודע שההאזנה באחריותנו, ועוצר אותה גם אם אוצריא נסגרת באמצע (1.0.21)
  function ksMine(on) { EN.call('/rec/ks', { on: on }, 8000).catch(function () {}); }
  async function ksQuiet(r, v) { if (v) v.end = true; if (r.live !== 'parts' && !(await ksStop())) A.toast('״קול סופר״ עדיין מתמלל. עוצרים אותו בחלון שלו', 'error'); }
  function liveNow() { return live ? liveTx(live).split('\n').slice(-3).join('\n') || 'מקשיב…' : 'מקשיב…'; }
  async function liveOn(r) {
    try { if (!(await ksEnsure())) throw new Error('offline'); } catch (e) { A.toast('״קול סופר״ אינה פועלת. ההקלטה נמשכת, ואפשר לתמלל אחריה', 'error'); return false; }
    // ״קול סופר״ כבר מתמלל שמיעה חיה: לוקחים ממנו את השורות, ולא מפעילים תמלול שני (#232, #245)
    // בגשר שמוסר את ההקלטה בחלקים (1.0.16) יש שני הצדדים, וההאזנה שלו למיקרופון רק מפריעה: היא תופסת אותו (busy) ואינה נעצרת בסוף. לכן עוצרים אותה
    var on0 = (await ksState()).recording, parts = false; try { await EN.call('/rec/part', { from: '0' }, 15000); parts = true; } catch (e) { if (e.code !== 'not_found') { A.toast(why(e), 'error'); return false; } }
    if (on0 && parts) { await ksStop(); on0 = (await ksState()).recording; if (on0) DG.fault('קול סופר לא קיבל עצירה לפני תמלול בחלקים'); }
    if (on0) { live = liveNew(r); live.loop = liveLoop(live).catch(ER.log); A.toast('״קול סופר״ כבר מתמלל. השורות שלו מופיעות כאן', 'ok'); ksMine(true); return 'own'; }
    if (parts) try { live = { parts: true, from: 0, l: [], bad: 0 }; live.loop = partsLoop(live).catch(ER.log); return 'parts'; } catch (e) { ER.log(e); return false; }
    try { var g = await ks('/api/plugin/command', { action: 'live-start' }, 20000); if (g.status !== 200) { A.toast((KERR[g.json && g.json.error] || 'התמלול לא התחיל') + '. ההקלטה נמשכת, ואפשר לתמלל אחריה', 'error'); return false; } } catch (e) { return false; }
    A.toast('התמלול שומע את המיקרופון בלבד. לשני הצדדים צריך ״אחת שאלתי״ 1.0.16', ''); ksMine(true); live = liveNew(r); live.loop = liveLoop(live).catch(ER.log); return 'mic';
  }
  async function takePart(v, file) {
    var p = await EN.call('/rec/part', file ? { from: String(v.from), file: file } : { from: String(v.from) }, 30000); if (!p.ready) return false;
    if (!p.silent) { var o = await ksRun({ url: p.url, name: 'חלק.wav' }, 'live'); if (o.err && !o.l.length && ++v.bad < 3) { if (o.code === 'busy') await ksStop(); return false; } if (o.err && !o.l.length) DG.fault('חלק מההקלטה לא תומלל: ' + (o.code || o.err)); o.l.forEach(function (x) { v.l.push({ t: Math.round((x.t || 0) + p.from / 16000), x: x.x }); }); } v.bad = 0; v.from = p.to; showLive(v); return true;
  }
  async function partsLoop(v) { var f = 0; while (live === v) { await new Promise(function (r) { setTimeout(r, 2500); }); if (live !== v) return; try { await takePart(v); f = 0; } catch (e) { if (++f === 6) { DG.fault('תמלול תוך כדי: אין חלקים מההקלטה, ' + (e.code || '')); A.toast('התמלול תוך כדי נעצר. ההקלטה נמשכת, ואפשר לתמלל אותה בסוף', 'error'); } if (f > 20) return; } } }
  function showLive(v) { var f = A.$('ch-livef'); if (f) { f.textContent = liveTx(v).split('\n').slice(-3).join('\n') || 'מקשיב…'; f.scrollTop = f.scrollHeight; } var b = A.$('ch-live'); if (b) { b.textContent = liveTx(v).split('\n').slice(-8).join('\n') || 'מקשיב…'; b.scrollTop = b.scrollHeight; } }
  function liveNew(r) { return { at: r.at, seq: 0, lines: {}, ord: [], end: false, on: true, busy: false }; }
  function liveTx(v) { return (v.parts ? v.l.map(function (x) { return x.x; }) : v.ord.map(function (i) { return v.lines[i]; })).join('\n').trim(); }
  // כשהתשובה חוזרת מיד, במקום אחרי ההמתנה שביקשנו, מחכים כאן: לולאה בלי הפסקה תוקעת את הדף
  async function liveSync(v, wait) {
    var t0 = Date.now(); await ks('/api/plugin/sync?after=' + v.seq + '&wait=' + wait, null, 45000, function (x) {
      if (x.seq > v.seq) v.seq = x.seq; (x.type === 'snapshot' ? x.lines || [] : x.type === 'line' || x.type === 'edit' ? [x.line || x] : []).forEach(function (l) { if (!l || l.source === 'file' || !(l.id in v.lines) && !(Date.parse(l.at) >= v.at - 2000)) return; if (!(l.id in v.lines)) v.ord.push(l.id); v.lines[l.id] = l.text || ''; });
      if (x.state) { v.on = !!x.state.recording; v.busy = !!x.state.busy; } });
    if (Date.now() - t0 < 200) await new Promise(function (r) { setTimeout(r, 500); });
  }
  async function liveLoop(v) { var f = 0; while (live === v && !v.end) { try { await liveSync(v, 10); f = 0; } catch (e) { if (++f > 5) return; await new Promise(function (r) { setTimeout(r, 2000); }); } showLive(v); } }
  async function liveOff(r, file, put) {
    var v = live, l = []; live = null; A.toast('משלים את התמלול…');
    if (r.live === 'parts') { v = v || { parts: true, from: 0, l: [], bad: 0 }; try { await v.loop; for (var n = 0, e = 0; n < 60 && e < 4; n++) { var was = v.from; try { if (!(await takePart(v, file)) && v.from === was && !v.bad) break; } catch (x) { e++; await new Promise(function (q) { setTimeout(q, 1500); }); } } } catch (x) { ER.log(x); } l = v.l; }
    else { v = v || liveNew(r); v.end = true; try { if (!(await ksStop())) A.toast('״קול סופר״ עדיין מתמלל. עוצרים אותו בחלון שלו', 'error'); for (var i = 0, still = 0; i < 12 && still < 2; i++) { var c = v.ord.length; await liveSync(v, 2); still = !v.on && !v.busy && v.ord.length === c ? still + 1 : 0; } } catch (x) {} l = liveTx(v).split('\n').filter(Boolean).map(function (x) { return { t: null, x: x }; }); }
    if (l.length) await put(l); A.toast(l.length ? 'התמלול מוכן' : 'לא נקלט דיבור תוך כדי. אפשר לתמלל את ההקלטה', l.length ? 'ok' : 'error'); refreshOn();
  }
  async function pick(r) { var f = await A.raw('fs.pickUserFile', { title: 'בחירת ההקלטה: ' + (r.name || r.file || ''), extensions: ['wav', 'mp3', 'm4a', 'ogg', 'mp4'] }); if (!f.ok) { A.toast('אוצריא לא אפשרה לבחור קובץ', 'error'); return null; } return !f.data || f.data.cancelled ? null : f.data; }
  // הקלטה שלנו נמסרת ל״קול סופר״ בכתובת זמנית של ״אחת שאלתי״ (1.0.15). קובץ אחר, או גרסה ישנה — בוחרים בחלון של אוצריא
  // r: הקלטה מ-a:rec, או { id, who, url, name } של שיעור. put שומר את השורות
  async function transcribe(r, auto, put) {
    if (job) return A.toast('כבר מתבצע תמלול', 'error'); put = put || sink(r.id);
    try { if (!(await ksEnsure())) throw new Error('offline'); } catch (e) { if (auto) return A.toast('ההקלטה נשמרה. לתמלול צריך לפתוח את ״קול סופר״', 'error'); var a = await A.dialog('תמלול', '<p>התמלול נעשה במחשב שלכם, בתוכנה החינמית ״קול סופר״ מאת חיים אליעזר שלמה, בלי לשלוח את ההקלטה החוצה. היא אינה פועלת עכשיו.</p>', [['סגירה', ''], ['הורדה', 'dl'], ['פתיחת ״קול סופר״', 'k']]); if (a.v === 'dl') DL.get('kolscribe'); if (a.v === 'k' && (await AP.open('kolscribe'))) A.toast('כש״קול סופר״ עולה, לוחצים שוב על ״תמלול״'); return; }
    var f = r.url ? { url: r.url, name: r.name } : null, own = false; if (!f && r.file) try { f = { url: (await EN.call('/rec/share', { file: r.file }, 15000)).url, name: r.name || 'חברותא.wav' }; own = true; } catch (e) { if (auto) return A.toast(e.code === 'not_found' ? 'לתמלול אוטומטי צריך ״אחת שאלתי״ 1.0.15' : why(e), 'error'); }
    if (!f && !(f = await pick(r))) return;
    var o = ksRun(f, r.id); refreshOn(); o = await o; if (own && !auto && o.code === 'bad_url' && (f = await pick(r))) o = await ksRun(f, r.id);
    // עסוק: מציעים להפסיק את מה שרץ שם ולתמלל את זה (#208)
    if (!auto && o.code === 'busy' && !o.l.length) { var bz = await A.dialog('״קול סופר״ עסוק', '<p>״קול סופר״ מתמלל עכשיו משהו אחר. אפשר להפסיק את ההקשבה החיה שם ולתמלל את ההקלטה הזאת. מה שכבר תומלל שם לא נמחק.</p>', [['ביטול', ''], ['להפסיק ולתמלל', 'go']]); if (bz.v !== 'go') return; await ks('/api/plugin/command', { action: 'live-stop' }, 20000).catch(function () {}); for (var bi = 0; bi < 10 && o.code === 'busy' && !o.l.length; bi++) { await new Promise(function (q) { setTimeout(q, 2000); }); if (own) try { f = { url: (await EN.call('/rec/share', { file: r.file }, 15000)).url, name: r.name || 'חברותא.wav' }; } catch (x) {} o = await ksRun(f, r.id); } }
    if (o.l.length) await put(o.l); A.toast(o.err || (o.l.length ? 'התמלול מוכן' : 'לא נמצא דיבור בהקלטה'), o.err || !o.l.length ? 'error' : 'ok'); refreshOn();
  }
  // קובץ אחד ל״קול סופר״. מחזיר { l: [{ t: שניות, x }], err, code }
  async function ksRun(f, tag) {
    if (job) return { l: [], err: 'כבר מתבצע תמלול', code: 'busy' }; var j = job = { rec: tag, lines: {}, off: {}, ord: [], seen: false }, g = null, no = function (t, c) { if (job === j) job = null; return { l: [], err: t, code: c || '' }; };
    await ks('/api/plugin/sync?after=0&wait=0', null, 15000, function (x) { if (x.seq > seq) seq = x.seq; }).catch(function () {});
    try { g = await ks('/api/plugin/file', { url: f.url, name: f.name }, 60000); } catch (e) { return no('אין חיבור ל״קול סופר״'); }
    if (g.status !== 200 || !g.json || !g.json.job) { var c = g.json && g.json.error; return no(KERR[c] || (g.json && g.json.message) || 'התמלול לא התחיל', c); } j.id = g.json.job;
    return new Promise(function (res) { j.cb = res; follow(j).catch(function () { finish(j, 'החיבור ל״קול סופר״ נקטע'); }); });
  }
  async function follow(j) {
    var fails = 0, rounds = 0, take = function (l) { if (!l || l.job !== j.id) return; if (!(l.id in j.lines)) j.ord.push(l.id); j.lines[l.id] = l.text || ''; if (l.offset != null) j.off[l.id] = +l.offset || 0; j.seen = true; };
    while (job === j) {
      var idle = false; try { await ks('/api/plugin/sync?after=' + seq + '&wait=20', null, 45000, function (x) {
        if (x.seq > seq) seq = x.seq; if (x.type === 'snapshot') (x.lines || []).forEach(take); if (x.type === 'line' || x.type === 'edit') take(x.line || x); var s = x.state || (x.type === 'state' ? x : null); if (s && s.state) s = s.state; if (s && 'busy' in s) { if (s.busy) j.run = true; else if (j.run || j.seen) idle = true; } }); fails = 0; }
      catch (e) { if (++fails > 3) return finish(j, 'החיבור ל״קול סופר״ נקטע'); await new Promise(function (r) { setTimeout(r, 2000); }); }
      var p = j.rec !== 'live' && A.$('ch-prog'); if (!j.run && !j.seen && ++rounds > 9) return finish(j); if (p) p.textContent = 'מתמלל… ' + j.ord.length + ' שורות'; var pl = j.rec !== 'live' && A.$('ch-part'); if (pl) { pl.innerHTML = j.ord.slice(-40).map(function (i) { return '<p data-i18n-skip>' + A.esc(j.lines[i]) + '</p>'; }).join(''); pl.scrollTop = pl.scrollHeight; } if (idle) return finish(j);
    }
  }
  function finish(j, err) { if (job !== j) return; job = null; j.cb({ err: err || '', l: j.ord.map(function (i) { return { t: i in j.off ? Math.round(j.off[i]) : null, x: String(j.lines[i]).trim() }; }).filter(function (x) { return x.x; }) }); }
  async function editTx(r) {
    var x = await A.dialog('התמלול: ' + r.who + ', ' + A.heb(r.k), '<textarea id="ch-tx" class="ch-tx" rows="16">' + A.esc(r.tx || '') + '</textarea>', [['סגירה', ''], ['העתקה', 'copy'], ['ל״מה למדתי״', 'done'], ['לוורד לאוצריא', 'word'], ['שמירה', 'ok']]), v = x.box.querySelector('#ch-tx').value.trim(); if (!x.v) return;
    var l = await recs(); l.forEach(function (q) { if (q.id !== r.id) return; var w = v.split('\n'); if (q.tl && q.tx !== v) { if (w.length === q.tl.length) q.tl.forEach(function (y, i) { y.x = w[i]; }); else delete q.tl; } q.tx = v; }); await A.set('a:rec', l);
    if (x.v === 'copy') A.toast((await A.copy(v)) ? 'הועתק' : 'ההעתקה לא הצליחה', 'ok');
    if (x.v === 'done') { await SD.edit(r.k, function (d) { d.w = d.w || {}; d.w['*'] = (d.w['*'] ? d.w['*'] + '\n' : '') + v; }); A.toast('נוסף ל״מה למדתי״', 'ok'); }
    if (x.v === 'word') await BK.word('חברותא - ' + A.cleanName(r.who + ' ' + A.heb(r.k)) + '.docx', EX.docx('חברותא: ' + r.who, A.dayTitle(r.k), [{ t: 'תמלול', p: v.split(/\n+/), h: [], r: [], only: 1 }])); A.refresh();
  }

  // ------------------------------------------------------------ העמוד
  function when(e) { var d = e.rep === 'days' ? 'ימים ' + (e.days || []).map(function (i) { return A.DOWS[i]; }).join(' ') : e.rep === 'day' ? 'כל יום' : e.rep === 'week' ? 'כל יום ' + A.DOW[A.wd(e.date)] : A.dayTitle(e.date); return d + (e.time ? ', ' + e.time + (e.to ? '–' + e.to : '') : ''); }
  function recHtml() {
    if (!rec) return ''; return '<section class="a-card ch-on" role="status"><b>' + IC('mic') + 'מקליט: ' + A.esc(rec.who) + '</b> <span class="muted">מ־' + A.esc(rec.t) + '</span> <button type="button" class="a-btn is-pri" data-lv="stop">עצירה ושמירה</button></section>' + (rec.live ? '<section class="a-card" id="ch-lvc"><h3>תמלול תוך כדי</h3><p id="ch-live" class="ch-lv" aria-live="polite">' + A.esc(live ? liveTx(live).split('\n').slice(-8).join('\n') || 'מקשיב…' : 'מקשיב…') + '</p></section>' : '') +
      (rec.les ? '<section class="a-card"><h3>הערות לשיעור</h3><p class="ls-n"><input type="text" id="lv-n" maxlength="600" placeholder="הערה, ו־Enter" aria-label="הערה לשיעור"></p><div id="lv-l">' + recNotes() + '</div></section>' : '');
  }
  function recNotes() { return (rec.notes || []).map(function (n) { return '<div class="ls-r"><span class="ltr muted">' + LS.tm(n.t) + '</span><span>' + A.esc(n.x) + '</span></div>'; }).join(''); }
  // שיחה, הקלטה ותמלול תוך כדי: אותם כרטיסים בעמוד החברותא ובעמוד השיעורים
  async function liveCards() { if (A.has() && !window.AVRECH_STANDALONE) rec = rec || (await saved()); return callHtml() + recHtml(); }
  async function liveClick(e) { var a = e.target.closest('[data-ln],[data-lv]'); if (!a) return false; if (a.dataset.ln) await line(a.dataset.ln); else await stop(); return true; }
  document.addEventListener('keydown', async function (e) { if (e.target.id !== 'lv-n' || e.key !== 'Enter' || !rec) return; e.preventDefault(); var v = e.target.value.trim(); if (!v) return; e.target.value = ''; rec.notes = rec.notes || []; rec.notes.push({ t: Math.round((Date.now() - rec.at) / 1000), x: v }); if (A.$('lv-l')) A.$('lv-l').innerHTML = recNotes(); await A.set('x:rec', rec); });
  function HOW() { return '<details class="a-card need-br" id="ch-how"><summary><b>מה צריך לחיוג ולהקלטה</b></summary><ul><li>״אחת שאלתי״ 1.0.16 ומעלה, פועלת במחשב. <button type="button" class="a-link" data-ch="achat">הורדה</button></li><li>לחיוג ישיר: Windows 11, וטלפון שמצומד למחשב ב־Bluetooth, גם טלפון כשר. המחשב הוא הדיבורית, והקול ברמקול ובמיקרופון שלו. בחיוג הראשון עוברים על ההכנות. הרכיב מבוסס על ״דיבורית״ של YAHBDK.</li><li>לחיוג בתוכנה אחרת: ״קישור לטלפון״ של Windows, או תוכנה שמוגדרת כברירת מחדל לקישורי טלפון. בלי תוכנה כזו המספר מועתק. <button type="button" class="a-link" data-ch="dib">על ״דיבורית״, במתמחים טופ</button></li><li>״הטלפון במחשב״, מאת Xnet2: מתאימה לטלפון כשר, גם ב־Windows 10. בוחרים בהגדרות הטלפון ״בתוכנה אחרת״, ואז אותה. המספר נכנס לשדה החיוג שלה, ושם לוחצים ״חיוג״. <button type="button" class="a-link" data-ch="tpc">הורדה</button> · <button type="button" class="a-link" data-ch="tpc10">ל־Windows 10</button></li><li>לתמלול: ״קול סופר״, שמותקנת עם התוסף ״כתבן״. <button type="button" class="a-link" data-ch="katvan">לתוסף</button></li><li>ללימוד משני מחשבים: הגשר של ״חברותא״, מאת יהודה זקש, בשני המחשבים. <button type="button" class="a-link" data-ch="zkdl">הורדה</button></li></ul><p class="muted">בהקלטה הראשונה נפתח חלון אישור. הקובץ נשמר במחשב בלבד, בתיקייה ״אברך - הקלטות״ שבמסמכים.</p></details>'; }
  async function render(el) { return draw(el, false); }
  async function draw(el, phone) {
    var evs = (await A.get('a:events', [])).filter(function (e) { return e.kind === 'chav'; }), t = A.today(), on = PL.upcoming(evs, t, 0).map(function (x) { return x.e.id; }), l = await recs(), app = A.has() && !window.AVRECH_STANDALONE; rec = rec || (app ? await saved() : null); inWatch();
    var b = function (a, id, tx, pri) { return '<button type="button" class="a-btn is-s' + (pri ? ' is-pri' : '') + '" data-ch="' + a + '" data-id="' + id + '">' + tx + '</button>'; };
    var row = function (e) { var m = mode(e), now = on.indexOf(e.id) >= 0; return '<div class="ch-r" id="ch-' + e.id + '"><span class="ch-i">' + IC(m === 'phone' ? 'phone' : m === 'pc' ? 'screen' : 'chav') + '</span><div class="kb-m"><b>' + A.esc(e.who || e.title) + '</b><small class="muted">' + A.esc(when(e)) + ' · ' + MODES.filter(function (x) { return x[0] === m; })[0][1] + (e.sid && SD.byId(e.sid) ? ' · ' + A.esc(SD.byId(e.sid).name) : '') + (e.material ? ' · ' + A.esc(e.material) : '') + '</small></div>' +
      '<span class="ch-b">' + (e.phone ? b('dial', e.id, IC('phone') + 'חיוג', m === 'phone') : '') + (m === 'pc' && !ZK.off() ? '<button type="button" class="a-btn is-s is-pri" data-zk="in" data-id="' + e.id + '">' + IC('screen') + 'כניסה לחברותא</button>' : '') + (app && !rec ? b('rec', e.id, IC('mic') + 'הקלטה') : '') + (e.place ? b('map', e.id, IC('map') + A.esc(e.place.length > 24 ? e.place.slice(0, 24) + '…' : e.place)) : '') + (e.link ? b('link', e.id, 'הקישור') : '') + (e.sid && SD.byId(e.sid) ? b('seder', e.id, 'לסדר') : '') + (e.ref ? b('book', e.id, IC('daily') + 'הספר') : '') + (now ? '<label class="sd-inl"><input type="checkbox" class="sw" data-cd="' + e.id + '"' + (e.done && e.done[t] ? ' checked' : '') + '> למדנו היום</label>' : '') + '<button type="button" class="a-link" data-ch="edit" data-id="' + e.id + '">עריכה</button></span></div>'; };
    var note0 = (cf().chRec === 'auto' ? '<p class="muted">לפני הקלטה צריך ליידע את מי שמדברים איתו.</p>' : '') + (cf().chTx === 'live' ? '<p class="muted">התמלול כולל את המיקרופון ואת מה שנשמע במחשב, גם באוזניות. צריך ״אחת שאלתי״ 1.0.16 ו״קול סופר״ פתוחה. הטקסט מופיע באיחור של כמה שניות.</p>' : '');
    var setRec = app ? '<section class="a-card need-br" id="ch-rset"><h3>הקלטה ותמלול</h3>' + (rec || !phone ? '' : '<p><button type="button" class="a-btn" data-ch="rec">' + IC('mic') + (cur ? 'הקלטת השיחה' : 'הקלטה') + '</button></p>') + '<p class="ch-set">' + sel('chRec', 'הקלטה בשיחה', [['', 'ידנית'], ['auto', 'אוטומטית']]) + sel('chTx', 'תמלול', [['', 'ידני'], ['live', 'תוך כדי, שני הצדדים'], ['after', 'אוטומטי אחרי ההקלטה']]) + sel('ksAuto', 'פתיחת ״קול סופר״', [['', 'כשמתחיל תמלול'], ['page', 'כשנכנסים לעמוד החברותא או השיעורים'], ['no', 'רק ידנית']]) + '</p>' + note0 + '</section>' : '';
    var recCard = (app ? '<section class="a-card need-br" id="ch-recs"><h3>' + (phone ? 'הקלטות של שיחות' : 'הקלטות ותמלולים') + '</h3>' + (l.filter(function (r) { return phone ? !r.ev : !!r.ev; }).map(function (r) { var run = job && job.rec === r.id; return '<div class="ch-r"><span class="ch-i">' + IC('mic') + '</span><div class="kb-m"><b>' + A.esc(r.who) + '</b><small class="muted">' + A.esc(A.dayTitle(r.k)) + ', ' + A.esc(r.t) + (r.sec ? ' · ' + (r.sec < 90 ? 'דקה' : Math.round(r.sec / 60) + ' דקות') : '') + (r.tx ? ' · יש תמלול' : '') + '</small></div><span class="ch-b">' + (run ? '<span class="muted" id="ch-prog">מתמלל…</span>' : r.tx ? b('tx', r.id, 'עריכת התמלול', 1) : b('trans', r.id, 'תמלול')) + '<button type="button" class="a-link" data-ch="folder">פתיחת התיקייה</button><button type="button" class="a-link" data-ch="rdel" data-id="' + r.id + '">הסרה</button></span></div>'; }).join('') || (phone ? '<p class="muted">עוד אין הקלטות. לפני הקלטה צריך ליידע את מי שמדברים איתו.</p>' : '<p class="muted">עוד אין הקלטות. לפני הקלטה כדאי לוודא שהחברותא יודע ומסכים.</p>')) + (phone ? '<p><button type="button" class="a-link" data-ch="file">תמלול של קובץ אחר</button></p>' : '<p class="muted">כאן מופיעות הקלטות של חברותות בלבד. שאר השיחות: בעמוד <button type="button" class="a-link" data-go="phone">טלפון תורני</button>. שיעורים: בעמוד <button type="button" class="a-link" data-go="lessons">שיעורים</button>.</p>') + '</section>' : '');
    if (phone) el.innerHTML = '<div class="a-head"><h2>' + A.esc(A.titleOf('phone')) + '</h2></div>' + callHtml() + recHtml() + (await PH.html(app, sel)) + PM.html() + (await CT.html()) + recCard + FW.html(app) + (await PH.autoHtml(app)) + PH.holdHtml(app) + PH.setHtml(app, sel) + setRec + BR.hint() + HOW();
    else el.innerHTML = '<div class="a-head"><h2>' + A.esc(A.titleOf('chav')) + '</h2><div class="a-tools"><button type="button" class="a-btn is-pri" data-ch="add" id="ch-add">חברותא חדשה</button></div></div>' +
      callHtml() + recHtml() +
      '<section class="a-card" id="ch-list">' + (evs.map(row).join('') || '<p class="muted">עוד לא נקבעה חברותא. אפשר גם לכתוב בתיבה למעלה: ״חברותא עם משה בימים א׳ עד ה׳ בשעה 4״.</p>') + '</section>' +
      ZK.html(app) +
      setRec +
      recCard +
      BR.hint() + '<p class="muted">חיוג, שיחות ואנשי קשר נמצאים בעמוד <button type="button" class="a-link" data-go="phone">טלפון תורני</button>.</p>';
    if (app && cf().ksAuto === 'page') ksEnsure(true).catch(function () {}); CT.wire(el); if (phone) { PH.wire(el); CT.complete(el.querySelector('#ch-num'), el.querySelector('#ch-dl')); } else setTimeout(function () { ZK.paint().catch(function () {}); }, 60);
    if (phone) el.querySelector('#ch-num').addEventListener('keydown', function (e) { if (e.key === 'Enter') dial(e.target.value); });
    el.onclick = async function (e) {
      if (await CT.click(e) || await liveClick(e) || await AP.click(e) || await PH.click(e) || await ZK.click(e)) return; var gg = e.target.closest('[data-go]'); if (gg) return A.go(gg.dataset.go); var q = e.target.closest('[data-ch]'); if (!q) return; var a = q.dataset.ch, ev = evs.filter(function (x) { return x.id === q.dataset.id; })[0], r = l.filter(function (x) { return x.id === q.dataset.id; })[0];
      if (a === 'add') return PL.editEvent({ kind: 'chav', date: t, rep: 'days', days: [0, 1, 2, 3, 4], remind: 0, isNew: 1 }); if (a === 'edit') return PL.editEvent(ev); if (a === 'dial') return dial(ev.phone, { timer: true, who: ev.who, ev: ev.id }); if (a === 'num') return dial(el.querySelector('#ch-num').value);
      if (a === 'via') return chooseApp(); if (a === 'zapp') return AP.open('chavruta'); if (a === 'plug') return AW.openPlug(PLUG, PLUG_URL); if (a === 'katvan') return AW.openPlug(KATVAN[0], KATVAN[1]); if (a === 'achat') return DL.get('achat'); if (a === 'dib') return A.openUrl(DIB); if (a === 'tpc') return DL.get('phonepc'); if (a === 'tpc10') return DL.get('phonepc10'); if (a === 'zkdl') return DL.get('chavruta'); if (a === 'book') return BK.open(ev.ref);
      if (a === 'rec') return start(ev); if (a === 'map') return AP.map(ev.place); if (a === 'link') return A.openUrl(ev.link); if (a === 'seder') return A.go('sedarim', { focus: '#sd-d-' + t }); if (a === 'trans') return transcribe(r); if (a === 'tx') return editTx(r); if (a === 'folder') { try { await EN.ensure(); await EN.call('/rec/folder', {}); } catch (x) { A.toast(why(x), 'error'); } return; }
      if (a === 'file') { var n = { id: A.uid('r'), who: 'קובץ', k: t, t: A.hhmm(A.nowMin()) }; l.unshift(n); await A.set('a:rec', l); await transcribe(n); if (!job) await A.set('a:rec', (await recs()).filter(function (x) { return x.id !== n.id; })); return A.refresh(); }
      if (a === 'rdel' && (await A.confirm('הסרה מהרשימה', 'להסיר מהרשימה, עם התמלול? קובץ ההקלטה נשאר בתיקייה.'))) { await A.set('a:rec', l.filter(function (x) { return x !== r; })); A.refresh(); }
    };
    el.onchange = async function (e) { if (await CT.change(e) || await PH.change(e) || await FW.change(e) || await ZK.change(e)) return; if (e.target.dataset.cf) { var f = await A.get('a:conf', {}); f[e.target.dataset.cf] = e.target.value; await A.set('a:conf', f); if (e.target.dataset.cf === 'chStay') prefs(); if (e.target.dataset.cf === 'chIn' && e.target.value === 'on') EN.ensure().then(inWatch).catch(function (x) { A.toast(why(x), 'error'); }); return A.refresh(); } if (e.target.id === 'ch-tm') { var c = await A.get('a:conf', {}); c.chTimer = e.target.checked; return A.set('a:conf', c); } var d = e.target.dataset.cd; if (d) { await PL.toggleDone(d, t, e.target.checked); var ce = evs.filter(function (x) { return x.id === d; })[0], cs = ce && ce.sid && SD.byId(ce.sid); if (e.target.checked && cs) { await SD.load([t]); var es = SD.eff(t, cs), i0 = ce.time || es.from, o0 = ce.to || es.to; if (!SD.rec(t, cs.id).in && !SD.rec(t, cs.id).abs && i0 && o0 && (await A.confirm('נוכחות בסדר', 'לרשום גם ב״' + cs.name + '״ נוכחות מ־' + i0 + ' עד ' + o0 + '?'))) await SD.edit(t, function (x) { x.s = x.s || {}; var q = x.s[cs.id] = x.s[cs.id] || {}; q.in = i0; q.out = o0; }); } A.refresh(); } };
  }
  async function chooseApp() {
    var l; try { await EN.ensure(); l = (await EN.call('/phone/apps', {}, 15000)).apps || []; } catch (e) { return A.toast(e.code === 'not_found' ? 'לבחירת תוכנת החיוג צריך ״אחת שאלתי״ 1.0.17' : why(e), 'error'); }
    var r = await A.dialog('באיזו תוכנה לחייג?', '<p class="muted">התוכנות במחשב שנרשמו ב־Windows כתוכנות חיוג.</p>' + [{ id: '', name: 'ברירת המחדל של Windows' }].concat(l).map(function (x, i) { return '<button type="button" class="aw-hit" data-v="a' + i + '"><b>' + A.esc(x.name) + '</b></button>'; }).join('') + (l.length ? '' : '<p class="muted">לא נמצאה תוכנה נוספת.</p>'), [['ביטול', '']]); if (!r.v) return; var x = [{ id: '', name: '' }].concat(l)[+r.v.slice(1)], c = await A.get('a:conf', {}); if (x.id) { c.chApp = x.id; c.chAppN = x.name; } else { delete c.chApp; delete c.chAppN; } await A.set('a:conf', c); A.refresh();
  }
  function sel(k, t, o) { return '<label>' + t + ' <select data-cf="' + k + '">' + o.map(function (x) { return '<option value="' + x[0] + '"' + ((cf()[k] || '') === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>'; }
  document.addEventListener('a:page', paint);
  A.page({ id: 'chav', title: 'חברותא', set: ['zk'], render: render });
  A.page({ id: 'phone', title: 'טלפון תורני', render: function (el) { return draw(el, true); } });
  // מהזיכרון: פתיחת התמלול של הקלטה, או תמלול אם עוד אין
  async function openTx(id) { var r = (await recs()).filter(function (x) { return x.id === id; })[0]; return r ? r.tx ? editTx(r) : transcribe(r) : A.toast('ההקלטה הוסרה מהרשימה', 'error'); }
  // פעולה על השיחה מהכתיבה החופשית (#277)
  async function say(a) { if (!cur && A.has() && !window.AVRECH_STANDALONE) { var s = await EN.call('/phone/line/status', {}, 10000).catch(function () { return {}; }); if (s.call) { await CT.load(); cur = { n: s.number || '', who: CT.nameOf(s.number || '') || s.number || 'מספר חסוי', ext: '', s: s, seen: true, phone: true, inc: s.direction === 'Incoming', at: Date.now() }; watch(cur).catch(ER.log); } } if (!cur) return A.toast('אין עכשיו שיחה', 'error'); if (a === 'unmute' || a === 'mute') { if (!!cur.s.muted === (a === 'mute')) return; a = 'mute'; } if (a === 'answer' && cur.s.call !== 'Incoming') return A.toast('אין שיחה נכנסת', 'error'); return line(a); }
  return { openTx: openTx, say: say, live2: ksRun, cur: function () { return cur; }, key: function (k) { return EN.call('/phone/line/key', { key: k }, 15000); }, sel: sel, listen: listen, ksEnsure: ksEnsure, inWatch: inWatch, paint: paint, incoming: incoming, MODES: MODES, dial: dial, ready: ready, digits: digits, pick: pick, transcribe: transcribe, start: start, live: liveCards, liveClick: liveClick, recording: function () { return !!rec; }, busy: function (id) { return !!job && job.rec === id; } };
})();
