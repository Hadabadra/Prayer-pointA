#!/usr/bin/env python3
"""tools/standalone.py — ברכת המזון כקובץ HTML אחד שנפתח בכל דפדפן, בלי אוצריא.
  python3 tools/standalone.py src out.html"""
import base64, re, sys
from pathlib import Path
src, out = Path(sys.argv[1]), Path(sys.argv[2])
html = (src / 'index.html').read_text(encoding='utf-8')
mime = {'.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp'}
def data_uri(p):
    return f"data:{mime.get(p.suffix, 'application/octet-stream')};base64," + base64.b64encode(p.read_bytes()).decode()
def safe(js): return js.replace('</script', '<\\/script')
css = (src / 'css/style.css').read_text(encoding='utf-8')
css = re.sub(r'url\((["\']?)(?!data:|https?:)([^)"\']+)\1\)', lambda m: f'url({data_uri((src / "css" / m.group(2)).resolve())})', css)
html = html.replace('<link rel="stylesheet" href="css/style.css">', '<style>' + css + '</style>')
html = re.sub(r'src="((?:img|icon)/[^"]+)"', lambda m: f'src="{data_uri(src / m.group(1))}"', html)
worker = (src / 'vendor/pdf.worker.min.js').read_text(encoding='utf-8')
pre = ('<script>window.__PDFW = URL.createObjectURL(new Blob([document.getElementById("pdfw").textContent], {type: "text/javascript"}));</script>')
def inline(m):
    p = src / m.group(1)
    js = p.read_text(encoding='utf-8')
    if p.name == 'app.js':
        js = js.replace('"./vendor/pdf.worker.min.js"', '(window.__PDFW || "./vendor/pdf.worker.min.js")')
    return '<script>' + safe(js) + '</script>'
html = html.replace('<script>window.HBFinal&&HBFinal.init(window.HB_FINAL_DATA,{mount:null});</script>', '')
html = re.sub(r'<script src="(?!js/hb-final)([^"]+)"></script>', inline, html)
html = re.sub(r'<script src="js/hb-final[^"]*"></script>', '', html)
html = html.replace('<body>', '<body>\n<script>window.SR_STANDALONE = true;</script>', 1)
html = html.replace('<body>', '<body>\n<script type="text/plain" id="pdfw">' + worker.replace('</script', '<\\/script') + '</script>\n' + pre, 1)
out.write_text(html, encoding='utf-8')
print(out, round(out.stat().st_size / 1e6, 1), 'MB')
