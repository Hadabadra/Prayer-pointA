/* אברך — אנשי קשר לחיוג ולבחירת חברותא: מהטלפון ב-Bluetooth (דרך ״אחת שאלתי״ 1.0.14), מקובץ VCF או CSV, או ביד. קווי שיעורים, ומי התקשר בזמן הסדר.
   x:cont = { at, phone: { id, name }, list: [[שם, מספר]], calls: [{ name, number, kind, time }], callsAt } — מחוץ ל-a:, ולכן לא נכנס לגיבוי ולקובץ שמורידים.
   a:lines = [{ id, n: שם, p: מספר, x: שלוחה }] */
'use strict';

var CT = (function () {
  var open = '', ERR = { no_bluetooth: 'אין במחשב Bluetooth פעיל', not_paired: 'הטלפון אינו מצומד למחשב. מצמידים אותו בהגדרות ה־Bluetooth של Windows', not_found: 'צריך לעדכן את ״אחת שאלתי״ לגרסה 1.0.14 ומעלה', forbidden: 'הסנכרון לא אושר בחלון של ״אחת שאלתי״' };
  function data() { return A.peek('x:cont') || { list: [] }; }
  async function load() { var d = (await A.get('x:cont', null)) || {}; d.list = d.list || []; await A.set('x:cont', d); return d; }
  function num(s) { return String(s || '').replace(/[^\d+*#]/g, '').replace(/^(?:\+|00)972(?=\d{8,9}$)/, '0'); }
  function nrm(s) { return String(s || '').replace(/[\u0591-\u05C7״׳"'.,()\-–]/g, '').replace(/[ךםןףץ]/g, function (c) { return { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' }[c]; }).toLowerCase().trim(); }
  // לפי שם (כל המילים, בכל סדר) או לפי תחילת המספר
  // לא נמצא: שם דומה, לשגיאות כתיב
  function find(q, max) { var l = exact(q, max), w = nrm(q).split(/\s+/).filter(Boolean); if (l.length || !w.length || /\d/.test(q)) return l; return data().list.map(function (c) { var n = nrm(c[0]).split(/\s+/), z = 0; return [w.every(function (x) { var b = Math.min.apply(null, n.map(function (y) { return FZ.dist(x, y); })); z += b; return b <= FZ.limit(x.length); }) ? z : -1, c]; }).filter(function (x) { return x[0] >= 0; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, max || 30).map(function (x) { return x[1]; }); }
  function exact(q, max) {
    var d = num(q), w = nrm(q).split(/\s+/).filter(Boolean); if (!w.length) return [];
    return data().list.map(function (c) { var n = nrm(c[0]), s = 0; if (/^[\d+*#\s-]+$/.test(q)) s = c[1].indexOf(d) === 0 ? 2 : d.length > 3 && c[1].indexOf(d) > 0 ? 1 : 0; else if (w.every(function (x) { return n.indexOf(x) >= 0; })) s = n === nrm(q) ? 4 : n.indexOf(w[0]) === 0 ? 3 : (' ' + n).indexOf(' ' + w[0]) >= 0 ? 2 : 1; return [s, c]; }).filter(function (x) { return x[0]; }).sort(function (a, b) { return b[0] - a[0] || (a[1][0] < b[1][0] ? -1 : 1); }).slice(0, max || 30).map(function (x) { return x[1]; });
  }
  function nameOf(p) { p = num(p); var c = data().list.filter(function (x) { return x[1] === p; })[0]; return c ? c[0] : ''; }

  // ------------------------------------------------------------ קריאת קובץ: vCard (גם מקודד) או CSV
  function qp(s) { var b = [], e = new TextEncoder(); for (var i = 0; i < s.length; i++) { var h = s[i] === '=' && s.slice(i + 1, i + 3); if (h && /^[0-9A-Fa-f]{2}$/.test(h)) { b.push(parseInt(h, 16)); i += 2; } else e.encode(s[i]).forEach(function (x) { b.push(x); }); } return new TextDecoder().decode(new Uint8Array(b)); }
  function read(t) {
    var o = []; t = String(t).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    if (/BEGIN:VCARD/i.test(t)) {
      var L = []; t.split('\n').forEach(function (l) { var p = L.length ? L[L.length - 1] : ''; if (/=$/.test(p) && /QUOTED-PRINTABLE/i.test(p.split(':')[0]) && !/^(?:END|TEL|FN|N|VERSION|EMAIL|X-[A-Z-]+)[;:]/.test(l)) L[L.length - 1] = p.slice(0, -1) + l; else if (/^[ \t]/.test(l) && L.length) L[L.length - 1] += l.slice(1); else L.push(l); });
      var c = null; L.forEach(function (l) { var i = l.indexOf(':'); if (i < 0) return; var h = l.slice(0, i).toUpperCase(), k = h.split(';')[0].split('.').pop().trim(), v = l.slice(i + 1); if (/QUOTED-PRINTABLE/.test(h)) v = qp(v); v = v.trim(); var u = function (s) { return s.replace(/\\([,;])/g, '$1').trim(); };
        if (k === 'BEGIN') c = { fn: '', n: '', t: [] }; else if (!c) return; else if (k === 'FN') c.fn = u(v); else if (k === 'N') { var q = v.split(/;/).map(u); c.n = [q[1], q[2], q[0]].filter(Boolean).join(' '); } else if (k === 'TEL') c.t.push(v); else if (k === 'END') { c.t.forEach(function (x) { o.push([c.fn || c.n, x]); }); c = null; } });
    } else t.split('\n').forEach(function (l) { var f = l.split(/[,;\t]/).map(function (x) { return x.replace(/^\s*"|"\s*$/g, '').trim(); }), p = f.filter(function (x) { return /^[\d+()\s.-]{7,20}$/.test(x) && num(x).length > 6; }), n = f.filter(function (x) { return /[A-Za-zא-ת]/.test(x); }); if (p.length && n.length) p.forEach(function (x) { o.push([n.slice(0, 2).join(' '), x]); }); });
    return tidy(o);
  }
  function tidy(l) { var seen = {}; return l.map(function (c) { return [String(c[0] || '').slice(0, 80).trim() || num(c[1]), num(c[1])]; }).filter(function (c) { var k = c.join('|'); if (c[1].length < 2 || seen[k]) return false; return (seen[k] = 1); }).sort(function (a, b) { return a[0].localeCompare(b[0], 'he'); }); }
  async function save(l, how) { var d = await load(); d.list = tidy(how === 'add' ? d.list.concat(l) : l); d.at = Date.now(); await A.set('x:cont', d); return d.list.length; }

  // ------------------------------------------------------------ הטלפון
  function can() { return A.has() && !window.AVRECH_STANDALONE; }
  async function phone(again) {
    var d = await load(), r = await EN.call('/phone/devices', {}, 20000), l = r.devices || []; if (!l.length) throw Object.assign(new Error(), { code: 'not_paired' });
    var x = !again && d.phone && l.filter(function (p) { return p.id === d.phone.id; })[0]; if (!x && l.length === 1) x = l[0];
    if (!x) { var q = await A.dialog('איזה טלפון?', l.map(function (p) { return '<button type="button" class="aw-hit" data-v="' + A.esc(p.id) + '"><b>' + A.esc(p.name) + '</b>' + (p.connected ? ' <small class="muted">מחובר</small>' : '') + '</button>'; }).join(''), [['ביטול', '']]); x = l.filter(function (p) { return p.id === q.v; })[0]; if (!x) return null; }
    d.phone = { id: x.id, name: x.name }; await A.set('x:cont', d); return d.phone;
  }
  function say(e) { A.toast(ERR[e && e.code] || (/^phone_|^busy$|^locked$/.test((e && e.code) || '') && e.message) || EN.why(e), 'error'); }
  function wait(t) { var e = A.$('ct-st'); if (e) e.textContent = t; }
  async function sync() {
    try { wait('מתחבר לטלפון…'); await EN.ensure(); var p = await phone(); if (!p) return wait(''); wait('קורא מהטלפון. ייתכן שצריך לאשר בטלפון. עם הרבה אנשי קשר זה נמשך דקה או שתיים…'); var r = await EN.call('/phone/contacts', { id: p.id }, 180000), l = []; r.contacts.forEach(function (c) { c.numbers.forEach(function (n) { l.push([c.name, n]); }); });
      if (!l.length) { wait(''); return A.toast('הטלפון לא מסר אנשי קשר', 'error'); } var n = await save(l); A.toast(n + ' מספרים נקלטו מהטלפון', 'ok'); A.refresh(); }
    catch (e) { wait(''); say(e); }
  }
  async function diburit() { try { await EN.ensure(); var r = await EN.call('/phone/contacts/diburit', {}, 120000), l = []; r.contacts.forEach(function (c) { c.numbers.forEach(function (n) { l.push([c.name, n]); }); }); if (!l.length) return A.toast('אין אנשי קשר ב״דיבורית״', 'error'); open = 'cont'; var n = await save(l, 'add'); A.toast(l.length + ' מספרים נקראו. ברשימה ' + n, 'ok'); A.refresh(); } catch (e) { A.toast(e.code === 'not_found' ? 'צריך לעדכן את ״אחת שאלתי״ לגרסה 1.0.16' : e.code === 'no_diburit' ? e.message : ERR[e.code] || EN.why(e), 'error'); } }
  async function calls() {
    try { wait('קורא את השיחות מהטלפון…'); await EN.ensure(); var p = await phone(); if (!p) return wait(''); var r = await EN.call('/phone/calls', { id: p.id }, 120000), d = await load(); d.calls = r.calls.slice(0, 200); d.callsAt = Date.now(); await A.set('x:cont', d); open = 'miss'; A.refresh(); }
    catch (e) { wait(''); say(e); }
  }
  // שיחות שלא נענו בזמן סדר של היום. טלפון שאינו מוסר שעות — האחרונות, בלי סינון
  function missed() {
    var d = data(), l = (d.calls || []).filter(function (c) { return c.kind === 'missed'; }), k = A.today(), timed = l.some(function (c) { return c.time; }), seen = {};
    if (timed) { var W = SD.on(k).map(function (s) { s = SD.eff(k, s); return [A.toMin(s.from), A.toMin(s.to)]; }).filter(function (w) { return w[0] != null && w[1] != null; }).map(function (w) { return w[1] <= w[0] ? [w[0], w[1] + 1440] : w; });
      l = l.filter(function (c) { if (!c.time) return false; var m = A.toMin(c.time.slice(11, 16)) + (A.num(c.time.slice(0, 10)) - A.num(k)) * 1440; return W.some(function (w) { return m >= w[0] && m <= w[1]; }); }); }
    return { timed: timed, l: l.filter(function (c) { var n = num(c.number); if (!n || seen[n]) return false; return (seen[n] = 1); }).slice(0, 15) };
  }

  // ------------------------------------------------------------ החלקים בעמוד החברותא
  function row(c, chav) { return '<div class="ch-r ct-r"><div class="kb-m"><b>' + A.esc(c[0]) + '</b><small class="muted ltr">' + A.esc(c[1]) + '</small></div><span class="ch-b"><button type="button" class="a-btn is-s" data-ct="dial" data-n="' + A.esc(c[1]) + '">' + IC('phone') + 'חיוג</button>' + (chav ? '<button type="button" class="a-link" data-ct="chav" data-n="' + A.esc(c[1]) + '" data-w="' + A.esc(c[0]) + '">לקבוע חברותא</button>' : '') + '</span></div>'; }
  function b(a, t, p) { return '<button type="button" class="a-btn is-s' + (p ? ' is-pri' : '') + '" data-ct="' + a + '">' + t + '</button>'; }
  async function linesHtml() {
    var ln = await A.get('a:lines', []); return '<section class="a-card" id="ch-lines"><h3>קווי שיעורים</h3>' + (ln.map(function (x) { return '<div class="ch-r"><span class="ch-i">' + IC('phone') + '</span><div class="kb-m"><b>' + A.esc(x.n) + '</b><small class="muted"><span class="ltr">' + A.esc(x.p) + '</span>' + (x.x ? ' · אחרי המענה מקישים <span class="ltr">' + A.esc(x.x) + '</span>' : '') + '</small></div><span class="ch-b"><button type="button" class="a-btn is-s" data-ct="line" data-id="' + x.id + '">' + IC('phone') + 'חיוג</button><button type="button" class="a-link" data-ct="ledit" data-id="' + x.id + '">עריכה</button></span></div>'; }).join('') || '<p class="muted">מספרים של שיעורים בטלפון, עם השלוחה, לחיוג בלחיצה.</p>') + '<p>' + b('ladd', 'הוספת קו') + '</p><p class="muted" id="ct-st" role="status"></p></section>';
  }
  async function html() {
    var d = await load(), app = can(), n = d.list.length;
    return '<details class="a-card" id="ch-cont"' + (open === 'cont' ? ' open' : '') + '><summary><b>אנשי קשר</b> <span class="muted">' + (n ? n + ' מספרים' + (d.phone ? ' · ' + A.esc(d.phone.name) : '') + (d.at ? ' · ' + A.esc(A.heb(A.keyOf(new Date(d.at)))) : '') : 'עוד לא נוספו') + '</span></summary><p class="f-src">' + (app ? b('sync', n ? 'סנכרון מחדש מהטלפון' : 'סנכרון מהטלפון', !n) : '') + (app ? ' ' + b('dib', 'מהתוכנה ״דיבורית״') : '') + ' <label class="a-btn is-s">ייבוא מקובץ<input type="file" id="ct-file" accept=".vcf,.csv,.txt" hidden></label>' + (n ? ' <button type="button" class="a-link" data-ct="clear">מחיקת הרשימה</button>' : '') + '</p>' +
      (n ? '<input type="search" class="q-in" id="ct-q" placeholder="שם או מספר" autocomplete="off"><div id="ct-l" class="ct-l"></div>' : '') + '<p class="muted">' + (app ? 'הסנכרון ב־Bluetooth, גם מטלפון כשר, דרך ״אחת שאלתי״ 1.0.14. הטלפון צריך להיות מצומד למחשב, ולאשר לו העברת נתונים. ' : '') + 'קובץ VCF או CSV נקלט בלי ״אחת שאלתי״. הרשימה נשמרת רק במחשב הזה, ולא נכנסת לגיבוי.</p><p class="muted" id="ct-st" role="status"></p></details>';
  }
  // מי התקשר בזמן הסדר: בעמוד שמירת סדרים
  async function missHtml() {
    var d = await load(), app = can(), m = missed();
    return (app ? '<details class="a-card" id="ch-miss"' + (open === 'miss' ? ' open' : '') + '><summary><b>מי התקשר בזמן הסדר</b></summary>' + (d.callsAt ? (m.l.length ? (m.timed ? '' : '<p class="muted">הטלפון הזה אינו מוסר את שעות השיחות, ולכן אלה השיחות האחרונות שלא נענו.</p>') + m.l.map(function (c) { var w = c.name || nameOf(c.number) || c.number; return '<div class="ch-r"><div class="kb-m"><b>' + A.esc(w) + '</b><small class="muted">' + (c.time ? c.time.slice(11, 16) + ' · ' : '') + '<span class="ltr">' + A.esc(num(c.number)) + '</span></small></div><span class="ch-b"><button type="button" class="a-btn is-s" data-ct="dial" data-n="' + A.esc(num(c.number)) + '">' + IC('phone') + 'חיוג</button><button type="button" class="a-link" data-ct="task" data-w="' + A.esc(w) + '">להזכיר לי</button></span></div>'; }).join('') : '<p class="muted">לא היו שיחות שלא נענו בזמן הסדרים של היום.</p>') : '<p class="muted">לומדים בלי הטלפון, ואחרי הסדר רואים למי לחזור.</p>') + '<p>' + b('calls', d.callsAt ? 'רענון מהטלפון' : 'קריאה מהטלפון') + '</p><p class="muted" id="ct-st" role="status"></p></details>' : '');
  }
  async function line(x) {
    var r = await A.dialog(x ? 'עריכת קו' : 'קו שיעורים חדש', '<div class="a-form"><label>שם <input type="text" id="cl-n" maxlength="40" value="' + A.esc(x ? x.n : '') + '" placeholder="הדף היומי"></label><label>מספר <input type="tel" class="ltr" id="cl-p" maxlength="20" value="' + A.esc(x ? x.p : '') + '"></label><label>שלוחה (לא חובה) <input type="text" class="ltr" id="cl-x" maxlength="20" value="' + A.esc(x && x.x || '') + '" placeholder="2, 1"></label></div>', x ? [['מחיקה', 'del'], ['ביטול', ''], ['שמירה', 'ok']] : [['ביטול', ''], ['הוספה', 'ok']]);
    if (!r.v) return; var l = await A.get('a:lines', []); if (r.v === 'del') l = l.filter(function (q) { return q.id !== x.id; });
    else { var o = { id: x ? x.id : A.uid('l'), n: PL.val(r.box, '#cl-n'), p: CH.digits(PL.val(r.box, '#cl-p')), x: PL.val(r.box, '#cl-x') }; if (!o.p) return A.toast('המספר אינו תקין', 'error'); o.n = o.n || o.p; var i = l.findIndex(function (q) { return q.id === o.id; }); if (i >= 0) l[i] = o; else l.push(o); }
    await A.set('a:lines', l); A.refresh();
  }
  function wire(el) { var q = el.querySelector('#ct-q'); if (!q) return; var draw = function () { var v = q.value.trim(), l = v ? find(v, 40) : data().list.slice(0, 40); el.querySelector('#ct-l').innerHTML = l.map(function (c) { return row(c, true); }).join('') || '<p class="muted">לא נמצא.</p>'; }; q.addEventListener('input', draw); draw(); }
  async function click(e) {
    var b = e.target.closest('[data-ct]'); if (!b) return false; var z = b.dataset, a = z.ct;
    if (a === 'dial') await CH.dial(z.n); else if (a === 'sync') { open = 'cont'; await sync(); } else if (a === 'dib') await diburit(); else if (a === 'calls') await calls(); else if (a === 'chav') await PL.editEvent({ kind: 'chav', date: A.today(), rep: 'days', days: [0, 1, 2, 3, 4], remind: 0, who: z.w, phone: z.n, mode: 'phone' });
    else if (a === 'ladd') await line(); else if (a === 'ledit' || a === 'line') { var x = (await A.get('a:lines', [])).filter(function (q) { return q.id === z.id; })[0]; if (a === 'ledit') await line(x); else { await CH.dial(x.p, { timer: true, who: x.n, ext: x.x, les: true }); if (x.x) wait('אחרי המענה מקישים: ' + x.x); } }
    else if (a === 'task') { var l = await A.get('a:tasks', []); l.push({ id: A.uid('t'), t: 'לחזור אל ' + z.w, due: A.today() }); await A.set('a:tasks', l); A.toast('נוסף למשימות של היום', 'ok'); }
    else if (a === 'clear' && (await A.confirm('מחיקת אנשי הקשר', 'למחוק את הרשימה מהתוסף? בטלפון לא משתנה כלום.'))) { await A.set('x:cont', { list: [] }); A.refresh(); } return true;
  }
  async function change(e) { if (e.target.id !== 'ct-file') return false; var f = e.target.files[0]; if (!f) return true; var l = read(await f.text()); if (!l.length) { A.toast('לא נמצאו בקובץ שמות עם מספרים', 'error'); return true; } open = 'cont'; var n = await save(l, 'add'); A.toast(l.length + ' מספרים נקראו. ברשימה ' + n, 'ok'); A.refresh(); return true; }
  // השלמת שם בזמן הקלדה: input + datalist, ומילוי המספר כשנבחר שם מהרשימה
  function complete(inp, dl, tel) { inp.setAttribute('list', dl.id); inp.addEventListener('input', function () { var v = inp.value.trim(), l = v ? find(v, 15) : []; dl.innerHTML = l.map(function (c) { return '<option value="' + A.esc(c[0]) + '">' + A.esc(c[1]) + '</option>'; }).join(''); var x = l.filter(function (c) { return c[0] === v; })[0]; if (x && tel && (!tel.value || tel._ct)) { tel.value = x[1]; tel._ct = 1; } }); }
  return { linesHtml: linesHtml, missHtml: missHtml, load: load, phone: phone, find: find, near: function (q) { return !exact(q, 1).length; }, read: read, html: html, wire: wire, click: click, change: change, complete: complete, num: num, nameOf: nameOf, missed: missed };
})();
