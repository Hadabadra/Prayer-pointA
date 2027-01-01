/* אברך — חידושים: הנתונים, קובץ .chidush, קריאה מוורד וייצוא. בלי תצוגה (share.js).
   a:ch:<id> = { id, t: כותרת, x: גוף, refs: [הפניות, ראו cdref.js], tags, by: שם הכותב, k: יום, u: עדכון אחרון, dr: טיוטה,
                 fr: ממי התקבל, nof: ״לא להפיץ בלי רשותי״, sh: [עם מי שותף], files: [{ id, n, s: גודל }] }
   f:<id> = תוכן של קובץ מצורף (base64). לא בגיבויים היומיים שבתוסף, אלא רק בקובץ גיבוי שיורד או שנשמר במחשב.
   a:shp = הפרופיל: { name, kol, img }. מבנה הקובץ: docs/chidush-format.md */
'use strict';

var CD = (function () {
  var TAGS = ['קושיה', 'תירוץ', 'סברא', 'מערכה'], EXT = ['docx', 'doc', 'rtf', 'odt', 'txt', 'pdf', 'png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'tif', 'tiff', 'mp3', 'wav', 'm4a', 'ogg', 'opus', 'aac', 'wma'], ONE = 8e6, ALL = 2e7;
  function str(v, n) { return String(v == null || typeof v === 'object' ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u202a-\u202e\u2066-\u2069\ufeff]/g, '').slice(0, n); }
  function extOf(n) { var m = String(n || '').match(/\.([a-z0-9]{1,8})$/i); return m ? m[1].toLowerCase() : ''; }
  // שם קובץ בטוח, או '' לסוג שאינו מותר
  function fname(n) { n = str(n, 400).split(/[\\/]/).pop().replace(/[<>:"|?*\n\r\t]/g, '-').replace(/^\.+/, '').trim(); if (EXT.indexOf(extOf(n)) < 0) return ''; if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(n)) n = '_' + n; return n.length > 110 ? n.slice(0, 100) + '.' + extOf(n) : n; }
  function ref(r) { var b = r && typeof r === 'object' ? str(r.b, 160).trim() : ''; if (!b) return null; var o = { b: b, r: str(r.r, 200), i: Math.max(0, Math.min(1e7, Math.floor(+r.i) || 0)) }; if (r.x) o.x = str(r.x, 400); if (r.t) o.t = str(r.t, 200); if (r.m) o.m = str(r.m, 60); return o; }
  function refs(l) { return (Array.isArray(l) ? l : []).slice(0, 40).map(ref).filter(Boolean); }

  // ------------------------------------------------------------ אחסון
  async function me() { var p = (await A.get('a:shp', {})) || {}; return p; }
  async function list() { var ks = (await A.keys()).filter(function (k) { return /^a:ch:/.test(k); }), o = []; for (var i = 0; i < ks.length; i++) { var c = await A.get(ks[i]); if (c && c.id) o.push(c); } return o.sort(function (a, b) { return (b.u || 0) - (a.u || 0); }); }
  function get(id) { return A.get('a:ch:' + id, null); }
  async function put(c, quiet) { if (!quiet) c.u = Date.now(); await A.set('a:ch:' + c.id, c); return c; }
  async function make(o) { var p = await me(); return put(Object.assign({ id: A.uid('h'), t: '', x: '', refs: [], tags: [], by: p.name || '', k: A.today(), files: [], sh: [] }, o)); }
  async function del(c) { for (var i = 0; i < (c.files || []).length; i++) await A.del('f:' + c.files[i].id); await A.del('a:ch:' + c.id); }
  // תוכן הקבצים נשמר ישר, בלי המטמון של A, ועם בדיקה שהשמירה הצליחה
  function b64(u8) { var s = ''; for (var i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(s); }
  function un64(s) { var b = atob(s), o = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; }
  async function attach(c, name, u8) {
    var n = fname(name); if (!n) throw new Error('type'); if (!u8.length || u8.length > ONE || (c.files || []).reduce(function (s, f) { return s + f.s; }, u8.length) > ALL) throw new Error('size');
    var f = { id: A.uid('f'), n: n, s: u8.length }, r = await A.raw('storage.set', { key: 'f:' + f.id, value: b64(u8) }); if (!r.ok) throw new Error('store'); c.files = (c.files || []).concat(f); return f;
  }
  async function bytes(f) { var r = await A.raw('storage.get', { key: 'f:' + f.id }); return r.ok && typeof r.data === 'string' ? un64(r.data) : null; }
  function size(n) { return n < 1e6 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toFixed(1).replace(/\.0$/, '') + ' MB'; }

  // ------------------------------------------------------------ ZIP: קריאה זהירה. מוגבל במספר הקבצים ובגודל הפרוס, כדי שקובץ זדוני לא יתקע את המחשב
  async function unzip(buf, max, only) {
    var b = new Uint8Array(buf), d = new DataView(buf), e = b.length - 22, o = {}, left = max || 3e7; while (e >= 0 && e > b.length - 66000 && d.getUint32(e, true) !== 0x06054b50) e--; if (e < 0 || d.getUint32(e, true) !== 0x06054b50) throw new Error('zip');
    var n = d.getUint16(e + 10, true), p = d.getUint32(e + 16, true); if (n > 2000) throw new Error('zip');
    for (var i = 0; i < n; i++) {
      if (d.getUint32(p, true) !== 0x02014b50) throw new Error('zip'); var m = d.getUint16(p + 10, true), cs = d.getUint32(p + 20, true), nl = d.getUint16(p + 28, true), at = d.getUint32(p + 42, true), nm = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nl)); p += 46 + nl + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
      if (only && !only(nm) || nm in o) continue; var s = at + 30 + d.getUint16(at + 26, true) + d.getUint16(at + 28, true), raw = b.subarray(s, s + cs); if (raw.length !== cs) throw new Error('zip');
      if (m === 0) { left -= raw.length; if (left < 0) throw new Error('big'); o[nm] = raw; continue; } if (m !== 8) throw new Error('zip');
      var rd = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), ps = [], len = 0; for (;;) { var z = await rd.read(); if (z.done) break; len += z.value.length; left -= z.value.length; if (left < 0) { rd.cancel(); throw new Error('big'); } ps.push(z.value); }
      var u = new Uint8Array(len), q = 0; ps.forEach(function (x) { u.set(x, q); q += x.length; }); o[nm] = u;
    }
    return o;
  }

  // ------------------------------------------------------------ .chidush
  async function pack(c) {
    var fs = [], z = []; for (var i = 0; i < (c.files || []).length; i++) { var u = await bytes(c.files[i]); if (!u) continue; var pth = 'files/' + (i + 1) + '.' + extOf(c.files[i].n); fs.push({ name: c.files[i].n, path: pth }); z.push([pth, u]); }
    var j = { format: 'chidush', version: 1, id: c.id, title: c.t, body: c.x, by: c.by, date: c.k, tags: c.tags || [], noShare: !!c.nof, refs: (c.refs || []).map(function (r) { return { book: r.b, ref: r.r, index: r.i, text: r.x || '', typed: r.t || '', mark: r.m || '' }; }), files: fs };
    return EX.zip([['chidush.json', JSON.stringify(j, null, 1)], ['קרא אותי.txt', '\ufeffחידוש: ' + c.t + '\r\nמאת: ' + (c.by || '') + '\r\n\r\nפותחים את הקובץ בתוסף ״אברך״ באוצריא: שיתוף חידושים ← פתיחת קובץ.\r\n\r\n' + A.foot().replace(/\n/g, '\r\n') + '\r\n']].concat(z), 'application/zip');
  }
  async function unpack(buf) {
    var o = await unzip(buf, 3e7, function (n) { return n === 'chidush.json' || /^files\/\d+\.[a-z0-9]{1,5}$/i.test(n); }), j; if (!o['chidush.json']) throw new Error('not'); try { j = JSON.parse(new TextDecoder().decode(o['chidush.json'])); } catch (e) { throw new Error('not'); } if (!j || j.format !== 'chidush') throw new Error('not'); if (+j.version > 1) throw new Error('new');
    var c = { id: /^[a-z0-9]{6,40}$/i.test(j.id) ? j.id : '', t: str(j.title, 300), x: str(j.body, 2e5), by: str(j.by, 60), k: /^\d{4}-\d\d-\d\d$/.test(j.date) ? j.date : A.today(), nof: j.noShare === true || undefined, tags: (Array.isArray(j.tags) ? j.tags : []).slice(0, 12).map(function (t) { return str(t, 30); }).filter(Boolean), refs: refs((Array.isArray(j.refs) ? j.refs : []).map(function (r) { return r && { b: r.book, r: r.ref, i: r.index, x: r.text, t: r.typed, m: r.mark }; })) };
    if (!c.t && !c.x) throw new Error('not'); return { c: c, files: (Array.isArray(j.files) ? j.files : []).slice(0, 20).map(function (f) { return f && o[f.path] && fname(f.name) ? [fname(f.name), o[f.path]] : null; }).filter(Boolean) };
  }
  // קליטה: אותו חידוש שכבר התקבל מתעדכן. חידוש שלי שחזר אליי נכנס כעותק, ולא דורס
  async function take(buf, from) {
    var u = await unpack(buf), c = u.c, old = c.id && await get(c.id); if (!c.id || old && !old.fr) c.id = A.uid('h'); else if (old) { for (var i = 0; i < (old.files || []).length; i++) await A.del('f:' + old.files[i].id); }
    c.fr = str(from, 40) || c.by || 'קובץ'; c.files = []; c.sh = []; var bad = 0; for (var j = 0; j < u.files.length; j++) try { await attach(c, u.files[j][0], u.files[j][1]); } catch (e) { bad++; } await put(c); return { c: c, bad: bad };
  }

  // ------------------------------------------------------------ וורד וטקסט
  async function docText(buf) { var o = await unzip(buf, 6e7, function (n) { return n === 'word/document.xml'; }), x = o['word/document.xml']; if (!x) throw new Error('not'); var d = new DOMParser().parseFromString(new TextDecoder().decode(x), 'application/xml'); if (d.getElementsByTagName('parsererror').length) throw new Error('not');
    return [].map.call(d.getElementsByTagNameNS('*', 'p'), function (p) { return [].map.call(p.getElementsByTagNameNS('*', '*'), function (r) { return r.localName === 't' ? r.textContent : r.localName === 'tab' && r.parentNode.localName === 'r' ? ' ' : r.localName === 'br' ? '\n' : ''; }).join(''); }).join('\n').replace(/\n{3,}/g, '\n\n').trim(); }
  async function fromFile(f) {
    var x = extOf(f.name), nm = f.name.replace(/\.[^.]+$/, ''); if (f.size > 4e7) throw new Error('big'); if (x === 'chidush') return take(await f.arrayBuffer());
    if (x !== 'docx' && x !== 'txt' || f.whole) { if (EXT.indexOf(x) < 0) throw new Error('type'); var wc = await make({ t: str(nm, 300), x: '', dr: 1 }); try { await attach(wc, f.name, new Uint8Array(await f.arrayBuffer())); } catch (e) { await del(wc); throw new Error(e.message === 'size' ? 'big' : e.message); } return { c: await put(wc), bad: 0 }; } var t = x === 'docx' ? await docText(await f.arrayBuffer()) : x === 'txt' ? str(await f.text(), 2e5) : null; if (t == null) throw new Error('type'); return { c: await make({ t: str(nm, 300), x: str(t, 2e5), dr: 1 }), bad: 0 };
  }
  function meta(c) { return (c.by ? 'מאת: ' + c.by + ' · ' : '') + A.heb(c.k, true) + ((c.tags || []).length ? ' · ' + c.tags.join(', ') : '') + (c.nof ? ' · לא להפיץ בלי רשות' : ''); }
  function docx(c) { var R = (c.refs || []).map(function (r) { return BK.name(r) + (r.x ? ': ' + r.x : ''); }); return EX.docx(c.t || 'חידוש', meta(c), [{ t: '', p: (c.x || '').split(/\n+/), h: [], r: [], only: 1 }].concat(R.length ? [{ t: 'מראי מקומות', p: R, h: [], r: [], only: 1 }] : [])); }
  // טביעה של התוכן: לפיה יודעים אם החידוש השתנה מאז ששותף
  function mark(c) { var s = JSON.stringify([c.t, c.x, c.tags || [], (c.refs || []).map(function (r) { return [r.b, r.r, r.t || '']; }), (c.files || []).map(function (f) { return f.id; }), !!c.nof]), h = 5381; for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return s.length + '.' + h; }
  function changed(c) { return !c.fr && !!c.sa && (c.shi || []).length > 0 && c.sa !== mark(c); }
  // חוברת: כמה חידושים במסמך Word אחד, לפי ספר. קישורי ההורדה נוספים ב-EX.docx
  function booklet(title, l) {
    var g = {}, o = []; l.forEach(function (c) { var k = ((c.refs || [])[0] || {}).b || ''; (g[k] = g[k] || []).push(c); }); var ks = Object.keys(g).sort(function (a, b) { return !a ? 1 : !b ? -1 : a.localeCompare(b, 'he'); });
    ks.forEach(function (k) { if (ks.length > 1) o.push({ t: '— ' + (k || 'בלי ספר') + ' —', p: [], h: [], r: [], only: 1 }); g[k].forEach(function (c) { o.push({ t: c.t || 'חידוש', p: [meta(c)].concat((c.x || '').split(/\n+/)).concat((c.refs || []).length ? ['מראי מקומות: ' + c.refs.map(BK.name).join('; ')] : []), h: [], r: [], only: 1 }); }); });
    return EX.docx(title, l.length === 1 ? 'חידוש אחד' : l.length + ' חידושים', o);
  }
  function html(c) { return '<h1>' + A.esc(c.t || 'חידוש') + '</h1><p>' + A.esc(meta(c)) + '</p>' + (c.x || '').split(/\n+/).map(function (p) { return '<p>' + A.esc(p) + '</p>'; }).join('') + ((c.refs || []).length ? '<h3>מראי מקומות</h3>' + c.refs.map(function (r) { return '<p><b>' + A.esc(BK.name(r)) + '</b>' + (r.x ? ': ' + A.esc(r.x) : '') + '</p>'; }).join('') : ''); }
  return { TAGS: TAGS, EXT: EXT, me: me, list: list, get: get, put: put, make: make, del: del, attach: attach, bytes: bytes, size: size, unzip: unzip, pack: pack, unpack: unpack, take: take, fromFile: fromFile, docx: docx, mark: mark, changed: changed, booklet: booklet, html: html, refs: refs, b64: b64, un64: un64, str: str, fname: fname };
})();
