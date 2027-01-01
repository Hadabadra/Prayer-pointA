/* אברך — אבחון: מה קרה לפני תקלה, תקיעות, כשלי תקשורת עם ״אחת שאלתי״ והסיבה שלהם. נטען בעמוד וגם ברקע.
   x:diag = { ev: [{ t, k: 'act' | 'stuck' | 'net' | 'err', d, p: עמוד }], sent: הזמן של מה שכבר נשלח, ask: מתי הוצעה שליחה, off }
   מחוץ ל-a:, ולכן לא בגיבוי. נשמרים רק שמות של פעולות בקוד, נתיבים של בקשות, זמנים וסוגי כשל. הדיווח ציבורי: clean() מסיר ממנו
   מספרי טלפון, מיילים, נתיבים במחשב, ושמות של אנשי קשר, חברותות ומי שרשום בפרטים האישיים. שום דבר לא נשלח בלי שהמשתמש ראה את כל הטקסט ואישר. */
'use strict';

var DG = (function () {
  var MAX = 80, buf = null, dirty = null, bg = false, app = '', bridge = '', cur = null, boot = '', page = function () { return bg ? 'רקע' : (window.A && A.cur && A.cur()) || ''; };
  function now() { return new Date().toISOString().slice(0, 19) + 'Z'; }
  async function load() { if (!buf) buf = Object.assign({ ev: [] }, (await A.call('storage.get', { key: 'x:diag' })) || {}); return buf; }
  function later() { if (dirty) return; dirty = setTimeout(function () { dirty = null; if (buf) A.call('storage.set', { key: 'x:diag', value: buf }); }, 1500); }
  async function put(k, d) { try { var b = await load(); b.ev.unshift({ t: now(), k: k, d: String(d || '').slice(0, 400), p: page() }); b.ev = b.ev.slice(0, MAX); later(); } catch (e) {} }

  // ------------------------------------------------------------ הפעולות האחרונות: שם הפעולה בקוד בלבד, בלי הערכים שהוקלדו
  function act(e) { var b = e.target.closest && e.target.closest('button, a, summary, select, input'); if (!b || b.closest('.er-p')) return; var d = b.dataset || {}, k = Object.keys(d).filter(function (x) { return !/^(?:id|n|w|i|k|c)$/.test(x) && /^[a-z][a-zA-Z0-9-]{0,14}$/.test(d[x]) && !/\d{3}/.test(d[x]); }).slice(0, 2).map(function (x) { return x + '=' + d[x]; }).join(' '); put('act', k || (b.id && !/\d{3}/.test(b.id) ? '#' + b.id : b.tagName.toLowerCase())); }

  // ------------------------------------------------------------ תקיעות
  // הדף הפסיק להגיב: השעון שבודק כל שנייה איחר. הפסקה ארוכה מאוד היא מחשב שישן, ולא תקיעה
  // בלי משימה ארוכה בדף עצמו, העצירה באה מבחוץ: שינה של המחשב, או אוצריא שהשהתה את החלון
  var lt = null; try { new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { lt = { t: Date.now(), d: e.duration }; }); }).observe({ entryTypes: ['longtask'] }); lt = { t: 0, d: 0 }; } catch (e) {}
  function beat() { var last = Date.now(), hid = document.hidden; setInterval(function () { var n = Date.now(), gap = n - last - 1000; if (gap > 6000 && gap < 9e4 && !document.hidden && !hid && Math.abs(last - A.away()) > 15000) setTimeout(function () { put('stuck', (lt && (Date.now() - lt.t > 5000 || lt.d < gap / 2) ? 'עצירה מחוץ לדף (שינה או השהיה), ' : 'הדף לא הגיב ') + Math.round(gap / 1000) + ' שניות'); }, 300); last = n; hid = document.hidden; }, 1000); }
  // פעולה שלא הסתיימה. זמן שהמשתמש עצמו חושב בחלון פתוח אינו נספר
  function watch(p, name) { if (!p || !p.then) return p; var on = true, t = 0, iv = setInterval(function () { if (!on) return clearInterval(iv); if (document.querySelector('.a-dlg-bg')) return; t += 5; if (t === 60) { put('stuck', 'פעולה לא הסתיימה אחרי דקה: ' + name); clearInterval(iv); } }, 5000), end = function () { on = false; clearInterval(iv); }; p.then(end, end); return p; }

  // ------------------------------------------------------------ התקשורת עם ״אחת שאלתי״
  function kind(e) { var s = String((e && e.code) || '') + ' ' + String((e && e.message) || e || ''); return /rate_limited|too_many_req/i.test(s) ? 'limit' : /timeout|timed out/i.test(s) ? 'timeout' : /refused|1225|10061/i.test(s) ? 'refused' : 'transport'; }
  function fail(path, ms, k) { if (k === 'limit') return; if (!cur) cur = { t: Date.now(), path: path, ms: ms, kind: k, n: 0 }; cur.n++; }
  // הסיבה רק לפי ראיות: יומן הגשר (/diag/events, 1.0.21). בלי ראיות: לא ידוע
  function cause(o, d, was) {
    if (!d || !d.events) return 'לא ידוע (גשר ישן)'; var iso = function (m) { return new Date(m).toISOString().slice(0, 19) + 'Z'; }, a = iso(o.t - (o.ms || 0) - 2000), z = iso(o.back + 1000), ev = d.events.filter(function (e) { return e.t >= a && e.t <= z; }), has = function (k) { return ev.some(function (e) { return e.k === k; }); };
    if (d.started >= a || was && d.boot && was !== d.boot) return has('update') ? 'הגשר התעדכן ועלה מחדש' : has('crash') || has('killed') ? 'הגשר נפל ועלה מחדש' : has('stop') ? 'הגשר נסגר והופעל שוב' : 'הגשר עלה מחדש';
    var s = ev.filter(function (e) { return e.k === 'slow'; }).map(function (e) { return e.d; })[0] || (d.busy || []).map(function (b) { return b.path + ' ' + b.ms; })[0]; return s ? 'הגשר היה עמוס ב־' + s : 'לא ידוע';
  }
  async function ok(h, call) {
    if (h && h.version) bridge = h.version; var was = boot, o = cur; if (h && h.boot) boot = h.boot; if (!o) return; cur = null; o.back = Date.now(); if (o.n < 2 && !(was && boot !== was)) return; var d = null; try { d = await call('/diag/events', { since: new Date(o.t - 12e4).toISOString().slice(0, 19) + 'Z' }); } catch (e) {}
    put('net', o.path + ' ' + o.kind + ', חיכתה ' + (Math.round(o.ms / 100) / 10) + ' ש׳, ' + o.n + ' כשלים, חזר אחרי ' + Math.round((o.back - o.t) / 1000) + ' ש׳. הסיבה: ' + cause(o, d, was));
  }

  // ------------------------------------------------------------ הדיווח
  async function names() { var o = [], c = (await A.get('x:cont', {})) || {}, me = (await A.get('a:me', {})) || {}; (c.list || []).forEach(function (x) { o.push(x[0]); }); Object.keys(c.info || {}).forEach(function (n) { o.push(n); }); ((await A.get('a:events', [])) || []).forEach(function (e) { if (e.who) o.push(e.who); }); Object.keys(me).forEach(function (k) { if (typeof me[k] === 'string') o.push(me[k]); }); return o.map(function (s) { return String(s).trim(); }).filter(function (s, i, z) { return s.length > 2 && z.indexOf(s) === i; }).sort(function (a, b) { return b.length - a.length; }); }
  function scrub(t, l) {
    (l || []).forEach(function (n) { if (t.indexOf(n) >= 0) t = t.split(n).join('<שם>'); });
    return t.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '<מייל>').replace(/[A-Za-z]:[\\/](?:[^\s"'<>|:*?]|\s(?=[^\s"'<>|:*?]*[\\/]))+/g, '<נתיב>').replace(/\/(?:Users|home)\/[^\s"']+/g, '<נתיב>').replace(/\+?\d(?:[\s-]?\d){6,}/g, function (m) { return /^(?:19|20)\d\d-\d\d-\d\d$/.test(m) ? m : '<מספר>'; });
  }
  async function clean(t) { return scrub(String(t || ''), await names()); }
  async function version() { if (!app) { var r = await A.raw('app.getInfo'); app = r.ok && r.data ? (r.data.version || '') + ' ' + (r.data.platform || '') : ''; } return app; }
  // הטקסט המלא של דיווח, מוגבל ל-4,500 תווים (אוצריא חותכת ב-5,000). err: תקלה מסוימת, או בלי — כל מה שנאסף
  async function report(err) {
    var b = await load(), errs = err ? [err] : (await A.get('x:err', [])) || [], L = [], per = [], c = A.peek('a:conf') || {}, line = function (e) { return e.t.slice(5, 16).replace('T', ' ') + ' [' + e.p + '] ' + e.d; }, of = function (k, n) { return b.ev.filter(function (e) { return e.k === k; }).slice(0, n).map(line); };
    L.push('אברך ' + A.VERSION + ' · אוצריא ' + ((await version()) || 'לא ידוע') + ' · ״אחת שאלתי״ ' + (bridge || (window.EN && EN.version && EN.version()) || 'לא מחוברת') + ' · ' + navigator.userAgent.replace(/^.*?(Chrome\/\d+|Firefox\/\d+|Version\/\d+).*$/, '$1'));
    var g = await A.raw('app.getGrantedPermissions'); if (g.ok && g.data && Array.isArray(g.data.permissions)) { per = ['network.localhost', 'app.run_on_startup', 'app.background_keep_alive', 'notifications.system'].filter(function (p) { return g.data.permissions.indexOf(p) < 0; }); if (per.length) L.push('הרשאות שלא אושרו: ' + per.join(', ')); }
    L.push('הגדרות: ' + ['chVia', 'chIn', 'chPop', 'chStay', 'chRec', 'chTx', 'ksAuto', 'chPf'].filter(function (k) { return c[k]; }).map(function (k) { return k + '=' + c[k]; }).join(' '));
    errs.slice(0, 4).forEach(function (e) { L.push('', 'תקלה ' + String(e.t || '').slice(5, 16).replace('T', ' ') + ' בעמוד ' + (e.p || '—') + ':', e.m + (e.s ? '\n' + e.s : '')); });
    [['stuck', 'תקיעות', 6], ['net', 'ניתוקים מ״אחת שאלתי״', 6], ['fault', 'תקלות בשיחות ובהקלטה', 8], ['act', 'הפעולות האחרונות, מהחדשה', 14]].forEach(function (x) { var l = of(x[0], x[2]); if (l.length) L.push('', x[1] + ':', l.join('\n')); });
    if (window.EN && EN.up && EN.up()) try { var d = await EN.call('/diag/events', {}, 5000); if (d.events && d.events.length) L.push('', 'יומן ״אחת שאלתי״:', d.events.slice(-14).reverse().map(function (e) { return e.t.slice(5, 16).replace('T', ' ') + ' ' + e.k + ' ' + e.d; }).join('\n')); } catch (e) {}
    var t = await clean(L.join('\n')); return t.length > 4500 ? t.slice(0, 4480) + '\n…(נחתך)' : t;
  }
  // מה עוד לא נשלח: תקלות, תקיעות, ניתוקים ותקלות בשיחות
  async function fresh() { var b = await load(), s = b.sent || '', e = ((await A.get('x:err', [])) || []).filter(function (x) { return x.t > s; }).length, f = function (k) { return b.ev.filter(function (x) { return x.k === k && x.t > s; }).length; }; return { err: e, stuck: f('stuck'), net: f('net'), fault: f('fault'), n: e + f('stuck') + f('net') + f('fault') }; }
  function words(f) { return [f.err && PL.cnt(f.err, 'תקלה אחת', 'תקלות'), f.stuck && PL.cnt(f.stuck, 'תקיעה אחת', 'תקיעות'), f.net && PL.cnt(f.net, 'ניתוק אחד מ״אחת שאלתי״', 'ניתוקים מ״אחת שאלתי״'), f.fault && PL.cnt(f.fault, 'תקלה אחת בשיחות', 'תקלות בשיחות')].filter(Boolean).join(', '); }
  // מראים את כל מה שיישלח, ואפשר למחוק ממנו. אחר כך אוצריא מציגה חלון אישור משלה
  async function send(err) {
    var t = await report(err), r = await A.dialog('דיווח על תקלה', '<div class="a-form"><label>מה עשיתם כשזה קרה? (לא חובה) <textarea id="er-t" rows="3" maxlength="1200"></textarea></label><label>זה כל מה שיישלח. אפשר למחוק ממנו: <textarea class="ltr er-p" id="er-d" rows="12" dir="auto">' + A.esc(t) + '</textarea></label><p class="muted">הדיווח מגיע למפתח ומופיע ב־GitHub כפנייה ציבורית. שמות, מספרי טלפון, מיילים ונתיבים הוסרו ממנו. אוצריא מצרפת את המייל ששמור בה, אם יש, ומציגה אותו לאישור בחלון הבא.</p></div>', [['ביטול', ''], ['שליחה', 'ok']]);
    if (r.v !== 'ok') return false; var x = r.box.querySelector('#er-t').value.trim(), d = r.box.querySelector('#er-d').value.trim(), z = await AW.sendFb((x ? (await clean(x)) + '\n\n' : '') + d, 'תקלה', 'bug'); if (z !== false) { var b = await load(); b.sent = now(); later(); } return true;
  }
  // הצעה לשלוח, לכל היותר פעם ביממה, ורק על מה שעוד לא נשלח
  async function offer() {
    var b = await load(), f = await fresh(); if (b.off || !f.n || f.n === f.net && f.net < 3 || b.ask && Date.now() - b.ask < 864e5 || document.getElementById('a-err') || document.querySelector('.a-dlg-bg')) return false; b.ask = Date.now(); later();
    ER.show('<b>נאסף מידע על ' + words(f) + '.</b> אפשר לראות אותו ולשלוח, כדי שנתקן.', 'לראות ולשלוח', function () { return send(); }); return true;
  }
  async function html() { var b = await load(), f = await fresh(); return '<section class="a-card" id="ab-diag"><h3>אבחון</h3><p>' + (f.n ? 'מאז הדיווח האחרון: ' + words(f) + '.' : 'לא נרשמו תקלות מאז הדיווח האחרון.') + '</p><p class="muted">״אברך״ שומר במחשב תקלות, תקיעות, ניתוקים והפעולות שלפניהם. שום דבר לא נשלח בלי שתראו את כל הטקסט ותאשרו.</p><p class="f-src"><button type="button" class="a-btn is-s" data-dg="send">לראות ולשלוח</button> <button type="button" class="a-link" data-dg="clear">מחיקת מה שנאסף</button></p><label class="sd-inl"><input type="checkbox" class="sw" data-dg-on="1"' + (b.off ? '' : ' checked') + '> להציע שליחה כשנאספות תקלות</label></section>'; }
  async function click(e) { var q = e.target.closest('[data-dg]'); if (!q) return false; if (q.dataset.dg === 'send') await send(); else if (await A.confirm('מחיקת האבחון', 'למחוק מהמחשב את התקלות והפעולות שנאספו?')) { buf = { ev: [], off: (await load()).off }; later(); await A.set('x:err', []); } A.refresh(); return true; }
  async function change(e) { if (!e.target.dataset.dgOn) return false; (await load()).off = !e.target.checked; later(); return true; }
  // תקלה שזוהתה בלי חריגה: שיחה, הקלטה, תמלול
  function fault(d) { return put('fault', d); }
  function start(inBg) {
    bg = !!inBg; beat(); if (bg) { ['error', 'unhandledrejection'].forEach(function (n) { window.addEventListener(n, async function (e) { var x = e.error || e.reason || e; try { var l = (await A.call('storage.get', { key: 'x:err' })) || []; l.unshift({ t: new Date().toISOString(), p: 'רקע', m: String(x.message || x).slice(0, 300), s: String(x.stack || '').split('\n').slice(0, 5).join('\n').slice(0, 700) }); await A.call('storage.set', { key: 'x:err', value: l.slice(0, 10) }); } catch (y) {} }); }); return; }
    document.addEventListener('click', act, true); document.addEventListener('change', act, true); setTimeout(function () { offer().catch(function () {}); }, 25000); setInterval(function () { offer().catch(function () {}); }, 6e5);
  }
  return { start: start, put: put, fault: fault, watch: watch, kind: kind, fail: fail, ok: ok, cause: cause, scrub: scrub, clean: clean, report: report, fresh: fresh, send: send, offer: offer, html: html, click: click, change: change };
})();
