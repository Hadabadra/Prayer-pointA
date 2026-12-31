/* אברך — עריכת כל עמוד: הסתרת חלקים, שינוי הסדר, והוספת פונקציות, קישורים, רשימה או הערה, כמו בעמוד אישי.
   a:conf.lay = { <עמוד>: { off: [מזהי חלקים], ord: [מזהי חלקים], add: [חלקים כמו ב-cpages] } } */
'use strict';

var LY = (function () {
  var NO = /^(?:settings|about|share$|u_)/;
  function of(p) { return ((A.peek('a:conf') || {}).lay || {})[p] || {}; }
  function parts(el) { return [].slice.call(el.querySelectorAll('.a-card[id], .ly-c[id]')).filter(function (c) { return !c.parentElement.closest('.a-card, .ly-add') && c.id !== 'ch-call'; }); }
  function name(c) { var h = c.querySelector('summary, h3, h2') || c.querySelector('b'); var t = (h ? h.textContent : c.textContent).replace(/\s+/g, ' ').trim(); return c.dataset.ly || t.slice(0, 50) || c.id; }
  async function apply(el, p) {
    if (NO.test(p)) return; var L = of(p), P = parts(el); el._ly = P.map(function (c) { return [c.id, name(c)]; });
    (L.off || []).forEach(function (i) { P.forEach(function (c) { if (c.id === i) c.classList.add('cp-off'); }); });
    // הסדר משתנה רק בין חלקים שיושבים באותו מקום בעמוד, כדי לא לשבור טורים
    if (L.ord) { var by = []; P.forEach(function (c) { var g = by.filter(function (x) { return x[0] === c.parentElement; })[0]; if (g) g[1].push(c); else by.push([c.parentElement, [c]]); });
      by.forEach(function (g) { var marks = g[1].map(function (c) { var m = document.createComment(''); c.replaceWith(m); return m; }), ix = function (c) { var n = L.ord.indexOf(c.id); return n < 0 ? 1e3 + P.indexOf(c) : n; }; g[1].slice().sort(function (a, b) { return ix(a) - ix(b); }).forEach(function (c, i) { marks[i].replaceWith(c); }); }); }
    if (L.add && L.add.length) { var d = document.createElement('div'); d.className = 'ly-add'; el.appendChild(d); await CP.draw(d, L.add, 'ly_' + p); }
    var h = el.querySelector('.a-head'); if (!h) return; var t = h.querySelector('.a-tools'); if (!t) { t = document.createElement('div'); t.className = 'a-tools'; h.appendChild(t); }
    var b = document.createElement('button'); b.type = 'button'; b.className = 'a-btn ly-b'; b.innerHTML = IC('custom'); b.title = 'עריכת העמוד: להסתיר, לסדר ולהוסיף'; b.setAttribute('aria-label', b.title); b.onclick = function (e) { e.stopPropagation(); edit(p, el._ly).catch(ER.log); }; t.appendChild(b);
  }
  async function edit(p, all) {
    var L = of(p), off = (L.off || []).slice(), O = all.slice().sort(function (a, b) { var f = function (x) { var n = (L.ord || []).indexOf(x[0]); return n < 0 ? 1e3 + all.indexOf(x) : n; }; return f(a) - f(b); });
    var r = await A.dialog('עריכת העמוד ״' + A.titleOf(p) + '״', '<p class="muted">מסירים סימון כדי להסתיר. מה שהוסתר לא נמחק.</p><div id="ly-l"></div><p><button type="button" class="a-btn" data-ly-add="1">הוספת חלקים' + (L.add && L.add.length ? ' (' + L.add.length + ' נוספו)' : '') + '…</button></p>', [['חזרה למצב הרגיל', 'reset'], ['ביטול', ''], ['שמירה', 'ok']], function (box) {
      var l = box.querySelector('#ly-l'), draw = function () { l.innerHTML = O.map(function (x, i) { return '<div class="cp-i"><div><label class="sd-inl"><input type="checkbox" class="sw" data-lo="' + A.esc(x[0]) + '"' + (off.indexOf(x[0]) < 0 ? ' checked' : '') + '> ' + A.esc(x[1]) + '</label><button type="button" class="a-x" data-lm="' + i + '" title="למעלה" aria-label="למעלה"' + (i ? '' : ' disabled') + '>↑</button></div></div>'; }).join('') || '<p class="muted">בעמוד הזה אין חלקים שאפשר להסתיר. אפשר להוסיף.</p>'; }; draw();
      box.addEventListener('click', function (e) { var m = e.target.closest('[data-lm]'); if (m) { var i = +m.dataset.lm; O.splice(i - 1, 0, O.splice(i, 1)[0]); draw(); } if (e.target.closest('[data-ly-add]')) box.querySelector('[data-v="ok"]') ? (box._add = 1, box.querySelector('[data-v="ok"]').click()) : 0; });
      box.addEventListener('change', function (e) { var i = e.target.dataset.lo; if (!i) return; off = off.filter(function (x) { return x !== i; }); if (!e.target.checked) off.push(i); }); });
    if (!r.v) return; var N = r.v === 'reset' ? null : { off: off, ord: O.map(function (x) { return x[0]; }), add: L.add }; await put(p, N);
    if (r.box._add) { var a = await CP.pickParts('הוספה לעמוד ״' + A.titleOf(p) + '״', (N.add || []).slice(), p); if (a) { N.add = a; await put(p, N); } } A.refresh();
  }
  async function put(p, v) { var c = await A.get('a:conf', {}); c.lay = c.lay || {}; if (v) c.lay[p] = v; else delete c.lay[p]; await A.set('a:conf', c); }
  return { apply: apply };
})();
