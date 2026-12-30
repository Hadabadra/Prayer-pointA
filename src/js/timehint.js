/* TH — קל לבחור 2:00 ולהתכוון ל-2 בצהריים (#235). אחרי בחירת שעה בין 1:00 ל-5:59: ״בלילה״ וכפתור אחד לאחר הצהריים. */
var TH = (function () {
  'use strict';
  function show(i) {
    var n = i.parentNode && [].filter.call(i.parentNode.children, function (x) { return x.classList.contains('th-hint') && x.dataset.th === (i.id || i.dataset.f || i.dataset.h || i.dataset.a || i.dataset.x || ''); })[0], v = i.value, h = +v.slice(0, 2);
    if (n) n.remove();
    if (!/^\d\d:\d\d/.test(v)) return;
    var night = h >= 1 && h < 6, noon = (h + 12) + v.slice(2, 5);
    if (!night) return;
    var s = document.createElement('span'); s.className = 'th-hint muted'; s.dataset.th = i.id || i.dataset.f || i.dataset.h || i.dataset.a || i.dataset.x || '';
    s.innerHTML = '<span>בלילה</span> <button type="button" class="a-btn is-s" title="החלפה לשעה אחרי הצהריים">← ' + noon + '</button>';
    s.querySelector('button').addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); i.value = noon; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); });
    var p = i.nextElementSibling; (p && /button/i.test(p.tagName) ? p : i).after(s);
  }
  document.addEventListener('change', function (e) { var i = e.target; if (i && i.matches && i.matches('input[type=time]')) setTimeout(function () { if (i.isConnected) show(i); }, 0); }, true);
  return { show: show };
})();
