/* אברך — עמודים אישיים: שם לבחירת המשתמש, ובתוכו פונקציות מעמודים קיימים, רשימה יומית, קישורים, הערה וכפתורי כתיבה.
   a:conf.up = [{ id: 'u_…', name, parts: [ { p: עמוד, s: סלקטור מהחיפוש, או '' לעמוד כולו } | { list: [שורות] } | { links: [[שם, כתובת]] } | { note: 1 } | { cmd: [[שם, משפט]] } ] }]
   a:up = { n: { <עמוד>: הערה }, d: { 'YYYY-MM-DD': { '<עמוד>|<שורה>': 1 } } }
   ייבוא מקובץ מקבל רק את המבנה הזה. קוד מקובץ אינו רץ. */
'use strict';

var CP = (function () {
  function list() { return (A.peek('a:conf') || {}).up || []; }
  function funcs() { var seen = {}; return AW.IDX.filter(function (x) { var p = A.real(x[2]); if (!A.pages[p] || /^u_/.test(p) || !/^#[\w-]+$/.test(x[3]) || x[3] === '#main' || seen[p + x[3]]) return false; return (seen[p + x[3]] = 1); }).map(function (x) { return { p: A.real(x[2]), s: x[3], t: x[1], w: x[0] }; }).concat(A.order.filter(function (i) { return !/^u_|^(?:settings|about|home)$/.test(i); }).map(function (i) { return { p: i, s: '', t: A.titleOf(i) + ': העמוד כולו', w: A.titleOf(i) }; })); }
  function fname(x) { var f = funcs().filter(function (y) { return y.p === x.p && y.s === x.s; })[0]; return f ? f.t : ''; }
  function pname(x) { return x.p ? fname(x) + (x.s ? ' (' + A.titleOf(x.p) + ')' : '') : x.list ? 'רשימה יומית: ' + x.list.length + ' שורות' : x.links ? 'קישורים: ' + x.links.map(function (l) { return l[0]; }).join(', ') : x.cmd ? 'כפתורים: ' + x.cmd.map(function (l) { return l[0]; }).join(', ') : 'הערה חופשית'; }
  function str(v, n) { return typeof v === 'string' ? v.trim().slice(0, n) : ''; }
  function clean(o) {
    if (!o || typeof o !== 'object' || !Array.isArray(o.parts)) return null; var F = funcs(), P = [];
    o.parts.slice(0, 30).forEach(function (x) { if (!x || typeof x !== 'object') return; if (x.p) { if (F.some(function (f) { return f.p === x.p && f.s === (x.s || ''); })) P.push({ p: x.p, s: x.s || '' }); return; }
      if (Array.isArray(x.list)) { var l = x.list.map(function (v) { return str(v, 120); }).filter(Boolean).slice(0, 40); if (l.length) P.push({ list: l }); }
      else if (Array.isArray(x.links)) { var k = x.links.filter(function (v) { return Array.isArray(v) && /^https?:\/\/\S+$/i.test(v[1]); }).map(function (v) { return [str(v[0], 60) || v[1], str(v[1], 500)]; }).slice(0, 40); if (k.length) P.push({ links: k }); }
      else if (Array.isArray(x.cmd)) { var c = x.cmd.filter(function (v) { return Array.isArray(v) && str(v[1], 300); }).map(function (v) { return [str(v[0], 40) || str(v[1], 40), str(v[1], 300)]; }).slice(0, 40); if (c.length) P.push({ cmd: c }); } else if (x.note) P.push({ note: 1 }); });
    return { name: str(o.name, 24) || 'עמוד חדש', parts: P };
  }
  function register() {
    Object.keys(A.pages).forEach(function (i) { if (/^u_/.test(i)) { delete A.pages[i]; var n = A.order.indexOf(i); if (n >= 0) A.order.splice(n, 1); } });
    list().forEach(function (u) { A.page({ id: u.id, title: u.name, render: function (el) { return render(el, u.id); } }); });
  }
  async function save(l) { var c = await A.get('a:conf', {}); c.up = l; await A.set('a:conf', c); register(); AW.applyNav(); }

  // מציירים את העמוד המקורי כולו, ומסתירים כל מה שאינו בדרך לחלקים שנבחרו. כך כל הכפתורים ממשיכים לעבוד
  function keepOnly(root, sels) {
    var keep = sels.map(function (s) { var t = root.querySelector(s); return t && (t.closest('.a-card, .a-tablewrap, .a-head, fieldset, details') || t); }).filter(Boolean); if (!keep.length) return false;
    var walk = function (n) { [].slice.call(n.children).forEach(function (c) { if (keep.indexOf(c) >= 0) return; if (keep.some(function (k) { return c.contains(k); })) walk(c); else c.classList.add('cp-off'); }); }; walk(root); keep.forEach(function (k) { if (k.tagName === 'DETAILS') k.open = true; }); return true;
  }
  async function render(el, id) {
    var u = list().filter(function (x) { return x.id === id; })[0]; if (!u) return;
    el.innerHTML = '<div class="a-head"><h2>' + A.esc(A.titleOf(id)) + '</h2><div class="a-tools"><button type="button" class="a-btn" data-cp="edit">' + IC('gear') + 'עריכת העמוד</button></div></div>'; if (!u.parts.length) el.insertAdjacentHTML('beforeend', '<div class="a-card a-empty">העמוד עוד ריק. <button type="button" class="a-btn is-pri" data-cp="edit">בחירת פונקציות</button></div>');
    await draw(el, u.parts, id); }

  // הציור של חלקים בתוך אלמנט: בעמוד אישי, או כתוספת בסוף כל עמוד אחר (LY). האירועים נעצרים כאן, כדי שהעמוד שמסביב לא יגיב להם שוב
  async function draw(el, P, id) {
    var st = await A.get('a:up', {}), t = A.today(), done = (st.d || {})[t] || {}, seen = {};
    for (var i = 0; i < P.length; i++) { var x = P[i], d = document.createElement('div');
      if (x.p) { if (seen[x.p]) continue; seen[x.p] = 1; var ss = P.filter(function (y) { return y.p === x.p; }).map(function (y) { return y.s; }); d.className = 'cp-part'; if (!A.pages[x.p]) continue; try { await A.pages[x.p].render(d, {}); } catch (e) { d.innerHTML = '<div class="a-card muted">החלק הזה לא נטען</div>'; } if (ss.indexOf('') < 0 && !keepOnly(d, ss)) d.innerHTML = '<div class="a-card muted">' + A.esc(ss.map(function (s) { return fname({ p: x.p, s: s }); }).join(', ')) + ': אין כרגע מה להציג</div>'; }
      else { d.className = 'a-card'; if (x.list) d.innerHTML = '<h3>להיום</h3>' + x.list.map(function (l) { return '<p><label class="sd-inl"><input type="checkbox" class="sw" data-cl="' + A.esc(id + '|' + l) + '"' + (done[id + '|' + l] ? ' checked' : '') + '> ' + A.esc(l) + '</label></p>'; }).join('');
        else if (x.links) d.innerHTML = '<p class="f-src">' + x.links.map(function (l) { return '<button type="button" class="a-btn" data-cu="' + A.esc(l[1]) + '">' + A.esc(l[0]) + '</button>'; }).join(' ') + '</p>'; else if (x.cmd) d.innerHTML = '<p class="f-src">' + x.cmd.map(function (l) { return '<button type="button" class="a-btn" data-cx="' + A.esc(l[1]) + '" title="' + A.esc(l[1]) + '">' + A.esc(l[0]) + '</button>'; }).join(' ') + '</p>';
        else d.innerHTML = '<textarea rows="5" class="ch-tx" data-cn="1" maxlength="8000" placeholder="הערה חופשית. נשמרת מעצמה">' + A.esc((st.n || {})[id] || '') + '</textarea>'; }
      el.appendChild(d); }
    el.onclick = function (e) { e.stopPropagation(); var b = e.target.closest('[data-cp],[data-cu],[data-cx]'); if (!b) return; if (b.dataset.cp) return edit(id); if (b.dataset.cu) return A.openUrl(b.dataset.cu); FT.open(b.dataset.cx); };
    el.onchange = async function (e) { e.stopPropagation(); var q = e.target.dataset; if (!q.cl && !q.cn) return; var s = await A.get('a:up', {}); if (q.cn) { s.n = s.n || {}; s.n[id] = e.target.value; } else { s.d = s.d || {}; var o = s.d[t] = s.d[t] || {}; if (e.target.checked) o[q.cl] = 1; else delete o[q.cl]; Object.keys(s.d).sort().slice(0, -60).forEach(function (k) { delete s.d[k]; }); } await A.set('a:up', s); };
  }

  // בחירת חלקים לעמוד קיים: אותה חלונית, בלי שם ובלי מחיקה
  function pickParts(title, parts, page) { return edit(null, { title: title, parts: parts, page: page }); }
  async function edit(id, add) {
    var u = add ? null : id && list().filter(function (x) { return x.id === id; })[0], P = JSON.parse(JSON.stringify(add ? add.parts : u ? u.parts : [])), F = funcs().filter(function (f) { return !add || f.p !== add.page; });
    var r = await A.dialog(add ? add.title : u ? 'עריכת עמוד' : 'עמוד חדש', '<div class="a-form"' + (add ? ' hidden' : '') + '><label>שם העמוד <input type="text" id="cp-n" maxlength="24" value="' + A.esc(u ? u.name : '') + '" placeholder="למשל: הבוקר שלי"></label></div><p><b>מה יש בעמוד</b></p><div id="cp-l"></div><p><b>הוספה</b></p><input type="search" class="q-in" id="cp-q" placeholder="חיפוש פונקציה: יעד, מוסר, טבלה, גרף…" autocomplete="off"><div id="cp-r" class="aw-res cp-r"></div><p class="f-src"><button type="button" class="a-btn is-s" data-cadd="list">רשימה יומית</button> <button type="button" class="a-btn is-s" data-cadd="links">קישורים</button> <button type="button" class="a-btn is-s" data-cadd="cmd">כפתורי רישום</button> <button type="button" class="a-btn is-s" data-cadd="note">הערה חופשית</button></p>', u ? [['מחיקה', 'del'], ['יצוא לקובץ', 'exp'], ['ביטול', ''], ['שמירה', 'ok']] : [['ביטול', ''], ['שמירה', 'ok']], function (box) {
      var L = box.querySelector('#cp-l'), R = box.querySelector('#cp-r'), q = box.querySelector('#cp-q');
      var draw = function () { L.innerHTML = P.map(function (x, i) { var ta = function (v, ph) { return '<textarea rows="3" data-ct="' + i + '" placeholder="' + ph + '">' + A.esc(v) + '</textarea>'; }; return '<div class="cp-i"><div><span>' + A.esc(x.p ? pname(x) : x.list ? 'רשימה יומית, שורה לכל דבר' : x.links ? 'קישורים, שורה לכל אחד: שם = כתובת' : x.cmd ? 'כפתורי רישום, שורה לכל אחד: שם = משפט' : 'הערה חופשית') + '</span><button type="button" class="a-x" data-cm="' + i + '" title="למעלה"' + (i ? '' : ' disabled') + '>↑</button><button type="button" class="a-x" data-cd="' + i + '" title="הסרה">' + IC('x') + '</button></div>' + (x.list ? ta(x.list.join('\n'), 'לסדר את התיק') : x.links ? ta(x.links.map(function (l) { return l.join(' = '); }).join('\n'), 'אוצריא = https://otzaria.org') : x.cmd ? ta(x.cmd.map(function (l) { return l.join(' = '); }).join('\n'), 'נכנסתי = נכנסתי לסדר א׳ עכשיו') : '') + '</div>'; }).join('') || '<p class="muted">עוד לא נבחר כלום.</p>'; };
      var find = function () { var w = q.value.trim().split(/\s+/).filter(Boolean), l = F.filter(function (f) { return w.every(function (x) { return (f.t + ' ' + f.w + ' ' + A.titleOf(f.p)).indexOf(x) >= 0; }) && !P.some(function (x) { return x.p === f.p && x.s === f.s; }); }); R.innerHTML = l.slice(0, 40).map(function (f) { return '<button type="button" class="aw-hit" data-ca="' + F.indexOf(f) + '"><b>' + A.esc(f.t) + '</b> <small class="muted">' + A.esc(A.titleOf(f.p)) + '</small></button>'; }).join('') || '<p class="muted">לא נמצא.</p>'; };
      draw(); find(); q.addEventListener('input', find);
      box.addEventListener('click', function (e) { var b = e.target.closest('[data-ca],[data-cd],[data-cm],[data-cadd]'); if (!b) return; var z = b.dataset; if (z.ca) P.push({ p: F[+z.ca].p, s: F[+z.ca].s }); else if (z.cd) P.splice(+z.cd, 1); else if (z.cm) P.splice(+z.cm - 1, 0, P.splice(+z.cm, 1)[0]); else P.push(z.cadd === 'note' ? { note: 1 } : z.cadd === 'list' ? { list: [] } : z.cadd === 'links' ? { links: [] } : { cmd: [] }); draw(); find(); });
      box.addEventListener('input', function (e) { var i = e.target.dataset.ct; if (i == null) return; var x = P[+i], v = e.target.value.split('\n').filter(function (l) { return l.trim(); }), two = function (l) { var n = l.indexOf('='); return n < 0 ? [l.trim(), l.trim()] : [l.slice(0, n).trim(), l.slice(n + 1).trim()]; }; if (x.list) x.list = v; else if (x.links) x.links = v.map(two); else x.cmd = v.map(two); }); });
    if (!r.v) return null; if (add) return clean({ name: 'x', parts: P }).parts; var o = clean({ name: r.box.querySelector('#cp-n').value || (u && u.name), parts: P });
    if (r.v === 'exp') return A.download('אברך - עמוד ' + A.cleanName(o.name) + '.json', JSON.stringify({ app: 'avrech-page', name: o.name, parts: o.parts }, null, 1), 'application/json');
    if (r.v === 'del') { if (!(await A.confirm('מחיקת עמוד', 'למחוק את העמוד ״' + u.name + '״? הנתונים שבעמודים המקוריים לא נמחקים.'))) return; await save(list().filter(function (x) { return x.id !== id; })); return A.go('home'); }
    o.id = u ? u.id : A.uid('u_'); var l = list().slice(), i = l.findIndex(function (x) { return x.id === o.id; }); if (i >= 0) l[i] = o; else l.push(o); await save(l); return A.go(o.id);
  }
  async function load(f) { var o = null; try { o = JSON.parse(await f.text()); } catch (e) {} var c = o && o.app === 'avrech-page' ? clean(o) : null; if (!c || !c.parts.length) return A.toast('הקובץ אינו עמוד של ״אברך״, או שאין בו פונקציות מוכרות', 'error'); c.id = A.uid('u_'); await save(list().concat([c])); A.toast('העמוד ״' + c.name + '״ נוסף' + (c.parts.length < o.parts.length ? '. חלק מהפונקציות אינן מוכרות ודולגו' : ''), 'ok'); return A.go(c.id); }
  function setHtml() { return '<div id="set-up">' + (list().map(function (u) { return '<p class="set-sd"><b>' + A.esc(u.name) + '</b> <span class="muted">' + u.parts.length + ' חלקים</span> <button type="button" class="a-btn is-s" data-s="up-edit" data-id="' + u.id + '">עריכה</button></p>'; }).join('') || '<p class="muted">עמוד בשם שתבחרו, עם הפונקציות שאתם צריכים במקום אחד.</p>') + '<p class="f-src"><button type="button" class="a-btn" data-s="up-edit">עמוד חדש</button> <label class="a-btn">ייבוא עמוד מקובץ<input type="file" id="s-upf" accept=".json" hidden></label></p></div>'; }
  return { draw: draw, pickParts: pickParts, register: register, edit: edit, load: load, setHtml: setHtml, clean: clean };
})();
