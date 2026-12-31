/* אברך — לימוד בשקיעות: קובעים מה לומדים וכמה זמן, ולומדים מול מסך שקט. מחשבה שמפריעה נרשמת בשורה אחת ומחכה לסוף.
   בסיום: סיכום קצר ל״מה למדתי״, ותזכורות לחזור על הנלמד.
   x:foc = הלימוד שפועל { what, ref: המקום בספר, hide: בלי שעון בפינה, m: דקות או 0, at, acc, th: [מחשבות], tm: הטיימר הופעל מכאן, rang }. a:foc = [{ k, t, what, p: דקות שתוכננו, m: דקות בפועל, th: מספר מחשבות }] */
'use strict';

var FC = (function () {
  var cur = null, iv = null, form = { what: '', m: 45 };
  function el(r) { return (r.acc || 0) + (r.at ? Date.now() - r.at : 0); }
  function clock(ms) { var s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600); return (h ? h + ':' + A.pad(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + A.pad(s % 60); }
  function on() { return !!(cur && cur.at) && !A.hidden('focus'); }
  function mini() { return (A.peek('a:conf') || {}).fcMini !== false; }
  async function log() { return (await A.get('a:foc', [])) || []; }
  function save() { return A.set('x:foc', cur); }
  // דקות עד סוף הסדר שפועל עכשיו
  function left() { var k = A.today(), n = A.nowMin(), o = 0; if (A.keyOf(new Date()) !== k) n += 1440; SD.on(k).forEach(function (s) { s = SD.eff(k, s); var a = A.toMin(s.from), b = A.toMin(s.to); if (s.kind === 'flex' || a == null || b == null) return; if (b < a) b += 1440; if (n >= a && n < b) o = Math.max(o, b - n); }); return o; }

  async function start() {
    if (cur) { cur.hide = cur.min = false; await save(); return paint(); } var x = await A.get('a:run', null), bk = form.ref === false ? null : await BK.current(); cur = { ref: bk && bk.b ? bk : undefined, what: form.what, m: form.m === 'end' ? left() : +form.m, at: Date.now(), acc: 0, th: [], tm: !x }; if (!x) await AW.timer('start'); await save(); paint();
  }
  function paint() {
    var o = A.$('fc-ov'); if (cur && cur.hide) { if (o) o.remove(); if (!iv) iv = setInterval(tick, 1000); return; } if (!cur) { if (o) o.remove(); clearInterval(iv); iv = null; return; } if (!o) { o = document.createElement('div'); o.id = 'fc-ov'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'לימוד בשקיעות'); document.body.appendChild(o); o.addEventListener('click', function (e) { click(e).catch(ER.log); }); o.addEventListener('keydown', function (e) { if (e.target.id === 'fc-th' && e.key === 'Enter') { e.preventDefault(); think(e.target).catch(ER.log); } }); }
    o.innerHTML = '<div class="fc-in"><p class="fc-w" data-i18n-skip>' + A.esc(cur.what || '') + '</p><p class="fc-c ltr" id="fc-c" role="timer"></p><div class="fc-p"><i id="fc-p"></i></div><p class="fc-n" id="fc-n" role="status"></p><p class="fc-b"><button type="button" class="a-btn" data-fc="pause">' + (cur.at ? 'הפסקה' : 'חזרה ללימוד') + '</button><button type="button" class="a-btn is-pri" data-fc="end">סיום</button></p><label class="fc-t">עלתה מחשבה אחרת? כותבים, Enter, וממשיכים ללמוד. היא תחכה לסוף.<input type="text" id="fc-th" maxlength="200" autocomplete="off"></label><p class="muted" id="fc-l">' + tl() + '</p><p><button type="button" class="a-link" data-fc="min">להקטין, והשעון ממשיך</button></p></div>'; o.classList.toggle('is-min', !!cur.min);
    if (cur.min) o.innerHTML = '<button type="button" class="a-btn" data-fc="max" title="חזרה ללימוד">' + IC('clock') + '<span id="fc-c" class="ltr"></span></button><button type="button" class="a-x" data-fc="hide" title="להסתיר את השעון. הלימוד נמשך" aria-label="להסתיר את השעון. הלימוד נמשך">' + IC('x') + '</button>'; if (!iv) iv = setInterval(tick, 1000); tick();
  }
  function tl() { return cur.th.length ? PL.cnt(cur.th.length, 'מחשבה אחת מחכה', 'מחשבות מחכות') : ''; }
  function tick() {
    if (!cur) return; var e = el(cur), t = cur.m * 60000, c = A.$('fc-c'), p = A.$('fc-p'), n = A.$('fc-n'); if (c) c.textContent = clock(t && e < t ? t - e : e); if (p) p.style.width = (t ? Math.min(100, e / t * 100) : 0) + '%'; if (n) n.textContent = !cur.at ? 'בהפסקה' : t && e >= t ? 'הגעתם ליעד. אפשר להמשיך, ואפשר לסיים.' : '';
    if (t && e >= t && !cur.rang) { cur.rang = 1; save(); AL.play('soft', 1); if (document.hidden) A.raw('notifications.sendSystem', { title: 'לימוד בשקיעות', body: 'הגעתם ליעד: ' + PL.cnt(cur.m, 'דקה', 'דקות') }); }
  }
  async function think(i) { var v = i.value.trim(); if (!v) return; cur.th.push(v); i.value = ''; await save(); A.$('fc-l').textContent = tl(); }
  async function click(e) {
    var b = e.target.closest('[data-fc]'); if (!b) return false; var a = b.dataset.fc; if (a === 'start') { await start(); return true; } if (!cur) return true;
    if (a === 'min' || a === 'max') { cur.min = a === 'min'; cur.hide = cur.min && !mini(); await save(); paint(); } if (a === 'hide') { cur.hide = true; await save(); paint(); A.toast('הלימוד נמשך. חוזרים אליו בעמוד ״לימוד בשקיעות״'); } if (a === 'pause') { if (cur.at) { cur.acc = el(cur); cur.at = 0; if (cur.tm) await AW.timer('pause'); } else { cur.at = Date.now(); if (cur.tm) await AW.timer('resume'); } await save(); paint(); } if (a === 'end') await end(); return true;
  }
  async function end() {
    var c = cur, m = Math.round(el(c) / 60000), th = c.th;
    var r = await A.dialog('סיום הלימוד', '<div class="a-form"><p><b>' + (m ? PL.cnt(m, 'דקה אחת', 'דקות') + ' של לימוד.' : 'פחות מדקה.') + '</b></p><label>מה למדתי <input type="text" id="fc-w" maxlength="200" value="' + A.esc(c.what) + '"></label><label>סיכום במשפט או שניים. כדאי לנסות קודם בעל פה, בלי להסתכל בספר <textarea id="fc-s" rows="3" maxlength="1500"></textarea></label><div><b>להזכיר לי לחזור על זה</b><div class="chips">' + [[1, 'מחר'], [7, 'בעוד שבוע'], [30, 'בעוד חודש']].map(function (x) { return '<label class="chip"><input type="checkbox" data-fr="' + x[0] + '">' + x[1] + '</label>'; }).join('') + '</div></div>' +
      (th.length ? '<div><b>המחשבות שחיכו</b><p class="muted">מה שמסומן נכנס למשימות של היום.</p>' + th.map(function (t, i) { return '<label class="sd-inl"><input type="checkbox" data-ft="' + i + '" checked> <span data-i18n-skip>' + A.esc(t) + '</span></label>'; }).join('') + '</div>' : '') + '</div>', [['להמשיך ללמוד', ''], ['לכבות בלי לשמור', 'drop'], ['סיום ושמירה', 'ok']]); if (r.v === 'drop') { if (await A.confirm('כיבוי בלי שמירה', 'הזמן והמחשבות של הלימוד הזה לא יישמרו. לכבות?')) { await stop(true); A.refresh(); } return; } if (r.v !== 'ok') return;
    var w = PL.val(r.box, '#fc-w'), s = PL.val(r.box, '#fc-s'), k = A.today(), T = (await A.get('a:tasks', [])) || [], n0 = T.length; cur = null; await A.set('x:foc', null); paint(); if (c.tm) { if (!c.at) await AW.timer('resume'); await AW.timer('stop'); }
    if (w || s) await SD.edit(k, function (d) { d.w = d.w || {}; d.w['*'] = (d.w['*'] ? d.w['*'] + '\n' : '') + [w, s].filter(Boolean).join(': '); });
    r.box.querySelectorAll('[data-fr]:checked').forEach(function (x) { T.push(MEM.task(c.ref, w || 'הלימוד של ' + A.heb(k), s, A.add(k, +x.dataset.fr))); }); r.box.querySelectorAll('[data-ft]:checked').forEach(function (x) { T.push({ id: A.uid('t'), t: th[+x.dataset.ft], due: k }); }); if (T.length > n0) await A.set('a:tasks', T);
    if (m || s) { var l = await log(), it = { k: k, t: A.hhmm(A.nowMin()), what: w, p: c.m, m: m, th: th.length }; if (s) it.s = s; if (c.ref) it.ref = c.ref; l.unshift(it); await A.set('a:foc', l.slice(0, 1000)); } form.what = w; A.toast('הלימוד נשמר ב״מה למדתי״', 'ok'); A.refresh();
  }
  // כיבוי: drop — בלי לשמור כלום. אחרת הזמן שנלמד נרשם, בלי סיכום
  async function stop(drop) {
    if (!cur) return; var c = cur, m = Math.round(el(c) / 60000); cur = null; await A.set('x:foc', null); paint(); if (c.tm && (await A.get('a:run', null))) { if (drop) await A.set('a:run', null); else { if (!c.at) await AW.timer('resume'); await AW.timer('stop'); } }
    if (!drop && m) { var l = await log(); l.unshift({ k: A.today(), t: A.hhmm(A.nowMin()), what: c.what, p: c.m, m: m, th: c.th.length, ref: c.ref }); await A.set('a:foc', l.slice(0, 1000)); }
  }
  // העמוד הוסתר מהתפריט: כל מה ששייך אליו נכבה
  A.onSet(function (k) { if (k === 'a:conf' && cur && A.hidden('focus')) stop().then(function () { A.toast('״לימוד בשקיעות״ הוסתר, והלימוד שפעל נסגר ונשמר'); }).catch(ER.log); });

  // הצעה לפי מה שנרשם: שלושה לימודים רצופים שהגיעו ליעד → קצת יותר. שניים שנקטעו → קצת פחות
  function advise(l) { var q = l.filter(function (x) { return x.p; }).slice(0, 3), ok = function (x) { return x.m >= x.p; }; if (q.length === 3 && q.every(ok)) return 'שלושת הלימודים האחרונים הגיעו ליעד. אפשר לנסות יעד ארוך יותר.'; if (q.length > 1 && !ok(q[0]) && !ok(q[1])) return 'שני הלימודים האחרונים נעצרו לפני היעד. אפשר להתחיל ביעד קצר יותר, ולהאריך בהדרגה.'; return ''; }
  function stats(l) { l = l.filter(function (x) { return !x.nt; }); var a = A.add(A.today(), -6), z = A.add(A.today(), -13), W = l.filter(function (x) { return x.k >= a; }), P = l.filter(function (x) { return x.k >= z && x.k < a; }), S = function (q) { return q.reduce(function (n, x) { return n + x.m; }, 0); }; return { n: W.length, m: S(W), max: W.reduce(function (n, x) { return Math.max(n, x.m); }, 0), prev: S(P), th: W.length ? Math.round(W.reduce(function (n, x) { return n + (x.th || 0); }, 0) / W.length * 10) / 10 : 0 }; }
  async function render(e) {
    await SD.load([A.today()]); var bk = await BK.current(); if (bk && !bk.b) bk = null; var l = await log(), s = stats(l), lf = left(), ad = advise(l), last = l.map(function (x) { return x.what; }).filter(function (x, i, z) { return x && z.indexOf(x) === i; }).slice(0, 6); if (form.m === 'end' && !lf) form.m = 45;
    var box = function (t, v) { return '<div><b class="ltr">' + v + '</b><small class="muted">' + t + '</small></div>'; };
    e.innerHTML = '<div class="a-head"><h2>' + A.esc(A.titleOf('focus')) + '</h2></div><section class="a-card" id="fc-new"><h3>להתחיל ללמוד</h3><div class="a-form"><label>מה לומדים עכשיו? <input type="text" id="fc-what" maxlength="200" list="fc-dl" autocomplete="off" value="' + A.esc(form.what) + '"></label><datalist id="fc-dl">' + last.map(function (x) { return '<option value="' + A.esc(x) + '">'; }).join('') + '</datalist><label>כמה זמן <select id="fc-m">' + PL.opts([['25', '25 דק׳'], ['45', '45 דק׳'], ['60', 'שעה']].concat(lf ? [['end', 'עד סוף הסדר']] : [['90', 'שעה וחצי']], [['0', 'בלי יעד']]), String(form.m)) + '</select></label>' + (bk && !cur ? '<label class="sd-inl"><input type="checkbox" class="sw" id="fc-bk"' + (form.ref === false ? '' : ' checked') + '> <span>לשייך לספר הפתוח:</span> <span data-i18n-skip>' + A.esc(BK.name(bk)) + '</span></label>' : '') + '</div><p class="f-src"><button type="button" class="a-btn is-pri" data-fc="start">' + (cur ? 'חזרה ללימוד' : 'התחלה') + '</button>' + (cur ? '<button type="button" class="a-btn" data-fc="end">סיום או כיבוי</button>' : '') + '</p><p><label class="sd-inl"><input type="checkbox" class="sw" id="fc-mn"' + (mini() ? ' checked' : '') + '> <span>שעון קטן בפינה כשיוצאים מהמסך השקט</span></label></p><p class="muted">נפתח מסך שקט עם שעון. חלונית של שיחה נכנסת לא קופצת, חוץ ממי שסומן ״לצלצל גם בזמן הסדרים״. הזמן נרשם בטיימר.</p></section>' +
      '<section class="a-card" id="fc-st"><h3>השבוע האחרון</h3>' + (s.n ? '<div class="fc-g">' + box('זמן לימוד', A.dur(s.m)) + box('פעמים', s.n) + box('הרצף הארוך ביותר', A.dur(s.max)) + box('מחשבות שהפריעו, בממוצע', s.th) + '</div>' + (s.prev ? '<p class="muted">בשבוע שלפניו: <span class="ltr">' + A.dur(s.prev) + '</span></p>' : '') + (ad ? '<p>' + ad + '</p>' : '') : '<p class="muted">אחרי הלימוד הראשון יופיעו כאן הזמן, הרצף הארוך ביותר והשוואה לשבוע הקודם.</p>') + '</section>' +
      (l.length ? '<section class="a-card" id="fc-log"><h3>מה שנלמד</h3>' + l.slice(0, 20).map(function (x) { return '<div class="ch-r"><div class="kb-m"><b data-i18n-skip>' + A.esc(x.what || 'לימוד') + '</b><small class="muted">' + A.esc(A.heb(x.k) + ', ' + x.t) + ' · <span class="ltr">' + A.dur(x.m) + '</span></small></div></div>'; }).join('') + '</section>' : '');
    e.onclick = function (x) { click(x).catch(ER.log); }; e.oninput = function (x) { if (x.target.id === 'fc-what') form.what = x.target.value.trim(); }; e.onchange = async function (x) { if (x.target.id === 'fc-m') form.m = x.target.value; if (x.target.id === 'fc-bk') form.ref = x.target.checked ? undefined : false; if (x.target.id === 'fc-mn') { var c = await A.get('a:conf', {}); if (x.target.checked) delete c.fcMini; else c.fcMini = false; await A.set('a:conf', c); if (cur && cur.min) { cur.hide = !x.target.checked; await save(); paint(); } } };
  }
  async function boot() { var x = await A.get('x:foc', null); if (!x) return; if (x.at && Date.now() - x.at > 6 * 36e5) { x.acc = Math.min(el(x), Math.max(x.m, 60) * 60000); x.at = 0; } cur = x; if (A.hidden('focus')) return stop(); cur.min = true; cur.hide = cur.hide || !mini(); paint(); }
  A.page({ id: 'focus', title: 'לימוד בשקיעות', render: render });
  return { on: on, boot: boot, stop: stop, stats: stats, advise: advise, cur: function () { return cur; } };
})();
