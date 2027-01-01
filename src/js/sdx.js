/* אברך — תמונת המצב בראש ״שמירת סדרים״: הסדר שפועל עכשיו, שבעת הימים האחרונים, רצף, השוואה לחודש הקודם ומה חוזר על עצמו. חישוב בלבד, שום דבר לא נשמר. */
'use strict';

var SX = (function () {
  function pct(o) { var n = o.full + o.late + o.part + o.abs; return n ? Math.round(100 * (o.full + o.late + o.part) / n) : null; }
  function ring(p, t) { var c = 2 * Math.PI * 26; return '<svg class="sx-ring" viewBox="0 0 64 64" role="img" aria-label="' + A.esc(t) + '"><circle cx="32" cy="32" r="26"/><circle class="is-v" cx="32" cy="32" r="26" stroke-dasharray="' + (c * p / 100).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 32 32)"/><text x="32" y="37" text-anchor="middle">' + p + '%</text></svg>'; }
  function past(k) { return SD.on(k).filter(function (s) { if (s.kind === 'flex') return false; if (k < A.today()) return true; s = SD.eff(k, s); var b = A.toMin(s.to), a = A.toMin(s.from); return b != null && b > a && A.nowMin() > b; }); }
  // ימי סדר רצופים בלי חיסור. יום שאין בו סדר קבוע אינו שובר
  function streak(keys) { var n = 0; for (var i = keys.length - 1; i >= 0; i--) { var l = past(keys[i]); if (!l.length) continue; if (l.some(function (s) { return /^(?:abs|none)$/.test(SD.status(keys[i], s)); })) break; n++; } return n; }
  function now() {
    var k = A.today(), m = A.nowMin(), l = SD.on(k).filter(function (s) { return s.kind !== 'flex'; }).map(function (s) { s = SD.eff(k, s); var a = A.toMin(s.from), b = A.toMin(s.to); if (a == null || b == null) return null; if (b <= a) b += 1440; return { s: s, a: a, b: b }; }).filter(Boolean).sort(function (x, y) { return x.a - y.a; }), cur = l.filter(function (x) { return m >= x.a && m < x.b; })[0], nx = l.filter(function (x) { return x.a > m; })[0];
    if (cur) return '<div class="sx-now"><b data-i18n-skip>' + A.esc(cur.s.name) + '</b> <span>עד <span class="ltr">' + A.esc(cur.s.to) + '</span>, נשארו ' + (cur.b - m < 60 ? PL.cnt(cur.b - m, 'דקה', 'דקות') : A.dur(cur.b - m) + ' שעות') + '</span><div class="dl-bar"><i style="width:' + Math.round(100 * (m - cur.a) / (cur.b - cur.a)) + '%"></i></div></div>';
    return nx ? '<div class="sx-now"><span>הסדר הבא:</span> <b data-i18n-skip>' + A.esc(nx.s.name) + '</b> <span>ב־<span class="ltr">' + A.esc(nx.s.from) + '</span>, בעוד ' + (nx.a - m < 60 ? PL.cnt(nx.a - m, 'דקה', 'דקות') : A.dur(nx.a - m) + ' שעות') + '</span></div>' : '';
  }
  // תובנות: רק כשיש די נתונים
  function notes(keys) {
    var late = {}, abs = {}, all = {}, sum = 0, n = 0, o = []; keys.forEach(function (k) { past(k).forEach(function (s) { var st = SD.status(k, s), id = s.id + '|' + A.wd(k); all[id] = (all[id] || 0) + 1; if (st === 'late') { late[id] = (late[id] || 0) + 1; sum += SD.lateBy(k, s); n++; } if (st === 'abs') abs[id] = (abs[id] || 0) + 1; }); });
    var top = function (m, t) { var b = Object.keys(m).filter(function (x) { return m[x] >= 2 && all[x] >= 3 && m[x] / all[x] >= .5; }).sort(function (x, y) { return m[y] - m[x]; })[0]; if (!b) return; var p = b.split('|'), s = SD.byId(p[0]); if (s) o.push(t + 'ב' + A.esc(s.name) + ' ביום ' + A.DOW[+p[1]] + ': ' + m[b] + ' מתוך ' + all[b] + '.'); };
    top(late, 'איחור חוזר '); top(abs, 'חיסור חוזר '); if (n >= 3) o.push('איחור ממוצע: ' + PL.cnt(Math.round(sum / n), 'דקה', 'דקות') + '.'); return o;
  }
  async function html() {
    if (!SD.list().length) return ''; var c = A.peek('a:conf') || {}, t = A.today(), mo = A.month(t, c.calendar), cut = function (ks) { return ks.filter(function (k) { return k <= t && k >= SD.start('sd'); }); }, K = cut(mo.keys), pv = A.month(mo.prev, c.calendar).keys.slice(0, mo.keys.indexOf(t) + 1), q = cut(A.range(A.add(t, -60), t)); await SD.load(q.concat(pv));
    var S = function (ks) { var o = { full: 0, late: 0, part: 0, abs: 0 }; ks.forEach(function (k) { past(k).forEach(function (s) { var x = SD.status(k, s); if (x in o) o[x]++; }); }); return o; }, a = S(K), b = S(cut(pv)), p = pct(a), p0 = pct(b), st = streak(q), nt = notes(q);
    return '<section class="a-card sx" id="sx"><div class="sx-t">' + (p == null ? '' : ring(p, 'נוכחות החודש: ' + p + '%')) + '<div class="sx-m"><b>' + (p == null ? 'עוד אין רישומים החודש' : 'נוכחות החודש') + '</b>' + (p != null && p0 != null && p !== p0 ? '<small class="' + (p > p0 ? 'sx-up' : 'muted') + '">' + (p > p0 ? 'עלייה של ' : 'ירידה של ') + Math.abs(p - p0) + '% לעומת אותם ימים בחודש הקודם</small>' : '') + (st > 1 ? '<small>' + st + ' ימי סדרים ברצף בלי חיסור</small>' : '') + '</div>' +
      '<div class="sx-w" role="group" aria-label="שבעת הימים האחרונים">' + A.range(A.add(t, -6), t).map(function (k) { var l = SD.on(k).filter(function (s) { return s.kind !== 'flex'; }); return '<button type="button" data-sx="' + k + '" title="' + A.esc(A.dayTitle(k)) + '" class="' + (k === t ? 'is-now' : '') + '"><span>' + A.DOWS[A.wd(k)] + '</span><i>' + (l.map(function (s) { return '<u class="is-' + SD.status(k, s) + '"></u>'; }).join('') || '<u class="is-off"></u>') + '</i></button>'; }).join('') + '</div></div>' + now() + (nt.length ? '<ul class="sx-n">' + nt.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' : '') + '</section>';
  }
  function click(e) { var b = e.target.closest('[data-sx]'); if (!b) return false; SD.dayDialog(b.dataset.sx); return true; }
  return { html: html, click: click, streak: streak, notes: notes };
})();
