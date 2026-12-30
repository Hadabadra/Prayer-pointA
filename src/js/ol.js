/* אברך — עמוד ״מקבלי עול תורה״: טבלת החודש לפי כללי החבורה, הורדת האקסל, הכללים, דיווח ומייל. הדף החודשי שלה הוא הקובע. */
'use strict';

var OL = (function () {
  var MAIL = 'a0527135590@gmail.com', REPORT = 'https://www.matara.pro/nedarimplus/online/?mosad=7006676', anchor = null;
  function conf() { return A.peek('a:conf') || {}; }
  function cfg() { var c = conf(), o = c.ol || {}; return { q: o.q || (c.yt === 'h10' ? 10 : 9), on: !!o.on, rem: o.rem !== false, sent: o.sent || {} }; }
  async function save(p) { var c = await A.get('a:conf', {}); c.ol = Object.assign({}, c.ol, p); await A.set('a:conf', c); }
  function h2(x) { return A.dur(x * 60); }
  function td(v) { if (v == null || v === '') return ''; if (typeof v !== 'object') return A.esc(v); if (v.blank) return ''; if (v.d != null) return A.dur(v.d); if (v.i) return v.x === '' ? '' : String(v.x); if (v.x != null) return v.x === '' ? '' : h2(v.x); return A.esc(v.v || ''); }
  // תאי השעות והמוסר נערכים במקום, עד היום
  function cellHtml(k, v, c) {
    if (k && k < SD.start('ol')) return '<td class="is-off">' + (c < 2 ? td(v) : '') + '</td>';
    if (k && k <= A.today() && c > 1 && c < 8) { var m = (SD.day(k).ol || {})[c - 2]; return '<td class="' + (m != null ? 'is-m' : '') + '"><input type="text" class="ol-i" data-k="' + k + '" data-c="' + (c - 2) + '" value="' + (m === 0 ? '0:00' : td(v)) + '" autocomplete="off" aria-label="' + A.esc(A.dayTitle(k)) + '"' + (m != null ? ' title="נכתב בטבלה. מוחקים את התוכן כדי לחזור לחישוב מהסדרים"' : '') + '></td>'; }
    if (k && k <= A.today() && c === 9) return '<td><input type="checkbox" class="ol-mu" data-k="' + k + '"' + (v ? ' checked' : '') + ' aria-label="מוסר"></td>';
    return '<td>' + (c === 10 && typeof v === 'number' ? h2(v) : td(v)) + '</td>';
  }
  function sheetHtml(s) {
    var r = s.rows.slice(3), n = r.findIndex(function (x) { return !x.length; }); if (n >= 0) r = r.slice(0, n);
    return '<div class="a-tablewrap"><table class="a-table ol-t"><thead><tr>' + s.rows[2].map(function (x) { return '<th>' + A.esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + r.map(function (x, i) { var sum = s.heads.indexOf(i + 3) >= 0, m = x[0] === 'מצב החודש'; return '<tr class="' + (sum ? 'is-sum' : '') + '">' + (m ? '<td>' + A.esc(x[0]) + '</td><td colspan="11">' + td(x[1]) + '</td>' : x.map(function (v, c) { return cellHtml(x.k, v, c); }).join('')) + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  // בתקופות שיש להן סך שעות כולל (תשרי, ניסן, מח׳ באב) אין מכסה יומית ושבועית
  // המכסה של השבוע, בלי הימים שלפני תאריך ההתחלה
  function weekNeed(t) { var a = A.add(t, -A.wd(t)), n = cfg().q * 360; return a >= SD.start('ol') ? n : A.range(a, A.add(a, 6)).reduce(function (x, k) { return x + quota(k); }, 0); }
  function total(k) { var s = EX.hSpec(k); return s.total && A.hebParts(k).d >= (s.from || 1) ? s.total[cfg().q === 9 ? 0 : 1] : 0; }
  function quota(k) { if (k < SD.start('ol')) return 0; var q = cfg().q * 60; return A.wd(k) > 4 || EX.hSpec(k).half === A.hebParts(k).d ? q / 2 : q; }
  // היעד היומי לפי המכסה. בתקופה שיש לה רק סך שעות כולל — החלק היחסי של היום
  function dayNeed(k) { var T = total(k); if (!T) return quota(k); var ks = A.month(k).keys, f = EX.hSpec(k).from || 1; return Math.round(T * 60 / ks.filter(function (x) { return A.hebParts(x).d >= f; }).length); }
  async function nums() {
    var t = A.today(), wk = A.range(A.add(t, -A.wd(t)), t), mk = A.month(t).keys.filter(function (k) { return k <= t; }), sum = function (l) { return l.reduce(function (a, k) { return a + EX.hOl(k); }, 0); };
    await PL.loadAll(wk.concat(mk)); return { day: EX.hOl(t), week: sum(wk), month: sum(mk), need: weekNeed(t), dq: quota(t), total: total(t) * 60 };
  }
  // הכרטיס של החבורה בעמוד הבית
  async function homeCard() {
    if (A.hidden('ol')) return ''; var n = await nums(), o = cfg(), bar = function (l, v, of) { return '<div class="ol-b"><span>' + l + '</span>' + (of ? '<span class="sd-goal-bar"><i style="width:' + Math.min(100, Math.round(100 * v / of)) + '%"></i></span>' : '<span></span>') + '<b>' + A.dur(v) + (of ? ' <small>מתוך ' + A.dur(of) + '</small>' : '') + '</b></div>'; };
    return '<section class="a-card ol-home" id="hm-ol"><div class="ol-hh"><b>מקבלי עול תורה</b><span class="a-seg"><button type="button" data-olq="9" class="' + (o.on && o.q === 9 ? 'is-on' : '') + '">ט׳ שעות</button><button type="button" data-olq="10" class="' + (o.on && o.q === 10 ? 'is-on' : '') + '">י׳ שעות</button></span></div>' +
      (o.on ? bar('היום', n.day, n.total ? 0 : n.dq) + (n.total ? bar('התקופה', n.month, n.total) : bar('השבוע', n.week, n.need) + bar('החודש', n.month, 0)) : '<p class="muted">לומדים בחבורה? בוחרים מסלול, והשעות של היום ושל השבוע יופיעו כאן מול המכסה.</p>') +
      '<p class="ol-hb"><button type="button" class="a-btn is-s is-pri" data-hg="ol">טבלת החודש והאקסל</button> <button type="button" class="a-btn is-s" data-hg="ol" data-hf="#ol-rep">דיווח</button>' + (o.on ? '' : ' <button type="button" class="a-link" data-olq="0">איני בחבורה, להסתיר</button>') + '<span class="muted ol-un">לחברי חבורת מקבלי עול תורה</span></p></section>';
  }
  async function homeClick(e) {
    var b = e.target.closest('[data-olq]'); if (!b) return false; var q = +b.dataset.olq;
    if (q) await save({ q: q, on: true }); else { await hide(true); A.toast('העמוד הוסתר. אפשר להחזיר אותו בהגדרות, ״העמודים בתפריט״', 'ok'); }
    await A.refresh(); return true;
  }
  async function hide(off) { var c = await A.get('a:conf', {}); c.pg = c.pg || {}; c.pg.ol = Object.assign({}, c.pg.ol); if (off) c.pg.ol.off = true; else delete c.pg.ol.off; await A.set('a:conf', c); AW.applyNav(); }
  function sent(k) { return !!cfg().sent[A.month(k).keys[0]]; }
  // א׳–ה׳ בחודש: עוד לא דווח על החודש שעבר
  function due() { var t = A.today(), d = A.hebParts(t).d, p = A.month(t).prev; return !cfg().on || A.hidden('ol') || d > 5 || sent(p) || A.add(A.month(t).keys[0], -1) < SD.start('ol') ? null : { id: 'olrep', go: 'ol', f: '#ol-sent', h: '<b>מקבלי עול תורה</b>: לדווח על שעות ' + A.esc(A.month(p).label) + (d === 5 ? ' — היום האחרון' : ', עד ה׳ בחודש') }; }
  // ------------------------------------------------------------ כתיבה לטבלה וייבוא
  var undo = null;
  function manual(ks) { return EX.hKeys(ks).reduce(function (n, k) { return n + Object.keys(SD.day(k).ol || {}).length; }, 0); }
  // עריכה של כמה ימים יחד: כל חודש נשמר פעם אחת
  async function each(ks, fn) { for (var i = 0, l = A.yms(ks); i < l.length; i++) { var key = 'a:d:' + l[i], m = await A.get(key, {}); ks.forEach(function (k) { if (A.ym(k) === l[i]) { m[k] = m[k] || {}; fn(m[k], k); } }); await A.set(key, m); } if (ks[0]) document.dispatchEvent(new CustomEvent('a:data', { detail: ks[0] })); }
  async function restore(u) { return each(Object.keys(u), function (d, k) { if (u[k].ol) d.ol = u[k].ol; else delete d.ol; d.musar = u[k].musar || {}; }); }
  function nm(s) { return ' ' + XR.clean(String(s)).replace(/וו/g, 'ו').replace(/[^א-ת0-9]+/g, ' ') + ' '; }
  // הימים שבקובץ מול חודש מסוים: [{ k, r, ok: יום השבוע מתאים }]
  function fit(sh, mo) { var ks = EX.hKeys(mo.keys); return sh.rows.map(function (r) { var k = ks.filter(function (x) { var h = A.hebParts(x); return h.d === r.d && (EX.hMon(x) === EX.hMon(mo.keys[0]) ? !r.el || EX.hMon(x) === 'אלול' : r.el); })[0]; return { k: k, r: r, ok: !!k && (r.w < 0 || A.wd(k) === r.w) }; }); }
  // זיהוי החודש: קודם ימי השבוע, אחר כך השם שבקובץ. הכותרת בטפסים של החבורה לא תמיד מעודכנת, ולכן משקלה קטן
  function months(sh, file) {
    var l = [], m = A.month(A.month(A.today()).next); for (var i = 0; i < 27; i++) { l.push(m); m = A.month(m.prev); }
    return l.map(function (mo, i) { var f = fit(sh, mo), p = f.filter(function (x) { return x.ok; }).length / f.length, a = nm(EX.hMon(mo.keys[0])), y = nm(A.gem(A.hebParts(mo.keys[0]).y)), y2 = ' ' + y.trim().slice(-2) + ' ', has = function (s, w) { s = nm(s); return (s.indexOf(a) >= 0 ? w : 0) + (s.indexOf(y) >= 0 || s.indexOf(y2) >= 0 ? w / 2 : 0); };
      return { mo: mo, p: p, s: p * 10 + has(file, 3) + has(sh.name, 3) + has(sh.title, /חבורת/.test(sh.title) ? 4 : 0.4) - i * 0.01 - (mo.keys[0] > A.today() ? 1 : 0) }; }).sort(function (x, y) { return y.s - x.s; });
  }
  async function importFile() {
    var sh = [], fn = '', T = A.today();
    var info = function (x) { var f = fit(x, x.mo).filter(function (q) { return q.k && q.k <= T && (q.r.mu || q.r.total != null || q.r.parts.some(function (v) { return v != null; })); }), n = f.reduce(function (a, q) { return a + (q.r.total || 0) + q.r.parts.reduce(function (b, v) { return b + (v || 0); }, 0); }, 0), bad = fit(x, x.mo).filter(function (q) { return !q.ok; }).length; x.days = f; x.ex = f.filter(function (q) { return EX.hSum(q.k); }).length;
      return '<b>' + f.length + ' ימים, ' + A.dur(n) + ' שעות</b>' + (bad ? '<br><span class="is-warn">ימי השבוע בקובץ לא מתאימים לחודש הזה (' + bad + ' ימים). כדאי לבדוק את החודש.</span>' : '') + (x.ex ? '<br>ב־' + x.ex + ' מהימים כבר יש שעות.' : '') + (x.onlyTotal ? '<br>בקובץ יש רק סך הכול ליום, והוא ייכתב בעמודת סדר א׳.' : '') + (x.guess ? '<br>' + (x.guess === 1 ? 'תא אחד נכתב' : x.guess + ' תאים נכתבו') + ' כמספר ולא כשעה: 5.5 נקרא חמש שעות וחצי.' : '') + (x.bad ? '<br><span class="is-warn">' + (x.bad === 1 ? 'תא אחד לא הובן, והוא יישאר ריק' : x.bad + ' תאים לא הובנו, והם יישארו ריקים') + '.</span>' : ''); };
    var draw = async function (box) {
      var ks = []; sh.forEach(function (x) { ks = ks.concat(EX.hKeys(x.mo.keys)); }); if (ks.length) await PL.loadAll(ks);
      box.querySelector('#oi-r').innerHTML = sh.map(function (x, i) { return '<div class="oi-s"><label>' + A.esc(sh.length > 1 ? x.name || 'טבלה ' + (i + 1) : 'החודש') + ' <select data-oi="' + i + '">' + x.ms.slice().sort(function (a, b) { return a.mo.keys[0] < b.mo.keys[0] ? 1 : -1; }).map(function (m) { return '<option value="' + m.mo.keys[0] + '"' + (m.mo.keys[0] === x.mo.keys[0] ? ' selected' : '') + '>' + A.esc(m.mo.label) + '</option>'; }).join('') + '</select></label><p>' + info(x) + '</p></div>'; }).join('') +
        (sh.some(function (x) { return x.ex; }) ? '<label>בימים שכבר יש בהם שעות <select id="oi-m"><option value="keep">להשאיר את מה שיש</option><option value="over">להחליף במה שבקובץ</option></select></label>' : '');
    };
    var r = await A.dialog('ייבוא טבלת השעות', '<div class="a-form"><p>בוחרים את הטבלה שמילאתם: הקובץ של החבורה, או קובץ שהורדתם מכאן. אקסל (xlsx), וורד (docx) או CSV.</p><label>קובץ <input type="file" id="oi-f" accept=".xlsx,.xlsm,.docx,.csv,.txt"></label><div id="oi-r"></div></div>', [['ביטול', ''], ['ייבוא', 'ok']], function (box) {
      var R = box.querySelector('#oi-r'), OK = box.querySelector('[data-v="ok"]'); OK.disabled = true;
      box.querySelector('#oi-f').onchange = async function (e) {
        var f = e.target.files[0]; sh = []; OK.disabled = true; R.innerHTML = ''; if (!f) return; fn = f.name.replace(/\.[^.]+$/, '');
        try { sh = await XR.read(f); } catch (x) { R.innerHTML = '<p class="is-warn">' + (x.message === 'type' ? 'אפשר לייבא xlsx, docx או csv. קובץ מסוג אחר שומרים קודם בשם, בסוג xlsx.' : x.message === 'old' ? 'הדפדפן הזה ישן מדי לקריאת אקסל. אפשר לשמור את הקובץ כ־CSV ולייבא אותו.' : 'הקובץ לא נפתח. אולי הוא פגום או מוגן בסיסמה.') + '</p>'; return; }
        var any = sh.length; sh = sh.filter(function (x) { return x.filled; }); if (!sh.length) { R.innerHTML = '<p class="is-warn">' + (any ? 'הטבלה בקובץ ריקה: לא נמצאו בה שעות.' : 'לא נמצאה בקובץ טבלת שעות. צריכה להיות שורת כותרת עם ״תאריך בחודש״ ו״יום בשבוע״.') + '</p>'; return; }
        sh.forEach(function (x) { x.ms = months(x, fn); x.mo = x.ms[0].mo; }); await draw(box); OK.disabled = false;
      };
      R.onchange = async function (e) { var i = e.target.dataset.oi; if (i == null) return; var x = sh[i]; x.mo = x.ms.filter(function (m) { return m.mo.keys[0] === e.target.value; })[0].mo; await draw(box); };
    });
    if (r.v !== 'ok' || !sh.length) return; var over = (r.box.querySelector('#oi-m') || {}).value === 'over', put = {}, u = {}, n = 0;
    sh.forEach(function (x) { x.days.forEach(function (q) { if (over || !EX.hSum(q.k)) put[q.k] = q.r; else if (q.r.mu) put[q.k] = { mu: true, only: true }; }); });
    await each(Object.keys(put), function (d, k) {
      u[k] = JSON.parse(JSON.stringify({ ol: d.ol, musar: d.musar })); var q = put[k]; if (q.mu) d.musar = Object.assign({}, d.musar, { am: true }); if (q.only) return; n++;
      var calc = EX.hourCalc(k), o = {}, v = q.parts.map(function (p) { return p == null || isNaN(p) ? null : p; }); if (q.total) v[1] = q.total;
      if (v.every(function (p) { return p == null; })) return; v.forEach(function (p, i) { if (p != null) o[i] = p; else if (calc[i]) o[i] = 0; }); d.ol = o;
    });
    var mn = Object.keys(put).sort()[0]; if (mn && mn < SD.start('ol')) { var c0 = await A.get('a:conf', {}); c0.start = Object.assign({}, c0.start, { ol: mn }); await A.set('a:conf', c0); }
    undo = u; anchor = sh[0].mo.keys[0]; if (!cfg().on) await save({ on: true }); A.toast(n ? (n === 1 ? 'יום אחד יובא' : n + ' ימים יובאו') + ' לטבלה' : 'לא נוספו שעות: בכל הימים שבקובץ כבר יש רישום', n ? 'ok' : 'error'); A.go('ol');
  }
  // פרטי הקשר של החבורה, כפי שהם מופיעים במיילים שלה. מוצג בעמוד שלה וב״אודות״
  function contact() { return '<section class="a-card ol-c" id="ol-contact"><p class="aw-ol"><img src="icon/ol.png" alt="חבורת מקבלי עול תורה"><b>יצירת קשר עם החבורה</b></p><p>ישיבת ר׳ חיים שע״י חבורת מקבלי עול תורה</p><p>מייל: <button type="button" class="a-link ltr selectable" data-olc="mail">' + MAIL + '</button></p><p><button type="button" class="a-link" data-olc="rep">דיווח השעות החודשי ושותפות, בנדרים פלוס</button></p></section>'; }
  function contactClick(e) { var b = e.target.closest('[data-olc]'); if (!b) return false; if (b.dataset.olc === 'go') A.mark('#ol-contact'); else if (b.dataset.olc === 'rep') A.openUrl(REPORT); else XT.compose({ to: MAIL, title: 'מייל לחבורת מקבלי עול תורה', subject: '', body: '' }); return true; }
  async function render(el, opts) {
    anchor = anchor || A.today(); if (opts && opts.focus === '#ol-sent') anchor = A.month(A.today()).prev; var o = cfg(), mo = A.month(anchor), me = await A.get('a:me', {}), fr = await A.get('a:frames', []); await PL.loadAll(A.range(A.add(mo.keys[0], -8), A.add(mo.keys[mo.keys.length - 1], 7)));
    var t = A.today(), wk = A.range(A.add(t, -A.wd(t)), t), need = weekNeed(t), tp = total(t), tot, wm; await PL.loadAll(wk);
    var build = function () {
      var s = EX.hRows(mo.keys, { quota: o.q, label: mo.label, name: me.name, phone: me.phone, title: (fr[0] || {}).name }), st = s.rows.filter(function (r) { return r[0] === 'מצב החודש'; })[0], man = manual(mo.keys);
      tot = s.rows.filter(function (r) { return r[0] === 'סך הכל לחודש'; })[0]; wm = wk.reduce(function (n, k) { return n + EX.hOl(k); }, 0);
      return '<div class="sd-sums"><div class="sd-sum"><b>' + td(tot[8]) + '</b><span>שעות החודש</span></div><div class="sd-sum"><b>' + A.dur(wm) + (tp ? '' : ' / ' + A.dur(need)) + '</b><span>' + (tp ? 'השבוע. בתקופה הזו: ' + tp + ' שעות בסך הכול' : 'השבוע, מתוך המכסה') + '</span></div><div class="sd-sum' + (tot[11].x > 2 ? ' is-abs' : '') + '"><b>' + tot[11].x + '</b><span>חיסורי ימים' + (st && st[1].v ? '<br>' + A.esc(st[1].v) : '') + '</span></div><div class="sd-sum"><b>' + A.esc(tot[9].v) + '</b><span>ימים עם מוסר</span></div></div>' + '<p class="muted ol-ed">כותבים שעות ישר בטבלה, למשל 5:10. Enter עובר ליום הבא, ואפשר גם להדביק מאקסל.' + (man ? ' <span class="ol-mn">' + (man === 1 ? 'תא אחד נכתב' : man + ' תאים נכתבו') + ' ידנית או יובאו.</span> <button type="button" class="a-link" data-ol="reset">חזרה לחישוב מהסדרים</button>' : '') + (undo ? ' <button type="button" class="a-link" data-ol="undo">ביטול הייבוא האחרון</button>' : '') + '</p>' + sheetHtml(s);
    };
    el.innerHTML = '<div class="a-head"><h2><img class="ol-logo" src="icon/ol.png" alt="">מקבלי עול תורה</h2><div class="a-tools"><span class="a-seg" id="ol-q"><button type="button" data-q="9" class="' + (o.q === 9 ? 'is-on' : '') + '">ט׳ שעות</button><button type="button" data-q="10" class="' + (o.q === 10 ? 'is-on' : '') + '">י׳ שעות</button></span><button type="button" class="a-btn is-i" data-ol="prev" title="חודש קודם">›</button><b class="a-mlabel">' + A.esc(mo.label) + '</b><button type="button" class="a-btn is-i" data-ol="next" title="חודש הבא">‹</button><button type="button" class="a-btn" data-olc="go">יצירת קשר</button></div></div>' +
      '<div class="ol-acts"><button type="button" class="a-btn is-pri" data-ol="xl" id="ol-xl">' + IC('exp') + 'הורדת אקסל</button><button type="button" class="a-btn" data-ol="im" id="ol-im">' + IC('file') + 'ייבוא מאקסל</button><button type="button" class="a-btn" data-ol="rules" id="ol-rules">הכללים</button><button type="button" class="a-btn" data-ol="rep" id="ol-rep">דיווח השעות בנדרים פלוס</button><button type="button" class="a-btn" data-ol="mail" id="ol-mail">' + IC('mail') + 'מייל לחבורה</button></div>' +
      '<label class="ol-rem"><input type="checkbox" class="sw" id="ol-rem"' + (o.on && o.rem ? ' checked' : '') + '> תזכורת בסוף כל חודש לדווח, ועוד אחת לפני ה׳ בחודש</label><label class="ol-rem"><input type="checkbox" class="sw" id="ol-sent"' + (sent(mo.keys[0]) ? ' checked' : '') + '> דיווחתי על חודש ' + A.esc(mo.label) + '</label><div id="ol-live">' + build() + '</div>' +
      '<p class="muted ol-note">הטבלה נבנית מהרישומים ב״שמירת סדרים״, וממה שכותבים בה או מייבאים. החישוב לפי דפי החבורה, והדף החודשי שלהם הוא הקובע.</p>' + contact();
    el.onclick = async function (e) {
      if (contactClick(e)) return; var q = e.target.closest('[data-q]'); if (q) { await save({ q: +q.dataset.q, on: true }); return A.refresh(); }
      var b = e.target.closest('[data-ol]'); if (!b) return; var a = b.dataset.ol, f = { q: o.q, month: mo.keys[0], name: me.name, phone: me.phone, title: (fr[0] || {}).name };
      if (a === 'prev' || a === 'next') { anchor = mo[a]; return A.refresh(); }
      if (a === 'xl') return EX.olDialog(f);
      if (a === 'im') return importFile(); if (a === 'undo') { await restore(undo); undo = null; A.toast('הייבוא בוטל', 'ok'); return A.refresh(); }
      if (a === 'reset') { if (!(await A.confirm('חזרה לחישוב', 'למחוק את מה שנכתב ידנית או יובא לטבלה של ' + mo.label + '? הרישומים בסדרים והמוסר יישארו.'))) return; await each(mo.keys, function (d) { delete d.ol; }); return A.refresh(); }
      if (a === 'rules') return rules(mo.keys[0]); if (a === 'rep') return A.openUrl(REPORT); if (a === 'mail') return mail(mo, td(tot[8]), tot[11].x, me);
    };
    var live = el.querySelector('#ol-live');
    // אחרי עריכה: מעדכנים את הסיכומים בלי לבנות את הטבלה מחדש, כדי שהסמן יישאר במקומו
    var patch = function () {
      var n = document.createElement('div'), foc = document.activeElement; n.innerHTML = build(); ['.sd-sums', '.ol-ed'].forEach(function (q) { live.querySelector(q).replaceWith(n.querySelector(q)); });
      var N = n.querySelectorAll('.ol-t tbody td'); live.querySelectorAll('.ol-t tbody td').forEach(function (o, i) { var x = N[i]; if (!x) return; o.className = x.className; var a = o.querySelector('input'), b = x.querySelector('input'); if (!a || !b) { o.innerHTML = x.innerHTML; return; } a.title = b.title; if (b.type === 'checkbox') a.checked = b.checked; else if (a !== foc) a.value = b.value; });
    };
    var inp = function (k, c) { return live.querySelector('.ol-i[data-k="' + k + '"][data-c="' + c + '"]'); }, step = function (i, by) { var l = [].slice.call(live.querySelectorAll('.ol-i[data-c="' + i.dataset.c + '"]')), n = l[l.indexOf(i) + by]; if (n) { n.focus(); n.select(); } };
    live.onkeydown = function (e) { var i = e.target; if (!i.classList.contains('ol-i')) return; if (e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); step(i, 1); if (document.activeElement === i) i.blur(); } else if (e.key === 'ArrowUp') { e.preventDefault(); step(i, -1); } };
    live.addEventListener('focusin', function (e) { if (e.target.classList.contains('ol-i')) e.target.select(); });
    // הדבקת כמה תאים מאקסל, מהתא הנוכחי והלאה. שורות סיכום בטבלה מדלגים
    live.addEventListener('paste', async function (e) {
      var i = e.target, x = e.clipboardData && e.clipboardData.getData('text'); if (!i.classList.contains('ol-i') || !x || !/[\t\n]/.test(x.replace(/\r?\n$/, ''))) return; e.preventDefault();
      var ks = [].slice.call(live.querySelectorAll('.ol-i[data-c="0"]')).map(function (y) { return y.dataset.k; }), y0 = ks.indexOf(i.dataset.k), bad = 0, n = 0, map = {};
      x.replace(/\r/g, '').replace(/\n$/, '').split('\n').forEach(function (l, y) { l.split('\t').forEach(function (v, c) { var k = ks[y0 + y], cc = +i.dataset.c + c, m = XR.parse(v); if (!k || cc > 5) return; if (m !== null && isNaN(m)) { bad++; return; } if (m !== null) { (map[k] = map[k] || {})[cc] = m; n++; } }); });
      await each(Object.keys(map), function (d, k) { d.ol = Object.assign({}, d.ol, map[k]); }); patch(); [].forEach.call(live.querySelectorAll('.ol-i'), function (q) { if (q === i && map[q.dataset.k]) q.value = A.dur(map[q.dataset.k][q.dataset.c] || 0); });
      A.toast(n + ' תאים הודבקו' + (bad ? '. ' + bad + ' תאים לא הובנו ודולגו' : ''), bad ? 'error' : 'ok');
    });
    el.onchange = async function (e) { var ce = e.target;
      if (ce.classList.contains('ol-i')) {
        var m = XR.parse(ce.value), k = ce.dataset.k, c = ce.dataset.c; if (m !== null && isNaN(m)) { A.toast('לא הבנתי את השעה. כותבים למשל 5:10, או 5.5 לחמש שעות וחצי', 'error'); var old = document.createElement('div'); old.innerHTML = build(); ce.value = old.querySelector('.ol-i[data-k="' + k + '"][data-c="' + c + '"]').value; return; }
        await each([k], function (d) { d.ol = Object.assign({}, d.ol); if (m === null) delete d.ol[c]; else d.ol[c] = m; if (!Object.keys(d.ol).length) delete d.ol; });
        patch(); if (inp(k, c) && m !== null) inp(k, c).value = A.dur(m); return;
      }
      if (ce.classList.contains('ol-mu')) { await each([ce.dataset.k], function (d) { d.musar = ce.checked ? Object.assign({}, d.musar, { am: true }) : {}; }); return patch(); }
      if (e.target.id === 'ol-rem') { await save({ on: true, rem: e.target.checked }); A.toast('נשמר', 'ok'); } if (e.target.id === 'ol-sent') { var x = Object.assign({}, cfg().sent); if (e.target.checked) x[mo.keys[0]] = A.today(); else delete x[mo.keys[0]]; await save({ sent: x }); A.toast(e.target.checked ? 'סומן שדווח. התזכורת על החודש הזה לא תופיע' : 'הסימון בוטל', 'ok'); } };
  }
  function rules(k) { var s = EX.hRules(k); return A.dialog('הכללים', '<div class="ol-rules selectable">' + s.rows.slice(1).map(function (r, i) { return !r.length || (r.link || r.credit) ? '' : s.heads.indexOf(i + 1) >= 0 ? '<h4>' + A.esc(r[0] ? r[0] + ' · ' : '') + A.esc(r[1]) + '</h4>' : '<p>' + (r[0] ? '<b>' + A.esc(r[0]) + '</b> ' : '') + A.esc(r[1]) + '</p>'; }).join('') + '</div>', [['סגירה', '']]); }
  function mail(mo, h, d, me) { return XT.compose({ to: MAIL, title: 'מייל לחבורת מקבלי עול תורה', subject: 'שעות הלימוד — ' + mo.label + (me.name ? ' — ' + me.name : ''), body: 'לכבוד חבורת מקבלי עול תורה,\n\nשעות הלימוד שלי בחודש ' + mo.label + ' (מסלול ' + A.gem(cfg().q) + ' שעות): ' + h + '\nחיסורי ימים: ' + d + '\n\n' + (me.name || '') + (me.phone ? '\nטלפון: ' + me.phone : '') + '\n', note: 'כדי לצרף את הטבלה: מורידים את האקסל בכפתור שבעמוד, וגוררים אותו להודעה שנפתחת.' }); }
  A.page({ id: 'ol', title: 'מקבלי עול תורה', set: ['start'], render: render });
  return { render: render, dayNeed: dayNeed, contact: contact, contactClick: contactClick, cfg: cfg, save: save, hide: hide, due: due, sent: sent, homeCard: homeCard, homeClick: homeClick, importFile: importFile };
})();
