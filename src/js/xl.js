/* אברך — קריאת קבצים של טבלת ״מקבלי עול תורה״: אקסל (xlsx), וורד (docx) או CSV, בלי ספרייה חיצונית.
   XR.read(File) → [{ name, title, rows: [{ d, el, w, parts: [6 דקות|null], total, mu }], guess, onlyTotal }]
   guess — כמה תאים נכתבו כמספר (5.3) ולא כשעה (5:18). */
'use strict';

var XR = (function () {
  var COLS = [/בוקר/, /סדר א/, /סדר ב/, /סדר ג/, /צהר|ב(י|יו|ין)ן? הסדרים/, /דרכים/];
  var GV = { 'א': 1, 'ב': 2, 'ג': 3, 'ד': 4, 'ה': 5, 'ו': 6, 'ז': 7, 'ח': 8, 'ט': 9, 'י': 10, 'כ': 20, 'ל': 30 }, WD = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  // שעה שהוקלדה: 5:10 · 5 · 5.5 (חמש וחצי) · 5.30 (חמש ושלושים) · 530 · ריק → null · לא מובן → NaN
  function parse(s) {
    s = String(s == null ? '' : s).trim().replace(',', '.'); if (!s) return null; var m, r = NaN;
    if ((m = s.match(/^(\d{0,2}):(\d{1,2})(?::\d{1,2})?$/))) r = +m[2] < 60 ? +m[1] * 60 + +m[2] : NaN;
    else if (/^\d{1,2}$/.test(s)) r = +s * 60;
    else if ((m = s.match(/^(\d{1,2})(\d{2})$/))) r = +m[2] < 60 ? +m[1] * 60 + +m[2] : NaN;
    else if (/^\d{0,2}\.\d$/.test(s)) r = Math.round(+s * 60);
    else if ((m = s.match(/^(\d{1,2})\.(\d{2})$/))) r = +m[2] < 60 ? +m[1] * 60 + +m[2] : NaN;
    return r <= 1440 ? r : NaN;
  }
  // תא מספרי באקסל: עד 1 — חלק של יממה (כך נשמרת שעה); מ־1 ומעלה — מספר שעות
  function num(v) { return v < 0 || v > 24 ? NaN : v < 1 ? Math.round(v * 1440) : Math.round(v * 60); }

  // ------------------------------------------------------------ zip
  async function unzip(buf) {
    var b = new Uint8Array(buf), d = new DataView(buf), e = b.length - 22, o = {}; while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('zip');
    for (var n = d.getUint16(e + 10, true), p = d.getUint32(e + 16, true), i = 0; i < n; i++) {
      var nl = d.getUint16(p + 28, true), at = d.getUint32(p + 42, true), nm = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nl));
      if (/\.(xml|rels)$/.test(nm)) { var s = at + 30 + d.getUint16(at + 26, true) + d.getUint16(at + 28, true), raw = b.subarray(s, s + d.getUint32(p + 20, true)); o[nm.replace(/^\//, '')] = { m: d.getUint16(p + 10, true), raw: raw }; }
      p += 46 + nl + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
    }
    return async function (name) { var f = o[name]; if (!f) return null; var t = f.m ? await new Response(new Blob([f.raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : new TextDecoder().decode(f.raw); return new DOMParser().parseFromString(t, 'application/xml'); };
  }
  function tags(x, n) { return [].slice.call(x.getElementsByTagNameNS('*', n)); }
  function kids(x, n) { return [].filter.call(x.childNodes, function (c) { return c.localName === n; }); }
  function text(x) { return tags(x, 't').filter(function (t) { return t.parentNode.localName !== 'rPh'; }).map(function (t) { return t.textContent; }).join(''); }
  async function xlsx(get) {
    var wb = await get('xl/workbook.xml'), rel = {}, ss = await get('xl/sharedStrings.xml'), out = []; ss = ss ? tags(ss, 'si').map(text) : [];
    tags(await get('xl/_rels/workbook.xml.rels'), 'Relationship').forEach(function (r) { var t = r.getAttribute('Target'); rel[r.getAttribute('Id')] = t[0] === '/' ? t.slice(1) : 'xl/' + t; });
    for (var i = 0, l = tags(wb, 'sheet'); i < l.length; i++) {
      var id = l[i].getAttribute('r:id') || l[i].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'), x = await get(rel[id]); if (!x) continue;
      out.push({ name: l[i].getAttribute('name'), grid: tags(x, 'row').map(function (r) { var a = []; kids(r, 'c').forEach(function (c, j) {
        var m = (c.getAttribute('r') || '').match(/^[A-Z]+/), n = m ? m[0].split('').reduce(function (s, h) { return s * 26 + h.charCodeAt(0) - 64; }, 0) - 1 : j, t = c.getAttribute('t'), v = kids(c, 'v')[0], f = !!kids(c, 'f')[0];
        if (t === 'inlineStr') a[n] = { s: text(c) }; else if (v && t !== 'e') a[n] = t === 's' ? { s: ss[+v.textContent] || '' } : t === 'str' ? { s: v.textContent, f: f } : t === 'b' ? { s: v.textContent === '1' ? 'V' : '' } : { n: +v.textContent, f: f }; }); return a; }) });
    }
    return out;
  }
  async function docx(get) { return tags(await get('word/document.xml'), 'tbl').map(function (t) { return { name: '', grid: kids(t, 'tr').map(function (r) { return kids(r, 'tc').map(function (c) { return { s: kids(c, 'p').map(text).join(' ') }; }); }) }; }); }
  function csv(t) { return [{ name: '', grid: t.replace(/^\ufeff/, '').split(/\r?\n/).map(function (l) { return l.split(l.indexOf('\t') >= 0 ? '\t' : /;/.test(l) && !/,/.test(l) ? ';' : ',').map(function (x) { return { s: x.replace(/^"|"$/g, '').replace(/""/g, '"') }; }); }) }]; }

  // ------------------------------------------------------------ הבנת הטבלה
  function str(c) { return c ? String(c.s != null ? c.s : c.n).trim() : ''; }
  function clean(s) { return s.replace(/["'׳״*.]/g, '').replace(/\s+/g, ' ').trim(); }
  function sheet(g) {
    var h = g.grid.findIndex(function (r) { return r.some(function (c) { return /תאריך/.test(str(c)); }) && r.some(function (c) { return /יום בשבוע|^יום$/.test(str(c)); }); }); if (h < 0) return null;
    var H = Array.from(g.grid[h], function (c) { return clean(str(c)); }), at = function (re) { return H.findIndex(function (x) { return re.test(x); }); }, cD = at(/תאריך/), cW = at(/יום בשבוע|^יום$/), cT = at(/סך הכל|סהכ|סך הכול/), cM = at(/מוסר/), P = COLS.map(at), o = { name: g.name || '', title: g.grid.slice(0, h).map(function (r) { return str(r[0]); }).join(' '), rows: [], guess: 0, onlyTotal: false };
    var val = function (c) { if (!c) return null; if (c.n == null) return parse(c.s); if (c.n >= 1 && c.n % 1) o.guess++; return num(c.n); };
    g.grid.slice(h + 1).forEach(function (r) {
      var t = clean(str(r[cD])), m = t.match(/^([א-ל]{1,2})(?:\s|$)/), d = m ? m[1].split('').reduce(function (s, x) { return s + (GV[x] || 99); }, 0) : /^\d{1,2}$/.test(t) ? +t : 0, w = clean(str(r[cW])); if (!d || d > 30) return;
      var wi = WD.findIndex(function (x) { return w.indexOf(x) >= 0; }); if (wi < 0 && w.length === 1) wi = w === 'ש' ? 6 : 'אבגדהו'.indexOf(w); if (wi < 0 && cW >= 0 && w) return;
      var parts = P.map(function (c) { return c < 0 ? null : val(r[c]); }), any = parts.some(function (x) { return x != null; }), tc = cT >= 0 ? r[cT] : null, tot = !any && tc && (!tc.f || P.every(function (c) { return c < 0; })) ? val(tc) : null, mu = cM >= 0 ? str(r[cM]) : '';
      if (tot) o.onlyTotal = true; o.rows.push({ d: d, el: /אלול/.test(t), w: wi, parts: parts, total: tot, mu: !!mu && !/^(0|לא|x|-)$/i.test(mu) });
    });
    o.filled = o.rows.filter(function (r) { return r.mu || r.total || r.parts.some(function (x) { return x != null; }); }).length;
    o.bad = o.rows.reduce(function (n, r) { return n + r.parts.concat(r.total).filter(function (x) { return x !== null && isNaN(x); }).length; }, 0);
    return o.rows.length ? o : null;
  }
  async function read(f) {
    var n = f.name.toLowerCase(), l;
    if (/\.(xlsx|xlsm|docx)$/.test(n)) { if (!window.DecompressionStream) throw new Error('old'); var g = await unzip(await f.arrayBuffer()); l = /docx$/.test(n) ? await docx(g) : await xlsx(g); }
    else if (/\.(csv|txt)$/.test(n)) l = csv(await f.text()); else throw new Error('type');
    return l.map(sheet).filter(Boolean);
  }
  return { read: read, parse: parse, clean: clean };
})();
