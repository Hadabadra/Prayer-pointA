/* אברך — התוכנות והתוספים שעובדים עם אברך: מה מותקן, פתיחה, הורדה; ופתיחת כתובת במפה.
   פתיחת תוכנה וכתובת ב-MapsOffline נעשית ב״אחת שאלתי״ 1.0.16 (/app/*), מרשימה סגורה. */
'use strict';

var AP = (function () {
  var L = [
    { id: 'achat', n: '״אחת שאלתי״', d: 'חיוג, הקלטה, אנשי קשר מהטלפון ופתיחת התוכנות שכאן. בלעדיה הם לא פועלים.', dl: 'https://github.com/achat-shaalti/achat-shaalti/releases/latest' },
    { id: 'kolscribe', app: 1, n: '״קול סופר״', d: 'תמלול במחשב עצמו, בלי לשלוח את ההקלטה. מאת חיים אליעזר שלמה.', dl: 'https://github.com/CESHLOMO/live-transcribe/releases/latest' },
    { id: 'katvan', n: '״כתבן״', d: 'תוסף התמלול וזיהוי הטקסט של ״קול סופר״.', plug: ['ceshlomo.katvan', '6b21891582d3c9caf0e4162f'] },
    { id: 'word', n: '״וורד לאוצריא״', d: 'עריכת התמלול וההערות כמסמך, בתוך אוצריא.', plug: 1 },
    { id: 'chavruta', app: 1, n: '״חברותא״', d: 'הגשר ללימוד משני מחשבים. ״אברך״ מסנכרן דרכו בעצמו, והתוסף שבהתקנה דרוש רק ללימוד מרחוק, דרך האינטרנט. מאת יהודה זקש.', plug: ['io.github.yehudazakesh.chavruta', 'https://otzaria.org/forum/topic/2412'], dl: 'https://github.com/yeuda-zaksh/chavruta/releases/latest' },
    { id: 'diburit', app: 1, n: '״דיבורית״', d: 'חיוג ושיחות מהמחשב, בתוכנה נפרדת. אפשר להביא ממנה את אנשי הקשר. ל־Windows 11. מאת YAHBDK.', dl: 'https://gitlab.com/YAHBDK/diburit', page: 'https://mitmachim.top/topic/105521' },
    { id: 'phonepc', app: 1, v: '1.0.19', n: '״הטלפון במחשב״', d: 'חיוג ושיחות מהמחשב דרך טלפון כשר, ל־Windows 11 או 10. לחיוג דרכה: הגדרות הטלפון ← בתוכנה אחרת. המספר נכנס לשדה החיוג שלה, ושם לוחצים ״חיוג״. מאת Xnet2.', dl: 'https://github.com/Xnet2/kosher-phone-pc/releases/latest', dl10: 'https://github.com/Xnet2/kosher-phone-pc-win10/releases/latest' },
    { id: 'maps', app: 1, n: 'MapsOffline', d: 'מפות וניווט בלי אינטרנט, לפתיחת כתובת של אירוע. מאת יוסי מחשבים.', dl: 'https://github.com/yossi8765/MapsOffline/releases/latest' },
    { id: 'lishkod', n: '״לשקוד״', d: 'הלימוד היומי: דף יומי, משנה, רמב״ם ועוד.', plug: ['app.lishkod.otzaria', '6acd7058b9775d9e1a5ce96d'] }
  ], st = null;
  function can() { return A.has() && !window.AVRECH_STANDALONE; }
  function html() {
    return '<section class="a-card" id="rel-apps"><h3>התוכנות שעובדות עם ״אברך״</h3>' + L.map(function (x) { var s = st && (x.id === 'achat' ? st.achat : x.app ? (st.apps && x.id in st.apps ? !!st.apps[x.id] : null) : null);
      return '<div class="ch-r"><div class="kb-m"><b>' + x.n + '</b>' + (s === true ? ' <small class="ap-ok">מותקן</small>' : s === false ? ' <small class="muted">' + (x.id === 'achat' ? 'לא פועלת' : 'לא נמצא') + '</small>' : '') + '<small class="muted">' + x.d + '</small></div><span class="ch-b">' + (x.app && can() && s !== false ? '<button type="button" class="a-btn is-s is-pri" data-ap="open" data-id="' + x.id + '">פתיחה</button>' : '') + (x.plug ? '<button type="button" class="a-btn is-s" data-ap="plug" data-id="' + x.id + '">' + (x.app ? 'התוסף' : 'פתיחה') + '</button>' : '') + (x.id !== 'word' ? '<button type="button" class="a-btn is-s" data-dl="' + x.id + '">הורדה</button>' : '') + (x.page ? '<button type="button" class="a-link" data-ap="page" data-id="' + x.id + '">הפרסום במתמחים טופ</button>' : '') + (x.dl10 ? '<button type="button" class="a-btn is-s" data-dl="phonepc10">הורדה ל־Windows 10</button>' : '') + '</span></div>'; }).join('') + (can() ? '<p><button type="button" class="a-link" data-ap="check">בדיקה מה מותקן</button></p>' : '') + '</section>';
  }
  async function check() { st = { achat: false }; try { await EN.ensure(); st.achat = true; st.apps = (await EN.call('/app/status', {}, 20000)).apps; } catch (e) { if (st.achat) A.toast(e.code === 'not_found' ? 'לבדיקה ולפתיחה של תוכנות צריך ״אחת שאלתי״ 1.0.16' : EN.why(e), 'error'); } }
  async function open(id) {
    var x = L.filter(function (q) { return q.id === id; })[0]; try { await EN.ensure(); await EN.call('/app/open', { id: id }, 20000); return true; }
    catch (e) { var old = x.v && e.code === 'bad_request'; var r = await A.dialog(x.n, '<p>' + (old ? 'לפתיחה מכאן צריך ״אחת שאלתי״ ' + x.v + ' ומעלה. בינתיים פותחים אותה מתפריט ״התחל״.' : e.code === 'not_found' ? 'לפתיחה מכאן צריך לעדכן את ״אחת שאלתי״ לגרסה 1.0.16.' : e.code === 'not_installed' ? 'התוכנה לא נמצאה במחשב.' : A.esc(EN.why(e))) + '</p>', [['סגירה', ''], old || e.code === 'not_found' || e.code === 'offline' ? ['הורדת ״אחת שאלתי״', 'achat'] : ['הורדת ' + x.n, 'dl']]); if (r.v) DL.get(r.v === 'achat' ? 'achat' : x.id); return false; }
  }
  async function click(e) {
    var b = e.target.closest('[data-ap]'); if (!b) return false; var x = L.filter(function (q) { return q.id === b.dataset.id; })[0], a = b.dataset.ap;
    if (a === 'page') A.openUrl(x.page); else if (a === 'open') await open(x.id); else if (a === 'plug') await (x.plug === 1 ? BK.openWord() : AW.openPlug(x.plug[0], x.plug[1])); else { b.disabled = true; await check(); A.refresh(); } return true;
  }

  // ------------------------------------------------------------ כתובת: קישור, או טקסט שנפתח בתוכנת מפות
  var MAPS = { off: 'MapsOffline, בלי אינטרנט', google: 'Google Maps', waze: 'Waze' };
  async function map(q) {
    q = String(q || '').trim(); if (!q) return; if (/^https?:\/\/\S+$/i.test(q)) return A.openUrl(q); var c = await A.get('a:conf', {}), v = c.map;
    if (!v) { var r = await A.dialog('פתיחת הכתובת', '<p><b>' + A.esc(q) + '</b></p><label class="sd-inl"><input type="checkbox" class="sw" id="mp-r"> לזכור את הבחירה</label>', [['ביטול', '']].concat(Object.keys(MAPS).map(function (k) { return [MAPS[k], k]; }))); v = r.v; if (!v) return; if (r.box.querySelector('#mp-r').checked) { c.map = v; await A.set('a:conf', c); } }
    if (v === 'google') return A.openUrl('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q)); if (v === 'waze') return A.openUrl('https://waze.com/ul?q=' + encodeURIComponent(q));
    if (!can()) { location.href = 'geo:0,0?q=' + encodeURIComponent(q); return; }
    try { await EN.ensure(); await EN.call('/app/map', { q: q }, 20000); }
    catch (e) { var d = await A.dialog('MapsOffline', '<p>' + (e.code === 'no_map' ? 'לא נמצאה במחשב תוכנת מפות.' : e.code === 'not_found' ? 'לפתיחה ב־MapsOffline צריך ״אחת שאלתי״ 1.0.16.' : A.esc(EN.why(e))) + '</p>', [['סגירה', ''], ['הורדת MapsOffline', 'dl'], ['בחירה אחרת', 'x']]); if (d.v === 'dl') DL.get('maps'); if (d.v === 'x') { delete c.map; await A.set('a:conf', c); return map(q); } }
  }
  return { html: html, click: click, open: open, map: map, L: L };
})();
