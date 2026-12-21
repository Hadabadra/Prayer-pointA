# אברך (תוסף לאוצריא)

שמירת סדרים, ״בואו חשבון״ (מעקב סדר היום במשבצות), טיימר ויעדי לימוד, מסגרות עם חישוב חודשי, ודף ״היכן אני לומד״.

**הרעיון:** התוסף [׳שמירת סדרים׳](https://otzaria.org/plugins/6a99d30f45c872077744587e). מגרסה 0.1.0 ״אברך״ נכתב מחדש מאפס — קוד, מבנה נתונים ועיצוב משלו.
מפתח: חד בדרא (Hadabadra); הקוד נכתב בעזרת Claude (בינה מלאכותית). © כל הזכויות שמורות.

* התקנה באוצריא: https://github.com/Hadabadra/Prayer-pointA/releases/download/kollel-latest/kollel.otzplugin
* קובץ עצמאי (בלי אוצריא, גם בטלפון): https://github.com/Hadabadra/Prayer-pointA/releases/download/kollel-latest/kollel-standalone.html
* בנייה: `python3 tools/standalone.py src out.html`; ה-Release נבנה ב-.github/workflows/release.yml בכל דחיפה לענף `כולל`.

## מבנה
* `src/js/core.js` — ליבה: אוצריא, אחסון (`a:*`), תאריכים עבריים (Intl), חלוניות, עמודים, `A.mark()` (החיפוש קופץ ומסמן).
* `src/js/sedarim.js` — שמירת סדרים: סדרים קבועים וגמישים, לוח וטבלה, שורת סיכום, בחירת טווח ומילוי שעות, יעדים.
* `src/js/hesbon.js` — בואו חשבון. `src/js/frames.js` — מסגרות ופרטים אישיים. `src/js/misc.js` — טיימר, אשף, חיפוש, תוספים קשורים, הגדרות, גיבוי, העברה מ-0.0.x.
* `src/js/plan.js` — בית, אירועים, לימוד יומי ותקופות, יעדים וטיימר, כספים, גרפים. `src/js/export.js` — יצוא, אקסל (xlsx בלי ספרייה), קובץ לישיבה. `src/js/art.js` — הציור.
* `src/css/avrech.css` — עיצוב מרובע בסגנון אוצריא.
* אחסון: `a:conf`, `a:d:YYYY-MM`, `a:sl:YYYY-MM`, `a:tl:YYYY-MM`, `a:frames`, `a:me`, `a:run`, `a:events`, `a:plan`, `a:money` (פירוט בראש core.js).
* בדיקה: `python3 tools/standalone.py src /tmp/av.html` ואז כרום ללא ראש (puppeteer-core).

**לפני כל שחרור:** `python3 tools/release-links.py` — מוסיף ביומן השינויים קישורי הורדה לכל גרסה.
