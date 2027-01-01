"""אורז את הקובץ העצמאי בתוך התוסף: src/pack/file.js. להריץ לפני אריזת התוסף (גם לחנות).
  python3 tools/bundle.py            # כותב src/pack/file.js
אחרי האריזה: python3 tools/standalone.py src out.html plugin.otzplugin — כדי שגם הקובץ העצמאי יכלול את התוסף."""
import base64, gzip, json, subprocess, sys, tempfile
from pathlib import Path
root = Path(__file__).resolve().parent.parent
with tempfile.TemporaryDirectory() as t:
    f = Path(t) / 'a.html'
    subprocess.run([sys.executable, str(root / 'tools/standalone.py'), str(root / 'src'), str(f)], check=True)
    gz = base64.b64encode(gzip.compress(f.read_bytes(), 9, mtime=0)).decode()
o = root / 'src/pack/file.js'
o.parent.mkdir(exist_ok=True)
o.write_text('/* נוצר בעזרת tools/bundle.py. לא עורכים */\nwindow.AVRECH_FILE = ' + json.dumps({'name': 'אברך.html', 'gz': gz}, ensure_ascii=False) + ';\nwindow.AVRECH_MAN = ' + json.dumps(json.load(open(root / 'src/manifest.json', encoding='utf8')), ensure_ascii=False) + ';\n', encoding='utf-8')
print(o, round(o.stat().st_size / 1e3), 'KB')

# המספר במניפסט ובתוסף עצמו חייבים להיות זהים (#220, #224)
import json as _j, re as _r
_m = _j.load(open('src/manifest.json', encoding='utf8'))['version']; _v = _r.search(r"VERSION = '([^']+)'", open('src/js/core.js', encoding='utf8').read()).group(1)
assert _m == _v, f'גרסה לא תואמת: manifest {_m}, core.js {_v}'
