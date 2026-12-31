/* אברך — זמני תפילות בלי אינטרנט: קובץ נתונים שהמשתמש מוריד ומכניס (MapsOffline, minyanim.mapsdata). הקובץ אינו ארוז בתוסף.
   הנתונים: נדרים פלוס – פרויקט זמני תפילות הארצי. האריזה: MapsOffline מאת יוסי מחשבים. מבנה הקובץ נלמד מ-minyanim.rs שלו.
   x:mny = { at: מתי הוכנס, d: תאריך הנתונים, n: בתי כנסת, z: הקובץ עצמו, base64 }. מחוץ ל-a:, ולכן לא בגיבוי. */
'use strict';

var MN = (function () {
  var OLD = 14, mem = null, NAME = 'minyanim/minyanim.json';
  function bad(m) { return Object.assign(new Error(m), { code: 'own' }); }
  // קובץ אחד מתוך ה-ZIP, לפי הרשימה שבסופו. מוגבל ל-40 מ״ב אחרי הפתיחה
  async function read(buf) {
    var b = new Uint8Array(buf), v = new DataView(buf), e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw bad('זה אינו קובץ הנתונים. צריך את הקובץ minyanim.mapsdata, כמו שירד');
    for (var n = v.getUint16(e + 10, true), p = v.getUint32(e + 16, true), i = 0; i < n && p + 46 <= b.length; i++) {
      var nl = v.getUint16(p + 28, true), nm = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nl));
      if (nm === NAME) {
        // הקובץ נבנה עם גדלים של ZIP64: הערך האמיתי בשדה הנוסף 0x0001, לפי הסדר: אחרי הפתיחה, דחוס, מיקום
        var full = v.getUint32(p + 24, true), sz = v.getUint32(p + 20, true), at = v.getUint32(p + 42, true), x = p + 46 + nl, xe = x + v.getUint16(p + 30, true), M = 0xffffffff, big = function (o) { return v.getUint32(o, true) + v.getUint32(o + 4, true) * 4294967296; };
        for (; x + 4 <= xe; x += 4 + v.getUint16(x + 2, true)) if (v.getUint16(x, true) === 1) { var o = x + 4; if (full === M) { full = big(o); o += 8; } if (sz === M) { sz = big(o); o += 8; } if (at === M) at = big(o); }
        if (full > 4e7) throw bad('הקובץ גדול מדי'); if (at + 30 > b.length) throw bad('הקובץ פגום, או לא ירד עד הסוף. מורידים אותו שוב'); var s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = b.subarray(s, s + sz), t;
        try { t = v.getUint16(p + 10, true) ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : new TextDecoder().decode(raw); } catch (y) { throw bad('הקובץ פגום, או לא ירד עד הסוף. מורידים אותו שוב'); } return check(t);
      }
      p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    throw bad('בקובץ הזה אין זמני תפילות. צריך את minyanim.mapsdata');
  }
  function check(t) {
    var j; try { j = JSON.parse(t); } catch (e) { throw bad('הנתונים שבקובץ אינם תקינים. מורידים אותו שוב'); }
    if (!j || !Array.isArray(j.mosads) || !/^\d{4}-\d\d-\d\d$/.test(j.fetched || '')) throw bad('הנתונים שבקובץ אינם במבנה המוכר');
    var S = function (x, n) { return typeof x === 'string' ? x.slice(0, n) : ''; }, l = j.mosads.map(function (m) { return m && { id: S(m.id, 20), name: S(m.name, 120), address: S(m.address, 160), message: S(m.message, 400), loc: (m.locations || []).filter(function (q) { return Array.isArray(q) && isFinite(q[0]) && isFinite(q[1]); }), m: (m.minyanim || []).filter(function (q) { return q && /^\d\d:\d\d$/.test(q.time) && q.prayer; }).map(function (q) { return { prayer: S(q.prayer, 30), time: q.time, days: S(q.days, 7), hall: S(q.hall, 60), note: S(q.note, 200) }; }) }; }).filter(function (m) { return m && m.id && m.loc.length && m.m.length; });
    if (!l.length) throw bad('בקובץ אין בתי כנסת עם זמנים'); return { d: j.fetched, l: l };
  }
  function b64(buf) { var b = new Uint8Array(buf), s = ''; for (var i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return btoa(s); }
  function unb(s) { var t = atob(s), b = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b.buffer; }
  async function info() { return A.get('x:mny', null); }
  async function add(file) {
    if (file.size > 8e6) throw bad('הקובץ גדול מדי, ואינו קובץ זמני התפילות'); var buf = await file.arrayBuffer(), r = await read(buf), x = { at: Date.now(), d: r.d, n: r.l.length, z: b64(buf) }, had = await info();
    var w = await A.raw('storage.set', { key: 'x:mny', value: x }); if (!w.ok && A.has() && !window.AVRECH_STANDALONE) throw bad('הנתונים לא נשמרו במחשב'); await A.set('x:mny', x); var back = A.has() ? await A.call('storage.get', { key: 'x:mny' }) : x; if (!back || back.z !== x.z) { if (had) await A.set('x:mny', had); else await A.del('x:mny'); throw bad('אין מקום לשמור את הנתונים במחשב הזה'); }
    mem = r; return x;
  }
  async function remove() { mem = null; await A.del('x:mny'); }
  async function load() { if (mem) return mem; var x = await info(); if (!x) return null; try { return (mem = await read(unb(x.z))); } catch (e) { ER.log(e); return null; } }
  function km(a, b, c, d) { var R = Math.PI / 180, x = Math.sin((c - a) * R / 2), y = Math.sin((d - b) * R / 2), h = x * x + Math.cos(a * R) * Math.cos(c * R) * y * y; return 12742 * Math.asin(Math.sqrt(h)); }
  // התפילות של 24 השעות הקרובות, באותו מבנה של /web/minyan
  async function near(lat, lng, dist, now) {
    var D = await load(); if (!D) return null; now = now || new Date(); var m0 = now.getHours() * 60 + now.getMinutes(), w = now.getDay(), L = 'אבגדהוש', o = [];
    D.l.forEach(function (x) { var k = Math.min.apply(null, x.loc.map(function (q) { return km(lat, lng, q[1], q[0]); })); if (k > dist) return; x.m.forEach(function (m) { var t = A.toMin(m.time), dy = t >= m0 ? w : (w + 1) % 7; if (m.days.indexOf(L[dy]) < 0) return; o.push({ id: x.id, name: x.name || 'בית כנסת', address: x.address, km: k, prayer: m.prayer, time: m.time, hall: m.hall, at: t >= m0 ? t : t + 1440 }); }); });
    return o.sort(function (a, b) { return a.km - b.km || a.at - b.at; });
  }
  async function table(id) { var D = await load(), x = D && D.l.filter(function (q) { return q.id === id; })[0]; return x ? { message: x.message, minyanim: x.m } : { minyanim: [] }; }
  function age(x) { return A.num(A.keyOf(new Date())) - A.num(x.d); }
  async function html() {
    var x = await info(), old = x && age(x) > OLD, L = function (u, t) { return '<a href="#" data-tu="' + u + '">' + t + '</a>'; };
    return '<section class="a-card" id="tf-off"><h3>זמני תפילות בלי אינטרנט</h3>' + (x ? '<p><b>' + PL.cnt(x.n, 'בית כנסת אחד', 'בתי כנסת') + '</b>, נתונים מ־' + A.esc(A.heb(x.d, true)) + ' (<span class="ltr">' + A.esc(A.greg(x.d)) + '</span>). החיפוש למעלה פועל גם בלי אינטרנט.</p>' + (old ? '<p class="tf-w">הנתונים בני ' + age(x) + ' ימים, וייתכן שהזמנים השתנו. כדאי להוריד קובץ חדש ולהכניס אותו במקומו.</p>' : '') : '<p>מורידים קובץ קטן אחד, מכניסים אותו כאן, והחיפוש פועל גם בלי אינטרנט. אפשר להוריד במחשב אחר ולהעביר בדיסק און קי.</p>') +
      '<p class="f-src"><button type="button" class="a-btn is-s' + (x ? '' : ' is-pri') + '" data-dl="minyanim">' + (x ? 'הורדת קובץ חדש' : (window.EN && EN.up() ? 'הורדה והכנסה' : 'הורדת הקובץ')) + '</button> <label class="a-btn is-s">' + (x ? 'החלפת הקובץ' : 'הכנסת קובץ') + '<input type="file" id="mn-f" accept=".mapsdata,.zip" hidden></label>' + (x ? ' <button type="button" class="a-link" data-mn="del">הסרת הנתונים</button>' : '') + '</p><p class="muted" id="mn-st" role="status"></p><p class="muted">הנתונים: ' + L('https://www.matara.pro/nedarimplus/zmanim/', 'נדרים פלוס – פרויקט זמני תפילות הארצי') + '. הקובץ נבנה ומתעדכן ב־' + L('https://github.com/yossi8765/MapsOffline', 'MapsOffline של יוסי מחשבים') + ', בערך פעם בשבוע. כדאי לוודא את הזמן במקום.</p></section>';
  }
  async function change(e) { if (e.target.id !== 'mn-f') return false; var f = e.target.files[0]; if (f) await take(f); return true; }
  // קובץ שנבחר, או שירד ישירות: נבדק ונכנס
  async function take(f) { var s = A.$('mn-st'); if (s) s.textContent = 'בודק את הקובץ…'; try { var x = await add(f); A.toast('הוכנסו זמנים של ' + PL.cnt(x.n, 'בית כנסת אחד', 'בתי כנסת'), 'ok'); A.refresh(); } catch (y) { if (y.code !== 'own') ER.log(y); if (s) s.textContent = y.code === 'own' ? y.message : 'הקובץ לא נקרא'; } return true; }
  async function click(e) { var b = e.target.closest('[data-mn]'); if (!b) return false; if (await A.confirm('הסרת הנתונים', 'להסיר מהמחשב את זמני התפילות שהוכנסו? אפשר להכניס את הקובץ שוב.')) { await remove(); A.refresh(); } return true; }
  return { read: read, take: take, add: add, info: info, near: near, table: table, html: html, change: change, click: click, age: age, km: km };
})();
