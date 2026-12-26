/* אברך — תכנון לימוד: תקופה בשם, טווח, מה לומדים (ספר מאוצריא, קובץ או טקסט חופשי), חלוקה לחודשים, שבועות וימים, יעדי כתיבה ותזכורת.
   a:plan = [{ id, name, what, from, to, days, total, unit, log:{יום:כמות}, reviews, rev, wrote, summed, alert,
               src:'free'|'book'|'file', book, units:[[כותרת, אינדקס]], file:{token,name}, subs:['month','week','day'], parts:{מפתח:{g,ok}}, goals:[{t,ok}], remind:'HH:MM' }] */
'use strict';

var ST = (function () {
  function n1(x) { return (Math.round(x * 10) / 10).toLocaleString('he-IL'); }
  function wds(p) { return p.days && p.days.length ? p.days : [0, 1, 2, 3, 4]; }
  function isDay(p, k) { return k >= p.from && k <= p.to && wds(p).indexOf(A.wd(k)) >= 0; }
  function allDays(p) { return A.range(p.from, p.to).filter(function (k) { return isDay(p, k); }); }
  function doneBy(p, k) { var n = 0; Object.keys(p.log || {}).forEach(function (d) { if (!k || d <= k) n += +p.log[d] || 0; }); return n; }
  function state(p) {
    var t = A.today(), all = allDays(p), done = doneBy(p), past = all.filter(function (k) { return k <= t; }).length, left = all.length - past + (all.indexOf(t) >= 0 && !(p.log || {})[t] ? 1 : 0), total = +p.total || 0;
    return { done: done, total: total, due: all.length ? total * past / all.length : 0, pace: all.length ? total / all.length : 0, need: left ? Math.max(0, total - done) / left : 0, left: left, days: all.length };
  }
  function text(p) { var s = state(p), d = s.done - s.due; if (s.total && s.done >= s.total) return 'הושלם'; if (A.today() > p.to) return 'התקופה הסתיימה, נשארו ' + n1(s.total - s.done) + ' ' + p.unit; if (A.today() < p.from) return 'עוד לא התחילה'; return Math.abs(d) < Math.max(.5, s.pace / 2) ? 'בקצב' : d > 0 ? 'מקדים ב־' + n1(d) + ' ' + p.unit : 'מאחר ב־' + n1(-d) + ' ' + p.unit; }
  function behind(p) { var s = state(p), t = A.today(); return p.alert !== false && t >= p.from && t <= p.to && s.done < s.total && s.due - s.done > Math.max(1, s.pace); }
  // קטע מתוך הספר: מיחידה a (כולל) עד b (לא כולל)
  function span(p, a, b) { a = Math.floor(a); b = Math.ceil(b); if (!p.units || !p.units.length) return n1(b - a) + ' ' + p.unit; if (a >= p.units.length || b <= a) return ''; var x = p.units[a][0], y = p.units[Math.min(b, p.units.length) - 1][0]; return x === y ? x : x + ' עד ' + y; }
  function todayAmount(p) { var s = state(p); return p.units && p.units.length ? Math.ceil(s.need) : Math.ceil(s.need * 10) / 10; }
  function todayText(p) { var t = A.today(), s = state(p), l = (p.log || {})[t]; if (s.done >= s.total) return 'הכול נלמד'; if (l) return 'נלמדו ' + n1(l) + ' ' + p.unit; return p.units && p.units.length ? span(p, s.done, s.done + todayAmount(p)) : n1(todayAmount(p)) + ' ' + p.unit; }

  // ------------------------------------------------------------ חלוקה
  // כל חלק: { key, label, from, to, a, b } — a..b הן היחידות, לפי מספר ימי הלימוד שבו
  function split(p, by) {
    var all = allDays(p), n = all.length, o = [], cur = null, total = +p.total || 0;
    all.forEach(function (k, i) {
      var h = A.hebParts(k), key = by === 'month' ? 'm' + h.y + h.m : by === 'week' ? 'w' + A.add(k, -A.wd(k)) : 'd' + k;
      if (!cur || cur.key !== key) { cur = { key: key, from: k, i: i, label: by === 'month' ? h.m + ' ' + A.gem(h.y) : by === 'week' ? 'שבוע ' + (o.length + 1) : 'יום ' + A.DOWS[A.wd(k)] + ' ' + A.heb(k) }; o.push(cur); }
      cur.to = k; cur.j = i + 1;
    });
    var whole = p.units && p.units.length; o.forEach(function (x) { x.a = total * x.i / n; x.b = total * x.j / n; if (whole) { x.a = Math.round(x.a); x.b = Math.round(x.b); } }); return o;
  }
  function part(p, x, by) {
    var d = (p.parts || {})[x.key] || {}, done = doneBy(p), t = A.today(), now = t >= x.from && t <= x.to, ok = d.ok || done >= x.b && x.b > 0, am = x.b - x.a;
    return '<tr class="' + (now ? 'is-now' : '') + (ok ? ' is-ok' : '') + '"><td><b>' + A.esc(x.label) + '</b>' + (by === 'day' ? '' : '<br><small class="muted">' + A.esc(A.heb(x.from)) + ' – ' + A.esc(A.heb(x.to)) + '</small>') + '</td><td>' + (p.units && p.units.length ? A.esc(span(p, x.a, x.b) || '—') + ' <small class="muted">(' + n1(am) + ')</small>' : n1(am) + ' ' + A.esc(p.unit)) + '</td>' +
      (by === 'day' ? '' : '<td><input type="text" data-pg="' + x.key + '" data-id="' + p.id + '" value="' + A.esc(d.g || '') + '" placeholder="כתיבה, סיכום, חזרה…"></td>') + '<td><input type="checkbox" data-pk="' + x.key + '" data-id="' + p.id + '"' + (ok ? ' checked' : '') + ' title="הושלם"></td></tr>';
  }
  var BY = { month: 'חודשים', week: 'שבועות', day: 'ימים' }, openP = {};
  function table(p, by) {
    var l = split(p, by), t = A.today(); if (by === 'day') { var i = l.findIndex(function (x) { return x.to >= t; }); l = l.slice(Math.max(0, i), Math.max(0, i) + 14); }
    var id = p.id + by; return '<details class="st-sp" data-op="' + id + '"' + (openP[id] ? ' open' : '') + '><summary>לפי ' + BY[by] + (by === 'day' ? ' (14 הימים הקרובים)' : ' (' + l.length + ')') + '</summary><div class="a-tablewrap"><table class="a-table st-t"><thead><tr><th>' + (by === 'day' ? 'יום' : 'תקופה') + '</th><th>מה ללמוד</th>' + (by === 'day' ? '' : '<th>היעד שלי</th>') + '<th>הושלם</th></tr></thead><tbody>' + l.map(function (x) { return part(p, x, by); }).join('') + '</tbody></table></div></details>';
  }

  // ------------------------------------------------------------ בחירת ספר מאוצריא
  function unitName(ls) { var f = (ls[0] || '').split(/\s+/)[0]; return { 'דף': ls.some(function (x) { return /:$/.test(x); }) ? 'עמודים' : 'דפים', 'פרק': 'פרקים', 'סימן': 'סימנים', 'הלכה': 'הלכות', 'סעיף': 'סעיפים', 'משנה': 'משניות', 'פסוק': 'פסוקים', 'שער': 'שערים', 'מצוה': 'מצוות' }[f] || 'חלקים'; }
  async function levels(book) {
    var r = await A.raw('library.getBookToc', { bookId: book }), by = {}, o = []; if (!r.ok || !Array.isArray(r.data)) return [];
    r.data.forEach(function (x) { var t = String(x.text || '').replace(/<[^>]+>/g, '').trim(); if (t) (by[x.level] = by[x.level] || []).push([t, x.index]); });
    Object.keys(by).sort().forEach(function (l) { if (by[l].length > 1) o.push({ level: +l, units: by[l], unit: unitName(by[l].map(function (u) { return u[0]; })) }); });
    return o;
  }
  // מחזיר { book, units, unit } או null
  async function pickBook() {
    if (!FL.can()) { A.toast('בחירת ספר אפשרית רק בתוך אוצריא. אפשר לכתוב מה לומדים וכמה', 'error'); return null; }
    var r = await A.dialog('בחירת ספר מאוצריא', '<input type="search" id="bk-q" class="q-in" placeholder="שם הספר, למשל: בבא קמא" autocomplete="off"><div id="bk-r" class="aw-res"><p class="muted">כותבים שם של מסכת או ספר.</p></div>', [['ביטול', '']], function (box) {
      var q = box.querySelector('#bk-q'), out = box.querySelector('#bk-r'), tm; q.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(async function () { var v = q.value.trim(); if (v.length < 2) return; var x = await A.raw('library.findBooks', { query: v, limit: 20 });
        out.innerHTML = !x.ok ? '<p class="muted">אוצריא לא אפשרה לקרוא את רשימת הספרים. אפשר לאשר את ההרשאה בהגדרות התוסף.</p>' : (x.data || []).map(function (b) { return '<button type="button" class="aw-hit" data-v="' + A.esc(b.bookId || b.title) + '"><b>' + A.esc(b.title) + '</b><small>' + A.esc((b.topics && b.topics.join ? b.topics.slice(0, 3).join(', ') : b.topics) || '') + '</small></button>'; }).join('') || '<p class="muted">לא נמצא ספר בשם הזה.</p>'; }, 250); }); });
    if (!r.v) return null; var lv = await levels(r.v); if (!lv.length) { A.toast('לספר הזה אין תוכן עניינים. כותבים את הכמות ביד', ''); return { book: r.v, units: null }; }
    var best = lv.reduce(function (a, b) { return b.units.length > a.units.length ? b : a; }), cur = best, opt = function (l, s) { return l.units.map(function (u, i) { return '<option value="' + i + '"' + (i === s ? ' selected' : '') + '>' + A.esc(u[0]) + '</option>'; }).join(''); };
    var z = await A.dialog(r.v, '<div class="a-form"><label>לחלק לפי <select id="lv">' + lv.map(function (l, i) { return '<option value="' + i + '"' + (l === best ? ' selected' : '') + '>' + l.unit + ' (' + l.units.length + ')</option>'; }).join('') + '</select></label><label>מ־ <select id="u-a">' + opt(cur, 0) + '</select></label><label>עד <select id="u-b">' + opt(cur, cur.units.length - 1) + '</select></label></div>', [['ביטול', ''], ['בחירה', 'ok']], function (box) {
      box.querySelector('#lv').addEventListener('change', function (e) { cur = lv[+e.target.value]; box.querySelector('#u-a').innerHTML = opt(cur, 0); box.querySelector('#u-b').innerHTML = opt(cur, cur.units.length - 1); }); });
    if (z.v !== 'ok') return null; var a = +z.box.querySelector('#u-a').value, b = +z.box.querySelector('#u-b').value; if (b < a) { var q0 = a; a = b; b = q0; }
    return { book: r.v, units: cur.units.slice(a, b + 1), unit: cur.unit };
  }

  // ------------------------------------------------------------ עריכה
  async function edit(p) {
    var isNew = !p || !!p.isNew; p = p || { from: A.today(), to: A.add(A.today(), 90), unit: 'דפים', days: [0, 1, 2, 3, 4], reviews: 2, src: 'free', subs: ['month', 'week'], goals: [] };
    var pick = { src: p.src || 'free', book: p.book, units: p.units, file: p.file }, src = function () { return pick.src === 'book' && pick.book ? 'הספר: ' + pick.book + (pick.units ? ' (' + pick.units[0][0] + ' עד ' + pick.units[pick.units.length - 1][0] + ')' : '') : pick.file ? 'הקובץ: ' + pick.file.name : ''; };
    var chip = function (a, v, t, on) { return '<label class="chip"><input type="checkbox" data-' + a + '="' + v + '"' + (on ? ' checked' : '') + '>' + t + '</label>'; };
    var r = await A.dialog(isNew ? 'תכנון חדש' : 'עריכת התכנון', '<div class="a-form"><label>שם התקופה <input type="text" id="p-n" value="' + A.esc(p.name || '') + '" placeholder="זמן חורף, סדר א׳"></label><div class="f-row"><label>מתאריך <input type="date" id="p-f" value="' + p.from + '"></label><label>עד <input type="date" id="p-t" value="' + p.to + '"></label></div>' +
      '<label>מה לומדים <input type="text" id="p-w" value="' + A.esc(p.what || '') + '" placeholder="בבא קמא עם תוספות"></label><p class="f-src"><button type="button" class="a-btn is-s" data-pick="book">' + IC('daily') + 'בחירה מאוצריא</button> <button type="button" class="a-btn is-s" data-pick="file">' + IC('file') + 'קובץ Word או אחר</button> <span id="p-src" class="muted">' + A.esc(src()) + '</span></p>' +
      '<label>כמה ללמוד <input type="number" min="0" step="any" id="p-c" value="' + A.esc(p.total || '') + '"> <input type="text" id="p-u" value="' + A.esc(p.unit) + '" size="8" title="יחידה: דפים, סימנים, פרקים"></label>' +
      '<div><span class="f-l">ימי הלימוד</span><div class="chips">' + A.DOWS.map(function (d, i) { return chip('wd', i, d, wds(p).indexOf(i) >= 0); }).join('') + '</div></div><div><span class="f-l">חלוקה בתוך התקופה (אפשר כמה)</span><div class="chips">' + ['month', 'week', 'day'].map(function (b) { return chip('sub', b, BY[b], (p.subs || ['month', 'week']).indexOf(b) >= 0); }).join('') + '</div></div>' +
      '<label>יעדים לתקופה, שורה לכל יעד <textarea id="p-g" rows="3" placeholder="לכתוב סיכום לכל פרק&#10;להיבחן על חצי מסכת">' + A.esc((p.goals || []).map(function (g) { return g.t; }).join('\n')) + '</textarea></label><label>כמה חזרות מתכננים <input type="number" min="0" max="20" id="p-r" value="' + (p.reviews || 0) + '"></label>' +
      '<label>תזכורת בכל יום לימוד (לא חובה) <input type="time" id="p-m" value="' + A.esc(p.remind || '') + '"></label><label class="sd-inl"><input type="checkbox" class="sw" id="p-a"' + (p.alert !== false ? ' checked' : '') + '> התראה בעמוד הבית כשמפגרים אחרי הקצב</label></div>', isNew ? [['ביטול', ''], ['הוספה', 'ok']] : [['מחיקה', 'del'], ['ביטול', ''], ['שמירה', 'ok']], function (box) {
      box.addEventListener('click', async function (e) { var b = e.target.closest('[data-pick]'); if (!b) return; var W = box.querySelector('#p-w');
        if (b.dataset.pick === 'book') { var x = await pickBook(); if (!x) return; pick = { src: 'book', book: x.book, units: x.units }; if (!W.value.trim() || W.value === p.what) W.value = x.book; if (x.units) { box.querySelector('#p-c').value = x.units.length; box.querySelector('#p-u').value = x.unit; } }
        else { var f = await FL.pick('הקובץ שלומדים ממנו'); if (!f) return; pick = { src: 'file', file: f }; if (!W.value.trim()) W.value = f.name.replace(/\.[^.]+$/, ''); }
        box.querySelector('#p-src').textContent = src(); }); });
    var l = await A.get('a:plan', []);
    if (r.v === 'del') { if (await A.confirm('מחיקת התכנון', 'למחוק את ״' + p.name + '״ ואת הרישומים שלו?')) { await A.set('a:plan', l.filter(function (x) { return x.id !== p.id; })); A.refresh(); } return; }
    if (r.v !== 'ok') return; var x = r.box, v = function (i) { return PL.val(x, i); }, f = v('#p-f'), t = v('#p-t'), tot = +v('#p-c');
    var ck = function (a) { return [].slice.call(x.querySelectorAll('[data-' + a + ']:checked')).map(function (q) { return q.dataset[a]; }); }, og = p.goals || [];
    var o = Object.assign({ id: A.uid('p'), log: {} }, p, { name: v('#p-n') || v('#p-w') || 'תקופה', what: v('#p-w'), from: f, to: t, total: tot, unit: v('#p-u') || 'דפים', reviews: +v('#p-r') || 0, alert: v('#p-a'), remind: v('#p-m') || undefined, days: ck('wd').map(Number), subs: ck('sub'),
      goals: v('#p-g').split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean).map(function (s) { return og.filter(function (g) { return g.t === s; })[0] || { t: s }; }), src: pick.src, book: pick.book, file: pick.file, units: pick.units && pick.units.length === tot ? pick.units : undefined });
    if (!f || !t || t < f || !tot || A.num(t) - A.num(f) > 1100) { A.toast('צריך תאריכים תקינים (עד 3 שנים) וכמות', 'error'); return isNew ? undefined : edit(p); }
    delete o.isNew; var i = l.findIndex(function (q) { return q.id === o.id; }); if (i >= 0) l[i] = o; else l.push(o); await A.set('a:plan', l); A.refresh();
  }

  // ------------------------------------------------------------ עמוד
  function card(p) {
    var t = A.today(), s = state(p), pc = s.total ? Math.min(100, 100 * s.done / s.total) : 0, du = s.total ? Math.min(100, 100 * s.due / s.total) : 0, live = t >= p.from && t <= p.to && s.done < s.total;
    return '<section class="a-card dl-p" id="pl-' + p.id + '"><div class="fr-h"><b>' + A.esc(p.name) + '</b><span class="muted">' + A.esc([p.what, A.heb(p.from) + ' – ' + A.heb(p.to, true)].filter(Boolean).join(' · ')) + '</span><button type="button" class="a-btn is-s" data-st="edit" data-id="' + p.id + '">עריכה</button></div>' +
      '<div class="dl-bar" title="הקו: היכן צריך להיות היום"><i style="width:' + pc + '%"></i><u style="inset-inline-start:' + du + '%"></u></div><p><b>' + n1(s.done) + '</b> מתוך ' + n1(s.total) + ' ' + A.esc(p.unit) + ' · <b class="' + (behind(p) ? 'is-warn' : '') + '">' + A.esc(text(p)) + '</b>' + (live && s.left ? ' · נשארו ' + s.left + ' ימי לימוד' : '') + '</p>' +
      (live ? '<div class="st-now"><div><small>היום</small><b>' + A.esc(isDay(p, t) || (p.log || {})[t] ? todayText(p) : 'אין לימוד מתוכנן') + '</b></div><span class="dl-log">נלמד היום <input type="number" min="0" step="any" data-pl="' + p.id + '" value="' + A.esc((p.log || {})[t] || '') + '"> ' + A.esc(p.unit) + '</span>' + (!(p.log || {})[t] && isDay(p, t) ? '<button type="button" class="a-btn is-pri is-s" data-st="did" data-id="' + p.id + '">למדתי את של היום</button>' : '') + (p.book ? '<button type="button" class="a-btn is-s" data-st="book" data-id="' + p.id + '">פתיחה באוצריא</button>' : '') + (p.file ? '<button type="button" class="a-btn is-s" data-st="file" data-id="' + p.id + '" title="' + A.esc(p.file.name) + '">פתיחת הקובץ</button>' : '') + '</div>' : '') +
      ((p.goals || []).length ? '<div class="st-g">' + p.goals.map(function (g, i) { return '<label class="sd-inl"><input type="checkbox" data-gl="' + i + '" data-id="' + p.id + '"' + (g.ok ? ' checked' : '') + '> ' + A.esc(g.t) + '</label>'; }).join('') + '</div>' : '') +
      '<p class="dl-log"><label class="sd-inl"><input type="checkbox" data-pf="wrote" data-id="' + p.id + '"' + (p.wrote ? ' checked' : '') + '> כתיבה</label> <label class="sd-inl"><input type="checkbox" data-pf="summed" data-id="' + p.id + '"' + (p.summed ? ' checked' : '') + '> סיכום</label>' +
      (p.reviews ? ' <span>חזרות: ' + Array.apply(null, Array(p.reviews)).map(function (_, i) { return '<label class="sd-inl" title="חזרה ' + (i + 1) + '"><input type="checkbox" data-pr="' + (i + 1) + '" data-id="' + p.id + '"' + ((p.rev || 0) > i ? ' checked' : '') + '></label>'; }).join('') + ' ' + (p.rev || 0) + '/' + p.reviews + '</span>' : '') + '</p>' + (p.subs || ['month', 'week']).map(function (b) { return table(p, b); }).join('') + '</section>';
  }
  async function render(el) {
    var plan = await A.get('a:plan', []), t = A.today(), fin = function (p) { return p.to < t || (p.total && doneBy(p) >= p.total); }, live = plan.filter(function (p) { return !fin(p); }), old = plan.filter(fin);
    el.innerHTML = '<div class="a-head"><h2>תכנון תקופות</h2><div class="a-tools"><button type="button" class="a-btn is-pri" data-st="new" id="st-add">תכנון חדש</button></div></div>' +
      (live.length ? live.map(card).join('') : '<div class="a-card a-empty"><p>מה לומדים בתקופה הקרובה?</p><p class="muted">נותנים שם לתקופה, בוחרים מסכת או ספר מאוצריא, ומקבלים חלוקה לחודשים, לשבועות ולימים, עם יעדי כתיבה, חזרות ותזכורת.</p><button type="button" class="a-btn is-pri" data-st="new">תכנון חדש</button></div>') +
      (old.length ? '<details class="a-card" id="st-old"><summary><b>סיומים ותקופות שעברו</b> <span class="muted">(' + old.length + ')</span></summary>' + old.map(card).join('') + '</details>' : '');
    var by = function (id) { return plan.filter(function (p) { return p.id === id; })[0]; };
    el.addEventListener('toggle', function (e) { if (e.target.dataset && e.target.dataset.op) openP[e.target.dataset.op] = e.target.open; }, true);
    el.onclick = async function (e) { var b = e.target.closest('[data-st]'); if (!b) return; var p = by(b.dataset.id), a = b.dataset.st;
      if (a === 'new') return edit(); if (a === 'edit') return edit(p); if (a === 'file') return FL.openFile(p.file.token, p.file.name);
      if (a === 'book') { var i = Math.floor(doneBy(p)), u = p.units && p.units[Math.min(i, p.units.length - 1)], r = await A.raw('reader.openBook', { bookId: p.book, index: u ? u[1] : 0 }); if (!r.ok || r.data === false) A.toast('אוצריא לא פתחה את הספר', 'error'); return; }
      if (a === 'did') { p.log = p.log || {}; p.log[t] = Math.min(todayAmount(p), p.total - doneBy(p)); await A.set('a:plan', plan); A.refresh(); } };
    el.onchange = async function (e) { var x = e.target, d = x.dataset, p = by(d.pl || d.id); if (!p) return;
      if (d.pl) { p.log = p.log || {}; if (+x.value) p.log[t] = +x.value; else delete p.log[t]; }
      else if (d.pf) p[d.pf] = x.checked; else if (d.pr) p.rev = x.checked ? +d.pr : +d.pr - 1; else if (d.gl) p.goals[+d.gl].ok = x.checked || undefined;
      else if (d.pg || d.pk) { p.parts = p.parts || {}; var q = p.parts[d.pg || d.pk] = p.parts[d.pg || d.pk] || {}; if (d.pg) q.g = x.value.trim() || undefined; else q.ok = x.checked || undefined; } else return;
      await A.set('a:plan', plan); if (!d.pg) A.refresh(); };
  }
  return { render: render, state: state, text: text, behind: behind, isDay: isDay, todayText: todayText, todayAmount: todayAmount, split: split, span: span, edit: edit };
})();
