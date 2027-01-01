/* אברך — תוכנית לימודים לכמה שנים: ש״ס, משנה ברורה, רמב״ם או כל ספר ארוך, לפי זמנים (חורף, קיץ, אלול, בין הזמנים) וסדרים.
   a:prog = { y: כמה שנים להציג, it: [{ id, n: שם, un: יחידה, sl: 0–3 הסדר, pr: כמה ליום, days: [ימים], from: יום | '', to: יעד | '', bz: גם בבין הזמנים, par: במקביל, P: [{ n, t: כמות, d: כמה נלמד, x: לא בתוכנית }] }] }
   החישוב: כל סדר ממשיך מפריט לפריט לפי סדר הרשימה, יום אחר יום, בלי שבת, חגים וחול המועד. שום דבר מהחישוב לא נשמר. */
'use strict';

var PG = (function () {
  var SL = ['סדר א׳', 'סדר ב׳', 'סדר ג׳', 'אחר'], open = {}, TC = {};
  function two(l) { return l.map(function (x) { return { n: x[0], t: x[1], d: 0 }; }); }
  function shas() { return DY.M.map(function (x) { return [x[0], x[1] - x[2] + 1]; }); }
  // הרשימות: [מזהה, שם, יחידה, חלקים]. הכמויות ניתנות לעריכה
  function CAT() {
    return [['shas', 'ש״ס בבלי', 'דפים', shas()],
      ['mb', 'משנה ברורה', 'סימנים', [['חלק א׳: סימנים א׳–קכ״ז', 127], ['חלק ב׳: קכ״ח–רמ״א', 114], ['חלק ג׳: רמ״ב–שד״מ', 103], ['חלק ד׳: שמ״ה–תכ״ח', 84], ['חלק ה׳: תכ״ט–תקכ״ט', 101], ['חלק ו׳: תק״ל–תרצ״ז', 168]]],
      ['ysh', 'סוגיות ישיבתיות, בגמרא', 'דפים', [['קנינים: קידושין, פרק ראשון', 40], ['עירובין: מבואות ומחיצות, פרקים א׳–ב׳', 25], ['עירובין: תחומין, פרקים ד׳–ה׳', 20], ['עירובין: חצרות, פרקים ו׳–ז׳', 21], ['בשר בחלב: חולין, פרק שמיני', 14]]],
      ['yhal', 'סוגיות ישיבתיות, בשולחן ערוך', 'סימנים', [['מליחה: יו״ד ס״ט–ע״ח', 10], ['בשר בחלב: יו״ד פ״ז–צ״ז', 11], ['תערובות: יו״ד צ״ח–קי״א', 14], ['נדה: יו״ד קפ״ג–ר׳', 18], ['שבת: או״ח רמ״ב–שד״מ', 103], ['עירובין ותחומין: או״ח שמ״ה–תט״ז', 72]]],
      ['mishna', 'ששה סדרי משנה', 'פרקים', [['זרעים', 74], ['מועד', 88], ['נשים', 71], ['נזיקין', 73], ['קדשים', 91], ['טהרות', 126]]],
      ['rambam', 'רמב״ם', 'פרקים', [['המדע', 46], ['אהבה', 46], ['זמנים', 97], ['נשים', 53], ['קדושה', 53], ['הפלאה', 43], ['זרעים', 85], ['עבודה', 95], ['קרבנות', 45], ['טהרה', 144], ['נזקים', 62], ['קניין', 75], ['משפטים', 75], ['שופטים', 81]]]];
  }
  async function data() { var d = (await A.get('a:prog', null)) || {}; d.it = d.it || []; d.y = d.y || 3; return d; }
  function n1(x) { return (Math.round(x * 10) / 10).toLocaleString('he-IL'); }
  function rest(p) { return p.x ? 0 : Math.max(0, p.t - (p.d || 0)); }
  function sum(it, f) { return it.P.reduce(function (n, p) { return n + f(p); }, 0); }
  function left(it) { return sum(it, rest); } function total(it) { return sum(it, function (p) { return p.x ? 0 : +p.t; }); }

  // ------------------------------------------------------------ הזמנים
  function kindOf(k) {
    var h = A.hebParts(k), m = h.m; if (HD.off(k) === 'bz' || /^אב/.test(m) && h.d === 10 && HD.off(A.add(k, 1)) === 'bz') return /^תש/.test(m) ? 'בין הזמנים, תשרי' : /^ני/.test(m) ? 'בין הזמנים, ניסן' : /^אב/.test(m) ? 'בין הזמנים, אב' : 'בין הזמנים';
    return /^אלול/.test(m) || /^תש/.test(m) && h.d < 11 ? 'זמן אלול' : /^(?:אי|סי|תמ|אב)/.test(m) ? 'זמן קיץ' : /^ני/.test(m) ? (h.d < 15 ? 'זמן חורף' : 'זמן קיץ') : 'זמן חורף';
  }
  // [{ n, y: שנת הלימודים, f, t, bz }]: הזמן הנוכחי מתחילתו, והלאה
  function terms(years) {
    var t = A.today(), key = t + '|' + years + '|' + JSON.stringify((A.peek('a:conf') || {}).bz || 0); if (TC.k === key) return TC.v; var a = t, n0 = kindOf(t), i, o = [], c = null; for (i = 0; i < 200 && kindOf(A.add(a, -1)) === n0; i++) a = A.add(a, -1);
    for (i = 0; i < years * 355 + 200; i++) { var k = A.add(a, i), n = kindOf(k); if (!c || c.n !== n) { var h = A.hebParts(k); c = { n: n, f: k, y: h.y + (/^אלול/.test(h.m) ? 1 : 0), bz: /^בין/.test(n) }; if (o.length && c.y > o[0].y + years - 1) break; o.push(c); } c.t = k; }
    TC = { k: key, v: o }; return o;
  }
  function study(it, k, T) { if ((it.days || [0, 1, 2, 3, 4]).indexOf(A.wd(k)) < 0 || T.bz && !it.bz) return false; var x = HD.info(k); return !(x && (x.t === 'yt' || x.t === 'chm')); }

  // ------------------------------------------------------------ החישוב. seg[זמן][סדר] = [{ it, l: [{ p, a, b }], n: כמות, d: ימים }], end[פריט] = יום הסיום
  function calc(d) {
    var T = terms(d.y), seg = T.map(function () { return [[], [], [], []]; }), end = {}, pace = {}, cursor = ['', '', '', ''], t0 = A.today(), free = T.map(function () { return [0, 0, 0, 0]; }), hz = T[T.length - 1].t;
    d.it.forEach(function (it) {
      var q = it.P.map(function (p) { return { p: p, at: p.d || 0, z: p.x ? 0 : +p.t }; }).filter(function (x) { return x.z > x.at; }); if (!q.length) { end[it.id] = 'done'; return; }
      var k = it.par || !cursor[it.sl] ? t0 : cursor[it.sl], pr = +it.pr || 0; if (it.from && it.from > k) k = it.from; var k0 = k;
      if (it.to) { var dd = 0; for (var z = k; z <= it.to && z <= hz; z = A.add(z, 1)) { var tz = T.filter(function (x) { return z <= x.t; })[0]; if (study(it, z, tz)) dd++; } pr = dd ? left(it) / dd : left(it); } if (!(pr > 0)) pr = 1; pace[it.id] = pr;
      for (var ti = 0; ti < T.length && q.length; ti++) {
        if (T[ti].t < k) continue; var s = null; for (; k <= T[ti].t && q.length; k = A.add(k, 1)) {
          if (!study(it, k, T[ti])) continue; if (!s) { s = { it: it, l: [], n: 0, d: 0, f: k }; seg[ti][it.sl].push(s); } s.d++; s.t = k; var c = pr;
          while (c > 1e-6 && q.length) { var x = q[0], g = Math.min(c, x.z - x.at), L = s.l[s.l.length - 1]; if (!L || L.p !== x.p) { L = { p: x.p, a: x.at, b: x.at }; s.l.push(L); } x.at += g; L.b = x.at; c -= g; s.n += g; if (x.z - x.at < 1e-6) q.shift(); }
        }
      }
      end[it.id] = q.length ? '' : A.add(k, -1); if (!it.par) cursor[it.sl] = q.length ? A.add(hz, 1) : k; it = null; void k0;
    });
    // ימי לימוד פנויים בכל זמן ובכל סדר
    T.forEach(function (x, i) { for (var s = 0; s < 3; s++) { var l = seg[i][s], a = l.filter(function (q) { return !q.it.par; }), fr = a.length ? A.add(a[a.length - 1].t, 1) : x.f < t0 ? t0 : x.f, n = 0; if (x.bz) continue; if (d.it.some(function (it) { return !it.par && it.sl === s && end[it.id] === ''; })) continue; for (var k = fr; k <= x.t; k = A.add(k, 1)) if (study({}, k, x)) n++; free[i][s] = n; } });
    return { T: T, seg: seg, end: end, pace: pace, free: free };
  }
  function partT(L, un) { var whole = L.a < .01 && L.b >= L.p.t - .01; return L.p.n + (whole ? '' : ' (' + n1(L.b - L.a) + ' ' + un + ')'); }
  function segT(s) { var l = s.l.map(function (L) { return partT(L, s.it.un); }); return l.length > 5 ? l.slice(0, 2).join(', ') + ' … ' + l[l.length - 1] + ' (' + PL.cnt(l.length, 'חלק', 'חלקים') + ')' : l.join(', '); }

  // ------------------------------------------------------------ הצעות: עובדות וחישוב בלבד
  function tips(d, R) {
    var o = [], seen = 0; d.it.forEach(function (it) {
      if (it.to && it.pr && R.pace[it.id] > it.pr * 1.15) o.push({ h: 'כדי לסיים את <b data-i18n-skip>' + A.esc(it.n) + '</b> עד ' + A.esc(A.heb(it.to, true)) + ' צריך ' + n1(R.pace[it.id]) + ' ' + A.esc(it.un) + ' ביום לימוד, במקום ' + n1(it.pr) + '.', b: [['edit', 'שינוי היעד', it.id]] });
      it.P.forEach(function (p, i) { if (!p.x && p.d > 0 && p.d < p.t && seen < 4) { seen++; var r = rest(p), e = A.today(), n = Math.ceil(r), g = 0; while (n > 0 && g++ < 900) { if (A.wd(e) !== 6) n--; if (n) e = A.add(e, 1); } o.push({ h: 'נשארו ' + n1(r) + ' ' + A.esc(it.un) + ' ב<b data-i18n-skip>' + A.esc(p.n) + '</b>. ביחידה אחת ביום, בלי שבת, מסיימים ב־' + A.esc(A.heb(e, true)) + '.', b: [['daily', 'ללימוד היומי', it.id + '|' + i], ['first', 'להקדים בתוכנית', it.id + '|' + i]] }); } });
    });
    R.T.slice(0, 5).forEach(function (T, i) { for (var s = 0; s < 3 && o.length < 9; s++) { var n = R.free[i][s]; if (n < 8) continue; var fit = null; d.it.forEach(function (it) { if (it.sl === s && !it.par) return; it.P.forEach(function (p, j) { var r = rest(p), pr = +it.pr || 1; if (r > 0 && r / pr <= n && (!fit || r / pr > fit.v)) fit = { v: r / pr, it: it, p: p, j: j }; }); }); o.push({ h: T.n + ' ' + A.gem(T.y) + ', ' + SL[s] + ': ' + PL.cnt(n, 'יום לימוד פנוי', 'ימי לימוד פנויים') + (fit ? '. מתאים: <b data-i18n-skip>' + A.esc(fit.p.n) + '</b>, ' + n1(rest(fit.p)) + ' ' + A.esc(fit.it.un) : '') + '.', b: fit ? [['take', 'להכניס', fit.it.id + '|' + fit.j + '|' + s + '|' + T.f]] : [['new', 'לתכנן', s + '|' + T.f]] }); } });
    return o.slice(0, 9);
  }

  // ------------------------------------------------------------ תצוגה
  function grid(d, R) {
    var y = 0; return '<div class="a-tablewrap"><table class="a-table pg-t"><thead><tr><th>זמן</th>' + SL.map(function (s) { return '<th>' + s + '</th>'; }).join('') + '</tr></thead><tbody>' + R.T.map(function (T, i) {
      var h = T.y !== y ? '<tr class="pg-y"><th colspan="5">שנת הלימודים ' + A.gem(T.y) + '</th></tr>' : '', now = i === 0; y = T.y; if (T.bz && !R.seg[i].some(function (l) { return l.length; })) return h + '<tr class="pg-bz"><th>' + T.n + '</th><td colspan="4" class="muted">' + A.esc(A.heb(T.f) + ' – ' + A.heb(T.t)) + '</td></tr>';
      return h + '<tr class="' + (now ? 'is-now' : '') + '"><th>' + T.n + (now ? ' <small class="sd-chip">עכשיו</small>' : '') + '<br><small class="muted">' + A.esc(A.heb(T.f) + ' – ' + A.heb(T.t)) + '</small></th>' + R.seg[i].map(function (l, s) { return '<td>' + (l.map(function (q) { return '<button type="button" class="pg-c" data-pg="edit" data-id="' + q.it.id + '"><b data-i18n-skip>' + A.esc(q.it.n) + '</b><span data-i18n-skip>' + A.esc(segT(q)) + '</span><small class="muted">' + n1(q.n) + ' ' + A.esc(q.it.un) + ' · ' + PL.cnt(q.d, 'יום', 'ימים') + '</small></button>'; }).join('') || (s < 3 && !T.bz ? '<button type="button" class="a-link" data-pg="new" data-id="' + s + '|' + T.f + '">לתכנן</button>' : '')) + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table></div>';
  }
  function item(it, R, i, n) {
    var t = total(it), dn = t - left(it), e = R.end[it.id], pc = t ? Math.round(100 * dn / t) : 0;
    return '<details class="a-card pg-i" id="pg-' + it.id + '" data-pi="' + it.id + '"' + (open[it.id] ? ' open' : '') + '><summary><b data-i18n-skip>' + A.esc(it.n) + '</b> <span class="muted">' + n1(dn) + ' מתוך ' + n1(t) + ' ' + A.esc(it.un) + ' · ' + pc + '%</span></summary><div class="dl-bar"><i style="width:' + pc + '%"></i></div><p>' + SL[it.sl] + ' · ' + n1(R.pace[it.id] || it.pr || 1) + ' ' + A.esc(it.un) + ' ביום · ' + (e === 'done' ? '<b>הכול נלמד</b>' : e ? 'סיום: <b>' + A.esc(A.heb(e, true)) + '</b>' : 'הסיום אחרי התקופה שמוצגת') + '</p><p class="f-src"><button type="button" class="a-btn is-s" data-pg="edit" data-id="' + it.id + '">עריכה</button> <button type="button" class="a-btn is-s" data-pg="plan" data-id="' + it.id + '">חלוקה לשבועות וימים</button> <button type="button" class="a-btn is-i" data-pg="up" data-id="' + it.id + '" title="להקדים" aria-label="להקדים"' + (i ? '' : ' disabled') + '>▲</button> <button type="button" class="a-btn is-i" data-pg="dn" data-id="' + it.id + '" title="לאחר" aria-label="לאחר"' + (i < n - 1 ? '' : ' disabled') + '>▼</button></p>' +
      '<div class="a-tablewrap"><table class="a-table pg-p"><thead><tr><th>בתוכנית</th><th>חלק</th><th>כמות</th><th>כמה כבר נלמד</th><th>נלמד הכול</th><th></th></tr></thead><tbody>' + it.P.map(function (p, j) { var D = ' data-id="' + it.id + '" data-j="' + j + '"'; return '<tr class="' + (p.x ? 'is-off' : rest(p) ? '' : 'is-ok') + '"><td><input type="checkbox" data-pf="x"' + D + (p.x ? '' : ' checked') + ' aria-label="בתוכנית"></td><td data-i18n-skip>' + A.esc(p.n) + '</td><td>' + n1(p.t) + '</td><td><input type="number" class="mk-n" min="0" max="' + p.t + '" step="any" data-pf="d"' + D + ' value="' + (p.d || '') + '" aria-label="כמה כבר נלמד"></td><td><input type="checkbox" data-pf="all"' + D + (p.d >= p.t ? ' checked' : '') + ' aria-label="נלמד הכול"></td><td>' + (j ? '<button type="button" class="a-link" data-pg="first" data-id="' + it.id + '|' + j + '">להקדים</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div></details>';
  }
  async function render(el) {
    var d = await data(), R = calc(d), tp = d.it.length ? tips(d, R) : [];
    el.innerHTML = '<div class="a-head"><h2>' + A.esc(A.titleOf('prog')) + '</h2><div class="a-tools">' + (d.it.length ? '<label>להציג <select id="pg-yr">' + PL.opts([[1, 'שנה'], [2, 'שנתיים'], [3, '3 שנים'], [5, '5 שנים'], [8, '8 שנים']], d.y) + '</select></label><button type="button" class="a-btn" data-pg="exp">' + IC('exp') + 'ייצוא</button>' : '') + '<button type="button" class="a-btn is-pri" data-pg="new" id="pg-add">הוספה לתוכנית</button></div></div>' +
      (!d.it.length ? '<div class="a-card a-empty"><p>מה רוצים לסיים בשנים הקרובות?</p><p class="muted">בוחרים ש״ס, משנה ברורה, סוגיות או כל ספר, מסמנים מה כבר נלמד, וקובעים סדר וקצב. מקבלים לוח לפי זמן חורף, קיץ, אלול ובין הזמנים.</p><p class="f-src pg-q">' + CAT().map(function (c) { return '<button type="button" class="a-btn" data-pg="cat" data-id="' + c[0] + '">' + c[1] + '</button>'; }).join(' ') + ' <button type="button" class="a-btn" data-pg="new">ספר אחר</button></p></div>' :
        '<section class="a-card" id="pg-g"><h3>לוח התוכנית</h3>' + grid(d, R) + '<p class="muted">החישוב מתחיל מהיום, ומתעדכן לפי מה שמסמנים. בלי שבת, חגים וחול המועד. גבולות בין הזמנים: הגדרות ← חגים ובין הזמנים.</p></section>' + (tp.length ? '<section class="a-card" id="pg-tips"><h3>הצעות</h3>' + tp.map(function (x) { return '<div class="ch-r"><div class="kb-m"><span>' + x.h + '</span></div><span class="ch-b">' + x.b.map(function (b) { return '<button type="button" class="a-btn is-s" data-pg="' + b[0] + '" data-id="' + A.esc(b[2]) + '">' + b[1] + '</button>'; }).join('') + '</span></div>'; }).join('') + '</section>' : '') + '<h3 class="ko-h" id="pg-l">מה למדתי, ומה נשאר</h3>' + d.it.map(function (it, i) { return item(it, R, i, d.it.length); }).join(''));
    el.addEventListener('toggle', function (e) { var i = e.target.dataset && e.target.dataset.pi; if (i) open[i] = e.target.open; }, true);
    el.onclick = async function (e) {
      var b = e.target.closest('[data-pg]'); if (!b) return; var a = b.dataset.pg, id = b.dataset.id || '', q = id.split('|'), i = d.it.findIndex(function (x) { return x.id === q[0]; }), it = d.it[i];
      if (a === 'new') return edit(d, null, q.length > 1 ? { sl: +q[0], from: q[1] > A.today() ? q[1] : '' } : {}); if (a === 'cat') return edit(d, null, { cat: id }); if (a === 'edit') return edit(d, it); if (a === 'exp') return exp(d, R);
      if (a === 'up' || a === 'dn') { d.it.splice(i, 1); d.it.splice(i + (a === 'up' ? -1 : 1), 0, it); }
      if (a === 'first') { it.P.unshift(it.P.splice(+q[1], 1)[0]); }
      if (a === 'take') { var p = it.P[+q[1]], c = { id: A.uid('pg'), n: p.n, un: it.un, sl: +q[2], pr: it.pr || 1, days: it.days, from: q[3] > A.today() ? q[3] : '', to: '', P: [{ n: p.n, t: p.t, d: p.d || 0 }] }; p.x = true; d.it.push(c); A.toast('נכנס לתוכנית. בפריט המקורי החלק הזה הוצא, כדי שלא ייספר פעמיים', 'ok'); }
      if (a === 'daily') { var p1 = it.P[+q[1]], cf = await A.get('a:conf', {}); (cf.goals = cf.goals || []).push({ id: A.uid('g'), text: p1.n + ', השלמה', since: A.today() }); await A.set('a:conf', cf); return A.toast('נוסף ללימוד היומי. שם אפשר לבחור ספר מאוצריא וקצב', 'ok'); }
      if (a === 'plan') { var s = null, T = null; R.seg.some(function (r, x) { var h = r[it.sl].filter(function (y) { return y.it === it; })[0]; if (h) { s = h; T = R.T[x]; } return !!h; }); if (!s) return A.toast('אין מה לחלק: הכול נלמד, או שהפריט מתחיל אחרי התקופה שמוצגת', ''); return ST.edit({ isNew: true, name: T.n + ' ' + A.gem(T.y) + ', ' + SL[it.sl], what: segT(s), from: s.f, to: s.t, total: Math.round(s.n * 10) / 10, unit: it.un, days: it.days || [0, 1, 2, 3, 4], reviews: 2, src: 'free', subs: ['month', 'week'], goals: [] }).then(function () { A.toast('התכנון נמצא בעמוד ״' + A.titleOf('plan') + '״', ''); }); }
      await A.set('a:prog', d); A.refresh();
    };
    el.onchange = async function (e) { var x = e.target, f = x.dataset.pf; if (x.id === 'pg-yr') d.y = +x.value; else if (f) { var p = d.it.filter(function (q) { return q.id === x.dataset.id; })[0].P[+x.dataset.j]; if (f === 'x') p.x = x.checked ? undefined : true; else if (f === 'd') p.d = Math.min(p.t, Math.max(0, +x.value || 0)); else p.d = x.checked ? p.t : 0; } else return; await A.set('a:prog', d); A.refresh(); };
  }

  // ------------------------------------------------------------ הוספה ועריכה
  function lines(P) { return P.map(function (p) { return p.n + ' | ' + p.t; }).join('\n'); }
  function parse(t, old) { var o = []; String(t).split('\n').forEach(function (l) { var m = l.trim().match(/^(.+?)\s*[|,:]\s*(\d+(?:\.\d+)?)\s*$/); if (!m || !(+m[2] > 0)) return; var q = (old || []).filter(function (p) { return p.n === m[1].trim(); })[0] || {}; o.push({ n: m[1].trim().slice(0, 80), t: +m[2], d: Math.min(+m[2], q.d || 0), x: q.x }); }); return o.slice(0, 400); }
  async function edit(d, it, pre) {
    var isNew = !it, C = CAT(); pre = pre || {}; var c0 = C.filter(function (c) { return c[0] === pre.cat; })[0], x = it || { n: c0 ? c0[1] : '', un: c0 ? c0[2] : 'דפים', sl: pre.sl || 0, pr: 1, days: [0, 1, 2, 3, 4], from: pre.from || '', to: '', P: c0 ? two(c0[3]) : [] };
    var r = await A.dialog(isNew ? 'הוספה לתוכנית' : 'עריכה: ' + x.n, '<div class="a-form">' + (isNew ? '<label>מה ללמוד <select id="pg-c">' + PL.opts([['', 'ספר אחר, לכתוב ביד']].concat(C.map(function (c) { return [c[0], c[1]]; })), pre.cat || '') + '</select></label>' + (FL.can() ? '<p class="f-src"><button type="button" class="a-btn is-s" id="pg-bk">' + IC('daily') + 'בחירת ספר מאוצריא</button></p>' : '') : '') + '<label>שם <input type="text" id="pg-n" maxlength="80" value="' + A.esc(x.n) + '"></label><label>יחידה <input type="text" id="pg-u" maxlength="20" value="' + A.esc(x.un) + '"></label>' +
      '<label>החלקים לפי סדר הלימוד, שורה לכל חלק: שם | כמות <textarea id="pg-p" rows="7" placeholder="בבא קמא | 118">' + A.esc(lines(x.P)) + '</textarea></label><p class="muted">מוחקים שורה שלא רוצים, ומשנים סדר או כמות. מה כבר נלמד מסמנים אחר כך בטבלה.</p><label>באיזה סדר <select id="pg-s">' + PL.opts(SL.map(function (s, i) { return [i, s]; }), x.sl) + '</select></label><label>הקצב <select id="pg-h">' + PL.opts([['pr', 'כמות ליום'], ['to', 'לסיים עד תאריך']], x.to ? 'to' : 'pr') + '</select></label><label id="pg-prl">כמה ביום לימוד <input type="number" id="pg-r" min="0.1" step="any" value="' + (x.pr || 1) + '"></label><label id="pg-tol">לסיים עד <input type="date" id="pg-t" value="' + A.esc(x.to || '') + '"></label><label>מתחילים <input type="date" id="pg-f" value="' + A.esc(x.from || '') + '"> <small class="muted">ריק: מיד אחרי מה שלפניו</small></label>' +
      '<div class="chips">' + A.DOWS.slice(0, 6).map(function (w, i) { return '<label class="chip"><input type="checkbox" data-pw="' + i + '"' + ((x.days || []).indexOf(i) >= 0 ? ' checked' : '') + '>' + w + '</label>'; }).join('') + '</div><label class="sd-inl"><input type="checkbox" class="sw" id="pg-z"' + (x.bz ? ' checked' : '') + '> גם בבין הזמנים</label><label class="sd-inl"><input type="checkbox" class="sw" id="pg-m"' + (x.par ? ' checked' : '') + '> במקביל ללימודים האחרים באותו סדר</label></div>', isNew ? [['ביטול', ''], ['הוספה', 'ok']] : [['מחיקה', 'del'], ['ביטול', ''], ['שמירה', 'ok']], function (b) {
      var g = function (i) { return b.querySelector('#pg-' + i); }, f = function () { g('prl').hidden = g('h').value === 'to'; g('tol').hidden = g('h').value !== 'to'; }; g('h').addEventListener('change', f); f();
      if (g('c')) g('c').addEventListener('change', function () { var c = C.filter(function (y) { return y[0] === g('c').value; })[0]; g('n').value = c ? c[1] : ''; g('u').value = c ? c[2] : 'דפים'; g('p').value = c ? lines(two(c[3])) : ''; });
      if (g('bk')) g('bk').addEventListener('click', async function () { var z = await ST.pickBook(); if (!z) return; g('n').value = z.book; if (z.units) { g('u').value = z.unit; g('p').value = z.book + ' | ' + z.units.length; } });
    });
    if (!r.v) return; var v = function (i) { return PL.val(r.box, '#pg-' + i); }; if (r.v === 'del') { if (!(await A.confirm('מחיקה מהתוכנית', 'למחוק את ״' + x.n + '״, כולל מה שסומן שנלמד?'))) return; d.it = d.it.filter(function (q) { return q.id !== x.id; }); await A.set('a:prog', d); return A.refresh(); }
    var P = parse(v('p'), x.P), days = [].map.call(r.box.querySelectorAll('[data-pw]:checked'), function (q) { return +q.dataset.pw; }); if (!v('n') || !P.length) return A.toast('צריך שם, ולפחות שורה אחת של חלק וכמות', 'error'); if (!days.length) return A.toast('צריך לבחור לפחות יום אחד', 'error'); var to = v('h') === 'to' ? v('t') : ''; if (v('h') === 'to' && (!to || to <= A.today())) return A.toast('צריך לבחור תאריך סיום עתידי', 'error');
    var o = { id: x.id || A.uid('pg'), n: v('n'), un: v('u') || 'יחידות', sl: +v('s') || 0, pr: Math.max(.1, +v('r') || 1), days: days, from: v('f'), to: to, bz: v('z') || undefined, par: v('m') || undefined, P: P }, i = d.it.findIndex(function (q) { return q.id === o.id; }); if (i >= 0) d.it[i] = o; else { d.it.push(o); open[o.id] = true; } await A.set('a:prog', d); await A.refresh(); if (isNew) A.mark('#pg-' + o.id);
  }

  // ------------------------------------------------------------ ייצוא
  async function exp(d, R) {
    var T1 = { t: 'לוח התוכנית', h: ['שנה', 'זמן', 'מ־', 'עד'].concat(SL), r: R.T.map(function (T, i) { return [A.gem(T.y), T.n, A.heb(T.f), A.heb(T.t)].concat(R.seg[i].map(function (l) { return l.map(function (s) { return s.it.n + ': ' + segT(s); }).join('; '); })); }) }, T2 = { t: 'מה נלמד ומה נשאר', h: ['תוכנית', 'חלק', 'כמות', 'נלמד', 'נשאר', 'יחידה'], r: [] }; d.it.forEach(function (it) { it.P.forEach(function (p) { if (!p.x) T2.r.push([it.n, p.n, p.t, p.d || 0, rest(p), it.un]); }); });
    var r = await A.dialog('ייצוא התוכנית', '<p>לוח הזמנים, ורשימה של מה נלמד ומה נשאר.</p>', [['ביטול', ''], ['הדפסה או PDF', 'print'], ['אקסל', 'xlsx'], ['Word', 'docx']]), nm = 'אברך - תוכנית לימודים'; if (!r.v) return;
    if (r.v === 'docx') return EX.save(nm + '.docx', EX.docx('תוכנית לימודים', A.heb(A.today(), true), [T1, T2])); if (r.v === 'print') return EX.output('print', nm, '<h1>תוכנית לימודים</h1>' + EX.tblHtml(T1) + EX.tblHtml(T2));
    return EX.save(nm + '.xlsx', EX.xlsx([T1, T2].map(function (t, i) { return { name: i ? 'נלמד ונשאר' : 'לוח', freeze: 2, heads: [1], widths: i ? [26, 34, 9, 9, 9, 10] : [9, 20, 13, 13, 40, 40, 40, 40], rows: [EX.plain(t.t), t.h].concat(t.r, [[]], EX.credit()) }; })));
  }
  A.page({ id: 'prog', title: 'תוכנית לימודים', set: ['moed'], render: render });
  return { calc: calc, terms: terms, CAT: CAT, parse: parse };
})();
