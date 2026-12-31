/* אברך — בורר במקום תפריט נפתח, בכל התוסף ובכל חלונית. מעט אפשרויות: כולן בשורה. הרבה: כפתור שפותח חלונית.
   ה-select נשאר בדף, שקוף, ומחזיק את הערך: הקוד של כל עמוד קורא אותו ומאזין לו כרגיל. */
'use strict';

var SG = (function () {
  var N = 5, LEN = 44, pop = null, desc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  function opts(s) { return [].slice.call(s.options); }
  function close(back) { if (!pop) return; var p = pop; pop = null; p.box.remove(); p.btn.setAttribute('aria-expanded', 'false'); if (back) p.btn.focus(); }
  function pick(s, i) { var ch = s.selectedIndex !== i; s.selectedIndex = i; sync(s); if (!ch) return; ['input', 'change'].forEach(function (e) { s.dispatchEvent(new Event(e, { bubbles: true })); }); }
  function sync(s) {
    var u = s._sg; if (!u) return; u.hidden = s.hidden; var i = s.selectedIndex; if (u._pop) { var o = s.options[i]; u.firstChild.firstChild.textContent = o ? o.textContent : ''; u.firstChild.disabled = s.disabled; return; }
    [].forEach.call(u.children, function (b, n) { var on = n === i; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', String(on)); b.tabIndex = on || i < 0 && !n ? 0 : -1; b.disabled = s.disabled || s.options[n].disabled; });
  }
  function name(s) { var l = s.closest('label'), t = s.getAttribute('aria-label') || ''; if (!t && l) { var c = l.cloneNode(true); c.querySelectorAll('select,.sg,small,input').forEach(function (x) { x.remove(); }); t = c.textContent.replace(/\s+/g, ' ').trim(); } return t; }
  function open(s, btn) {
    if (pop) { var same = pop.btn === btn; close(); if (same) return; } var box = document.createElement('div'); box.className = 'sg-pop'; box.setAttribute('role', 'listbox'); if (s.closest('[data-i18n-skip]')) box.setAttribute('data-i18n-skip', '');
    opts(s).forEach(function (o, i) { var b = document.createElement('button'); b.type = 'button'; b.textContent = o.textContent; b.setAttribute('role', 'option'); b.setAttribute('aria-selected', String(i === s.selectedIndex)); b.disabled = o.disabled; b.onclick = function (e) { e.stopPropagation(); close(true); pick(s, i); }; box.appendChild(b); });
    box.addEventListener('keydown', function (e) { var l = [].slice.call(box.children), i = l.indexOf(document.activeElement), d = { ArrowDown: 1, ArrowLeft: 1, ArrowUp: -1, ArrowRight: -1 }[e.key]; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); } else if (d) { e.preventDefault(); (l[i + d] || l[d > 0 ? 0 : l.length - 1]).focus(); } });
    document.body.appendChild(box); pop = { box: box, btn: btn }; btn.setAttribute('aria-expanded', 'true');
    var r = btn.getBoundingClientRect(), h = Math.min(box.offsetHeight, innerHeight * .6), up = r.bottom + h + 12 > innerHeight && r.top > innerHeight - r.bottom; box.style.maxHeight = Math.max(140, (up ? r.top : innerHeight - r.bottom) - 16) + 'px'; box.style.left = Math.max(8, Math.min(innerWidth - box.offsetWidth - 8, r.right - box.offsetWidth)) + 'px'; if (up) box.style.bottom = innerHeight - r.top + 6 + 'px'; else box.style.top = r.bottom + 6 + 'px';
    var c = box.querySelector('[aria-selected=true]') || box.firstChild; if (c) { c.focus({ preventScroll: true }); box.scrollTop = c.offsetTop - box.clientHeight / 2; }
  }
  function build(s) {
    if (s.multiple || s.size > 1 || s.closest('[data-no-sg]')) return; if (s._sg) { s._sg.remove(); s._sg = null; } var l = opts(s), inl = l.length > 1 && l.length <= N && l.reduce(function (a, o) { return a + o.textContent.length; }, 0) <= LEN, u = document.createElement('span'), nm = name(s);
    if (inl) { u.className = 'a-seg sg'; u.setAttribute('role', 'radiogroup'); l.forEach(function (o, i) { var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.textContent = o.textContent; b.onclick = function (e) { e.preventDefault(); pick(s, i); }; u.appendChild(b); }); u.addEventListener('keydown', function (e) { var d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); var i = (s.selectedIndex + d + l.length) % l.length; pick(s, i); var q = s._sg && s._sg.children[i]; if (q && q.isConnected) q.focus(); }); }
    else { u.className = 'sg sg-b'; u._pop = 1; var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-haspopup', 'listbox'); b.setAttribute('aria-expanded', 'false'); b.innerHTML = '<span></span>' + IC('down'); b.onclick = function (e) { e.preventDefault(); e.stopPropagation(); open(s, b); }; u.appendChild(b); }
    if (nm) (inl ? u : u.firstChild).setAttribute(inl ? 'aria-label' : 'title', nm); s.classList.add('sg-s'); s.tabIndex = -1; s.setAttribute('aria-hidden', 'true'); s.after(u); s._sg = u;
    if (!s._sgv) { s._sgv = 1; Object.defineProperty(s, 'value', { configurable: true, get: function () { return desc.get.call(s); }, set: function (v) { desc.set.call(s, v); sync(s); } }); s.addEventListener('change', function () { sync(s); }); s.addEventListener('focus', function () { var q = s._sg && (s._sg.querySelector('.is-on') || s._sg.querySelector('button')); if (q) q.focus(); }); } sync(s);
  }
  function scan(n) { if (n.nodeType !== 1) return; if (n.tagName === 'SELECT') build(n); else n.querySelectorAll('select').forEach(function (s) { if (!s._sg) build(s); }); }
  function start() {
    scan(document.body); new MutationObserver(function (m) { m.forEach(function (x) { if (x.type === 'attributes') { if (x.target._sg) sync(x.target); return; } if (x.target.tagName === 'SELECT') { if (x.target.isConnected) build(x.target); return; } x.addedNodes.forEach(scan); }); if (pop && !pop.btn.isConnected) close(); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'disabled'] });
    document.addEventListener('click', function (e) { if (pop && !pop.box.contains(e.target)) close(); }, true); addEventListener('resize', function () { close(); }); document.addEventListener('scroll', function (e) { if (pop && e.target !== pop.box) close(); }, true);
  }
  start(); return { build: build, sync: sync };
})();
