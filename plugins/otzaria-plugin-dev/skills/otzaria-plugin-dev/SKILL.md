---
name: otzaria-plugin-dev
description: Build, fix, release and link plugins for the Otzaria (אוצריא) Torah-library app — manifest, SDK calls, store design rules, cross-plugin plugin.openOther, CI release to the Otzaria plugin store. Use for any Otzaria plugin work.
---

# פיתוח תוספים לאוצריא

הנחיות שנאספו מניסיון מעשי בעשרות גרסאות של תוספים שפורסמו בחנות אוצריא.
אם בריפו יש CLAUDE.md או docs/ — הם קודמים לקובץ הזה.

## מבנה ו-manifest
- תוסף הוא ZIP עם סיומת `.otzplugin`: `manifest.json` + `index.html` + קבצים מקומיים. אין CDN חיצוני — כל ספרייה מוטמעת בחבילה.
- `name` עד 14 תווים וזהה ל-`contributes.toolTab.title`; `description` עד 150 תווים — אחרת החנות דוחה.
- כל קריאה ל-SDK דורשת הרשאה מתאימה ב-`permissions`; תוסף שחסרה לו הרשאה נדחה בחנות. דוגמאות:
  `plugin.open_other` (פתיחת תוסף אחר), `network.localhost` + `127.0.0.1`/`localhost` ב-`network.allowlist` (תוכנה מקומית),
  `published_data.write` (אירועים בלוח השנה של אוצריא), `reader.toolbar` + `app.startup_contributions` (כפתור בסרגל הקורא).
- `app.run_on_startup` הוסר באוצריא 0.9.98.
- כפתור בסרגל הקורא: `contributes.startup.toolbarItems` (אפשר `type: "split"` עם `children` — תפריט נפתח), אירוע `reader.toolbar_item_clicked`.
- `fetch()` לקובץ מקומי מתוך החבילה נכשל ב-WebView של אוצריא — מטביעים תוכן (יומן שינויים, תוכנית) כקבוע JS בזמן האריזה.

## עיצוב — כדי להתקבל לחנות ולקבל ״מראה תואם״
- צבעים רק `var(--color-*)`, גופן רק `var(--font-*)`, פינות רק `var(--radius-*)`, מידות ב-`em`.
- בלי hex/rgb קשיחים — גם לא בצל או ב-mask. במקום: `color-mix(in srgb, var(--color-on-surface) 10%, transparent)`.
- CSS לא תקין חוסם פרסום. בודקים עם Otzaria/otzaria-plugin-validator.
- `confirm()` / `alert()` תוקעים את אוצריא — משתמשים ב-`ui.showConfirm` / `ui.showMessage`.

## SDK — דברים שלמדנו בדרך הקשה
- `Otzaria.call(...)` מחזיר `{success, data}`, אבל לפעמים בלי `.data` (למשל `app.getInfo`) — לטפל בשתי הצורות.
- `feedback.report` תמיד מציג למשתמש חלון אישור — אין שליחה שקטה.
- `storage.set` — שומרים מחרוזות (JSON.stringify).
- אירועים בלוח השנה של אוצריא: `publishedData.upsert({type: "calendar.event", ...})`.
- מצב ״ללא אינטרנט״: מסתירים קישורים חיצוניים לפי הגדרת אוצריא, לא לפי בדיקת רשת.
- התווית ״דורש אינטרנט״ בחנות נגזרת ישירות מ-`network.enabled` במניפסט. אי אפשר להסיר אותה בלי לשבור דיווחים, מפות, localhost וכו' — רק שינוי באוצריא עצמה.
- כל כתובת שהתוסף פונה אליה חייבת להופיע ב-`network.allowlist` (למשל `api.github.com` כדי לבדוק מצב של Issue שנפתח מדיווח).

## קישור לתוספים אחרים
- `plugin.openOther({pluginId, param})` + ההרשאה `plugin.open_other`. התוסף שנפתח מקבל `data.param` באירוע `plugin.page_opened`.
- לפני הפתיחה: `plugin.listInstalled` (רשימה ריקה = אוצריא ישנה — מנסים בכל זאת). מותקן אבל כבוי → הודעה.
  לא מותקן או נכשל → `ui.showConfirm` ואז `app.openUrl` לדף התוסף בחנות `https://otzaria.org/plugins/<storeId>`.
- איך יודעים מה המזהה ומה התוסף מקבל: רשימת החנות `https://otzaria.org/api/plugins` (השדה `id` = מזהה החנות, `pluginUid` = מזהה ה-manifest),
  והחבילה `https://otzaria.org/api/plugins/<storeId>/download`. קוראים את החבילה כטקסט בלבד (מחפשים `page_opened`) — לא מריצים קוד של אחרים.
- תוסף שאינו מקבל param: פותחים אותו, מעתיקים את המילה ללוח או מסבירים למשתמש מה לבחור, ורושמים בתוכנית העבודה מה חסר.

## שחרור
- גרסה חדשה = העלאת `version` ב-manifest + שורה ביומן השינויים. ה-CI אורז, יוצר Release ומפרסם לחנות.
- ״בדיקת התוסף נכשלה או חרגה ממגבלת הזמן״ (HTTP 503) בפרסום — הרצה חוזרת אחת פותרת.
- גרסת ניסיון: בענף נפרד (לא main), החבילה בתיקיית `test-builds/` וקישור raw — בלי חנות.
- יומן שינויים: כל שורה שבאה מ-Issue/PR עם קישור מלא; פריט שבוצע יוצא מתוכנית העבודה.
- בכל ייצוא או הדפסה: ״כל הזכויות שמורות״ וקישורים לתוסף בחנות ובגיטהאב.
- בסוף כל אריזה: ראשי התיבות של מי שארז (למשל C), כדי לדעת ממי באה כל חבילה.
- רשתות מסוננות (נטפרי, מעבדות מחשבים) חוסמות לעיתים הורדות מ-GitHub Releases — לתת גם דרך חלופית (קובץ בתוך התוסף, או הסבר לבקשת פתיחה).

## בדיקות
- תחביר: `node -e "new (require('vm').Script)(require('fs').readFileSync(f,'utf8'))"`.
- התנהגות: jsdom (`runScripts: 'dangerously', resources: 'usable'`) על `index.html`, בלי אוצריא.
- מראה: Chrome ללא ממשק + puppeteer-core — צילום מסך לפני ואחרי כל שינוי עיצוב.
- באג שתוקן: בדיקת רגרסיה בסקריפט שרץ ב-CI לפני הפרסום, ומוודאים שהיא באמת נכשלת כשמחזירים את הבאג.

## עבודה בצוות
- כל בקשה נפתחת קודם כ-Issue נפרד, ורק אחר כך מבצעים. פריט שבוצע חלקית נשאר פתוח, עם מה נעשה ומה נשאר.
- לפני כל משימה בודקים ענפים ו-PRs פתוחים של מפתחים אחרים, כדי לא לעבוד פעמיים על אותו דבר.
- commit ו-push אחרי כל שלב, לא בסוף.
- מיזוג PR מתוך Claude Code עלול להיחסם במצב ההרשאות האוטומטי גם כשיש הרשאת Write. במקרה כזה ממזגים בדפדפן או מאשרים את הפקודה ידנית.

## תוכנות Windows נלוות
- Go עם `GOOS=windows CGO_ENABLED=0` בונה exe מכל מערכת; חלון רגיל עם `github.com/lxn/walk` + מניפסט (Common Controls 6) דרך `rsrc`.
- NSIS (`makensis`) ב-Linux קורס כש-`File` סורק תיקייה עם שמות קבצים בעברית — מעתיקים קודם לתיקיית stage.
- התקנה למשתמש בלי מנהל: `RequestExecutionLevel user`, רישום ב-`HKCU\...\Uninstall` כדי שתופיע ב״אפליקציות״.

## עבודה חסכונית
- סקריפט במקום פעולות ידניות חוזרות או סוכני-משנה; פלט קצר.
- גיבוי שינויים (`git format-patch`) מחוץ לריפו אחרי כל שלב — סביבת העבודה עלולה להתחלף באמצע.
