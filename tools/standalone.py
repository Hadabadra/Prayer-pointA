#!/usr/bin/env python3
"""tools/standalone.py — כולל (על בסיס שמירת סדרים) כקובץ HTML אחד שנפתח בכל דפדפן, בלי אוצריא.
  python3 tools/standalone.py src out.html
הנתונים נשמרים ב-localStorage של הדפדפן. קריאות לאוצריא מקבלות תחליף מקומי (SHIM)."""
import re, sys, base64
from pathlib import Path
src, out = Path(sys.argv[1]), Path(sys.argv[2])
html = (src / 'index.html').read_text(encoding='utf-8')
SHIM = r"""
window.SD_STANDALONE = true;
(function () {
  var H = {}, P = 'kollel:';
  function ok(d) { return Promise.resolve({ success: true, data: d }); }
  function toast(m, kind) {
    var t = document.createElement('div'); t.className = 'sd-toast' + (kind ? ' is-' + kind : ''); t.textContent = m;
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 4500);
  }
  window.Otzaria = {
    on: function (e, f) { (H[e] = H[e] || []).push(f); },
    off: function () {},
    emit: function (e, d) { (H[e] || []).forEach(function (f) { try { f(d); } catch (x) { console.error(x); } }); },
    call: function (m, p) {
      p = p || {};
      try {
        if (m === 'storage.get') { var v = localStorage.getItem(P + p.key); return ok(v == null ? null : JSON.parse(v)); }
        if (m === 'storage.set') { localStorage.setItem(P + p.key, JSON.stringify(p.value)); return ok(true); }
        if (m === 'storage.remove') { localStorage.removeItem(P + p.key); return ok(true); }
        if (m === 'storage.list') { var ks = []; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf(P) === 0) ks.push(k.slice(P.length)); } return ok(ks); }
        if (m === 'ui.showMessage' || m === 'ui.showSuccess' || m === 'ui.showError' || m === 'ui.showWarning' || m === 'notifications.showInApp') { toast(p.message || '', m.split('.')[1]); return ok(true); }
        if (m === 'ui.showConfirm') return ok({ confirmed: window.confirm((p.title ? p.title + '\n\n' : '') + (p.content || p.message || '')) });
        if (m === 'app.openUrl') { window.open(p.url, '_blank', 'noopener'); return ok(true); }
        if (m === 'app.getInfo') return ok({ version: 'standalone' });
      } catch (e) { return Promise.resolve({ success: false, error: String(e) }); }
      return Promise.resolve({ success: false, error: 'standalone' });
    }
  };
  window.addEventListener('load', function () { setTimeout(function () { Otzaria.emit('plugin.boot', { theme: null, permissions: null }); }, 50); });
})();
"""
CSS_EXTRA = """
.sd-toast { position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%); background: var(--color-on-surface); color: var(--color-surface);
  padding: 8px 16px; border-radius: var(--radius-pill); z-index: 9999; font-size: .9em; box-shadow: 0 2px 8px var(--color-shadow, rgba(0,0,0,.3)); }
.sd-sa-banner { text-align: center; font-size: .8em; padding: 4px; color: var(--color-on-surface-variant); }
"""
def css(m):
    return '<style>' + (src / m.group(1)).read_text(encoding='utf-8') + '</style>'
html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', css, html)
html = html.replace('</head>', '<style>' + CSS_EXTRA + '</style>\n</head>', 1)
def js(m):
    return '<script>' + (src / m.group(1)).read_text(encoding='utf-8').replace('</script', '<\\/script') + '</script>'
html = re.sub(r'<script src="([^"]+)"></script>', js, html)
i = html.find('<body>') + len('<body>'); html = html[:i] + '\n<script>' + SHIM + '</script>' + html[i:]
banner = ('<div class="sd-sa-banner">כולל — קובץ עצמאי (הנתונים נשמרים בדפדפן הזה). '
          '<a href="https://github.com/Hadabadra/Prayer-pointA/releases/download/kollel-latest/kollel-standalone.html" target="_blank" rel="noopener">הגרסה העדכנית</a> · '
          '© כל הזכויות שמורות — יעקבישראל</div>')
i = html.rfind('</body>'); html = html[:i] + banner + '\n' + html[i:]
out.write_text(html, encoding='utf-8')
print(out, round(out.stat().st_size / 1e3), 'KB')
