/* אברך — מראי מקומות לחיצים: זיהוי בזמן הכתיבה (library.resolveRef), בחירה כשיש כמה אפשרויות, הצגת הקטע ופתיחה במקום.
   הפניה = { b: ספר, r: המקום בכתב, i: אינדקס, x: כמה מילים מהקטע, t: כפי שנכתב, m: הדיבור המתחיל }.
   התוסף אינו ממציא מקור: מה שאוצריא לא מצאה נשאר טקסט רגיל. */
'use strict';

var RF = (function () {
  var Q = '["״׳\'’”]', MS = { 'ברכות': 1, 'שבת': 1, 'עירובין': 'ערובין', 'פסחים': 1, 'שקלים': 1, 'יומא': 1, 'סוכה': 1, 'ביצה': 1, 'ראש השנה': 'ר"ה', 'תענית': 1, 'מגילה': 1, 'מועד קטן': 'מו"ק', 'חגיגה': 1, 'יבמות': 1, 'כתובות': "כתו'", 'נדרים': 1, 'נזיר': 1, 'סוטה': 1, 'גיטין': 1, 'קידושין': 'קדושין', 'בבא קמא': 'ב"ק', 'בבא מציעא': 'ב"מ', 'בבא בתרא': 'ב"ב', 'סנהדרין': 1, 'מכות': 1, 'שבועות': 1, 'עבודה זרה': 'ע"ז', 'הוריות': 1, 'זבחים': 1, 'מנחות': 1, 'חולין': 1, 'בכורות': 1, 'ערכין': 1, 'תמורה': 1, 'כריתות': 1, 'מעילה': 1, 'נידה': 'נדה' };
  var CM = { "תוס'": 'תוספות', 'תוספות': 1, 'רש"י': 1, 'רשב"א': 1, 'ריטב"א': 1, 'רמב"ן': 1, 'רא"ש': 1, 'ר"ן': 1, 'מהרש"א': 1, 'מהרש"ל': 1, 'מהר"ם': 1, 'רשב"ם': 1, 'מאירי': 1, 'פני יהושע': 1, 'ירושלמי': 'תלמוד ירושלמי' };
  var TN = ['בראשית', 'שמות', 'ויקרא', 'במדבר', 'דברים', 'יהושע', 'שופטים', 'שמואל א', 'שמואל ב', 'מלכים א', 'מלכים ב', 'ישעיהו', 'ישעיה', 'ירמיהו', 'ירמיה', 'יחזקאל', 'הושע', 'יואל', 'עמוס', 'מיכה', 'זכריה', 'מלאכי', 'תהילים', 'תהלים', 'משלי', 'איוב', 'שיר השירים', 'רות', 'איכה', 'קהלת', 'אסתר', 'דניאל', 'עזרא', 'נחמיה', 'דברי הימים א', 'דברי הימים ב'];
  var SA = { 'שו"ע': 'שולחן ערוך', 'שולחן ערוך': 1, 'טור': 1, 'מ"ב': 'משנה ברורה', 'משנה ברורה': 1, 'מג"א': 'מגן אברהם', 'ט"ז': 'טורי זהב', 'ש"ך': 'שפתי כהן' }, SC = { 'או"ח': 'אורח חיים', 'אורח חיים': 1, 'יו"ד': 'יורה דעה', 'יורה דעה': 1, 'אה"ע': 'אבן העזר', 'אבה"ע': 'אבן העזר', 'אבן העזר': 1, 'חו"מ': 'חושן משפט', 'חושן משפט': 1 };
  function names(o) { var m = {}; Object.keys(o).forEach(function (k) { if (typeof o[k] === 'string') { m[flat(o[k])] = m[flat(o[k])] || o[k]; } m[flat(k)] = o === MS ? k : typeof o[k] === 'string' ? o[k] : k; }); if (o === MS) Object.keys(o).forEach(function (k) { if (typeof o[k] === 'string') m[flat(o[k])] = k; }); return m; }
  function flat(s) { return String(s).replace(new RegExp(Q, 'g'), '').replace(/\s+/g, ' ').trim(); }
  // כל גרש או גרשיים בשם מתקבל בכל צורה שבה כותבים אותו
  function alt(l) { return '(?:' + l.slice().sort(function (a, b) { return b.length - a.length; }).map(function (w) { return w.replace(/"/g, '(?:["״”]|\'\'|׳׳)').replace(/'/g, "['׳’]").replace(/ /g, '\\s+'); }).join('|') + ')'; }
  function both(o) { var l = []; Object.keys(o).forEach(function (k) { l.push(k); if (o === MS && typeof o[k] === 'string') l.push(o[k]); }); return l; }
  var N = '([א-ת](?:[א-ת"״\'׳’”]{0,5}[א-ת׳\'’])?)', E = '(?![א-תa-z0-9"״])', S = '(?<=^|[\\s([{,.:;\\-–—"״])([ומשהבכלד]{0,2})', DH = '(?:\\s+ד(?:["״”])ה\\s+([א-ת"״׳\']+))?';
  var AM = '(?:\\s*,?\\s*(?:ע(?:["״”])|עמוד\\s+)([אב])' + "['׳]?" + E + '|([.:])(?=[\\s,;)\\]]|$)|)';
  var R = [
    ['r', new RegExp(S + '(רמב(?:["״”])ם\\s+(?:הל[\'׳’]|הלכות)\\s+([א-ת]+(?:\\s+[א-ת]+){0,2}?)\\s+(?:פרק\\s+|פ["״”]?)' + N + '(?:\\s*,?\\s*(?:הלכה\\s+|ה(?:["״”])|ה[\'׳’]\\s*)' + N + ')?)' + E, 'g')],
    ['s', new RegExp(S + '((' + alt(Object.keys(SA)) + ')\\s+(' + alt(Object.keys(SC)) + ')\\s+(?:סימן\\s+|סי[\'׳’]\\s*)?' + N + '(?:\\s*,?\\s*(?:סעיף\\s+|סע[\'׳’]\\s*|ס["״”]?(?=[א-ת]["״”׳\']))' + N + ')?)' + E, 'g')],
    ['t', new RegExp(S + '((' + alt(TN) + ')\\s+(?:פרק\\s+|פ(?=["״”]))?["״”]?' + N + '\\s*[,:]?\\s+(?:פסוק\\s+|פס[\'׳’]\\s*)?' + N + ')' + E, 'g')],
    ['g', new RegExp(S + '((?:(' + alt(Object.keys(CM)) + ')\\s+(?:על\\s+)?)?(?:מסכת\\s+)?(' + alt(both(MS)) + ')\\s+(?:דף\\s+)?' + N + AM + ')' + DH, 'g')]
  ];
  var MSN = names(MS), CMN = names(CM), SAN = names(SA), SCN = names(SC), VAL = { 'א': 1, 'ב': 2, 'ג': 3, 'ד': 4, 'ה': 5, 'ו': 6, 'ז': 7, 'ח': 8, 'ט': 9, 'י': 10, 'כ': 20, 'ל': 30, 'מ': 40, 'נ': 50, 'ס': 60, 'ע': 70, 'פ': 80, 'צ': 90, 'ק': 100, 'ר': 200, 'ש': 300, 'ת': 400 };
  // מספר באותיות: מהגדולה לקטנה בלבד (״כל״ ו״שם״ אינם מספר). 0 = לא מספר
  function gem(s) { s = flat(s); var v = 0, last = 1e3; if (!s || s.length > 5) return 0; if (s === 'רעב') s = 'ערב'; for (var i = 0; i < s.length; i++) { var x = VAL[s[i]]; if (!x || x > last && !(s === 'ערב') || x === last && x !== 400) return 0; last = x; v += x; } return v; }
  // המקומות שבטקסט: [{ t: הטקסט שיהפוך לקישור, at, q: [ניסוחים לחיפוש], w: מילים שחייבות להיות בשם הספר, m }]
  function scan(tx) {
    var o = []; tx = String(tx || '');
    R.forEach(function (r) { r[1].lastIndex = 0; var m; while ((m = r[1].exec(tx))) {
      var at = m.index + m[1].length, t = m[2], h = null;
      if (r[0] === 'g') { var n = gem(m[5]); if (!n || n < 2 || n > 176) { r[1].lastIndex = at + 1; continue; } var ms = MSN[flat(m[4])], c = m[3] ? CMN[flat(m[3])] : '', am = m[6] || (m[7] === '.' ? 'א' : m[7] === ':' ? 'ב' : ''), d = flat(m[5]); if (c && !am && /\s$/.test(t)) t = t.trim(); h = { q: c ? [c + ' על ' + ms + ' ' + d + (am ? ' ' + am : ''), c + ' ' + ms + ' ' + d + (am ? ' ' + am : '')] : [ms + ' ' + d + (am ? ' ' + am : ''), ms + ' דף ' + d + (am ? ' עמוד ' + am : '')], w: [ms].concat(c ? [c] : []), only: !c }; if (m[8]) { t = tx.slice(at, m.index + m[0].length); h.m = m[8]; } else if (!am && !/דף/.test(t) && /^\s*,?\s*[המ]["״”]/.test(tx.slice(m.index + m[0].length))) { r[1].lastIndex = at + 1; continue; } }
      else if (r[0] === 'r') { if (!gem(m[4])) { r[1].lastIndex = at + 1; continue; } h = { q: ['הלכות ' + m[3] + ' פרק ' + flat(m[4]) + (m[5] && gem(m[5]) ? ' הלכה ' + flat(m[5]) : ''), 'רמב"ם הלכות ' + m[3] + ' ' + flat(m[4]) + (m[5] && gem(m[5]) ? ' ' + flat(m[5]) : '')], w: m[3].split(/\s+/).slice(0, 1) }; }
      else if (r[0] === 's') { if (!gem(m[5])) { r[1].lastIndex = at + 1; continue; } var sb = SAN[flat(m[3])], sc = SCN[flat(m[4])]; h = { q: [sb + ' ' + sc + ' סימן ' + flat(m[5]) + (m[6] && gem(m[6]) ? ' סעיף ' + flat(m[6]) : ''), sb + ' ' + sc + ' ' + flat(m[5])], w: [sb.split(' ')[0]] }; }
      else { if (!gem(m[4]) || !gem(m[5]) || gem(m[5]) > 176) { r[1].lastIndex = at + 1; continue; } h = { q: [flat(m[3]) + ' ' + flat(m[4]) + ' ' + flat(m[5]), flat(m[3]) + ' פרק ' + flat(m[4]) + ' פסוק ' + flat(m[5])], w: [flat(m[3])], only: true }; }
      h.t = t.replace(/[\s,]+$/, ''); h.at = at; if (!o.some(function (x) { return at < x.at + x.t.length && x.at < at + h.t.length; })) o.push(h); r[1].lastIndex = Math.max(at + h.t.length, m.index + 1);
    } });
    return o.sort(function (a, b) { return a.at - b.at; });
  }

  // ------------------------------------------------------------ פתרון מול הספרייה של אוצריא
  var memo = {};
  function hitOf(x) { return { b: x.title || x.bookId, r: String(x.reference || ''), i: x.index || 0 }; }
  async function ask(q) { var r = await A.raw('library.resolveRef', { ref: q, limit: 12 }); if (!r.ok) throw new Error('resolve'); return (Array.isArray(r.data) ? r.data : []).filter(function (x) { return x && (x.title || x.bookId) && !x.isPdf; }).map(hitOf); }
  // { hits: [הפניות] }. אחת = קישור; כמה = המשתמש בוחר; ריק = נשאר טקסט
  async function resolve(h) {
    var k = h.q.join('|'); if (memo[k]) return memo[k]; var l = []; for (var i = 0; i < h.q.length && !l.length; i++) l = (await ask(h.q[i])).filter(function (x) { var n = MX.norm(x.b); return h.w.every(function (w) { return n.indexOf(MX.norm(w)) >= 0; }); });
    var ex = h.only ? l.filter(function (x) { return MX.norm(x.b) === MX.norm(h.w[0]); }) : []; if (ex.length) l = ex; var seen = {}; l = l.filter(function (x) { if (seen[x.b]) return false; seen[x.b] = 1; return true; });
    return (memo[k] = { hits: l.slice(0, 8) });
  }
  function clean(h) { var d = document.createElement('template'); d.innerHTML = String(h || '').replace(/<(?:script|style)[\s\S]*?<\/(?:script|style)>/gi, '').replace(/<[^>]*>/g, ' '); return d.content.textContent.replace(/\s+/g, ' ').trim(); }
  function place(r) { var b = String(r.b || ''), s = String(r.r || ''); return s.indexOf(b) === 0 ? s.slice(b.length).replace(/^[\s,]+/, '') : s; }
  // כמה מילים מהקטע. רק אם אוצריא באמת הגיעה למקום: כשהמקום לא נמצא היא מחזירה את תחילת הספר
  async function snip(r) { var p = place(r); if (!p) return ''; var x = await A.raw('library.getBookContent', { bookId: r.b, section: p, limit: 700 }), t = x.ok ? clean(typeof x.data === 'string' ? x.data : x.data && (x.data.content || x.data.text)) : '', n = MX.norm(p); if (!t || MX.norm(t).indexOf(n) !== 0) return ''; var i = 0, c = 0; while (i < t.length && c < n.replace(/ /g, '').length) { if (MX.norm(t[i])) c++; i++; } return t.slice(i).replace(/^[\s.:,׳״'"]+/, '').slice(0, 240).replace(/\s\S*$/, ''); }
  async function full(h, hit) { var r = { b: hit.b, r: hit.r, i: hit.i, t: h.t }; if (h.m) r.m = h.m; var x = await snip(r); if (x) r.x = x; return r; }
  // כל הטקסט: { refs: [נפתרו], ask: [{ t, h, hits }] }. old: מה שכבר נפתר או נבחר
  async function run(tx, old) {
    var o = { refs: [], ask: [] }, L = scan(tx), done = {}; if (!FL.can()) { o.refs = (old || []).slice(); return o; }
    for (var i = 0; i < L.length && o.refs.length < 40; i++) { var h = L[i]; if (done[h.t]) continue; done[h.t] = 1; var had = (old || []).filter(function (r) { return r.t === h.t; })[0]; if (had) { o.refs.push(had); continue; } var z; try { z = await resolve(h); } catch (e) { break; } if (z.hits.length === 1) o.refs.push(await full(h, z.hits[0])); else if (z.hits.length) o.ask.push({ t: h.t, h: h, hits: z.hits }); }
    (old || []).forEach(function (r) { if (o.refs.indexOf(r) < 0 && (!r.t || tx.indexOf(r.t) >= 0)) o.refs.push(r); }); return o;
  }
  async function choose(a) { var r = await A.dialog('לאיזה מקום הכוונה?', '<p class="muted" data-i18n-skip>' + A.esc(a.t) + '</p>' + a.hits.map(function (x, i) { return '<button type="button" class="aw-hit" data-v="b' + i + '" data-i18n-skip><b>' + A.esc(BK.name(x)) + '</b></button>'; }).join(''), [['להשאיר כטקסט', '']]); return /^b\d+$/.test(r.v) ? full(a.h, a.hits[+r.v.slice(1)]) : null; }
  // טקסט שהמשתמש סימן, גם בצורה שלא מזוהה לבד
  async function manual(t) { t = CD.str(t, 120).trim(); if (t.length < 3) return A.toast('מסמנים בטקסט את המקור, ולוחצים שוב', ''), null; var l; try { l = await ask(t); } catch (e) { return A.toast('זיהוי מקורות פועל רק בתוך אוצריא', 'error'), null; } if (!l.length) return A.toast('לא נמצא מקור כזה בספרייה: ' + t, 'error'), null; return choose({ t: t, h: { t: t }, hits: l.slice(0, 10) }); }

  // ------------------------------------------------------------ תצוגה ופתיחה. RG: ההפניות שמוצגות עכשיו, לפי מספר
  var RG = [];
  function reg(r) { RG.push(r); if (RG.length > 4000) RG.splice(0, 2000, null); return RG.length - 1; }
  function chip(r, cut) { return '<button type="button" class="rf" data-rf="' + reg(r) + '" data-i18n-skip title="' + A.esc(r.x || '') + '">' + IC('daily') + '<span>' + A.esc(cut || BK.name(r)) + '</span></button>'; }
  // הטקסט עם קישורים במקום המקורות. הכול עובר esc: אין דרך להכניס קוד
  function html(tx, refs) {
    tx = String(tx || ''); var L = (refs || []).filter(function (r) { return r.t; }).sort(function (a, b) { return b.t.length - a.t.length; }), o = '', i = 0;
    while (i < tx.length) { var best = -1, br = null; L.forEach(function (r) { var p = tx.indexOf(r.t, i); if (p >= 0 && (best < 0 || p < best)) { best = p; br = r; } }); if (!br) break; o += A.esc(tx.slice(i, best)) + '<button type="button" class="rf-t" data-rf="' + reg(br) + '" title="' + A.esc(BK.name(br) + (br.x ? '\n' + br.x : '')) + '">' + A.esc(br.t) + '</button>'; i = best + br.t.length; }
    return o + A.esc(tx.slice(i));
  }
  async function open(r) {
    if (!FL.can()) return A.toast('פתיחת ספר אפשרית רק בתוך אוצריא', 'error');
    var i = r.i || 0, b = r.b, f = await A.raw('library.findBooks', { query: r.b, limit: 20 }), l = f.ok && Array.isArray(f.data) ? f.data : null, own = l && l.filter(function (x) { return MX.norm(x.title || x.bookId) === MX.norm(r.b); })[0];
    if (l && !own) { var z = await A.dialog('הספר אינו בספרייה שלך', '<p>הספר <b data-i18n-skip>' + A.esc(r.b) + '</b> לא נמצא באוצריא שבמחשב הזה.</p>' + (r.x ? '<p class="muted">הקטע שנשלח:</p><blockquote class="rf-q selectable" data-i18n-skip>' + A.esc(r.x) + '</blockquote>' : ''), [['סגירה', '']].concat(r.x ? [['חיפוש המילים בכל הספרים', 's']] : [])); if (z.v === 's') await A.raw('reader.openSearchTab', { query: r.x.split(' ').slice(0, 6).join(' '), autoSearch: true }); return; }
    if (own) b = own.bookId || own.title;
    // בספרייה בגרסה אחרת האינדקס זז, ולכן הולכים קודם לפי המקום בכתב, ורק אחריו לפי המספר
    var p = place(r); if (p) try { var h = (await ask(r.b + ' ' + p)).filter(function (x) { return MX.norm(x.b) === MX.norm(r.b); }), e = h.filter(function (x) { return MX.norm(place(x)) === MX.norm(p); })[0]; if (e) i = e.i; else if (r.r) { var q = await A.raw('reader.openBookAtRef', { bookId: b, ref: p, index: i, highlight: true }); if (q.ok && q.data !== false) return; } } catch (x) {}
    var a = { bookId: b, index: i, navigateToPositionIfReused: true }; if (r.m) a.markText = r.m; var g = await A.raw('reader.openBook', a); if (!g.ok || g.data === false) A.toast('אוצריא לא פתחה את הספר ״' + b + '״', 'error');
  }
  // לחיצה על קישור, בכל מקום בעמוד. עם Ctrl או כשהמצביע אינו מרחף (מגע): הקטע מוצג קודם
  function click(e) { var b = e.target.closest('[data-rf]'); if (!b) return false; var r = RG[+b.dataset.rf]; if (r) ((A.peek('a:conf') || {}).rfOpen === 'otz' ? open(r) : beside(r)).catch(ER.log); return true; }
  // תצוגה מקדימה בצד, בלי לצאת מהחידוש
  async function beside(r) {
    if (!FL.can()) return open(r); var t = '', p = place(r); if (p) { var x = await A.raw('library.getBookContent', { bookId: r.b, section: p, limit: 4000 }), h = x.ok ? (typeof x.data === 'string' ? x.data : x.data && (x.data.content || x.data.text) || '') : ''; if (h && MX.norm(clean(h)).indexOf(MX.norm(p)) === 0) t = BF.clean(h).replace(/\n/g, '<br>'); }
    if (!t && !r.x) return open(r); var z = await A.dialog(BK.name(r), '<div class="bf-t selectable" tabindex="0" data-i18n-skip>' + (t || A.esc(r.x)) + '</div><label class="sd-inl"><input type="checkbox" class="sw" id="rf-o"> מעכשיו לפתוח מקורות ישר באוצריא</label>', [['סגירה', ''], ['פתיחה באוצריא', 'open']], null, true);
    if (z.box.querySelector('#rf-o').checked) { var c = await A.get('a:conf', {}); c.rfOpen = 'otz'; await A.set('a:conf', c); } if (z.v === 'open') return open(r);
  }
  async function here() { var c = await BK.current(); if (!c) return A.toast('לא נמצא ספר פתוח בקורא של אוצריא', 'error'), null; c = { b: c.b, r: String(c.r || '').replace(/<[^>]+>/g, ''), i: c.i }; var x = await snip(c); if (x) c.x = x; return c; }
  return { scan: scan, resolve: resolve, run: run, choose: choose, manual: manual, html: html, chip: chip, open: open, click: click, here: here, snip: snip, gem: gem };
})();
