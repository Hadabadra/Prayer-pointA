"""מוסיף מתחת לכל גרסה ב-docs/CHANGELOG.md קישורי הורדה: התוסף והקובץ העצמאי. בטוח להרצה חוזרת.
הרצה לפני כל שחרור: python3 tools/release-links.py"""
import re
P = 'docs/CHANGELOG.md'
B = 'https://github.com/Hadabadra/Prayer-pointA/releases/download/'
s = open(P, encoding='utf8').read()
s = re.sub(r'\n\*\*הורדה:\*\* .*', '', s)

def add(m):
    v = m.group(1)
    if 'בעבודה' in m.group(0): return m.group(0)
    if v == '0.0.1':
        a, h = 'seder-v3.0.0/shmirat-sedarim-3.0.0.otzplugin', 'seder-v3.0.0/shmirat-sedarim-standalone-3.0.0.html'
    else:
        a, h = f'kollel-v{v}/kollel-{v}.otzplugin', f'kollel-v{v}/kollel-standalone-{v}.html'
    return f'{m.group(0)}\n**הורדה:** [התוסף לאוצריא]({B}{a}) · [קובץ עצמאי]({B}{h})'

s = re.sub(r'^## (\d+\.\d+\.\d+)[^\n]*', add, s, flags=re.M)
open(P, 'w', encoding='utf8').write(s)

# אותו יומן נכנס גם לתוסף עצמו: src/js/changelog.js, מוצג בדף ״אודות״
import json
open('src/js/changelog.js', 'w', encoding='utf8').write(
    '/* נוצר מ-docs/CHANGELOG.md בעזרת tools/release-links.py — לא עורכים כאן */\nwindow.AVRECH_LOG = '
    + json.dumps(s[s.index('\n## ') + 1:], ensure_ascii=False) + ';\n')
