#!/usr/bin/env python3
"""tools/standalone.py — ״אברך״ כקובץ HTML אחד שנפתח בכל דפדפן, בלי אוצריא (גם בטלפון).
  python3 tools/standalone.py src out.html
הנתונים נשמרים ב-localStorage של הדפדפן. קריאות לאוצריא מקבלות תחליף מקומי."""
import re, sys, base64
from pathlib import Path
src, out = Path(sys.argv[1]), Path(sys.argv[2])
html = (src / 'index.html').read_text(encoding='utf-8')
SHIM = r"""
window.AVRECH_STANDALONE = true;
(function () {
  var P = 'avrech:';
  function ok(d) { return Promise.resolve({ success: true, data: d }); }
  window.Otzaria = {
    on: function () {}, off: function () {},
    call: function (m, p) {
      p = p || {};
      try {
        if (m === 'storage.get') { var v = localStorage.getItem(P + p.key); return ok(v == null ? null : JSON.parse(v)); }
        if (m === 'storage.set') { localStorage.setItem(P + p.key, JSON.stringify(p.value)); return ok(true); }
        if (m === 'storage.remove') { localStorage.removeItem(P + p.key); return ok(true); }
        if (m === 'storage.list') { var ks = []; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf(P) === 0) ks.push(k.slice(P.length)); } return ok(ks); }
        if (/^ui\.show(Message|Success|Error)$/.test(m)) { document.querySelectorAll('.a-toast').forEach(function (x) { x.remove(); }); var t = document.createElement('div'); t.className = 'a-toast'; t.textContent = p.message || ''; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3500); return ok(true); }
        if (m === 'app.openUrl') { window.open(p.url, '_blank', 'noopener'); return ok(true); }
      } catch (e) { return Promise.resolve({ success: false, error: String(e) }); }
      return Promise.resolve({ success: false, error: 'standalone' });
    }
  };
})();
"""
BOOK = 'data:image/webp;base64,' + base64.b64encode((src / 'icon' / 'book.webp').read_bytes()).decode()
def css(m): return '<style>' + (src / m.group(1)).read_text(encoding='utf-8').replace('../icon/book.webp', BOOK) + '</style>'
html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', css, html)
def js(m): return '<script>' + (src / m.group(1)).read_text(encoding='utf-8').replace('</script', '<\\/script') + '</script>'
html = re.sub(r'<script src="([^"]+)"></script>', js, html)
icon = base64.b64encode((src / 'icon' / 'icon.png').read_bytes()).decode()
ol = base64.b64encode((src / 'icon' / 'ol.png').read_bytes()).decode()
html = html.replace('src="icon/ol.png"', 'src="data:image/png;base64,' + ol + '"')
for n in ('otz', 'had'):
    html = html.replace(f'src="icon/{n}.png"', 'src="data:image/png;base64,' + base64.b64encode((src / 'icon' / f'{n}.png').read_bytes()).decode() + '"')
html = html.replace('src="icon/icon.png"', 'src="data:image/png;base64,' + icon + '"')
i = html.find('<body>') + len('<body>'); html = html[:i] + '\n<script>' + SHIM + '</script>' + html[i:]
# python3 tools/standalone.py src out.html plugin.otzplugin — התוסף נארז בתוך הקובץ
if len(sys.argv) > 3:
    p = Path(sys.argv[3]); at = html.rfind('</body>') # ״</body>״ מופיע גם בתוך הקוד, ולכן רק האחרון
    html = html[:at] + '<script>window.AVRECH_FILE = { name: "' + p.name + '", raw: 1, gz: "' + base64.b64encode(p.read_bytes()).decode() + '" };</script>\n' + html[at:]
out.write_text(html, encoding='utf-8')
print(out, round(out.stat().st_size / 1e3), 'KB')
