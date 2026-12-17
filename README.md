# כולל (תוסף לאוצריא)

עמוד ראשי ״בואו חשבון״ — מעקב סדר היום ברבעי/חצאי שעה — ועליו ״שמירת סדרים״ המורחב, טיימר לימוד, סדרים גמישים, כוללים ודף ״היכן אני לומד״.

**הבסיס:** התוסף ״שמירת סדרים״ מאת **יעקבישראל** (https://otzaria.org/plugins/6a99d30f45c872077744587e). התוסף הזה נבנה לשימוש אישי ואינו מתפרסם בחנות בלי הסכמתו.
ההרחבות נכתבו בידי Claude (בינה מלאכותית).

* התקנה באוצריא: https://github.com/Hadabadra/Prayer-pointA/releases/download/kollel-latest/kollel.otzplugin
* קובץ עצמאי (בלי אוצריא, גם בטלפון): https://github.com/Hadabadra/Prayer-pointA/releases/download/kollel-latest/kollel-standalone.html
* בנייה: `python3 tools/standalone.py src out.html`; ה-Release נבנה ב-.github/workflows/release.yml בכל דחיפה לענף `כולל`.
* קבצים: `src/js/app.js`, `model.js`, `calc.js` — הבסיס (עם נקודות חיבור קטנות); `src/js/extras.js` — הרחבות שמירת הסדרים; `src/js/kollel.js` — בואו חשבון, כוללים, פרטים, טיימר, תזכורות, גיבוי; `src/css/kollel.css`.
* בדיקת API מול אוצריא: `python3 tools/check-spec.py src 0.9.98.3` (בריפו madaei-hatanach).

© כל הזכויות שמורות — על הבסיס ועל התוספות: יעקבישראל.
