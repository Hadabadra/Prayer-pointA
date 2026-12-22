/* אברך — יצוא: חלונית אחת לכל העמודים (מה ליצא, טווח, שם, צורה), אקסל אמיתי (xlsx) בלי ספרייה, וקובץ נוכחות לישיבה. */
'use strict';

var EX = (function () {
  var SECS = [['sedarim', 'שמירת סדרים'], ['hesbon', 'בואו חשבון'], ['timer', 'טיימר'], ['daily', 'קביעויות יומיות'], ['plan', 'תכנון לימוד'], ['tasks', 'משימות'], ['events', 'אירועים'], ['frames', 'מסגרות ומלגות'], ['money', 'חשבון כספי'], ['graphs', 'סיכום וגרפים']];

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
      if (v.x != null) return '<c r="' + ref + '" s="' + (v.i ? 9 : v.b ? 8 : 7) + '"><f>' + A.esc(v.f) + '</f>' + (v.x === '' ? '' : '<v>' + v.x + '</v>') + '</c>';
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
      ['xl/styles.xml', X + '<styleSheet xmlns="' + M + 'spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="hh:mm"/><numFmt numFmtId="165" formatCode="[h]:mm"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/></font><font><u/><sz val="11"/><color rgb="FF1A5FB4"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFECE4D6"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>' + bd + '</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="11"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' + xf(0, 1, 2) + xf(164, 0, 0) + xf(165, 0, 0) + xf(0, 0, 0) + xf(165, 1, 2) + xf(0, 0, 0, 1) + xf(2, 0, 0) + xf(2, 1, 2) + xf(1, 1, 2) + '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>']];
    sheets.forEach(function (s, i) { var n = Math.max.apply(null, s.rows.map(function (r) { return r.length; }).concat([1])), w = s.widths || [];
      files.push(['xl/worksheets/sheet' + (i + 1) + '.xml', X + '<worksheet xmlns="' + M + 'spreadsheetml/2006/main" xmlns:r="' + M + 'officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView rightToLeft="1" workbookViewId="0"' + (s.freeze ? '><pane ySplit="' + s.freeze + '" topLeftCell="A' + (s.freeze + 1) + '" activePane="bottomLeft" state="frozen"/></sheetView>' : '/>') + '</sheetViews><cols>' + Array.apply(null, Array(n)).map(function (_, c) { return '<col min="' + (c + 1) + '" max="' + (c + 1) + '" width="' + (w[c] || 14) + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' +
        s.rows.map(function (r, y) { return r.length ? '<row r="' + (y + 1) + '"' + (r.ht ? ' ht="' + r.ht + '" customHeight="1"' : '') + '>' + (r.note ? '<c r="A' + (y + 1) + '" s="6" t="inlineStr"><is><t xml:space="preserve">' + A.esc(r[0]) + '</t></is></c>' : r.plain ? '<c r="A' + (y + 1) + '"' + (r.link ? ' s="10"' : '') + ' t="inlineStr"><is><t>' + A.esc(r[0]) + '</t></is></c>' : r.map(function (v, c) { return cell(v, y, c, (s.heads || [0]).indexOf(y) >= 0); }).join('')) + '</row>' : ''; }).join('') + '</sheetData>' + (s.merge && s.merge.length ? '<mergeCells count="' + s.merge.length + '">' + s.merge.map(function (x) { return '<mergeCell ref="' + x + '"/>'; }).join('') + '</mergeCells>' : '') + links(s, 'h') + '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="' + (n > 9 ? 'landscape' : 'portrait') + '" fitToHeight="0"/></worksheet>']); if (links(s, 'r')) files.push(['xl/worksheets/_rels/sheet' + (i + 1) + '.xml.rels', X + '<Relationships xmlns="' + M + 'package/2006/relationships">' + links(s, 'r') + '</Relationships>']); });
    return zip(files);
  }
  function plain(t, link) { var r = [t]; r.plain = 1; if (link) r.link = link; return r; }
  // שורות הקרדיט: כל קישור הוא קישור אמיתי של אקסל, לחיץ
  function credit() { return [plain(A.CREDIT)].concat(A.LINKS.map(function (l) { return plain(l[0], l[1]); })).map(function (r) { r.credit = 1; return r; }); }
  function links(s, k) { var n = 0, o = s.rows.map(function (r, y) { if (!r.link) return ''; n++; return k === 'h' ? '<hyperlink ref="A' + (y + 1) + '" r:id="rId' + n + '"/>' : '<Relationship Id="rId' + n + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="' + A.esc(r.link) + '" TargetMode="External"/>'; }).join(''); return o && k === 'h' ? '<hyperlinks>' + o + '</hyperlinks>' : o; }
  function save(name, blob) { var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = A.cleanName(name); document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 1500); }

  // ------------------------------------------------------------ הנתונים: לכל חלק — טבלאות [{ t כותרת, h ראש, r שורות }]
  function dd(m) { return { d: m }; }
  function tables(id, keys) {
    var c = A.peek('a:conf') || {}, past = keys.filter(function (k) { return k <= A.today(); }), ss = SD.list(), a = keys[0], b = keys[keys.length - 1];
    if (id === 'sedarim') return [{ t: 'שמירת סדרים', h: ['תאריך', 'יום'].concat(ss.map(function (s) { return s.name; }), MK.ofDay().map(function (m) { return m.name; }), ['סה״כ', 'הערות וחיסורים']), r: past.map(function (k) { var act = SD.on(k), d = SD.day(k), nt = [];
      return [A.heb(k) + ' ' + A.greg(k), A.DOWS[A.wd(k)]].concat(ss.map(function (s) { if (act.indexOf(s) < 0) return ''; var r = SD.rec(k, s.id); if (r.why) nt.push(s.name + ': ' + r.why); if (r.note) nt.push(s.name + ': ' + r.note); return r.abs ? 'חיסור' : (r.in ? r.in + '–' + (r.out || '…') : SD.minutes(k, s) ? A.dur(SD.minutes(k, s)) : '') + MK.ofSeder(s).filter(function (m) { return MK.val(d, m, s.id); }).map(function (m) { return ' ' + m.name; }).join(''); }), MK.ofDay().map(function (m) { return MK.val(d, m) ? '✓' + (d.mt && d.mt[m.id] ? ' ' + d.mt[m.id] : '') : ''; }), [dd(SD.dayMin(k)), nt.concat(d.note || [], (d.ex || []).map(MK.exText)).join(' · ')]); }) }];
    if (id === 'hesbon') { var cs = HS.cats(); return [{ t: 'בואו חשבון', h: ['תאריך', 'יום'].concat(cs.map(function (x) { return x.name; })), r: past.map(function (k) { var t = HS.totals(k); return [A.heb(k) + ' ' + A.greg(k), A.DOWS[A.wd(k)]].concat(cs.map(function (x) { return t[x.id] ? dd(t[x.id]) : ''; })); }) }]; }
    if (id === 'timer') { var tr = []; past.forEach(function (k) { (((A.peek('a:tl:' + A.ym(k)) || {})[k]) || []).forEach(function (x) { tr.push([A.heb(k) + ' ' + A.greg(k), A.DOWS[A.wd(k)], x.s, x.e, dd(x.m)]); }); }); return [{ t: 'טיימר', h: ['תאריך', 'יום', 'התחלה', 'סוף', 'זמן'], r: tr }]; }
    if (id === 'daily') { var gs = c.goals || []; return [{ t: 'קביעויות יומיות', h: ['תאריך', 'יום'].concat(gs.map(function (g) { return g.text; })), r: gs.length ? past.map(function (k) { var g0 = SD.day(k).g || {}; return [A.heb(k) + ' ' + A.greg(k), A.DOWS[A.wd(k)]].concat(gs.map(function (g) { return g0[g.id] ? '✓' : ''; })); }) : [] }]; }
    if (id === 'plan') { var o0 = []; (A.peek('a:plan') || []).filter(function (p) { return p.to >= a && p.from <= b; }).forEach(function (p) { var s = ST.state(p); o0.push({ t: p.name, h: ['נושא', 'פרטים'], r: [['מה לומדים', p.what || ''], ['תאריכים', A.heb(p.from) + ' – ' + A.heb(p.to, true)], ['נלמד', s.done + ' מתוך ' + s.total + ' ' + p.unit], ['מצב', ST.text(p)], ['חזרות', (p.rev || 0) + '/' + (p.reviews || 0)]].concat((p.goals || []).map(function (g) { return ['יעד', g.t + (g.ok ? ' ✓' : '')]; })) });
      (p.subs || []).forEach(function (by) { o0.push({ t: p.name + ' לפי ' + { month: 'חודשים', week: 'שבועות', day: 'ימים' }[by], h: ['תקופה', 'מתאריך', 'עד', 'מה ללמוד', 'היעד שלי'], r: ST.split(p, by).map(function (x) { return [x.label, A.heb(x.from), A.heb(x.to), ST.span(p, x.a, x.b), ((p.parts || {})[x.key] || {}).g || '']; }) }); }); }); return o0; }
    if (id === 'tasks') return [{ t: 'משימות', h: ['משימה', 'עד תאריך', 'קובץ', 'הערות', 'בוצע'], r: (A.peek('a:tasks') || []).filter(function (x) { return !x.done || (x.done >= a && x.done <= b); }).map(function (x) { return [x.t, x.due ? A.heb(x.due) + ' ' + A.greg(x.due) : '', (x.file && x.file.name) || x.link || '', x.note || '', x.done ? '✓ ' + A.greg(x.done) : '']; }) }];
    if (id === 'events') return [{ t: 'אירועים', h: ['תאריך', 'יום', 'שעה', 'סוג', 'אירוע', 'חומר והערות', 'בוצע'], r: PL.upcoming((A.peek('a:events') || []), a, keys.length - 1).map(function (o) { var e = o.e; return [A.heb(o.k) + ' ' + A.greg(o.k), A.DOWS[A.wd(o.k)], e.time || '', o.sub ? 'הגשה' : PL.kindName(e.kind), e.title, [e.material, e.note].filter(Boolean).join(' · '), e.done && e.done[o.k] ? '✓' : '']; }) }];
    if (id === 'frames') return [{ t: 'מסגרות ומלגות (משוער)', h: ['מסגרת', 'מקום', 'לימוד', 'סדרים מלאים', 'איחורים', 'חיסורים', 'מבחנים', 'תשלום (₪)'], r: (A.peek('a:frames') || []).map(function (f) { var o = { m: 0, full: 0, late: 0, abs: 0, t: 0, p: 0 }; months(keys).forEach(function (mk) { var r = FR.calc(f, mk); o.m += r.o.min; o.full += r.o.full; o.late += r.o.late; o.abs += r.o.abs; o.t += r.tests; o.p += r.money; }); return [f.name, f.place || '', dd(o.m), o.full, o.late, o.abs, o.t, o.p]; }) }];
    if (id === 'money') { var l = (A.peek('a:money') || []).filter(function (x) { return x.date >= a && x.date <= b; }).sort(function (x, y) { return x.date < y.date ? -1 : 1; }), s = PL.moneySum(l); return [{ t: 'חשבון כספי', h: ['תאריך', 'עבור', 'הכנסה', 'הוצאה'], r: l.map(function (x) { return [A.heb(x.date) + ' ' + A.greg(x.date), x.text || '', x.kind === 'in' ? x.sum : '', x.kind === 'out' ? x.sum : '']; }).concat(l.length ? [['סה״כ', 'יתרה: ' + PL.shek(s.in - s.out), s.in, s.out]] : []) }]; }
    if (id === 'graphs') { var q = SD.summary(keys); return [{ t: 'סיכום', h: ['נושא', 'סה״כ'], r: [['שעות לימוד', dd(q.min)], ['ימים עם לימוד', q.days], ['סדרים מלאים', q.full], ['איחורים', q.late], ['זמן האיחורים', dd(q.lateMin)], ].concat(SD.grades().map(function (g, i) { return ['איחור — ' + g.n, q.gr[i] || 0]; }), [['חלקיים', q.part], ['חיסורים', q.abs]]).concat(MK.defs().filter(function (m) { return m.on; }).map(function (m) { return [m.name, q.mk[m.id] || 0]; }), q.ex ? [['תוספות חד־פעמיות', q.ex]] : []) }]; }
    return [];
  }
  // חישוב המלגה הוא חודשי — מפצלים את הטווח לחודשים כדי שהבסיס ייספר פעם בכל חודש
  function months(keys) { var o = [], last = ''; keys.forEach(function (k) { var n = (A.peek('a:conf') || {}).calendar === 'greg' ? A.ym(k) : A.hebParts(k).m + A.hebParts(k).y; if (n !== last) o.push([]); last = n; o[o.length - 1].push(k); }); return o; }
  function tblHtml(t) { return '<h2>' + A.esc(t.t) + '</h2>' + (t.r.length ? '<table class="a-table"><thead><tr>' + t.h.map(function (x) { return '<th>' + A.esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + t.r.map(function (r) { return '<tr>' + r.map(function (v) { return '<td>' + A.esc(v && typeof v === 'object' ? (v.d ? A.dur(v.d) : '') : v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>' : '<p>אין רישומים בטווח הזה.</p>'); }

  // ------------------------------------------------------------ הפקה: הדפסה או קובץ HTML
  function cssText() { var o = ''; [].forEach.call(document.styleSheets, function (s) { try { [].forEach.call(s.cssRules, function (r) { o += r.cssText + '\n'; }); } catch (e) {} }); return o; }
  function output(kind, name, html) {
    html += A.footHtml();
    if (kind === 'html') return save(name + '.html', new Blob(['\ufeff<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + A.esc(name) + '</title><style>' + cssText() + '</style></head><body class="is-sheet"><div class="print-sheet">' + html + '</div></body></html>'], { type: 'text/html;charset=utf-8' }));
    var w = document.createElement('div'); w.className = 'print-sheet'; w.innerHTML = html; document.body.appendChild(w); document.body.classList.add('is-sheet');
    window.print(); setTimeout(function () { document.body.classList.remove('is-sheet'); w.remove(); }, 800);
  }

  async function open(pre) {
    pre = pre || ['sedarim']; var me = await A.get('a:me', {}), t = A.today();
    var r = await A.dialog('יצוא', '<div class="a-form"><fieldset class="sd-fs" id="ex-s"><legend>מה ליצא</legend>' + SECS.map(function (s) { return '<label class="sd-inl"><input type="checkbox" data-ex="' + s[0] + '"' + (pre.indexOf(s[0]) >= 0 ? ' checked' : '') + '> ' + s[1] + '</label>'; }).join('') + '</fieldset>' +
      '<label>טווח <select id="ex-r">' + PL.opts([['day', 'היום'], ['week', 'השבוע'], ['month', 'החודש'], ['year', 'השנה'], ['custom', 'מתאריך עד תאריך']], 'month') + '</select></label><label id="ex-c" hidden>מתאריך <input type="date" id="ex-f" value="' + A.add(t, -30) + '"> עד <input type="date" id="ex-t" value="' + t + '"></label>' +
      '<label>שם על הדף <input type="text" id="ex-n" value="' + A.esc(me.name || '') + '" placeholder="לא חובה"></label><label>צורה <select id="ex-k">' + PL.opts([['print', 'הדפסה / PDF'], ['xlsx', 'אקסל (xlsx)'], ['html', 'קובץ HTML']], 'print') + '</select></label>' +
      '<p class="muted">קובץ לכולל, עם כניסה ויציאה לכל סדר והפרטים שהכולל מבקש (בלי מכסת שעות), או קובץ ריק למילוי: בכפתור ״קובץ לכולל״. הטבלה של מקבלי עול תורה נמצאת בעמוד שלהם בתפריט.</p></div>', [['קובץ לכולל…', 'yes'], ['ביטול', ''], ['יצוא', 'ok']], function (box) { box.querySelector('#ex-r').onchange = function (e) { box.querySelector('#ex-c').hidden = e.target.value !== 'custom'; }; });
    if (r.v === 'yes') return yeshiva(); if (r.v !== 'ok') return; var x = r.box, on = [].slice.call(x.querySelectorAll('[data-ex]:checked')).map(function (q) { return q.dataset.ex; });
    if (!on.length) return A.toast('לא נבחר מה ליצא', 'error');
    var name = PL.val(x, '#ex-n'), keys = PL.rangeKeys(PL.val(x, '#ex-r'), PL.val(x, '#ex-f'), PL.val(x, '#ex-t')), kind = PL.val(x, '#ex-k'); if (name && !me.name) { me.name = name; await A.set('a:me', me); }
    await run(on, keys, kind, name);
  }
  async function run(on, keys, kind, name) {
    await PL.loadAll(keys); await A.get('a:events', []); await A.get('a:plan', []); await A.get('a:tasks', []); await A.get('a:money', []); await A.get('a:frames', []);
    var lb = PL.label(keys), fn = 'אברך - ' + on.map(function (i) { return SECS.filter(function (s) { return s[0] === i; })[0][1]; }).slice(0, 2).join(' ו') + (on.length > 2 ? ' ועוד' : '') + ' - ' + lb;
    if (kind === 'xlsx') { var sh = []; on.forEach(function (i) { tables(i, keys).forEach(function (t) { sh.push({ name: t.t, freeze: 3, heads: [2], widths: t.h.map(function (h) { return /הערות|אירוע$|חומר|עבור/.test(h) ? 34 : h === 'יום' ? 6 : h === 'תאריך' ? 22 : 13; }), rows: [plain(t.t + (name ? ' — ' + name : '')), plain(lb), t.h].concat(t.r, [[]], credit()) }); }); }); return save(fn + '.xlsx', xlsx(sh)); }
    output(kind, fn, '<h1>' + A.esc(name || 'אברך') + '</h1><p>' + A.esc(lb) + '</p>' + on.map(function (i) { return i === 'hesbon' ? '<h2>בואו חשבון</h2>' + HS.chart(keys.filter(function (k) { return k <= A.today(); })) + tables(i, keys).map(tblHtml).join('').replace('<h2>בואו חשבון</h2>', '') : i === 'graphs' ? PL.graphParts(keys, PL.partsOn()) : tables(i, keys).map(tblHtml).join(''); }).join(''));
  }

  // ------------------------------------------------------------ קובץ לישיבה: כניסה ויציאה לכל סדר, סה״כ בנוסחה, מול מכסה יומית; או ריק למילוי
  function yRows(keys, o) {
    var ss = SD.list().filter(function (s) { return !o.frame || s.frame === o.frame; }), rows = [plain('דוח נוכחות' + (o.title ? ' — ' + o.title : '')), plain('שם: ' + (o.name || '________________') + '     ' + o.label)].concat((o.info || []).reduce(function (l, x, i) { if (i % 3) l[l.length - 1] += '     ' + x; else l.push(x); return l; }, []).map(function (x) { return plain(x); })), h1 = ['תאריך', 'יום'], hd = rows.length, first = hd + 2, qu = !!o.quota;
    ss.forEach(function (s) { if (s.kind === 'flex') h1.push(s.name + ' — זמן'); else h1.push(s.name + ' — כניסה', 'יציאה'); }); h1.push('סה״כ'); var nT = h1.length - 1; if (qu) h1.push('מכסה', 'הפרש'); h1.push('הערות'); rows.push(h1); var T = col(nT), Q = col(nT + 1), sum = { t: 0, q: 0 };
    keys.forEach(function (k) { var act = SD.on(k), R = rows.length + 1, r = [A.heb(k) + ' ' + A.greg(k), A.DOWS[A.wd(k)]], f = [], tot = 0, nt = [];
      ss.forEach(function (s) { var c = r.length, x = o.blank ? {} : SD.rec(k, s.id), ok = act.indexOf(s) >= 0, m = 0, mr = 0;
        if (s.kind === 'flex') { m = o.blank || !ok ? 0 : SD.minutes(k, s); r.push(m ? dd(m) : { blank: 1 }); f.push('N(' + col(c) + R + ')'); }
        else { var a = !x.abs && ok ? A.toMin(x.in) : null, b = !x.abs && ok ? A.toMin(x.out) : null; r.push(a == null ? { blank: 1 } : { t: a }, b == null ? { blank: 1 } : { t: b }); f.push('IF(COUNT(' + col(c) + R + ':' + col(c + 1) + R + ')=2,MOD(' + col(c + 1) + R + '-' + col(c) + R + ',1),0)'); if (a != null && b != null) m = (b - a + 1440) % 1440; (x.more || []).forEach(function (w) { nt.push(s.name + ': גם ' + w.s + '–' + w.e); mr += A.span(w.s, w.e); }); if (x.abs || !ok) mr = 0; if (m && x.brk) { mr -= x.brk; nt.push(s.name + ': הפסקה ' + x.brk + ' דק׳'); } if (mr) { m += mr; f.push(mr + '/1440'); } if (x.abs) nt.push(s.name + ': חיסור' + (x.why ? ' (' + x.why + ')' : '')); }
        tot += m; });
      var q = act.some(function (s) { return s.kind !== 'flex' && ss.indexOf(s) >= 0; }) ? o.quota * 60 : 0; sum.t += tot; sum.q += q;
      r.push({ f: f.join('+') || '0', d: tot }); if (qu) r.push(dd(q), { f: 'IF(OR(' + T + R + '=0,' + T + R + '>=' + Q + R + '),"","-"&TEXT(' + Q + R + '-' + T + R + ',"[h]:mm"))', s: 1, v: !tot || tot >= q ? '' : '-' + A.dur(q - tot) }); r.push(nt.join(' · ')); rows.push(r); });
    var L = rows.length; rows.push(['סה״כ', ''].concat(Array.apply(null, Array(nT - 2)).map(function () { return ''; }), [{ f: 'SUM(' + T + first + ':' + T + L + ')', d: sum.t, b: 1 }], qu ? [{ f: 'SUM(' + Q + first + ':' + Q + L + ')', d: sum.q, b: 1 }, ''] : [], ['']));
    rows.push([], plain('חתימה: ________________')); rows = rows.concat(credit()); return { name: 'נוכחות', rows: rows, heads: [hd], freeze: hd + 1, widths: h1.map(function (h) { return h === 'תאריך' ? 22 : h === 'יום' ? 6 : h === 'הערות' ? 34 : 12; }) };
  }
  // טבלת המעקב של חבורת ט׳ / י׳ שעות: אותן עמודות, מכסה לכל יום ושבוע, וחיסורי ימים לפי הכללים שלהם — כולל הכללים שמשתנים מחודש לחודש
  var HC = ['בוקר', 'סדר א׳', 'סדר ב׳', 'סדר ג׳', 'צהריים', 'דרכים'];
  // מה שנכתב ידנית בטבלה או יובא מקובץ (day.ol = { עמודה: דקות }) גובר על החישוב מהסדרים
  function hourCols(k) { var o = hourCalc(k), x = SD.day(k).ol; return x ? o.map(function (v, i) { return x[i] != null ? x[i] : v; }) : o; }
  function hAdj(k) { return SD.day(k).ol ? hSum(k) - hourCalc(k).reduce(function (a, b) { return a + b; }, 0) : 0; }
  function hourCalc(k) {
    var o = [0, 0, 0, 0, 0, 0], at = function (t) { var m = A.toMin(t); return m == null ? 1 : m < 300 ? 3 : m < 540 ? 0 : m < 780 ? 1 : m < 930 ? 4 : m < 1140 ? 2 : 3; };
    SD.on(k).forEach(function (s) { var n = String(s.name || ''), m = n.match(/(?:^|\s)([אבג])['׳]?(?:\s|$)/), r = SD.rec(k, s.id); o[m ? 'אבג'.indexOf(m[1]) + 1 : /בוקר/.test(n) ? 0 : /צהר/.test(n) ? 4 : at(r.in || s.from)] += SD.minutes(k, s); });
    var d0 = SD.day(k), act = SD.on(k); MK.defs().forEach(function (m) { if (m.on && m.count && m.min) o[m.time ? at(m.time) : 1] += MK.times(d0, m, act) * m.min; }); (d0.ex || []).forEach(function (x) { if (x.c && x.m) o[x.t ? at(x.t) : 1] += x.m; });
    (((A.peek('a:tl:' + A.ym(k)) || {})[k]) || []).forEach(function (x) { o[at(x.s)] += x.m || 0; }); return o;
  }
  function hSum(k) { return hourCols(k).reduce(function (a, b) { return a + b; }, 0); }
  function hMon(k) { var m = A.hebParts(k).m.replace(/['׳]/g, '׳'); return /^אדר א/.test(m) ? 'אדר א׳' : /^אדר/.test(m) ? 'אדר' : /^חש/.test(m) ? 'חשוון' : /^סי/.test(m) ? 'סיוון' : m; }
  // הכללים המיוחדים: total — סך שעות לתקופה במקום מכסה שבועית [ט׳, י׳], כל 5 שעות חסרות = יום · off — שעות שמותר לחסר בימים אלו
  var SPEC = {
    'תשרי': { total: [130, 150], from: 1, t: 'מכ״ט אלול עד ל׳ תשרי: מסלול י׳ שעות — 150 שעות לימוד בסך הכול, מסלול ט׳ שעות — 130. כל 5 שעות חסרות נחשבות יום חיסור. מוסר — 10 דקות בכל יום.' },
    'כסלו': { off: 10, days: [24, 30], t: 'מכ״ד כסלו עד סוף החודש, ימי החנוכה: מותר לחסר 10 שעות בסך הכול.' },
    'אדר': { off: 17, days: [11, 15], t: 'בתענית אסתר, פורים ושושן פורים מותר לחסר 17 שעות בסך הכול. מי שנמצא גם בפרזים וגם במוקפים — 20 שעות (הטבלה מחשבת 17).' },
    'ניסן': { total: [130, 160], from: 1, t: 'בכל החודש: מסלול י׳ שעות — 160 שעות, מסלול ט׳ שעות — 130. חיסרון של עד 10 שעות — יומיים, עד 15 שעות — שלושה ימים. אין מורידים שעות מחמת אונס בחודש ניסן. מוסר — 10 דקות בכל יום.' },
    'אייר': { t: 'אין כלל קבוע מיוחד. בתשפ״ו, כשא׳ באייר חל בשבת, השעות של אותה שבת נמנו עם ניסן.' },
    'סיוון': { half: 5, t: 'ערב חג השבועות (ה׳ סיוון) נחשב כיום שישי.' },
    'תמוז': { off: 2, days: [17, 18], t: 'בצום י״ז בתמוז מותר לחסר שעתיים.' },
    'אב': { total: [90, 100], from: 8, t: 'מא׳ עד ז׳ באב — הכללים הרגילים. מח׳ באב עד ל׳: מסלול י׳ שעות — 100 שעות בסך הכול, מסלול ט׳ שעות — 90, וכל 5 שעות חסרות נחשבות יום חיסור. מוסר — 10 דקות בכל יום.' },
    'אלול': { t: 'אפשר לחשב עד חצי שעה מזמן אמירת הסליחות בתוך שעות הלימוד, ואפשר לחשב יותר מחצי שעה מוסר. כ״ט אלול נמנה עם חודש תשרי.' }
  };
  var RULES = ['מסלול י׳ שעות: בימים א׳–ה׳ 10 שעות ביום, בשישי ובשבת 5 שעות בכל יום. בסך הכול 60 שעות בשבוע. פחות מ־60 — חסר יום אחד, פחות מ־50 — חסר יומיים.',
    'מסלול ט׳ שעות: בימים א׳–ה׳ 9 שעות ביום, בשישי ובשבת 4.5 שעות בכל יום. בסך הכול 54 שעות בשבוע. פחות מ־54 — חסר יום אחד, פחות מ־45 — חסר יומיים.',
    'אין כוללים בשעות הלימוד קריאת שניים מקרא ואחד תרגום (אלא אם כן עם לימוד רש״י), תהילים ודברים שאינם לימוד. מוסר אפשר לחשב עד חצי שעה ביום.',
    'הפסקה של דקות בתוך הסדר (שתייה, התאווררות, כמה משפטים עם חבר) אינה יורדת מהחשבון. יותר מזה — מורידים. בסוף הסדר מעריכים כמה דקות ירדו, ומשלימים.',
    'אפשר להשלים שעות לפני החיסור או אחריו, באותו שבוע עד מוצאי שבת, גם כשהשבוע נחלק בין שני חודשים.',
    'שבוע שנחלק בין שני חודשים: החיסור נזקף לחודש שבו חסרו השעות, אלא אם כן השבוע כולו הושלם.',
    'אונס גמור, עד חמש שעות בחודש, נחשב כאילו למד, ומדווחים עליו כשעות לימוד. אונס שידוע מראש, כמו שמחה, מתכננים בתוך היומיים שאפשר לחסר בחודש.',
    'בכל יום, גם בשישי וגם בשבת, לומדים לפחות עשר דקות מוסר. אין השלמה מיום אחר.',
    'בתחילת כל חודש אומרים את התפילה והשמות שבדף של החבורה.',
    'הגרלה חודשית: אחד מכל עשרה אברכים זוכה — 1,500 ₪ במסלול י׳ שעות, 1,000 ₪ במסלול ט׳ שעות. נכנסים עד חיסרון של יומיים בחודש, גם מצטרפים חדשים.',
    'מלגה (לפי הדף: בשלב זה למי ששלח לפחות טופס מלא אחד עד אייר תשפ״ה): אחרי שלושה חודשים שבכל אחד מהם לא חסרו יותר מיומיים — 1,000 ₪ לחודש במסלול י׳ שעות, 600 ₪ במסלול ט׳. חודש שחסרו בו שלושה ימים אינו מזכה, אבל אינו מבטל את הקודמים. חסרו יותר — מתחילים מחדש. זכייה בהגרלה מקוזזת מהמלגה.',
    'אפשר לשלב חודשים במסלול י׳ וחודשים במסלול ט׳.',
    'הדיווח בנדרים פלוס, קופה ״מקבלי עול תורה״, עד ה׳ לחודש הבא.',
    'התשלומים אינם התחייבות של מארגני החבורה.'];
  var RSRC = 'הכללים מסוכמים מדפי החבורה (תשפ״ו–תשפ״ז). הם מתעדכנים מפעם לפעם, והדף החודשי של החבורה הוא הקובע.';
  // ימי הטבלה: תשרי מתחיל בכ״ט אלול, ואלול נגמר בכ״ח
  function hKeys(keys) { var m = hMon(keys[0]); return m === 'תשרי' ? [A.add(keys[0], -1)].concat(keys) : m === 'אלול' ? keys.slice(0, 28) : keys; }
  function hRows(keys, o) {
    var q = o.quota, wq = q * 6, ti = q === 9 ? 0 : 1, m = hMon(keys[0]), sp = SPEC[m] || {}, N = 12;
    keys = hKeys(keys);
    var rows = [plain('טבלת מעקב — חבורת ' + A.gem(q) + ' שעות — ' + o.label), plain('שם האברך: ' + (o.name || '____________') + '     טלפון: ' + (o.phone || '____________') + '     הכולל: ' + (o.title || '____________')),
      ['תאריך בחודש', 'יום בשבוע'].concat(HC, ['סך הכל', 'מוסר (לסמן V)', 'מכסה', 'חיסורי ימים'])], heads = [2], sums = [], miss = [], mv = 0, all = 0, pool = sp.off || 0, gr = [], mR = [];
    var sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); }, h2 = function (x) { return Math.round(x / 60 * 1e4) / 1e4; }, hrs = function (k) { return o.blank ? 0 : sum(hourCols(k)); }, r2 = function (x) { return Math.round(x * 100) / 100; };
    var dq = function (k) { var h = A.hebParts(k).d, w = A.wd(k); return w > 4 || (sp.half === h && hMon(k) === m) ? q / 2 : q; }, sd = function (k) { var h = A.hebParts(k).d; return sp.off && h >= sp.days[0] && h <= sp.days[1]; };
    var line = function (t, i, k, l) { heads.push(rows.length); rows.push([t, '', '', '', '', '', '', '', i, '', k, l]); };
    // תענית אסתר מוקדמת לי״א כשי״ג בשבת; הימים שמותר לחסר בהם: התענית, י״ד וט״ו
    var isOff = function (k) { if (!sd(k)) return false; if (m === 'אדר') { var h = A.hebParts(k).d; return h > 13 || (h === 13 && A.wd(k) !== 6) || (h === 11 && A.wd(k) === 4); } return m !== 'תמוז' || (A.hebParts(k).d === 17 ? A.wd(k) !== 6 : A.wd(k) === 0); };
    function week(w, tot) {
      var S = rows.length + 1, cells = [];
      w.forEach(function (k) { var c = o.blank ? HC.map(function () { return 0; }) : hourCols(k), R = rows.length + 1, mu = SD.day(k).musar || {}, v = !o.blank && (mu.am || mu.pm), h = A.hebParts(k); if (v) mv++; mR.push(R);
        rows.push([A.gem(h.d) + (hMon(k) !== m ? ' ' + h.m : '') + (isOff(k) || (sp.half === h.d) ? ' *' : ''), A.DOW[A.wd(k)]].concat(c.map(function (x) { return x ? dd(x) : { blank: 1 }; }), [{ f: 'SUM(C' + R + ':H' + R + ')*24', x: h2(sum(c)) }, v ? 'V' : '', tot ? '' : dq(k), ''])); rows[R - 1].k = k;
        if (isOff(k)) cells.push([R, dq(k), h2(sum(c))]); });
      var E = rows.length, R = E + 1, t = h2(sum(w.map(hrs))), I = { f: 'SUM(I' + S + ':I' + E + ')', x: t, b: 1 }; sums.push(R); all += t;
      if (tot) return line('סיכום שעות שבועי', I, '', '');
      var need = sum(w.map(dq)), kf = 'SUM(K' + S + ':K' + E + ')', kx = need;
      if (cells.length) { var g = Math.min(pool, Math.max(0, need - t), sum(cells.map(function (c) { return Math.max(0, c[1] - c[2]); })));
        kf += '-MAX(0,MIN(' + sp.off + gr.map(function (x) { return '-(SUM(K' + x[0] + ':K' + x[1] + ')-K' + x[2] + ')'; }).join('') + ',' + kf + '-I' + R + ',' + cells.map(function (c) { return 'MAX(0,' + c[1] + '-I' + c[0] + ')'; }).join('+') + '))'; kx = need - g; pool -= g; gr.push([S, E, R]); }
      var part = w.length < 7, d = t ? Math.max(0, Math.ceil(r2(kx - t) / q - 1e-9)) : 0, lf = 'MAX(0,ROUNDUP(ROUND(K' + R + '-I' + R + ',2)/' + q + ',0))', last = w[w.length - 1], open = !o.blank && last >= A.today(), nb = 0;
      if (part) { var f0 = A.add(w[0], -A.wd(w[0])); nb = h2(sum(A.range(f0, A.add(f0, 6)).filter(function (k) { return w.indexOf(k) < 0; }).map(hrs))); if (t + nb >= wq) d = 0; lf = 'IF(I' + R + '+I' + (R + 1) + '>=' + wq + ',0,' + lf + ')'; }
      line('סיכום שעות שבועי', I, { f: kf, x: kx, b: 1 }, open ? 'השבוע לא הסתיים' : { f: 'IF(I' + R + '=0,"",' + lf + ')', x: t ? d : '', i: 1 }); if (!open) miss.push([R, d]);
      if (part) rows.push(['שאר השבוע, מחוץ לחלק הזה', '', '', '', '', '', '', '', nb || '', '', '', 'השלמה לשבוע חלקי']);
    }
    function weeks(ks, tot) { var w = []; ks.forEach(function (k) { w.push(k); if (A.wd(k) === 6) { week(w, tot); w = []; } }); if (w.length) week(w, tot); }
    if (!sp.total) weeks(keys);
    else {
      var cut = sp.from === 1 ? 0 : sp.from - 1, n0; if (cut) weeks(keys.slice(0, cut)); n0 = sums.length; var a0 = all; weeks(keys.slice(cut), 1);
      var T = sp.total[ti], pt = r2(all - a0), R = rows.length + 1, op = !o.blank && keys[keys.length - 1] >= A.today(), pd = pt ? Math.max(0, Math.ceil(r2(T - pt) / 5 - 1e-9)) : 0;
      line(cut ? 'סך הכל מח׳ באב' : 'סך הכל לתקופה', { f: 'SUM(' + sums.slice(n0).map(function (x) { return 'I' + x; }).join(',') + ')', x: pt, b: 1 }, { f: '' + T, x: T, b: 1 }, op ? 'התקופה לא הסתיימה' : { f: 'IF(I' + R + '=0,"",MAX(0,ROUNDUP(ROUND(K' + R + '-I' + R + ',2)/5,0)))', x: pt ? pd : '', i: 1 }); if (!op) miss.push([R, pd]);
    }
    var L = miss.map(function (x) { return 'L' + x[0]; }).join(','), ms = sum(miss.map(function (x) { return x[1]; })), Z = rows.length + 1, st = function (n) { return n <= 2 ? 'עד יומיים — בתוך הכללים' : n === 3 ? 'שלושה ימים — אין מלגה לחודש זה, הרצף נשמר' : 'יותר משלושה ימים — הרצף מתחיל מחדש'; };
    line('סך הכל לחודש', { f: 'SUM(' + sums.map(function (x) { return 'I' + x; }).join(',') + ')', x: r2(all), b: 1 }, '', { f: L ? 'SUM(' + L + ')' : '0', x: ms, i: 1 });
    rows[Z - 1][9] = { f: 'COUNTIF(J' + mR[0] + ':J' + mR[mR.length - 1] + ',"V")&" מתוך ' + keys.length + '"', s: 1, v: mv + ' מתוך ' + keys.length };
    if (L) rows.push(['מצב החודש', { f: 'IF(I' + Z + '=0,"",IF(L' + Z + '<=2,"' + st(2) + '",IF(L' + Z + '=3,"' + st(3) + '","' + st(4) + '")))', s: 1, v: all ? st(ms) : '' }]);
    var mg = L ? ['B' + (Z + 1) + ':L' + (Z + 1)] : [], note = function (t) { var r = [t]; r.note = 1; r.ht = 15 * Math.ceil(t.length / 95) + 3; rows.push(r); mg.push('A' + rows.length + ':L' + rows.length); };
    rows.push([]); note('שעות ממלאים בצורה 5:10 (חמש שעות ועשר דקות). הסיכומים והחיסורים מתחשבים מעצמם.');
    if (sp.t) note('* כלל מיוחד לחודש ' + m + ': ' + sp.t);
    note('כל הכללים — בגיליון ״כללים״. ' + RSRC); rows = rows.concat(credit());
    return { name: o.sheet || 'טבלת מעקב', rows: rows, heads: heads, freeze: 3, merge: mg, widths: [20, 10, 8, 8, 8, 8, 8, 8, 9, 13, 9, 17] };
  }
  // גיליון הכללים שמצורף לכל קובץ של החבורה: הכללים הקבועים, ואחריהם הכללים של כל חודש; החודש של הקובץ מודגש בראש
  function hRules(k) {
    var m = k && hMon(k), rows = [['', 'כללי חבורת מקבלי עול תורה']], heads = [0];
    if (m) { heads.push(1); rows.push([m, SPEC[m] ? SPEC[m].t : 'לא מצאנו כלל מיוחד לחודש זה. חלים הכללים הקבועים.']); }
    heads.push(rows.length); rows.push(['', 'הכללים הקבועים']); RULES.forEach(function (t, i) { rows.push([A.gem(i + 1), t]); });
    heads.push(rows.length); rows.push(['חודש', 'כללים מיוחדים לפי חודשים']); Object.keys(SPEC).forEach(function (x) { rows.push([x, SPEC[x].t]); });
    rows.push([], ['', RSRC]); return { name: 'כללים', rows: rows.concat(credit()), heads: heads, widths: [9, 110] };
  }
  function hSpec(k) { return SPEC[hMon(k)] || {}; }
  function hYear(k) { var y = A.hebParts(k).y, o = [], m = A.month(k); while (A.hebParts(m.prev).y === y) m = A.month(m.prev); while (A.hebParts(m.keys[0]).y === y) { o.push(m); m = A.month(m.next); } return o; }
  // האקסל של ״מקבלי עול תורה״: { q: 9|10, month: יום בחודש, year, blank, name, phone, title }
  async function hFile(o) {
    var ml = o.year ? hYear(o.month || A.today()) : [A.month(o.month || A.today())], a = ml[0].keys[0], z = ml[ml.length - 1].keys, lb = o.year ? A.gem(A.hebParts(a).y) : ml[0].label; await PL.loadAll(A.range(A.add(a, -8), A.add(z[z.length - 1], 7)));
    save('מקבלי עול תורה - ' + A.gem(o.q).replace(/[׳״]/g, '') + ' שעות - ' + lb + (o.blank ? ' - ריק' : '') + '.xlsx', xlsx(ml.map(function (m) { return hRows(m.keys, { quota: o.q, label: m.label, blank: o.blank, name: o.name, phone: o.phone, title: o.title, sheet: o.year ? hMon(m.keys[0]) : '' }); }).concat([hRules(o.year ? '' : a)]))); A.toast('הקובץ ירד לתיקיית ההורדות', 'ok');
  }
  // הפרטים שכוללים מבקשים בראש הדוח. הערכים נשמרים בפרטים האישיים, רק במחשב הזה
  var YD = [['idno', 'ת״ז'], ['phone', 'טלפון'], ['address', 'כתובת'], ['kollel', 'שם הכולל'], ['head', 'ראש הכולל'], ['seat', 'מקום ישיבה'], ['chav', 'חברותא'], ['x1', 'פרט נוסף'], ['x2', 'פרט נוסף']];
  // תא של הדוח כטקסט — להדפסה
  function cellText(v) { return v == null || v.blank ? '' : typeof v !== 'object' ? String(v) : v.t != null ? A.hhmm(v.t) : v.s ? v.v || '' : v.d ? A.dur(v.d) : ''; }
  function yHtml(sh) { var R = sh.rows, n = R.findIndex(function (r) { return !r.plain; }), out = R.slice(0, n).map(function (r, i) { return i ? '<p>' + A.esc(r[0]) + '</p>' : '<h1>' + A.esc(r[0]) + '</h1>'; }).join('') + '<table class="a-table"><thead><tr>' + R[n].map(function (x) { return '<th>' + A.esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>'; for (var i = n + 1; i < R.length && R[i].length; i++) out += '<tr>' + R[i].map(function (v, c) { var t = A.esc(cellText(v)); return '<td>' + (c > 1 && /^-?[\d:]+$/.test(t) ? '<span class="ltr">' + t + '</span>' : t) + '</td>'; }).join('') + '</tr>'; return out + '</tbody></table><p>חתימה: ________________</p>'; }
  async function yeshiva() {
    var me = await A.get('a:me', {}), fr = await A.get('a:frames', []), c = A.peek('a:conf') || {}, t = A.today(), yd = c.yd || { on: ['idno', 'kollel', 'seat'] }, yt0 = c.yt || 'io';
    if (!SD.list().length) return A.toast('קודם מגדירים סדרים', 'error');
    var mos = function (ty) { var cal = ty === 'io' ? c.calendar : '', cur = A.month(t, cal), p = A.month(cur.prev, cal), n = A.month(cur.next, cal), l = [[cur.keys[0], cur.label], [p.keys[0], p.label], [n.keys[0], n.label]]; if (ty !== 'io') l.push(['year', 'כל שנת ' + A.gem(A.hebParts(t).y) + ' — גיליון לכל חודש']); return PL.opts(l, cur.keys[0]); };
    var inF = function (f, k) { return !f ? '' : k === 'kollel' ? f.name || '' : k === 'head' ? f.head || '' : k === 'seat' ? FR.seatOf(null, Object.assign({}, f, { chav: '' })) : k === 'chav' ? f.chav || '' : ''; }, lab = yd.lab || {};
    var det = '<fieldset class="sd-fs" id="y-d"><legend>אילו פרטים צריך בכולל שלך?</legend><p class="muted">מסמנים מה שהכולל מבקש וממלאים. הפרטים יופיעו בראש הקובץ, ויישמרו במחשב הזה לפעם הבאה.</p>' + YD.map(function (d) { var on = yd.on.indexOf(d[0]) >= 0, ex = /^x/.test(d[0]); return '<div class="y-dr"><label class="sd-inl"><input type="checkbox" data-yd="' + d[0] + '"' + (on ? ' checked' : '') + '> ' + (ex ? '' : d[1]) + '</label>' + (ex ? '<input type="text" data-yl="' + d[0] + '" placeholder="' + d[1] + ': איזה?" value="' + A.esc(lab[d[0]] || '') + '">' : '') + '<input type="text" data-yv="' + d[0] + '" aria-label="' + d[1] + '" value="' + A.esc(me[d[0]] || inF(fr.length === 1 ? fr[0] : null, d[0])) + '"' + (on ? '' : ' hidden') + '></div>'; }).join('') + '</fieldset>';
    var r = await A.dialog('קובץ נוכחות', '<div class="a-form"><label>שם <input type="text" id="y-n" value="' + A.esc(me.name || '') + '"></label><label>למי הקובץ <select id="y-t">' + PL.opts([['io', 'לכולל: כניסה ויציאה לכל סדר'], ['h9', 'מקבלי עול תורה, ט׳ שעות'], ['h10', 'מקבלי עול תורה, י׳ שעות']], yt0) + '</select></label><label>חודש <select id="y-m">' + mos(yt0) + '</select></label><div id="y-io"' + (yt0 === 'io' ? '' : ' hidden') + '><label>מכסת שעות ליום <select id="y-q">' + PL.opts([['none', 'בלי מכסה'], [9, 'ט׳ שעות'], [10, 'י׳ שעות'], [0, 'אחר']], c.yq || 'none') + '</select> <input type="number" min="1" max="24" step="0.5" id="y-o" value="8" hidden></label>' + det + '</div>' +
      (fr.length ? '<label>מסגרת <select id="y-f">' + PL.opts([['', 'כל הסדרים']].concat(fr.map(function (f) { return [f.id, f.name]; })), '') + '</select></label>' : '') + '<label class="sd-inl"><input type="checkbox" id="y-b"> קובץ ריק למילוי ידני (הסה״כ מחושב מעצמו)</label><p class="muted" id="y-r"' + (yt0 === 'io' ? ' hidden' : '') + '>הטבלה נבנית מחדש לכל חודש עברי, עם הכללים של אותו חודש ועם גיליון כל כללי החבורה.</p></div>', [['ביטול', ''], ['הדפסה / PDF', 'print'], ['הורדת אקסל', 'ok']], function (box) {
      var q = function (s) { return box.querySelector(s); }, pb = q('[data-v="print"]'), sync = function () { var io = q('#y-t').value === 'io'; q('#y-io').hidden = !io; q('#y-r').hidden = io; pb.hidden = !io; q('#y-o').hidden = q('#y-q').value !== '0'; }; sync();
      q('#y-t').addEventListener('change', function () { sync(); q('#y-m').innerHTML = mos(q('#y-t').value); }); q('#y-q').addEventListener('change', sync);
      q('#y-d').addEventListener('change', function (e) { var k = e.target.dataset.yd; if (!k) return; var i = q('[data-yv="' + k + '"]'); i.hidden = !e.target.checked; if (e.target.checked) i.focus(); });
      if (q('#y-f')) q('#y-f').addEventListener('change', function () { var f = fr.filter(function (z) { return z.id === q('#y-f').value; })[0]; if (f) ['kollel', 'head', 'seat', 'chav'].forEach(function (k) { var v = inF(f, k); if (v) q('[data-yv="' + k + '"]').value = v; }); }); });
    if (r.v !== 'ok' && r.v !== 'print') return; var x = r.box, yt = PL.val(x, '#y-t'), mv = PL.val(x, '#y-m'), f = fr.filter(function (q) { return q.id === PL.val(x, '#y-f'); })[0], bl = PL.val(x, '#y-b'), nm = PL.val(x, '#y-n'), info = [];
    if (nm && !me.name) me.name = nm; c.yt = yt;
    if (yt === 'io') { var on = []; lab = {}; YD.forEach(function (d) { var k = d[0], v = x.querySelector('[data-yv="' + k + '"]').value.trim(), l = x.querySelector('[data-yl="' + k + '"]'), ln = l ? l.value.trim() : d[1].replace(/ \(.*/, ''); if (l && ln) lab[k] = ln; if (!x.querySelector('[data-yd="' + k + '"]').checked) return; on.push(k); if (v) me[k] = v; else delete me[k]; if (ln) info.push(ln + ': ' + (v || '________________')); }); c.yd = { on: on, lab: lab }; c.yq = PL.val(x, '#y-q'); }
    await A.set('a:me', me); await A.set('a:conf', c);
    if (yt !== 'io') return hFile({ q: yt === 'h9' ? 9 : 10, year: mv === 'year', month: mv === 'year' ? t : mv, blank: bl, name: nm, phone: me.phone, title: (f || fr[0] || {}).name });
    var mo = A.month(mv, c.calendar), qv = PL.val(x, '#y-q'); await SD.load(mo.keys); var sh = yRows(mo.keys, { name: nm, title: f ? f.name : '', frame: f && f.id, label: mo.label, blank: bl, info: info, quota: qv === 'none' ? 0 : +qv || +PL.val(x, '#y-o') || 8 }), fn = 'נוכחות ' + mo.label + (nm ? ' - ' + nm : '') + (bl ? ' - ריק' : '');
    if (r.v === 'print') return output('print', fn, yHtml(sh)); save(fn + '.xlsx', xlsx([sh]));
  }
  return { open: open, run: run, output: output, xlsx: xlsx, yRows: yRows, hRows: hRows, hRules: hRules, hSpec: hSpec, hAdj: hAdj, hMon: hMon, hKeys: hKeys, hourCalc: hourCalc, hYear: hYear, tables: tables, yeshiva: yeshiva, hFile: hFile, hSum: hSum };
})();
