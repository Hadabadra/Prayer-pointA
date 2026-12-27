/* אברך — גודל התצוגה ומצב לילה (a:conf.ui = { size: 80–150, mode: 'auto' | 'light' | 'dark' }).
   theme.js מחיל את הערכה של אוצריא. כאן רק מחליטים אם להשתמש בה, או בערכה של ״אברך״ כשנבחר מצב קבוע. */
'use strict';

var UI = (function () {
  var host = null, raw = window.applyTheme, TX = { title: 18, body: 15, sm: 14, meta: 12 };
  var LIGHT = { primary: '#6B4F2A', onPrimary: '#FFFFFF', primaryContainer: '#F1E6D2', onPrimaryContainer: '#3B2A12', secondary: '#6E5E45', onSecondary: '#FFFFFF', secondaryContainer: '#ECE2D0', onSecondaryContainer: '#33291A', tertiary: '#3E6B4F', onTertiary: '#FFFFFF', tertiaryContainer: '#DCE9DD', onTertiaryContainer: '#17331F', surface: '#FFFDF9', onSurface: '#2B2620', onSurfaceVariant: '#665D51', surfaceContainerLowest: '#FFFFFF', surfaceContainerLow: '#FAF6EF', surfaceContainer: '#F5F0E7', surfaceContainerHigh: '#EEE8DC', surfaceContainerHighest: '#E6DFD1', outline: '#9A9082', outlineVariant: '#DDD5C8', error: '#A3392F', onError: '#FFFFFF', errorContainer: '#F7DEDA', onErrorContainer: '#46110B' };
  var DARK = { primary: '#E2C08D', onPrimary: '#3E2A0C', primaryContainer: '#574020', onPrimaryContainer: '#FBE3BC', secondary: '#D6C4A5', onSecondary: '#392F1C', secondaryContainer: '#4C412D', onSecondaryContainer: '#F3E0C1', tertiary: '#A3D2B0', onTertiary: '#0E3820', tertiaryContainer: '#274E36', onTertiaryContainer: '#BFEFCC', surface: '#1A1714', onSurface: '#ECE4DA', onSurfaceVariant: '#C6BBAC', surfaceContainerLowest: '#14110E', surfaceContainerLow: '#211D19', surfaceContainer: '#26221D', surfaceContainerHigh: '#302B25', surfaceContainerHighest: '#3B352E', outline: '#8F8475', outlineVariant: '#4A433A', error: '#FFB4A9', onError: '#5F150D', errorContainer: '#7F2A20', onErrorContainer: '#FFDAD4' };
  var WARN = { dark: { warning: '#E9BE6B', onWarning: '#3D2900', warningContainer: '#533B0C', onWarningContainer: '#FFE3AE' }, light: { warning: '#8A5D0F', onWarning: '#FFFFFF', warningContainer: '#F6E7C8', onWarningContainer: '#3D2900' } };
  function own(m) { return { mode: m, colorScheme: m === 'dark' ? DARK : LIGHT, surfaces: WARN[m] }; }
  function conf() { return (window.A && (A.peek('a:conf') || {}).ui) || {}; }
  function sysDark() { return !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); }
  function apply() {
    var c = conf(), m = c.mode || 'auto', r = document.documentElement.style, z = Math.min(150, Math.max(80, +c.size || 100)) / 100;
    if (m === 'auto') { if (host) raw(host); else if (window.AVRECH_STANDALONE) raw(own(sysDark() ? 'dark' : 'light')); } else raw(host && host.mode === m ? host : own(m));
    Object.keys(TX).forEach(function (k) { r.setProperty('--text-' + k, Math.round(TX[k] * z * 10) / 10 + 'px'); });
  }
  window.applyTheme = function (t, target) { if (target) return raw(t, target); if (t && t.colorScheme && t.colorScheme.primary) host = t; apply(); };
  if (window.matchMedia) { var q = matchMedia('(prefers-color-scheme: dark)'); if (q.addEventListener) q.addEventListener('change', apply); }
  return { apply: apply };
})();
