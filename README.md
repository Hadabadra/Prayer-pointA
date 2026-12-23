# אברך (תוסף לאוצריא)

לאברכים וללומדי חבורת ״מקבלי עול תורה״: ״בואו חשבון״ (סדר היום במשבצות), טבלת השעות החודשית ט׳ או י׳ עם אקסל, שמירת סדרים, טיימר ויעדים, תכנון לימוד, מסגרות עם חישוב חודשי, ודף ״היכן אני לומד״. בשיתוף החבורה.

**הרעיון:** של יוצר התוסף [׳שמירת סדרים׳](https://otzaria.org/plugins/6a99d30f45c872077744587e), והזכויות שמורות גם לו כבעל הרעיון. מי שצריך שמירת סדרים בלבד, מומלץ שישתמש בתוסף שלו. מגרסה 0.1.0 ״אברך״ נכתב מחדש מאפס.
מאת: Hadabadra, לחברי חבורת מקבלי עול תורה; הקוד נכתב בעזרת Claude (בינה מלאכותית). © כל הזכויות שמורות.

* **בחנות של אוצריא:** https://otzaria.org/plugins/6b2a1d67e9e3c241d56ad703
* הורדה ישירה, הגרסה האחרונה: https://github.com/Hadabadra/Prayer-pointA/releases/download/kollel-latest/kollel.otzplugin
* קובץ עצמאי (בלי אוצריא, גם בטלפון): https://github.com/Hadabadra/Prayer-pointA/releases/download/kollel-latest/kollel-standalone.html
* בנייה: `python3 tools/standalone.py src out.html`; ה-Release נבנה ב-.github/workflows/release.yml בכל דחיפה לענף `כולל`.

## מבנה
* `src/js/core.js` — ליבה: אוצריא, אחסון (`a:*`), תאריכים עבריים (Intl), חלוניות, עמודים, `A.mark()` (החיפוש קופץ ומסמן).
* `src/js/sedarim.js` — שמירת סדרים: סדרים קבועים וגמישים, לוח וטבלה, שורת סיכום, בחירת טווח ומילוי שעות, יעדים.
* `src/js/hesbon.js` — בואו חשבון. `src/js/frames.js` — מסגרות ופרטים אישיים. `src/js/misc.js` — טיימר, אשף, חיפוש, תוספים קשורים, הגדרות, גיבוי, העברה מ-0.0.x.
* `src/js/plan.js` — בית, אירועים, לימוד יומי ותקופות, יעדים וטיימר, כספים, גרפים. `src/js/export.js` — יצוא, אקסל (xlsx בלי ספרייה), קובץ לישיבה. `src/js/art.js` — הציור.
* `src/js/study.js` — תכנון לימוד (`a:plan`). `src/js/ol.js` — מקבלי עול תורה (הכללים והטבלה עצמה ב-export.js: `SPEC`, `RULES`, `hRows`). `src/js/kolel.js` — כוללים; `kolel-data.js` — המאגר המשותף, מוסיפים אליו מפניות GitHub שכותרתן ״[אברך] כולל: …״ אחרי בדיקה.
* `src/js/pick.js` — בוררי שעה, תאריך, רשימה וצבע. הפקד המקורי נשאר מוסתר ומחזיק את `value`. `src/js/icons.js` — אייקונים.
* `background.html` + `src/js/background.js` — מופע הרקע: כניסה בפתיחת אוצריא, תזכורת לסדר, כפתור הטיימר בקורא. `src/js/clock.js` — הטיימר. `src/js/remind.js` — תזכורות מערכת. `src/js/files.js` — קבצים במחשב.
* `src/js/theme.js` — `applyTheme` ממדריך העיצוב של אוצריא. `src/css/avrech.css` — מבנה; `src/css/skin.css` — מראה.
* `src/js/channel.js` — לאן נשלחת תגובה. מ-0.5.0 תמיד `store`: `feedback.report` של אוצריא → מייל למפתח → הממסר (Apps Script, כל 15 דקות) פותח כאן Issue עם התווית `kollel`. אם השליחה נכשלה, ובקובץ העצמאי — נפתח דף פנייה ב-GitHub.
* אחסון: `a:conf`, `a:d:YYYY-MM`, `a:sl:YYYY-MM`, `a:tl:YYYY-MM`, `a:frames`, `a:me`, `a:run`, `a:events`, `a:plan`, `a:money`, `a:kol`, `a:ask`, `b:*` (גיבויים) (פירוט בראש core.js).
* בדיקה: `python3 tools/standalone.py src /tmp/av.html` ואז כרום ללא ראש (puppeteer-core).

**סדר העמודים** — `ORDER` ב-`src/js/core.js`: בית, בואו חשבון, מקבלי עול תורה, שמירת סדרים, והשאר. הסמל של החבורה (`src/icon/ol.png`) מופיע בבית, בתפריט, באשף ובעמוד שלה; להסרה — `hm-ol` ב-plan.js, `aw-ol` ב-misc.js, ו-`ol.png`.

**טבלת החבורה** — מה שנכתב בטבלה או יובא נשמר ב-`a:d:YYYY-MM[יום].ol = { עמודה 0–5: דקות }` וגובר על החישוב מהסדרים (`hourCols` ב-export.js); ההפרש נכנס גם ל-`SD.dayMin`. הקריאה של xlsx/docx/csv ב-`src/js/xl.js`. בטפסים של החבורה הכותרת לא תמיד מעודכנת (קובץ כסלו פז נושא ״אייר פו״), ולכן החודש מזוהה לפי ימי השבוע ושם הקובץ.

**חישוב השעות (0.7.0)** — `SD.minutes` = מה שנחשב למסגרת (בתוך שעות הסדר, עד המקסימום הגמיש): דיווח, מלגה, דוח לכולל. `SD.parts` = כל הלימוד בפועל, כל דקה פעם אחת גם מול הטיימר: `dayMin`, יעד, סיכום כללי, `hourCalc` של מקבלי עול תורה. `SD.summary(keys, ids)` עם ids — לפי minutes; בלי — לפי parts. בטיימר `g` = הקטעים בין ההשהיות.

**יצוא** — חלון אחד, `EX.open(pre, kind)`: `rec` / `kol` / `ol`. בורר טווח לעמודים: `PL.rg` + `PL.rgEvent`.

**לפני כל שחרור:** `python3 tools/release-links.py` — מוסיף ביומן השינויים קישורי הורדה לכל גרסה.
