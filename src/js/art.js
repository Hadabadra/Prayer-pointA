/* אברך — הציור: אברך יושב ליד סטנדר ולומד. הכיסא, הסטנדר והרגליים קבועים; רק פלג הגוף העליון נע קלות.
   הספר מונח על הסטנדר ופונה אל הלומד. ציור מקורי; אותו ציור משמש לאייקון (tools/icon.js). */
'use strict';

var ART = (function () {
  // מרחב קטן: u לאורך השיפוע (מראש הדף אל הלומד), w מהשדרה אל הצד הרחוק, n מעל הלוח
  var O = [24, 101], U = [57, 25.5], W = [11, -17], N = [9, -21];
  function pt(u, w, n) { return (O[0] + U[0] * u + W[0] * w + N[0] * n).toFixed(1) + ' ' + (O[1] + U[1] * u + W[1] * w + N[1] * n).toFixed(1); }
  function poly(l, a) { return '<path d="M' + l.map(function (p) { return pt(p[0], p[1], p[2]); }).join('L') + 'Z" ' + a + '/>'; }
  function board() { return poly([[-.04, -1.2, -.12], [1.06, -1.2, -.12], [1.06, 1.2, -.12], [-.04, 1.2, -.12]], 'fill="#8a5a2c"') + poly([[-.04, -1.2, -.12], [1.06, -1.2, -.12], [1.06, -1.2, -.34], [-.04, -1.2, -.34]], 'fill="#5f3a18"') + poly([[1.02, -1.2, .1], [1.07, -1.2, .1], [1.07, 1.2, .1], [1.02, 1.2, .1]], 'fill="#a87038"') + poly([[1.02, -1.2, .1], [1.07, -1.2, .1], [1.07, -1.2, -.34], [1.02, -1.2, -.34]], 'fill="#4e2f12"'); }
  // דף או כריכה בזווית a סביב השדרה: 0 — מונח בצד הרחוק, 1 — בצד הקרוב. הדף מתקמר מעט באמצע
  function leaf(a, h, sz, at, lines) {
    var g = Math.PI * a, x = Math.cos(g) * sz, y = Math.sin(g) * sz, bend = .1 * Math.sin(g) + (lines ? .09 : 0), u0 = lines === 0 || lines ? .03 : -.01, u1 = 1 - (u0 > 0 ? .04 : -.01), e = function (u, f) { return pt(u, x * f, h + y * f + bend * 4 * f * (1 - f)); };
    var s = '<path d="M' + e(u0, 0) + 'Q' + pt(u0, x * .5, h + y * .5 + bend * 2) + ' ' + e(u0, 1) + 'L' + e(u1, 1) + 'Q' + pt(u1, x * .5, h + y * .5 + bend * 2) + ' ' + e(u1, 0) + 'Z" ' + at + '/>';
    if (lines) for (var i = 0; i < 9; i++) { var u = .14 + i * .085, q = i ? .86 : .68, z = i ? .16 : .34; s += '<path d="M' + e(u, z) + 'L' + e(u, .5) + 'L' + e(u, i % 4 === 3 ? .66 : q) + '" stroke="' + (i ? '#8f8266' : '#a87820') + '" stroke-width="' + (i ? .7 : 1.5) + '" fill="none"/>'; }
    return s;
  }
  var GOLD = 'fill="url(#arG)" stroke="#8a6418" stroke-width=".7"', PAGE = 'fill="#fbf5e4" stroke="#c9b98c" stroke-width=".6"';
  // t: 0 סגור, 1 פתוח. הכריכה נפתחת אל הצופה, והדפים אחריה
  function book(t) {
    var ease = function (x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, c = ease(t * 1.6), th = .3, s = '', L = [0, .1, .2, .3, .4];
    s += leaf(0, 0, 1.06, GOLD) + poly([[.02, 0, 0], [.97, 0, 0], [.97, 0, th * (1 - c * .6)], [.02, 0, th * (1 - c * .6)]], 'fill="#a87820"') + poly([[.97, 0, 0], [.97, 1, 0], [.97, 1, .1 + .2 * (1 - c)], [.97, 0, .1 + .2 * (1 - c)]], 'fill="#e9dfc4"') + leaf(0, .08 + .2 * (1 - c), 1, PAGE, 1);
    var cov = function () { var h = th * (1 - c), o = leaf(c, h, 1.06, GOLD); if (c < .5) { var e = function (u, f) { var g = Math.PI * c; return pt(u, Math.cos(g) * f, h + Math.sin(g) * f + .02); }; o += '<path d="M' + e(.1, .14) + 'L' + e(.9, .14) + 'L' + e(.9, .9) + 'L' + e(.1, .9) + 'Z M' + e(.3, .34) + 'L' + e(.3, .7) + 'M' + e(.42, .28) + 'L' + e(.42, .76) + 'M' + e(.54, .28) + 'L' + e(.54, .76) + '" fill="none" stroke="#7d5a12" stroke-width="1"/>'; } return o; };
    var ps = L.map(function (d) { return ease(t * 1.6 - .12 - d); }), up = '', dn = '';
    ps.forEach(function (a, i) { if (a <= 0) return; var x = leaf(a, .06, 1, PAGE, a > .97 || a < .03 ? 1 : 0); if (a < .5) up = x + up; else dn += x; });
    return c < .5 ? s + up + dn + cov() : s + up + cov() + dn;
  }
  // הספר נפתח, ואחר כך דף מתהפך מדי פעם
  function play(root) {
    var g = root.querySelector('.art-book'); if (!g) return; if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { g.innerHTML = book(1); return; }
    var t0 = null, step = function (n) { if (!g.isConnected) return; t0 = t0 || n; var d = (n - t0 - 350) / 1700; g.innerHTML = book(Math.max(0, Math.min(1, d))); if (d < 1) requestAnimationFrame(step); else setTimeout(function () { flip(g); }, 900); }; requestAnimationFrame(step);
  }
  function flip(g) { var t0 = null, step = function (n) { if (!g.isConnected) return; t0 = t0 || n; var d = Math.min(1, (n - t0) / 900), a = d * d * (3 - 2 * d); g.innerHTML = book(1) + (d < 1 ? leaf(a, .1, 1, PAGE, 0) : ''); if (d < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
  function svg(cls, closed) {
    return '<svg class="' + (cls || 'art') + '" viewBox="0 0 240 240" role="img" aria-label="אברך לומד ליד סטנדר">' +
      '<defs><linearGradient id="arW" x1="0" x2="1"><stop offset="0" stop-color="#8a5a2c"/><stop offset="1" stop-color="#5f3a18"/></linearGradient>' +
      '<linearGradient id="arC" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b2f3a"/><stop offset="1" stop-color="#14161c"/></linearGradient>' +
      '<linearGradient id="arG" x1="0" x2="1"><stop offset="0" stop-color="#b98a2e"/><stop offset=".5" stop-color="#ecd07c"/><stop offset="1" stop-color="#a87820"/></linearGradient>' +
      '<radialGradient id="arS" cx=".4" cy=".4" r=".8"><stop offset="0" stop-color="#f3cfa9"/><stop offset="1" stop-color="#d9a77c"/></radialGradient></defs>' +
      '<ellipse cx="122" cy="226" rx="104" ry="7" fill="#000" opacity=".12"/>' +
      // כיסא
      '<path d="M196 92 L203 92 L207 224 L199 224 Z" fill="url(#arW)"/><path d="M146 166 H204 V175 H146 Z" fill="url(#arW)"/><path d="M150 175 H157 L154 224 H147 Z" fill="url(#arW)"/><path d="M194 112 H203 V118 H194 Z M194 134 H204 V140 H194 Z" fill="#4e2f12"/>' +
      // רגליים
      '<path d="M190 148 Q194 168 176 170 L128 170 Q122 171 121 180 L118 216 L104 216 L105 172 Q106 152 126 150 Z" fill="#1a1c23"/><path d="M118 214 L104 214 Q90 215 86 224 L119 224 Z" fill="#0d0e12"/><path d="M126 160 L172 160" stroke="#30343f" stroke-width="1.4" fill="none"/>' +
      // סטנדר — לוח משופע שפונה אל הלומד, רואים את פניו מהצד
      '<path d="M46 132 H57 V216 H46 Z" fill="url(#arW)"/><path d="M26 215 H78 Q82 215 82 220 V224 H22 V220 Q22 215 26 215 Z" fill="url(#arW)"/>' + board() +
      // הספר מונח על הלוח: כרוך בזהב, ונפתח בהפעלה (play)
      '<g class="art-book">' + book(closed ? 0 : 1) + '</g>' +
      '<g class="art-sway">' +
        // גב וחליפה, רכון קדימה
        '<path d="M190 156 Q199 112 180 94 Q168 84 152 88 Q138 94 136 116 Q134 138 138 158 Z" fill="url(#arC)"/><path d="M150 90 L146 116 L139 104 Q141 94 150 90 Z" fill="#f6f6f3"/><path d="M152 88 Q142 104 144 128 L139 158" stroke="#3d4250" stroke-width="1.6" fill="none"/>' +
        // ראש רכון אל הספר
        '<g transform="rotate(-16 150 70)"><path d="M144 80 H160 V96 H144 Z" fill="#d9a77c"/><path d="M130 52 Q129 40 146 39 Q166 39 167 58 Q168 78 156 84 L138 84 Q131 80 131 70 L126 67 Q124 65 127 62 Q130 57 130 52 Z" fill="url(#arS)"/>' +
        '<path d="M131 72 Q132 68 140 70 Q152 70 157 56 L163 58 Q165 78 155 90 Q146 104 137 102 Q130 96 131 72 Z" fill="#3a281b"/><path d="M132 75 Q137 73 141 76" stroke="#7a3f35" stroke-width="1.5" fill="none"/><path d="M133 59 Q136 61 140 59" stroke="#2a1c12" stroke-width="1.7" fill="none"/><path d="M132 54 Q136 51 142 54" stroke="#3a281b" stroke-width="1.8" fill="none"/>' +
        '<path d="M156 58 Q161 56 161 63 Q160 69 156 68 Z" fill="#cf9b70"/><path d="M155 52 Q151 60 155 68 Q158 76 154 84" stroke="#3a281b" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M160 46 Q170 50 168 68 L163 72 Q162 56 158 50 Z" fill="#3a281b"/>' +
        '<path d="M116 48 Q146 40 180 48 Q183 53 176 54 Q146 48 120 54 Q113 52 116 48 Z" fill="#0f1014"/><path d="M129 46 Q128 22 140 21 Q147 25 154 21 Q168 22 168 46 Q148 41 129 46 Z" fill="#17191f"/><path d="M129 46 Q148 41 168 46 L168 40 Q148 35 129 40 Z" fill="#2c303b"/></g>' +
        // יד על הספר, מורה באצבע
        '<path d="M166 100 Q180 104 172 122 Q160 142 128 142 L100 130 L103 119 L130 126 Q142 124 150 108 Q156 98 166 100 Z" fill="#20232c"/><path d="M103 118 L99 130 L93 128 L96 116 Z" fill="#f6f6f3"/><path d="M96 116 L93 127 Q86 127 80 122 L68 116 Q66 113 70 113 L81 116 Q88 112 96 116 Z" fill="url(#arS)"/>' +
      '</g></svg>';
  }
  return { svg: svg, play: play };
})();
