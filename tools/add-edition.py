#!/usr/bin/env python3
"""הוספת מהדורה לברכת המזון.
שימוש: python3 tools/add-edition.py <קובץ.pdf> <מזהה> "<שם המהדורה>"
יוצר src/data/ed-<מזהה>.js ומוסיף את המהדורה ל-src/js/editions.js. ה-PDF נשמר כמו שהוא (base64), בלי שינוי.
"""
import base64, hashlib, json, pathlib, re, sys
if len(sys.argv) != 4: sys.exit(__doc__)
pdf, eid, title = pathlib.Path(sys.argv[1]), sys.argv[2], sys.argv[3]
if not re.fullmatch(r'[a-z0-9_-]+', eid) or eid == 'r4': sys.exit('מזהה: אותיות לטיניות קטנות/ספרות בלבד, לא r4')
root = pathlib.Path(__file__).resolve().parent.parent / 'src'
b = pdf.read_bytes()
if not b.startswith(b'%PDF'): sys.exit('זה לא קובץ PDF')
out = root / 'data' / f'ed-{eid}.js'
out.write_text('window.SR_ED=window.SR_ED||{};window.SR_ED[%s]={sha:%s,b64:"%s"};\n' % (json.dumps(eid), json.dumps(hashlib.sha256(b).hexdigest()), base64.b64encode(b).decode()), encoding='utf8')
ed = root / 'js' / 'editions.js'
s = ed.read_text(encoding='utf8')
line = '  ,{ id: %s, title: %s, file: "data/ed-%s.js" }\n' % (json.dumps(eid), json.dumps(title, ensure_ascii=False), eid)
if f'"data/ed-{eid}.js"' not in s:
    s = s.replace('  /* EDITIONS-END', line + '  /* EDITIONS-END'); ed.write_text(s, encoding='utf8')
total = sum(f.stat().st_size for f in root.rglob('*') if f.is_file())
print(f'נוסף: {title} ({len(b)/1048576:.1f}MB). גודל התוסף עכשיו ~{total/1048576:.1f}MB (מגבלת החנות 50MB)')
