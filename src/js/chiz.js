/* אברך — שאלות חיזוק: כל כמה דקות קופצת שאלה אחת שהמשתמש קבע, הוא עונה בלחיצה, והתשובה נכנסת למעקב של ״בן עליה״.
   עם ״אחת שאלתי״ 1.0.22 (/ask/*) החלונית מעל כל התוכנות, גם כשאוצריא סגורה. בלעדיה: רק כשהלשונית של אברך פתוחה.
   a:conf.cz = { on, every: דקות, f, t: שעות, sed: גם בזמן הסדרים, q: [{ id, t, tp: נושא במעקב | 'g:<קביעות>', off }] }
   a:cz = { 'YYYY-MM-DD': { <שאלה>: [['HH:MM', 0–4]] } }. הציון של היום בנושא: ממוצע התשובות. מה שהמשתמש סימן ביד אינו משתנה (a:hn.d[יום].au = הנושאים שמולאו מכאן). */
'use strict';

var CZ = (function () {
  var LV = [[4, 'כן'], [3, 'קרוב'], [2, 'ממוצע'], [1, 'פחות'], [0, 'לא']], bridge = false, sent = '', popT = null;
  var DEF = [['ratzon', 'האם מה שאני עושה עכשיו הוא רצון ה׳?', 'ratzon', 'לעשות רצון ה׳'], ['daily', 'האם למדתי היום את הלימוד היומי?', 'daily'], ['tef', 'האם התפללתי כמו שצריך?', 'tef'], ['time', 'האם אני מנצל עכשיו את הזמן?', 'time', '', 1], ['dib', 'האם שמרתי על הדיבור?', 'dib', '', 1], ['ben', 'האם נהגתי היטב בבית ועם חברים?', 'ben', '', 1]];
  function conf() { var c = (A.peek('a:conf') || {}).cz || {}; return Object.assign({ on: false, every: 60, f: '09:00', t: '22:00', sed: false }, c, { q: c.q || DEF.map(function (x) { return { id: x[0], t: x[1], tp: x[2], off: x[4] ? true : undefined }; }) }); }
  function active() { return conf().q.filter(function (q) { return !q.off && q.t; }); }
  async function put(f) { var c = await A.get('a:conf', {}), z = conf(); f(z); c.cz = z; await A.set('a:conf', c); }

  // ------------------------------------------------------------ תשובות ← מעקב
  function dayOf(time) { var k = time.slice(0, 10), m = A.toMin(time.slice(11, 16)), c = A.peek('a:conf') || {}, st = c.dayStartM != null ? c.dayStartM : (c.dayStart || 0) * 60; return m < st ? A.add(k, -1) : k; }
  // נושא שאינו במעקב נוסף אליו
  async function topic(q) { var h = await HN.data(), id = q.tp || 'cz_' + q.id; if (/^g:/.test(id)) return id; var l = h.tp || HN.all(); if (l.some(function (x) { return x.id === id; })) return id; var d = DEF.filter(function (x) { return x[0] === q.id && x[2] === id; })[0]; l = l.concat([{ id: id, n: d && d[3] || q.t.replace(/^האם /, '').replace(/\?$/, '').slice(0, 60) }]); h.tp = l; await A.set('a:hn', h); return id; }
  function level(avg) { return avg >= 3 ? 2 : avg >= 1.25 ? 1 : 0; }
  async function record(l) {
    var L = (await A.get('a:cz', {})) || {}, qs = conf().q, touched = {}; l.forEach(function (a) { if (!(a.v >= 0 && a.v <= 4)) return; var k = dayOf(a.time), d = L[k] = L[k] || {}; (d[a.q] = d[a.q] || []).push([a.time.slice(11, 16), a.v]); touched[k] = touched[k] || {}; touched[k][a.q] = a.v; });
    Object.keys(L).sort().slice(0, -400).forEach(function (k) { delete L[k]; }); await A.set('a:cz', L);
    for (var k in touched) for (var id in touched[k]) {
      var q = qs.filter(function (x) { return x.id === id; })[0]; if (!q) continue; var tp = await topic(q);
      if (/^g:/.test(tp)) { if (touched[k][id] === 4) { await SD.load([k]); await SD.edit(k, function (d) { d.g = d.g || {}; d.g[tp.slice(2)] = 1; }); } continue; }
      var v = []; qs.forEach(function (x) { if ((x.tp || 'cz_' + x.id) === tp) ((L[k] || {})[x.id] || []).forEach(function (y) { v.push(y[1]); }); }); var lv = level(v.reduce(function (a, b) { return a + b; }, 0) / v.length);
      await HN.save(k, function (o) { o.r = o.r || {}; o.au = o.au || {}; if (o.r[tp] == null || o.au[tp]) { o.r[tp] = lv; o.au[tp] = 1; } });
    }
  }

  // ------------------------------------------------------------ מתי, ומול הגשר
  function rest(k) { var h = HD.info(k); return A.wd(k) === 6 || !!(h && h.t === 'yt'); }
  function abs(k, m) { var p = k.split('-'); return Math.round(new Date(+p[0], +p[1] - 1, +p[2]).getTime() / 60000 + m); }
  function windows() {
    var c = conf(), a = A.toMin(c.f), b = A.toMin(c.t), o = [], S = c.sed ? [] : PH.windows(); if (a == null || b == null) return o; if (b <= a) b += 1440;
    A.range(A.today(), A.add(A.today(), 7)).forEach(function (k) { if (rest(k)) return; var w = [[abs(k, a), abs(k, b)]]; S.forEach(function (z) { w = w.reduce(function (r, x) { if (x[1] <= z[0] || x[0] >= z[1]) return r.concat([x]); if (x[0] < z[0]) r.push([x[0], z[0]]); if (x[1] > z[1]) r.push([z[1], x[1]]); return r; }, []); }); o = o.concat(w); }); return o;
  }
  function app() { return A.has() && !window.AVRECH_STANDALONE; }
  async function sync() {
    var c = conf(), cf = A.peek('a:conf') || {}, on = c.on && !A.hidden('kab') && active().length > 0; bridge = false; if (!app() || !on && !(await A.get('x:ask', 0))) return; try { if (cf.br === false) throw 0; if (!EN.version()) await EN.find(); if (!PH.newer(EN.version(), '1.0.22')) return;
      await SD.load(A.range(A.today(), A.add(A.today(), 7))); var b = { on: on, every: c.every, windows: on ? windows() : [], list: active().map(function (q) { return { id: q.id, t: q.t }; }) }, k = JSON.stringify(b); if (k !== sent) { await EN.call('/ask/set', b, 15000); sent = k; await A.set('x:ask', on ? 1 : 0); } bridge = on; await pull(); } catch (e) { sent = ''; }
  }
  var busy = false;
  async function pull() {
    if (busy) return; busy = true; try { var l = (await EN.call('/ask/answers', {}, 10000)).answers || []; if (!l.length) return; var had = (await A.get('x:askd', [])) || [], n = l.filter(function (a) { return had.indexOf(a.id) < 0; }); if (n.length) { await A.set('x:askd', had.concat(n.map(function (a) { return a.id; })).slice(-3000)); await record(n); } await EN.call('/ask/done', { ids: l.map(function (a) { return a.id; }) }, 10000); if (n.length && A.cur() === 'kab' && !document.querySelector('.a-dlg-bg') && !/^(?:INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) A.refresh(); } finally { busy = false; }
  }
  // בלי הגשר: חלונית בתוך אברך, כשהלשונית פתוחה
  async function tick() {
    var c = conf(); if (!c.on || A.hidden('kab') || bridge || document.hidden || A.$('cz-pop') || A.$('a-lock') || A.$('a-splash') || document.querySelector('.a-dlg-bg') || FC.on() || CH.cur()) return; var l = active(); if (!l.length) return; var x = (await A.get('x:czl', null)) || {}, n = Math.floor(Date.now() / 60000); if (!x.at || x.ev !== c.every) return A.set('x:czl', { at: n, ev: c.every, i: x.i || 0 }); if (n - x.at < c.every) return;
    await SD.load(A.range(A.today(), A.add(A.today(), 7))); if (!windows().some(function (w) { return n >= w[0] && n < w[1]; })) return; await A.set('x:czl', { at: n, ev: c.every, i: (x.i || 0) + 1 }); show(l[(x.i || 0) % l.length]);
  }
  function show(q, test) {
    var o = A.$('cz-pop'); if (o) o.remove(); o = document.createElement('div'); o.id = 'cz-pop'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'שאלת חיזוק'); o.innerHTML = '<p><b data-i18n-skip>' + A.esc(q.t) + '</b><button type="button" class="a-x" data-czv="x" title="לא עכשיו" aria-label="לא עכשיו">' + IC('x') + '</button></p><div class="cz-b">' + LV.map(function (v) { return '<button type="button" class="a-btn' + (v[0] === 4 ? ' is-pri' : '') + '" data-czv="' + v[0] + '">' + v[1] + '</button>'; }).join('') + '</div>'; document.body.appendChild(o);
    clearTimeout(popT); popT = setTimeout(function () { o.remove(); }, 90000); o.onclick = function (e) { var b = e.target.closest('[data-czv]'); if (!b) return; o.remove(); if (b.dataset.czv === 'x' || test) return; var d = new Date(); record([{ q: q.id, v: +b.dataset.czv, time: A.keyOf(d) + 'T' + A.hhmm(d.getHours() * 60 + d.getMinutes()) }]).then(function () { A.toast('נרשם במעקב', 'ok'); if (A.cur() === 'kab') A.refresh(); }).catch(ER.log); };
  }

  // ------------------------------------------------------------ העמוד: לשונית ב״בן עליה״
  async function html() {
    var c = conf(), h = await HN.data(), L = (await A.get('a:cz', {})) || {}, ks = A.range(A.add(A.hday(), -13), A.hday()), T = (h.tp || HN.all()).map(function (x) { return [x.id, x.n]; }); if (!T.some(function (x) { return x[0] === 'ratzon'; })) T.unshift(['ratzon', 'לעשות רצון ה׳']); (( A.peek('a:conf') || {}).goals || []).filter(function (g) { return !g.off; }).forEach(function (g) { T.push(['g:' + g.id, 'סימון הקביעות: ' + g.text]); });
    var ev = [10, 15, 20, 30, 45, 60, 90, 120, 180, 240]; if (ev.indexOf(+c.every) < 0) ev = ev.concat([+c.every]).sort(function (a, b) { return a - b; });
    return '<section class="a-card" id="cz-card"><h3>שאלות חיזוק</h3><p>כל כמה זמן קופצת שאלה אחת, ועונים בלחיצה: כן, קרוב, ממוצע, פחות או לא. התשובות נכנסות מעצמן למעקב.</p><p><label class="sd-inl"><input type="checkbox" class="sw" data-cz="on"' + (c.on ? ' checked' : '') + '> <span>להקפיץ שאלות</span></label></p>' +
      (c.on ? '<p class="ch-set"><label><span>כל</span> <input type="number" class="mk-n" min="5" max="720" data-cz="every" list="cz-ev" value="' + c.every + '"> <span>דקות</span></label><datalist id="cz-ev">' + ev.map(function (n) { return '<option value="' + n + '">'; }).join('') + '</datalist><label><span>משעה</span> <input type="time" data-cz="f" value="' + c.f + '"></label><label><span>עד</span> <input type="time" data-cz="t" value="' + c.t + '"></label><label class="sd-inl"><input type="checkbox" class="sw" data-cz="sed"' + (c.sed ? ' checked' : '') + '> <span>גם בזמן הסדרים</span></label></p>' : '') +
      '<p class="muted">' + (!app() || !c.on ? 'לא קופץ בשבת, ביום טוב, באמצע שיחה ובזמן לימוד בשקיעות.' : bridge ? 'החלונית קופצת מעל כל התוכנות, גם כשאוצריא סגורה. לא בשבת, ביום טוב, באמצע שיחה וכשהמחשב לא בשימוש.' : 'עכשיו החלונית קופצת רק כשאברך פתוח. כדי שתקפוץ מעל כל התוכנות, גם כשאוצריא סגורה, צריך ״אחת שאלתי״ 1.0.22 פועלת.') + '</p></section>' +
      '<section class="a-card" id="cz-q"><h3>השאלות</h3>' + c.q.map(function (q) { var v = []; ks.forEach(function (k) { ((L[k] || {})[q.id] || []).forEach(function (y) { v.push(y[1]); }); }); var av = v.length ? Math.round(25 * v.reduce(function (a, b) { return a + b; }, 0) / v.length) : null; return '<div class="cz-r"><input type="checkbox" class="sw" data-cz="q" data-id="' + q.id + '"' + (q.off ? '' : ' checked') + ' aria-label="פעילה"><div class="cz-m"><input type="text" maxlength="160" data-cz="qt" data-id="' + q.id + '" value="' + A.esc(q.t) + '" aria-label="נוסח השאלה"><label><span>נרשם במעקב תחת</span> <select data-cz="tp" data-id="' + q.id + '" data-i18n-skip>' + PL.opts([['', 'נושא חדש, בשם השאלה']].concat(T), q.tp || '') + '</select></label>' + (av == null ? '' : '<div class="dl-bar"><i style="width:' + av + '%"></i></div><small class="muted"><span>' + av + '% בשבועיים האחרונים</span> · <span>' + PL.cnt(v.length, 'תשובה אחת', 'תשובות') + '</span></small>') + '</div><button type="button" class="a-link" data-czb="test" data-id="' + q.id + '">לנסות</button><button type="button" class="a-x" data-czb="del" data-id="' + q.id + '" title="מחיקה" aria-label="מחיקה">' + IC('x') + '</button></div>'; }).join('') + '<p class="f-src"><button type="button" class="a-btn" data-czb="add">שאלה נוספת</button> <button type="button" class="a-link" data-czb="tr">למעקב</button></p><p class="muted">הציון של היום הוא ממוצע התשובות: קרוב לכן נרשם ״כן״, באמצע ״חלקי״, ולמטה מזה ״לא״. מה שסימנתם ביד לא משתנה. שאלה שקשורה לקביעות יומית מסמנת אותה כשעונים ״כן״. הכול נשאר במחשב.</p></section>';
  }
  async function change(e) {
    var d = e.target.dataset || {}, a = d.cz; if (!a) return false; var v = e.target.type === 'checkbox' ? e.target.checked : e.target.value.trim();
    await put(function (z) { var q = z.q.filter(function (x) { return x.id === d.id; })[0]; if (a === 'on' || a === 'sed') z[a] = v; else if (a === 'every') z.every = Math.min(720, Math.max(5, Math.round(+v) || 60)); else if (a === 'f' || a === 't') { if (v) z[a] = v; } else if (a === 'q') { if (v) delete q.off; else q.off = true; } else if (a === 'qt') { if (v) q.t = v; } else if (a === 'tp') q.tp = v; });
    if (a === 'on' && v && app()) EN.ensure().catch(function () {}).then(sync).then(function () { if (A.cur() === 'kab') A.refresh(); }); else sync().catch(function () {}); if (a !== 'qt') await A.refresh(); return true;
  }
  async function click(e, setTab) {
    var b = e.target.closest('[data-czb]'); if (!b) return false; var a = b.dataset.czb, q = conf().q.filter(function (x) { return x.id === b.dataset.id; })[0]; if (a === 'tr') { setTab('tr'); await A.refresh(); }
    if (a === 'test') { if (bridge) try { await EN.call('/ask/test', { t: q.t }, 10000); return true; } catch (x) {} show(q, true); }
    if (a === 'del' && (await A.confirm('מחיקת שאלה', 'למחוק את השאלה? מה שכבר נרשם במעקב נשאר.'))) { await put(function (z) { z.q = z.q.filter(function (x) { return x.id !== q.id; }); }); sync().catch(function () {}); await A.refresh(); }
    if (a === 'add') { var r = await A.dialog('שאלה נוספת', '<div class="a-form"><label>השאלה <input type="text" id="cz-n" maxlength="160" placeholder="האם אני זוכר לברך בכוונה?"></label></div>', [['ביטול', ''], ['הוספה', 'ok']]), t = r.v === 'ok' ? PL.val(r.box, '#cz-n') : ''; if (t) { await put(function (z) { z.q.push({ id: A.uid('q'), t: t, tp: '' }); }); sync().catch(function () {}); await A.refresh(); } } return true;
  }
  function start() { setTimeout(function () { sync().catch(function () {}); }, 9000); setInterval(function () { (bridge ? pull() : Promise.resolve()).catch(function () {}); tick().catch(ER.log); }, 30000); setInterval(function () { sync().catch(function () {}); }, 6e5); A.onSet(function (k) { if (k === 'a:conf') { clearTimeout(start.t); start.t = setTimeout(function () { sync().catch(function () {}); }, 2500); } }); }
  return { start: start, sync: sync, html: html, change: change, click: click, record: record, windows: windows, level: level, show: show, tick: tick };
})();
