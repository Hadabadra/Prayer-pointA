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
      if (T[2]) { await EN.call('/phone/line/settings', { page: T[2] }, 15000); if ((await A.dialog('חיוג מהמחשב', '<p>אחרי שמסיימים בהגדרות של Windows, ממשיכים כאן.</p>', [['ביטול', ''], ['סיימתי, להמשיך', 'ok']])).v !== 'ok') return false; } else await EN.call('/phone/line/setup', {}, 240000);
    }
  }
  async function direct(d, o) {
    var r = await ready(); if (r !== true) return r; A.toast('מתחבר לטלפון ומחייג…');
    try { await EN.call('/phone/line/dial', { number: d }, 240000); }
    catch (e) { if (e.code !== 'choose_phone') throw e; var p = await CT.phone(true); if (!p) return false; await EN.call('/phone/line/connect', { id: p.id }, 240000); await EN.call('/phone/line/dial', { number: d }, 120000); }
    cur = { n: d, who: (o && o.who) || CT.nameOf(d) || d, ev: o && o.ev, ext: (o && o.ext) || '', s: { call: 'Dialing', seconds: 0 } }; if (A.cur() !== 'chav') await A.go('chav'); else A.refresh(); watch(cur); return true;
  }
  var CALL = { Dialing: 'מחייג', Incoming: 'שיחה נכנסת', Talking: 'בשיחה', Held: 'בהמתנה' };
  function callTx(c) { var n = c.s.seconds || 0; return (CALL[c.s.call] || 'מחייג') + (c.s.call === 'Talking' ? ' ' + Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2) : ''); }
  async function watch(c) {
    var fails = 0, quiet = 0; while (cur === c) {
      await new Promise(function (r) { setTimeout(r, 1500); }); if (cur !== c) return; var s; try { s = await EN.call('/phone/line/status', {}, 15000); fails = 0; } catch (e) { if (++fails > 4) break; continue; }
      if (!s.call) { if (c.seen || ++quiet > 6) break; continue; } var was = c.s, first = s.call === 'Talking' && !c.talk; c.seen = true; c.s = s; var t = A.$('ch-call-t'); if (t) t.textContent = callTx(c);
      if (first) { c.talk = true; if (cf().chRec === 'auto' && !rec) { c.rec = true; await start({ id: c.ev, who: c.who }); } } if (was.call !== s.call || was.muted !== s.muted || was.onPc !== s.onPc) refreshOn();
    }
    if (cur !== c) return; cur = null; if (c.rec && rec) await stop(); else refreshOn(); if (c.seen) A.toast('השיחה הסתיימה');
  }
  function refreshOn() { if (A.cur() === 'chav' && !/^(?:INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) A.refresh(); }
  function callHtml() {
    if (!cur) return ''; var s = cur.s, b = function (a, t, pri) { return '<button type="button" class="a-btn' + (pri ? ' is-pri' : '') + '" data-ln="' + a + '">' + t + '</button>'; };
    return '<section class="a-card ch-on" id="ch-call" role="status"><b>' + IC('phone') + A.esc(cur.who) + '</b> <span id="ch-call-t">' + A.esc(callTx(cur)) + '</span> ' + (s.call === 'Incoming' ? b('answer', 'מענה', 1) : '') + b('end', 'ניתוק', s.call !== 'Incoming') + (s.call === 'Talking' ? b('mute', s.muted ? 'ביטול ההשתקה' : 'השתקה') + b('sound', s.onPc ? 'העברת הקול לטלפון' : 'העברת הקול למחשב') + '<input type="text" id="ch-key" class="ltr" size="8" maxlength="20" placeholder="מקשים" aria-label="מקשים או שלוחה" value="' + A.esc(cur.ext) + '">' + b('keys', 'הקשה') : '') + '</section>';
  }
  async function line(a) {
    var c = cur; if (!c) return; try {
      if (a === 'keys') { var k = A.$('ch-key').value; for (var i = 0; i < k.length; i++) if (/[\d*#]/.test(k[i])) { await EN.call('/phone/line/key', { key: k[i] }, 15000); await new Promise(function (r) { setTimeout(r, 250); }); } else await new Promise(function (r) { setTimeout(r, 1200); }); c.ext = ''; if (A.$('ch-key')) A.$('ch-key').value = ''; return; }
      await EN.call('/phone/line/' + a, a === 'mute' ? { on: !c.s.muted } : a === 'sound' ? { pc: !c.s.onPc } : {}, 20000);
    } catch (e) { lsay(e); }
  }

  // ------------------------------------------------------------ חיוג
  async function dial(num, o) {
    var d = digits(num); if (!d && String(num || '').trim()) { var hit = CT.find(num, 9); if (hit.length === 1 || hit.length && hit.every(function (c) { return c[1] === hit[0][1]; })) d = digits(hit[0][1]); else if (hit.length) { var q = await A.dialog('למי לחייג?', hit.map(function (c) { return '<button type="button" class="aw-hit" data-v="' + A.esc(c[1]) + '"><b>' + A.esc(c[0]) + '</b> <small class="muted ltr">' + A.esc(c[1]) + '</small></button>'; }).join(''), [['ביטול', '']]); if (!q.v) return; d = digits(q.v); } }
    if (!d) return A.toast('צריך לכתוב מספר טלפון, או שם מאנשי הקשר', 'error');
    if (o && o.timer && (A.peek('a:conf') || {}).chTimer && !(await A.get('a:run', null))) await AW.timer('start');
    if (window.AVRECH_STANDALONE || !A.has()) { location.href = 'tel:' + d; return; }
    try { await EN.ensure(); if (cf().chVia !== 'ext') { var ok; try { ok = await direct(d, o); } catch (x) { return lsay(x); } if (ok !== 'ext') return; } await EN.call('/phone/call', { number: d }, 20000); A.toast('מחייג אל ' + d, 'ok'); }
    catch (e) { var c = await A.copy(d); A.toast(why(e) + (c ? '. המספר הועתק' : ''), 'error'); }
  }

  // ------------------------------------------------------------ הקלטה
  async function start(e) {
    try { await EN.ensure(); var who = (e && (e.who || e.title)) || 'שיחה'; await EN.call('/rec/start', { name: 'חברותא - ' + who, system: true }, 120000); rec = { ev: e && e.id, who: who, k: A.today(), t: A.hhmm(A.nowMin()), at: Date.now() }; A.toast('ההקלטה התחילה', 'ok'); if (cf().chTx === 'live') rec.live = await liveOn(rec); await A.set('x:rec', rec); }
    catch (x) { A.toast(why(x), 'error'); } A.refresh();
  }
  async function stop() {
    try { var d = await EN.call('/rec/stop', {}, 30000), id = '', r = rec || (await A.get('x:rec', null)) || { who: 'שיחה', k: A.today(), t: A.hhmm(A.nowMin()) };
      if (d && d.file) { var l = await recs(); id = A.uid('r'); l.unshift({ id: id, ev: r.ev, who: r.who, k: r.k, t: r.t, sec: d.seconds || 0, file: d.file, name: d.name || '' }); await A.set('a:rec', l); A.toast(d.silent ? 'ההקלטה נשמרה, אבל לא נשמע בה קול. כדאי לבדוק את המיקרופון' : 'ההקלטה נשמרה', d.silent ? 'error' : 'ok'); } }
    catch (x) { A.toast(why(x), 'error'); } rec = null; await A.set('x:rec', null); A.refresh();
    if (r && r.live) await liveOff(r, id); else if (id && !d.silent && cf().chTx === 'after') await transcribe((await recs()).filter(function (q) { return q.id === id; })[0], true);
  }

  // ------------------------------------------------------------ תמלול ב״קול סופר״
  async function ks(path, body, ms, onLine) {
    var q = { url: KS + path, method: body ? 'POST' : 'GET', headers: { 'X-HLT-Client': 'otzaria-plugin', 'Content-Type': 'application/json' }, timeoutMs: ms || 8000 }, status = 0, t = ''; if (body) q.body = JSON.stringify(body);
    var it = Otzaria.call('network.fetchStream', q); if (it && !it[Symbol.asyncIterator] && it.then) it = await it; if (it && it.data && it.data[Symbol.asyncIterator]) it = it.data; if (!it || !it[Symbol.asyncIterator]) throw new Error('offline');
    for await (var c of it) { if (c.type === 'response') status = c.status; else if (c.type === 'error') throw new Error('offline'); else if (c.type === 'data' && typeof c.body === 'string') t += c.body; }
    if (onLine) { t.split('\n').forEach(function (l) { if (l.trim()) try { onLine(JSON.parse(l)); } catch (e) {} }); return { status: status }; } var j = null; try { j = JSON.parse(t); } catch (e) {} return { status: status, json: j };
  }
  var KERR = { page_not_ready: '״קול סופר״ עדיין עולה. מנסים שוב בעוד רגע', busy: '״קול סופר״ עסוק בתמלול אחר', bad_url: '״קול סופר״ לא הצליח לקרוא את הקובץ' };
  // תוך כדי: ״קול סופר״ מקשיב למיקרופון, כמו ב״כתבן״, והשורות נאספות כאן. שורות מלפני ההקלטה לא נכנסות
  var live = null;
  async function liveOn(r) {
    try { var h = await ks('/api/plugin/hello'); if (h.status !== 200) throw new Error('offline'); var g = await ks('/api/plugin/command', { action: 'live-start' }, 20000); if (g.status !== 200) { A.toast((KERR[g.json && g.json.error] || 'התמלול לא התחיל') + '. ההקלטה נמשכת, ואפשר לתמלל אחריה', 'error'); return false; } }
    catch (e) { A.toast('״קול סופר״ אינה פועלת. ההקלטה נמשכת, ואפשר לתמלל אחריה', 'error'); return false; }
    live = liveNew(r); liveLoop(live); return true;
  }
  function liveNew(r) { return { at: r.at, seq: 0, lines: {}, ord: [], end: false, on: true, busy: false }; }
  function liveTx(v) { return v.ord.map(function (i) { return v.lines[i]; }).join('\n').trim(); }
  async function liveSync(v, wait) {
    await ks('/api/plugin/sync?after=' + v.seq + '&wait=' + wait, null, 45000, function (x) {
      if (x.seq > v.seq) v.seq = x.seq; (x.type === 'snapshot' ? x.lines || [] : x.type === 'line' || x.type === 'edit' ? [x.line || x] : []).forEach(function (l) { if (!l || l.source === 'file' || !(l.id in v.lines) && !(Date.parse(l.at) >= v.at - 2000)) return; if (!(l.id in v.lines)) v.ord.push(l.id); v.lines[l.id] = l.text || ''; });
      if (x.state) { v.on = !!x.state.recording; v.busy = !!x.state.busy; } });
  }
  async function liveLoop(v) { var f = 0; while (live === v && !v.end) { try { await liveSync(v, 10); f = 0; } catch (e) { if (++f > 5) return; await new Promise(function (r) { setTimeout(r, 2000); }); } var b = A.$('ch-live'); if (b) { b.textContent = v.ord.slice(-6).map(function (i) { return v.lines[i]; }).join('\n') || 'מקשיב…'; } } }
  async function liveOff(r, id) {
    var v = live || liveNew(r); v.end = true; live = null; try { await ks('/api/plugin/command', { action: 'live-stop' }, 20000); for (var i = 0, still = 0; i < 12 && still < 2; i++) { var n = v.ord.length; await liveSync(v, 2); still = !v.on && !v.busy && v.ord.length === n ? still + 1 : 0; } } catch (e) {}
    var t = liveTx(v), l = await recs(), q = l.filter(function (x) { return x.id === id; })[0]; if (q && t) { q.tx = t; await A.set('a:rec', l); } A.toast(t ? 'התמלול מוכן' : 'לא נקלט דיבור תוך כדי. אפשר לתמלל את ההקלטה', t ? 'ok' : 'error'); refreshOn();
  }
  async function pick(r) { var f = await A.raw('fs.pickUserFile', { title: 'בחירת ההקלטה: ' + (r.name || r.file || ''), extensions: ['wav', 'mp3', 'm4a', 'ogg', 'mp4'] }); if (!f.ok) { A.toast('אוצריא לא אפשרה לבחור קובץ', 'error'); return null; } return !f.data || f.data.cancelled ? null : f.data; }
  // הקלטה שלנו נמסרת ל״קול סופר״ בכתובת זמנית של ״אחת שאלתי״ (1.0.15). קובץ אחר, או גרסה ישנה — בוחרים בחלון של אוצריא
  async function transcribe(r, auto) {
    if (job) return A.toast('כבר מתבצע תמלול', 'error');
    try { var h = await ks('/api/plugin/hello'); if (h.status !== 200) throw new Error('offline'); } catch (e) { if (auto) return A.toast('ההקלטה נשמרה. לתמלול צריך לפתוח את ״קול סופר״', 'error'); var a = await A.dialog('תמלול', '<p>התמלול נעשה במחשב שלכם, בתוכנה החינמית ״קול סופר״ מאת חיים אליעזר שלמה, בלי לשלוח את ההקלטה החוצה. היא אינה פועלת עכשיו: פותחים אותה, או מתקינים דרך התוסף ״כתבן״, ומנסים שוב.</p>', [['סגירה', ''], ['לתוסף ״כתבן״', 'k']]); if (a.v === 'k') AW.openPlug(KATVAN[0], KATVAN[1]); return; }
    var f = null, own = false; if (r.file) try { f = { url: (await EN.call('/rec/share', { file: r.file }, 15000)).url, name: r.name || 'חברותא.wav' }; own = true; } catch (e) { if (auto) return A.toast(e.code === 'not_found' ? 'לתמלול אוטומטי צריך ״אחת שאלתי״ 1.0.15' : why(e), 'error'); }
    if (!f && !(f = await pick(r))) return;
    var g = null; await ks('/api/plugin/sync?after=0&wait=0', null, 15000, function (x) { if (x.seq > seq) seq = x.seq; }).catch(function () {});
    try { g = await ks('/api/plugin/file', { url: f.url, name: f.name }, 60000); if (own && !auto && g.json && g.json.error === 'bad_url' && (f = await pick(r))) g = await ks('/api/plugin/file', { url: f.url, name: f.name }, 60000); } catch (e) { return A.toast('אין חיבור ל״קול סופר״', 'error'); }
    if (g.status !== 200 || !g.json || !g.json.job) return A.toast(KERR[g.json && g.json.error] || (g.json && g.json.message) || 'התמלול לא התחיל', 'error');
    job = { id: g.json.job, rec: r.id, lines: {}, ord: [], seen: false }; A.refresh(); follow(job).catch(function () { finish(job, 'החיבור ל״קול סופר״ נקטע'); });
  }
  async function follow(j) {
    var fails = 0, take = function (l) { if (!l || l.job !== j.id) return; if (!(l.id in j.lines)) j.ord.push(l.id); j.lines[l.id] = l.text || ''; j.seen = true; }, rounds = 0;
    while (job === j) {
      var idle = false; try { await ks('/api/plugin/sync?after=' + seq + '&wait=20', null, 45000, function (x) {
        if (x.seq > seq) seq = x.seq; if (x.type === 'snapshot') (x.lines || []).forEach(take); if (x.type === 'line' || x.type === 'edit') take(x.line || x); var s = x.state || (x.type === 'state' ? x : null); if (s && s.state) s = s.state; if (s && 'busy' in s) { if (s.busy) j.run = true; else if (j.run || j.seen) idle = true; } }); fails = 0; }
      catch (e) { if (++fails > 3) return finish(j, 'החיבור ל״קול סופר״ נקטע'); await new Promise(function (r) { setTimeout(r, 2000); }); }
      var p = A.$('ch-prog'); if (!j.run && !j.seen && ++rounds > 9) return finish(j); if (p) p.textContent = 'מתמלל… ' + j.ord.length + ' שורות'; if (idle) return finish(j);
    }
  }
  async function finish(j, err) {
    if (job !== j) return; job = null; var t = j.ord.map(function (i) { return j.lines[i]; }).join('\n').trim(), l = await recs(), r = l.filter(function (x) { return x.id === j.rec; })[0];
    if (r && t) { r.tx = t; await A.set('a:rec', l); } A.toast(err || (t ? 'התמלול מוכן' : 'לא נמצא דיבור בהקלטה'), err || !t ? 'error' : 'ok'); if (A.cur() === 'chav') A.refresh();
  }
  async function editTx(r) {
    var x = await A.dialog('התמלול: ' + r.who + ', ' + A.heb(r.k), '<textarea id="ch-tx" class="ch-tx" rows="16">' + A.esc(r.tx || '') + '</textarea>', [['סגירה', ''], ['העתקה', 'copy'], ['ל״מה למדתי״', 'done'], ['לוורד לאוצריא', 'word'], ['שמירה', 'ok']]), v = x.box.querySelector('#ch-tx').value.trim(); if (!x.v) return;
    var l = await recs(); l.forEach(function (q) { if (q.id === r.id) q.tx = v; }); await A.set('a:rec', l);
    if (x.v === 'copy') A.toast((await A.copy(v)) ? 'הועתק' : 'ההעתקה לא הצליחה', 'ok');
    if (x.v === 'done') { await SD.edit(r.k, function (d) { d.w = d.w || {}; d.w['*'] = (d.w['*'] ? d.w['*'] + '\n' : '') + v; }); A.toast('נוסף ל״מה למדתי״', 'ok'); }
    if (x.v === 'word') await BK.word('חברותא - ' + A.cleanName(r.who + ' ' + A.heb(r.k)) + '.docx', EX.docx('חברותא: ' + r.who, A.dayTitle(r.k), [{ t: 'תמלול', p: v.split(/\n+/), h: [], r: [], only: 1 }])); A.refresh();
  }

  // ------------------------------------------------------------ העמוד
  function when(e) { var d = e.rep === 'days' ? 'ימים ' + (e.days || []).map(function (i) { return A.DOWS[i]; }).join(' ') : e.rep === 'day' ? 'כל יום' : e.rep === 'week' ? 'כל יום ' + A.DOW[A.wd(e.date)] : A.dayTitle(e.date); return d + (e.time ? ', ' + e.time + (e.to ? '–' + e.to : '') : ''); }
  async function render(el) {
    var evs = (await A.get('a:events', [])).filter(function (e) { return e.kind === 'chav'; }), t = A.today(), on = PL.upcoming(evs, t, 0).map(function (x) { return x.e.id; }), l = await recs(), app = A.has() && !window.AVRECH_STANDALONE; rec = rec || (app ? await A.get('x:rec', null) : null);
    var b = function (a, id, tx, pri) { return '<button type="button" class="a-btn is-s' + (pri ? ' is-pri' : '') + '" data-ch="' + a + '" data-id="' + id + '">' + tx + '</button>'; };
    var row = function (e) { var m = mode(e), now = on.indexOf(e.id) >= 0; return '<div class="ch-r" id="ch-' + e.id + '"><span class="ch-i">' + IC(m === 'phone' ? 'phone' : m === 'pc' ? 'screen' : 'chav') + '</span><div class="kb-m"><b>' + A.esc(e.who || e.title) + '</b><small class="muted">' + A.esc(when(e)) + ' · ' + MODES.filter(function (x) { return x[0] === m; })[0][1] + (m === 'front' && e.place ? ', ' + A.esc(e.place) : '') + (e.material ? ' · ' + A.esc(e.material) : '') + '</small></div>' +
      '<span class="ch-b">' + (e.phone ? b('dial', e.id, IC('phone') + 'חיוג', m === 'phone') : '') + (m === 'pc' ? b('plug', e.id, IC('screen') + 'פתיחת ״חברותא״', 1) : '') + (app && !rec ? b('rec', e.id, IC('mic') + 'הקלטה') : '') + (e.ref ? b('book', e.id, IC('daily') + 'הספר') : '') + (now ? '<label class="sd-inl"><input type="checkbox" class="sw" data-cd="' + e.id + '"' + (e.done && e.done[t] ? ' checked' : '') + '> למדנו היום</label>' : '') + '<button type="button" class="a-link" data-ch="edit" data-id="' + e.id + '">עריכה</button></span></div>'; };
    el.innerHTML = '<div class="a-head"><h2>' + A.esc(A.titleOf('chav')) + '</h2><div class="a-tools"><button type="button" class="a-btn is-pri" data-ch="add" id="ch-add">חברותא חדשה</button></div></div>' +
      callHtml() + (rec ? '<section class="a-card ch-on" role="status"><b>' + IC('mic') + 'מקליט: ' + A.esc(rec.who) + '</b> <span class="muted">מ־' + A.esc(rec.t) + '</span> <button type="button" class="a-btn is-pri" data-ch="stop">עצירה ושמירה</button></section>' + (rec.live ? '<section class="a-card"><h3>תמלול תוך כדי</h3><p id="ch-live" class="ch-lv" aria-live="polite">' + A.esc(live ? liveTx(live) || 'מקשיב…' : 'מקשיב…') + '</p></section>' : '') : '') +
      '<section class="a-card" id="ch-list">' + (evs.map(row).join('') || '<p class="muted">עוד לא נקבעה חברותא. אפשר גם לכתוב בתיבה למעלה: ״חברותא עם משה בימים א׳ עד ה׳ בשעה 4״.</p>') + '</section>' +
      '<section class="a-card" id="ch-dial"><h3>חיוג</h3><p class="f-src"><input type="text" id="ch-num" maxlength="60" placeholder="שם או מספר" aria-label="שם או מספר טלפון" autocomplete="off"><datalist id="ch-dl"></datalist> <button type="button" class="a-btn" data-ch="num">' + IC('phone') + 'חיוג</button>' + (app && !rec ? ' <button type="button" class="a-btn" data-ch="rec">' + IC('mic') + 'הקלטה בלי קביעות</button>' : '') + '</p><label class="sd-inl"><input type="checkbox" class="sw" id="ch-tm"' + ((A.peek('a:conf') || {}).chTimer ? ' checked' : '') + '> להתחיל טיימר לימוד עם חיוג לחברותא או לקו שיעורים</label>' + (app ? '<p class="ch-set">' + sel('chVia', 'חיוג', [['', 'ישיר מהמחשב'], ['ext', 'בתוכנה אחרת']]) + sel('chRec', 'הקלטה בשיחה ישירה', [['', 'ידנית'], ['auto', 'אוטומטית']]) + sel('chTx', 'תמלול', [['', 'ידני'], ['live', 'תוך כדי'], ['after', 'אוטומטי אחרי ההקלטה']]) + '</p>' + (cf().chRec === 'auto' ? '<p class="muted">לפני הקלטה צריך ליידע את החברותא.</p>' : '') + (cf().chTx === 'live' ? '<p class="muted">תוך כדי, ״קול סופר״ שומע את המיקרופון בלבד. עם אוזניות הצד השני לא ייכנס, ואז עדיף לתמלל אחרי ההקלטה.</p>' : '') : '') + '</section>' + (await CT.html()) +
      (app ? '<section class="a-card" id="ch-recs"><h3>הקלטות ותמלולים</h3>' + (l.map(function (r) { var run = job && job.rec === r.id; return '<div class="ch-r"><span class="ch-i">' + IC('mic') + '</span><div class="kb-m"><b>' + A.esc(r.who) + '</b><small class="muted">' + A.esc(A.dayTitle(r.k)) + ', ' + A.esc(r.t) + (r.sec ? ' · ' + (r.sec < 90 ? 'דקה' : Math.round(r.sec / 60) + ' דקות') : '') + (r.tx ? ' · יש תמלול' : '') + '</small></div><span class="ch-b">' + (run ? '<span class="muted" id="ch-prog">מתמלל…</span>' : r.tx ? b('tx', r.id, 'עריכת התמלול', 1) : b('trans', r.id, 'תמלול')) + '<button type="button" class="a-link" data-ch="folder">פתיחת התיקייה</button><button type="button" class="a-link" data-ch="rdel" data-id="' + r.id + '">הסרה</button></span></div>'; }).join('') || '<p class="muted">עוד אין הקלטות. לפני הקלטה כדאי לוודא שהחברותא יודע ומסכים.</p>') + '<p><button type="button" class="a-link" data-ch="file">תמלול של קובץ אחר</button></p></section>' : '') +
      '<details class="a-card" id="ch-how"><summary><b>מה צריך לחיוג ולהקלטה</b></summary><ul><li>״אחת שאלתי״ 1.0.15 ומעלה, פועלת במחשב. <button type="button" class="a-link" data-ch="achat">הורדה</button></li><li>לחיוג ישיר: Windows 11, וטלפון שמצומד למחשב ב־Bluetooth, גם טלפון כשר. המחשב הוא הדיבורית, והקול ברמקול ובמיקרופון שלו. בחיוג הראשון עוברים על ההכנות. הרכיב מבוסס על ״דיבורית״ של YAHBDK.</li><li>לחיוג בתוכנה אחרת: ״קישור לטלפון״ של Windows, או תוכנה שמוגדרת כברירת מחדל לקישורי טלפון. בלי תוכנה כזו המספר מועתק. <button type="button" class="a-link" data-ch="dib">על ״דיבורית״, במתמחים טופ</button></li><li>לתמלול: ״קול סופר״, שמותקנת עם התוסף ״כתבן״. <button type="button" class="a-link" data-ch="katvan">לתוסף</button></li><li>ללימוד משני מחשבים: התוסף ״חברותא״ והגשר שלו, מאת יהודה זקש. <button type="button" class="a-link" data-ch="plug">לתוסף</button></li></ul><p class="muted">בהקלטה הראשונה נפתח חלון אישור. הקובץ נשמר במחשב בלבד, בתיקייה ״אברך - הקלטות״ שבמסמכים.</p></details>';
    CT.wire(el); CT.complete(el.querySelector('#ch-num'), el.querySelector('#ch-dl'));
    el.querySelector('#ch-num').addEventListener('keydown', function (e) { if (e.key === 'Enter') dial(e.target.value); });
    el.onclick = async function (e) {
      if (await CT.click(e)) return; var ln = e.target.closest('[data-ln]'); if (ln) return line(ln.dataset.ln); var q = e.target.closest('[data-ch]'); if (!q) return; var a = q.dataset.ch, ev = evs.filter(function (x) { return x.id === q.dataset.id; })[0], r = l.filter(function (x) { return x.id === q.dataset.id; })[0];
      if (a === 'add') return PL.editEvent({ kind: 'chav', date: t, rep: 'days', days: [0, 1, 2, 3, 4], remind: 0, isNew: 1 }); if (a === 'edit') return PL.editEvent(ev); if (a === 'dial') return dial(ev.phone, { timer: true, who: ev.who, ev: ev.id }); if (a === 'num') return dial(el.querySelector('#ch-num').value);
      if (a === 'plug') return AW.openPlug(PLUG, PLUG_URL); if (a === 'katvan') return AW.openPlug(KATVAN[0], KATVAN[1]); if (a === 'achat') return A.openUrl(AW.ACHAT); if (a === 'dib') return A.openUrl(DIB); if (a === 'book') return BK.open(ev.ref);
      if (a === 'rec') return start(ev); if (a === 'stop') return stop(); if (a === 'trans') return transcribe(r); if (a === 'tx') return editTx(r); if (a === 'folder') { try { await EN.ensure(); await EN.call('/rec/folder', {}); } catch (x) { A.toast(why(x), 'error'); } return; }
      if (a === 'file') { var n = { id: A.uid('r'), who: 'קובץ', k: t, t: A.hhmm(A.nowMin()) }; l.unshift(n); await A.set('a:rec', l); await transcribe(n); if (!job) await A.set('a:rec', (await recs()).filter(function (x) { return x.id !== n.id; })); return A.refresh(); }
      if (a === 'rdel' && (await A.confirm('הסרה מהרשימה', 'להסיר מהרשימה, עם התמלול? קובץ ההקלטה נשאר בתיקייה.'))) { await A.set('a:rec', l.filter(function (x) { return x !== r; })); A.refresh(); }
    };
    el.onchange = async function (e) { if (await CT.change(e)) return; if (e.target.dataset.cf) { var f = await A.get('a:conf', {}); f[e.target.dataset.cf] = e.target.value; await A.set('a:conf', f); return A.refresh(); } if (e.target.id === 'ch-tm') { var c = await A.get('a:conf', {}); c.chTimer = e.target.checked; return A.set('a:conf', c); } var d = e.target.dataset.cd; if (d) { await PL.toggleDone(d, t, e.target.checked); A.refresh(); } };
  }
  function sel(k, t, o) { return '<label>' + t + ' <select data-cf="' + k + '">' + o.map(function (x) { return '<option value="' + x[0] + '"' + ((cf()[k] || '') === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>'; }
  A.page({ id: 'chav', title: 'חברותא', render: render });
  return { MODES: MODES, dial: dial, ready: ready, digits: digits };
})();
