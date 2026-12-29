/* i18n.js — interface language for Birkat HaMazon (Siach Rina) (Follow Otzaria / Hebrew / English)
 *
 * The source strings are Hebrew. When English is active, dictionary strings and
 * pattern rules are translated in the DOM (text, title, placeholder, aria-label,
 * alt) and a MutationObserver translates content rendered later. User data
 * (notes, personal birkons, search snippets) and the book content stay unchanged.
 * Choice is saved in localStorage under birkat-lang: auto | he | en.
 */
(function () {
  'use strict';

  var KEY = 'birkat-lang';
  var CHOICES = ['auto', 'he', 'en'];
  var DICT = {
    /* ---------- title, welcome, credits ---------- */
    "ברכת המזון – שיח רינה": "Birkat HaMazon – Siach Rina",
    "ברכת המזון": "Birkat HaMazon",
    "ברכת המזון שיח רינה": "Birkat HaMazon Siach Rina",
    "סדר ברכת המזון שיח רינה": "Seder Birkat HaMazon — Siach Rina",
    "סדר ברכת המזון": "Seder Birkat HaMazon",
    "שיח רינה": "Siach Rina",
    "מכון שיח רינה": "Siach Rina Institute",
    "שיח רינה-עמודי שש": "Siach Rina – Amudei Shesh",
    "מכון עמודי שש": "Amudei Shesh Institute",
    "לעילוי נשמת האשה הצדקנית מרת רינה שטרן ע\"ה": "For the elevation of the soul of the righteous woman Mrs. Rina Stern, a”h",
    "מהדורה רביעית מתוקנת עם הוספות רבות · מהדורת PDF · נוסח אשכנז-ספרד": "Fourth revised edition with many additions · PDF edition · Ashkenazi-Sephardi text",
    "מהדורה רביעית מתוקנת · מהדורה דיגיטלית": "Fourth revised edition · Digital edition",
    "מהדורה רביעית מתוקנת (מהדורה דיגיטלית)": "Fourth revised edition (digital edition)",
    "מה מוסיפים היום בברכת המזון": "What we add today in Birkat HaMazon",
    "פתיחת הספר": "Open the book",
    "לברכת המזון": "To Birkat HaMazon",
    "תוכן העניינים": "Table of contents",
    "ספרי המכון": "Institute books",
    "מעכשיו לפתוח ישר את הספר (בהגדרות אפשר לבחור עמוד)": "From now on, open the book directly (you can choose a page in settings)",
    "הגדרות, יצירת קשר ואודות": "Settings, contact and about",
    "© כל הזכויות שמורות — על התוסף: למפתח התוסף; על הברכון: מכון עמודי שש": "© All rights reserved — For the plugin: to the plugin developer; For the birkon: Amudei Shesh Institute",
    "© כל הזכויות שמורות — על התוסף: למפתח התוסף; על הברכון: מכון עמודי שש.": "© All rights reserved — For the plugin: to the plugin developer; For the birkon: Amudei Shesh Institute.",
    "⬇ הורדת ברכת המזון כקובץ עצמאי": "⬇ Download Birkat HaMazon as a standalone file",
    "קובץ HTML אחד, נפתח בכל דפדפן — גם במחשב בלי אוצריא": "One HTML file, opens in any browser — even on a computer without Otzaria",
    "תוספים קשורים:": "Related plugins:",
    "סידורון ↗": "Siduron ↗",
    "כיוון תפילה ↗": "Prayer Direction ↗",
    "התוסף סידורון": "The Siduron plugin",
    "התוסף כיוון תפילה — הכיוון לירושלים": "The Prayer Direction plugin — the direction to Jerusalem",
    "סידורון": "Siduron",
    "כיוון תפילה": "Prayer Direction",
    "בחירת ספר פותחת אותו. לכל ספר סימניות והערות משלו.": "Choosing a book opens it. Each book has its own bookmarks and notes.",
    "ספרים נוספים של המכון יתווספו כאן כשיתקבלו מהמכון.": "More books from the Institute will be added here when they arrive from the Institute.",

    /* ---------- reader toolbar, sidebar, menus ---------- */
    "עמוד הכניסה": "Home page",
    "ברכת המזון היום": "Birkat HaMazon today",
    "ברכה במסך מלא": "Blessing in full screen",
    "מסך מלא": "Full screen",
    "שכחתי להוסיף…": "I forgot to add…",
    "שכחתי": "Forgot",
    "עמוד קודם": "Previous page",
    "עמוד (אפשר להקליד באותיות או בספרות)": "Page (you can type letters or numbers)",
    "עמוד הבא": "Next page",
    "חיפוש בספר (Ctrl+F)": "Search in the book (Ctrl+F)",
    "סימניה לעמוד זה": "Bookmark this page",
    "הוספת הערה לעמוד זה": "Add a note to this page",
    "שני עמודים זה מול זה, עם דפדוף": "Two pages facing each other, with page flipping",
    "אופן התצוגה": "Display options",
    "הדפסה / שמירה כ-PDF": "Print / save as PDF",
    "פתיחה בצופה PDF (התוסף ״צופה PDF+OCR״), בעמוד הנוכחי": "Open in the PDF viewer (the “PDF+OCR Viewer” plugin), at the current page",
    "העתקת מראה מקום לעמוד זה": "Copy the reference for this page",
    "מקוצר": "Short",
    "מורחב": "Full",
    "סימניות": "Bookmarks",
    "חיפוש": "Search",
    "סגור": "Close",
    "חיפוש בספר…": "Search in the book…",
    "אופן הקריאה": "Reading mode",
    "גלילה רציפה (אנכית)": "Continuous scrolling (vertical)",
    "דף אחר דף (דפדוף)": "Page by page (flipping)",
    "שני עמודים זה מול זה": "Two pages facing each other",
    "גודל": "Size",
    "הקטנה": "Zoom out",
    "הגדלה": "Zoom in",
    "התאמה לרוחב": "Fit to width",
    "עמוד שלם במסך": "Whole page on screen",
    "תצוגה": "View",
    "מצב לילה": "Night mode",
    "מצב יום": "Day mode",
    "הספר מוטה בפרספקטיבה, כמו ספר פתוח על שולחן": "The book is tilted in perspective, like an open book on a table",
    "ספר מוטה": "Tilted book",
    "שכחתי בברכת המזון…": "I forgot in Birkat HaMazon…",
    "רצה והחליצנו / יעלה ויבוא — הדינים והברכות": "Retzei VeHachalitzeinu / Yaaleh VeYavo — the rules and blessings",
    "על הניסים — הרחמן לשוכח": "Al HaNissim — Harachaman for one who forgot",
    "שכח גם רצה וגם יעלה ויבוא": "Forgot both Retzei and Yaaleh VeYavo",
    "יציאה ממסך מלא (Esc)": "Exit full screen (Esc)",
    "חיפוש בספריית אוצריא": "Search in the Otzaria library",
    "העתקה עם מראה מקום": "Copy with reference",
    "חזרה לתצוגה הקודמת": "Back to the previous view",
    "עמוד קודם (לחיצה בצד ימין)": "Previous page (click on the right side)",
    "עמוד הבא (לחיצה בצד שמאל)": "Next page (click on the left side)",
    "לדפדוף: לחיצה על החץ בצד ימין או שמאל של הדף, או מקשי החיצים": "To turn pages: click the arrow on the right or left side of the page, or use the arrow keys",
    "הסרת הסימניה": "Remove bookmark",
    "ההערה שלי לעמוד זה": "My note for this page",
    "הסימניה הוסרה": "The bookmark was removed",
    "הערות שלי": "My notes",
    "אין עדיין סימניות או הערות.": "No bookmarks or notes yet.",
    "סמל הסימניה וסמל ההערה בסרגל — לעמוד הנוכחי.": "The bookmark icon and the note icon in the bar are for the current page.",
    "הקלידו מילה או ביטוי — החיפוש מתעלם מניקוד ומרווחים.": "Type a word or phrase — search ignores vowel marks and spaces.",
    "לא נמצא": "Not found",
    "לא נמצאו תוצאות.": "No results found.",
    "בקובץ הזה אין תוכן עניינים מובנה. אפשר לחפש בו (לשונית \"חיפוש\") ולהוסיף סימניות.": "This file has no built-in table of contents. You can search it (the “Search” tab) and add bookmarks.",

    /* ---------- common buttons and labels ---------- */
    "סגירה": "Close",
    "ביטול": "Cancel",
    "אישור": "OK",
    "שמירה": "Save",
    "מחיקה": "Delete",
    "עריכה": "Edit",
    "העתקה": "Copy",
    "שליחה": "Send",
    "הכנה": "Prepare",
    "הדפסה": "Print",
    "שמירה כ-PDF": "Save as PDF",
    "פתיחה בתוכנת הדואר": "Open in mail app",
    "העתקת קישור": "Copy link",
    "עמוד": "Page",
    "עמ'": "p.",
    "מתוך": "of",
    "הועתק": "Copied",
    "ההעתקה לא הצליחה": "Copy failed",
    "בקרוב": "soon",
    "מהדורה": "Edition",
    "הערה שלי": "My note",
    "שם (רשות)": "Name (optional)",
    "מייל לחזרה (רשות)": "Email for reply (optional)",
    "ההודעה": "Message",
    "נא לכתוב הודעה": "Write a message",
    "תיקון": "Correction",
    "הערה": "Comment",
    "הוספה": "Addition",
    "שאלה": "Question",
    "אחר": "Other",
    "פנייה": "Inquiry",

    /* ---------- book metadata, table of contents, quick buttons ---------- */
    "שער הספר": "Book title page",
    "תוכן השיח ומראי מקומות": "Table of contents and references",
    "הסכמות ומכתבי ברכה": "Approvals and letters of blessing",
    "בשערי השיח": "In the gates of speech",
    "\"רינת שיח\" — סדר בהמ\"ז ללא הערות": "“Rinat Siach” — Birkat HaMazon order without notes",
    "\"שיח רינה\" — סדר בהמ\"ז עם הערות": "“Siach Rina” — Birkat HaMazon order with notes",
    "מילואים — עם הערות רבותינו שליט\"א": "Appendices — with the notes of our rabbis, shlita",
    "\"יורוך מוריך\" — תשובות בענייני בהמ\"ז": "“Yorucha Morecha” — responsa on Birkat HaMazon",
    "מהדורה ופרטי הוצאה": "Edition and publication details",
    "לזכרון עולם": "For an eternal memory",
    "ליקוט מקוצר בענין כוונת האמן": "Short collection on the intention of the Amen",
    "פיוט 'יום ליבשה' לסעודת מילה": "The piyyut “Yom Livasha” for a brit milah meal",
    "דברי תורה ללמוד בעת הסעודה": "Words of Torah to study during the meal",
    "על נהרות בבל": "By the rivers of Babylon",
    "שיר המעלות": "Shir HaMa'alot",
    "מדיני ברכת המזון": "Laws of Birkat HaMazon",
    "סדר הזימון וברכת המזון": "The Zimmun and Birkat HaMazon order",
    "תוכן הסדר": "Contents of the order",
    "סדר הזימון (הרגיל)": "The Zimmun order (regular)",
    "סדר הזימון לסעודת מילה": "The Zimmun order for a brit milah meal",
    "סדר הזימון לשבעת ימי המשתה": "The Zimmun order for the seven days of celebration",
    "הקדמה לברכת המזון": "Introduction to Birkat HaMazon",
    "ברכת 'הזן'": "The “Hazan” blessing",
    "ברכת 'הארץ'": "The “HaAretz” blessing",
    "ברכת 'בונה ירושלים'": "The “Bonei Yerushalayim” blessing",
    "דינים וברכות לשוכח 'רצה' או 'יעלה ויבוא'": "Rules and blessings for one who forgot “Retzei” or “Yaaleh VeYavo”",
    "ברכת 'הטוב והמטיב'": "The “HaTov VeHaMeitiv” blessing",
    "ברכת האורח ע\"פ נוסח הגמרא": "The guest's blessing according to the Talmud text",
    "הרחמן": "Harachaman",
    "הרחמן לאורח": "Harachaman for the guest",
    "הרחמן לברית מילה": "Harachaman for brit milah",
    "הרחמן לשבתות ומועדים": "Harachaman for Shabbatot and festivals",
    "הרחמן לשוכח 'על הניסים'": "Harachaman for one who forgot “Al HaNissim”",
    "הרחמן הוא יזכנו": "Harachaman Hu Yezakkeinu",
    "פסוקי דרחמי": "Verses of mercy",
    "ברכת אירוסין": "Betrothal blessing",
    "ברכות נישואין": "Wedding blessings",
    "נחמנו": "Nachameinu",
    "ברכת 'מעין שלש'": "The “Me'ein Shalosh” blessing",
    "ברכת 'בורא נפשות רבות'": "The “Borei Nefashot Rabot” blessing",
    "א. ביאור וגירסת הפיוט \"דוי הסר\"": "A. Explanation and text of the piyyut “Davei Hasser”",
    "ב. ברכת האורח": "B. The guest's blessing",
    "ג. הרחמן הוא יקים לנו את סוכת דוד הנופלת": "C. Harachaman Hu Yakim Lanu Et Sukkat David HaNofalet",
    "ד. מגדיל ומגדול": "D. Magdil and Magdol",
    "ה. חתימת ברכות מודים דרבנן ובורא נפשות רבות": "E. The ending of Modim DeRabbanan and Borei Nefashot Rabot",
    "שאלה א: זמני אמירת \"שיר המעלות\"": "Question 1: Times for saying “Shir HaMa'alot”",
    "שאלה ב: אשר יצר וברכת המזון — מה קודם": "Question 2: Asher Yatzar and Birkat HaMazon — which first",
    "שאלה ג: עניית זימון בעשרה כשרק שתה": "Question 3: Answering Zimmun with ten when one only drank",
    "שאלה ד: כיסוי הסכין בברכת המזון": "Question 4: Covering the knife during Birkat HaMazon",
    "שאלה ה: קדימה ב\"הרחמן הוא יברך\"": "Question 5: Priority in “Harachaman Hu Yevarech”",
    "עם הערות": "With notes",
    "מעין שלש": "Me'ein Shalosh",
    "בורא נפשות": "Borei Nefashot",
    "בורא נפשות רבות": "Borei Nefashot Rabot",
    "הסדר הנקי, ללא הערות": "The clean order, without notes",
    "הסדר עם הלכות והערות": "The order with laws and notes",
    "ברכה מעין שלש": "Me'ein Shalosh blessing",

    /* ---------- today, special meals, forgot ---------- */
    "היום מוסיפים בברכת המזון": "Today we add in Birkat HaMazon",
    "יום רגיל — בלי תוספות": "Ordinary day — no additions",
    "כבר אחרי צאת הכוכבים (התאריך של מחר)": "Already after nightfall (tomorrow's date)",
    "חוץ לארץ": "Outside Israel",
    "לסדר ברכת המזון": "To the Birkat HaMazon order",
    "על הניסים": "Al HaNissim",
    "רצה": "Retzei",
    "רצה והחליצנו": "Retzei VeHachalitzeinu",
    "יעלה ויבוא": "Yaaleh VeYavo",
    "רצה ויעלה ויבוא": "Retzei and Yaaleh VeYavo",
    "ללא הערות": "Without notes",
    "בסדר": "In the order",
    "הרחמן לשבת ומועדים": "Harachaman for Shabbat and festivals",
    "סעודה מיוחדת": "Special meal",
    "זימון לסעודת ברית מילה": "Zimmun for a brit milah meal",
    "זימון לשבע ברכות": "Zimmun for Sheva Berachot",
    "ברכת האורח": "Guest's blessing",
    "שכחתי…": "I forgot…",
    "שכחתי רצה / יעלה ויבוא": "I forgot Retzei / Yaaleh VeYavo",
    "הדינים והברכות": "The rules and blessings",
    "שכחתי על הניסים": "I forgot Al HaNissim",
    "הרחמן לשוכח": "Harachaman for one who forgot",
    "התאריך מחושב לפי לוח המחשב. הדינים מפורטים בספר; בכל ספק — שאלו רב.": "The date is calculated from the computer's calendar. The rules are detailed in the book; in any doubt — ask a rabbi.",
    "אל תתריעו לי שוב בפתיחה (אפשר להחזיר בהגדרות)": "Do not alert me again on open (you can restore it in settings)",
    "שבת": "Shabbat",
    "ראש השנה": "Rosh Hashanah",
    "סוכות": "Sukkot",
    "חול המועד סוכות": "Chol HaMoed Sukkot",
    "שמיני עצרת": "Shemini Atzeret",
    "שמיני עצרת – שמחת תורה": "Shemini Atzeret – Simchat Torah",
    "שמחת תורה": "Simchat Torah",
    "פסח": "Pesach",
    "חול המועד פסח": "Chol HaMoed Pesach",
    "שביעי של פסח": "Seventh day of Pesach",
    "שבועות": "Shavuot",
    "ראש חודש": "Rosh Chodesh",
    "פורים (בערים שאינן מוקפות חומה)": "Purim (in unwalled cities)",
    "שושן פורים (בירושלים)": "Shushan Purim (in Jerusalem)",
    "פורים קטן": "Purim Katan",
    "יום הכיפורים": "Yom Kippur",

    /* ---------- Hebrew months ---------- */
    "תשרי": "Tishrei",
    "חשון": "Cheshvan",
    "חשוון": "Cheshvan",
    "מרחשון": "Marcheshvan",
    "כסלו": "Kislev",
    "טבת": "Tevet",
    "שבט": "Shevat",
    "אדר": "Adar",
    "אדר א׳": "Adar I",
    "אדר א'": "Adar I",
    "אדר ב׳": "Adar II",
    "אדר ב'": "Adar II",
    "ניסן": "Nisan",
    "אייר": "Iyar",
    "סיון": "Sivan",
    "סיוון": "Sivan",
    "תמוז": "Tammuz",
    "אב": "Av",
    "אלול": "Elul",

    /* ---------- settings dialog ---------- */
    "הגדרות": "Settings",
    "יצירת קשר עם המכון": "Contact the Institute",
    "אודות התוסף": "About the plugin",
    "מראה": "Appearance",
    "כמו באוצריא": "Like in Otzaria",
    "רגיל (בהיר)": "Regular (light)",
    "בהיר תמיד": "Always light",
    "כהה תמיד": "Always dark",
    "גם דפי הספר בצבעים הפוכים (מצב לילה)": "Also show book pages in inverted colors (night mode)",
    "שמות הקודש בדף": "Holy names on the page",
    "לפי הגדרות אוצריא": "According to Otzaria settings",
    "ככתבם (כמו במקור)": "As written (like the source)",
    "הספר מוצג כ-PDF מקורי, ולכן השם מוסתר במסכה על הדף (מיקום מקורב). חל גם בהדפסה.": "The book is shown as the original PDF, so the Name is hidden with a mask on the page (approximate position). This also applies to printing.",
    "הספר מוצג כקובץ ה-PDF המקורי, בלי שום שינוי. החיפוש נעשה על שכבת טקסט נפרדת שהופקה מהקובץ.": "The book is shown as the original PDF file, without any change. Search uses a separate text layer extracted from the file.",
    "הברכונים שלי": "My birkons",
    "תוכן העניינים, \"ברכת המזון היום\", \"שכחתי\" והכפתורים המהירים מותאמים למהדורה המובנית. בכל מהדורה אחרת יש חיפוש, סימניות, הערות והסתרת שמות, ולכל מהדורה עמוד וסימניות משלה.": "The table of contents, “Birkat HaMazon today”, “Forgot” and the quick buttons are adapted to the built-in edition. Every other edition has search, bookmarks, notes and name masking, and each edition has its own page and bookmarks.",
    "ברכון אישי": "Personal birkon",
    "אפשר להוסיף כל ברכון בקובץ PDF (למשל של המשפחה או של המוסד). הקובץ נשמר במחשב הזה בלבד ולא נשלח לשום מקום.": "You can add any birkon as a PDF file (for example, of the family or the institution). The file is kept only on this computer and is not sent anywhere.",
    "הוספת ברכון (PDF)…": "Add a birkon (PDF)…",
    "בפתיחת התוסף": "When opening the plugin",
    "מסך הפתיחה": "Welcome screen",
    "המקום שבו הפסקתי": "Where I stopped",
    "תמיד בעמוד מסוים": "Always at a specific page",
    "עמוד:": "Page:",
    "התראה בפתיחה כשיש תוספות בברכת המזון (ראש חודש, חנוכה, מועדים ועוד)": "Alert on open when there are additions in Birkat HaMazon (Rosh Chodesh, Chanukah, festivals and more)",
    "מסך הפתיחה נכנס לבד לספר אחרי 4 שניות": "The welcome screen enters the book by itself after 4 seconds",
    "הצעה לשלוח דיווח קריסה באישורי": "Offer to send a crash report with my approval",
    "הברכון נמחק": "The birkon was deleted",
    "עמוד לא קיים": "Page does not exist",
    "ההגדרה תחול על כל הדפים": "The setting will apply to all pages",
    "✓ תואם למקור": "✓ Matches the source",
    "✗ לא תואם": "✗ Does not match",
    "פתיחה ישר לספר": "Open directly to the book",
    "יש לבחור קובץ PDF": "Choose a PDF file",
    "לא ניתן לשמור את הקובץ במחשב הזה": "Cannot save the file on this computer",
    "לא ניתן לפתוח את הקובץ": "Cannot open the file",
    "הברכון האישי לא נמצא": "The personal birkon was not found",
    "המהדורה לא זמינה": "The edition is not available",
    "לא ניתן היה לפתוח את הספר. נסו לסגור ולפתוח את התוסף.": "Could not open the book. Try closing and opening the plugin again.",
    "לא ניתן לפתוח חיפוש באוצריא": "Cannot open search in Otzaria",

    /* ---------- contact dialog ---------- */
    "המכון ישמח לקבל תיקונים, הערות והוספות.": "The Institute will be glad to receive corrections, comments and additions.",
    "פניות על התוסף עצמו": "Reports about the plugin itself",
    " (תקלות, כפתורים, תצוגה) — ": " (problems, buttons, display) — ",
    "רק דרך עמוד התוסף בחנות התוספים של אוצריא": "only through the plugin page in the Otzaria plugin store",
    ", ולא בטופס הזה ולא במייל של המכון: ": ", and not in this form or in the Institute's email: ",
    "לשליחת דיווח בעמוד התוסף ↗": "Send a report on the plugin page ↗",
    " (גוללים ל״דיווח״).": " (scroll to “Report”).",
    " (גוללים ל״דיווח״). אפשר גם מתוך אוצריא: ״שליחת דיווח למפתח״.": " (scroll to “Report”). You can also do it from inside Otzaria: “Send a report to the developer”.",
    "שליחת הודעה למכון": "Send a message to the Institute",
    "ההודעה נשלחה למכון. תודה!": "The message was sent to the Institute. Thank you!",
    "השליחה לא הצליחה — ההודעה הועתקה; אפשר לשלוח אותה במייל": "Sending failed — the message was copied; you can send it by email",
    "ההודעה נפתחה בתוכנת הדואר": "The message opened in the mail app",

    /* ---------- about dialog ---------- */
    "התוסף": "The plugin",
    "על הקובץ": "About the file",
    "טביעת האצבע (SHA-256) של הקובץ שבתוסף:": "The file fingerprint (SHA-256) in the plugin:",
    "טביעת האצבע (SHA-256) של הקובץ:": "The file fingerprint (SHA-256):",
    "מה חדש — יומן השינויים": "What's new — changelog",
    "הורדה ועדכונים": "Download and updates",
    "קובץ עצמאי": "Standalone file",
    " — נפתח בכל דפדפן, בלי אוצריא: ": " — opens in any browser, without Otzaria: ",
    "הורדה ישירה של הגרסה העדכנית ביותר": "Direct download of the latest version",
    "(הקישור קבוע ותמיד מוריד את האחרונה)": "(The link is fixed and always downloads the latest)",
    "עדכונים": "Updates",
    "בדיקת עדכונים": "Check for updates",
    "בודק…": "Checking…",
    "תמיד אפשר להוריד את העדכנית: ": "You can always download the latest: ",
    "הורדה ישירה": "Direct download",
    "חנות התוספים של אוצריא": "Otzaria plugin store",
    "חנות התוספים": "Plugin store",
    "גרסה חדשה יוצאת מיד ": "A new version is released at once ",
    "בגיטהאב": "on GitHub",
    ". כדי לא להכביד, לחנות היא עולה אוטומטית פעמיים בשבוע, ורק אם היה עדכון.": ". To avoid overloading, it goes to the store automatically twice a week, and only if there was an update.",
    "פניות ודיווחים": "Reports and feedback",
    "פניות על התוסף נשלחות רק דרך עמוד התוסף בחנות התוספים של אוצריא:": "Reports about the plugin are sent only through the plugin page in the Otzaria plugin store:",
    "לשליחת דיווח ↗": "Send a report ↗",
    "פניות על ": "Reports about ",
    "התוסף והממשק בלבד": "the plugin and the interface only",
    " (כפתורים, תצוגה, דפדוף, תקלות) — ": " (buttons, display, page flipping, problems) — ",
    " (כפתורים, תצוגה, דפדוף, תקלות) — דרך ": " (buttons, display, page flipping, problems) — through ",
    "דיווח באוצריא": "Report in Otzaria",
    " (שליחת דיווח למפתח) או בדף התוסף בחנות התוספים.": " (send a report to the developer) or on the plugin page in the plugin store.",
    "על ": "About ",
    "נוסח הברכון": "the text of the birkon",
    " עצמו התוסף אינו מקבל פניות — הספר מוצג כפי שיצא מאת המכון, בלי שינוי. שאלות על הנוסח — למכון, בכפתור \"שליחת הודעה למכון\".": " itself, the plugin does not accept reports — the book is shown as it came from the Institute, without change. Questions about the text — to the Institute, with the “Send a message to the Institute” button.",
    "הקורא מבוסס על PDF.js (Mozilla, רישיון Apache 2.0).": "The reader is based on PDF.js (Mozilla, Apache 2.0 license).",
    "יש גרסה חדשה: ": "A new version is available: ",
    " (אם הקישור עוד לא מוכן — ": " (if the link is not ready yet — ",
    "הקישור הקבוע": "the fixed link",
    "לא הצלחתי לבדוק (אין חיבור?). אפשר להוריד ישירות: ": "I could not check (no connection?). You can download directly: ",
    "הגרסה העדכנית": "The latest version",
    "הקישור להורדה הועתק — הדביקו אותו בדפדפן": "The download link was copied — paste it in the browser",
    "להורדת התוסף \"ברכת המזון – שיח רינה\" וקבלת הספר המלא:": "To download the “Birkat HaMazon – Siach Rina” plugin and get the full book:",
    "יצירת קשר עם המכון: טלפון ": "Contact the Institute: phone ",
    " · דוא\"ל ": " · email ",
    " · קוד המקור: ": " · Source code: ",
    "להורדת התוסף:": "To download the plugin:",

    /* ---------- print dialog ---------- */
    "הפרק הנוכחי": "Current chapter",
    "סדר ברכת המזון בלבד (עמ' כד–לב)": "Birkat HaMazon order only (pp. 24–32)",
    "טווח: מעמוד ": "Range: from page ",
    " עד ": " to ",
    "טווח עמודים לא תקין": "Invalid page range",
    "כל הספר": "The whole book",
    "עמודים": "pages",

    /* ---------- notes, selection, full screen, nav ---------- */
    "כתבו כאן הערה, חידוש או תזכורת…": "Write a note, a chiddush or a reminder here…",
    "ההערה נמחקה": "The note was deleted",
    "ההערה נשמרה": "The note was saved",
    "התוסף ייפתח בעמוד ": "The plugin will open at page ",
    "פותח בצופה PDF…": "Opening in the PDF viewer…",
    "צופה PDF+OCR": "PDF+OCR Viewer",
    "צופה PDF מותקן אבל כבוי — אפשר להפעיל אותו בפאנל התוספים": "The PDF viewer is installed but turned off — you can turn it on in the plugins panel",
    "ברכת המזון – אירעה שגיאה": "Birkat HaMazon – an error occurred",
    "לשלוח למפתחת דיווח קריסה (הודעת השגיאה והגרסה, בלי מידע אישי)? אפשר לכבות הצעה זו בהגדרות.": "Send a crash report to the developer (the error message and version, without personal information)? You can turn off this offer in settings.",
    "אפשר להתקין אותו מחנות התוספים של אוצריא. לפתוח את דף התוסף בחנות?": "You can install it from the Otzaria plugin store. Open the plugin page in the store?",
    "שיח רינה — פנייה": "Siach Rina — inquiry",
    "מוסיפים בברכת המזון: ": "In Birkat HaMazon we add: ",

    /* ---------- hb-final (what's new, buttons in Otzaria) ---------- */
    "מה חדש": "What's new",
    "הבנתי": "Got it",
    "כפתורים באוצריא": "Buttons in Otzaria",
    "כפתורים באוצריא…": "Buttons in Otzaria…",
    "קוד המקור": "Source code",
    "בקשת הצטרפות": "Request to join",
    "הפיתוח מושהה.": "Development is paused.",
    "מחכים למי שרוצה להמשיך בפיתוח": "Waiting for someone who wants to continue development",
    "חדש: בוחרים אילו כפתורים יופיעו.": "New: choose which buttons appear.",
    " אפשר לאשר את ההרשאות ולהשאיר רק חלק מהכפתורים שהתוסף מוסיף לאוצריא — בהגדרות התוסף ← „כפתורים באוצריא“.": " You can approve the permissions and keep only some of the buttons the plugin adds to Otzaria — in the plugin settings ← “Buttons in Otzaria”.",
    "אין פירוט נוסף.": "No more details.",
    "התוסף לא מוסיף כפתורים מחוץ לדף שלו.": "The plugin does not add buttons outside its own page.",
    "מתג דלוק — הכפתור מוצג באוצריא. כיבוי מסתיר אותו מיד; ההרשאות נשארות כמו שהן.": "Switch on — the button is shown in Otzaria. Turning it off hides it at once; the permissions stay as they are.",
    "אפשר לאשר את ההרשאות ולבחור רק חלק מהכפתורים. מתג דלוק — הכפתור מוצג; כיבוי מסתיר אותו מיד.": "You can approve the permissions and choose only some of the buttons. Switch on — the button is shown; turning it off hides it at once.",
    "לא ניתנים להסתרה כאן: כפתורים בשדות החיפוש": "Cannot be hidden here: buttons in the search fields",
    "חפש גם בברכת המזון \"שיח רינה\"": "Also search in Birkat HaMazon “Siach Rina”",
    "חלון החיפוש": "Search dialog",
    /* prefixes joined to text the user typed (kept as is) */
    "שם:": "Name:",
    "מייל לחזרה:": "Email for reply:",
    "נפתח:": "Opened:"
  };

  var PATTERNS = [
    /* newline-separated text (email body) */
    [/^([\s\S]+)\n([\s\S]+)$/, function (m, a, b) { return t(a) + '\n' + t(b); }],
    /* composed labels separated by a middle dot */
    [/^(.+?) · (.+)$/, function (m, a, b) { return t(a) + ' · ' + t(b); }],
    /* Hebrew date: "29 בכסלו" */
    [/^(\d+) ב([\u05D0-\u05EA\u05F3\u05F4'"]+)$/, function (m, d, mo) { return d + ' ' + t(mo); }],
    /* the same date drawn with Hebrew numerals, before a live switch to English */
    [/^([א-ל]{1,2}) ב((?:תשרי|חשון|חשוון|כסלו|טבת|שבט|אדר(?: [אב]['׳]?)?|ניסן|אייר|סיון|סיוון|תמוז|אב|אלול))$/, function (m, d, mo) { return num(d) + ' ' + t(mo); }],
    /* page reference */
    [/^עמ' (.+)$/, function (m, x) { var n = num(x); return 'p. ' + n; }],
    [/^מתוך (.+)$/, function (m, x) { return 'of ' + num(x); }],
    [/^המשך מעמוד (.+)$/, function (m, x) { return 'Continue from page ' + num(x); }],
    [/^נוספה סימניה לעמוד (.+)$/, function (m, x) { return 'A bookmark was added to page ' + num(x); }],
    [/^הערה לעמוד (.+)$/, function (m, x) { return 'Note for page ' + num(x); }],
    [/^העמוד הנוכחי \((.+)\)$/, function (m, x) { return 'Current page (' + num(x) + ')'; }],
    [/^שני העמודים המוצגים \((.+)\)$/, function (m, x) { return 'The two displayed pages (' + num(x) + ')'; }],
    [/^התוסף ייפתח בעמוד (.+)$/, function (m, x) { return 'The plugin will open at page ' + num(x); }],
    [/^חנוכה – נר (\d+)$/, 'Chanukah – candle $1'],
    [/^(\d+) מופעים ב-(\d+) עמודים$/, '$1 matches on $2 pages'],
    [/^מוסיפים בברכת המזון: (.+)$/, function (m, x) { return 'In Birkat HaMazon we add: ' + t(x); }],
    [/^(.+) — מוסיפים בברכת המזון: (.+)$/, function (m, a, b) { return t(a) + ' — In Birkat HaMazon we add: ' + t(b); }],
    [/^גרסה ([\d.]+)$/, 'Version $1'],
    [/^גרסה ([\d.]+)\.\s+([\s\S]+)$/, function (m, v, rest) { return 'Version ' + v + '. ' + t(rest + '.').replace(/\.$/, ''); }],
    [/^גרסה (.+)$/, function (m, x) { return 'Version ' + x; }],
    [/^גרסת הקובץ: ([\d.]+)$/, 'File version: $1'],
    [/^יש לכם את הגרסה העדכנית \((.+)\)$/, 'You have the latest version ($1)'],
    [/^מה חדש ב(.+) ([\d.]+)$/, function (m, x, v) { return "What's new in " + t(x) + ' ' + v; }],
    [/^תוסף (.+)$/, 'plugin $1'],
    [/^התוסף (.+) מותקן אבל כבוי — אפשר להפעיל אותו בפאנל התוספים$/, function (m, x) { return 'The ' + t(x) + ' plugin is installed but turned off — you can turn it on in the plugins panel'; }],
    [/^התוסף ״(.+)״ אינו מותקן$/, function (m, x) { return 'The “' + t(x) + '” plugin is not installed'; }],
    [/^דף התוסף: (.+)$/, 'Plugin page: $1'],
    [/^נפתח: (.+)$/, function (m, x) { return 'Opened: ' + t(x); }],
    [/^לא נמצא (.+)$/, 'Not found: $1'],
    [/^אפשר לייצא עד (\d+) עמודים בכל פעם$/, 'You can export up to $1 pages at a time'],
    [/^אפשר לייצא עד (\d+) עמודים בכל פעם\. את הספר המלא אפשר להוריד מחנות התוספים של אוצריא$/, 'You can export up to $1 pages at a time. The full book can be downloaded from the Otzaria plugin store'],
    [/^אפשר להדפיס או לשמור עד (\d+) עמודים בכל פעם\. בתחילת המסמך יופיעו קישור לחנות התוספים, סמל המכון ופרטי יצירת קשר$/, 'You can print or save up to $1 pages at a time. At the start of the document there will be a link to the plugin store, the Institute logo and contact details'],
    [/^הוכנו (\d+) עמודים ראשונים בלבד \(מגבלת ייצוא\)$/, 'Only the first $1 pages were prepared (export limit)'],
    [/^מכין עמוד (\d+) \((\d+)\/(\d+)\)$/, 'Preparing page $1 ($2/$3)'],
    [/^מוכן: (\d+) עמודים\. בחרו פעולה$/, 'Ready: $1 pages. Choose an action'],
    [/^סוג: (.+)$/, function (m, x) { return 'Type: ' + t(x); }],
    [/^מקום בספר: (.+)$/, function (m, x) { return 'Place in book: ' + t(x); }],
    [/^שם: (.+)$/, 'Name: $1'],
    [/^מייל לחזרה: (.+)$/, 'Email for reply: $1'],
    [/^נשלח מתוסף "שיח רינה" ([\d.]+) לאוצריא$/, 'Sent from the “Siach Rina” plugin $1 for Otzaria'],
    [/^שיח רינה — (.+) \(עמ' (.+)\)$/, function (m, x, p) { return 'Siach Rina — ' + t(x) + ' (p. ' + num(p) + ')'; }],
    [/^שיח רינה — (.+)$/, function (m, x) { return 'Siach Rina — ' + t(x); }],
    [/^(.+) \(עמ' (.+)\)$/, function (m, a, p) { return t(a) + ' (p. ' + num(p) + ')'; }],
    [/^לצרף את מראה המקום: (.+)$/, function (m, x) { return 'Attach the reference: ' + t(x); }],
    [/^(.+), ([^,]+), עמ' (.+)$/, function (m, a, b, p) { return t(a) + ', ' + t(b) + ', p. ' + num(p); }],
    [/^(.+), עמ' (.+)$/, function (m, a, p) { return t(a) + ', p. ' + num(p); }],
    /* composed labels separated by an em dash */
    [/^(.+?) — (.+)$/, function (m, a, b) { return t(a) + ' — ' + t(b); }]
  ];

  function gemVal(s) {
    s = String(s || '').replace(/[\u05F3\u05F4"']/g, '');
    if (/^\d+$/.test(s)) return +s;
    var map = { 'א': 1, 'ב': 2, 'ג': 3, 'ד': 4, 'ה': 5, 'ו': 6, 'ז': 7, 'ח': 8, 'ט': 9, 'י': 10, 'כ': 20, 'ך': 20, 'ל': 30, 'מ': 40, 'ם': 40, 'נ': 50, 'ן': 50, 'ס': 60, 'ע': 70, 'פ': 80, 'ף': 80, 'צ': 90, 'ץ': 90, 'ק': 100, 'ר': 200, 'ש': 300, 'ת': 400 };
    var v = 0;
    for (var i = 0; i < s.length; i++) { var c = s.charAt(i); if (!map[c]) return null; v += map[c]; }
    return v || null;
  }
  function num(s) {
    s = String(s == null ? '' : s).trim();
    if (/^\d+$/.test(s)) return s;
    var v = gemVal(s);
    return v ? String(v) : s;
  }

  var CHOICE = 'auto', LANG = 'he', BOOT = null, observer = null;

  function readChoice() {
    try { var v = localStorage.getItem(KEY); if (CHOICES.indexOf(v) >= 0) return v; } catch (e) {}
    return 'auto';
  }
  function norm(v) { return /^en/i.test(String(v || '')) ? 'en' : 'he'; }

  /* lookup that tolerates leading/trailing whitespace in the source or the dictionary key */
  var NORM = {};
  Object.keys(DICT).forEach(function (k) {
    var nk = k.replace(/^\s+|\s+$/g, '');
    if (nk && !Object.prototype.hasOwnProperty.call(NORM, nk)) NORM[nk] = DICT[k];
  });
  function findKey(key) {
    var lead = (key.match(/^\s+/) || [''])[0];
    var tail = (key.match(/\s+$/) || [''])[0];
    var core = key.slice(lead.length, key.length - tail.length);
    if (Object.prototype.hasOwnProperty.call(DICT, core)) return lead + DICT[core] + tail;
    if (Object.prototype.hasOwnProperty.call(NORM, core)) return lead + NORM[core] + tail;
    var k2 = core.replace(/^[.:·…,—–-]+\s*/, '');
    if (k2 && Object.prototype.hasOwnProperty.call(DICT, k2)) return lead + DICT[k2] + tail;
    if (k2 && Object.prototype.hasOwnProperty.call(NORM, k2)) return lead + NORM[k2] + tail;
    return null;
  }

  function t(s) {
    if (LANG !== 'en' || s == null) return s;
    var str = String(s), key = str.trim();
    if (!key || !/[\u0590-\u05FF]/.test(key)) return s;
    var hit = findKey(key);
    if (hit != null) return str.replace(key, function () { return hit; });
    var lead = (key.match(/^[\s.:·…,—–-]+/) || [''])[0];
    var k2 = key.slice(lead.length);
    var tail = (k2.match(/[\s.:·…,]+$/) || [''])[0];
    var core = k2.slice(0, k2.length - tail.length).trim();
    if (!core) return s;
    for (var i = 0; i < PATTERNS.length; i++) {
      var p = PATTERNS[i], m = core.match(p[0]);
      if (!m) continue;
      var out = typeof p[1] === 'function' ? p[1].apply(null, m) : core.replace(p[0], p[1]);
      if (out && out !== core) return str.replace(key, function () { return lead + out + tail; });
    }
    return s;
  }

  var ATTRS = ['title', 'placeholder', 'aria-label', 'alt', 'label'];
  /* .nb: its tooltip is the user's note; #sEd optgroup / #sPers: names of the user's own birkon files */
  var NOATTR = '[data-i18n-skip],.tl,.nt,.nb,.hit span,.ft-ex,#sEd optgroup option,#sPers b';
  var SKIP = NOATTR + ',script,style,textarea';
  var GEM = /^[\u05D0-\u05EA]{1,3}[׳״][\u05D0-\u05EA]?$/;

  function textNode(n) {
    var val = n.nodeValue, pe = n.parentElement;
    if (!pe || !val || !val.trim() || pe.closest(SKIP)) return;
    var g = val.trim();
    if (!/[\u05D0-\u05EA]/.test(g)) return;
    /* an option without a value attribute uses its text as the value: keep the Hebrew value */
    if (pe.tagName === 'OPTION' && !pe.hasAttribute('value')) pe.setAttribute('value', pe.value);
    var out;
    /* page numbers already drawn as Hebrew letters (no geresh) */
    if (pe.closest('.pnum,.pn') && (GEM.test(g) || /^[א-ת]{1,4}$/.test(g))) out = val.replace(g, String(num(g)));
    else out = t(val);
    if (out !== val) n.nodeValue = out;
  }
  function translateRoot(root) {
    if (LANG !== 'en' || !root) return;
    try {
      if (root.nodeType === 3) { textNode(root); return; }
      if (root.nodeType !== 1) return;
      if (root.closest && root.closest(NOATTR)) return;
      ATTRS.forEach(function (a) {
        var v = root.getAttribute && root.getAttribute(a);
        if (v) { var n = t(v); if (n !== v) root.setAttribute(a, n); }
      });
      var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      var n;
      while ((n = walker.nextNode())) {
        if (n.nodeType === 1) {
          if (n.closest(NOATTR)) continue;
          ATTRS.forEach(function (a) {
            var v = n.getAttribute && n.getAttribute(a);
            if (v) { var x = t(v); if (x !== v) n.setAttribute(a, x); }
          });
          continue;
        }
        textNode(n);
      }
    } catch (e) {}
  }

  /* printed/exported credit line in the current language */
  function refreshCredit() {
    try {
      var C = window.HB_CREDIT_CFG, H = window.HB_CREDIT;
      if (!C || !H) return;
      var L1 = t(C.rights || ("© כל הזכויות שמורות — " + C.name + ", תוסף לאוצריא."));
      var L2 = t("להורדת התוסף:") + " " + t("חנות התוספים של אוצריא") + " " + C.store + " · GitHub " + C.github;
      H.line1 = L1; H.line2 = L2;
      H.text = "\n\n————————————\n" + L1 + "\n" + L2 + "\n";
      H.html = '<hr><p style="font-size:0.85em;text-align:center">' + L1 + '<br>' + t("להורדת התוסף:") + ' <a href="' + C.store + '">' + t("חנות התוספים של אוצריא") + '</a> · <a href="' + C.github + '">GitHub</a><br>' + C.store + ' · ' + C.github + '</p>';
      var st = document.getElementById("hb-credit-style");
      if (st) st.textContent = '@media print { body::after { content: "' + (L1 + "  " + L2).replace(/"/g, "'") + '"; display: block; margin-top: 1.5em; padding-top: 0.5em; border-top: 0.06em solid; font-size: 0.8em; text-align: center; } }';
    } catch (e) {}
  }

  /* English mirrors the interface only: the Hebrew book (spread order, side arrows) stays right-to-left */
  function addStyle() {
    var E = 'html[data-ui-lang="en"] ';
    var st = document.createElement('style');
    st.textContent =
      E + '#pages,' + E + '.navz,' + E + '#focusBar{direction:rtl}' +
      E + '.pager #bNext{order:0}' + E + '#pg{order:1}' + E + '#pgOf{order:2}' + E + '.pager #bPrev{order:3}' +
      E + '#printArea .phead,' + E + '.hbf-box,' + E + '.hbf-card{direction:ltr}' +
      /* changelog entries stay in Hebrew: each one keeps its own direction */
      E + '.hbf-b li,' + E + '.whatsnew li{unicode-bidi:plaintext}' +
      E + '.hit span,' + E + '.nt{display:block;unicode-bidi:plaintext}' +
      E + 'textarea,' + E + '#q,' + E + '#cName{unicode-bidi:plaintext}' +
      /* English labels are wider: keep the whole top bar, with the language selector, on screen */
      '@media (max-width:90em){' + E + '#bar .pill span{display:none}}';
    document.head.appendChild(st);
  }

  function applyEnglish() {
    LANG = 'en';
    try {
      document.documentElement.setAttribute('lang', 'en');
      document.documentElement.setAttribute('dir', 'ltr');
      document.documentElement.setAttribute('data-ui-lang', 'en');
      if (document.title) document.title = t(document.title);
      translateRoot(document.body);
      var pg = document.getElementById('pg');
      if (pg && pg.value) pg.value = num(pg.value);
      refreshCredit();
      if (!observer && typeof MutationObserver !== 'undefined') {
        observer = new MutationObserver(function (muts) {
          for (var i = 0; i < muts.length; i++) {
            var m = muts[i];
            if (m.type === 'attributes') {
              var a = m.attributeName;
              if (m.target.closest && m.target.closest(NOATTR)) continue;
              var v = m.target.getAttribute && m.target.getAttribute(a);
              if (v) { var nv = t(v); if (nv !== v) m.target.setAttribute(a, nv); }
            } else if (m.type === 'characterData') translateRoot(m.target);
            else for (var j = 0; j < m.addedNodes.length; j++) translateRoot(m.addedNodes[j]);
          }
        });
        observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
      }
      paintSelect();
    } catch (e) {}
  }

  function applyHebrew() {
    LANG = 'he';
    try {
      document.documentElement.setAttribute('lang', 'he');
      document.documentElement.setAttribute('dir', 'rtl');
      document.documentElement.removeAttribute('data-ui-lang');
      refreshCredit();
      paintSelect();
    } catch (e) {}
  }

  function hostLangSync() {
    if (BOOT) return norm(BOOT);
    if (window.Otzaria) return 'he';
    return norm(navigator.language);
  }

  function detectAndApply() {
    if (CHOICE === 'he') { applyHebrew(); return; }
    if (CHOICE === 'en') { applyEnglish(); return; }
    var haveOtz = !!window.Otzaria;
    applyLanguage(hostLangSync());
    if (!BOOT && haveOtz && window.Otzaria.call) {
      try {
        Promise.resolve(window.Otzaria.call('app.getLocale')).then(function (res) {
          var d = (res && res.data !== undefined) ? res.data : res;
          var l = (d && (d.locale || d.language)) || (typeof d === 'string' ? d : null);
          if (l && CHOICE === 'auto') applyLanguage(norm(l));
        }).catch(function () {});
      } catch (e) {}
    }
  }

  function applyLanguage(code) {
    if (CHOICE !== 'auto' && CHOICE !== code) return;
    if (code === 'en') applyEnglish(); else applyHebrew();
  }

  /* language selector: in the reader top bar and on the welcome card */
  function makeSelect(id) {
    var sel = document.createElement('select');
    if (id) sel.id = id;
    sel.className = 'ui-lang';
    sel.setAttribute('data-i18n-skip', '');
    sel.setAttribute('aria-label', 'שפת ממשק');
    sel.style.cssText = 'font:inherit;font-size:.8em;padding:2px 6px;border-radius:6px;border:1px solid var(--color-outline-variant,#ccc);background:var(--color-surface,#fff);color:var(--color-on-surface,#222);max-width:9.5em';
    ['auto', 'he', 'en'].forEach(function (v) {
      var o = document.createElement('option');
      o.value = v;
      sel.appendChild(o);
    });
    sel.addEventListener('change', function () { setChoice(sel.value); });
    return sel;
  }
  function ensureSelects() {
    var bar = document.querySelector('#bar .row');
    if (bar && !bar.querySelector('.ui-lang')) {
      var s1 = makeSelect('uiLangSelect');
      s1.style.maxWidth = '8.5em';
      bar.appendChild(s1);
    }
    var wInfo = document.getElementById('wInfo');
    var wfoot = wInfo && wInfo.closest ? wInfo.closest('.wfoot') : null;
    if (wfoot && !wfoot.querySelector('.ui-lang')) {
      wfoot.appendChild(document.createTextNode(' · '));
      var s2 = makeSelect('uiLangSelectW');
      s2.style.maxWidth = '100%';
      wfoot.appendChild(s2);
    }
    return document.querySelectorAll('.ui-lang');
  }
  function choiceLabel(v, short) {
    if (window.SR_STANDALONE && v === 'auto') return LANG === 'en' ? 'Auto' : 'אוטומטי';
    if (v === 'auto' && short) return LANG === 'en' ? 'Auto' : 'לפי אוצריא';
    if (v === 'he') return LANG === 'en' ? 'Hebrew' : 'עברית';
    if (v === 'en') return 'English';
    return LANG === 'en' ? 'Follow Otzaria (default)' : 'לפי אוצריא (ברירת מחדל)';
  }
  function paintSelect() {
    var sels = ensureSelects();
    for (var s = 0; s < sels.length; s++) {
      var sel = sels[s], opts = sel.querySelectorAll('option');
      for (var i = 0; i < opts.length; i++) opts[i].textContent = choiceLabel(opts[i].value, sel.id === 'uiLangSelect');
      sel.value = CHOICE;
      sel.setAttribute('aria-label', LANG === 'en' ? 'Interface language' : 'שפת ממשק');
    }
  }

  function setChoice(v) {
    if (CHOICES.indexOf(v) < 0) v = 'auto';
    var wasEn = document.documentElement.getAttribute('data-ui-lang') === 'en';
    CHOICE = v;
    try { localStorage.setItem(KEY, v); } catch (e) {}
    if (v === 'auto' && !wasEn) { detectAndApply(); paintSelect(); return; }
    var target = v === 'auto' ? hostLangSync() : v;
    if (target === 'en') { applyEnglish(); paintSelect(); return; }
    if (wasEn) {
      /* the Hebrew source text is gone from the page: load it again, if the choice was saved */
      try { if (localStorage.getItem(KEY) === v) { location.reload(); return; } } catch (e) {}
    }
    applyHebrew();
  }

  function boot() {
    CHOICE = readChoice();
    addStyle();
    detectAndApply();
    paintSelect();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  try {
    if (window.Otzaria && typeof window.Otzaria.on === 'function') {
      window.Otzaria.on('plugin.boot', function (p) {
        var l = p && p.app && (p.app.language || p.app.locale);
        if (l) { BOOT = l; if (CHOICE === 'auto') applyLanguage(norm(l)); }
      });
    }
  } catch (e) {}

  window.SR_I18N = {
    get choice() { return CHOICE; },
    get lang() { return LANG; },
    setChoice: setChoice,
    t: t,
    repaint: paintSelect
  };
  window.BIRKAT_I18N = window.SR_I18N;
  window.SR_T = t;
  window.AV_T = t;
})();
