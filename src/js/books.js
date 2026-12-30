/* אברך — ספרים מאוצריא: בחירת ספר ומקום, פתיחה בקורא, העתקת קטע, ופתיחה ב״וורד לאוצריא״.
   הפניה (ref) = { b: מזהה הספר, r: המקום בכתב, i: אינדקס הקטע }  או { f: { token, name } } לקובץ מהמחשב. */
'use strict';

var BK = (function () {
  var WORD = 'com.otzaria_word_editor.superdoc', WORD_STORE = 'https://otzaria.org/plugins';
  function name(x) { return !x ? '' : x.f ? x.f.name : x.r ? (x.r.indexOf(x.b) === 0 ? x.r : x.b + ', ' + x.r) : x.b || ''; }
  function plain(h) { var d = document.createElement('div'); d.innerHTML = String(h || '').replace(/<(?:script|style)[\s\S]*?<\/(?:script|style)>/gi, '').replace(/<br\s*\/?>|<\/(?:p|div|h\d)>/gi, '\n'); return d.textContent.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim(); }
  // הספר שפתוח עכשיו בקורא, או null
  async function current() { if (!FL.can()) return null; var r = await A.raw('reader.getCurrentRef'), d = r.ok && r.data; return d && (d.currentBookId || d.currentBook) ? { b: d.currentBookId || d.currentBook, r: d.currentRef || '', i: d.currentIndex || 0 } : null; }
  // הטקסט שמסומן עכשיו בקורא: { text, ref } או null
  async function selection() { if (!FL.can()) return null; var r = await A.raw('reader.getSelection'), d = r.ok && r.data; return d && d.text ? { text: plain(d.renderedSelectedText || d.text), ref: { b: d.currentBookId || d.bookId || d.currentBook, r: d.currentRef || '', i: d.currentIndex || 0 } } : null; }
  async function open(x) {
    if (!x) return; if (x.f) return FL.openFile(x.f.token, x.f.name);
    if (!FL.can()) return A.toast('פתיחת ספר אפשרית רק בתוך אוצריא', 'error');
    var r = await A.raw('reader.openBook', { bookId: x.b, index: x.i || 0, navigateToPositionIfReused: true }); if (!r.ok || r.data === false) A.toast('אוצריא לא פתחה את הספר ״' + x.b + '״', 'error');
  }
  // בחירת ספר, ואחריו מקום בתוכו. מחזיר הפניה או null
  async function pick(whole) {
    if (!FL.can()) { A.toast('בחירת ספר אפשרית רק בתוך אוצריא', 'error'); return null; }
    var cur = await current(), r = await A.dialog('בחירת ספר מאוצריא', (cur ? '<button type="button" class="aw-hit" data-v="@cur"><b>הספר שפתוח עכשיו: ' + A.esc(name(cur)) + '</b></button>' : '') + '<input type="search" id="bk-q" class="q-in" placeholder="שם הספר, למשל: בבא קמא" autocomplete="off"><div id="bk-r" class="aw-res"></div>', [['ביטול', '']], function (box) {
      var q = box.querySelector('#bk-q'), out = box.querySelector('#bk-r'), tm, n = 0; q.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(async function () { var v = q.value.trim(), my = ++n; if (v.length < 2) return; var x = await A.raw('library.findBooks', { query: v, limit: 20 }); if (my !== n) return;
        out.innerHTML = !x.ok ? '<p class="muted">אוצריא לא אפשרה לקרוא את רשימת הספרים. אפשר לאשר את ההרשאה בהגדרות התוסף.</p>' : (x.data || []).map(function (b) { return '<button type="button" class="aw-hit" data-v="' + A.esc(b.bookId || b.title) + '"><b>' + A.esc(b.title) + '</b></button>'; }).join('') || '<p class="muted">לא נמצא ספר בשם הזה.</p>'; }, 250); }); });
    if (!r.v) return null; if (r.v === '@cur') return cur;
    var t = await A.raw('library.getBookToc', { bookId: r.v }), l = t.ok && Array.isArray(t.data) ? t.data.map(function (x) { return [plain(x.text), x.index, x.level || 1]; }).filter(function (x) { return x[0]; }) : [], o = { b: r.v, r: '', i: 0 }; if (whole || l.length < 2) return o;
    var z = await A.dialog(r.v, '<div class="a-form"><label>המקום בספר <input type="search" id="bk-f" placeholder="סינון, למשל: דף ב" autocomplete="off"></label><select id="bk-s" size="9" class="bk-s"></select></div>', [['כל הספר', 'all'], ['בחירה', 'ok']], function (box) {
      var s = box.querySelector('#bk-s'), f = box.querySelector('#bk-f'), draw = function () { var w = f.value.trim(); s.innerHTML = l.map(function (x, i) { return [x, i]; }).filter(function (x) { return !w || x[0][0].indexOf(w) >= 0; }).slice(0, 1500).map(function (x) { return '<option value="' + x[1] + '">' + '\u00a0\u00a0'.repeat(Math.max(0, x[0][2] - 1)) + A.esc(x[0][0]) + '</option>'; }).join(''); if (s.options[0]) s.selectedIndex = 0; }; f.addEventListener('input', draw); draw(); });
    if (!z.v) return null; if (z.v === 'ok') { var x = l[+z.box.querySelector('#bk-s').value]; if (x) { o.r = x[0]; o.i = x[1]; } } return o;
  }
  // חלונית עם הטקסט של המקום: מסמנים קטע ומעתיקים, או מוסיפים לסיכום. מחזיר את הטקסט להוספה, או ''
  async function read(x, canAdd) {
    if (!FL.can()) { A.toast('קריאה מהספר אפשרית רק בתוך אוצריא', 'error'); return ''; }
    var at = 0, step = 3000, got = ''; if (x.r) { var s0 = await A.raw('library.getBookContent', { bookId: x.b, section: x.r, limit: step }); if (s0.ok && s0.data) { got = plain(typeof s0.data === 'string' ? s0.data : s0.data.content || s0.data.text); at = -1; } }
    if (!got) { var s1 = await A.raw('library.getBookContent', { bookId: x.b, offset: 0, limit: step }); if (s1.ok && s1.data) { got = plain(typeof s1.data === 'string' ? s1.data : s1.data.content || s1.data.text); at = 0; } }
    if (!got) { A.toast('אוצריא לא החזירה את הטקסט. אפשר לפתוח את הספר, לסמן קטע, ולחזור ל״מה שסימנתי באוצריא״', 'error'); return ''; }
    var pick0 = '', r = await A.dialog(name(x), '<p class="muted">מסמנים את הקטע הרצוי. בלי סימון, הפעולה חלה על כל הטקסט שמוצג.' + (x.r && at === 0 ? ' המקום המדויק לא נמצא, ולכן מוצגת תחילת הספר.' : '') + '</p><div class="bk-t selectable" id="bk-t" tabindex="0">' + A.esc(got) + '</div>', [['סגירה', ''], ['פתיחה באוצריא', 'open'], ['העתקה', 'copy']].concat(canAdd ? [['הוספה לסיכום', 'add']] : []), function (box) { document.addEventListener('selectionchange', function f() { if (!box.isConnected) return document.removeEventListener('selectionchange', f); var s = getSelection(); if (s && s.rangeCount && box.querySelector('#bk-t').contains(s.anchorNode)) pick0 = String(s).trim(); }); });
    var tx = pick0 || got; if (r.v === 'open') { await open(x); return ''; } if (r.v === 'copy') { A.toast((await A.copy(tx + '\n(' + name(x) + ')')) ? 'הועתק, עם המקור' : 'ההעתקה לא הצליחה', 'ok'); return ''; } return r.v === 'add' ? tx : '';
  }
  // שליחת מסמך ל״וורד לאוצריא״. אם התוסף אינו מותקן — המסמך יורד כקובץ
  async function word(fname, blob) {
    var fall = function (t) { EX.save(fname, blob); A.toast(t, ''); }; if (!FL.can()) return fall('המסמך ירד לתיקיית ההורדות');
    var url = await new Promise(function (res) { var f = new FileReader(); f.onload = function () { res(String(f.result)); }; f.onerror = function () { res(''); }; f.readAsDataURL(blob); });
    var r = url ? await A.raw('plugin.openOther', { pluginId: WORD, param: { name: fname, dataUrl: url } }) : { ok: false }; if (!r.ok || r.data === false) fall('״וורד לאוצריא״ אינו מותקן או לא נפתח. המסמך ירד לתיקיית ההורדות');
  }
  async function openWord() { var r = await A.raw('plugin.openOther', { pluginId: WORD }); if (!r.ok || r.data === false) A.openUrl(WORD_STORE); }
  return { openWord: openWord, name: name, current: current, selection: selection, open: open, pick: pick, read: read, word: word, WORD_STORE: WORD_STORE };
})();
