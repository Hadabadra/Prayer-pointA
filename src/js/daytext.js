/* אברך — מילוי היום בכתיבה חופשית: ״קמתי ב7, התפללתי עד 8 וחצי, למדתי מ9 עד 1, נסעתי חצי שעה״ ← קטעים לפי הקטגוריות של בואו חשבון.
   כללים בלבד. השעה המעורפלת (7 בבוקר או בערב) נקבעת לפי הסדר שבו הדברים נכתבו. DT.parse(text, cats, from, to) מחזיר [{ f, t, cat, text, sure }] בדקות מחצות. */
'use strict';

var DT = (function () {
  // הראשון שמתאים קובע; לכן הצירופים המפורשים קודמים למילים הכלליות
  var W = [['sleep', 'ישנתי|שינה|נרדמתי|הלכתי לישון|שכבתי|לישון|תנומה'], ['shiur', 'שיעור|חברותא|חברותה|בחברותא'], ['study', 'למדתי|לימוד|ללמוד|סדר [א-ד]|סדר|כולל|לכולל|בכולל|חזרתי על|דף יומי|גמרא|הלכה|משנה|משניות|מוסר|חזרה על'], ['tefila', 'התפללתי|תפילה|תפילת|להתפלל|שחרית|מנחה|ערבית|מעריב|סליחות|תהילים|ותיקין'], ['meal', 'אכלתי|אכילה|לאכול|ארוחה|ארוחת|סעודה|סעודת|שתיתי|קפה'], ['road', 'נסעתי|נסיעה|לנסוע|בדרך|הליכה|הלכתי ל|אוטובוס|חזרתי הביתה|חזרתי ל'], ['screen', 'טלפון|בטלפון|מחשב|במחשב|מיילים|הודעות'], ['smear', 'נמרח|התבזבז|בזבזתי|התבטלתי|סתם'], ['talk', 'דיברתי|פטפטתי|שוחחתי|שיחה|שיחות'], ['family', 'ילדים|הילדים|משפחה|המשפחה|בבית|הבית|עזרתי|השכבתי|השכבה|קילחתי|רחצה'], ['work', 'עבדתי|עבודה|סידורים|קניות|קניתי|בנק|דואר|תיקנתי|פרנסה'], ['rest', 'נחתי|מנוחה|לנוח|התקלחתי|מקלחת|התארגנתי|התארגנות']];
  var VERB = 'קמתי|התעוררתי|ישנתי|נרדמתי|הלכתי|שכבתי|למדתי|התפללתי|אכלתי|שתיתי|נסעתי|חזרתי|דיברתי|פטפטתי|שוחחתי|עבדתי|קניתי|נחתי|התקלחתי|התארגנתי|עזרתי|השכבתי|קילחתי|בזבזתי|התבטלתי|הייתי|נכנסתי|יצאתי|הגעתי|התחלתי|סיימתי|היה|היתה|הייתה|מנחה|ערבית|מעריב|שחרית|ארוחת|סדר|שיעור|חברותא|שיחה|סידורים|קניות|נסיעה|מנוחה|שינה|טלפון';
  function clauses(t) {
    var s = FP.norm(t).replace(/\s*(?:,? ?(?:אחר כך|ואחר כך|אחרי זה|ואחרי זה|ואז|לאחר מכן|משם|בסוף|בהמשך))(?=[\s,])/g, '\u0001');
    return s.split(new RegExp('[\\n;\\u0001]|,\\s*ו?|\\.(?!\\d)|\\s+ו-?(?=(?:' + VERB + ')(?:\\s|$))')).map(function (x) { return x.trim().replace(/^ו(?=(?:' + VERB + '))/, ''); }).filter(function (x) { return x.length > 1; });
  }
  function catOf(s, cats) {
    var has = function (w) { return new RegExp('(?:^|[\\s,(-])[ובלמהש]?(?:' + w + ')(?=$|[\\s,.)-])').test(s); }, ids = cats.map(function (c) { return c.id; });
    for (var i = 0; i < cats.length; i++) { var c = cats[i], n = c.name.split(/\s*\/\s*| ו(?=[א-ת])/).map(function (x) { return FP.norm(x).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).filter(function (x) { return x.length > 2; }); if (!/^(?:study|other)$/.test(c.id) && n.length && has(n.join('|'))) return c.id; } // גם קטגוריות של המשתמש, לפי השם
    for (i = 0; i < W.length; i++) if (has(W[i][1])) { if (ids.indexOf(W[i][0]) >= 0) return W[i][0]; if (W[i][0] === 'shiur') { var st = cats.filter(function (x) { return x.study; })[0]; return st ? st.id : ''; } }
    return '';
  }
  // מילים שהמשתמש לימד: a:lw = { מילה: קטגוריה }
  function learned(s, cats) { var w = A.peek('a:lw') || {}, k = key(s); return w[k] && cats.some(function (c) { return c.id === w[k]; }) ? w[k] : ''; }
  function key(s) { return (FP.norm(s).match(/[א-ת"']{3,}/g) || []).filter(function (x) { return !/^(?:הייתי|היה|היתה|הייתה|אחרי|לפני|מאז|בשעה|דקות|שעה|שעתיים|וחצי|ורבע|בערך|קצת)$/.test(x); })[0] || ''; }
  // השעה הקרובה ביותר אחרי הסמן. שעה שאינה מעורפלת (13:00) נשארת כפי שהיא, ואחרי חצות עוברת ליום הבא
  function after(x, cur) { var a = x.amb ? [x.m, x.m + 720, x.m + 1440, x.m + 2160] : [x.m, x.m + 1440]; return a.filter(function (v) { return v >= cur; })[0]; }
  function parse(text, cats, from, to) {
    var o = [], cur = null, open = null, end0 = to; // open — קטע שהתחיל בלי סוף: נגמר כשמתחיל הבא
    var close = function (t) { if (open && t > open.f) { open.t = t; o.push(open); } open = null; };
    clauses(text).forEach(function (c) {
      var P = { s: c }, wake = /(?:^|\s)(?:קמתי|התעוררתי|השכמתי)/.test(c), cat = wake ? 'sleep' : learned(c, cats) || catOf(c, cats), ref = open ? open.f + 1 : cur == null ? (wake ? 180 : from) : cur;
      var h = FP.hours(P), f = null, e = null, d = null, x;
      if (h) { f = after(h[0], cur == null ? Math.min(ref, 240) : ref); if (f == null) return; if (cur == null && h[0].amb && f < from) f = after(h[0], from); e = after(h[1], f + 1); }
      else {
        var till = P.s.match(/(?:^|\s)עד\s+(?:השעה\s+)?(.+)$/); if (till) { x = { s: 'ב' + till[1] }; var q = FP.clock(x) || FP.clock({ s: 'בשעה ' + till[1] }); if (q) { e = after(q, ref + 1); P.s = P.s.slice(0, till.index); } }
        d = FP.dur(P); if (!d || e != null) { x = FP.clock(P); if (x) f = after(x, cur == null ? (wake ? 180 : from) : open ? open.f : cur); }
        else if ((x = FP.clock(P))) f = after(x, ref);
      }
      if (wake) { var w = f != null ? f : e; if (w == null) return; if (cur == null && w > from) o.push({ f: from, t: w, cat: 'sleep', text: c, sure: true }); close(w); cur = w; return; }
      if (f == null && e == null && !d) { if (!cat || cur == null) { o.push({ f: null, t: null, cat: cat, text: c }); return; } close(cur); open = { f: cur, cat: cat, text: c }; return; }
      if (f == null) f = open && d && e == null ? open.f + 60 : cur != null ? cur : e != null && d ? e - d : from; if (open && d && e == null && h == null) f = Math.max(cur || from, open.f); // ״למדתי, אכלתי רבע שעה״ — אין שעה, ולכן נשארים בסדר
      close(f); if (e == null && d) e = f + d; var it = { f: f, cat: cat, text: c };
      if (e == null) { if (cat === 'sleep' && f >= 1200) { it.t = Math.max(end0, f + 30); o.push(it); cur = it.t; } else { open = it; cur = f; } return; }
      it.t = e; it.sure = !!cat; o.push(it); cur = e;
    });
    if (open) { open.t = null; o.push(open); } return o;
  }

  function time(m) { return m == null ? '' : A.hhmm(m); }
  // תצוגה לפני הרישום: כל שורה ניתנת לתיקון, ומה שלא הובן מסומן
  async function run(day, text) {
    await A.get('a:lw', {});
    var S = HS.slots(), sl = HS.cfg().slot, from = S[0], to = S[S.length - 1] + sl, cats = HS.cats(), l = parse(text, cats, from, to); if (!l.length) return A.toast('לא הובן. כותבים מה עשיתם ומתי, למשל: קמתי ב7, התפללתי עד 8 וחצי, למדתי מ9 עד 1', 'error');
    var r = await A.dialog('כך הובן היום', '<p class="muted">אפשר לתקן כל שורה לפני הרישום. חסר משהו בשורה? משלימים אותו, או מכבים את המתג שלה.' + (sl > 5 ? ' הרישום לפי משבצות של ' + sl + ' דקות. לדיוק רב יותר משנים את חלוקת השעה.' : '') + '</p><div class="dt-l">' + l.map(function (x, i) { return '<div class="dt-r' + (x.f == null || x.t == null || !x.cat ? ' is-need' : '') + '" data-i="' + i + '"><input type="checkbox" class="sw" data-d="on" checked aria-label="לרשום"><input type="time" data-d="f" value="' + time(x.f) + '"><span>עד</span><input type="time" data-d="t" value="' + time(x.t) + '"><select data-d="c">' + PL.opts([['', 'לבחור קטגוריה']].concat(cats.map(function (c) { return [c.id, c.name]; })), x.cat) + '</select><small class="muted">' + A.esc(x.text) + '</small></div>'; }).join('') + '</div>' + (l.some(function (x) { return !x.cat; }) ? '<p class="muted">קטגוריה שתבחרו למילה שלא הובנה תישמר, ובפעם הבאה היא תובן לבד.</p><label class="sd-inl"><input type="checkbox" class="sw" id="dt-send"> לשלוח למפתח את הקטעים שלא הובנו ואת הקטגוריה שנבחרה, כדי לשפר את ההבנה. הפנייה ציבורית</label>' : ''), [['ביטול', ''], ['רישום', 'ok']], function (b) {
      var bad = function () { return [].slice.call(b.querySelectorAll('.dt-r')).filter(function (n) { var g = function (a) { return n.querySelector('[data-d="' + a + '"]'); }, no = g('on').checked && (!g('f').value || !g('t').value || !g('c').value || g('f').value === g('t').value); n.classList.toggle('is-need', no); return no; }); };
      b.addEventListener('change', bad); b.querySelector('.a-dlg-f [data-v=ok]').addEventListener('click', function (e) { var x = bad(); if (!x.length) return; e.stopPropagation(); x[0].scrollIntoView({ block: 'center' }); A.toast(x.length === 1 ? 'בשורה אחת חסרה שעה או קטגוריה' : 'ב־' + x.length + ' שורות חסרה שעה או קטגוריה', 'error'); });
    });
    if (r.v !== 'ok') return false; var acts = [], lw = await A.get('a:lw', {}), un = []; l.forEach(function (x, i) { if (x.cat) return; var n = r.box.querySelector('.dt-r[data-i="' + i + '"]'), c = n.querySelector('[data-d=c]').value, k = key(x.text); if (!c || !n.querySelector('[data-d=on]').checked) return; if (k) lw[k] = c; un.push(x.text + ' ← ' + cats.filter(function (q) { return q.id === c; })[0].name); }); if (un.length) { await A.set('a:lw', lw); var sd = r.box.querySelector('#dt-send'); if (sd && sd.checked) AW.sendFb('קטעים שלא הובנו במילוי היום:\n' + un.join('\n'), 'כתיבה חופשית'); }
    r.box.querySelectorAll('.dt-r').forEach(function (n) { var g = function (a) { return n.querySelector('[data-d="' + a + '"]'); }, f = A.toMin(g('f').value), t = A.toMin(g('t').value), c = g('c').value; if (!g('on').checked || f == null || t == null || !c || f === t) return; if (f < from) f += 1440; while (t <= f) t += 1440; acts.push({ type: 'hes', title: cats.filter(function (x) { return x.id === c; })[0].name, lines: [], ask: [], need: [], src: '', d: { k: day, cat: c, f: f, t: t } }); });
    if (!acts.length) { A.toast('אין שורה עם שעות וקטגוריה', 'error'); return false; } await FT.runAll(acts); return true;
  }
  return { parse: parse, run: run };
})();
