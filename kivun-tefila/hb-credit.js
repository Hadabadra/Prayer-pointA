/* hb-credit 1.0 (#549 בעינים למקרא) — כל קובץ שהתוסף מייצא (טקסט, HTML, Word) וכל הדפסה/PDF נושאים
   "כל הזכויות שמורות" וקישור להורדת התוסף בחנות ובגיטהאב. נטען ראשון; עוטף את Blob כך שגם ייצוא
   שייכתב בעתיד יקבל את השורה. קבצי JSON (גיבויים) ובינאריים — לא נוגעים. */
(function () {
  var C = window.HB_CREDIT_CFG || {};
  var L1 = "© כל הזכויות שמורות — " + C.name + ", תוסף לאוצריא מאת " + (C.author || "Hadabadra (חד בדרא)") + ".";
  var L2 = "להורדת התוסף: חנות התוספים " + C.store + " · GitHub " + C.github;
  window.HB_CREDIT = { line1: L1, line2: L2, text: "\n\n————————————\n" + L1 + "\n" + L2 + "\n",
    html: '<hr><p style="font-size:0.85em;text-align:center">' + L1 + '<br>להורדת התוסף: <a href="' + C.store + '">חנות התוספים של אוצריא</a> · <a href="' + C.github + '">GitHub</a><br>' + C.store + ' · ' + C.github + '</p>' };
  var NB = window.Blob; if (!NB || NB.__hbCredit) return;
  function withCredit(parts, type) {
    type = String(type || "").toLowerCase();
    var html = /text\/html|msword/.test(type), txt = /text\/plain|text\/csv|text\/markdown/.test(type);
    if (!html && !txt) return parts;
    var s = ""; for (var i = 0; i < parts.length; i++) { if (typeof parts[i] !== "string") return parts; s += parts[i]; }
    if (s.indexOf(C.github) !== -1) return parts;
    if (html) s = /<\/body>/i.test(s) ? s.replace(/<\/body>/i, window.HB_CREDIT.html + "</body>") : s + window.HB_CREDIT.html;
    else s += window.HB_CREDIT.text;
    return [s];
  }
  function HBBlob(parts, opts) { return new NB(Array.isArray(parts) ? withCredit(parts, opts && opts.type) : parts, opts); }
  HBBlob.prototype = NB.prototype; HBBlob.__hbCredit = true;
  try { window.Blob = HBBlob; } catch (e) {}
  /* הדפסה ו-PDF: שורת הזכויות בתחתית הדף המודפס, עם קישורים אמיתיים (מודגשים) */
  try {
    var mk = function () {
      if (document.getElementById("hbCredit") || !document.body) return;
      var d = document.createElement("div"); d.id = "hbCredit"; d.style.cssText = "margin-top:1.5em;padding-top:.5em;border-top:.06em solid;font-size:.8em;text-align:center";
      d.innerHTML = L1 + '<br>להורדת התוסף: <a href="' + C.store + '">חנות התוספים של אוצריא</a> · <a href="' + C.github + '">GitHub</a>';
      document.body.appendChild(d);
    };
    if (document.body) mk(); else document.addEventListener("DOMContentLoaded", mk);
  } catch (e) {}
})();
