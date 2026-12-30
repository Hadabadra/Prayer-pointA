"""מביא את מנוע הסנכרון של ״חברותא״ (יהודה זקש, MIT) אל src/js/chavruta, עם השינויים שאברך צריך.
  python3 tools/fetch-chavruta.py <תיקייה עם העתק של yeuda-zaksh/chavruta>
כל שינוי מוגדר כאן. אם הקוד שלו השתנה והשינוי כבר לא מתאים, הסקריפט נעצר ולא כותב דבר."""
import json, subprocess, sys
from pathlib import Path
src = Path(sys.argv[1]); out = Path(__file__).resolve().parent.parent / 'src/js/chavruta'
ver = json.loads((src / 'plugin/manifest.json').read_text(encoding='utf-8'))['version']
rev = subprocess.run(['git', '-C', str(src), 'rev-parse', '--short', 'HEAD'], capture_output=True, text=True, check=True).stdout.strip()
HEAD = f'''/* מתוך התוסף ״חברותא״ {ver} ({rev}), Copyright (c) 2026 Yehuda Zakesh, רישיון MIT.
   המקור: https://github.com/yeuda-zaksh/chavruta · נוסח הרישיון: docs/licenses/chavruta-MIT.txt, וגם בתחתית הקובץ הזה.
   שונה בשביל ״אברך״. השינויים: tools/fetch-chavruta.py. לא עורכים כאן ידנית. */
'''
LIC = '\n/*\n' + (src / 'LICENSE').read_text(encoding='utf-8').strip() + '\n*/\n'
P = {
  'companion.js': [("const PORT_KEY = 'companionPort';", "const PORT_KEY = 'x:zkPort';", 1)],
  'sync-engine.js': [
    ('Link.api', 'Companion', 0),
    ("const CARRY_KEY = 'carryPending';", "const CARRY_KEY = 'x:zkCarry';", 1),
    ('{ param: { enteredDesk: true } }', "{ param: { view: 'chav' } }", 1),
    ('tapPayload: { deskCloses: names },', "tapPayload: { view: 'chav', deskCloses: names },", 1),
    # באברך השולחן המשותף נפתח רק כשהחברותא באמת מחובר, ולא בכל פתיחה של אוצריא
    ('if (state.paired === true) {\n          await ensureDesk();', 'if (state.paired === true && Array.isArray(state.peers) && state.peers.length > 0) {\n          await ensureDesk();', 1),
    ("'גרסת אוצריא הזאת אינה תומכת בשולחן עבודה משותף. ' +\n          'מקום הלימוד ימשיך להסתנכרן כרגיל.'", "'אברך: השולחן המשותף לא זמין. חסרה הרשאה לשולחנות העבודה, או שגרסת אוצריא ישנה. ' +\n          'מקום הלימוד ימשיך להסתנכרן.'", 1),
  ],
}
res = {}
for name, subs in P.items():
    t = (src / 'plugin/js' / name).read_text(encoding='utf-8').replace('\r\n', '\n')
    for a, b, n in subs:
        c = t.count(a)
        if not c or (n and c != n): sys.exit(f'{name}: לא נמצא (או נמצא {c} פעמים): {a[:70]}')
        t = t.replace(a, b)
    res[name] = HEAD + t.rstrip() + '\n' + LIC
out.mkdir(parents=True, exist_ok=True)
for name, t in res.items(): (out / name).write_text(t, encoding='utf-8'); print(name, len(t))
