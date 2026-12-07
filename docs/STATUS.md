# מצב — ברכת המזון (שיח רינה) · id: com.chadbedera.siach-rina

## 3.7.0 — 07.12.2026 (#79)
- `dayAlert()` ב-app.js: דיאלוג חד-פעמי ליום (מפתח `ST.alertSeen`) כשיש תוספות לפי `SRDay`; כיבוי ב-`ST.dayAlert`. הסרגל: מחלקת `alert` על `#bToday` (נקודה ב-CSS).
- ספר מוטה: `ST.tilt` → מחלקת `tilt` על `#app` (CSS בסוף style.css); במצב מוטה אנימציית הדפדוף הנפרדת (`flipTurn`) כבויה.
- קובץ עצמאי: `tools/standalone.py` מוסיף `window.SR_STANDALONE`, מסיר את hb-final; `.sa [data-ot]` מוסתר. קישור ההורדה ב"אודות" = נכס Release `brachat-hamazon-standalone-<גרסה>.html`, נבנה ב-store.yml.

## ⏸ 2.0.0 יציבה (11.11.2026) — מושהה 
- הקוד ב-`src/` נלקח מהחבילה 1.3.3 שהועלתה (brachat-hamazon-1.3.3.otzplugin), ונוספו עליו דיווח קריסה (`onCrash`, מתג `crashRep` בחלון "אודות", הרשאה `ui.feedback`), תיאור חדש לחנות ו-stable.
- עובדות: הספר הוא קובץ PDF מוטבע ב-base64 ב-data/book.js, ללא שינוי (SHA נבדק ב"אודות"); PDF.js 3.11 עם disableFontFace:true, כי גופני Word עבריים מוצגים משובשים בלי זה; אות העמוד העברית = מספר העמוד ב-PDF.
- מחבר: "שיח רינה-עמודי שש" (מכון שיח רינה). יצירת קשר: s702570257@gmail.com.
- **כל הפרויקט נמצא בתוך החבילה הזו** (אין לו מאגר גיט כרגע): הקוד, התיעוד (docs/) וה-workflow לחנות (docs/ci/store.yml). כשייפתח מאגר (Hadabadra/siach-rina): לפרוס את החבילה ל-src/, להעביר את docs/ci/store.yml ל-.github/workflows/, ולהוסיף את הסודות OTZARIA_USER ו-OTZARIA_PASSWORD.
- נושאים פתוחים: אין פניות. הפרסום לחנות כרגע ידני — מעלים את הקובץ באתר החנות.

## 2.1.0 — 16.11.2026 (סבב סיום 7/7)
- **הבית בגיט:** ענף יתום `ברכת-המזון` ב-Hadabadra/Prayer-pointA (src/ + docs/ + .github/workflows/store.yml). docs/ci/store.yml הישן הוסר (הועבר).
- שמות הקודש: `src/js/divine.js` — מסכה על הקנבס (צבע הנייר נדגם מהדף, הכינוי מצויר מעליו) לפי `app.getDivineNamesDisplay` או לפי בחירה באודות (`ST.dn`); מיקום מחושב מ-getTextContent (חלוקה יחסית של רוחב הפריט — מקורב). חל גם בהדפסה. "אלהים" וכד' מוחלפים רק כשההגדרה היא substitute.
- הדפסה: בלי `.pfoot` בסוף; מראה מקום + קישור GitHub בדף הפתיחה (כלל: בכל ייצוא קישורי הורדה — חנות ו-GitHub).
- סרגל: `bMore`/`menuMore` הוסרו → `bPrint`, `bCopyRef`, `bAbout` ככפתורים; `bFocus` הכפול הוסר (נשאר `bFocus2`); `.ib` 2.05em.
- ערכת סיום (`src/js/hb-final*.js`): מה חדש + הסתרת כפתור החיפוש.
- פתוח (ROADMAP, מדיווח 15.11): קישורים למפרשים/הלכות ברכת המזון בספרייה (שו"ע או"ח קפב–ר, קיצור שו"ע מד–מה, טור), הערות משותפות, מהדורות נוספות של ברכת המזון.

## 3.2.0 — 29.11.2026
- **שמות הקודש** (`src/js/divine.js`): במקום חיפוש בכל פריט טקסט לחוד — `lines()` בונה שורות מהגאומטריה (קו בסיס + גובה גופן), מסדר מימין לשמאל, מוחק ניקוד, ומחבר פריטים צמודים (רווח רק אם המרווח > 0.22 גובה גופן). הסיבה: בקובץ הזה "אֱלֹה" | " " | "ינו" מופיעים בסדר הפוך ועם פריט רווח באמצע, ו"לַיהוה" שבור ל-"ל" "ַ" "י" "הוה". גבול מילה: לפני השם רק אותיות שימוש (ולבכמש"ה), אחרי שם הויה אין אות — כך "היה והוה ויהיה" שבהערות השוליים לא נתפס. פריטי מילוי "אאאאואאאא" מדולגים. נבדק על כל 97 העמודים.
- **מהדורות**: `src/js/editions.js` (רשימה) + `tools/add-edition.py <pdf> <id> "<שם>"` → `src/data/ed-<id>.js`. נטען בדינמיות רק כשנבחר. לכל מהדורה `ST.edData[id]` = עמוד/סימניות/הערות. במהדורה שאינה r4: `body.ed-other` מסתיר היום/שכחתי/מהיר/מקוצר; חיפוש מ-getTextContent; תוכן עניינים מ-getOutline אם יש.
- **ברכון אישי**: IndexedDB "siach-rina"/books, מפתח `p:<זמן>`; רשימה ב-`ST.personal`.
- **פתיחה**: `ST.openAt` = welcome / last / bentch (עמ' כד) / page (`ST.openPage`). `ST.skip` הישן ממופה ל-last.
- **ספרי המכון (3.3.0)**: `src/js/books.js` (‏SR_BOOKS) + `tools/add-book.py <pdf> <id> "<שם>" "<קטגוריה>" ["<משנה>"]` → `src/data/book-<id>.js`. מדף בעמוד הפתיחה (`paintShelf`), כל ספר נפתח כמו מהדורה (`openBook` → `setEdition`), ונרשם בספריית אוצריא בקטגוריה שלו (`registerLibrary`, מזהה = מיקום ברשימה, 1 = הברכון; `library.providerBook.openRequested` פותח את הספר לפי המזהה). המכון (מייל 29.11) ביקש: רק ספרי המכון הזה, לא תחת "ברכת המזון", ולהודיע לו מראש לפני שמכניסים ספר. הוא אמר שישלח ספרים ב-PDF כשיסיים להגיה אותם.
- ממתין: קובצי המהדורות הקודמות (היא תשלח) → להריץ add-edition.py לכל אחד ולשחרר. לשים לב לגודל (50MB).

## 3.4.0 — 02.12.2026
- **פתיחה בצופה PDF** (`#bPdfV` בסרגל, `openInPdfViewer` ב-`src/js/app.js`): `plugin.openOther` אל `com.chadbedera.pdfviewer` עם `{ name, dataUrl, page }` — המהדורה המובנית מ-`SR_PDF`, מהדורה/ספר/ברכון אישי מ-`pdf.getData()`. לא מותקן (לפי `plugin.listInstalled` או כשהקריאה נכשלת) — אישור ופתיחת דף התוסף בחנות. ההרשאה `plugin.open_other` נוספה ל-manifest.
- הצופה משתמש גם הוא ב-`disableFontFace: true`, ולכן הגופנים העבריים של הקובץ מוצגים בו נכון. הסתרת השמות של התוסף אינה עוברת לצופה (הוא מציג את הקובץ המקורי).

## 3.5.0 — 02.12.2026
- תוספים קשורים בעמוד הפתיחה (`#wSiduron`, `#wKivun` → `openRelated` ב-app.js): `plugin.openOther` אל `com.moshenahari.siduron` / `com.shiachrina.kivuntefila` (בלי פרמטרים — הם אינם מקבלים). לא מותקן — דף החנות.
- `homepage` במניפסט ו-`github` ב-toc.js הפנו ל-Hadabadra/siach-rina שאינו קיים; עכשיו מפנים לענף ברכת-המזון ב-Prayer-pointA.
