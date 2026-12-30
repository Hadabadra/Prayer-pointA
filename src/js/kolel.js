/* אברך — עמוד כוללים: הכוללים שהמשתמש שומר, המאגר שנבנה מפניות המשתמשים (js/kolel-data.js), ומקומות שמחפשים בהם כולל.
   המאגר של ״מקום שליבו חפץ״ אינו מתפרסם לציבור לפי בקשת המפעילים, ולכן אינו מועתק לכאן — רק הדרך אליהם. */
'use strict';

var KO = (function () {
  var F = [['name', 'שם המקום'], ['kind', 'סוג: כולל, ישיבה, או שניהם'], ['city', 'עיר'], ['area', 'שכונה וכתובת'], ['learn', 'מה לומדים עכשיו'], ['past', 'מה למדו בעבר'], ['next', 'מה ילמדו בהמשך'], ['groups', 'חבורות בתוך המקום. חבורה בכל שורה: שם | מה לומדים | ראש החבורה | שעות | מיקום'], ['sched', 'סדר היום הכללי'], ['hours', 'סדרים ושעות'], ['days', 'ימים'], ['pay', 'מלגה'], ['head', 'ראש הכולל או ראש הישיבה'], ['phone', 'טלפון של המקום'], ['mail', 'מייל של המקום'], ['note', 'הערות']];
  var LIBO = 'https://www.matara.pro/nedarimplus/Forms/1256.html', IDX = 'https://index.parashat.co.il/places/category/colels/', q = '', kd = '';
  // חבורות בתוך מקום אחד (כמו במיר ובגרטלר): שורה לכל חבורה, והפרטים מופרדים ב־|
  function subs(k) { return String(k.groups || '').split('\n').map(function (l) { var p = l.split('|').map(function (x) { return x.trim(); }); return { n: p[0], learn: p[1] || '', head: p[2] || '', hours: p[3] || '', place: p[4] || '' }; }).filter(function (g) { return g.n; }); }
  function subsHtml(k) { var l = subs(k); return l.length ? '<details class="ko-s" open><summary><b>חבורות</b> <span class="muted">(' + l.length + ')</span></summary>' + l.map(function (g, i) { return '<div class="ch-r"><div class="kb-m"><b data-i18n-skip>' + A.esc(g.n) + '</b><small class="muted" data-i18n-skip>' + A.esc([g.learn, g.head, g.hours, g.place].filter(Boolean).join(' · ')) + '</small></div><button type="button" class="a-link" data-ko="frame" data-id="' + A.esc(k.id || '') + '" data-g="' + i + '">להוסיף למסגרות שלי</button></div>'; }).join('') + '</details>' : ''; }
  // בלי סוג: כולל. ״ישיבה וכולל״ מופיע בשני הסינונים
  function isKind(k) { var y = /ישיב/.test(k.kind || ''), c = /כולל/.test(k.kind || '') || !y; return !kd || (kd === 'y' ? y : c); }
  function shared() { return window.AVRECH_KOLELIM || []; }
  function card(k, mine) {
    return '<article class="a-card ko-c" id="ko-' + A.esc(k.id || '') + '"><div class="fr-h"><b>' + A.esc(k.name) + '</b><span class="muted">' + A.esc([k.city, k.area].filter(Boolean).join(', ')) + '</span>' + (mine ? '<button type="button" class="a-btn is-s" data-ko="edit" data-id="' + k.id + '">עריכה</button>' : '') + '</div><div class="fr-grid">' +
      F.filter(function (x) { return !/^(?:name|city|area|groups)$/.test(x[0]); }).filter(function (x) { return k[x[0]]; }).map(function (x) { return '<span><small>' + x[1] + '</small>' + A.esc(k[x[0]]) + '</span>'; }).join('') + '</div>' + subsHtml(k) + '<p class="ko-b"><button type="button" class="a-link" data-ko="frame" data-id="' + A.esc(k.id || '') + '">להוסיף למסגרות שלי</button>' + (mine ? ' <button type="button" class="a-link" data-ko="send" data-id="' + k.id + '">שליחה למאגר של כולם</button>' : '') + '</p></article>';
  }
  async function edit(k) {
    var isNew = !k; k = k || {}; var r = await A.dialog(isNew ? 'הוספת כולל או ישיבה' : 'עריכה', '<div class="a-form">' + F.map(function (x) { return '<label>' + x[1] + (/^(?:groups|sched|past|next)$/.test(x[0]) ? ' <textarea rows="2" data-k="' + x[0] + '">' + A.esc(k[x[0]] || '') + '</textarea>' : ' <input type="' + (x[0] === 'phone' ? 'tel' : x[0] === 'mail' ? 'email' : 'text') + '" data-k="' + x[0] + '" value="' + A.esc(k[x[0]] || '') + '">') + '</label>'; }).join('') + '</div>', isNew ? [['ביטול', ''], ['שמירה אצלי', 'ok'], ['שמירה ושליחה למאגר', 'send']] : [['מחיקה', 'del'], ['ביטול', ''], ['שמירה', 'ok']]);
    var l = await A.get('a:kol', []); if (r.v === 'del') { await A.set('a:kol', l.filter(function (x) { return x.id !== k.id; })); return A.refresh(); } if (!r.v) return;
    var o = { id: k.id || A.uid('k') }; r.box.querySelectorAll('[data-k]').forEach(function (x) { if (x.value.trim()) o[x.dataset.k] = x.value.trim(); }); if (!o.name) return A.toast('צריך לכתוב את השם', 'error');
    var i = l.findIndex(function (x) { return x.id === o.id; }); if (i >= 0) l[i] = o; else l.push(o); await A.set('a:kol', l); A.refresh(); if (r.v === 'send') send(o);
  }
  async function send(k) {
    var t = F.filter(function (x) { return k[x[0]]; }).map(function (x) { return x[1] + ': ' + k[x[0]]; }).join('\n');
    if (!(await A.confirm('שליחה למאגר', 'הפרטים יפורסמו לכולם. שולחים רק פרטים שהמקום עצמו מפרסם, בלי טלפון פרטי של אדם. לשלוח?'))) return; AW.sendFb(t, (/ישיב/.test(k.kind || '') ? 'ישיבה: ' : 'כולל: ') + k.name);
  }
  async function render(el) {
    var mine = await A.get('a:kol', []), hit = function (k) { return isKind(k) && (!q || F.some(function (x) { return String(k[x[0]] || '').indexOf(q) >= 0; })); }, sh = shared().filter(hit), my = mine.filter(hit);
    el.innerHTML = '<div class="a-head"><h2>' + A.esc(A.titleOf('kolel')) + '</h2><div class="a-tools"><input type="search" id="ko-q" placeholder="שם, עיר או מה לומדים" value="' + A.esc(q) + '"><select id="ko-k" aria-label="סינון לפי סוג">' + PL.opts([['', 'הכול'], ['k', 'כוללים'], ['y', 'ישיבות']], kd) + '</select><button type="button" class="a-btn is-pri" data-ko="new" id="ko-add">הוספת כולל או ישיבה</button></div></div>' +
      '<section class="a-card" id="ko-find"><h3>מחפשים כולל?</h3><p><b>מקום שליבו חפץ</b> מתאימים לאברך כולל לפי האזור ומה שהוא רוצה ללמוד. ממלאים טופס בנדרים פלוס ונציג חוזר אליכם. גם ראש כולל מוסיף שם את הכולל שלו.</p><p class="ko-l"><button type="button" class="a-btn is-s" data-url="' + LIBO + '">הטופס בנדרים פלוס</button> <span>טלפון <span class="ltr">077-2519000</span>, שלוחה 66</span></p><p class="muted">רשימת הכוללים שלהם אינה מתפרסמת, ולכן אינה מופיעה כאן. רשימה פתוחה עם טלפונים: <button type="button" class="a-link" data-url="' + IDX + '">מדריך הכוללים של ״פרשת״</button>.</p></section>' +
      '<h3 class="ko-h">מה ששמרתי</h3>' + (my.map(function (k) { return card(k, 1); }).join('') || '<p class="muted">' + ((q || kd) && mine.length ? 'אין התאמה.' : 'עוד לא נשמר דבר.') + '</p>') + '<h3 class="ko-h" id="ko-all">מאגר המשתמשים</h3>' + (sh.map(function (k) { return card(k); }).join('') || '<p class="muted">' + ((q || kd) && shared().length ? 'אין התאמה.' : 'המאגר ריק בינתיים. מה שתשלחו ייבדק ויופיע לכולם בגרסה הבאה.') + '</p>');
    var get = function (id) { return mine.concat(shared()).filter(function (x) { return x.id === id; })[0]; };
    el.onclick = async function (e) { var u = e.target.closest('[data-url]'); if (u) return A.openUrl(u.dataset.url); var b = e.target.closest('[data-ko]'); if (!b) return; var a = b.dataset.ko, k = get(b.dataset.id);
      if (a === 'new') return edit(); if (a === 'edit') return edit(k); if (a === 'send') return send(k);
      if (a === 'frame') { var l = await A.get('a:frames', []), g = b.dataset.g ? subs(k)[+b.dataset.g] : null; if (g) k = Object.assign({}, k, { name: k.name + ', ' + g.n, learn: g.learn || k.learn, head: g.head || k.head, area: g.place || k.area }); l.push({ id: A.uid('f'), name: k.name, kind: k.kind || 'כולל', head: k.head || '', place: [k.city, k.area].filter(Boolean).join(', '), phone: k.phone || '', mail: k.mail || '', learn: k.learn || '', plan: k.next || '', pay: {} }); await A.set('a:frames', l); A.toast('נוסף למסגרות', 'ok'); return A.go('frames'); } };
    el.onchange = function (e) { if (e.target.id === 'ko-k') { kd = e.target.value; A.refresh(); } };
    el.oninput = function (e) { if (e.target.id !== 'ko-q') return; q = e.target.value.trim(); clearTimeout(render.t); render.t = setTimeout(async function () { await A.refresh(); var i = A.$('ko-q'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 300); };
  }
  A.page({ id: 'kolel', title: 'כוללים וישיבות', render: render });
  return { edit: edit };
})();
