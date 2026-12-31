/* אברך — שעון מעורר ותזכורות קופצות, עם צלצול ונודניק (#243, #251).
   a:al = [{ id, n: שם, t: 'HH:MM', days: [0–6] או null, once: יום, off, snd: צליל, vol, wake: להדליק את המחשב, snz: דקות נודניק, ref: ספר, src: ממה נוצר }]
   x:al = { f: { <מזהה>: 'יום שעה' שכבר צלצל }, z: { <מזהה>: זמן הנודניק, אלפיות } }. הצליל נוצר כאן, בלי קובץ ובלי ״אחת שאלתי״. */
'use strict';

var AL = (function () {
  var SND = [['bell', 'פעמון'], ['soft', 'עדין'], ['pulse', 'פעימות'], ['rise', 'עולה בהדרגה'], ['none', 'בלי צליל, רק על המסך']], ctx = null, loop = null, showing = false, bg = false;
  function list() { return A.peek('a:al') || []; }
  // צלילים שהמשתמש הוסיף: x:sndl = [[מזהה, שם]], והקובץ עצמו ב-x:snd:<מזהה> כ-data URL. מחוץ ל-a:, ולכן לא בגיבוי
  function sounds() { return SND.concat((A.peek('x:sndl') || []).map(function (x) { return ['f:' + x[0], x[1]]; })); }
  var au = null;
  async function playFile(id, vol, forever) {
    var d = await A.get('x:snd:' + id, null), my = ++pn; if (!d) return play('bell', vol, forever); hush(); pn = my; au = new Audio(d); au.volume = Math.max(.05, (vol == null ? 60 : vol) / 100); au.loop = !!forever; au.play().catch(function () { if (pn === my) play('bell', vol, forever); }); var me = au; setTimeout(function () { me.pause(); }, forever ? 216000 : 20000);
  }
  async function files() {
    for (;;) {
      var l = (await A.get('x:sndl', [])) || [], got = null, r = await A.dialog('צלילים מקובץ', (l.map(function (x, i) { return '<div class="ch-r"><div class="kb-m"><b data-i18n-skip>' + A.esc(x[1]) + '</b></div><button type="button" class="a-link" data-sp="' + i + '">לשמוע</button><button type="button" class="a-x" data-v="x' + i + '" title="מחיקה" aria-label="מחיקה">' + IC('x') + '</button></div>'; }).join('') || '<p class="muted">עוד לא נוספו צלילים.</p>') + '<label class="a-btn is-s">הוספת קובץ קול<input type="file" id="sn-f" accept="audio/*,.mp3,.wav,.ogg,.m4a" hidden></label><p class="muted">עד 2 מגה־בייט: קטע קצר מספיק. הצלילים מופיעים בכל מקום שבוחרים בו צליל: שיחות, שעון מעורר, קבלות וזמני תפילות.</p>', [['סגירה', '']], function (b) {
        b.addEventListener('click', function (e) { var q = e.target.closest('[data-sp]'); if (q) playFile(l[+q.dataset.sp][0], 60, false); }); b.querySelector('#sn-f').addEventListener('change', function (e) { got = e.target.files[0]; b.querySelector('.a-dlg-f [data-v]').click(); }); });
      hush(); if (/^x\d+$/.test(r.v)) { var x = l.splice(+r.v.slice(1), 1)[0]; await A.set('x:sndl', l); await A.del('x:snd:' + x[0]); continue; } if (!got) return;
      if (got.size > 2100000) { A.toast('הקובץ גדול מדי. צריך קטע של עד 2 מגה־בייט', 'error'); continue; } if (!/^audio\//.test(got.type) && !/\.(?:mp3|wav|ogg|m4a)$/i.test(got.name)) { A.toast('זה אינו קובץ קול', 'error'); continue; }
      var d = await new Promise(function (res) { var f = new FileReader(); f.onload = function () { res(f.result); }; f.onerror = function () { res(null); }; f.readAsDataURL(got); }); if (!d) { A.toast('הקובץ לא נקרא', 'error'); continue; } var id = A.uid('s'); await A.set('x:snd:' + id, d); if (!(await A.call('storage.get', { key: 'x:snd:' + id }))) { A.toast('אוצריא לא שמרה את הקובץ. מנסים קובץ קטן יותר', 'error'); continue; } l.push([id, got.name.replace(/\.[^.]+$/, '').slice(0, 40)]); await A.set('x:sndl', l); A.toast('הצליל נוסף', 'ok');
    }
  }

  // ------------------------------------------------------------ צליל
  function note(f, at, len, v, type) { var o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + .02); g.gain.exponentialRampToValueAtTime(.0001, at + len); o.connect(g); g.connect(ctx.destination); o.start(at); o.stop(at + len + .05); }
  function once(k, vol, n) { var t = ctx.currentTime + .03, v = Math.max(.02, (vol == null ? 60 : vol) / 100) * .5; if (k === 'soft') { note(523, t, 1.1, v * .5); note(659, t + .5, 1.2, v * .5); } else if (k === 'pulse') for (var i = 0; i < 4; i++) note(880, t + i * .22, .14, v * .5, 'square'); else if (k === 'rise') { v *= Math.min(1, .15 + (n || 0) * .12); note(440, t, .5, v); note(554, t + .4, .5, v); note(659, t + .8, .8, v); } else { note(784, t, 1.4, v); note(1568, t, .7, v * .35); note(784, t + .8, 1.4, v); note(1568, t + .8, .7, v * .35); } }
  var pn = 0;
  function play(k, vol, forever) { hush(); if (k === 'none') return; if (/^f:/.test(k)) { playFile(k.slice(2), vol, forever).catch(function () {}); return; } try { var C = window.AudioContext || window.webkitAudioContext; if (!C) return; ctx = ctx || new C(); if (ctx.resume) ctx.resume().catch(function () {}); var n = 0; once(k, vol, n); if (forever) loop = setInterval(function () { if (++n > 90) return hush(); once(k, vol, n); }, 2400); } catch (e) {} }
  function hush() { pn++; clearInterval(loop); loop = null; if (au) { au.pause(); au = null; } }

  // ------------------------------------------------------------ מתי
  function due(x, k) { return !x.off && (x.once ? x.once === k : !x.days || !x.days.length || x.days.indexOf(A.wd(k)) >= 0); }
  function stamp(x, k) { return k + ' ' + x.t; }
  // השעונים, הסימונים שהוגדרה להם תזכורת קופצת, והקבלות: רשימה אחת
  async function all() {
    var o = (await A.get('a:al', [])).slice(), k = A.keyOf(new Date()); await SD.load([k]); var d = SD.day(k);
    MK.ofDay().forEach(function (m) { if (m.pop && m.time && !MK.val(d, m)) o.push({ id: 'mk' + m.id, n: m.name, t: m.time, snd: m.snd || 'soft', ref: m.ref, mk: m.id }); });
    if (!A.hidden('kab')) { var kd = await KB.data(); kd.list.forEach(function (x) { if (x.pop && KB.on(x, k) && !((kd.log[k] || {})[x.id]) && !((kd.log[A.hday()] || {})[x.id])) KB.times(x).forEach(function (t, i) { o.push({ id: 'kb' + x.id + (i || ''), n: x.t, t: t, snd: x.snd || 'soft', kab: x.id }); }); }); }
    if ((A.peek('a:conf') || {}).nd) (await ND.due(k)).forEach(function (x) { if (x.pop) o.push({ id: 'nd' + x.id, n: ND.text(x), t: x.t, snd: 'soft', nd: x }); });
    (await TF.due([k])).forEach(function (q) { if (q.x.pop) o.push({ id: 'tf' + q.x.id, n: q.x.n + ' ב־' + A.hhmm(q.m) + (q.x.p ? ', ' + q.x.p : ''), t: A.hhmm(Math.max(0, q.m - (q.x.bef || 0))), snd: q.x.snd || 'soft' }); });
    return o;
  }
  async function state() { return Object.assign({ f: {}, z: {} }, (await A.call('storage.get', { key: 'x:al' })) || {}); }
  async function put(s) { await A.call('storage.set', { key: 'x:al', value: s }); }
  // הראשון שהגיע זמנו: בשלוש הדקות האחרונות, או נודניק שנגמר
  async function next() { var l = await all(), s = await state(), k = A.keyOf(new Date()), n = A.nowMin(), now = Date.now(); for (var i = 0; i < l.length; i++) { var x = l[i], m = A.toMin(x.t), z = s.z[x.id]; if (z && z <= now && now - z < 6e5) return { x: x, s: s, k: k }; if (m != null && due(x, k) && n >= m && n - m < 3 && s.f[x.id] !== stamp(x, k)) return { x: x, s: s, k: k }; } return null; }

  async function tick() {
    if (showing || !A.has() && !window.AVRECH_STANDALONE) return; if (bg) A.fresh(); await A.get('a:conf', {}); var q = await next(); if (!q) return; var x = q.x, s = q.s; if (EN.quiet()) return;
    // מופע הרקע נותן לעמוד הפתוח להציג חלונית, ומצלצל רק אם אף אחד לא טיפל
    if (bg) { await new Promise(function (r) { setTimeout(r, 17000); }); var s2 = await state(); if (s2.f[x.id] === stamp(x, q.k) && !(s2.z[x.id] && s2.z[x.id] <= Date.now())) return; s = s2; }
    s.f[x.id] = stamp(x, q.k); delete s.z[x.id]; Object.keys(s.f).forEach(function (i) { if (s.f[i].slice(0, 10) < A.add(q.k, -2)) delete s.f[i]; }); await put(s);
    if (bg) { A.raw('notifications.showInApp', { message: 'אברך: ' + x.n, type: 'info', tapOpenPlugin: true, tapPayload: { al: x.id } }); A.raw('notifications.sendSystem', { title: 'אברך · ' + x.t, body: x.n }); if (x.snd !== 'none') { play(x.snd, x.vol, false); EN.ring(x.snd === 'soft' ? 6 : 15, x.vol).catch(function () {}); } return; }
    return pop(x);
  }
  async function pop(x) {
    showing = true; if (document.hidden) A.raw('notifications.sendSystem', { title: 'אברך · ' + x.t, body: x.n }); play(x.snd || 'bell', x.vol, true); var z = x.snz || 5;
    try { var r = await A.dialog(x.t + ' · ' + x.n, '<div class="al-p">' + IC('clock') + '<p class="a-big">' + A.esc(x.n) + '</p>' + (x.tel && window.CH ? '<p><button type="button" class="a-btn is-pri" data-v="tel">' + IC('phone') + 'חיוג</button></p>' : '') + (x.ref ? '<p><button type="button" class="a-btn" data-v="book">פתיחת ' + A.esc(BK.name(x.ref)) + '</button></p>' : '') + '<p class="f-src"><label>נודניק <select id="al-z">' + PL.opts([3, 5, 10, 15, 30, 60].map(function (n) { return [n, n + ' דקות']; }), [3, 5, 10, 15, 30, 60].indexOf(z) >= 0 ? z : 5) + '</select></label></p></div>', x.nd ? [['נודניק', 'z'], ['לא היום', 'off'], ['למילוי', 'nd']] : [['נודניק', 'z'], x.mk || x.kab ? ['נעשה', 'ok'] : ['כיבוי', 'off']]); hush();
      if (r.v === 'z') { var s = await state(); s.z[x.id] = Date.now() + (+r.box.querySelector('#al-z').value || 5) * 6e4; await put(s); A.toast('יצלצל שוב בעוד ' + r.box.querySelector('#al-z').value + ' דקות'); }
      if (r.v === 'nd') { hush(); await A.go(x.nd.go, { focus: x.nd.f }); } if (r.v === 'book') await BK.open(x.ref); if (r.v === 'tel') await CH.dial(x.tel); if (r.v === 'ok') { if (x.mk) await SD.edit(A.today(), function (d) { MK.put(d, MK.byId(x.mk), null, true); }); else await KB.put(A.hday(), x.kab, 1); A.refresh(); }
      if (x.once && !x.mk && !x.kab && r.v !== 'z') { var l = await A.get('a:al', []); l.forEach(function (q) { if (q.id === x.id) q.off = true; }); await A.set('a:al', l); }
    } finally { hush(); showing = false; }
  }
  // הדלקת המחשב משינה: השעונים שביקשו זאת, לשבעת הימים הקרובים. הגשר משמיט שבת ויום טוב
  function wakes(n) { var o = [], d0 = A.keyOf(new Date()); list().forEach(function (x) { if (!x.wake || x.off) return; A.range(d0, A.add(d0, 6)).forEach(function (k) { if (!due(x, k)) return; var m = A.toMin(x.t), w = new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8), 0, m); if (+w > n) o.push({ x: +w, at: k + 'T' + x.t + ':00', text: 'אברך: ' + x.n, seconds: 30, volume: x.vol == null ? 70 : x.vol }); }); }); return o; }
  function needs() { return list().some(function (x) { return x.wake && !x.off; }); }
  async function outs() { if (bg) { A.fresh(); await A.get('a:conf', {}); } var l = await SD.autoOut(); if (!l.length) return; A.raw('notifications.showInApp', { message: 'אברך: נרשמה יציאה מ' + l.map(function (s) { return s.name + ' ב־' + s.to; }).join(', '), type: 'info' }); if (!bg && !document.querySelector('.a-dlg-bg')) A.refresh(); }
  function start(inBg) { bg = !!inBg; A.get('x:sndl', []).catch(function () {}); setInterval(function () { outs().catch(function () {}); }, 60000); setTimeout(function () { outs().catch(function () {}); }, bg ? 20000 : 6000); setInterval(function () { tick().catch(function (e) { if (window.ER) ER.log(e); }); }, 15000); setTimeout(function () { tick().catch(function () {}); }, 3000); }

  // ------------------------------------------------------------ עריכה
  function when(x) { return x.once ? A.dayTitle(x.once) : !x.days || x.days.length === 7 || !x.days.length ? 'כל יום' : 'ימים ' + x.days.map(function (i) { return A.DOWS[i]; }).join(' '); }
  async function edit(x) {
    var isNew = !x || !x.id, ref; x = Object.assign({ t: '06:30', n: '', days: [0, 1, 2, 3, 4, 5], snd: 'bell', vol: 70, snz: 5 }, x); ref = x.ref;
    var r = await A.dialog(isNew ? 'שעון או תזכורת' : 'עריכת השעון', '<div class="a-form"><label>שם <input type="text" id="al-n" maxlength="60" value="' + A.esc(x.n) + '" placeholder="קימה, מוסר, יציאה לכולל"></label><label>שעה <input type="time" id="al-t" value="' + A.esc(x.t) + '"></label><label>מתי <select id="al-k">' + PL.opts([['days', 'בימים קבועים'], ['once', 'פעם אחת']], x.once ? 'once' : 'days') + '</select></label><div class="chips" id="al-ds">' + A.DOWS.map(function (d, i) { return '<label class="chip"><input type="checkbox" data-ad0="' + i + '"' + (!x.days || x.days.indexOf(i) >= 0 ? ' checked' : '') + '>' + d + '</label>'; }).join('') + '</div><label id="al-ol">תאריך <input type="date" id="al-o" value="' + A.esc(x.once || (A.toMin(x.t) > A.nowMin() ? A.today() : A.add(A.today(), 1))) + '"></label>' +
      '<label>צליל <select id="al-s">' + PL.opts(sounds(), x.snd) + '</select> <button type="button" class="a-link" data-al-try="1">לשמוע</button></label><label>עוצמה <input type="range" class="ltr" id="al-v" min="10" max="100" step="5" value="' + (x.vol == null ? 70 : x.vol) + '"></label><label>נודניק (דקות) <input type="number" id="al-z0" min="1" max="60" value="' + (x.snz || 5) + '"></label><p class="f-src"><button type="button" class="a-btn is-s" data-al-bk="1">ספר לפתיחה עם הצלצול</button> <span class="muted" id="al-bn">' + A.esc(BK.name(ref) || 'לא נבחר') + '</span></p>' +
      (BR.on() ? '<label class="sd-inl"><input type="checkbox" class="sw" id="al-w"' + (x.wake ? ' checked' : '') + '> להדליק את המחשב ממצב שינה ולצלצל</label><p class="muted">ההדלקה דרך ״אחת שאלתי״. מחשב שכובה לגמרי אינו נדלק מעצמו. אין צלצול בשבת וביום טוב.</p>' : '') + '<p class="muted">הצלצול פועל כשאוצריא פתוחה.</p></div>', isNew ? [['ביטול', ''], ['הוספה', 'ok']] : [['מחיקה', 'del'], ['ביטול', ''], ['שמירה', 'ok']], function (b) {
      var s = b.querySelector('#al-k'), f = function () { b.querySelector('#al-ds').hidden = s.value !== 'days'; b.querySelector('#al-ol').hidden = s.value !== 'once'; }; s.addEventListener('change', f); f();
      b.addEventListener('click', async function (e) { if (e.target.closest('[data-al-try]')) { e.preventDefault(); play(b.querySelector('#al-s').value, +b.querySelector('#al-v').value); } if (e.target.closest('[data-al-bk]')) { var p = await BK.pick(); if (p) { ref = p; b.querySelector('#al-bn').textContent = BK.name(p); } } }); });
    hush(); if (!r.v) return; var l = await A.get('a:al', []); if (r.v === 'del') { await A.set('a:al', l.filter(function (q) { return q.id !== x.id; })); EN.wakeNow(); return A.refresh(); }
    var v = function (i) { return PL.val(r.box, '#al-' + i); }, isO = v('k') === 'once', ds = [].slice.call(r.box.querySelectorAll('[data-ad0]:checked')).map(function (e) { return +e.dataset.ad0; }); if (!v('t')) return A.toast('צריך לבחור שעה', 'error'); if (!isO && !ds.length) return A.toast('צריך לבחור לפחות יום אחד', 'error');
    var o = { id: x.id || A.uid('al'), n: v('n') || 'תזכורת', t: v('t'), days: isO ? undefined : ds, once: isO ? v('o') || A.today() : undefined, snd: v('s'), vol: +v('v'), snz: Math.min(60, Math.max(1, +v('z0') || 5)), ref: ref, src: x.src }, w = r.box.querySelector('#al-w'); if (w && w.checked) { o.wake = true; try { await EN.ensure(); } catch (e) { o.wake = false; A.toast(EN.why(e) + '. השעון נשמר בלי הדלקת המחשב', 'error'); } }
    var i = l.findIndex(function (q) { return q.id === o.id; }); if (i >= 0) l[i] = o; else l.push(o); await A.set('a:al', l); EN.wakeNow(); A.refresh(); return o;
  }
  function html() { return '<section class="a-card" id="al-card"><h3>שעון מעורר ותזכורות קופצות</h3>' + (list().map(function (x) { return '<div class="ch-r"><span class="ch-i">' + IC('clock') + '</span><div class="kb-m"><b><span class="ltr">' + A.esc(x.t) + '</span> · ' + A.esc(x.n) + '</b><small class="muted">' + A.esc(when(x)) + (x.wake ? ' · מדליק את המחשב' : '') + (x.off ? ' · כבוי' : '') + '</small></div><span class="ch-b"><label class="sd-inl"><input type="checkbox" class="sw" data-alo="' + x.id + '"' + (x.off ? '' : ' checked') + ' aria-label="פעיל"></label><button type="button" class="a-link" data-ale="' + x.id + '">עריכה</button></span></div>'; }).join('') || '<p class="muted">קימה בבוקר, מוסר, או כל שעה קבועה: חלונית קופצת עם צלצול ונודניק.</p>') + '<p><button type="button" class="a-btn is-s" data-ale="">הוספת שעון</button></p></section>'; }
  async function click(e) { var b = e.target.closest('[data-ale]'); if (!b) return false; await edit(list().filter(function (x) { return x.id === b.dataset.ale; })[0]); return true; }
  async function change(e) { var i = e.target.dataset.alo; if (!i) return false; var l = await A.get('a:al', []); l.forEach(function (x) { if (x.id === i) { x.off = !e.target.checked || undefined; if (x.once && !x.off && x.once < A.today()) x.once = A.today(); } }); await A.set('a:al', l); EN.wakeNow(); A.refresh(); return true; }
  return { start: start, html: html, click: click, change: change, edit: edit, wakes: wakes, needs: needs, sounds: sounds, files: files, play: play, hush: hush, due: due, next: next, tick: tick };
})();
