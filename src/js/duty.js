/* אברך — עמוד חובות הלימוד: מה חסר עכשיו, וההגדרות של הצלצול, ההדלקה והנעילה (enforce.js). עד 0.21 הן היו בתוך ההגדרות. */
'use strict';

(function () {
  function sw(on, t) { return '<span class="sd-chip' + (on ? ' is-full' : '') + '">' + t + ': ' + (on ? 'פועל' : 'כבוי') + '</span>'; }
  async function render(el) {
    var c = await A.get('a:conf', {}), e = c.enf || {}, l = window.AVRECH_STANDALONE ? [] : await EN.debts(), q = EN.quiet();
    el.innerHTML = '<div class="a-head"><h2>' + A.esc(A.titleOf('duty')) + '</h2></div><p class="muted">בוחרים מה חובה ללמוד, ומה קורה כשהיא לא מולאה: צלצול, הדלקת המחשב או נעילה על אוצריא עד להשלמה.</p>' +
      (window.AVRECH_STANDALONE ? '' : '<section class="a-card" id="dt-now"><h3>עכשיו</h3><p>' + sw((e.ring || {}).on, 'צלצול') + ' ' + sw((e.wake || {}).on, 'הדלקת המחשב') + ' ' + sw((e.lock || {}).on, 'נעילה') + '</p>' + (q ? '<p>שבת או יום טוב. אין צלצול ואין נעילה.</p>' : l.map(function (d) { return '<div class="ch-r"><div class="kb-m"><b>' + A.esc(d.text) + '</b><small class="muted">כבר ' + PL.cnt(d.m, 'דקה', 'דקות') + '</small></div><button type="button" class="a-btn is-s" data-dt="' + (/^s/.test(d.id) ? 'sedarim' : /^p/.test(d.id) ? 'plan' : /^t/.test(d.id) ? 'tasks' : 'goals') + '">לרישום</button></div>'; }).join('') || '<p class="muted">אין עכשיו חובה שלא מולאה.</p>') + '</section>') +
      AW.setHtml(c, ['enf']) + BR.hint();
    AW.wireSet(el); var f = el.onclick; el.onclick = async function (x) { var b = x.target.closest('[data-dt]'); if (b) return A.go(b.dataset.dt); if (await AW.plugClick(x)) return; return f(x); };
  }
  A.page({ id: 'duty', title: 'חובות הלימוד', render: render });
})();
