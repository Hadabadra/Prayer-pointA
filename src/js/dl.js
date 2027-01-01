/* אברך — הורדה בלחיצה אחת, ודף קישורים להורדה במחשב אחר (סעיפים 16, 17; #271).
   קובץ ששמו קבוע בכל גרסה: קישור ישיר. קובץ ששמו כולל את הגרסה: ״אחת שאלתי״ 1.0.21 מוצאת את הקישור של הגרסה האחרונה (/web/asset), ובלעדיה הקישור שב-u.
   תוספים של אוצריא יורדים מהחנות שלה, ולא מ-GitHub, ולכן ההורדה פועלת גם כש-GitHub חסום. */
'use strict';

var DL = (function () {
  var GH = 'https://github.com/', ST = 'https://otzaria.org/api/plugins/';
  function plug(id) { return ST + id + '/download'; }
  // id: { n, u: קישור ישיר, p: דף (כשאין קישור ישיר ידוע, ולקרדיט), a: מזהה ב-/web/asset, w: מה יורד, by }
  var F = {
    avrech: { n: 'אברך', u: plug('6b2a1d67e9e3c241d56ad703'), p: 'https://otzaria.org/plugins/6b2a1d67e9e3c241d56ad703', w: 'קובץ ההתקנה של התוסף באוצריא' },
    avrechGh: { n: 'אברך, מ־GitHub', u: GH + 'Hadabadra/Prayer-pointA/releases/download/kollel-latest/kollel.otzplugin', w: 'אותו קובץ, ממקור נוסף' },
    alone: { n: 'אברך, קובץ עצמאי', u: GH + 'Hadabadra/Prayer-pointA/releases/download/kollel-latest/kollel-standalone.html', w: 'נפתח בכל דפדפן, בלי אוצריא ובלי אינטרנט' },
    achat: { n: 'אחת שאלתי', u: GH + 'achat-shaalti/achat-shaalti/releases/download/v1.0.20/OtzariaBridge-Setup-1.0.20.exe', a: 'achat', p: GH + 'achat-shaalti/achat-shaalti/releases/latest', w: 'חיוג, הקלטה ואנשי קשר מהטלפון. מתעדכנת בעצמה אחרי ההתקנה' },
    kolscribe: { n: 'קול סופר', u: GH + 'CESHLOMO/live-transcribe/releases/latest/download/KolScribe-Setup.exe', a: 'kolscribe', p: GH + 'CESHLOMO/live-transcribe', w: 'תמלול במחשב עצמו', by: 'חיים אליעזר שלמה' },
    katvan: { n: 'כתבן', u: plug('6b21891582d3c9caf0e4162f'), p: 'https://otzaria.org/plugins/6b21891582d3c9caf0e4162f', w: 'תוסף לאוצריא: תמלול וזיהוי טקסט', by: 'חיים אליעזר שלמה' },
    lishkod: { n: 'לשקוד', u: plug('6acd7058b9775d9e1a5ce96d'), p: 'https://otzaria.org/plugins/6acd7058b9775d9e1a5ce96d', w: 'תוסף לאוצריא: הלימוד היומי' },
    chavruta: { n: 'חברותא', a: 'chavruta', p: GH + 'yeuda-zaksh/chavruta/releases/latest', w: 'לימוד משני מחשבים', by: 'יהודה זקש' },
    phonepc: { n: 'הטלפון במחשב', u: GH + 'Xnet2/kosher-phone-pc/releases/latest/download/KosherPhonePC.exe', a: 'phonepc', p: GH + 'Xnet2/kosher-phone-pc', w: 'חיוג ושיחות מהמחשב, ל־Windows 11', by: 'Xnet2' },
    phonepc10: { n: 'הטלפון במחשב, ל־Windows 10', a: 'phonepc10', p: GH + 'Xnet2/kosher-phone-pc-win10/releases/latest', w: 'חיוג ושיחות מהמחשב, ל־Windows 10', by: 'Xnet2' },
    maps: { n: 'MapsOffline', u: GH + 'yossi8765/MapsOffline/releases/latest/download/MapsOffline-portable.zip', a: 'maps', p: GH + 'yossi8765/MapsOffline', w: 'מפות וניווט בלי אינטרנט. הגרסה הניידת: מחלצים לתיקייה ומפעילים', by: 'יוסי מחשבים' },
    minyanim: { n: 'זמני תפילות, קובץ נתונים', u: GH + 'yossi8765/MapsOffline/releases/download/data-latest/minyanim.mapsdata', p: 'https://www.matara.pro/nedarimplus/zmanim/', w: 'להכנסה בעמוד ״זמני תפילות״ של אברך. הנתונים מנדרים פלוס, והקובץ מ־MapsOffline', by: 'נדרים פלוס, ויוסי מחשבים' },
    diburit: { n: 'דיבורית', p: 'https://gitlab.com/YAHBDK/diburit/-/releases/permalink/latest', w: 'חיוג ושיחות מהמחשב, בתוכנה נפרדת', by: 'YAHBDK' }
  };
  // הורדה. הדפדפן פותח קישור של קובץ בהורדה מיד, בלי דף באמצע
  // עם ״אחת שאלתי״ 1.0.22: ישר לתיקיית ההורדות, בלי דפדפן (/web/download, רשימה סגורה)
  var SELF = { minyanim: 1, avrech: 1, katvan: 1, lishkod: 1 };
  function byBrowser() { return (A.peek('a:conf') || {}).dlVia === 'br'; }
  async function direct(id, f, must) {
    if (!must && byBrowser() || !f.a && !f.d && !SELF[id] || !A.has() || window.AVRECH_STANDALONE || !window.EN) return false; try { await EN.find(); } catch (e) { return false; } if (!EN.up()) return false;
    A.toast('מוריד: ' + f.n + '…'); var s = A.$('mn-st'); if (s && id === 'minyanim') s.textContent = 'מוריד את הקובץ…'; var r; try { r = await EN.call('/web/download', f.d ? { id: f.d, name: f.n } : { id: f.a || id, inline: id === 'minyanim' }, 115000); } catch (e) { if (s) s.textContent = ''; if (e.code === 'not_found') return false; if (e.code === 'busy' || e.code === 'locked') { A.toast(e.message, 'error'); return true; } A.toast((e.code && e.message || 'ההורדה הישירה לא הצליחה') + '. מנסה בדפדפן', 'error'); return false; }
    if (r.running) { A.toast('ההורדה נמשכת ברקע. ״אחת שאלתי״ תודיע כשהקובץ בתיקיית ההורדות'); return true; }
    if (id === 'minyanim' && r.data) { var b = atob(r.data), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); await MN.take(new File([a], 'minyanim.mapsdata')); return true; }
    A.toast('ירד לתיקיית ההורדות: ' + r.name, 'ok'); return true;
  }
  // כתובת של קובץ שאפשר להוריד ישר: תוסף מהחנות, שחרור של אברך, או קישור קבוע מהרשימה. מחזיר מה להוריד, או null
  function what(u) {
    u = String(u || ''); var m = u.match(/^https:\/\/otzaria\.org\/api\/plugins\/([0-9a-f]{24})\/download$/); if (m) return { n: nameOf(m[1]), d: 'store:' + m[1] };
    m = u.match(/^https:\/\/github\.com\/Hadabadra\/Prayer-pointA\/releases\/download\/(kollel-[\w.]+\/kollel[\w.-]*\.(?:otzplugin|html))$/); if (m) return { n: 'אברך', d: 'avrech-gh:' + m[1] }; var id = Object.keys(F).filter(function (k) { return F[k].u === u && (F[k].a || SELF[k]); })[0]; return id ? { n: F[id].n, id: id, a: F[id].a } : null;
  }
  function nameOf(id) { var k = Object.keys(F).filter(function (x) { return String(F[x].u).indexOf(id) >= 0; })[0], p = !k && AW.plugins().filter(function (x) { return x[1] === id; })[0]; return k ? F[k].n : p ? p[0] : 'תוסף לאוצריא'; }
  // נקרא מ-A.openUrl. true = מטפלים כאן; אם לא מצליח, הקישור נפתח בדפדפן
  function take(u) { var f = what(u); if (!f || !A.has() || window.AVRECH_STANDALONE || byBrowser() || !window.EN) return false; direct(f.id || '', f).then(function (ok) { if (!ok) A.openUrl(u, true); }).catch(function () { A.openUrl(u, true); }); return true; }
  // הכפתור ״הורדה״ של תוסף מהחנות
  function store(id) { var u = plug(id); if (!take(u)) A.openUrl(u, true); }
  async function get(id) {
    var f = F[id]; if (!f) return; if (await direct(id, f)) return; var u = f.u || '';
    if (f.a && window.EN && EN.up() && A.has() && !window.AVRECH_STANDALONE) try { u = (await EN.call('/web/asset', { id: f.a }, 14000)).url || u; } catch (e) {}
    if (u) { var w = what(u); if (w && w.d && (await direct('', w))) return; A.openUrl(u, true); A.toast('ההורדה של ' + f.n + ' נפתחת בדפדפן'); return; }
    A.openUrl(f.p, true); A.toast('שם הקובץ משתנה בכל גרסה, ולכן נפתח דף ההורדה. עם ״אחת שאלתי״ 1.0.21 פתוחה ההורדה ישירה');
  }
  // דף עצמאי: כל הקישורים, לחיצים, עם הכתובת גלויה למי שמדפיס
  var G = [['אברך', ['avrech', 'avrechGh', 'alone']], ['תוכנות שעובדות עם אברך', ['achat', 'kolscribe', 'chavruta', 'phonepc', 'phonepc10', 'maps', 'diburit']], ['תוספים לאוצריא', ['katvan', 'lishkod']], ['נתונים', ['minyanim']]];
  function page() {
    var row = function (id) { var f = F[id], u = f.u || f.p; return '<li><a class="d" href="' + A.esc(u) + '">' + (f.u ? 'הורדה' : 'לדף ההורדה') + '</a><div><b>' + A.esc(f.n) + '</b>' + (f.by ? ' <small>מאת ' + A.esc(f.by) + '</small>' : '') + '<p>' + A.esc(f.w) + (f.u && f.p ? ' · <a href="' + A.esc(f.p) + '">' + (id === 'minyanim' ? 'מקור הנתונים' : 'דף התוכנה') + '</a>' : '') + '</p><code dir="ltr">' + A.esc(u) + '</code></div></li>'; };
    return '<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>אברך: קישורים להורדה</title><style>body{font:17px/1.55 "Segoe UI",Arial,sans-serif;max-width:46em;margin:0 auto;padding:1.5em 1em;color:CanvasText;background:Canvas}h1{font-size:1.5em;margin:0}h2{font-size:1.1em;margin:1.6em 0 .4em}ul{list-style:none;padding:0;margin:0}li{display:flex;gap:1em;align-items:flex-start;padding:.7em 0;border-bottom:1px solid GrayText}li p{margin:.1em 0}.d{flex:none;min-width:6em;text-align:center;padding:.35em .8em;border:2px solid LinkText;border-radius:.4em;text-decoration:none;font-weight:600}code{font-size:.75em;word-break:break-all;opacity:.75}small{opacity:.8}@media print{.d{border-width:1px}}</style></head><body><h1>אברך: קישורים להורדה</h1><p>שומרים את הדף בדיסק און קי, פותחים במחשב שיש בו אינטרנט, ולוחצים ״הורדה״. הדף הוכן ב־' + A.esc(A.greg(A.keyOf(new Date()))) + ', גרסה ' + A.VERSION + '.</p>' +
      G.map(function (g) { return '<h2>' + g[0] + '</h2><ul>' + g[1].map(row).join('') + '</ul>'; }).join('') +
      '<h2>איך מתקינים</h2><p>מעבירים את הקבצים למחשב של אוצריא, ולוחצים על כל קובץ לחיצה כפולה. קובץ שמסתיים ב־<span dir="ltr">.otzplugin</span> הוא תוסף, ואוצריא פותחת אותו להתקנה. קובץ שמסתיים ב־<span dir="ltr">.exe</span> הוא תוכנה. את <span dir="ltr">minyanim.mapsdata</span> לא פותחים: מכניסים אותו באברך, בעמוד ״זמני תפילות״.</p><p>במחשב שבו GitHub חסום, הקישורים של otzaria.org ממשיכים לפעול. הקישורים שמתחילים ב־github.com לא ייפתחו בו.</p><p><small>' + A.esc(A.CREDIT) + '. כל תוכנה שייכת ליוצר שלה.</small></p></body></html>';
  }
  async function save() { var n = 'אברך - קישורים להורדה', h = page(); if (!FL.can()) return A.download(n + '.html', h, 'text/html;charset=utf-8'); var w = await FL.write(n, 'html', new Blob([h], { type: 'text/html' }), null, 'היכן לשמור את דף הקישורים'); A.toast(w ? 'הדף נשמר: ' + w.name : 'הדף לא נשמר', w ? 'ok' : 'error'); }
  function html() { return '<section class="a-card" id="ab-links"><h3>דף קישורים להורדה</h3><p>אין אינטרנט במחשב הזה? שומרים דף אחד עם כל הקישורים, ופותחים אותו במחשב אחר.</p><p class="f-src"><button type="button" class="a-btn is-pri" data-dlp="1">שמירת דף הקישורים</button></p><p class="muted">GitHub חסום? התוספים יורדים מהחנות של אוצריא. לתוכנות אין עדיין מקור נוסף.</p></section>'; }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-dl],[data-dlp],[data-dls]'); if (!b || b.closest('#dl-goals') || !b.dataset.dls && !b.dataset.dlp && !F[b.dataset.dl]) return; e.preventDefault(); if (b.dataset.dls) return store(b.dataset.dls); (b.dataset.dlp ? save() : get(b.dataset.dl)).catch(ER.log); });
  return { take: take, what: what, F: F, get: get, page: page, html: html, save: save };
})();
