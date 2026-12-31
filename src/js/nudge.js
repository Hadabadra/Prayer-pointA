/* אברך — תזכורות למילוי: חשבון נפש, בואו חשבון, קבלות, לימוד יומי ומה למדתי. כל אחת לפי בחירה, עם שעה משלה, ורק כשעוד לא מולא.
   a:conf.nd = { <מזהה>: { t: 'HH:MM', pop: תזכורת קופצת } }. מזהים: hn, hs, kab, dl (כל הלימוד היומי), g:<קביעות>, dn (מה למדתי, כל היום), w:<סדר>.
   הקופצות דרך alarm.js, והאחרות דרך remind.js. נטען גם ברקע, ולכן קורא ישר מהאחסון. אין תזכורות בשבת וביום טוב. */
'use strict';

var ND = (function () {
  var DEF = { hn: '22:00', hs: '22:15', kab: '21:30', dl: '21:00', dn: '20:30' }, last = '';
  function conf() { return A.peek('a:conf') || {}; }
  function set() { return conf().nd || {}; }
  // [מזהה, שם, עמוד, לאן לקפוץ, שעה מוצעת]
  function parts() {
    var c = conf(), o = [['hn', 'חשבון נפש', 'kab', '#hn-day', DEF.hn], ['kab', 'סימון הקבלות', 'kab', '#kb-day', DEF.kab], ['hs', 'בואו חשבון', 'hesbon', '#main', DEF.hs], ['dl', 'סימון הלימוד היומי', 'plan', '#dl-goals', DEF.dl]];
    (c.goals || []).filter(function (g) { return !g.off; }).forEach(function (g) { o.push(['g:' + g.id, g.text, 'plan', '#dl-goals', DEF.dl, 'dl']); }); o.push(['dn', 'מה למדתי', 'done', '#dn-day', DEF.dn]);
    SD.list().forEach(function (s) { if (s.kind !== 'flex') o.push(['w:' + s.id, 'מה למדתי ב' + s.name, 'done', '#dn-day', s.to || DEF.dn, 'dn', s.id]); }); return o.filter(function (x) { return !A.hidden(x[2]); });
  }
  function rest(k) { var h = HD.info(k); return A.wd(k) === 6 || !!(h && h.t === 'yt'); }
  // האם נשאר מה למלא ביום הזה
  async function open(id, k) {
    var d, h; if (id === 'hn') { h = (await A.get('a:hn', {})) || {}; var o = (h.d || {})[k]; return !o || !(o.good || o.fix || o.t || Object.keys(o.r || {}).some(function (i) { return !(o.au || {})[i]; })); } if (id === 'hs') { h = ((await A.get('a:sl:' + A.ym(k), {})) || {})[k] || {}; return !Object.keys(h).some(function (m) { return /^\d+$/.test(m); }); }
    if (id === 'kab') { d = await KB.data(); return d.list.some(function (x) { return KB.on(x, k) && !(d.log[k] || {})[x.id]; }); }
    await SD.load([k]); d = SD.day(k); var gs = (conf().goals || []).filter(function (g) { return !g.off; }), due = function (g) { return !(g.bk && g.bk.sch) || g.bk.sch.some(function (e) { return e[0] === k; }); };
    if (id === 'dl') return gs.some(function (g) { return due(g) && !(d.g || {})[g.id]; }); if (/^g:/.test(id)) { var g = gs.filter(function (x) { return 'g:' + x.id === id; })[0]; return !!g && due(g) && !(d.g || {})[g.id]; }
    if (id === 'dn') return !Object.keys(d.w || {}).length && !Object.keys(d.wr || {}).length; var s = id.slice(2); return SD.on(k).some(function (x) { return x.id === s; }) && !(d.w || {})[s] && !(d.wr || {})[s];
  }
  // התזכורות של יום, שעוד לא מולאו: [{ id, n, t, pop, go, f }]
  async function due(k) { if (rest(k)) return []; var s = set(), o = [], P = parts(), tod = k === A.today(); for (var i = 0; i < P.length; i++) { var x = s[P[i][0]]; if (!x || !x.t) continue; if (/^w:/.test(P[i][0]) && !SD.on(k).some(function (q) { return q.id === P[i][6]; })) continue; if (tod ? await open(P[i][0], k) : true) o.push({ id: P[i][0], n: P[i][1], t: x.t, pop: !!x.pop, go: P[i][2], f: P[i][3] }); } return o; }
  function text(x) { return x.id === 'kab' || x.id === 'dl' || /^g:/.test(x.id) ? 'לסמן: ' + x.n.replace(/^סימון /, '') : 'למלא: ' + x.n; }
  function html() {
    var s = set(), last = ''; return '<div id="set-nd"><p class="muted">מסמנים על מה להזכיר ובאיזו שעה. אם כבר מילאתם, אין תזכורת. אין תזכורות בשבת וביום טוב.</p>' + parts().map(function (p) { var x = s[p[0]]; return '<div class="nd-r' + (p[5] ? ' is-sub' : '') + '"><label class="sd-inl"><input type="checkbox" class="sw" data-nd="on" data-id="' + A.esc(p[0]) + '"' + (x ? ' checked' : '') + '> <span' + (p[5] ? ' data-i18n-skip' : '') + '>' + A.esc(p[1]) + '</span></label>' + (x ? '<label>בשעה <input type="time" data-nd="t" data-id="' + A.esc(p[0]) + '" value="' + A.esc(x.t) + '"></label><label class="sd-inl"><input type="checkbox" data-nd="pop" data-id="' + A.esc(p[0]) + '"' + (x.pop ? ' checked' : '') + '> קופצת, עם צליל</label>' : '') + '</div>'; }).join('') + '</div>';
  }
  async function change(e) {
    var d = e.target.dataset || {}; if (!d.nd) return false; var c = await A.get('a:conf', {}), s = c.nd = Object.assign({}, c.nd), p = parts().filter(function (x) { return x[0] === d.id; })[0];
    if (d.nd === 'on') { if (e.target.checked) s[d.id] = { t: p[4] }; else delete s[d.id]; } else if (s[d.id]) { s[d.id] = Object.assign({}, s[d.id]); if (d.nd === 't') s[d.id].t = e.target.value || p[4]; else if (e.target.checked) s[d.id].pop = true; else delete s[d.id].pop; }
    if (!Object.keys(s).length) delete c.nd; await A.set('a:conf', c); if (d.nd === 'on') { var b = A.$('set-nd'); if (b) { var y = document.createElement('div'); y.innerHTML = html(); b.replaceWith(y.firstChild); var f = document.querySelector('#set-nd [data-nd=on][data-id="' + CSS.escape(d.id) + '"]'); if (f) f.focus(); } } return true;
  }
  // מולא משהו: מבטלים את התזכורת של היום
  A.onSet(function (k) { if (!window.RM || !Object.keys(set()).length || !/^a:(?:hn$|d:|sl:)/.test(k)) return; clearTimeout(ND.tm); ND.tm = setTimeout(async function () { try { var n = (await due(A.today())).map(function (x) { return x.id; }).join(); if (n !== last) { last = n; RM.later(); } } catch (e) {} }, 1500); });
  return { parts: parts, due: due, open: open, text: text, html: html, change: change };
})();
