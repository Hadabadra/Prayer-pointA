/* כיוון תפילה 5.5.0 (#82) — יכולות אוצריא 0.9.99: הכיוון בכותרת הכרטיסיה, ומסך מלא אמיתי במפה במסך מלא.
   נכנס לפעולה רק כשאוצריא 0.9.99 ומעלה; שם המתודה מורכב בזמן ריצה, כך שבגרסה ישנה אין קריאה כלל. */
(function () {
  "use strict";
  const O = window.Otzaria;
  if (!O || !O.call) return;
  const M = { tab: "ui." + "setTabInfo", full: "ui." + "setFullscreen", ev: "ui." + "fullscreenChanged" };
  let ok = false, lastTab = "", tabT = 0, ourFull = false;
  const atLeast = (v, want) => {
    const a = String(v || "").split(".").map(n => parseInt(n, 10) || 0), b = want.split(".").map(Number);
    for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] || 0) - (b[i] || 0); if (d) return d > 0; }
    return true;
  };

  function tabInfo() {
    if (!ok) return;
    let b = null, where = "";
    try { if (pos) b = Math.round(bear()); where = typeof place === "string" ? place : ""; } catch (e) {}
    const title = b == null ? "כיוון תפילה" : `כיוון תפילה · ${b}°`;
    const tip = b == null ? null : `כיוון תפילה\nהכיוון לירושלים: ${b}° מהצפון` + (where ? `\n📍 ${where}` : "");
    const key = title + "|" + tip;
    if (key === lastTab) return;
    lastTab = key;
    O.call(M.tab, { title, tooltip: tip }).catch(() => {});
  }

  function hook() {
    if (typeof window.draw === "function" && !window.draw.__v42) {
      const d = window.draw;
      const w = function () { const r = d.apply(this, arguments); clearTimeout(tabT); tabT = setTimeout(tabInfo, 400); return r; };
      w.__v42 = true; window.draw = w;
    }
    if (typeof window.mapFull === "function" && !window.mapFull.__v42) {
      const f = window.mapFull;
      // הקריאה חייבת להיות סינכרונית בתוך הלחיצה — אוצריא דוחה כניסה למסך מלא שלא מפעולת משתמש
      const w = function (o) {
        const r = f.apply(this, arguments);
        if (ok && !!o !== ourFull) { ourFull = !!o; try { const p = O.call(M.full, { fullscreen: !!o }); if (p && p.catch) p.catch(() => { ourFull = false; }); } catch (e) { ourFull = false; } }
        return r;
      };
      w.__v42 = true; w.__orig = f; window.mapFull = w;
    }
  }

  O.call("app.getInfo").then(r => {
    const info = r && r.data !== undefined ? r.data : r;
    ok = atLeast(info && info.version, "0.9.99");
    if (!ok) return;
    hook(); tabInfo();
    // יציאה ממסך מלא באוצריא (Escape, "חזור", מעבר מסך) מחזירה גם את המפה לגודלה
    try {
      O.on(M.ev, e => {
        const on = !!(e && (e.fullscreen !== undefined ? e.fullscreen : e.data && e.data.fullscreen));
        if (!on && ourFull) { ourFull = false; if (document.body.classList.contains("mapfull")) (window.mapFull.__orig || window.mapFull)(false); }
      });
    } catch (e) {}
  }).catch(() => {});
})();
