/* אברך — בתי הכנסת שלי: הוספה ועריכה ביד, זמנים, כתובת, שליחה לעדכון, וקישור מעמוד הכוללים והישיבות.
   a:shul = [{ id, n: שם, a: כתובת, c: עיר, ph: טלפון, nt: הערה, z: [{ p: תפילה, t: שעה, d: ימים (טקסט) }], np: המזהה בנדרים פלוס }] */
'use strict';

var SU = (function () {
  function all() { return A.get('a:shul', []); }
  function times(x) { return (x.z || []).map(function (z) { return z.p + ' | ' + z.t + (z.d ? ' | ' + z.d : ''); }).join('\n'); }
  function parse(t) { return String(t).split('\n').map(function (l) { var p = l.split('|').map(function (s) { return s.trim(); }); return p[0] && p[1] ? { p: p[0].slice(0, 30), t: p[1].slice(0, 40), d: (p[2] || '').slice(0, 40) || undefined } : null; }).filter(Boolean).slice(0, 60); }
  async function edit(x, fix) {
    var isNew = !x || !x.id; x = x || {}; var i = function (k, l, v, t) { return '<label>' + l + ' <input type="' + (t || 'text') + '" id="su-' + k + '" maxlength="160" value="' + A.esc(v || '') + '"></label>'; };
    var r = await A.dialog(fix ? 'תיקון פרטים: ' + x.n : isNew ? 'הוספת בית כנסת' : 'עריכת בית הכנסת', '<div class="a-form">' + i('n', 'שם', x.n) + i('a', 'כתובת', x.a) + i('c', 'עיר', x.c) + i('ph', 'טלפון של המקום (לא חובה)', x.ph, 'tel') + '<label>זמני התפילות, שורה לכל תפילה: תפילה | שעה | ימים <textarea id="su-z" rows="6" placeholder="שחרית | 7:00 | א׳–ה׳&#10;מנחה | 20 דקות לפני השקיעה">' + A.esc(times(x)) + '</textarea></label>' + i('nt', 'הערה', x.nt) + '</div>', fix ? [['ביטול', ''], ['שליחת התיקון', 'send']] : (isNew ? [] : [['מחיקה', 'del']]).concat([['ביטול', ''], ['שמירה ושליחה לעדכון', 'send'], ['שמירה', 'ok']]));
    if (!r.v) return null; var l = await all(); if (r.v === 'del') { if (await A.confirm('מחיקת בית כנסת', 'למחוק את ״' + x.n + '״ מהרשימה שלך?')) { await A.set('a:shul', l.filter(function (q) { return q.id !== x.id; })); A.refresh(); } return null; }
    var v = function (k) { return PL.val(r.box, '#su-' + k) || undefined; }, o = { id: x.id || A.uid('su'), n: v('n'), a: v('a'), c: v('c'), ph: v('ph'), nt: v('nt'), z: parse(v('z') || ''), np: x.np }; if (!o.n) { A.toast('צריך לכתוב את השם', 'error'); return null; }
    if (!fix) { var j = l.findIndex(function (q) { return q.id === o.id; }); if (j >= 0) l[j] = o; else l.push(o); await A.set('a:shul', l); } if (r.v === 'send') await send(o, fix || !isNew); if (!fix) A.refresh(); return o;
  }
  async function send(x, upd) { if (!(await A.confirm('שליחה לעדכון', 'הפרטים יפורסמו לכולם אחרי בדיקה. שולחים רק פרטים שבית הכנסת עצמו מפרסם, בלי טלפון פרטי של אדם. לשלוח?'))) return; return AW.sendFb(['שם: ' + x.n, x.c && 'עיר: ' + x.c, x.a && 'כתובת: ' + x.a, x.ph && 'טלפון: ' + x.ph, (x.z || []).length && 'זמנים:\n' + times(x), x.nt && 'הערה: ' + x.nt, x.np && 'מזהה בנדרים פלוס: ' + x.np].filter(Boolean).join('\n'), (upd ? 'עדכון בית כנסת: ' : 'בית כנסת: ') + x.n); }
  function addr(x) { return [x.a, x.c].filter(Boolean).join(', '); }
  async function html() {
    var l = await all(); return '<section class="a-card" id="tf-su"><h3>בתי הכנסת שלי</h3>' + (l.map(function (x) { var b = function (a, t, p) { return '<button type="button" class="' + (p ? 'a-btn is-s' : 'a-link') + '" data-su="' + a + '" data-id="' + x.id + '">' + t + '</button>'; }; return '<div class="ch-r"><div class="kb-m"><b data-i18n-skip>' + A.esc(x.n) + '</b><small class="muted" data-i18n-skip>' + A.esc([addr(x), x.nt].filter(Boolean).join(' · ')) + '</small><small>' + (x.z || []).map(function (z, i) { return '<button type="button" class="sd-chip su-z" data-su="tef" data-id="' + x.id + '" data-i="' + i + '" title="להוספה לתפילות שלי">' + A.esc(z.p) + ' <span>' + A.esc(z.t) + '</span>' + (z.d ? ' <span class="muted">' + A.esc(z.d) + '</span>' : '') + '</button>'; }).join(' ') + '</small></div><span class="ch-b">' + (addr(x) ? b('map', 'במפה') : '') + b('edit', 'עריכה', 1) + b('send', 'שליחה לעדכון') + '</span></div>'; }).join('') || '<p class="muted">בית כנסת שלא נמצא בחיפוש, או שהזמנים שלו אחרים: מוסיפים אותו כאן ביד.</p>') + '<p><button type="button" class="a-btn is-s" data-su="add" id="su-add">הוספת בית כנסת</button></p></section>';
  }
  async function toTef(x, z) { var m = z.t.match(/^(\d{1,2})[:.](\d\d)$/); return TF.edit({ n: TF.kindOf(z.p), t: m ? A.pad(+m[1]) + ':' + m[2] : '07:00', p: [x.n, addr(x)].filter(Boolean).join(', '), src: 'su' + x.id }); }
  async function click(e) {
    var b = e.target.closest('[data-su]'); if (!b) return false; var a = b.dataset.su, x = (await all()).filter(function (q) { return q.id === b.dataset.id; })[0];
    if (a === 'add') await edit(); else if (!x) return true; else if (a === 'edit') await edit(x); else if (a === 'send') await send(x, true); else if (a === 'map') await AP.map(addr(x)); else if (a === 'tef') await toTef(x, x.z[+b.dataset.i]); return true;
  }
  async function opts(v) { return PL.opts([['', 'בלי קישור']].concat((await all()).map(function (x) { return [x.id, x.n + (x.c ? ', ' + x.c : '')]; }), [['+', 'הוספת בית כנסת חדש…']]), v || ''); }
  return { all: all, edit: edit, html: html, click: click, opts: opts, addr: addr, parse: parse, times: times };
})();
