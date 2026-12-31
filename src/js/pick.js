/* אברך — בוררים משלנו במקום הפקדים של הדפדפן: שעה (שעון), תאריך (לוח עברי־לועזי), רשימה וצבע.
   הפקד המקורי נשאר בדף, מוסתר, ומחזיק את הערך — לכן כל שאר הקוד ממשיך לעבוד עם value ועם אירוע change. */
'use strict';

var PK = (function () {
  var open = null;
  var COLORS = ['#3E6B4F', '#5B8C5A', '#2F7470', '#4F8285', '#44608F', '#3A6EA5', '#5D6A7E', '#6A5AA0', '#8E5670', '#A65B7E', '#E5141B', '#A0483F', '#A56A4F', '#C77D1E', '#9A7434', '#B8A03A', '#6B7448', '#6E5A3C', '#7A7A7A', '#3B3F46'];

  function close() { if (!open) return; var o = open; open = null; o.pop.remove(); o.btn.setAttribute('aria-expanded', 'false'); if (document.contains(o.btn)) o.btn.focus({ preventScroll: true }); }
  function commit(el, v) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }
  function pop(btn, cls, html, label) {
    if (open) { var same = open.btn === btn; close(); if (same) return null; }
    var d = document.createElement('div'); d.className = 'pk-pop ' + cls; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', label || ''); d.innerHTML = html; document.body.appendChild(d); open = { pop: d, btn: btn }; btn.setAttribute('aria-expanded', 'true'); place(d, btn); return d;
  }
  function place(d, btn) {
    var r = btn.getBoundingClientRect(), w = d.offsetWidth, h = d.offsetHeight, W = document.documentElement.clientWidth, H = window.innerHeight, x = Math.min(Math.max(8, r.right - w), W - w - 8), y = r.bottom + 4;
    if (y + h > H - 8) y = r.top - h - 4 > 8 ? r.top - h - 4 : Math.max(8, H - h - 8);
    d.style.left = x + 'px'; d.style.top = y + 'px';
  }

  // ------------------------------------------------------------ שעה
  function parseT(s) { var m = String(s).trim().match(/^(\d{1,2})[:.\s]?(\d{2})?$/); if (!m) return null; var h = +m[1], n = +(m[2] || 0); return h < 24 && n < 60 ? A.pad(h) + ':' + A.pad(n) : null; }
  function timeUI(el, btn) {
    var cur = A.toMin(el.value), h = cur == null ? null : Math.floor(cur / 60), m = cur == null ? null : cur % 60, step = 'h';
    var d = pop(btn, 'pk-time', '', 'בחירת שעה'); if (!d) return;
    function pt(i, n, r) { var a = (i / n) * 2 * Math.PI; return [110 + r * Math.sin(a), 110 - r * Math.cos(a)]; }
    function dial() {
      var s = '', sel = step === 'h' ? h : m, ang, len;
      if (sel != null) { if (step === 'h') { ang = (sel % 12) / 12; len = sel === 0 || sel > 12 ? 54 : 84; } else { ang = sel / 60; len = 84; }
        var e = [110 + len * Math.sin(ang * 2 * Math.PI), 110 - len * Math.cos(ang * 2 * Math.PI)]; s += '<line class="pk-hand" x1="110" y1="110" x2="' + e[0] + '" y2="' + e[1] + '"/><circle class="pk-dot" cx="' + e[0] + '" cy="' + e[1] + '" r="15"/><circle class="pk-dot" cx="110" cy="110" r="3"/>'; }
      var num = function (v, p, on, small) { return '<g class="pk-n' + (on ? ' is-on' : '') + (small ? ' is-s' : '') + '" data-v="' + v + '"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="15"/><text x="' + p[0] + '" y="' + (p[1] + 4.5) + '">' + (step === 'm' || v === 0 ? A.pad(v) : v) + '</text></g>'; };
      if (step === 'h') { for (var i = 0; i < 12; i++) { var a = i === 0 ? 12 : i, b = i === 0 ? 0 : i + 12; s += num(a, pt(i, 12, 84), h === a) + num(b, pt(i, 12, 54), h === b, 1); } }
      else { for (var t = 0; t < 60; t++) if (t % 5) { var q = pt(t, 60, 100), q2 = pt(t, 60, 104); s += '<line class="pk-tick" x1="' + q[0] + '" y1="' + q[1] + '" x2="' + q2[0] + '" y2="' + q2[1] + '"/>'; } for (var k = 0; k < 12; k++) s += num(k * 5, pt(k, 12, 84), m === k * 5); }
      return '<svg viewBox="0 0 220 220" class="pk-dial" aria-hidden="true"><circle class="pk-face" cx="110" cy="110" r="106"/>' + s + '</svg>';
    }
    function draw(focus) {
      d.innerHTML = '<div class="pk-th"><div class="pk-digits ltr"><button type="button" data-s="h" class="' + (step === 'h' ? 'is-on' : '') + '">' + (h == null ? '––' : A.pad(h)) + '</button><b>:</b><button type="button" data-s="m" class="' + (step === 'm' ? 'is-on' : '') + '">' + (m == null ? '––' : A.pad(m)) + '</button></div>' +
        '<div class="pk-adj"><button type="button" data-a="5" title="5 דקות קדימה">+5</button><button type="button" data-a="-5" title="5 דקות אחורה">−5</button></div></div>' + dial() +
        '<label class="pk-type">הקלדה <input type="text" class="ltr" inputmode="numeric" maxlength="5" placeholder="09:00" value="' + (h == null ? '' : A.pad(h) + ':' + A.pad(m || 0)) + '"></label>' +
        '<div class="pk-f"><button type="button" class="a-link" data-x="clear">ניקוי</button><button type="button" class="a-link" data-x="now">עכשיו</button><span class="a-sp"></span><button type="button" class="a-btn is-pri is-s" data-x="ok">אישור</button></div>';
      if (focus) { var i = d.querySelector('.pk-type input'); i.focus(); i.select(); }
    }
    function done() { if (h == null) return close(); close(); commit(el, A.pad(h) + ':' + A.pad(m || 0)); }
    draw(true); place(d, btn);
    d.addEventListener('click', function (e) {
      var g = e.target.closest('[data-v],[data-s],[data-a],[data-x]'); if (!g) return;
      if (g.dataset.s) { step = g.dataset.s; return draw(); }
      if (g.dataset.a) { var n = ((h == null ? A.nowMin() : h * 60 + (m || 0)) + +g.dataset.a + 1440) % 1440; h = Math.floor(n / 60); m = n % 60; step = 'm'; return draw(); }
      if (g.dataset.x === 'clear') { close(); return commit(el, ''); }
      if (g.dataset.x === 'now') { var w = A.nowMin(); h = Math.floor(w / 60); m = w % 60; return done(); }
      if (g.dataset.x === 'ok') return done();
      if (step === 'h') { h = +g.dataset.v; if (m == null) m = 0; step = 'm'; } else { m = +g.dataset.v; } draw();
    });
    // נקודה בין המספרים על לוח הדקות — לפי הזווית
    d.addEventListener('click', function (e) { if (step !== 'm' || e.target.closest('[data-v]')) return; var sv = e.target.closest('.pk-dial'); if (!sv) return; var r = sv.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, t = Math.atan2(x, -y) / (2 * Math.PI); m = Math.round((t < 0 ? t + 1 : t) * 60) % 60; if (h == null) h = Math.floor(A.nowMin() / 60); draw(); });
    d.addEventListener('input', function (e) { var v = parseT(e.target.value); if (v && e.target.value.length >= 3) { h = +v.slice(0, 2); m = +v.slice(3); } });
    d.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var i = d.querySelector('.pk-type input'), v = parseT(i.value); if (v) { h = +v.slice(0, 2); m = +v.slice(3); } done(); } });
  }

  // ------------------------------------------------------------ תאריך
  function dateUI(el, btn) {
    var kind = (A.peek('a:conf') || {}).calendar === 'greg' ? 'greg' : '', at = el.value || A.today(), d = pop(btn, 'pk-date', '', 'בחירת תאריך'); if (!d) return;
    function draw() {
      var mo = A.month(at, kind), f = A.wd(mo.keys[0]), t = A.today(), g0 = mo.keys[0].split('-'), g1 = mo.keys[mo.keys.length - 1].split('-');
      var sub = kind === 'greg' ? A.hebParts(mo.keys[0]).m + '–' + A.hebParts(mo.keys[mo.keys.length - 1]).m : (+g0[1]) + '/' + g0[0] + (g0[1] !== g1[1] ? ' – ' + (+g1[1]) + '/' + g1[0] : '');
      d.innerHTML = '<div class="pk-dh"><button type="button" data-n="-12" title="שנה אחורה">»</button><button type="button" data-n="-1" title="חודש קודם">›</button><span><b>' + A.esc(mo.label) + '</b><small>' + A.esc(sub) + '</small></span><button type="button" data-n="1" title="חודש הבא">‹</button><button type="button" data-n="12" title="שנה קדימה">«</button></div>' +
        '<div class="pk-grid">' + A.DOWS.map(function (x) { return '<span class="pk-dw">' + x + '</span>'; }).join('') + Array(f + 1).join('<span></span>') + mo.keys.map(function (k) { var h = A.gem(A.hebParts(k).d), g = +k.slice(8); return '<button type="button" class="pk-day' + (k === el.value ? ' is-on' : '') + (k === t ? ' is-today' : '') + (A.wd(k) === 6 ? ' is-sat' : '') + '" data-k="' + k + '" title="' + A.esc(A.dayTitle(k)) + '"><b>' + (kind === 'greg' ? g : h) + '</b><small>' + (kind === 'greg' ? h : g) + '</small></button>'; }).join('') + '</div>' +
        '<div class="pk-f"><button type="button" class="a-link" data-x="clear">ניקוי</button><span class="a-sp"></span><button type="button" class="a-link" data-x="kind">' + (kind === 'greg' ? 'לפי חודש עברי' : 'לפי חודש לועזי') + '</button><button type="button" class="a-btn is-s" data-x="today">היום</button></div>';
    }
    draw(); place(d, btn);
    d.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.n) { for (var i = 0, n = +b.dataset.n; i < Math.abs(n); i++) at = A.month(at, kind)[n > 0 ? 'next' : 'prev']; draw(); return; }
      if (b.dataset.k) { close(); return commit(el, b.dataset.k); }
      if (b.dataset.x === 'clear') { close(); return commit(el, ''); }
      if (b.dataset.x === 'today') { close(); return commit(el, A.today()); }
      if (b.dataset.x === 'kind') { kind = kind ? '' : 'greg'; draw(); } });
  }

  // ------------------------------------------------------------ רשימה
  function listUI(el, btn) {
    var o = [].slice.call(el.options), big = o.length > 12;
    var item = function (x, i) { return '<button type="button" role="option" class="pk-o' + (i === el.selectedIndex ? ' is-on' : '') + '" data-i="' + i + '" aria-selected="' + (i === el.selectedIndex) + '"' + (x.disabled ? ' disabled' : '') + '>' + (i === el.selectedIndex ? IC('check') : '<span class="ic"></span>') + '<span>' + A.esc(x.textContent) + '</span></button>'; };
    var d = pop(btn, 'pk-list', (big ? '<input type="search" class="pk-q" placeholder="סינון…">' : '') + '<div class="pk-os" role="listbox">' + o.map(item).join('') + '</div>', 'בחירה'); if (!d) return;
    d.style.minWidth = btn.offsetWidth + 'px'; place(d, btn); var on = d.querySelector('.is-on') || d.querySelector('.pk-o'); if (on) on.scrollIntoView({ block: 'nearest' }); (d.querySelector('.pk-q') || on || d).focus({ preventScroll: true });
    d.addEventListener('input', function (e) { var q = e.target.value.trim(); d.querySelectorAll('.pk-o').forEach(function (b) { b.hidden = !!q && b.textContent.indexOf(q) < 0; }); });
    d.addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (!b) return; var i = +b.dataset.i, ch = i !== el.selectedIndex; close(); if (ch) commit(el, o[i].value); });
    d.addEventListener('keydown', function (e) { if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; e.preventDefault(); var v = [].slice.call(d.querySelectorAll('.pk-o:not([hidden])')), i = v.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1); if (v[i]) v[i].focus(); });
  }
  function hsv(h) { var m = String(h).trim().match(/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i); if (!m) return null; var r = parseInt(m[1], 16) / 255, g = parseInt(m[2], 16) / 255, b = parseInt(m[3], 16) / 255, x = Math.max(r, g, b), d = x - Math.min(r, g, b), q = !d ? 0 : x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4; return [Math.round(q * 60) % 360, x ? d / x : 0, x]; }
  function hex(c) { var f = function (n) { var k = (n + c[0] / 60) % 6; return Math.round(255 * (c[2] - c[2] * c[1] * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(5) + f(3) + f(1); }
  function colorUI(el, btn) {
    var d = pop(btn, 'pk-color', '<div class="pk-cs">' + COLORS.map(function (c) { return '<button type="button" data-c="' + c + '" style="background:' + c + '" class="' + (c.toLowerCase() === el.value.toLowerCase() ? 'is-on' : '') + '" title="' + c + '"></button>'; }).join('') + '</div><div class="pk-sv" role="application" aria-label="בהירות ועוצמה" tabindex="0"><i></i></div><input type="range" class="pk-hue ltr" min="0" max="359" aria-label="גוון"><label class="pk-type">קוד צבע <input type="text" class="ltr" maxlength="7" value="' + el.value + '"></label><div class="pk-f"><i class="pk-now"></i><span class="a-sp"></span><button type="button" class="a-btn is-pri is-s" data-x="ok">אישור</button></div>', 'בחירת צבע'); if (!d) return;
    // גוון חופשי: ריבוע של עוצמה ובהירות, ופס גוונים
    var c0 = hsv(el.value) || [30, .6, .6], sv = d.querySelector('.pk-sv'), hu = d.querySelector('.pk-hue'), tx = d.querySelector('.pk-type input'), show = function (skip) { sv.style.background = 'linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(' + c0[0] + ' 100% 50%))'; var p = sv.firstChild; p.style.left = c0[1] * 100 + '%'; p.style.top = (1 - c0[2]) * 100 + '%'; var x = hex(c0); d.querySelector('.pk-now').style.background = x; hu.value = c0[0]; if (!skip) tx.value = x; };
    hu.style.background = 'linear-gradient(to right,' + [0, 60, 120, 180, 240, 300, 360].map(function (x) { return 'hsl(' + x + ' 100% 50%)'; }).join(',') + ')'; // הגוונים עצמם, תוכן הבורר ולא עיצוב
    var at = function (e) { var r = sv.getBoundingClientRect(), q = function (v) { return Math.min(1, Math.max(0, v)); }; c0[1] = q((e.clientX - r.left) / r.width); c0[2] = 1 - q((e.clientY - r.top) / r.height); show(); };
    sv.addEventListener('pointerdown', function (e) { sv.setPointerCapture(e.pointerId); at(e); sv.onpointermove = at; }); sv.addEventListener('pointerup', function () { sv.onpointermove = null; });
    sv.addEventListener('keydown', function (e) { var k = { ArrowRight: [1, .03], ArrowLeft: [1, -.03], ArrowUp: [2, .03], ArrowDown: [2, -.03] }[e.key]; if (!k) return; e.preventDefault(); c0[k[0]] = Math.min(1, Math.max(0, c0[k[0]] + k[1])); show(); });
    hu.addEventListener('input', function (e) { e.stopPropagation(); c0[0] = +hu.value; show(); }); tx.addEventListener('input', function () { var v = hsv(tx.value); if (v) { c0 = v; show(true); } }); show(); d.querySelector('[data-x=ok]').addEventListener('click', function () { close(); commit(el, hex(c0)); });
    d.addEventListener('click', function (e) { var b = e.target.closest('[data-c]'); if (b) { close(); commit(el, b.dataset.c.toLowerCase()); } });
    tx.addEventListener('keydown', function (e) { if (e.key === 'Enter' && /^#[0-9a-f]{6}$/i.test(e.target.value)) { close(); commit(el, e.target.value.toLowerCase()); } });
  }

  // ------------------------------------------------------------ חיבור לפקדים שבדף
  function text(el) {
    if (el.tagName === 'SELECT') { var o = el.options[el.selectedIndex]; return '<span>' + A.esc(o ? o.textContent : '') + '</span>' + IC('down'); }
    if (el.type === 'color') return '<i style="background:' + A.esc(el.value) + '"></i>';
    if (el.type === 'time') return IC('clock') + '<span class="ltr">' + (el.value ? A.esc(el.value) : '––:––') + '</span>';
    return IC('cal') + '<span>' + (el.value ? A.esc(A.heb(el.value, true)) + ' <small class="ltr">' + (+el.value.slice(8)) + '/' + (+el.value.slice(5, 7)) + '</small>' : 'בחירת תאריך') + '</span>';
  }
  function one(el) {
    if (el._pk) return; var sel = el.tagName === 'SELECT', b = document.createElement('button'); b.type = 'button'; el._pk = b;
    b.className = 'pk pk-' + (sel ? 'sel' : el.type); b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false'); if (el.title) b.title = el.title; if (el.disabled) b.disabled = true;
    var sync = function () { b.innerHTML = text(el); b.classList.toggle('is-empty', !el.value && !sel); };
    var pr = Object.getOwnPropertyDescriptor(sel ? HTMLSelectElement.prototype : HTMLInputElement.prototype, 'value');
    Object.defineProperty(el, 'value', { configurable: true, get: function () { return pr.get.call(el); }, set: function (v) { pr.set.call(el, v); sync(); } });
    el.addEventListener('change', sync); if (sel) new MutationObserver(sync).observe(el, { childList: true, subtree: true, characterData: true });
    var ui = sel ? listUI : el.type === 'time' ? timeUI : el.type === 'color' ? colorUI : dateUI;
    el.classList.add('pk-src'); el.tabIndex = -1; el.setAttribute('aria-hidden', 'true');
    el.addEventListener('mousedown', function (e) { e.preventDefault(); }); el.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); ui(el, b); });
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); ui(el, b); });
    sync(); el.insertAdjacentElement('afterend', b);
  }
  var Q = 'input[type=date],input[type=time],input[type=color]'; // select: seg.js
  function scan(n) { if (n.nodeType !== 1) return; if (n.matches(Q)) one(n); n.querySelectorAll(Q).forEach(one); }
  function init() {
    scan(document.body); new MutationObserver(function (l) { l.forEach(function (m) { m.addedNodes.forEach(scan); }); }).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('pointerdown', function (e) { if (open && !open.pop.contains(e.target) && !open.btn.contains(e.target)) { var o = open; open = null; o.pop.remove(); o.btn.setAttribute('aria-expanded', 'false'); } }, true);
    document.addEventListener('keydown', function (e) { if (open && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }, true);
    window.addEventListener('resize', function () { if (open) close(); });
  }
  return { init: init, close: close };
})();
