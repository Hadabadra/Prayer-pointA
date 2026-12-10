/* כיוון תפילה 5.4.0 (#77 #78), 5.4.1 (#91 #93) — מפת איכות (קובץ מפות) גם במפת הרחובות הרגילה, כפתור הסתרה, ביטול טעינה אוטומטית, חץ צפון בכל תצוגה */
(function () {
  "use strict";
  if (typeof streetMap !== "function" || typeof map !== "function" || !window.MapFiles) return;
  const O = window.Otzaria, TKEY = "mapuiTiles", AKEY = "kivun-tiles-auto";
  const call = (m, p) => (O ? O.call(m, p) : Promise.resolve({ success: false }));
  const unwrap = r => (r && r.success !== false ? (r.data !== undefined ? r.data : r) : null);
  const T = { src: null, name: "", on: true, auto: true, cache: new Map() };
  let raf = 0;
  const redraw = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; if ($("mapMode").value === "street") streetMap(); }); };

  /* מהקואורדינטות במסך (viewBox) חזרה לקו רוחב/אורך — ההפך של stXY */
  function unproject(v, px, py) {
    const x = (px - 200) * v.hw / 200, y = (160 - py) * v.hh / 160, r = stRot(x, y, -ST.rot);
    return [pos[0] + (r[1] + v.cy) / v.ky, pos[1] + (r[0] + v.cx) / v.kx];
  }
  function underlay() {
    const svg = $("map");
    if (!svg || !T.src || !T.on || $("mapMode").value !== "street" || !ST.area || !pos) return;
    const old = svg.querySelector(".mf-tiles"); if (old) old.remove();
    const v = stView(), vb = ST.vb;
    const cs = [[vb.x0, vb.y0], [vb.x1, vb.y0], [vb.x0, vb.y1], [vb.x1, vb.y1]].map(p => unproject(v, p[0], p[1]));
    const wpx = svg.getBoundingClientRect().width || 400;
    const mpp = (2 * v.hw / 400) / (wpx / (vb.x1 - vb.x0)) / (window.devicePixelRatio || 1);
    const g = MapFiles.tilesSVG(T.src, (la, lo) => stXY(v, la, lo), cs, mpp, pos[0], T.cache, redraw);
    if (g) svg.insertAdjacentHTML("afterbegin", g);
  }
  const origStreet = streetMap;
  streetMap = async function () { const r = await origStreet.apply(this, arguments); try { underlay(); } catch (e) {} return r; };

  /* חץ צפון גם במפות "קרוב" ו"רחוק" (הן תמיד צפון למעלה) */
  const NORTH = '<g class="kt-north"><path d="M380,22 L386,41 L380,37 L374,41Z" fill="var(--color-on-surface)" stroke="var(--color-surface)" stroke-width="1.5"/><text x="380" y="18" text-anchor="middle" font-size="11" fill="var(--color-on-surface)" paint-order="stroke" stroke="var(--color-surface)" stroke-width="3">צ N</text></g>';
  const origMap = map;
  map = function () {
    const r = origMap.apply(this, arguments);
    try { const m = $("mapMode").value, svg = $("map"); if (svg && (m === "near" || m === "far") && !svg.querySelector(".kt-north")) svg.insertAdjacentHTML("beforeend", NORTH); } catch (e) {}
    return r;
  };

  /* טעינה: אותו קובץ מפות ששמור למפה המאוחדת (מפתח אחד לשתיהן) */
  async function openSaved(pickIfMissing) {
    let d = null;
    try { d = unwrap(await call("storage.get", { key: TKEY })); } catch (e) {}
    let res = null;
    if (d && d.token) { try { res = await MapFiles.reopen(call, d.token, d.name); } catch (e) {} }
    if ((!res || res.kind !== "tiles") && pickIfMissing) {
      res = await MapFiles.pick(call);
      if (!res) return null;   // המשתמש ביטל את הבחירה
      if (res && res.kind === "tiles") { try { call("storage.set", { key: TKEY, value: { token: res.token, name: res.name } }); } catch (e) {} }
    }
    if (!res || res.kind !== "tiles") return false;
    T.src = res.source; T.name = res.name; T.on = true; T.cache.clear(); return true;
  }

  const row = document.getElementById("stRotRow");
  if (row) {
    const lab = document.createElement("label"), au = document.createElement("input");
    au.type = "checkbox"; au.id = "ktTilesAuto"; au.checked = true;
    lab.append(au, " טעינה אוטומטית של מפת האיכות"); lab.title = "כשמבוטל, מפת הרקע מקובץ לא נטענת לבד בפתיחה (אפשר לטעון אותה בלחיצה)";
    const hide = document.createElement("button"); hide.type = "button"; hide.id = "ktTilesHide"; hide.hidden = true;
    const load = document.createElement("button"); load.type = "button"; load.id = "ktTilesLoad"; load.textContent = "טען מפת איכות"; load.title = "מפת רקע איכותית מקובץ מפות (למשל מפת ישראל)";
    const sep = document.createElement("span"); sep.className = "sep";
    row.append(sep, load, hide, lab);
    const sync = () => {
      hide.hidden = !T.src; load.hidden = !!T.src;
      hide.textContent = T.on ? "הסתר מפת איכות" : "הצג מפת איכות";
      hide.title = T.on ? "מסתיר את מפת הרקע להפעם בלבד" : "מחזיר את מפת הרקע";
    };
    hide.onclick = () => { T.on = !T.on; sync(); streetMap(); };
    const msg = document.createElement("small"); msg.id = "ktTilesMsg"; row.append(msg);
    load.onclick = async () => {
      load.disabled = true; msg.textContent = "";
      try {
        const ok = await openSaved(true);
        if (ok) { sync(); streetMap(); }
        else if (ok === false) msg.textContent = "הקובץ שנבחר אינו מפת רקע (אריחים). לשכבות נקודות וקווים: כפתור ▦ קובץ מפות.";
      } catch (e) {   // #91 #93: קובץ לא מתאים — הודעה במקום קריסה
        msg.textContent = "הקובץ לא נטען: " + ((e && e.message) || e);
      } finally { load.disabled = false; }
    };
    au.onchange = () => { T.auto = au.checked; try { call("storage.set", { key: AKEY, value: au.checked ? "1" : "0" }); } catch (e) {} };
    (async () => {
      try { const v = unwrap(await call("storage.get", { key: AKEY })); const s = v && v.value !== undefined ? v.value : v; if (s === "0" || s === 0) { T.auto = false; au.checked = false; } } catch (e) {}
      if (T.auto && await openSaved(false)) streetMap();
      sync();
    })();
  }
})();
