#!/usr/bin/env python3
"""הוספת ספר של המכון למדף "ספרי המכון" שבעמוד הפתיחה (ברכת המזון 3.3.0).
שימוש: python3 tools/add-book.py <קובץ.pdf> <מזהה> "<שם הספר>" "<קטגוריה בספרייה>" ["<שורת משנה>"]
יוצר src/data/book-<מזהה>.js ומוסיף את הספר ל-src/js/books.js. ה-PDF נשמר כמו שהוא (base64), בלי שינוי.
"""
import base64, hashlib, json, pathlib, re, sys
if len(sys.argv) not in (5, 6): sys.exit(__doc__)
pdf, bid, title, cat = pathlib.Path(sys.argv[1]), sys.argv[2], sys.argv[3], sys.argv[4]
sub = sys.argv[5] if len(sys.argv) == 6 else ''
if not re.fullmatch(r'[a-z0-9_-]+', bid) or bid == 'r4': sys.exit('מזהה: אותיות לטיניות קטנות/ספרות בלבד, לא r4')
if not cat.startswith('/'): sys.exit('קטגוריה בספרייה מתחילה ב-/ , למשל /מנהגים/בית העלמין')
root = pathlib.Path(__file__).resolve().parent.parent / 'src'
b = pdf.read_bytes()
if not b.startswith(b'%PDF'): sys.exit('זה לא קובץ PDF')
out = root / 'data' / f'book-{bid}.js'
out.write_text('window.SR_ED=window.SR_ED||{};window.SR_ED[%s]={sha:%s,b64:"%s"};\n' % (json.dumps(bid), json.dumps(hashlib.sha256(b).hexdigest()), base64.b64encode(b).decode()), encoding='utf8')
bk = root / 'js' / 'books.js'
s = bk.read_text(encoding='utf8')
entry = {'id': bid, 'title': title, 'sub': sub, 'cat': cat, 'file': f'data/book-{bid}.js'}
line = '  ,' + json.dumps(entry, ensure_ascii=False) + '\n'
if f'"data/book-{bid}.js"' not in s:
    s = s.replace('  /* BOOKS-END', line + '  /* BOOKS-END'); bk.write_text(s, encoding='utf8')
total = sum(f.stat().st_size for f in root.rglob('*') if f.is_file())
print(f'נוסף: {title} ({len(b)/1048576:.1f}MB, {cat}). גודל התוסף עכשיו ~{total/1048576:.1f}MB (מגבלת החנות 50MB)')
