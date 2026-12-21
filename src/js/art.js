/* אברך — הציור: אברך יושב ליד סטנדר ולומד. הכיסא, הסטנדר והרגליים קבועים; רק פלג הגוף העליון נע קלות.
   הספר מונח על הסטנדר ופונה אל הלומד. ציור מקורי; אותו ציור משמש לאייקון (tools/icon.js). */
'use strict';

var ART = (function () {
  function svg(cls) {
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
      // סטנדר — לוח משופע שפונה אל הלומד
      '<path d="M48 128 H58 V216 H48 Z" fill="url(#arW)"/><path d="M26 215 H82 Q86 215 86 220 V224 H22 V220 Q22 215 26 215 Z" fill="url(#arW)"/><path d="M22 106 L84 134 L81 141 L19 113 Z" fill="url(#arW)"/><path d="M84 126 L89 128 L84 142 L79 140 Z" fill="#5f3a18"/>' +
      // ספר פתוח על הלוח, הדפים אל הלומד
      '<path d="M24 100 L84 127 L82 133 L22 106 Z" fill="url(#arG)"/><path d="M27 97 Q38 91 54 110 Q66 105 84 123 L82 128 L25 102 Z" fill="#fbf5e4" stroke="#c9b98c" stroke-width=".8"/><path d="M54 110 L52 115" stroke="#a87820" stroke-width="1.6"/><path d="M32 98 Q41 97 50 109 M59 111 Q68 111 78 121 M36 98 Q43 99 49 107" stroke="#9c8f74" stroke-width=".9" fill="none"/>' +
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
  return { svg: svg };
})();
