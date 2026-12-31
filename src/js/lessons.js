/* אברך — שיעורים: קווי שיעורים בטלפון, שמיעת הקלטה מהמחשב, הערות לפי הזמן ותמלול.
   a:les = [{ id, n: שם, by, k: יום, src: 'file' | 'rec' | 'link', file, url, name, sec, pos, notes: [{ t: שניות או null, x }], tx: [{ t, x }] }]
   הנגן הוא Audio מנותק מהעמוד, ולכן השמיעה נמשכת גם כשהעמוד מצויר מחדש או כשעוברים לעמוד אחר. */
'use strict';

var LS = (function () {
  var op = '', au = null, ab = null, urls = {}, noteT = null, REV = [['הדרנא', 'com.imreykodesh.hadrana', '6ac8e189c5408f26b6a7b362'], ['ושננתם', 'org.vshinantem.shas-review', '6af3b7b03d1fe1481c661b49'], ['הבוחן', 'com.eliba-dakod.chavruta', '6b1d7fdca61995c401be0675'], ['מה אשיב', 'self-test-reviewer-mine', '6ae1ecaaa5b2895a3ed488cf'], ['שינון משניות', 'com.ariel.mishnayot-shinun', '6af8c3b6f7bcfdec688ec5d0'], ['שינון חזותי', 'visual-study-review', '6b20458a31547d8d204e72fe'], ['שיטת המזומנים', '', '6a12e6f861e95da124c2706e'], ['כרטסת', 'com.menifa.kartesset', '6b1dce85a61995c401be56eb']];
  async function all() { return (await A.get('a:les', [])) || []; }
  async function upd(id, f) { var l = await all(), x = l.filter(function (q) { return q.id === id; })[0]; if (x) { f(x); await A.set('a:les', l); } return x; }
  async function add(o) { var l = await all(); o = Object.assign({ id: A.uid('s'), k: A.today(), notes: [] }, o); l.unshift(o); await A.set('a:les', l); return o; }
  function tm(n) { if (n == null) return ''; n = Math.max(0, Math.floor(n)); var h = Math.floor(n / 3600), m = Math.floor(n % 3600 / 60), s = ('0' + n % 60).slice(-2); return h ? h + ':' + ('0' + m).slice(-2) + ':' + s : m + ':' + s; }
  function sec(s) { return String(s).split(':').reduce(function (a, b) { return a * 60 + (+b || 0); }, 0); }
  function title(f) { return String(f || '').replace(/^.*[\\/]/, '').replace(/\.[a-z0-9]{2,4}$/i, ''); }

  // ------------------------------------------------------------ הנגן
  function here() { return A.cur() === 'lessons'; }
  function paint() {
    if (!au || !here()) return; var t = au.currentTime || 0, d = isFinite(au.duration) ? au.duration : 0, r = A.$('ls-seek'), c = A.$('ls-now'), p = A.$('ls-play'); if (c) c.textContent = tm(t) + (d ? ' / ' + tm(d) : ''); if (r && document.activeElement !== r) { r.max = Math.floor(d) || 0; r.value = Math.floor(t); } if (p) p.textContent = au.paused ? 'השמעה' : 'השהיה';
    var hit = null; document.querySelectorAll('#ls-tx [data-at]').forEach(function (e) { e.classList.remove('is-now'); if (+e.dataset.at <= t + .3) hit = e; }); if (hit) hit.classList.add('is-now');
  }
  // קטע חוזר: ab = { a, b }. הגיע לסוף הקטע, חוזרים לתחילתו
  function loop() { if (au && ab && ab.b != null && au.currentTime >= ab.b) au.currentTime = ab.a; }
  function media(x) { var m = navigator.mediaSession; if (!m) return; try { m.metadata = new MediaMetadata({ title: x.n, artist: x.by || 'אברך' }); [['play', function () { au && au.play(); }], ['pause', function () { au && au.pause(); }], ['seekbackward', function () { if (au) au.currentTime = Math.max(0, au.currentTime - 10); }], ['seekforward', function () { if (au) au.currentTime += 10; }]].forEach(function (q) { m.setActionHandler(q[0], q[1]); }); } catch (e) {} }
  // נגן קטן בשאר העמודים, כל עוד השיעור נשמע
  function mini() {
    var e = A.$('ls-mini'); if (!au || here() || !e && au.paused) { if (e) e.remove(); return; } if (!e) { e = document.createElement('div'); e.id = 'ls-mini'; e.innerHTML = '<button type="button" class="a-x" data-lm="p"></button><button type="button" class="a-link" data-lm="go"></button><span class="ltr muted"></span><button type="button" class="a-x" data-lm="x" title="סגירה" aria-label="סגירה">' + IC('x') + '</button>'; document.body.appendChild(e); e.onclick = function (v) { var b = v.target.closest('[data-lm]'); if (!b) return; if (b.dataset.lm === 'p') { if (au.paused) au.play(); else au.pause(); } else if (b.dataset.lm === 'go') { op = au._id; A.go('lessons'); } else { shut(); mini(); } }; }
    e.children[0].textContent = au.paused ? 'השמעה' : 'השהיה'; if (e.children[1].textContent !== au._n) { e.children[1].textContent = au._n; e.children[1].setAttribute('data-i18n-skip', ''); } e.children[2].textContent = tm(au.currentTime);
  }
  document.addEventListener('a:page', mini);
  function shut() { ab = null; if (!au) return; var id = au._id, t = Math.floor(au.currentTime || 0); au.pause(); au.removeAttribute('src'); au = null; upd(id, function (x) { x.pos = t; }).catch(ER.log); }
  function wireAudio(x, url) {
    shut(); au = new Audio(); au._id = x.id; au._n = x.n; au.preload = 'auto'; au.src = url; var first = true, sp = (A.peek('a:conf') || {}).lsSp; if (sp) au.defaultPlaybackRate = au.playbackRate = sp; media(x);
    au.addEventListener('loadedmetadata', function () { if (first && x.pos && x.pos < au.duration - 5) try { au.currentTime = x.pos; } catch (e) {} first = false; if (isFinite(au.duration)) upd(x.id, function (q) { q.sec = Math.round(au.duration); }).catch(ER.log); paint(); });
    ['timeupdate', 'play', 'pause', 'ended'].forEach(function (e) { au.addEventListener(e, function () { loop(); paint(); mini(); }); }); au.addEventListener('pause', function () { var t = Math.floor(this.currentTime || 0); if (au === this) upd(x.id, function (q) { q.pos = t; }).catch(ER.log); });
    au.addEventListener('error', function () { if (au !== this) return; au = null; delete urls[x.id]; A.toast('הקובץ לא נפתח להשמעה. בוחרים אותו שוב, או קובץ בפורמט אחר (MP3, WAV, M4A)', 'error'); if (here()) A.refresh(); });
  }
  function blobPick() { return new Promise(function (res) { var i = document.createElement('input'); i.type = 'file'; i.accept = 'audio/*,.mp3,.wav,.m4a,.ogg,.mp4'; i.onchange = function () { var f = i.files[0]; res(f ? { url: URL.createObjectURL(f), name: f.name, blob: true } : null); }; i.click(); }); }
  async function choose(name) { if (!A.has() || window.AVRECH_STANDALONE) return blobPick(); return CH.pick({ name: name || 'שיעור' }); }
  async function source(x, again) {
    if (urls[x.id] && !again) return urls[x.id]; var f = null;
    if (x.src === 'link') f = { url: x.url, name: x.n }; else if (x.src === 'rec' && !again) try { f = { url: (await EN.call('/rec/share', { file: x.file }, 15000)).url, name: x.name, tmp: true }; } catch (e) { A.toast('ההקלטה לא נמצאה דרך ״אחת שאלתי״. בוחרים אותה מהתיקייה ״אברך - הקלטות״', 'error'); }
    if (!f) f = await choose(x.name || x.n); if (!f) return null; if (!f.tmp) urls[x.id] = f; return f;
  }
  async function play(x, again) {
    if (!again && au && au._id === x.id) { if (au.paused) await au.play(); else au.pause(); return; }
    if (x.src === 'link' && !/\.(?:mp3|m4a|ogg|wav|mp4)(?:\?|$)/i.test(x.url)) return A.openUrl(x.url);
    var f = await source(x, again); if (!f) return; op = x.id; wireAudio(x, f.url); A.refresh(); try { await au.play(); } catch (e) { if (!/AbortError|NotSupported/.test(e.name)) throw e; }
  }

  // ------------------------------------------------------------ הקלטה ותמלול
  function fromRec(r, d) { return add({ n: r.who || 'שיעור', k: r.k, src: 'rec', file: d.file, name: d.name || '', sec: d.seconds || 0, notes: r.notes || [] }); }
  async function setTx(id, l) { await upd(id, function (x) { x.tx = l; }); }
  async function trans(x) {
    var f = x.src === 'link' ? null : await source(x); if (!f && x.src === 'link') return A.toast('תמלול אפשרי לקובץ מהמחשב. מורידים את השיעור, ומוסיפים אותו כקובץ', 'error'); if (!f) return;
    if (f.blob) { f = await CH.pick({ name: x.name || x.n }); if (!f) return; } return CH.transcribe({ id: x.id, who: x.n, url: f.url, name: f.name || x.name || 'שיעור.wav' }, false, function (l) { return setTx(x.id, l); });
  }
  function parse(v) { return v.split('\n').map(function (l) { var m = l.match(/^\s*\[?((?:\d+:)?\d{1,3}:\d\d)\]?\s*(.*)$/); return m ? { t: sec(m[1]), x: m[2].trim() } : { t: null, x: l.trim() }; }).filter(function (l) { return l.x; }); }
  function plain(l) { return (l || []).map(function (q) { return (q.t != null ? '[' + tm(q.t) + '] ' : '') + q.x; }).join('\n'); }
  async function editTx(x) { var r = await A.dialog('התמלול: ' + x.n, '<textarea id="ls-t" class="ch-tx" rows="16">' + A.esc(plain(x.tx)) + '</textarea><p class="muted">הזמן שבתחילת כל שורה מקשר אותה למקום בשיעור.</p>', [['ביטול', ''], ['שמירה', 'ok']]); if (r.v !== 'ok') return; await setTx(x.id, parse(r.box.querySelector('#ls-t').value)); A.refresh(); }
  async function word(x) {
    var T = []; if ((x.notes || []).length) T.push({ t: 'הערות', p: plain(x.notes).split('\n'), h: [], r: [], only: 1 }); if ((x.tx || []).length) T.push({ t: 'תמלול', p: plain(x.tx).split('\n'), h: [], r: [], only: 1 }); if (!T.length) return A.toast('עוד אין הערות או תמלול', 'error');
    await BK.word('שיעור - ' + A.cleanName(x.n) + '.docx', EX.docx(x.n, (x.by ? x.by + ' · ' : '') + A.dayTitle(x.k), T));
  }
  async function form(x) {
    var link = x && x.src === 'link' || !x, r = await A.dialog(x ? 'פרטי השיעור' : 'שיעור מקישור', '<div class="a-form"><label>שם <input type="text" id="ls-n" maxlength="120" value="' + A.esc(x ? x.n : '') + '"></label><label>מגיד השיעור (לא חובה) <input type="text" id="ls-by" maxlength="80" value="' + A.esc(x && x.by || '') + '"></label>' + (link ? '<label>קישור <input type="url" class="ltr" id="ls-u" maxlength="500" value="' + A.esc(x && x.url || '') + '" placeholder="https://"></label><p class="muted">קישור ישיר לקובץ שמע נפתח כאן. דף אינטרנט נפתח בדפדפן.</p>' : '') + '</div>', x ? [['מחיקה', 'del'], ['ביטול', ''], ['שמירה', 'ok']] : [['ביטול', ''], ['הוספה', 'ok']]); if (!r.v) return;
    if (r.v === 'del') { if (!(await A.confirm('מחיקת שיעור', 'למחוק מהרשימה, עם ההערות והתמלול? קובץ ההקלטה עצמו לא נמחק.'))) return; if (au && au._id === x.id) { au.pause(); au = null; } await A.set('a:les', (await all()).filter(function (q) { return q.id !== x.id; })); if (op === x.id) op = ''; return A.refresh(); }
    var o = { n: PL.val(r.box, '#ls-n') || 'שיעור', by: PL.val(r.box, '#ls-by') || undefined }; if (link) { o.url = PL.val(r.box, '#ls-u'); if (!/^https?:\/\/\S+$/i.test(o.url)) return A.toast('הקישור אינו תקין', 'error'); }
    if (x) await upd(x.id, function (q) { Object.assign(q, o); }); else op = (await add(Object.assign(o, { src: 'link' }))).id; A.refresh();
  }

  // ------------------------------------------------------------ העמוד
  function notesHtml(x) { return (x.notes || []).map(function (n, i) { return '<div class="ls-r">' + (n.t != null ? '<button type="button" class="a-link ltr" data-ls="seek" data-t="' + n.t + '">' + tm(n.t) + '</button>' : '<span></span>') + '<span>' + A.esc(n.x) + '</span><button type="button" class="a-x" data-ls="ndel" data-i="' + i + '" title="מחיקת ההערה" aria-label="מחיקת ההערה">' + IC('x') + '</button></div>'; }).join('') || '<p class="muted">כותבים הערה ולוחצים Enter. היא נשמרת עם הזמן שבו התחלתם לכתוב.</p>'; }
  function card(x) {
    var on = au && au._id === x.id, run = CH.busy(x.id), b = function (a, t, p) { return '<button type="button" class="a-btn is-s' + (p ? ' is-pri' : '') + '" data-ls="' + a + '">' + t + '</button>'; };
    return '<section class="a-card ls-c" id="ls-open"><h3>' + A.esc(x.n) + (x.by ? ' <span class="muted">' + A.esc(x.by) + '</span>' : '') + '</h3><p class="f-src">' + (on ? b('back', '10 שניות אחורה') + '<button type="button" class="a-btn is-s is-pri" id="ls-play" data-ls="play"></button>' + b('fwd', '10 שניות קדימה') + '<label>מהירות <select id="ls-sp">' + PL.opts([[.75, '0.75'], [1, '1'], [1.25, '1.25'], [1.5, '1.5'], [1.75, '1.75'], [2, '2']], au.playbackRate) + '</select></label>' + b('ab', !ab ? 'קטע חוזר: מכאן' : ab.b == null ? 'עד כאן, ולחזור' : 'ביטול הקטע החוזר (' + tm(ab.a) + '–' + tm(ab.b) + ')', ab && ab.b != null) + '<span class="ltr muted" id="ls-now"></span>' : b('play', x.src === 'link' ? 'פתיחה' : x.src === 'rec' ? 'השמעה' : urls[x.id] ? 'השמעה' : 'בחירת הקובץ והשמעה', 1)) + '</p>' + (on ? '<input type="range" class="ls-s ltr" id="ls-seek" min="0" max="0" value="0" aria-label="המקום בשיעור">' : '') +
      '<div class="ls-2"><div><h4>הערות</h4><p class="ls-n"><input type="text" id="ls-note" maxlength="600" placeholder="הערה תוך כדי שמיעה" aria-label="הערה"></p><div id="ls-notes">' + notesHtml(x) + '</div></div><div><h4>תמלול</h4>' + (run ? '<p class="muted" id="ch-prog">מתמלל…</p>' : (x.tx || []).length ? '<div class="ls-t" id="ls-tx">' + x.tx.map(function (l) { return '<p' + (l.t != null ? ' data-at="' + l.t + '"' : '') + '>' + (l.t != null ? '<button type="button" class="a-link ltr" data-ls="seek" data-t="' + l.t + '">' + tm(l.t) + '</button> ' : '') + '<span class="selectable">' + A.esc(l.x) + '</span> <button type="button" class="a-link ls-h" data-ls="nat" data-t="' + (l.t == null ? '' : l.t) + '">הערה</button></p>'; }).join('') + '</div>' : '<p class="muted">התמלול נעשה במחשב הזה, ב״קול סופר״.</p>') + '</div></div>' +
      '<p class="f-src">' + (run || x.src === 'link' ? '' : b('trans', (x.tx || []).length ? 'תמלול מחדש' : 'תמלול')) + ((x.tx || []).length ? b('tx', 'עריכת התמלול') : '') + b('word', 'לוורד לאוצריא') + b('done', 'ל״מה למדתי״') + (x.src === 'rec' ? b('file', 'בחירת הקובץ מהמחשב') : '') + b('edit', 'פרטים ומחיקה') + b('close', 'סגירה') + '</p></section>';
  }
  // שיעור לשמיעה, שמצורף למשימה או לאירוע (#227): 's:<שיעור>' או 'l:<קו>'
  async function opts(v) { var l = (await all()).slice(0, 80).map(function (x) { return ['s:' + x.id, 'שיעור: ' + x.n]; }), n = (await A.get('a:lines', [])).map(function (x) { return ['l:' + x.id, 'קו: ' + x.n]; }); return PL.opts([['', 'בלי']].concat(l, n), v); }
  async function run(v) { var i = String(v || '').slice(2); if (/^l:/.test(v)) { var x = (await A.get('a:lines', [])).filter(function (q) { return q.id === i; })[0]; return x ? CH.dial(x.p, { timer: true, who: x.n, ext: x.x, les: true }) : A.toast('הקו נמחק מהרשימה', 'error'); } if (!(await all()).some(function (q) { return q.id === i; })) return A.toast('השיעור נמחק מהרשימה', 'error'); op = i; return A.go('lessons'); }
  function reviews() { return '<section class="a-card" id="ls-rev"><h3>חזרה על הנלמד</h3><p class="f-src">' + REV.map(function (r) { return '<button type="button" class="a-btn is-s" data-plug="' + r[1] + '" data-store="' + r[2] + '">' + r[0] + '</button>'; }).join(' ') + '</p><p class="muted">תוספים לחזרות ולשינון. תוסף שאינו מותקן נפתח בחנות.</p></section>'; }
  async function render(el) {
    var l = await all(), app = A.has() && !window.AVRECH_STANDALONE, x = l.filter(function (q) { return q.id === op; })[0], b = function (a, t, p) { return '<button type="button" class="a-btn' + (p ? ' is-pri' : '') + '" data-ls="' + a + '">' + t + '</button>'; };
    el.innerHTML = '<div class="a-head"><h2>' + A.esc(A.titleOf('lessons')) + '</h2><div class="a-tools">' + b('add', 'שיעור מהמחשב', 1) + b('link', 'קישור') + (app && !CH.recording() ? b('rec', IC('mic') + 'הקלטת שיעור') : '') + '</div></div>' + (await CH.live()) + (x ? card(x) : '') +
      '<section class="a-card" id="ls-list"><h3>השיעורים שלי</h3>' + (l.map(function (q) { return '<div class="ch-r"><span class="ch-i">' + IC(q.src === 'rec' ? 'mic' : 'lessons') + '</span><div class="kb-m"><b>' + A.esc(q.n) + '</b><small class="muted">' + A.esc([q.by, A.heb(q.k), q.sec ? tm(q.sec) : '', (q.notes || []).length ? PLU(q.notes.length) : '', (q.tx || []).length ? 'יש תמלול' : ''].filter(Boolean).join(' · ')) + '</small></div><span class="ch-b"><button type="button" class="a-btn is-s" data-ls="open" data-id="' + q.id + '">' + (q.id === op ? 'פתוח' : 'פתיחה') + '</button></span></div>'; }).join('') || '<p class="muted">מוסיפים הקלטה מהמחשב, מקליטים שיעור, או מחייגים לקו. לכל שיעור נשמרים ההערות, התמלול והמקום שבו עצרתם.</p>') + '</section>' + (await CT.linesHtml()) + reviews();
    paint(); el.addEventListener('input', function (e) { if (e.target.id === 'ls-seek' && au) au.currentTime = +e.target.value; if (e.target.id === 'ls-note') { if (!e.target.value) noteT = null; else if (noteT == null) noteT = au && au._id === op ? Math.floor(au.currentTime) : ''; } });
    el.addEventListener('keydown', function (e) { if (e.target.id === 'ls-note' && e.key === 'Enter') { e.preventDefault(); note(e.target).catch(ER.log); } });
    el.onchange = function (e) { if (e.target.id === 'ls-sp' && au) { au.playbackRate = +e.target.value; A.get('a:conf', {}).then(function (c) { c.lsSp = +e.target.value; return A.set('a:conf', c); }); } };
    el.onclick = async function (e) {
      if (await CH.liveClick(e) || await CT.click(e) || await AW.plugClick(e)) return; var q = e.target.closest('[data-ls]'); if (!q) return; var a = q.dataset.ls, z = q.dataset; x = (await all()).filter(function (s) { return s.id === op; })[0];
      if (a === 'add') { var f = await choose('שיעור'); if (!f) return; var o = await add({ n: title(f.name) || 'שיעור', src: 'file', name: f.name || '' }); urls[o.id] = f; return play(o); }
      if (a === 'link') return form(); if (a === 'rec') return CH.start({ who: 'שיעור', les: true }); if (a === 'open') { op = z.id; await A.refresh(); return A.mark('#ls-open'); } if (!x) return;
      if (a === 'play') return play(x); if (a === 'file') return play(x, true); if (a === 'back' && au) au.currentTime = Math.max(0, au.currentTime - 10); if (a === 'fwd' && au) au.currentTime += 10;
      if (a === 'ab' && au) { if (!ab) ab = { a: au.currentTime, b: null }; else if (ab.b == null && au.currentTime > ab.a + 1) { ab.b = au.currentTime; au.currentTime = ab.a; } else ab = null; return A.refresh(); }
      if (a === 'seek') { if (!au || au._id !== x.id) { await play(x); if (!au) return; } au.currentTime = +z.t; return; }
      if (a === 'nat') { noteT = z.t === '' ? '' : +z.t; var i = A.$('ls-note'); i.focus(); i.placeholder = noteT === '' ? 'הערה' : 'הערה ל־' + tm(noteT); return; }
      if (a === 'ndel') { x = await upd(x.id, function (s) { s.notes.splice(+z.i, 1); }); A.$('ls-notes').innerHTML = notesHtml(x); return; }
      if (a === 'trans') return trans(x); if (a === 'tx') return editTx(x); if (a === 'word') return word(x); if (a === 'edit') return form(x); if (a === 'close') { op = ''; shut(); return A.refresh(); }
      if (a === 'done') { var t = 'שיעור: ' + x.n + (x.by ? ', ' + x.by : '') + ((x.notes || []).length ? '\n' + x.notes.map(function (n) { return n.x; }).join('\n') : ''); await SD.edit(A.today(), function (d) { d.w = d.w || {}; d.w['*'] = (d.w['*'] ? d.w['*'] + '\n' : '') + t; }); A.toast('נוסף ל״מה למדתי״', 'ok'); }
    };
  }
  function PLU(n) { return n === 1 ? 'הערה אחת' : n + ' הערות'; }
  async function note(inp) { var v = inp.value.trim(); if (!v || !op) return; var t = noteT === '' || noteT == null ? null : noteT; noteT = null; inp.value = ''; inp.placeholder = 'הערה תוך כדי שמיעה'; var x = await upd(op, function (s) { s.notes = s.notes || []; s.notes.push({ t: t, x: v }); s.notes.sort(function (a, b) { return (a.t == null ? 1e9 : a.t) - (b.t == null ? 1e9 : b.t); }); }); if (A.$('ls-notes') && x) A.$('ls-notes').innerHTML = notesHtml(x); }
  A.page({ id: 'lessons', title: 'שיעורים', render: render });
  return { opts: opts, run: run, fromRec: fromRec, setTx: setTx, tm: tm, parse: parse, plain: plain, reviews: reviews, show: function (id) { op = id; } };
})();
