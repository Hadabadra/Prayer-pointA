/* אברך — ספר מקובץ (Word, PDF, טקסט) ללימוד יומי ולחלוקה לימים, ותצוגת הלימוד של היום בתוך התוסף.
   הטקסט נשמר במחשב הזה בלבד: bf:<מזהה> = { n: שם, at, pdf, L: [שורות] }. הרשימה: a:bf = [{ id, n, w: מילים }]. מזהה הספר בחלוקה: 'file:<מזהה>'.
   שורת <h2> היא כותרת. הערות שוליים: שורה בתוך <small class="fn">. קריאת PDF: pdf.js של Mozilla (Apache 2.0), בלי רשת. */
'use strict';

var BF = (function () {
  var MAX = 6e6;
  function is(b) { return /^file:/.test(String(b || '')); }
  function name(b) { if (!is(b)) return b; var x = (A.peek('a:bf') || []).filter(function (q) { return 'file:' + q.id === b; })[0]; return x ? x.n : 'קובץ'; }
  function bad(m) { return Object.assign(new Error(m), { own: 1 }); }

  // ------------------------------------------------------------ קריאת הקובץ
  async function word(buf, notes) {
    var o = await CD.unzip(buf, 1.2e8, function (n) { return /^word\/(?:document|footnotes|endnotes|styles)\.xml$/.test(n); }), T = function (k) { return o['word/' + k + '.xml'] ? new DOMParser().parseFromString(new TextDecoder().decode(o['word/' + k + '.xml']), 'application/xml') : null; }, d = T('document'); if (!d || d.getElementsByTagName('parsererror').length) throw bad('זה אינו קובץ Word תקין');
    var att = function (e, n) { return e && (e.getAttribute('w:' + n) || e.getAttributeNS('http://schemas.openxmlformats.org/wordprocessingml/2006/main', n)) || ''; }, kids = function (e, n) { return e ? [].slice.call(e.getElementsByTagNameNS('*', n)) : []; }, lv = {}, fn = {};
    kids(T('styles'), 'style').forEach(function (s) { var l = kids(s, 'outlineLvl')[0], nm = att(kids(s, 'name')[0], 'val'), m = nm.match(/^heading (\d)$/i); if (l && +att(l, 'val') < 6) lv[att(s, 'styleId')] = +att(l, 'val') + 1; else if (m) lv[att(s, 'styleId')] = +m[1]; else if (/^title$/i.test(nm)) lv[att(s, 'styleId')] = 1; });
    ['footnotes', 'endnotes'].forEach(function (k) { kids(T(k), k.slice(0, -1)).forEach(function (f) { fn[k[0] + att(f, 'id')] = kids(f, 't').map(function (t) { return t.textContent; }).join('').trim(); }); });
    var L = []; kids(d, 'p').forEach(function (p) {
      var st = att(kids(p, 'pStyle')[0], 'val'), ol = kids(kids(p, 'pPr')[0], 'outlineLvl')[0], h = ol && +att(ol, 'val') < 6 ? +att(ol, 'val') + 1 : lv[st] || 0, after = [], t = kids(p, 'r').map(function (r) { return [].map.call(r.childNodes, function (c) { if (c.localName === 't') return A.esc(c.textContent); if (c.localName === 'tab' || c.localName === 'br') return ' '; if (c.localName === 'footnoteReference' || c.localName === 'endnoteReference') { var x = fn[c.localName[0] + att(c, 'id')]; if (x) after.push(x); } return ''; }).join(''); }).join('').trim();
      if (t) L.push(h ? '<h' + Math.min(6, h) + '>' + t + '</h' + Math.min(6, h) + '>' : t); after.forEach(function (x) { L.push('<small class="fn">' + A.esc(x) + '</small>'); });
    }); return L;
  }
  function script(u) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = u; s.onload = res; s.onerror = function () { rej(bad('קריאת PDF פועלת רק בתוסף שבאוצריא')); }; document.head.appendChild(s); }); }
  async function pdf(buf, say) {
    if (window.AVRECH_STANDALONE || window.AVRECH_ONE) throw bad('קריאת PDF פועלת רק בתוסף ״אברך״ המלא שבאוצריא. אפשר לבחור קובץ Word'); if (!window.pdfjsLib) { await script('lib/pdf.min.js'); await script('lib/pdf.worker.min.js'); }
    var lib = window.pdfjsLib; lib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js'; var d = await lib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false, useSystemFonts: true }).promise, L = [], words = 0;
    for (var i = 1; i <= Math.min(d.numPages, 4000); i++) { if (say && i % 20 === 0) say(i, d.numPages); var pg = await d.getPage(i), c = await pg.getTextContent(), row = '', y = null; L.push('<h2>עמוד ' + i + '</h2>'); c.items.forEach(function (x) { if (x.str == null) return; var ny = Math.round(x.transform[5]); if (y != null && Math.abs(ny - y) > 3 && row.trim()) { L.push(A.esc(row.trim())); row = ''; } y = ny; row += (row && !/\s$/.test(row) && !/^\s/.test(x.str) ? ' ' : '') + x.str; }); if (row.trim()) L.push(A.esc(row.trim())); words += c.items.length; pg.cleanup(); }
    // סריקה בלי טקסט: כל עמוד הוא יחידה שווה
    if (!words) { L = []; for (i = 1; i <= d.numPages; i++) L.push('<h2>עמוד ' + i + '</h2>', '[עמוד סרוק]'); } return L;
  }
  function text(buf) { return CT.decode(buf).replace(/\r\n?/g, '\n').split('\n').map(function (l) { l = l.trim(); var m = l.match(/^(#{1,4})\s+(.+)/); return m ? '<h' + (m[1].length + 1) + '>' + A.esc(m[2]) + '</h' + (m[1].length + 1) + '>' : A.esc(l); }); }
  async function lines(f, say) { var x = (f.name.match(/\.([a-z0-9]+)$/i) || ['', ''])[1].toLowerCase(), b = await f.arrayBuffer(); if (x === 'docx') return word(b); if (x === 'pdf') return pdf(b, say); if (x === 'txt' || x === 'md') return text(b); if (x === 'doc') throw bad('זהו קובץ Word ישן. ב־Word: שמירה בשם ← docx, ובוחרים את הקובץ החדש'); throw bad('אפשר לבחור קובץ Word ‏(docx), ‏PDF או טקסט'); }
  // בחירה מהמחשב ושמירה. מחזיר 'file:<id>' או null
  async function pick() {
    var l = (await A.get('a:bf', [])) || [], f = null, r = await A.dialog('ספר מקובץ', (l.length ? '<p>קבצים שכבר נקלטו:</p>' + l.map(function (x, i) { return '<div class="ch-r"><button type="button" class="aw-hit" data-v="o' + i + '" data-i18n-skip><b>' + A.esc(x.n) + '</b></button><button type="button" class="a-x" data-v="x' + i + '" title="מחיקה" aria-label="מחיקה">' + IC('x') + '</button></div>'; }).join('') : '') + '<label class="a-btn is-pri">בחירת קובץ מהמחשב<input type="file" id="bf-f" accept=".docx,.pdf,.txt,.md" hidden></label><p class="muted">Word, ‏PDF או טקסט. ב־Word החלוקה לפי הכותרות שבמסמך, וב־PDF לפי עמודים. הקובץ נשאר במחשב, ועותק של הטקסט נשמר בתוסף.</p>', [['סגירה', '']], function (b) { b.querySelector('#bf-f').addEventListener('change', function (e) { f = e.target.files[0]; b.querySelector('.a-dlg-f [data-v]').click(); }); });
    if (/^o\d+$/.test(r.v)) return 'file:' + l[+r.v.slice(1)].id; if (/^x\d+$/.test(r.v)) { var q = l[+r.v.slice(1)], us = ((A.peek('a:conf') || {}).goals || []).some(function (g) { return g.bk && g.bk.b === 'file:' + q.id; }); if (await A.confirm('מחיקת הקובץ', 'למחוק את הטקסט של ״' + q.n + '״ מהתוסף?' + (us ? ' יש קביעות יומית שמשתמשת בו, והיא תישאר בלי הטקסט.' : ''))) { await A.del('bf:' + q.id); await A.set('a:bf', l.filter(function (x) { return x !== q; })); } return pick(); }
    if (!f) return null; var bg = document.createElement('div'); bg.className = 'a-dlg-bg'; bg.innerHTML = '<div class="a-dlg" role="status"><div class="a-dlg-b"><p>קורא את הקובץ… <span class="ltr"></span></p></div></div>'; document.body.appendChild(bg);
    try { if (f.size > 6e7) throw bad('הקובץ גדול מדי. אפשר עד 60 מגה־בייט'); var L = await lines(f, function (i, n) { bg.querySelector('.ltr').textContent = i + '/' + n; }), s = L.join('\n'); if (!s.trim()) throw bad('בקובץ אין טקסט'); if (s.length > MAX) throw bad('הטקסט ארוך מדי. מחלקים את הקובץ לשני כרכים'); var x = { id: A.uid('b'), n: f.name.replace(/\.[^.]+$/, '').slice(0, 80) }, w = await A.raw('storage.set', { key: 'bf:' + x.id, value: { n: x.n, at: Date.now(), L: L } }); if (!w.ok) throw bad('אין מקום לשמור את הספר בתוסף'); l.push(x); await A.set('a:bf', l); return 'file:' + x.id; }
    catch (e) { A.toast(e.own ? e.message : 'הקובץ לא נקרא. ייתכן שהוא פגום או נעול בסיסמה', 'error'); if (!e.own) ER.log(e); return null; } finally { bg.remove(); }
  }
  // לחלוקה (divide.js): { L, toc }
  async function read(b) { var r = await A.raw('storage.get', { key: 'bf:' + b.slice(5) }), d = r.ok && r.data; if (!d || !d.L) throw new Error('הטקסט של הקובץ אינו שמור במחשב הזה. בוחרים את הקובץ שוב'); var toc = []; d.L.forEach(function (l, i) { var m = String(l).match(/^<h([1-6])>([\s\S]*)<\/h\1>$/); if (m) toc.push({ t: m[2].replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'), i: i, l: +m[1] }); }); return { L: d.L, toc: toc }; }

  // ------------------------------------------------------------ הלימוד של היום, בתוך התוסף
  function clean(h) { var d = new DOMParser().parseFromString(String(h || ''), 'text/html'), OK = /^(?:B|STRONG|I|EM|BIG|SMALL|SUP|SUB|BR|H[1-6]|U)$/; var go = function (n) { return [].map.call(n.childNodes, function (c) { if (c.nodeType === 3) return A.esc(c.data); if (c.nodeType !== 1 || /^(?:SCRIPT|STYLE)$/.test(c.tagName)) return ''; var t = c.tagName.toLowerCase(); return OK.test(c.tagName) ? t === 'br' ? '<br>' : '<' + t + '>' + go(c) + '</' + t + '>' : go(c); }).join(''); }; return go(d.body); }
  async function show(g, k) {
    await DY.load([g]); k = k || LK.day(); var b = g.bk, a, z, t, e; if (!b) return A.toast('לקביעות הזאת לא נבחר ספר', 'error');
    if (b.sch) { e = DV.entry(g, k) || DV.next(g, k); if (!e) return A.toast('הלימוד הסתיים', ''); a = e[1]; z = e[2]; t = e[3]; k = e[0]; } else { e = DY.part(g, k); if (e.end) return A.toast('הלימוד הסתיים', ''); a = e.i; t = e.t; var i = b.u.findIndex(function (u) { return u[1] === a; }); z = (b.u[i + Math.max(1, Math.ceil(b.n))] || [0, 1e9])[1]; }
    var B; try { B = await DV.open(b.b); } catch (x) { return A.toast(x.message, 'error'); } var S = b.sch ? DV.skips(B, b.op || {}) : {}, H = ''; z = Math.min(z, B.L.length); for (var n = a; n < z && H.length < 4e5; n++) if (!S[n] && String(B.L[n]).trim()) { var m = String(B.L[n]).match(/^\s*<h([1-6])/i); H += m ? '<h4>' + clean(B.L[n]).replace(/<\/?h\d>/g, '') + '</h4>' : '<p>' + clean(B.L[n]) + '</p>'; }
    var on = !!(SD.day(k).g || {})[g.id], r = await A.dialog(name(b.b) + ': ' + t, '<p class="muted">' + A.esc(A.dayTitle(k)) + '</p><div class="bf-t selectable" tabindex="0" data-i18n-skip>' + H + '</div>', [['סגירה', '']].concat(is(b.b) ? [] : [['פתיחה באוצריא', 'open']], on ? [] : [['למדתי', 'ok']])); if (r.v === 'open') return BK.open({ b: b.b, i: a }); if (r.v === 'ok') { await SD.load([k]); await SD.edit(k, function (o) { o.g = o.g || {}; o.g[g.id] = 1; }); A.refresh(); }
  }
  return { is: is, name: name, pick: pick, read: read, show: show, lines: lines, clean: clean };
})();
