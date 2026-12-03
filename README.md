# מאשר WiFi — אישור אוטומטי של תנאי שימוש ברשתות ציבוריות

## הדרך הפשוטה: תוכנה (EXE)
1. מורידים את **[CaptiveAutoAccept.exe](https://github.com/Hadabadra/Prayer-pointA/raw/captive-portal/CaptiveAutoAccept.exe)**.
2. לחיצה כפולה. התוכנה מתקינה את עצמה בלי הרשאות מנהל, ומאז פועלת לבד ברקע בכל התחברות לרשת.
3. הסרה: מריצים `CaptiveAutoAccept.exe --uninstall` (או `captive/exe/הסרה.bat`).

Windows SmartScreen עלול להזהיר על תוכנה לא מוכרת, כי הקובץ לא חתום. לוחצים ״מידע נוסף״ ← ״הפעל בכל זאת״. קוד המקור כולו נמצא ב-[`captive/exe/main.go`](captive/exe/main.go).

בנייה מחדש (Go 1.21 ומעלה, מכל מערכת):
```
cd captive/exe
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-s -w -H=windowsgui" -o CaptiveAutoAccept.exe .
```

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
