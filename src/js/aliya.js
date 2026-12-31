/* אברך — ״בן עליה״ (#249): חשבון נפש יומי, מעקב אחרי נושאים, הצעות לתיקון, ורעיונות לקבלות. הקבלות עצמן — kab.js.
   a:hn = { d: { 'YYYY-MM-DD': { r: { <נושא>: 2 כן, 1 חלקי, 0 לא }, good, fix, t } }, tp: [{ id, n, off }] או null, ideas: [{ id, t, tp, at }], sent: { <טקסט>: 1 } }
   הכול נשאר במחשב. רעיון נשלח רק בלחיצה ובאישור, בלי שם, ובלי שום סימון אישי (חוץ מהציון, אם אושר). */
'use strict';

var HN = (function () {
  var DAY = null, R = { k: 'month' };
  // [מזהה, נושא, מילים שמרמזות עליו בכתיבה חופשית, הצעות לקבלה]
  var TP = [
    ['tef', 'הגעה בזמן לתפילה', 'תפיל|שחרית|מנחה|ערבית|מעריב|מניין|מנין|איחרתי לתפ', ['להיות בבית הכנסת חמש דקות לפני התפילה', 'לא לדבר מתחילת התפילה ועד סופה', 'לקום רבע שעה מוקדם יותר, כדי להגיע לתפילה בזמן']],
    ['time', 'ניצול הזמן', 'התבטל|בזבז|נמרח|ביטול תורה|זמן מת|דיבורים|פטפט', ['לא להוציא את הטלפון בזמן הסדר', 'לקבוע מראש מה עושים בכל הפסקה', 'ללמוד משהו קצר בכל המתנה ונסיעה']],
    ['mus', 'לימוד מוסר', 'מוסר|מסילת ישרים|חובות הלבבות', ['חמש דקות מוסר לפני סדר א׳', 'ללמוד מוסר בשעה קבועה, גם אם מעט']],
    ['hal', 'לימוד הלכה', 'הלכה|הלכות|שולחן ערוך|משנה ברורה', ['שתי הלכות בכל יום', 'לסיים כל יום בסימון של ההלכה שנלמדה']],
    ['daily', 'הלימוד היומי שקבעתי', 'דף יומי|לימוד יומי|קביעות|קביעויות', ['ללמוד את הלימוד היומי לפני סדר ב׳', 'להשלים באותו שבוע כל יום שהוחמץ']],
    ['seder', 'שמירת הסדרים', 'איחרתי|איחור|סדר|החסרתי|חיסור', ['לצאת מהבית עשר דקות מוקדם יותר', 'להיכנס לכל סדר בזמן, שבוע ברצף']],
    ['dib', 'שמירת הדיבור', 'לשון הרע|רכילות|כעס|כעסתי|צעק|נפגע|דיבור', ['שעה ביום של זהירות מיוחדת בדיבור', 'לענות בנחת גם כשקשה']],
    ['ben', 'בין אדם לחברו ובבית', 'בבית|ילדים|חברותא|עזרתי|עזרה|ויתרתי', ['לעזור בבית בדבר קבוע אחד ביום', 'מילה טובה לאדם אחד בכל יום']]
  ];
  async function data() { var h = (await A.get('a:hn', {})) || {}; h.d = h.d || {}; h.ideas = h.ideas || []; h.sent = h.sent || {}; return h; }
  function topics(h) { var b = TP.map(function (x) { return { id: x[0], n: x[1] }; }); return (h.tp || b).filter(function (x) { return !x.off; }); }
  function all() { return TP.map(function (x) { return { id: x[0], n: x[1] }; }); }
  // מולא ביד: כתיבה, או סימון שלא הגיע משאלות החיזוק
  function written(o) { return !!o && !!(o.good || o.fix || o.t || Object.keys(o.r || {}).some(function (i) { return !(o.au || {})[i]; })); }
  function tpDef(id) { return TP.filter(function (x) { return x[0] === id; })[0]; }
  function V(v) { return v === 2 ? 'כן' : v === 1 ? 'חלקי' : v === 0 ? 'לא' : ''; }

  // מה כבר ידוע על היום מהרישומים: מוצע כתשובה, ולא נרשם בלי לחיצה
  function guess(id, k) {
    var d = SD.day(k), c = A.peek('a:conf') || {}; if (id === 'mus') { var a = MK.ofDay().filter(function (m) { return m.id === 'am' || m.id === 'pm'; }); if (!a.length) return null; var n = a.filter(function (m) { return MK.val(d, m); }).length; return n ? [n === a.length ? 2 : 1, 'מוסר סומן ' + n + ' מתוך ' + a.length] : null; }
    if (id === 'daily') { var g = (c.goals || []).filter(function (x) { return !x.off; }); if (!g.length) return null; var y = g.filter(function (x) { return (d.g || {})[x.id]; }).length; return [y === g.length ? 2 : y ? 1 : 0, y + ' מתוך ' + g.length + ' קביעויות סומנו']; }
    if (id === 'seder') { var l = SD.on(k).filter(function (s) { return s.kind !== 'flex'; }); if (!l.length) return null; var f = l.filter(function (s) { return SD.status(k, s) === 'full'; }).length, no = l.filter(function (s) { return SD.status(k, s) === 'none'; }).length; if (no === l.length) return null; return [f === l.length ? 2 : f ? 1 : 0, f + ' מתוך ' + l.length + ' סדרים מלאים']; }
    if (id === 'time') { if (HS.fill(k) === 'none') return null; var t = HS.totals(k), w = HS.cats().reduce(function (n, x) { return n + (x.waste ? t[x.id] || 0 : 0); }, 0); return [w < 30 ? 2 : w < 90 ? 1 : 0, w ? A.dur(w) + ' שעות של זמן שהלך, לפי בואו חשבון' : 'לא סומן זמן שהלך']; }
    return null;
  }
  async function save(k, f) { var h = await data(), o = h.d[k] = h.d[k] || {}; f(o); if (o.au) { Object.keys(o.au).forEach(function (i) { if (!o.r || o.r[i] == null) delete o.au[i]; }); if (!Object.keys(o.au).length) delete o.au; } if (o.r && !Object.keys(o.r).length) delete o.r; if (!Object.keys(o).filter(function (x) { return o[x] !== '' && o[x] != null; }).length) delete h.d[k]; await A.set('a:hn', h); }

  // רעיון אחר לאותה הצעה: מאותו נושא, ואחריו משאר הנושאים. n = כמה פעמים כבר ביקשו
  function other(x, n) {
    var id = x.tp || (/^(?:up|bed)$/.test(x.id) ? 'tef' : /^w/.test(x.id) ? 'time' : /^[la]/.test(x.id) ? 'seder' : /^(?:g|p|goal|test)/.test(x.id) ? 'daily' : (TP.filter(function (t) { return new RegExp(t[2]).test(x.t || ''); })[0] || ['time'])[0]), d = tpDef(id), l = (d ? d[3] : []).slice(); TP.forEach(function (t) { if (t !== d) l = l.concat(t[3]); });
    l = l.filter(function (s) { return s !== x.t; }); return l[n % l.length];
  }
  // ------------------------------------------------------------ הצעות: מהדירוגים ומהמילים של 14 הימים האחרונים
  async function suggest() {
    var h = await data(), t = A.hday(), ks = A.range(A.add(t, -13), t), o = [], kd = await KB.data(), have = function (id, i) { var sg = 'hn' + id + i; return kd.list.some(function (q) { return q.sg === sg && !q.off; }) || kd.no[sg] && A.num(t) - A.num(kd.no[sg]) < 14; };
    topics(h).forEach(function (tp) { var df = tpDef(tp.id), rs = ks.map(function (k) { return ((h.d[k] || {}).r || {})[tp.id]; }).filter(function (v) { return v != null; }), bad = rs.filter(function (v) { return v < 2; }).length, w = 0, why = '';
      if (df) { var rx = new RegExp(df[2]); ks.forEach(function (k) { var x = h.d[k]; if (x && rx.test([x.fix, x.t].filter(Boolean).join(' '))) w++; }); } if (rs.length >= 4 && bad >= Math.ceil(rs.length / 2)) why = '״' + tp.n + '״ לא היה מלא ב־' + bad + ' מתוך ' + rs.length + ' ימים'; else if (w >= 2) why = 'הנושא חזר בחשבון הנפש ' + w + ' פעמים בשבועיים האחרונים'; if (!why) return;
      var L = df ? df[3] : ['להתחזק ב' + tp.n + ', שבוע אחד']; for (var i = 0; i < L.length; i++) if (!have(tp.id, i)) { o.push({ id: 'hn' + tp.id + i, t: L[i], why: why, tp: tp.id }); break; } });
    // מי שלא קבע לימוד יומי
    var c = A.peek('a:conf') || {}; if (!(c.goals || []).some(function (g) { return !g.off; }) && !(A.peek('a:plan') || []).length && !kd.no.hnset) o.push({ id: 'hnset', t: 'לקבוע לימוד יומי קצר, ולסמן אותו בכל יום', why: 'עוד לא נקבע לימוד יומי', go: 'plan' }); return o;
  }

  // ------------------------------------------------------------ חשבון נפש
  async function dayHtml(k) {
    var h = await data(), o = h.d[k] || {}, r = o.r || {}, t = A.hday(); return '<section class="a-card" id="hn-day"><div class="dn-h"><button type="button" class="a-btn is-i" data-hnn="-1" title="יום קודם">›</button><b>' + A.esc(A.dayTitle(k)) + '</b><button type="button" class="a-btn is-i" data-hnn="1" title="יום הבא"' + (k >= t ? ' disabled' : '') + '>‹</button></div>' +
      topics(h).map(function (x) { var g = r[x.id] == null ? guess(x.id, k) : null; return '<div class="kb-r"><div class="kb-m"><b>' + A.esc(x.n) + '</b>' + (g ? '<small class="muted">' + A.esc(g[1]) + ' <button type="button" class="a-link" data-hnv="' + g[0] + '" data-id="' + A.esc(x.id) + '">לסמן ״' + V(g[0]) + '״</button></small>' : (o.au || {})[x.id] ? '<small class="muted">לפי שאלות החיזוק. לחיצה משנה</small>' : '') + '</div><span class="a-seg">' + [2, 1, 0].map(function (v) { return '<button type="button" data-hnv="' + v + '" data-id="' + A.esc(x.id) + '" class="' + (r[x.id] === v ? 'is-on' : '') + '" aria-pressed="' + (r[x.id] === v) + '">' + V(v) + '</button>'; }).join('') + '</span></div>'; }).join('') +
      '<div class="a-form hn-f"><label>מה היה טוב היום <textarea rows="2" maxlength="1500" data-hnt="good">' + A.esc(o.good || '') + '</textarea></label><label>מה לתקן <textarea rows="2" maxlength="1500" data-hnt="fix">' + A.esc(o.fix || '') + '</textarea></label><label>כתיבה חופשית <textarea rows="4" maxlength="6000" data-hnt="t">' + A.esc(o.t || '') + '</textarea></label></div><p class="f-src"><button type="button" class="a-link" data-hna="topics">בחירת הנושאים</button> <button type="button" class="a-link" data-hna="hes">בואו חשבון של היום הזה</button></p><p class="muted">נשמר מעצמו, במחשב הזה בלבד, ונכלל בגיבוי. אפשר להוסיף סיסמת כניסה לתוסף בהגדרות.</p></section>';
  }
  function stats(h, ks) { return topics(h).map(function (x) { var v = ks.map(function (k) { return ((h.d[k] || {}).r || {})[x.id]; }), s = v.filter(function (q) { return q != null; }); return { x: x, v: v, n: s.length, y: s.filter(function (q) { return q === 2; }).length, p: s.filter(function (q) { return q === 1; }).length, pct: s.length ? Math.round(100 * s.reduce(function (a, b) { return a + b; }, 0) / (2 * s.length)) : null }; }); }
  var RG = { v: 'm30', f: '', z: '' };
  function span(h, t) { var m = A.month(t, (A.peek('a:conf') || {}).calendar).keys, ds = Object.keys(h.d).sort(); if (RG.v === 'w') return { f: A.add(t, -A.wd(t)), z: t }; if (RG.v === 'mon') return { f: m[0], z: t }; if (RG.v === 'pm') { var p = A.month(A.add(m[0], -1), (A.peek('a:conf') || {}).calendar).keys; return { f: p[0], z: p[p.length - 1] }; } if (RG.v === 'all') return { f: ds[0] && ds[0] < t ? ds[0] : t, z: t }; if (RG.v === 'x' && RG.f && RG.z) return RG.f <= RG.z ? { f: RG.f, z: RG.z } : { f: RG.z, z: RG.f }; return { f: A.add(t, -29), z: t }; }
  function rangeHtml(R) { return '<p class="f-src"><label>טווח <select id="hn-rg">' + PL.opts([['m30', '30 הימים האחרונים'], ['w', 'השבוע'], ['mon', 'החודש'], ['pm', 'החודש שעבר'], ['all', 'הכול'], ['x', 'בחירת תאריכים']], RG.v) + '</select></label>' + (RG.v === 'x' ? ' <label>מ־ <input type="date" id="hn-rf" value="' + R.f + '"></label> <label>עד <input type="date" id="hn-rz" value="' + R.z + '"></label>' : '') + ' <span class="muted">' + A.esc(A.heb(R.f) + ' – ' + A.heb(R.z)) + '</span></p>'; }
  async function trackHtml() {
    var h = await data(), t = A.hday(), R = span(h, t), ks = A.range(R.f, R.z), prev = A.range(A.add(R.f, -ks.length), A.add(R.f, -1)), S = stats(h, ks), P = stats(h, prev), past = Object.keys(h.d).filter(function (k) { return k >= R.f && k <= R.z; }).sort().reverse();
    return '<section class="a-card" id="hn-tr"><h3>מעקב</h3>' + rangeHtml(R) + (S.some(function (s) { return s.n; }) ? S.map(function (s, i) { var d = s.pct != null && P[i].pct != null ? s.pct - P[i].pct : null; return '<div class="kb-r"><div class="kb-m"><b>' + A.esc(s.x.n) + '</b>' + (s.n ? '<div class="dl-bar"><i style="width:' + s.pct + '%"></i></div><small class="muted">' + s.pct + '%, כן ב־' + s.y + ' וחלקי ב־' + s.p + ' מתוך ' + s.n + ' ימים שסומנו' + (d ? ' · ' + (d > 0 ? 'עלייה' : 'ירידה') + ' של ' + Math.abs(d) + '% מהתקופה הקודמת' : '') + '</small>' : '<small class="muted">עוד לא סומן</small>') + '</div><span class="kb-w">' + s.v.slice(-14).map(function (v, j) { return '<i class="' + (v === 2 ? 'is-y' : v === 1 ? 'is-p' : v === 0 ? 'is-n' : '') + '" title="' + A.esc(A.dayTitle(ks[Math.max(0, ks.length - 14) + j]) + (v == null ? '' : ': ' + V(v))) + '"></i>'; }).join('') + '</span></div>'; }).join('') : '<p class="muted">אחרי כמה ימים של חשבון נפש יופיע כאן מעקב לכל נושא.</p>') + '</section>' +
      '<section class="a-card" id="hn-past"><h3>מה כתבתי</h3>' + (past.map(function (k) { var o = h.d[k]; return '<details class="hn-p"><summary>' + A.esc(A.dayTitle(k)) + '</summary>' + [['good', 'טוב'], ['fix', 'לתקן'], ['t', '']].filter(function (x) { return o[x[0]]; }).map(function (x) { return '<p>' + (x[1] ? '<b>' + x[1] + ':</b> ' : '') + A.esc(o[x[0]]).replace(/\n/g, '<br>') + '</p>'; }).join('') + '<p><button type="button" class="a-link" data-hnd="' + k + '">לפתיחת היום</button></p></details>'; }).join('') || '<p class="muted">עוד לא נכתב כלום.</p>') + '</section><p><button type="button" class="a-btn" data-hna="exp">' + IC('exp') + 'יצוא חשבון הנפש והקבלות</button></p>';
  }
  async function ideasHtml() {
    var h = await data(), kd = await KB.data(), mine = h.ideas; return '<section class="a-card" id="hn-id"><h3>הרעיונות ששמרתי</h3>' + (mine.map(function (x) { return '<div class="kb-r"><div class="kb-m"><b>' + A.esc(x.t) + '</b><small class="muted">' + A.esc(A.heb(x.at)) + (h.sent[x.t] ? ' · נשלח' : '') + '</small></div><button type="button" class="a-btn is-s" data-hni="take" data-id="' + x.id + '">לקבל</button>' + (h.sent[x.t] ? '' : '<button type="button" class="a-link" data-hni="send" data-id="' + x.id + '">שיתוף הרעיון</button>') + '<button type="button" class="a-x" data-hni="del" data-id="' + x.id + '" title="מחיקה" aria-label="מחיקה">' + IC('x') + '</button></div>'; }).join('') || '<p class="muted">רעיון לקבלה לתקופה אחרת אפשר לשמור כאן.</p>') + '<p class="f-src"><input type="text" id="hn-new" maxlength="200" placeholder="רעיון לקבלה"><button type="button" class="a-btn is-s" data-hni="add">שמירה</button></p></section>' +
      '<section class="a-card" id="hn-lib"><h3>הצעות לפי נושא</h3>' + TP.map(function (x) { return '<details><summary>' + x[1] + '</summary>' + x[3].map(function (s, i) { var on = kd.list.some(function (q) { return q.t === s && !q.off; }); return '<div class="kb-r"><div class="kb-m"><b>' + A.esc(s) + '</b></div>' + (on ? '<span class="muted">פעילה</span>' : '<button type="button" class="a-btn is-s" data-hnl="' + x[0] + '|' + i + '">לקבל</button>') + '</div>'; }).join('') + '</details>'; }).join('') + '</section>';
  }

  // ------------------------------------------------------------ פעולות
  async function topicsDialog() {
    var h = await data(), l = (h.tp || TP.map(function (x) { return { id: x[0], n: x[1] }; })).map(function (x) { return Object.assign({}, x); });
    var r = await A.dialog('הנושאים בחשבון הנפש', '<div id="hn-tl"></div><p class="f-src"><input type="text" id="hn-tn" maxlength="60" placeholder="נושא נוסף"><button type="button" class="a-btn is-s" data-ta="1">הוספה</button></p>', [['ביטול', ''], ['שמירה', 'ok']], function (b) { var draw = function () { b.querySelector('#hn-tl').innerHTML = l.map(function (x, i) { return '<div class="ch-r"><label class="sd-inl"><input type="checkbox" class="sw" data-ti="' + i + '"' + (x.off ? '' : ' checked') + '> ' + A.esc(x.n) + '</label>' + (tpDef(x.id) ? '' : '<button type="button" class="a-x" data-tx0="' + i + '" title="מחיקה" aria-label="מחיקה">' + IC('x') + '</button>') + '</div>'; }).join(''); }; draw();
      b.addEventListener('change', function (e) { if (e.target.dataset.ti) l[+e.target.dataset.ti].off = !e.target.checked || undefined; }); b.addEventListener('click', function (e) { var x = e.target.closest('[data-tx0]'); if (x) { l.splice(+x.dataset.tx0, 1); return draw(); } if (e.target.closest('[data-ta]')) { var i = b.querySelector('#hn-tn'), v = i.value.trim(); if (v) { l.push({ id: A.uid('t'), n: v }); i.value = ''; draw(); } } }); });
    if (r.v !== 'ok') return; h = await data(); h.tp = l; await A.set('a:hn', h); A.refresh();
  }
  // שיתוף רעיון: רק הטקסט שמוצג בחלונית. ציון של ההצלחה רק אם סומן
  async function share(t) {
    if (await KB.mailed()) return; var kd = await KB.data(), k = kd.list.filter(function (x) { return x.t === t; })[0], rt = k ? KB.rate(kd, k) : null, r = await A.dialog('שיתוף רעיון לקבלה', '<div class="a-form"><label>מה יישלח <textarea id="hn-sh" rows="3" maxlength="300">' + A.esc(t) + '</textarea></label>' + (rt ? '<label class="sd-inl"><input type="checkbox" id="hn-sr"> לצרף, בלי שום פרט מזהה, באיזה חלק מהימים הצלחתי (' + Math.round(100 * rt.y / rt.n) + '%), כדי לדעת אילו הצעות מועילות</label>' : '') + '<p class="muted">הרעיון מתפרסם לכולם, בלי שם. לא נשלח דבר מחשבון הנפש, מהסימונים או מהרישומים. לא כותבים כאן פרטים אישיים.</p></div>', [['ביטול', ''], ['שליחה', 'ok']]); if (r.v !== 'ok') return;
    var v = PL.val(r.box, '#hn-sh'); if (!v) return; var ok = await AW.sendFb('רעיון לקבלה: ' + v + (rt && PL.val(r.box, '#hn-sr') ? '\nהצלחה: ' + Math.round(100 * rt.y / rt.n) + '%' : ''), 'רעיון לקבלה'); if (ok === false) return; var h = await data(); h.sent[t] = 1; await A.set('a:hn', h); A.refresh();
  }
  async function exp() {
    var t = A.hday(), r = await A.dialog('יצוא: בן עליה', '<div class="a-form"><label>מתאריך <input type="date" id="hx-f" value="' + A.month(t, (A.peek('a:conf') || {}).calendar).keys[0] + '"></label><label>עד <input type="date" id="hx-t" value="' + t + '"></label>' + [['sum', 'סיכום לכל נושא'], ['days', 'הסימונים של כל יום'], ['tx', 'מה שכתבתי'], ['kab', 'הקבלות והעמידה בהן']].map(function (x) { return '<label class="sd-inl"><input type="checkbox" data-hx0="' + x[0] + '" checked> ' + x[1] + '</label>'; }).join('') + '<label>צורה <select id="hx-k">' + PL.opts([['docx', 'וורד'], ['xlsx', 'אקסל'], ['print', 'הדפסה / PDF'], ['html', 'HTML']], 'docx') + '</select></label></div>', [['ביטול', ''], ['יצוא', 'ok']]); if (r.v !== 'ok') return;
    var f = PL.val(r.box, '#hx-f'), z = PL.val(r.box, '#hx-t'); if (!f || !z) return A.toast('צריך לבחור תאריכים', 'error'); if (f > z) { var q = f; f = z; z = q; } var ks = A.range(f, z), on = [].slice.call(r.box.querySelectorAll('[data-hx0]:checked')).map(function (x) { return x.dataset.hx0; }), T = await tables(ks, on), kd = PL.val(r.box, '#hx-k'), nm = 'אברך - בן עליה - ' + PL.label(ks); if (!T.length) return A.toast('לא נבחר מה ליצא', 'error');
    if (kd === 'docx') return EX.save(nm + '.docx', EX.docx('בן עליה', PL.label(ks), T)); if (kd === 'xlsx') return EX.save(nm + '.xlsx', EX.xlsx(T.map(function (x) { return { name: x.t, freeze: 3, heads: [2], widths: x.h.map(function (h) { return /נושא|קבלה|טוב|לתקן|כתיבה/.test(h) ? 34 : 14; }), rows: [EX.plain(x.t), EX.plain(PL.label(ks)), x.h].concat(x.r, [[]], EX.credit()) }; })));
    EX.output(kd, nm, '<h1>בן עליה</h1><p>' + A.esc(PL.label(ks)) + '</p>' + T.map(EX.tblHtml).join(''));
  }
  async function tables(ks, on) {
    var h = await data(), kd = await KB.data(), o = [], tp = topics(h), D = ks.filter(function (k) { return h.d[k]; }), dt = function (k) { return A.DOWS[A.wd(k)] + ' ' + A.heb(k, true); }; if (on.indexOf('sum') >= 0) o.push({ t: 'סיכום לכל נושא', h: ['נושא', 'כן', 'חלקי', 'לא', 'אחוז'], r: stats(h, ks).filter(function (s) { return s.n; }).map(function (s) { return [s.x.n, s.y, s.p, s.n - s.y - s.p, s.pct + '%']; }) });
    if (on.indexOf('days') >= 0) o.push({ t: 'הסימונים', h: ['תאריך'].concat(tp.map(function (x) { return x.n; })), r: D.filter(function (k) { return h.d[k].r; }).map(function (k) { return [dt(k)].concat(tp.map(function (x) { return V(h.d[k].r[x.id]); })); }) });
    if (on.indexOf('tx') >= 0) o.push({ t: 'חשבון הנפש', h: ['תאריך', 'טוב', 'לתקן', 'כתיבה'], r: D.filter(function (k) { var x = h.d[k]; return x.good || x.fix || x.t; }).map(function (k) { return [dt(k), h.d[k].good || '', h.d[k].fix || '', h.d[k].t || '']; }) });
    if (on.indexOf('kab') >= 0) o.push({ t: 'הקבלות', h: ['קבלה', 'מתי', 'עמדתי', 'לא עמדתי', 'לא סומן'], r: kd.list.map(function (x) { var l = ks.filter(function (k) { return k <= A.hday() && KB.on(Object.assign({}, x, { off: 0 }), k); }), y = l.filter(function (k) { return KB.mark(kd, k, x.id) === 1; }).length, n = l.filter(function (k) { return KB.mark(kd, k, x.id) === -1; }).length; return [x.t, KB.daysText(x), y, n, l.length - y - n]; }) }); return o;
  }
  async function html(tab) { DAY = DAY && DAY <= A.hday() ? DAY : A.hday(); await PL.loadAll([DAY]); return tab === 'day' ? dayHtml(DAY) : tab === 'tr' ? trackHtml() : ideasHtml(); }
  async function click(e, setTab) {
    var b = e.target.closest('[data-hnn],[data-hnv],[data-hna],[data-hnd],[data-hni],[data-hnl]'); if (!b) return false; var q = b.dataset;
    if (q.hnn) { DAY = A.add(DAY, +q.hnn); await A.refresh(); } else if (q.hnd) { DAY = q.hnd; setTab('day'); await A.refresh(); }
    else if (q.hnv) { await save(DAY, function (o) { o.r = o.r || {}; if (o.au) delete o.au[q.id]; if (o.r[q.id] === +q.hnv) delete o.r[q.id]; else o.r[q.id] = +q.hnv; }); await A.refresh(); }
    else if (q.hna === 'topics') await topicsDialog(); else if (q.hna === 'hes') await A.go('hesbon', { day: DAY }); else if (q.hna === 'exp') await exp();
    else if (q.hnl) { var p = q.hnl.split('|'); await KB.edit({ t: tpDef(p[0])[3][+p[1]], sg: 'hn' + p[0] + p[1] }); }
    else if (q.hni) { var h = await data(), x = h.ideas.filter(function (i) { return i.id === q.id; })[0]; if (q.hni === 'add') { var v = (A.$('hn-new') || {}).value; v = String(v || '').trim(); if (!v) return true; h.ideas.unshift({ id: A.uid('i'), t: v, at: A.hday() }); await A.set('a:hn', h); await A.refresh(); } else if (q.hni === 'take') await KB.edit({ t: x.t }); else if (q.hni === 'send') await share(x.t); else { h.ideas = h.ideas.filter(function (i) { return i !== x; }); await A.set('a:hn', h); await A.refresh(); } } return true;
  }
  async function change(e) { var id = e.target.id; if (id === 'hn-rg' || id === 'hn-rf' || id === 'hn-rz') { if (id === 'hn-rg') { var R0 = span(await data(), A.hday()); RG.v = e.target.value; if (RG.v === 'x' && !RG.f) { RG.f = R0.f; RG.z = R0.z; } } else RG[id === 'hn-rf' ? 'f' : 'z'] = e.target.value; await A.refresh(); return true; } var f = e.target.dataset.hnt; if (!f) return false; var v = e.target.value.trim(); await save(DAY, function (o) { if (v) o[f] = v; else delete o[f]; }); return true; }
  // תזכורת בעמוד הבית: רק למי שכבר משתמש בחשבון הנפש
  async function alert() { var h = await data(), t = A.hday(); if (written(h.d[t]) || new Date().getHours() < 20 || !Object.keys(h.d).some(function (k) { return A.num(t) - A.num(k) < 8; })) return null; return { id: 'hn', go: 'kab', f: '#hn-day', h: 'חשבון הנפש של היום עוד לא נכתב' }; }
  return { all: all, written: written, html: html, click: click, change: change, suggest: suggest, other: other, data: data, alert: alert, topics: topics, stats: stats, tables: tables, save: save, guess: guess };
})();
