/* אברך — צמצום חלוניות: לחיצה על החץ שבכותרת של כל חלונית, בכל עמוד. x:fold = { '<עמוד>/<חלונית>': 1 מצומצמת | 0 פתוחה }.
   חלונית שנפתחת מעצמה (details) נשמרת כאן רק אחרי שהמשתמש עצמו פתח או סגר אותה. */
'use strict';

var FO = (function () {
  function key(p, c, h) { return p + '/' + (c.id || h.textContent.replace(/\s+/g, ' ').trim().slice(0, 40)); }
  async function put(k, v) { var s = (await A.get('x:fold', {})) || {}; s[k] = v ? 1 : 0; await A.set('x:fold', s); }
  function paint(c, b, on) { c.classList.toggle('is-shut', on); b.setAttribute('aria-expanded', String(!on)); b.title = on ? 'פתיחה' : 'צמצום'; b.setAttribute('aria-label', b.title); }
  async function apply(el, p) {
    var s = (await A.get('x:fold', {})) || {};
    el.querySelectorAll('.a-card').forEach(function (c) {
      if (c.parentElement.closest('.a-card') || c.id === 'ch-call') return;
      if (c.tagName === 'DETAILS') { var m = c.querySelector(':scope > summary'); if (!m) return; var k0 = key(p, c, m.querySelector('b') || m); if (k0 in s) c.open = !s[k0]; m.addEventListener('click', function () { setTimeout(function () { put(k0, !c.open); }, 0); }); return; }
      var h = c.querySelector(':scope > h3'); if (!h || h.querySelector('.fo-b')) return; var k = key(p, c, h), b = document.createElement('button'); b.type = 'button'; b.className = 'a-x fo-b'; b.innerHTML = IC('down'); h.classList.add('fo-h'); h.appendChild(b); paint(c, b, !!s[k]);
      b.addEventListener('click', function (e) { e.stopPropagation(); var on = !c.classList.contains('is-shut'); paint(c, b, on); put(k, on); });
    });
  }
  // קפיצה למקום בעמוד, מהחיפוש למשל, פותחת את החלונית שלו
  function show(t) { var c = t && t.closest && t.closest('.a-card.is-shut'); if (c) paint(c, c.querySelector('.fo-b'), false); }
  return { apply: apply, show: show };
})();
