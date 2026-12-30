/* אברך — מתי מותר למנוע הסנכרון של ״חברותא״ (chavruta/sync-engine.js, מאת יהודה זקש) לרוץ. נטען גם בעמוד וגם ברקע.
   רץ רק אם: המתג פועל (a:conf.zkOff ריק), המשתמש נכנס לחברותא (x:zkOn), והתוסף המקורי אינו מותקן ופעיל.
   ברקע צריך גם את שתי ההרשאות שב-KEEP. מי שלא אישר אותן — המנוע רץ רק בעמוד, כל עוד הוא פתוח.
   בין העמוד לרקע מכריע הגשר לפי המזהה. המזהים כאן שונים משל התוסף המקורי, ולכן גם הוא וגם אברך לא יחזיקו במנוע יחד. */
'use strict';

var ZR = (function () {
  var ID = 'io.github.yehudazakesh.chavruta', KEEP = ['app.run_on_startup', 'app.background_keep_alive'], NEED = ['network.localhost', 'reader.open', 'navigation.write', 'workspace.read', 'workspace.manage', 'events.subscribe:reader.current_ref_changed'];
  var bg = false, me = '', why = 'idle', perms = null, busy = null, again = false, timer = null, ch = null;
  // undefined = הקריאה נכשלה. אז לא משנים כלום, כדי שעומס רגעי לא יפסיק סנכרון פעיל
  async function read(k) { var r = await A.raw('storage.get', { key: k }); return r.ok ? (r.data == null ? null : r.data) : undefined; }
  // התוסף המקורי: true מותקן ופעיל, false לא, null לא ידוע
  async function other() { var r = await A.raw('plugin.listInstalled'); return r.ok && Array.isArray(r.data) ? r.data.some(function (x) { return x.pluginId === ID && x.enabled !== false; }) : null; }
  async function granted() { var r = await A.raw('app.getGrantedPermissions'), l = r.ok && r.data && r.data.permissions; perms = Array.isArray(l) ? l : null; return perms; }
  function lacks(l) { return perms ? l.filter(function (p) { return perms.indexOf(p) < 0; }) : []; }
  async function decide() {
    var c = await read('a:conf'); if (c === undefined) return null; if (c && c.zkOff) return 'off';
    var on = await read('x:zkOn'); if (on === undefined) return null; if (!on) return 'idle';
    var o = await other(); if (o !== false) return o ? 'other' : 'unknown';
    await granted(); if (bg && (!perms || lacks(KEEP).length)) return 'bg'; if (lacks(['network.localhost']).length) return 'net'; return 'run';
  }
  async function once() {
    var w = await decide(); if (w == null) return why; why = w;
    if (w === 'run') { if (!SyncEngine.running) SyncEngine.start(me); if (!timer) timer = setInterval(apply, 20000); }
    else { if (SyncEngine.running) SyncEngine.stop(); if (timer) { clearInterval(timer); timer = null; } }
    return why;
  }
  function apply() { if (busy) { again = true; return busy; } busy = (async function () { try { do { again = false; await once(); } while (again); } finally { busy = null; } return why; })(); return busy; }
  function poke() { try { if (ch) ch.postMessage(1); } catch (e) {} }
  function start(b) { bg = !!b; me = bg ? 'background:avrech' : 'foreground:avrech-' + Math.random().toString(36).slice(2, 10); if (!ch && typeof BroadcastChannel !== 'undefined') try { ch = new BroadcastChannel('com.otzaria.kollel-tracker:zk'); ch.onmessage = function () { apply().catch(function () {}); }; } catch (e) { ch = null; } return apply(); }
  async function set(on) { await A.set('x:zkOn', !!on); poke(); return apply(); }
  return { ID: ID, KEEP: KEEP, NEED: NEED, start: start, apply: apply, set: set, poke: poke, other: other, granted: granted, lacks: lacks, why: function () { return why; } };
})();
