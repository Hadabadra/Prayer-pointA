/* אברך — יצוא: חלונית אחת לכל העמודים (מה ליצא, טווח, שם, צורה), אקסל אמיתי (xlsx) בלי ספרייה, וקובץ נוכחות לישיבה. */
'use strict';

var EX = (function () {
  var SECS = [['sedarim', 'שמירת סדרים'], ['hesbon', 'בואו חשבון'], ['timer', 'טיימר'], ['daily', 'קביעויות ותקופות'], ['events', 'אירועים'], ['frames', 'מסגרות ומלגות'], ['money', 'חשבון כספי'], ['graphs', 'סיכום וגרפים']];

  // ------------------------------------------------------------ xlsx
  var CRC = null;
  function crc(b) { if (!CRC) { CRC = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; } } var r = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) r = CRC[(r ^ b[i]) & 255] ^ (r >>> 8); return (r ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var enc = new TextEncoder(), parts = [], cen = [], off = 0, u16 = function (v) { return [v & 255, v >>> 8 & 255]; }, u32 = function (v) { return [v & 255, v >>> 8 & 255, v >>> 16 & 255, v >>> 24 & 255]; };
    files.forEach(function (f) { var nm = enc.encode(f[0]), d = enc.encode(f[1]), c = crc(d), h = [].concat(u16(20), u16(0x800), u16(0), u16(0), u16(0x21), u32(c), u32(d.length), u32(d.length), u16(nm.length), u16(0));
      parts.push(new Uint8Array([80, 75, 3, 4].concat(h)), nm, d); cen.push(new Uint8Array([80, 75, 1, 2, 20, 0].concat(h, u16(0), u16(0), u16(0), u32(0), u32(off))), nm); off += 30 + nm.length + d.length; });
    var cs = cen.reduce(function (n, x) { return n + x.length; }, 0);
    return new Blob(parts.concat(cen, [new Uint8Array([80, 75, 5, 6, 0, 0, 0, 0].concat(u16(files.length), u16(files.length), u32(cs), u32(off), u16(0)))]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function col(i) { var s = ''; for (i++; i; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; }
  // { f, x }: נוסחה שתוצאתה מספר עשרוני (שעות) · תא: מחרוזת | מספר | { t: דקות ביום } | { d: משך בדקות } | { f: נוסחה, d|n: ערך מחושב }  · s: 'h' כותרת
  function cell(v, r, c, head) {
    var ref = col(c) + (r + 1), st = head ? 1 : 0; if (v == null || v === '') return '<c r="' + ref + '" s="' + (head ? 1 : 4) + '"/>';
    if (typeof v === 'number') return '<c r="' + ref + '" s="4"><v>' + v + '</v></c>';
    if (typeof v === 'object') { if (v.blank) return '<c r="' + ref + '" s="2"/>'; if (v.t != null) return '<c r="' + ref + '" s="2"><v>' + v.t / 1440 + '</v></c>';
      if (v.x != null) return '<c r="' + ref + '" s="' + (v.i ? 9 : v.b ? 8 : 7) + '"><f>' + A.esc(v.f) + '</f><v>' + v.x + '</v></c>';
      if (v.s) return '<c r="' + ref + '" s="4" t="str"><f>' + A.esc(v.f) + '</f><v>' + A.esc(v.v || '') + '</v></c>';
      return '<c r="' + ref + '" s="' + (v.b ? 5 : 3) + '">' + (v.f ? '<f>' + A.esc(v.f) + '</f>' : '') + '<v>' + (v.d || 0) / 1440 + '</v></c>'; }
    return '<c r="' + ref + '" s="' + (st || (v.length > 40 ? 6 : 4)) + '" t="inlineStr"><is><t xml:space="preserve">' + A.esc(v).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '') + '</t></is></c>';
  }
  // sheets: [{ name, rows, heads: [מספרי שורות כותרת], widths }]
  function xlsx(sheets) {
    var X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', M = 'http://schemas.openxmlformats.org/', used = {}, bd = '<border><left style="thin"><color rgb="FFBBBBBB"/></left><right style="thin"><color rgb="FFBBBBBB"/></right><top style="thin"><color rgb="FFBBBBBB"/></top><bottom style="thin"><color rgb="FFBBBBBB"/></bottom><diagonal/></border>';
    sheets.forEach(function (s) { var n = s.name.replace(/[\\\/*?:\[\]]/g, ' ').slice(0, 28), b = n, i = 2; while (used[n]) n = b + ' ' + i++; used[n] = 1; s.nm = n; });
    var xf = function (num, font, fill, wrap) { return '<xf numFmtId="' + num + '" fontId="' + font + '" fillId="' + fill + '" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="' + (wrap ? 'right' : 'center') + '" vertical="center" wrapText="1" readingOrder="2"/></xf>'; };
    var files = [['[Content_Types].xml', X + '<Types xmlns="' + M + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map(function (_, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>'],
      ['_rels/.rels', X + '<Relationships xmlns="' + M + 'package/2006/relationships"><Relationship Id="rId1" Type="' + M + 'officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', X + '<workbook xmlns="' + M + 'spreadsheetml/2006/main" xmlns:r="' + M + 'officeDocument/2006/relationships"><sheets>' + sheets.map(function (s, i) { return '<sheet name="' + A.esc(s.nm) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>'],
      ['xl/_rels/workbook.xml.rels', X + '<Relationships xmlns="' + M + 'package/2006/relationships">' + sheets.map(function (_, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + M + 'officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="' + M + 'officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
      ['xl/styles.xml', X + '<styleSheet xmlns="' + M + 'spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="hh:mm"/><numFmt numFmtId="165" formatCode="[h]:mm"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFECE4D6"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>' + bd + '</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="10"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' + xf(0, 1, 2) + xf(164, 0, 0) + xf(165, 0, 0) + xf(0, 0, 0) + xf(165, 1, 2) + xf(0, 0, 0, 1) + xf(2, 0, 0) + xf(2, 1, 2) + xf(1, 1, 2) + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>']];
    sheets.forEach(function (s, i) { var n = Math.max.apply(null, s.rows.map(function (r) { return r.length; }).concat([1])), w = s.widths || [];
      files.push(['xl/worksheets/sheet' + (i + 1) + '.xml', X + '<worksheet xmlns="' + M + 'spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView rightToLeft="1" workbookViewId="0"' + (s.freeze ? '><pane ySplit="' + s.freeze + '" topLeftCell="A' + (s.freeze + 1) + '" activePane="bottomLeft" state="frozen"/></sheetView>' : '/>') + '</sheetViews><cols>' + Array.apply(null, Array(n)).map(function (_, c) { return '<col min="' + (c + 1) + '" max="' + (c + 1) + '" width="' + (w[c] || 14) + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' +
        s.rows.map(function (r, y) { return r.length ? '<row r="' + (y + 1) + '">' + (r.plain ? '<c r="A' + (y + 1) + '" t="inlineStr"><is><t>' + A.esc(r[0]) + '</t></is></c>' : r.map(function (v, c) { return cell(v, y, c, (s.heads || [0]).indexOf(y) >= 0); }).join('')) + '</row>' : ''; }).join('') + '</sheetData><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="' + (n > 9 ? 'landscape' : 'portrait') + '" fitToHeight="0"/></worksheet>']); });
    return zip(files);
  }
  function plain(t) { var r = [t]; r.plain = 1; return r; }
  function save(name, blob) { var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = A.cleanName(name); document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 1500); }

  // ------------------------------------------------------------ הנתונים: לכל חלק — טבלאות [{ t כותרת, h ראש, r שורות }]
  function dd(m) { return { d: m }; }
  function tables(id, keys) {
    var c = A.peek('a:conf') || {}, past = keys.filter(function (k) { return k <= A.today(); }), ss = SD.list(), a = keys[0], b = keys[keys.length - 1];
    if (id === 'sedarim') return [{ t: 'שמירת סדרים', h: ['תאריך', 'יום'].concat(ss.map(function (s) { return s.name; }), ['סה״כ', 'הערות וחיסורים']), r: past.map(function (k) { var act = SD.on(k), d = SD.day(k), nt = [];
      return [A.heb(k) + ' ' + A.greg(k), A.DOWS[A.wd(k)]].concat(ss.map(function (s) { if (act.indexOf(s) < 0) return ''; var r = SD.rec(k, s.id); if (r.why) nt.push(s.name + ': ' + r.why); if (r.note) nt.push(s.name + ': ' + r.note); return r.abs ? 'חיסור' : (r.in ? r.in + '–' + (r.out || '…') : SD.minutes(k, s) ? A.dur(SD.minutes(k, s)) : '') + (r.tanad ? ' תענ״ד' : ''); }), [dd(SD.dayMin(k)), nt.concat(d.note || []).join(' · ')]); }) }];
    if (id === 'hesbon') { var cs = HS.cats(); return [{ t: 'בואו חשבון', h: ['תאריך', 'יום'].concat(cs.map(function (x) { return x.name; })), r: past.map(function (k) { var t = HS.totals(k); return [A.heb(k) + ' ' + A.greg(k), A.DOWS[A.wd(k)]].concat(cs.map(function (x) { return t[x.id] ? dd(t[x.id]) : ''; })); }) }]; }
    if (id === 'timer') { var tr = []; past.forEach(function (k) { (((A.peek('a:tl:' + A.ym(k)) || {})[k]) || []).forEach(function (x) { tr.push([A.heb(k) + ' ' + A.greg(k), A.DOWS[A.wd(k)], x.s, x.e, dd(x.m)]); }); }); return [{ t: 'טיימר', h: ['תאריך', 'יום', 'התחלה', 'סוף', 'זמן'], r: tr }]; }
    if (id === 'daily') { var gs = c.goals || []; return [{ t: 'קביעויות יומיות', h: ['תאריך', 'יום'].concat(gs.map(function (g) { return g.text; })), r: gs.length ? past.map(function (k) { var g0 = SD.day(k).g || {}; return [A.heb(k) + ' ' + A.greg(k), A.DOWS[A.wd(k)]].concat(gs.map(function (g) { return g0[g.id] ? '✓' : ''; })); }) : [] },
      { t: 'תקופות לימוד', h: ['תקופה', 'מה לומדים', 'מתאריך', 'עד', 'נלמד', 'מתוך', 'יחידה', 'מצב', 'כתיבה', 'סיכום', 'חזרות'], r: (A.peek('a:plan') || []).filter(function (p) { return p.to >= a && p.from <= b; }).map(function (p) { var s = PL.planState(p); return [p.name, p.what || '', A.heb(p.from), A.heb(p.to, true), s.done, s.total, p.unit, PL.planText(p), p.wrote ? '✓' : '', p.summed ? '✓' : '', (p.rev || 0) + '/' + (p.reviews || 0)]; }) }]; }
    if (id === 'events') return [{ t: 'אירועים', h: ['תאריך', 'יום', 'שעה', 'סוג', 'אירוע', 'חומר והערות', 'בוצע'], r: PL.upcoming((A.peek('a:events') || []), a, keys.length - 1).map(function (o) { var e = o.e; return [A.heb(o.k) + ' ' + A.greg(o.k), A.DOWS[A.wd(o.k)], e.time || '', o.sub ? 'הגשה' : PL.kindName(e.kind), e.title, [e.material, e.note].filter(Boolean).join(' · '), e.done && e.done[o.k] ? '✓' : '']; }) }];
    if (id === 'frames') return [{ t: 'מסגרות ומלגות (משוער)', h: ['מסגרת', 'מקום', 'לימוד', 'סדרים מלאים', 'איחורים', 'חיסורים', 'מבחנים', 'תשלום (₪)'], r: (A.peek('a:frames') || []).map(function (f) { var o = { m: 0, full: 0, late: 0, abs: 0, t: 0, p: 0 }; months(keys).forEach(function (mk) { var r = FR.calc(f, mk); o.m += r.o.min; o.full += r.o.full; o.late += r.o.late; o.abs += r.o.abs; o.t += r.tests; o.p += r.money; }); return [f.name, f.place || '', dd(o.m), o.full, o.late, o.abs, o.t, o.p]; }) }];
    if (id === 'money') { var l = (A.peek('a:money') || []).filter(function (x) { return x.date >= a && x.date <= b; }).sort(function (x, y) { return x.date < y.date ? -1 : 1; }), s = PL.moneySum(l); return [{ t: 'חשבון כספי', h: ['תאריך', 'עבור', 'הכנסה', 'הוצאה'], r: l.map(function (x) { return [A.heb(x.date) + ' ' + A.greg(x.date), x.text || '', x.kind === 'in' ? x.sum : '', x.kind === 'out' ? x.sum : '']; }).concat(l.length ? [['סה״כ', 'יתרה: ' + PL.shek(s.in - s.out), s.in, s.out]] : []) }]; }
    if (id === 'graphs') { var q = SD.summary(keys); return [{ t: 'סיכום', h: ['נושא', 'סה״כ'], r: [['שעות לימוד', dd(q.min)], ['ימים עם לימוד', q.days], ['סדרים מלאים', q.full], ['איחורים', q.late], ['זמן האיחורים', dd(q.lateMin)], ['חלקיים', q.part], ['חיסורים', q.abs], ['תענ״ד', q.tanad], ['ימים עם מוסר', q.musar]] }]; }
    return [];
  }
  // חישוב המלגה הוא חודשי — מפצלים את הטווח לחודשים כדי שהבסיס ייספר פעם בכל חודש
  function months(keys) { var o = [], last = ''; keys.forEach(function (k) { var n = (A.peek('a:conf') || {}).calendar === 'greg' ? A.ym(k) : A.hebParts(k).m + A.hebParts(k).y; if (n !== last) o.push([]); last = n; o[o.length - 1].push(k); }); return o; }
  function tblHtml(t) { return '<h2>' + A.esc(t.t) + '</h2>' + (t.r.length ? '<table class="a-table"><thead><tr>' + t.h.map(function (x) { return '<th>' + A.esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + t.r.map(function (r) { return '<tr>' + r.map(function (v) { return '<td>' + A.esc(v && typeof v === 'object' ? (v.d ? A.dur(v.d) : '') : v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>' : '<p>אין רישומים בטווח הזה.</p>'); }

  // ------------------------------------------------------------ הפקה: הדפסה או קובץ HTML
  function cssText() { var o = ''; [].forEach.call(document.styleSheets, function (s) { try { [].forEach.call(s.cssRules, function (r) { o += r.cssText + '\n'; }); } catch (e) {} }); return o; }
  function output(kind, name, html) {
    html += '<p class="a-print-foot">' + A.esc(A.foot()) + '</p>';
    if (kind === 'html') return save(name + '.html', new Blob(['\ufeff<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + A.esc(name) + '</title><style>' + cssText() + '</style></head><body class="is-sheet"><div class="print-sheet">' + html + '</div></body></html>'], { type: 'text/html;charset=utf-8' }));
    var w = document.createElement('div'); w.className = 'print-sheet'; w.innerHTML = html; document.body.appendChild(w); document.body.classList.add('is-sheet');
    window.print(); setTimeout(function () { document.body.classList.remove('is-sheet'); w.remove(); }, 800);
  }

  async function open(pre) {
    pre = pre || ['sedarim']; var me = await A.get('a:me', {}), t = A.today();
    var r = await A.dialog('יצוא', '<div class="a-form"><fieldset class="sd-fs" id="ex-s"><legend>מה ליצא</legend>' + SECS.map(function (s) { return '<label class="sd-inl"><input type="checkbox" data-ex="' + s[0] + '"' + (pre.indexOf(s[0]) >= 0 ? ' checked' : '') + '> ' + s[1] + '</label>'; }).join('') + '</fieldset>' +
      '<label>טווח <select id="ex-r">' + PL.opts([['day', 'היום'], ['week', 'השבוע'], ['month', 'החודש'], ['year', 'השנה'], ['custom', 'מתאריך עד תאריך']], 'month') + '</select></label><label id="ex-c" hidden>מתאריך <input type="date" id="ex-f" value="' + A.add(t, -30) + '"> עד <input type="date" id="ex-t" value="' + t + '"></label>' +
      '<label>שם על הדף <input type="text" id="ex-n" value="' + A.esc(me.name || '') + '" placeholder="לא חובה"></label><label>צורה <select id="ex-k">' + PL.opts([['print', 'הדפסה / PDF'], ['xlsx', 'אקסל (xlsx)'], ['html', 'קובץ HTML']], 'print') + '</select></label>' +
      '<p class="muted">דוח נוכחות לישיבה (כניסה ויציאה לכל סדר, או טבלת מעקב של חבורת ט׳ / י׳ שעות), וקובץ ריק למילוי — בכפתור ״קובץ לישיבה״.</p></div>', [['קובץ לישיבה…', 'yes'], ['ביטול', ''], ['יצוא', 'ok']], function (box) { box.querySelector('#ex-r').onchange = function (e) { box.querySelector('#ex-c').hidden = e.target.value !== 'custom'; }; });
    if (r.v === 'yes') return yeshiva(); if (r.v !== 'ok') return; var x = r.box, on = [].slice.call(x.querySelectorAll('[data-ex]:checked')).map(function (q) { return q.dataset.ex; });
    if (!on.length) return A.toast('לא נבחר מה ליצא', 'error');
    var name = PL.val(x, '#ex-n'), keys = PL.rangeKeys(PL.val(x, '#ex-r'), PL.val(x, '#ex-f'), PL.val(x, '#ex-t')), kind = PL.val(x, '#ex-k'); if (name && !me.name) { me.name = name; await A.set('a:me', me); }
    await run(on, keys, kind, name);
  }
  async function run(on, keys, kind, name) {
    await PL.loadAll(keys); await A.get('a:events', []); await A.get('a:plan', []); await A.get('a:money', []); await A.get('a:frames', []);
    var lb = PL.label(keys), fn = 'אברך - ' + on.map(function (i) { return SECS.filter(function (s) { return s[0] === i; })[0][1]; }).slice(0, 2).join(' ו') + (on.length > 2 ? ' ועוד' : '') + ' - ' + lb;
    if (kind === 'xlsx') { var sh = []; on.forEach(function (i) { tables(i, keys).forEach(function (t) { sh.push({ name: t.t, freeze: 3, heads: [2], widths: t.h.map(function (h) { return /הערות|אירוע$|חומר|עבור/.test(h) ? 34 : h === 'יום' ? 6 : h === 'תאריך' ? 22 : 13; }), rows: [plain(t.t + (name ? ' — ' + name : '')), plain(lb), t.h].concat(t.r, [[], plain(A.foot())]) }); }); }); return save(fn + '.xlsx', xlsx(sh)); }
    output(kind, fn, '<h1>' + A.esc(name || 'אברך') + '</h1><p>' + A.esc(lb) + '</p>' + on.map(function (i) { return i === 'graphs' ? PL.graphParts(keys, PL.partsOn()) : tables(i, keys).map(tblHtml).join(''); }).join(''));
  }

  // ------------------------------------------------------------ קובץ לישיבה: כניסה ויציאה לכל סדר, סה״כ בנוסחה, מול מכסה יומית; או ריק למילוי
  function yRows(keys, o) {
    var ss = SD.list().filter(function (s) { return !o.frame || s.frame === o.frame; }), rows = [plain('דוח נוכחות — ' + (o.title || '')), plain('שם: ' + (o.name || '________________') + '     ' + o.label)], h1 = ['תאריך', 'יום'], first = 4;
    ss.forEach(function (s) { if (s.kind === 'flex') h1.push(s.name + ' — זמן'); else h1.push(s.name + ' — כניסה', 'יציאה'); }); h1.push('סה״כ', 'מכסה', 'הפרש', 'הערות'); rows.push(h1); var nT = h1.length - 4, T = col(nT), Q = col(nT + 1), sum = { t: 0, q: 0 };
    keys.forEach(function (k) { var act = SD.on(k), R = rows.length + 1, r = [A.heb(k) + ' ' + A.greg(k), A.DOWS[A.wd(k)]], f = [], tot = 0, nt = [];
      ss.forEach(function (s) { var c = r.length, x = o.blank ? {} : SD.rec(k, s.id), ok = act.indexOf(s) >= 0, m = 0;
        if (s.kind === 'flex') { m = o.blank || !ok ? 0 : SD.minutes(k, s); r.push(m ? dd(m) : { blank: 1 }); f.push('N(' + col(c) + R + ')'); }
        else { var a = !x.abs && ok ? A.toMin(x.in) : null, b = !x.abs && ok ? A.toMin(x.out) : null; r.push(a == null ? { blank: 1 } : { t: a }, b == null ? { blank: 1 } : { t: b }); f.push('IF(COUNT(' + col(c) + R + ':' + col(c + 1) + R + ')=2,MOD(' + col(c + 1) + R + '-' + col(c) + R + ',1),0)'); if (a != null && b != null) m = (b - a + 1440) % 1440; if (x.abs) nt.push(s.name + ': חיסור' + (x.why ? ' (' + x.why + ')' : '')); }
        tot += m; });
      var q = act.some(function (s) { return s.kind !== 'flex' && ss.indexOf(s) >= 0; }) ? o.quota * 60 : 0; sum.t += tot; sum.q += q;
      r.push({ f: f.join('+') || '0', d: tot }, dd(q), { f: 'IF(OR(' + T + R + '=0,' + T + R + '>=' + Q + R + '),"","-"&TEXT(' + Q + R + '-' + T + R + ',"[h]:mm"))', s: 1, v: !tot || tot >= q ? '' : '-' + A.dur(q - tot) }, nt.join(' · ')); rows.push(r); });
    var L = rows.length; rows.push(['סה״כ', ''].concat(Array.apply(null, Array(nT - 2)).map(function () { return ''; }), [{ f: 'SUM(' + T + first + ':' + T + L + ')', d: sum.t, b: 1 }, { f: 'SUM(' + Q + first + ':' + Q + L + ')', d: sum.q, b: 1 }, '', '']));
    rows.push([], plain('חתימה: ________________'), plain(A.foot())); return { name: 'נוכחות', rows: rows, heads: [2], freeze: 3, widths: h1.map(function (h) { return h === 'תאריך' ? 22 : h === 'יום' ? 6 : h === 'הערות' ? 34 : 12; }) };
  }
  // טבלת המעקב של חבורת ט׳ / י׳ שעות: אותן עמודות, סיכום שעות שבועי, וחיסורי ימים לפי הכללים
  // (א׳–ה׳ — 9 או 10 שעות, שישי ושבת — חצי; פחות מהמכסה השבועית = יום חיסור לכל 9 או 10 שעות חסרות).
  var HC = ['בוקר', 'סדר א׳', 'סדר ב׳', 'סדר ג׳', 'צהריים', 'דרכים'];
  function hourCols(k) {
    var o = [0, 0, 0, 0, 0, 0], at = function (t) { var m = A.toMin(t); return m == null ? 1 : m < 300 ? 3 : m < 540 ? 0 : m < 780 ? 1 : m < 930 ? 4 : m < 1140 ? 2 : 3; };
    SD.on(k).forEach(function (s) { var n = String(s.name || ''), m = n.match(/(?:^|\s)([אבג])['׳]?(?:\s|$)/), r = SD.rec(k, s.id); o[m ? 'אבג'.indexOf(m[1]) + 1 : /בוקר/.test(n) ? 0 : /צהר/.test(n) ? 4 : at(r.in || s.from)] += SD.minutes(k, s); });
    (((A.peek('a:tl:' + A.ym(k)) || {})[k]) || []).forEach(function (x) { o[at(x.s)] += x.m || 0; }); return o;
  }
  function hRows(keys, o) {
    var q = o.quota, wq = q * 6, rows = [plain('טבלת מעקב — חבורת ' + A.gem(q) + ' שעות — ' + o.label), plain('שם האברך: ' + (o.name || '____________') + '     טלפון: ' + (o.phone || '____________') + '     הכולל: ' + (o.title || '____________')),
      ['תאריך בחודש', 'יום בשבוע'].concat(HC, ['סך הכל', 'מוסר', 'חיסורי ימים'])], heads = [2], start = 4, week = [], sums = [], all = 0, miss = 0, sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); }, h2 = function (m) { return Math.round(m / 0.6) / 100; };
    function close() {
      var R = rows.length + 1, first = week[0], last = week[week.length - 1], tot = o.blank ? 0 : sum(week.map(function (k) { return sum(hourCols(k)); })), cut = A.wd(first) !== 0 || A.wd(last) !== 6, r = ['סיכום שעות שבועי', '', '', '', '', '', '', '', { f: 'SUM(I' + start + ':I' + (R - 1) + ')', x: h2(tot), b: 1 }, ''];
      if (!o.blank && last >= A.today()) r.push('השבוע לא הסתיים');
      else if (!cut) { var d = tot ? Math.max(0, Math.ceil((wq - h2(tot)) / q - 1e-9)) : 0; r.push({ f: 'IF(I' + R + '=0,0,MAX(0,ROUNDUP((' + wq + '-I' + R + ')/' + q + ',0)))', x: d, i: 1 }); miss += d; }
      else { var f0 = A.add(first, -A.wd(first)), full = sum(A.range(f0, A.add(f0, 6)).map(function (k) { return sum(hourCols(k)); })); r.push(o.blank ? 'שבוע חלקי' : 'שבוע חלקי; כל השבוע: ' + h2(full).toFixed(2)); }
      sums.push(R); all += tot; heads.push(rows.length); rows.push(r); start = rows.length + 1; week = [];
    }
    keys.forEach(function (k) { var c = o.blank ? HC.map(function () { return 0; }) : hourCols(k), R = rows.length + 1, mu = SD.day(k).musar || {};
      rows.push([A.gem(A.hebParts(k).d), A.DOW[A.wd(k)]].concat(c.map(function (m) { return m ? dd(m) : { blank: 1 }; }), [{ f: 'SUM(C' + R + ':H' + R + ')*24', x: h2(sum(c)) }, !o.blank && (mu.am || mu.pm) ? 'V' : '', ''])); week.push(k); if (A.wd(k) === 6) close(); });
    if (week.length) close();
    var L = function (c) { return sums.map(function (R) { return c + R; }).join(','); }; heads.push(rows.length); rows.push(['סך הכל לחודש', '', '', '', '', '', '', '', { f: 'SUM(' + L('I') + ')', x: h2(all), b: 1 }, '', { f: 'SUM(' + L('K') + ')', x: miss, i: 1 }]);
    rows.push([], plain('מכסה שבועית: ' + wq + ' שעות. בכל יום — לפחות עשר דקות מוסר (לסמן V). שעות ממלאים בצורה 5:10. בשבוע שנחלק בין שני חודשים — החיסור לפי סך השבוע כולו.'), plain(A.foot()));
    return { name: 'טבלת מעקב', rows: rows, heads: heads, freeze: 3, widths: [17, 11, 9, 9, 9, 9, 9, 9, 10, 8, 20] };
  }
  async function yeshiva() {
    var me = await A.get('a:me', {}), fr = await A.get('a:frames', []), c = A.peek('a:conf') || {}, t = A.today(), cur = A.month(t, c.calendar), prev = A.month(cur.prev, c.calendar), nxt = A.month(cur.next, c.calendar);
    if (!SD.list().length) return A.toast('קודם מגדירים סדרים', 'error');
    var r = await A.dialog('קובץ נוכחות לישיבה', '<div class="a-form"><label>שם <input type="text" id="y-n" value="' + A.esc(me.name || '') + '"></label><label>חודש <select id="y-m">' + PL.opts([[cur.keys[0], cur.label], [prev.keys[0], prev.label], [nxt.keys[0], nxt.label]], cur.keys[0]) + '</select></label><label>צורת הקובץ <select id="y-t">' + PL.opts([['h9', 'טבלת מעקב — חבורת ט׳ שעות'], ['h10', 'טבלת מעקב — חבורת י׳ שעות'], ['io', 'כניסה ויציאה לכל סדר']], c.yt || 'h9') + '</select></label><label id="y-ql"' + ((c.yt || 'h9') === 'io' ? '' : ' hidden') + '>מכסה ליום <select id="y-q">' + PL.opts([[9, 'ט׳ שעות'], [10, 'י׳ שעות'], [0, 'אחר']], 9) + '</select> <input type="number" min="1" max="24" step="0.5" id="y-o" value="8" hidden></label>' +
      (fr.length ? '<label>מסגרת <select id="y-f">' + PL.opts([['', 'כל הסדרים']].concat(fr.map(function (f) { return [f.id, f.name]; })), '') + '</select></label>' : '') + '<label class="sd-inl"><input type="checkbox" id="y-b"> קובץ ריק למילוי ידני (הסה״כ מחושב מעצמו)</label></div>', [['ביטול', ''], ['הורדת אקסל', 'ok']], function (box) { box.querySelector('#y-t').onchange = function (e) { box.querySelector('#y-ql').hidden = e.target.value !== 'io'; }; box.querySelector('#y-q').onchange = function (e) { box.querySelector('#y-o').hidden = e.target.value !== '0'; }; });
    if (r.v !== 'ok') return; var x = r.box, mo = A.month(PL.val(x, '#y-m'), c.calendar), f = fr.filter(function (q) { return q.id === PL.val(x, '#y-f'); })[0], bl = PL.val(x, '#y-b'), nm = PL.val(x, '#y-n'); if (nm && !me.name) { me.name = nm; await A.set('a:me', me); }
    var yt = PL.val(x, '#y-t'); c.yt = yt; await A.set('a:conf', c);
    if (yt !== 'io') { await PL.loadAll(A.range(A.add(mo.keys[0], -7), A.add(mo.keys[mo.keys.length - 1], 7))); var q9 = yt === 'h9' ? 9 : 10; return save('טבלת מעקב ' + A.gem(q9).replace(/[׳״]/g, '') + ' שעות ' + mo.label + (bl ? ' - ריק' : '') + '.xlsx', xlsx([hRows(mo.keys, { quota: q9, label: mo.label, blank: bl, name: nm, phone: me.phone, title: (f || fr[0] || {}).name })])); }
    await SD.load(mo.keys); save('נוכחות ' + mo.label + (bl ? ' - ריק' : '') + '.xlsx', xlsx([yRows(mo.keys, { name: nm, title: f ? f.name : '', frame: f && f.id, label: mo.label, blank: bl, quota: +PL.val(x, '#y-q') || +PL.val(x, '#y-o') || 8 })]));
  }
  return { open: open, run: run, output: output, xlsx: xlsx, yRows: yRows, hRows: hRows, tables: tables, yeshiva: yeshiva };
})();
