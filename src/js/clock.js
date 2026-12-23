/* אברך — הטיימר עצמו: רק אחסון, בלי מסך. משמש את התוסף ואת מופע הרקע (סרגל הקורא של אוצריא). */
'use strict';

var TM = (function () {
  function fresh() { return { at: Date.now(), acc: 0, day: A.today(), s: A.hhmm(A.nowMin()), g: [], s0: A.hhmm(A.nowMin()) }; }
  function elapsed(r) { return r ? (r.acc || 0) + (r.at ? Date.now() - r.at : 0) : 0; }
  // מחזיר { r: המצב החדש, saved: דקות שנשמרו }
  async function op(act) {
    var r = await A.get('a:run', null), saved = 0;
    if (act === 'start') r = r || fresh();
    else if (act === 'pause' && r && r.at) { r.acc = elapsed(r); r.at = 0; if (r.g) r.g.push([r.s0, A.hhmm(A.nowMin())]); }
    else if (act === 'resume' && r && !r.at) { r.at = Date.now(); r.s0 = A.hhmm(A.nowMin()); }
    else if ((act === 'stop' || act === 'save') && r) {
      saved = Math.round(elapsed(r) / 60000); if (r.g && r.at) r.g.push([r.s0, A.hhmm(A.nowMin())]);
      if (saved >= 1) { var key = 'a:tl:' + A.ym(r.day), all = await A.get(key, {}); (all[r.day] = all[r.day] || []).push(Object.assign({ s: r.s, e: A.hhmm(A.nowMin()), m: saved }, r.g && r.g.length > 1 ? { g: r.g } : {})); await A.set(key, all); }
      r = act === 'save' ? fresh() : null;
    }
    await A.set('a:run', r); return { r: r, saved: saved };
  }
  return { op: op, elapsed: elapsed };
})();
