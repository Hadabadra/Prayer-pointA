# מאשר WiFi — אישור אוטומטי של תנאי שימוש ברשתות ציבוריות

## הורדה — גרסה 3.2.0 ([#97](https://github.com/Hadabadra/Prayer-pointA/issues/97))
* **התקנה (רגילה או ניידת, לבחירה בתוך ההתקנה):** [CaptiveAutoAccept-Setup.exe](https://github.com/Hadabadra/Prayer-pointA/raw/captive-portal/CaptiveAutoAccept-Setup.exe)
* **גרסה ניידת בלי התקנה בכלל (zip):** [CaptiveAutoAccept-Portable.zip](https://github.com/Hadabadra/Prayer-pointA/raw/captive-portal/CaptiveAutoAccept-Portable.zip) — פורסים לכל תיקייה (גם דיסק-און-קי) ומפעילים את CaptiveAutoAccept.exe. אין פעולה ברקע: מפעילים אותו כשמתחברים לרשת; ההגדרות נשמרות בתיקייה data לידו.

עדכון מעל גרסה קודמת: פשוט מריצים את ההתקנה החדשה — היא סוגרת את הגרסה הפתוחה ומחליפה את הקובץ גם אם הוא נעול.

## התקנה רגילה (מומלץ)
1. מורידים את **[CaptiveAutoAccept-Setup.exe](https://github.com/Hadabadra/Prayer-pointA/raw/captive-portal/CaptiveAutoAccept-Setup.exe)**, מריצים ובוחרים ״התקנה רגילה״.
2. ההתקנה למשתמש הנוכחי, בלי הרשאות מנהל, לתיקייה `%LOCALAPPDATA%\Programs\CaptiveAutoAccept`.
3. נוצרים: קיצור דרך בשולחן העבודה ובתפריט התחל (״מאשר WiFi״, ״בדיקה ואישור עכשיו״, ״הסרת מאשר WiFi״), רישום ב״הגדרות ← אפליקציות״ (הסרה רגילה משם), ושתי משימות מתוזמנות: בכל התחברות לרשת, ובכניסה ל-Windows (לפי ההגדרה).
4. הסרה: מ״אפליקציות״ ב-Windows, או מתפריט התחל. ההסרה מוחקת גם את המשימות המתוזמנות, ההגדרות והיומן.

### חלון הניהול ([#85](https://github.com/Hadabadra/Prayer-pointA/issues/85))
חלון Windows רגיל (לא דף בדפדפן), עם ארבע לשוניות:
- **הגדרות:** אישור אוטומטי של דף תנאי השימוש · חיבור אוטומטי לרשת (קודם רשת ששמורה ב-Windows, אחר כך הפתוחה החזקה ביותר) · בדיקה גם בכניסה ל-Windows · ״בדיקה ואישור עכשיו״.
- **רשתות זמינות:** רשימה עם עוצמת אות וסוג (פתוחה / שמורה / מוגנת), והתחברות בלחיצה כפולה.
- **יומן** ופתיחת התיקייה.
- **אודות** והסרה.

התוכנה **אינה מציגה ואינה קוראת סיסמאות** (הלשונית ״סיסמאות שמורות״ מגרסה 2 הוסרה), אינה מפצחת רשתות ואינה שולחת מידע לשום מקום.

Windows SmartScreen עלול להזהיר על תוכנה לא מוכרת, כי הקובץ לא חתום. לוחצים ״מידע נוסף״ ← ״הפעל בכל זאת״.

### בלי התקנה
[CaptiveAutoAccept.exe](https://github.com/Hadabadra/Prayer-pointA/raw/captive-portal/CaptiveAutoAccept.exe) לבד: לחיצה כפולה מעתיקה אותו ל-`%LOCALAPPDATA%\CaptiveAutoAccept` ורושמת את המשימה. פרמטרים: `--admin` (חלון), `--check`, `--install`, `--uninstall [--quiet]`.

### בנייה
קוד המקור: [`captive/exe/`](captive/exe/) (`main.go` — אישור הדף, `netsh.go` — רשתות והגדרות, `gui_windows.go` — החלון, ספריית [lxn/walk](https://github.com/lxn/walk)). תוכנית ההתקנה: [`captive/installer/`](captive/installer/) (NSIS).
```
cd captive/installer
./build.sh      # Go 1.21+ ו-makensis; יוצר CaptiveAutoAccept-Setup.exe
```
המניפסט (`app.manifest`) מוטמע דרך `rsrc_windows_amd64.syso`; אחרי שינוי בו: `rsrc -manifest app.manifest -arch amd64 -o rsrc_windows_amd64.syso`.

## הדרך הישנה: סקריפטים של PowerShell

ברשתות של רכבת, אוטובוסים, תחנות ומוסדות צריך בדרך כלל לאשר "תנאי שימוש" בדף שנפתח בדפדפן.
הכלי הזה בודק בכל התחברות לרשת אם יש דף כזה, ומאשר אותו לבד — בלי לפתוח דפדפן.

## התקנה
1. מורידים את [captive-auto-accept.zip](https://github.com/Hadabadra/Prayer-pointA/raw/captive-portal/captive-auto-accept.zip) ופורסים לתיקייה.
2. לחיצה כפולה על **התקנה.bat**. מעכשיו זה רץ לבד בכל התחברות לרשת.
- לאישור ידני ברגע מסוים: **אשר-עכשיו.bat**.
- הסרה: `uninstall.ps1`.
- יומן: `%LOCALAPPDATA%\CaptiveAutoAccept\log.txt`.

## מה הוא עושה
1. בודק חיבור לאינטרנט (הבדיקה של Windows). אם יש — לא עושה כלום.
2. אם הרשת מפנה לדף אישור — עוקב אחרי ההפניות, מסמן את תיבות הסימון בטופס ושולח אותו (או לוחץ על קישור "אישור / מסכים / התחבר / Accept").
3. בודק שוב. אם עדיין אין אינטרנט — פותח את דף האישור בדפדפן ברירת המחדל.

## מגבלות
- **לא ממלא** סיסמה, מספר טלפון, קוד SMS או פרטים אישיים — דף כזה נפתח לאישור ידני.
- פורטלים שבנויים כולם ב-JavaScript (בלי טופס HTML) לא ייתפסו; הדף ייפתח בדפדפן.
- בסימון אוטומטי הכלי מאשר את תנאי השימוש בשמכם — כמו לחיצה ידנית על "מאשר".
