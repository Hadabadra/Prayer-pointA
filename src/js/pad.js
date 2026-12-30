/* אברך — עזרי מילוי בכל תיבה (#228): בחירת מספר מאנשי הקשר, השלמת הסיומת של כתובת מייל, ולוח מקשים על המסך (מספרים או אותיות, לפי התיבה).
   a:conf.pad = 'on': הלוח נפתח מעצמו. אחרת הוא נפתח בלחיצה על הכפתור שליד התיבה, במספרי טלפון. */
'use strict';

(function () {
  var MAILS = ['gmail.com', 'outlook.com', 'hotmail.com', 'walla.co.il', '9900.co.il', 'neto.net.il', 'bezeqint.net', 'okmail.co.il'], pad = null, cur = null;
  function on() { return (A.peek('a:conf') || {}).pad === 'on'; }
  function deco(root) {
    if (!root.querySelectorAll) return; root.querySelectorAll('input[type=tel]:not([data-dk])').forEach(function (i) { i.dataset.dk = 1; var s = document.createElement('span'); s.className = 'dk-b'; s.innerHTML = '<button type="button" class="a-btn is-i" data-dk0="ct" title="בחירה מאנשי הקשר" aria-label="בחירה מאנשי הקשר">' + IC('chav') + '</button><button type="button" class="a-btn is-i" data-dk0="pad" title="לוח מקשים" aria-label="לוח מקשים">' + IC('custom') + '</button>'; i.insertAdjacentElement('afterend', s); });
    root.querySelectorAll('input[type=email]:not([data-dk])').forEach(function (i) { i.dataset.dk = 1; var d = document.createElement('datalist'); d.id = A.uid('dl'); i.insertAdjacentElement('afterend', d); i.setAttribute('list', d.id); i.addEventListener('input', function () { var p = i.value.split('@'), n = p[0].trim(); d.innerHTML = n ? MAILS.filter(function (m) { return !p[1] || m.indexOf(p[1]) === 0; }).map(function (m) { return '<option value="' + A.esc(n + '@' + m) + '">'; }).join('') : ''; }); });
  }
  new MutationObserver(function (l) { l.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) deco(n); }); }); }).observe(document.documentElement, { childList: true, subtree: true });

  function put(i, v) { i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }
  async function pickCt(i) { var c = await CT.choose(); if (c) { put(i, c[1]); i.dispatchEvent(new Event('change', { bubbles: true })); } }
  // ------------------------------------------------------------ לוח המקשים
  var NUM = ['123', '456', '789', '*0#'], HEB = ['קראטוןםפ', 'שדגכעיחלךף', 'זסבהנמצתץ'], DIG = ['1234567890'];
  function kind(i) { return i.type === 'tel' || i.type === 'number' || i.inputMode === 'numeric' || i.id === 'ch-key' ? 'n' : /^(?:text|search|email|password)$/.test(i.type) || i.tagName === 'TEXTAREA' ? 't' : ''; }
  function close() { if (pad) pad.remove(); pad = cur = null; }
  function open(i) {
    var k = kind(i); if (!k || pad && cur === i) return; close(); cur = i; pad = document.createElement('div'); pad.className = 'dk-p is-' + k; pad.setAttribute('role', 'group'); pad.setAttribute('aria-label', 'לוח מקשים');
    pad.innerHTML = (k === 'n' ? NUM : DIG.concat(HEB)).map(function (r) { return '<div>' + r.split('').map(function (c) { return '<button type="button" data-dc="' + c + '">' + c + '</button>'; }).join('') + '</div>'; }).join('') + '<div>' + (k === 't' ? ['.', ',', '״', '׳', '@'].map(function (c) { return '<button type="button" data-dc="' + c + '">' + c + '</button>'; }).join('') + '<button type="button" class="is-w" data-dc=" ">רווח</button>' : '') + '<button type="button" class="is-w" data-dc="del">מחיקה</button><button type="button" class="is-w" data-dc="x">סגירה</button></div>';
    document.body.appendChild(pad); pad.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); }); pad.addEventListener('click', function (e) { e.stopPropagation(); var b = e.target.closest('[data-dc]'); if (!b || !cur) return; var c = b.dataset.dc; if (c === 'x') return close(); var s = cur.selectionStart, z = cur.selectionEnd, v = cur.value; if (s == null) { s = z = v.length; } if (c === 'del') { if (s === z) s = Math.max(0, s - 1); c = ''; } put(cur, v.slice(0, s) + c + v.slice(z)); try { cur.setSelectionRange(s + c.length, s + c.length); } catch (x) {} });
  }
  document.addEventListener('focusin', function (e) { if (pad && e.target !== cur && !pad.contains(e.target)) close(); if (on() && e.target.matches && e.target.matches('input,textarea')) open(e.target); });
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-dk0]'); if (!b) return; e.preventDefault(); var i = b.parentNode.previousElementSibling; if (b.dataset.dk0 === 'ct') pickCt(i).catch(ER.log); else if (pad) close(); else { i.focus(); open(i); } });
})();
