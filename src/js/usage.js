/* אברך — מה היה פתוח באוצריא: כמה זמן נמדד בכל ספר ובאילו מקומות. נמדד במופע הרקע, ונשמר רק במחשב הזה.
   a:us:YYYY-MM = { 'YYYY-MM-DD': { <ספר>: { s: שניות, r: { <מקום>: שניות }, i: אינדקס אחרון, f: 'HH:MM' ראשון, l: 'HH:MM' אחרון } } }
   a:conf.us = { off, idle: דקות בלי תזוזה שאחריהן המדידה נעצרת (15), min: לא להציג ספר שנפתח לפחות מכך וכך דקות (1), no: [ספרים שלא נמדדים] }
   הרעיון של עצירה אחרי חוסר פעילות: מונה הזמן שהוצע ב״מתמחים טופ״, ו-ActivityWatch. אין כאן קוד משם. */
'use strict';

var US = (function () {
  var cur = null, last = 0, at = 0, reading = true, acc = {}, busy = false;
  function cfg() { var c = (A.peek('a:conf') || {}).us || {}; return { off: !!c.off, idle: Math.min(120, Math.max(2, +c.idle || 15)), min: Math.max(0, c.min == null ? 1 : +c.min), no: c.no || [] }; }
  function strip(s) { return String(s || '').replace(/<[^>]+>/g, '').trim(); }

  // ------------------------------------------------------------ המדידה (ברקע)
  function add(now) {
    var dt = at ? now - at : 0; at = now; if (!cur || !reading || dt <= 0 || dt > 90000) return; var c = cfg(); if (c.off || now - last > c.idle * 60000 || c.no.indexOf(cur.b) >= 0) return;
    var k = A.today(), d = acc[k] = acc[k] || {}, x = d[cur.b] = d[cur.b] || { s: 0, r: {}, f: A.hhmm(A.nowMin()) }; x.s += dt / 1000; x.l = A.hhmm(A.nowMin()); x.i = cur.i; if (cur.r) x.r[cur.r] = (x.r[cur.r] || 0) + dt / 1000;
  }
  async function flush() {
    var ks = Object.keys(acc); if (busy || !ks.length) return; busy = true; var take = acc; acc = {};
    try { for (var i = 0; i < ks.length; i++) { var key = 'a:us:' + A.ym(ks[i]), r = await A.raw('storage.get', { key: key }); if (!r.ok) { acc[ks[i]] = merge(take[ks[i]], acc[ks[i]]); continue; } var M = r.data || {}; M[ks[i]] = merge(M[ks[i]], take[ks[i]]); await A.set(key, M); } } finally { busy = false; }
  }
  function merge(a, b) { a = a || {}; Object.keys(b || {}).forEach(function (n) { var x = b[n], y = a[n] = a[n] || { s: 0, r: {}, f: x.f }; y.s = Math.round(y.s + x.s); Object.keys(x.r).forEach(function (r) { y.r[r] = Math.round((y.r[r] || 0) + x.r[r]); }); y.l = x.l; y.i = x.i; if (x.f < y.f) y.f = x.f; }); return a; }
  function moved(d) { var now = Date.now(); add(now); var b = d && strip(d.currentBookId || d.currentBook); last = now; reading = true; cur = b ? { b: b, r: strip(d.currentRef), i: d.currentIndex || 0 } : null; }
  // המעבר למסך אחר של אוצריא עוצר. מבנה ההודעה אינו קבוע בין הגרסאות, ולכן עוצרים רק כשידוע שזה אינו הקורא
  function nav(d) { add(Date.now()); var s = typeof d === 'string' ? d : d && (d.screen || d.to || d.current || d.currentScreen); if (typeof s !== 'string') return; reading = /read/i.test(s); if (reading) last = Date.now(); }
  function bg() {
    Otzaria.on('reader.current_ref_changed', moved); Otzaria.on('navigation.changed', nav); A.raw('reader.getCurrentRef').then(function (r) { if (r.ok && r.data) moved(r.data); });
    setInterval(function () { add(Date.now()); }, 20000); setInterval(function () { flush().catch(function () {}); }, 60000);
  }

  // ------------------------------------------------------------ קריאה
  async function load(keys) { for (var i = 0, m = A.yms(keys); i < m.length; i++) await A.get('a:us:' + m[i], {}); }
  // [{ b, s, r: [[מקום, שניות]], i, f, l }] מהארוך לקצר
  function of(keys) {
    var o = {}, c = cfg(); keys.forEach(function (k) { var d = ((A.peek('a:us:' + A.ym(k)) || {})[k]) || {}; Object.keys(d).forEach(function (b) { var x = d[b], y = o[b] = o[b] || { b: b, s: 0, R: {}, f: x.f, l: x.l, i: x.i, n: 0 }; y.s += x.s; y.n++; y.l = x.l; y.i = x.i; Object.keys(x.r || {}).forEach(function (r) { y.R[r] = (y.R[r] || 0) + x.r[r]; }); }); });
    return Object.keys(o).map(function (b) { var x = o[b]; x.r = Object.keys(x.R).map(function (r) { return [r, x.R[r]]; }); return x; }).filter(function (x) { return x.s >= c.min * 60 && c.no.indexOf(x.b) < 0; }).sort(function (a, b) { return b.s - a.s; });
  }
  function dur(s) { var m = Math.round(s / 60); return m < 1 ? 'פחות מדקה' : m < 60 ? PL.cnt(m, 'דקה אחת', 'דקות') : A.dur(m) + ' שעות'; }
  function short(x, r) { return r.indexOf(x.b) === 0 ? r.slice(x.b.length).replace(/^[\s,]+/, '') || r : r; }
  function places(x) { var l = x.r.filter(function (r) { return r[1] >= 20; }); if (!l.length) l = x.r; return l.length > 2 ? short(x, l[0][0]) + ' עד ' + short(x, l[l.length - 1][0]) : l.map(function (r) { return short(x, r[0]); }).join(', '); }
  function friendly(l) { var t = l.reduce(function (n, x) { return n + x.s; }, 0); return !l.length ? '' : 'היו פתוחים ' + PL.cnt(l.length, 'ספר אחד', 'ספרים') + ', ' + dur(t) + ' בסך הכול. רוב הזמן: ' + l[0].b + (places(l[0]) ? ', ' + places(l[0]) : '') + '.'; }
  function sederAt(k, t) { var m = A.toMin(t), s = SD.on(k).filter(function (x) { x = SD.eff(k, x); var a = A.toMin(x.from), b = A.toMin(x.to); if (x.kind === 'flex' || a == null || b == null || m == null) return false; if (b < a) b += 1440; return m >= a - 15 && m < b; })[0]; return s ? s.id : '*'; }
  function row(x, k, max) {
    var d = ' data-b="' + A.esc(x.b) + '"'; return '<div class="us-r"><div class="us-m"><b data-i18n-skip>' + A.esc(x.b) + '</b> <span class="us-t">' + dur(x.s) + '</span><div class="dl-bar"><i style="width:' + Math.max(2, Math.round(100 * x.s / max)) + '%"></i></div><small class="muted"><span data-i18n-skip>' + A.esc(places(x)) + '</span>' + (k ? ' · <span class="ltr">' + A.esc(x.f + '–' + x.l) + '</span>' : '') + '</small></div><span class="ch-b"><button type="button" class="a-btn is-s" data-us="open" data-i="' + (x.i || 0) + '"' + d + '>המשך מכאן</button>' + (k ? '<button type="button" class="a-link" data-us="add"' + d + '>לסיכום</button>' : '') + '<button type="button" class="a-link" data-us="no"' + d + ' title="הספר לא יימדד ולא יוצג">לא למדוד</button></span>' +
      (x.r.length > 1 ? '<details class="us-d"><summary>כל המקומות (' + x.r.length + ')</summary>' + x.r.slice(0, 200).map(function (r) { return '<div><span data-i18n-skip>' + A.esc(short(x, r[0])) + '</span> <small class="muted">' + dur(r[1]) + '</small></div>'; }).join('') + '</details>' : '') + '</div>';
  }
  async function html(k, keys) {
    if (!FL.can()) return ''; await load(keys.concat([k])); var c = cfg(), l = of([k]), w = of(keys), max = l.length ? l[0].s : 1, wm = w.length ? w[0].s : 1;
    return '<section class="a-card" id="us-day"><h3>מה היה פתוח באוצריא</h3>' + (c.off ? '<p>המדידה כבויה. <button type="button" class="a-btn is-s" data-us="on">להפעיל</button></p>' : l.length ? '<p>' + A.esc(friendly(l)) + '</p>' + l.map(function (x) { return row(x, k, max); }).join('') + '<p class="f-src"><button type="button" class="a-btn is-s is-pri" data-us="all">להוסיף את כולם לסיכום</button></p>' : '<p class="muted">עוד לא נמדד לימוד ביום הזה. המדידה פועלת כשספר פתוח בקורא של אוצריא.</p>') +
      (w.length ? '<details class="us-w"><summary><b>לפי ספר, בכל הטווח שלמטה</b> <span class="muted">' + dur(w.reduce(function (n, x) { return n + x.s; }, 0)) + '</span></summary>' + w.slice(0, 40).map(function (x) { return row(x, '', wm); }).join('') + '</details>' : '') +
      '<p class="muted">אחרי ' + c.idle + ' דקות בלי תזוזה בספר המדידה נעצרת. הרישום נשמר רק במחשב הזה, ואינו נוסף לשעות הלימוד. כדי למדוד גם כש״אברך״ סגור, מאשרים לתוסף באוצריא פעולה ברקע. להיסטוריה של כל הפעילות באוצריא, ולא רק הספרים: ' + AW.plugLink('timeline-plugin', 'התוסף ״ציר זמן״') + '.</p></section>';
  }
  async function toSum(k, l) { await SD.load([k]); await SD.edit(k, function (d) { l.forEach(function (x) { var id = sederAt(k, x.f), ref = { b: x.b, r: x.r.length ? x.r[x.r.length - 1][0] : '', i: x.i || 0 }; d.wr = d.wr || {}; var q = d.wr[id] = d.wr[id] || []; if (!q.some(function (y) { return y.b === ref.b && y.r === ref.r; })) q.push(ref); d.w = d.w || {}; var t = x.b + (places(x) ? ', ' + places(x) : '') + ' (' + dur(x.s) + ')'; if ((d.w[id] || '').indexOf(x.b) < 0) d.w[id] = (d.w[id] ? d.w[id] + '\n' : '') + t; }); }); A.toast('נוסף לסיכום, לפי הסדר שבו הספר היה פתוח', 'ok'); return A.refresh(); }
  async function put(f) { var c = await A.get('a:conf', {}); c.us = Object.assign({}, c.us); f(c.us); await A.set('a:conf', c); return A.refresh(); }
  async function click(e, k) {
    var b = e.target.closest('[data-us]'); if (!b) return false; var a = b.dataset.us, n = b.dataset.b;
    if (a === 'on') await put(function (u) { delete u.off; }); else if (a === 'open') await BK.open({ b: n, i: +b.dataset.i }); else if (a === 'all') await toSum(k, of([k])); else if (a === 'add') await toSum(k, of([k]).filter(function (x) { return x.b === n; }));
    else if (a === 'no' && (await A.confirm('לא למדוד', 'לא למדוד ולא להציג את ״' + n + '״? אפשר לבטל בהגדרות העמוד.'))) await put(function (u) { u.no = (u.no || []).concat(n); }); return true;
  }
  function setHtml() { var c = cfg(); return '<div id="set-us"><label class="sd-inl"><input type="checkbox" class="sw" id="us-on"' + (c.off ? '' : ' checked') + '> למדוד כמה זמן כל ספר פתוח</label><label>לעצור אחרי <input type="number" class="mk-n" min="2" max="120" id="us-i" value="' + c.idle + '"> דקות בלי תזוזה</label><label>לא להציג ספר שנפתח לפחות מ־ <input type="number" class="mk-n" min="0" max="60" id="us-m" value="' + c.min + '"> דקות</label><label>ספרים שלא נמדדים, שורה לכל ספר <textarea id="us-n" rows="2">' + A.esc(c.no.join('\n')) + '</textarea></label></div>'; }
  function save(c, el) { var g = function (i) { return el.querySelector('#us-' + i); }; c.us = { off: g('on').checked ? undefined : true, idle: +g('i').value || 15, min: Math.max(0, +g('m').value || 0), no: g('n').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean) }; }
  return { bg: bg, html: html, click: click, of: of, load: load, friendly: friendly, setHtml: setHtml, save: save, moved: moved, nav: nav, add: add, flush: flush, dur: dur, _t: function (x) { at = x; last = x; } };
})();
