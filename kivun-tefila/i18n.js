/* כיוון תפילה — תרגום ממשק לאנגלית ובחירת שפה, כמו בתוספי Hadabadra האחרים.
 * מילון מחרוזות מדויקות + תבניות; תוכן ההלכות, "מה חדש", נוסחי הכותל והקריעה, נוסח התפילה
 * ושמות שמורים על ידי המשתמש נשארים בעברית.
 * בחירת שפה (מפתח kivun-lang): 'auto' (לפי שפת אוצריא) | 'he' | 'en'.
 */
const BASE = Object.assign({
  "כיוון תפילה": "Prayer Direction", "קו טלפוני שמוצא מניינים קרובים בכל אזור. מחייגים, אומרים או מקישים עיר ורחוב, ומקבלים את המניינים הסמוכים: ב-1 לפי שעה, ב-2 לפי שם בית הכנסת. אפשר גם לשמור עד שני אזורי מגורים ולחזור אליהם בלחיצה.": "A phone line that finds nearby minyanim anywhere. Call, say or enter the city and street, and get the nearby minyanim: press 1 by time, 2 by synagogue name. You can also save up to two home areas and return to them with one key.", "הקווים הם שירות של אחרים, והתוסף רק מפנה אליהם (הקו הראשון פורסם בפורום מתמחים על ידי יוצרו). חיוג ישיר אינו נתמך בתוך אוצריא: אפשר להעתיק את המספר ולחייג ממכשיר הטלפון. התוסף אינו שולח לקווים שום מידע על המיקום שלך.": "These lines are third-party services and the plugin only points to them (the first was published on the Mitmachim forum by its creator). Direct dialing is not supported inside Otzaria: copy the number and dial from your phone. The plugin sends nothing about your location to the lines.", "מניינים קרובים": "Nearby minyanim", "קו נוסף": "Another line", "העתק מספר": "Copy number", "חייג": "Dial", "עוד": "More", "מניינים": "Minyanim", "מיקום משוער": "Approximate location", "מיקום ידני": "Manual location", "מיקוד": "Postcode",
  "כיוון קבוע (מפה)": "Fixed bearing (map)", "קו קצר (כדור)": "Shortest line (globe)", "פתח סידורון": "Open Siduron", "הלכות": "Halacha",
  "✈ טיסה": "✈ Flight", "הדפס": "Print", "מצב תפילה": "Prayer mode", "זיהוי ידני": "No compass", "הגדרות": "Settings", "הארות": "Feedback",
  "סוג:": "Type:", "תקלה": "Bug", "טעות בכיוון או בעיר": "Wrong direction or city", "הצעה או אחר": "Suggestion / other", "שלח": "Send",
  "הורד את האזור של המיקום הנוכחי (פעם אחת, עם אינטרנט)": "Download the area of the current location (once, online)",
  "רדיוס להורדה:": "Download radius:", "700 מ' (קטן ומהיר)": "700 m (small, fast)", "1.5 ק\"מ": "1.5 km", "3 ק\"מ (שכונות סמוכות)": "3 km (nearby neighborhoods)",
  "שמות רחובות בחו\"ל:": "Street names abroad:", "תעתיק לעברית": "Hebrew transliteration", "בשפת המקום (אנגלית וכו׳)": "Local language",
  "טיפים:": "Tips:", "אזורים שהורדת:": "Downloaded areas:", "מפת רחובות — גם בלי אינטרנט (הסבר)": "Street map, also offline (explanation)",
  "מתוכנן בגרסאות הבאות": "Planned", "כל היכולות של התוסף": "All features", "מה חדש": "What's new",
  "כפתור ״מצב תפילה״ בשורה העליונה": "\"Prayer mode\" button in the top bar", "(מופעל מעצמו רק כשמתגלה מצפן מובנה במכשיר)": "(on automatically only when a built-in compass is detected)",
  "הצג שוב את חלונית \"מה חדש\"": "Show \"What's new\" again", "יש לך הערה? שלח הארה": "Have a remark? Send feedback",
  "הגרסה העדכנית תמיד בחנות התוספים של אוצריא, וגם כאן:": "The latest version is always in the Otzaria plugin store, and here:", "דף ההורדה של כיוון תפילה": "Download page",
  "מצב טיסה": "Flight mode", "מ:": "From:", "המראה:": "Takeoff:", "אל:": "To:", "נחיתה משוערת:": "Estimated landing:", "גובה עכשיו (מהמסך במושב):": "Current altitude (seat screen):",
  "רגל": "ft", "מטר": "m", "זריחה ושקיעה לפי גובה המטוס": "Sunrise/sunset by aircraft altitude", "התחל מעקב": "Start tracking", "המראנו עכשיו": "Took off now",
  "עדכן נחיתה וגובה": "Update landing & altitude", "עצור": "Stop", "התראה לפני סוף זמן ק״ש, סוף זמן תפילה, הנץ והשקיעה": "Alert before latest Shema, latest Tefila, sunrise and sunset",
  "10 דק׳ לפני": "10 min before", "15 דק׳ לפני": "15 min before", "30 דק׳ לפני": "30 min before", "שעה לפני": "1 hour before",
  "זמני טיסה גם באתר ״עתים לבינה״": "Flight zmanim on the Itim LaBina site", "פתח את ״זמני היום בטיסה״ (דורש אינטרנט)": "Open the flight zmanim page (online)",
  "באתר הלוח ״עתים לבינה״ יש מחשבון של זמני היום לאורך הטיסה. כדאי להיעזר בו לפני הנסיעה, לצד החישוב שכאן:": "The Itim LaBina calendar site has a calculator for zmanim during a flight. It is useful before travelling, alongside the calculation here:",
  "אפשר להזין מספר טיסה, והחישוב נעשה לפי המסלולים שבהם עברו הטיסות הקודמות. כאן בתוסף המסלול משוער.": "You can enter a flight number, and the calculation follows the routes previous flights took. The route in this plugin is estimated.",
  "את השעות מעתיקים מהכרטיס כמו שהן, כל שעה לפי השעון המקומי של שדה התעופה שלה.": "Copy the times from the ticket as they are, each in the local time of its airport.",
  "בוחרים אם לחשב לפי גובה המטוס או לפי הקרקע, ועלות השחר לפי 72 דקות (16°) או 90 דקות (19.75°).": "Choose aircraft altitude or ground level, and dawn by 72 minutes (16°) or 90 minutes (19.75°).",
  "מקבלים גם טבלה להדפסה, שאפשר לקחת לטיסה.": "It also gives a printable table to take on the flight.",
  "האתר מחשב זמנים. הכיוון לירושלים במטוס מוצג כאן בתוסף, והוא עובד גם בלי אינטרנט.": "The site calculates times. The direction to Jerusalem on the plane is shown here in the plugin, also offline.",
  "השיטות והמסלולים שונים, ולכן ייתכנו הפרשים בין שני החישובים. בשאלה מעשית יש לשאול רב.": "Methods and routes differ, so the two calculations may not match exactly. For practical questions ask a rabbi.",
  "העתק לוח זמנים": "Copy schedule", "הדפס לוח זמנים": "Print schedule", "בחר מיקום כדי לקבל הוראות מדויקות.": "Choose a location for exact instructions.",
  "פתח מפת לוויין (דורש אינטרנט)": "Open satellite map (online)", "חשב": "Compute", "חפש": "Search", "✕ סגור": "✕ Close",
  "הרחובות סביבי": "Streets around me", "הסביבה הקרובה": "Nearby", "עד ירושלים": "To Jerusalem", "כדור הארץ": "Globe", "מצא": "Find", "✕ סגור מסך מלא": "✕ Exit full screen",
  "הבנתי": "Got it", "מקומות שמורים…": "Saved places…", "שמור מיקום זה": "Save this location", "מחק מהרשימה": "Remove",
  "בחר עיר, הזן קואורדינטות או לחץ על מיקום משוער": "Choose a city, enter coordinates or press Approximate location",
  "סיבוב ידני של החוגה": "Rotate dial manually", "איפוס": "Reset", "איפוס תצוגה": "Reset view", "⛶ מסך מלא": "⛶ Full screen", "ירושלים ↑": "Jerusalem ↑", "צפון ↑": "North ↑",
  "סמן את מקומי": "Mark my spot", "הקרוב": "Nearest", "עבור אליו (בלי אינטרנט)": "Go there (offline)", "הורד את האזור (פעם אחת, עם אינטרנט)": "Download the area (once, online)",
  "פתח בדפדפן": "Open in browser", "טען קובץ": "Load file", "העתק כתובת": "Copy address",
  "החישוב אל הר הבית לפי השיטה שנבחרה. בשאלה מעשית יש להתייעץ עם רב.": "Calculated to the Temple Mount by the chosen method. For practical questions consult a rabbi.",
  "בחירת עיר": "Choose city", "שיטת חישוב": "Method", "הכיוון לירושלים וזמני היום בזמן טיסה": "Direction and zmanim in flight", "הדפסת דף כיוון למקום הנוכחי": "Print a direction sheet",
  "חץ גדול לירושלים בלבד": "Big arrow to Jerusalem only", "זיהוי הכיוון לפי שמש, צל, כוכב הצפון ומקום מוכר": "Find direction by sun, shadow, Polaris or a known place",
  "מה כדאי לתקן או להוסיף?": "What should be fixed or added?", "שדה תעופה, עיר או קואורדינטות": "Airport, city or coordinates", "משוער": "estimated",
  "קו רוחב": "Latitude", "קו אורך": "Longitude", "מיקוד, למשל 5120000 או 11219": "Postcode, e.g. 5120000 or 11219", "סגור את מצב התפילה": "Close prayer mode",
  "תצוגת מפה": "Map view", "רחוב, או רחוב פינת רחוב": "Street, or street corner street", "חיפוש רחוב": "Street search", "הגדל": "Zoom in", "הקטן": "Zoom out",
  "מקומות שמורים": "Saved places", "שם: בית, בית הכנסת…": "Name: home, shul…", "שם למקום": "Place name", "רחוב, או: רחוב פינת רחוב": "Street, or: street corner street",
  "הגדל מפה": "Zoom in", "הקטן מפה": "Zoom out", "מפה על כל התוסף (Esc לסגירה)": "Full-size map (Esc to close)", "סובב 90°": "Rotate 90°",
  "סובב את המפה כך שירושלים למעלה": "Rotate so Jerusalem is up", "צפון למעלה": "North up", "סמן במפה את המקום שבו אתה עומד": "Mark where you stand", "בית הכנסת הקרוב": "Nearest synagogue",
  "הורד נהרות, אגמים וכבישים מפורטים (פעם אחת, כ-3MB, עם אינטרנט)": "Download detailed rivers, lakes and roads (once, ~3MB, online)", "ירושלים": "Jerusalem", "אתה": "You", "לירושלים": "to Jerusalem", "↑ צפון": "↑ North", "הר הבית": "Temple Mount", "גרירה מסובבת את הכדור": "Drag to rotate the globe", "חיפוש עיר, רחוב, כביש או מקום שמור": "Search city, street, road or saved place",
  ". טוענים אותה בכפתור ▦ שעל המפה.": ". Load it with the ▦ button on the map.",
  "English / עברית": "English / Hebrew",
  "· Hadabadra (חד בדרא)": "· Hadabadra (Chad Badra)",
  "אהבתם את התוסף?": "Did you like the plugin?",
  "אודות": "About",
  "אין מצפן זמין.": "No compass available.",
  "אפשר לדרג אותו בחנות התוספים של אוצריא. הדירוג עוזר לאחרים למצוא אותו.": "You can rate it in the Otzaria plugin store. The rating helps others find it.",
  "אפשר לחפש פינה: ״הרצל פינת ז׳בוטינסקי״": "You can search for a corner: “Herzl corner Jabotinsky”",
  "במחשב בלי אינטרנט:": "On a computer without internet:",
  "במחשבים (נייח ונייד) לא מורכב חיישן מצפן, ולכן המחשב לא יודע לאן הוא מופנה. גם יש טלפונים וטאבלטים שאינם מעבירים את נתוני החיישן לתוסף. החוגה מצוירת כשהצפון למעלה, ואינה מצביעה בחדר שלך. כדי לדעת לאן לפנות — לחץ במפה על הרחוב שלידך ותקבל הוראה ביחס אליו, או השתמש ב\"זיהוי ידני\" (שמש, צל, מקום מוכר).": "On computers (desktop and laptop) no compass sensor is installed, so the computer does not know which way it faces. Some phones and tablets also do not pass sensor data to the plugin. The dial is drawn with north up, and does not point in your room. To know which way to turn — click on the street next to you on the map and get instructions relative to it, or use “No compass” (sun, shadow, known place).",
  "בקשת הצטרפות": "Join request",
  "גרירה מזיזה · לחיצה על רחוב בוחרת אותו · לחיצה בין רחובות קובעת מיקום · לחיצה ארוכה: \"אני עומד כאן\" ·": "Dragging moves · clicking a street selects it · clicking between streets sets a location · long press: “I stand here” ·",
  "גרסה": "Version",
  "גרסה 3.7.2: כפתור לכיוון תפילה, ושליחת התפילה הפתוחה לכפתור \"תפילה\" כאן": "Version 3.7.2: button for Prayer Direction, and sending the open prayer to the “Prayer” button here",
  "דיני הכותל": "Laws of the Wall",
  "דיני הכותל המערבי": "Laws of the Western Wall",
  "דף ההורדה של התוסף": "Plugin download page",
  "דף התוסף בחנות": "Plugin page in the store",
  "הורד": "Download",
  "הורד את האזור של המיקום הנוכחי": "Download the area of the current location",
  "הורדות": "Downloads",
  "הורדת המפה": "Download map",
  "החזר את החוגה למצב צפון למעלה": "Return the dial to north up",
  "הכיוון לירושלים מכל מקום — חוגה, מפה ומצפן, הלכות הכותל, קריעה וזכר לחורבן. עובד בלי אינטרנט.": "The direction to Jerusalem from anywhere — dial, map and compass, laws of the Wall, tearing and remembrance of the destruction. Works offline.",
  "הלכות כיוון התפילה": "Laws of prayer direction",
  "המיקום הנוכחי, פעם אחת עם אינטרנט": "Current location, once with internet",
  "העתק קישור": "Copy link",
  "הפיתוח מושהה. מחכים למי שרוצה להמשיך בפיתוח.": "Development is paused. Waiting for someone who wants to continue development.",
  "התיקייה kivun-tefila-data בגיט: שמות, נהרות, וכבישים לפי מדינה (roads)": "The kivun-tefila-data folder in Git: names, rivers, and roads by country (roads)",
  "זכר לחורבן": "Remembrance of the destruction",
  "זכר לחורבן וקריעה — סימנים תק\"ס ותקס\"א": "Remembrance of the destruction and tearing — simanim 560 and 561",
  "זכר לחורבן וקריעה: כל הנושאים והמקורות, עם חיפוש": "Remembrance of the destruction and tearing: all topics and sources, with search",
  "חוגת כיוון": "Direction dial",
  "חישוב: כדור": "Calculation: globe",
  "חישוב: מפה": "Calculation: map",
  "טען מקובץ": "Load from file",
  "יחידה": "Unit",
  "יציאה ממצב טיסה": "Exit flight mode",
  "כבישים שנמצאו דרך האינטרנט נשמרים במחשב, כדי שיעבדו גם בלי רשת.": "Roads found through the internet are saved on the computer, so they work without a network.",
  "כל הגרסאות, וסידורון התואם מצורף לכל גרסה. הגרסה העדכנית גם בחנות התוספים של אוצריא": "All versions, and a matching Siduron is attached to each version. The latest version is also in the Otzaria plugin store",
  "כל היכולות": "All capabilities",
  "כל קבצי הנתונים": "All data files",
  "כמה זמן לפני": "How long before",
  "לא כל המיקודים בארץ ובחו״ל נמצאים בתוסף.": "Not all postcodes in Israel and abroad are in the plugin.",
  "לדף התוסף בחנות ←": "To the plugin page in the store ←",
  "לוחצים \"העתק קישור\", פותחים את הקישור במחשב שיש בו אינטרנט, שומרים את הקובץ (Ctrl+S), מעבירים אותו אל המחשב הזה ולוחצים \"טען מקובץ\". הקובץ נשמר בתוסף ואין צורך להשאיר אותו.": "Click “Copy link”, open the link on a computer with internet, save the file (Ctrl+S), move it to this computer and click “Load from file”. The file is saved in the plugin and need not be kept.",
  "לחיצה בין הרחובות קובעת שם את המיקום, ולחיצה ארוכה על מפת הרחובות מסמנת \"אני עומד כאן\" ומסובבת את המפה כך שירושלים למעלה. גרירה מזיזה את המפה, גלגלת מגדילה, ו-Shift + גלגלת מסובבת. בשדה \"חיפוש רחוב\" אפשר להקליד שם רחוב ולקבל הוראה לפיו.": "Clicking between streets sets the location there, and a long press on the street map marks “I stand here” and rotates the map so Jerusalem is up. Dragging moves the map, the wheel zooms, and Shift + wheel rotates. In the “Street search” field you can type a street name and get instructions by it.",
  "לחיצה מחליפה בין כיוון קבוע על המפה לקו הקצר על הכדור": "Clicking switches between fixed bearing on the map and the shortest line on the globe",
  "מה אומרים בשעת הקריעה, ונקודות קצרות": "What is said at the tearing, and short points",
  "מזינים מאיפה ולאן, ומתי ההמראה והנחיתה. כל השעות לפי השעון ואזור הזמן שמוגדרים במחשב (בדרך כלל של מקום היציאה; מי שמעביר את השעון לשעון היעד יקבל לפי היעד). התוסף מחשב איפה המטוס נמצא עכשיו, לאן ירושלים ביחס לכיוון הטיסה, ומתי הזריחה, השקיעה וצאת הכוכבים בדרך. לא צריך אינטרנט.": "Enter from where and to where, and when the takeoff and landing are. All times according to the clock and time zone set on the computer (usually of the departure place; if you set the clock to destination time, the times follow the destination). The plugin calculates where the plane is now, where Jerusalem is relative to the flight direction, and when sunrise, sunset and nightfall occur along the way. No internet needed.",
  "מיקודים: יש בתוסף כ-580 מיקודים בארץ וכ-20,000 בריכוזי הקהילה בחו״ל, ולא את כל המיקודים.": "Postcodes: the plugin has about 580 postcodes in Israel and about 20,000 in Jewish communities abroad, not all postcodes.",
  "מיקום ידני / מיקוד": "Manual location / postcode",
  "מיקום מדויק (GPS): בפיתוח, ממתין לאוצריא": "Exact location (GPS): in development, waiting for Otzaria",
  "מסך פתיחה עם הכותל": "Opening screen with the Wall",
  "מפה": "Map",
  "מפת ישראל איכותית לשימוש בלי אינטרנט (MBTiles/PMTiles, שמות בעברית):": "Quality map of Israel for use without internet (MBTiles/PMTiles, Hebrew names):",
  "נהרות, אגמים וכבישים מפורטים למפה": "Detailed rivers, lakes and roads for the map",
  "נקה את השמירה": "Clear the saved data",
  "נתוני הרחובות, בתי הכנסת והמיקודים: © OpenStreetMap contributors, ברישיון ODbL.": "Street, synagogue and postcode data: © OpenStreetMap contributors, under the ODbL license.",
  "סגירה": "Close",
  "סגירה (Esc)": "Close (Esc)",
  "סובב 15 מעלות נגד כיוון השעון": "Rotate 15 degrees counter-clockwise",
  "סובב 15 מעלות עם כיוון השעון": "Rotate 15 degrees clockwise",
  "סובב נגד כיוון השעון": "Rotate counter-clockwise",
  "סובב עם כיוון השעון": "Rotate clockwise",
  "סידורון": "Siduron",
  "פתח את דף ההורדה": "Open the download page",
  "ציור הרקע עובד מצילום של ישראל פרקר, מתוך אתר פיקיויקי (CC BY 2.5).": "The background drawing is based on a photo by Israel Parker, from the PikiWiki site (CC BY 2.5).",
  "קוד המקור": "Source code",
  "רחובות האזור": "Streets of the area",
  "שיטת חישוב: הקו הקצר על הכדור": "Method: shortest line on the globe",
  "שיטת חישוב: כיוון קבוע על המפה": "Method: fixed bearing on the map",
  "שמור את הדף שנפתח (Ctrl+S) וטען אותו בכפתור \"טען קובץ\". הכתובת, להעתקה לדפדפן או למחשב אחר:": "Save the opened page (Ctrl+S) and load it with the “Load from file” button. The address, for copying to a browser or another computer:",
  "שמות נהרות וכבישים לחיפוש": "Names of rivers and roads for search",
  "שעת ההמראה = עכשיו": "Takeoff time = now",
  "שעת נחיתה או גובה חדשים, באמצע הטיסה": "New landing time or altitude, mid-flight",
  "תוכן ההארה": "Feedback content",
  "— בחר עיר —": "— Choose a city —",
  "✂ קריעה בכותל": "✂ Tearing at the Wall",
  "📜 הפניות ששלחתי": "📜 My submitted reports",
  "הכיוון לירושלים מכל מקום בעולם": "The direction to Jerusalem from anywhere in the world",
  "התחל": "Start",
  "כיוון תפילה": "Prayer Direction",
  "עדיין אין ארגון שתומך בתוסף": "No organization yet supports the plugin",
  "טיסה": "Flight", "קריעה": "Tearing (keriah)", "תפילה": "Prayer", "עינים למקרא — תמונות והסברים על הכותל ובית המקדש": "Einayim LaMikra: pictures and explanations of the Kotel and the Beit HaMikdash",
  "צור קיצור דרך בשולחן העבודה": "Create a desktop shortcut", "ייצוא דף כיוון ל-PDF": "Export a direction sheet to PDF",
  "תלפיות": "Halacha", "צ N": "N", "אל תציג מסך זה שוב": "Don't show this screen again",
  "טען מפת איכות": "Load quality map", "טעינה אוטומטית של מפת האיכות": "Load the quality map automatically", "⇔ יישר את הרחוב": "⇔ Level the street",
  "מפה מאוחדת": "Unified map", "מפה מאוחדת — המפה המשותפת לכל התוספים, עם הכיוון לירושלים": "Unified map: the map shared by all the plugins, with the direction to Jerusalem", "לחץ במפה על הרחוב שלידך, ותקבל הוראה ביחס לכיוון שלו.": "Click the street next to you on the map to get instructions relative to it.",
  "מצב לילה": "Night mode", "מצב יום": "Day mode", "שכבות": "Layers", "עוד פעולות": "More actions", "אודות והארות": "About & feedback",
  "מניינים קרובים (קו טלפוני)": "Nearby minyanim (phone line)", "מניינים קרובים": "Nearby minyanim", "הביקורים שלי בכותל": "My Kotel visits",
  "מיקום ידני: קואורדינטות או מיקוד": "Manual location: coordinates or postcode", "קובץ מפות מהמחשב (MBTiles, PMTiles, KML, GPX ועוד)": "Map file from this computer (MBTiles, PMTiles, KML, GPX and more)",
}, {
// --- Additional UI strings for Kivun Tefila (merged into the dictionary) ---
'הזנת קואורדינטות או מיקוד': 'Enter coordinates or postcode',
'✂ קריעה': '✂ Tearing',
'הורדת המפה': 'Download the map',
'שליחת הארה': 'Send feedback',
'פתח את התיקייה': 'Open the folder',
'כ-1MB. נהרות בכל העולם, וכבישים בעלי שם בצפון אמריקה': '~1MB. Rivers worldwide, and named roads in North America',
'כ-3MB': '~3MB',
'פתח את הדף': 'Open the page',
'תצוגה': 'Display',
'שכבות במפה: מסילות רכבת, תחנות ושדות תעופה (מקובצי מדינה שהורדו)': 'Map layers: railways, stations and airports (from downloaded country files)',
'אזורי רחובות שהורדו': 'Downloaded street areas',
'טיפים, מיקודים וזכויות': 'Tips, postcodes and credits',
'עדיין לא נשמר אף אזור.': 'No area saved yet.',
'כיתוב מתחת לסמלים בסרגל העליון': 'Show labels under the top bar icons',
'(בלי הסימון: סמלים בלבד, והשם מופיע במעבר העכבר)': '(unchecked: icons only, with the name on hover)',
'צבעי המפה והכדור:': 'Map and globe colors:',
'חום-לבן (רגיל)': 'Brown and white (default)',
'צבעוני: ים כחול, יבשה ירוקה-חומה': 'Colored: blue sea, green-brown land',
'צבעי הכדור': 'Globe colors',
'צבעי הכדור:': 'Globe colors:',
'צבעוני: ים כחול ויבשה ירוקה': 'Colored: blue sea and green land',
'נתונים להורדה': 'Data to download',
'קבצים לפי מדינה': 'Files by country',
'כבישים, ובתי כנסת, תחנות רכבת ושדות תעופה': 'Roads, synagogues, train stations and airports',
'כבישים:': 'Roads:',
'שכבות:': 'Layers:',
'כל הנתונים בקובץ אחד': 'All data in one file',
'kivun-tefila-all-data.json, כ-6MB: שמות, נהרות, כבישים ושכבות לכל המדינות. כל קובץ של התוסף מתחיל ב-kivun-tefila-': 'kivun-tefila-all-data.json, ~6MB: names, rivers, roads and layers for all countries. Every plugin file starts with kivun-tefila-',
'טען את כל הנתונים מקובץ': 'Load all data from file',
'הגדרות הורדה': 'Download settings',
'זיכרון כבישים מהאינטרנט': 'Roads cache from the internet',
'קישורים': 'Links',
'פתח את דף ההורדות': 'Open the downloads page',
'הפיתוח מושהה.': 'Development is paused.',
'מחכים למי שרוצה להמשיך בפיתוח:': 'Waiting for someone who wants to continue development:',
'כפתורים באוצריא': 'Buttons in Otzaria',
'אפשר לאשר את ההרשאות ולבחור רק חלק מהכפתורים. מתג דלוק — הכפתור מוצג; כיבוי מסתיר אותו מיד.': 'You can approve the permissions and choose only some of the buttons. Switch on: the button shows. Switch off: it hides at once.',
'כיוון תפילה: הכיוון לירושלים מהמקום שחיפשתי': 'Prayer Direction: direction to Jerusalem from the place I searched',
'חלון החיפוש': 'Search dialog',
'לא ניתנים להסתרה כאן: כפתורים בשדות החיפוש': 'Cannot be hidden here: buttons in search fields',
'שפת ממשק': 'Interface language',
'לפי אוצריא (ברירת מחדל)': 'Follow Otzaria (default)',
'עברית': 'Hebrew',
'בחירת שפת ממשק': 'Choose interface language',
'בחר קודם מיקום.': 'Choose a location first.',
'בחר קודם מיקום כדי להדפיס דף כיוון.': 'Choose a location first to print a direction sheet.',
'אודות כיוון תפילה': 'About Prayer Direction',
'שליחת הארה למפתח': 'Send feedback to the developer',
'הרחב / צמצם את החלונית': 'Expand / collapse the panel',
'הרחב את החלונית': 'Expand the panel',
'צמצם את החלונית': 'Collapse the panel',
'מה לחפש': 'What to search for',
'אין עדיין מקומות שמורים. בחר מיקום, תן לו שם ולחץ "שמור מיקום זה".': 'No saved places yet. Choose a location, give it a name, and press "Save this location".',
'עבור אל': 'Go to',
'מחק את': 'Delete',
'למחוק?': 'Delete?',
'הביקורים שלי בכותל': 'My Kotel visits',
'חזור': 'Back',
// --- About / capabilities ---
'אודות': 'About',
'מיקום': 'Location',
'הכיוון': 'Direction',
'מפות': 'Maps',
'זיהוי ידני, בלי מצפן': 'Manual finding, without a compass',
'עוד': 'More',
'מיקום משוער לפי הרשת (מיקום מדויק ב-GPS ממתין לאוצריא), ובחירה לפי העיר שמוגדרת בלוח השנה של אוצריא.': 'Approximate location from the network (exact GPS location is waiting for Otzaria), and choice by the city set in the Otzaria calendar.',
'רשימת ריכוזי קהילה בארץ ובעולם, שכונות ירושלים, וכל עיר מלוח השנה.': 'List of community centers in Israel and abroad, Jerusalem neighborhoods, and every city from the calendar.',
'מיקום ידני לפי קווי רוחב ואורך, או לפי מיקוד (ריכוזי הקהילה בחו״ל, עם בחירת קהילה, שמות רחובות והשלמה אוטומטית; וחלק מהארץ).': 'Manual location by latitude and longitude, or by postcode (community centers abroad, with community choice, street names and autocomplete; and part of Israel).',
'מקומות שמורים בשם (בית, בית הכנסת, עבודה) ומעבר ביניהם בבחירה אחת.': 'Places saved by name (home, synagogue, work) and switching between them with one choice.',
'סימון המקום המדויק על מפת הרחובות, ולחיצה ארוכה: "אני עומד כאן".': 'Mark the exact place on the street map, and a long press: "I stand here".',
'חוגה עם חץ לירושלים, במעלות מהצפון ובשם הרוח, בעברית ובאנגלית (N, S, E, W).': 'A dial with an arrow to Jerusalem, in degrees from north and by compass point, in Hebrew and English (N, S, E, W).',
'שתי שיטות חישוב: הקו הקצר על הכדור, וכיוון קבוע על המפה.': 'Two calculation methods: the shortest line on the globe, and a fixed bearing on the map.',
'מצפן המכשיר בטלפון ובטאבלט, כולל תיקון לסטייה המגנטית (מודל WMM-2025).': 'Device compass on phone and tablet, including magnetic declination correction (WMM-2025 model).',
'סיבוב ידני של החוגה, למחשב בלי מצפן.': 'Manual dial rotation, for a computer without a compass.',
'מצב תפילה: חץ גדול בלבד עם הסבר מתחתיו, מסתובב לפי המצפן. הכפתור מופיע מעצמו במכשיר עם מצפן מובנה, ואפשר להפעילו בהגדרות.': 'Prayer mode: a big arrow only, with an explanation below it, turns with the compass. The button appears by itself on a device with a built-in compass, and you can turn it on in settings.',
'שלוש תצוגות: הרחובות סביבי, הסביבה הקרובה, ועד ירושלים; ומפה במסך מלא.': 'Three views: streets around me, nearby, and to Jerusalem; and a full-screen map.',
'מפת רחובות עם שמות, הקו לירושלים, והוראה כמו "עמוד במקביל לרחוב, והסתובב 23° ימינה".': 'A street map with names, the line to Jerusalem, and instructions such as "stand parallel to the street, and turn 23° right".',
'130 ריכוזי קהילה מובנים בתוסף, עובדים בלי אינטרנט מההתקנה; כל מקום אחר אחרי הורדה אחת.': '130 community centers built into the plugin, working offline from installation; any other place after one download.',
'בלי רשת באוצריא: פתיחה בדפדפן (הכתובת מועתקת ללוח), שמירה כקובץ, וטעינה לתוסף.': 'Without a network in Otzaria: open in the browser (the address is copied to the clipboard), save as a file, and load into the plugin.',
'הצעה לעבור לאזור המובנה הקרוב כשאין מפה למיקום.': 'An offer to switch to the nearest built-in area when there is no map for the location.',
'זום, גרירה, סיבוב המפה, "ירושלים למעלה" ו"צפון למעלה".': 'Zoom, drag, map rotation, "Jerusalem up" and "North up".',
'חיפוש רחוב בשם (בשורה העליונה), גם בעברית וגם בשם המקורי בחו״ל; הרחוב שנמצא הופך למיקום שאפשר לשמור.': 'Street search by name (in the top row), both in Hebrew and by the original name abroad; the found street becomes a location you can save.',
'שמות רחובות בחו״ל בתעתיק עברי (אפשר לחזור לשפת המקום).': 'Street names abroad in Hebrew transliteration (you can return to the local language).',
'בתי כנסת על המפה, לחיצה עליהם מציגה שם, מרחק וכיוון, וכפתור "בית הכנסת הקרוב".': 'Synagogues on the map; clicking them shows the name, distance and direction, and a "Nearest synagogue" button.',
'התצוגה (סוג מפה, סיבוב, זום) נשמרת בין פתיחות.': 'The view (map type, rotation, zoom) is kept between openings.',
'לפי מקום מוכר, לפי השמש, לפי הצל, לפי כוכב הצפון, לפי הרחוב, ומפת לוויין (עם אינטרנט).': 'By a known place, by the sun, by the shadow, by Polaris, by the street, and a satellite map (online).',
'הדפסת דף כיוון למקום מסוים.': 'Print a direction sheet for a place.',
'הלכות כיוון התפילה עם מראי מקומות שנפתחים בספריית אוצריא.': 'Laws of prayer direction with sources that open in the Otzaria library.',
'פתיחה מתוך התוסף סידורון בכפתור ייעודי.': 'Opening from the Siduron plugin with a dedicated button.',
'שליחת הארות למפתח מתוך התוסף.': 'Send feedback to the developer from inside the plugin.',
'מתאים את עצמו לערכת הנושא של אוצריא, כולל מצב כהה; חלוניות צד שאינן מכסות את החוגה והמפה; ממשק שנכנס גם במסך 13.3 אינץ׳ ובטלפון.': 'Adapts to the Otzaria theme, including dark mode; side panels that do not cover the dial and map; an interface that fits a 13.3-inch screen and a phone.',
'חלונית "מה חדש" אחרי כל עדכון, וטיפים בהגדרות.': 'A "What\'s new" window after every update, and tips in settings.',
'הפירוט המלא, וכל היכולות: בכפתור "אודות" (ⓘ).': 'Full details and all capabilities: in the "About" button (ⓘ).',
'זהו סיכום לעיון בלבד, ואינו פסק הלכה. בשאלה מעשית יש להתייעץ עם רב. הלחיצה על מראה מקום פותחת אותו בספריית אוצריא.': 'This is a summary for study only and is not a halachic ruling. For a practical question consult a rabbi. Clicking a source opens it in the Otzaria library.',
// --- Settings street-map explanation ---
'בתצוגת "הרחובות סביבי" רואים את הרחובות סביבך עם שמותיהם, ואת הקו לירושלים. לוחצים על הרחוב שלידך, ומקבלים הוראה כמו "עמוד במקביל לרחוב, כשפניך לכיוון צפון, והסתובב 23° ימינה". כך אפשר לכוון בלי מצפן, במחשב או בטלפון.': 'In the "Streets around me" view you see the streets around you with their names, and the line to Jerusalem. Click the street next to you and get an instruction such as "stand parallel to the street, facing north, and turn 23° right". This lets you find the direction without a compass, on a computer or phone.',
'ריכוזי הקהילה ואזורי הנופש מובנים בתוסף': 'Community centers and vacation areas are built into the plugin',
'(שכונות ירושלים, בני ברק, בית שמש, מודיעין עילית, ביתר, אלעד, ברוקלין, לייקווד, לונדון ועוד; ומקומות נופש כמו מירון, צפת, טבריה, הגולן, ים המלח, אילת והקטסקילס) ועובדים בלי אינטרנט כבר מההתקנה.': '(Jerusalem neighborhoods, Bnei Brak, Beit Shemesh, Modiin Illit, Beitar, Elad, Brooklyn, Lakewood, London and more; and vacation places such as Meron, Safed, Tiberias, the Golan, the Dead Sea, Eilat and the Catskills) and work offline right from installation.',
'לכל מקום אחר, פעם אחת צריך אינטרנט, ואחר כך לא.': 'For any other place, you need internet once, and not after that.',
'כשבוחרים מיקום, לוחצים "הורד את האזור". הרחובות שברדיוס שנבחר נשמרים במחשב, ומאותו רגע האזור עובד בלי אינטרנט בכלל. אפשר לשמור כמה אזורים (בית, ישיבה, הורים).': 'When you choose a location, click "Download the area". The streets within the chosen radius are saved on the computer, and from then on the area works completely offline. You can save several areas (home, yeshiva, parents).',
'כשאוצריא לא מצליחה להוריד': 'When Otzaria cannot download',
'(אין בה גישה לרשת, או במחשב שאין בו אינטרנט):': '(it has no network access, or on a computer without internet):',
'בוחרים את המיקום (עיר, קואורדינטות או נקודה במפה) ולוחצים "פתח בדפדפן". אפשר גם להעתיק את הכתובת שמוצגת ולפתוח אותה בכל מחשב אחר שיש בו אינטרנט.': 'Choose the location (city, coordinates or a point on the map) and click "Open in browser". You can also copy the shown address and open it on any other computer with internet.',
'הדפדפן מציג טקסט ארוך. שומרים אותו כקובץ (Ctrl+S, או "שמירה בשם").': 'The browser shows a long text. Save it as a file (Ctrl+S, or "Save as").',
'מעבירים את הקובץ למחשב הזה אם צריך (למשל בדיסק און קי), ולוחצים כאן "טען קובץ". הקובץ נשמר בתוסף, ואין צורך לשמור עליו אחר כך.': 'Move the file to this computer if needed (for example on a USB drive), and click "Load file" here. The file is saved in the plugin and need not be kept afterwards.',
'אזורים מובנים בתוסף': 'Built-in areas',
'מובנים בתוסף, בלי הורדה (130 אזורים)': 'Built in, without download (130 areas)',
// --- Help ---
'בטלפון או בטאבלט אנדרואיד עם מצפן מובנה, החוגה ומצב התפילה אמורים להסתובב לפי מצפן המכשיר (אם קיים בו). החזק את המכשיר שטוח והרחק ממתכת; אם הכיוון קופץ, הנע את המכשיר בצורת 8 באוויר לכיול. במחשב בלי מצפן משתמשים בדרכים שלמטה.': 'On a phone or Android tablet with a built-in compass, the dial and prayer mode should turn with the device compass (if it has one). Hold the device flat and away from metal; if the direction jumps, move the device in a figure 8 in the air to calibrate. On a computer without a compass, use the methods below.',
'בחר מיקום כדי לקבל הוראות מדויקות.': 'Choose a location to get exact instructions.',
'אין מצפן זמין, הצג הסבר': 'No compass available, show explanation',
'אין מצפן זמין: לחץ להסבר': 'No compass available: click for explanation',
'במקום שלך: הקו הקצר': 'At your place: shortest line',
'הקו הקצר על הכדור': 'Shortest line on the globe',
'כיוון קבוע על המפה': 'Fixed bearing on the map',
'החץ מצביע לירושלים. הפנה את פניך לכיוונו.': 'The arrow points to Jerusalem. Face its direction.',
'בלי מצפן: למעלה = צפון. סובב את עצמך כך שהחץ יהיה לפניך, לפי החוגה או המפה.': 'No compass: up = north. Turn yourself so the arrow is in front of you, using the dial or the map.',
'המצפן כולל תיקון לסטייה המגנטית. החזק את המכשיר שטוח, הרחק ממתכת וממגנטים; אם החץ קופץ, הנע את המכשיר בצורת 8 לכיול.': 'The compass includes magnetic declination correction. Hold the device flat, away from metal and magnets; if the arrow jumps, move the device in a figure 8 to calibrate.',
'במכשיר אנדרואיד עם מצפן מובנה החץ מסתובב מעצמו לפי המצפן.': 'On an Android device with a built-in compass the arrow turns by itself with the compass.',
'שים לב: המקום קרוב לצד השני של הכדור מול ירושלים; ראה בהלכות.': 'Note: the place is near the antipode, opposite Jerusalem; see the halachot.',
'המקום שלך קרוב לנקודה שמול ירושלים בצד השני של הכדור (ראה למטה).': 'Your place is close to the point opposite Jerusalem on the other side of the globe (see below).',
'שיטת החישוב:': 'Calculation method:',
'המיקום:': 'Location:',
'השיטה:': 'Method:',
// --- Manual ways explanations ---
'הצפון נמצא במקום שמסומן ״צ״ ביחס לכיוון שאליו אתה פונה. מצפן מושפע ממתכת, ממגנטים ומרמקולים; בדוק אותו בשני מקומות.': 'North is where "N" is marked relative to the direction you are facing. A compass is affected by metal, magnets and speakers; check it in two places.',
'העיגול הזהוב הוא מקום השמש ביחס אליך כשאתה פונה לירושלים. השמש זזה כ-15° בשעה, ולכן ההוראה נכונה לרגע זה בלבד.': 'The gold circle is the sun\'s position relative to you when you face Jerusalem. The sun moves about 15° per hour, so the instruction is valid only for this moment.',
'הפס האפור הוא הצל שלך כשאתה פונה לירושלים. אפשר גם לנעוץ מקל באדמה ולהסתכל על הצל שלו.': 'The gray bar is your shadow when you face Jerusalem. You can also stick a peg in the ground and look at its shadow.',
'כוכב הצפון כמעט אינו זז במשך הלילה, וגובהו מעל האופק שווה בערך לקו הרוחב שלך.': 'Polaris hardly moves during the night, and its height above the horizon is about your latitude.',
'בחר מקום מוכר בעיר (מגדל, הר, כביש ראשי) שהכיוון אליו ידוע לך, והשווה לחוגה.': 'Choose a known place in the city (tower, hill, main road) whose direction you know, and compare with the dial.',
'מתאים למחשב בלי מצפן: מסובבים את החוגה עד שהיא תואמת את המציאות, ומאותו רגע החץ מראה את ירושלים.': 'Suitable for a computer without a compass: rotate the dial until it matches reality, and from then on the arrow shows Jerusalem.',
// --- Flight ---
'☎ טלפונים לטיסה (מידע טיסות, נתב״ג)': '☎ Flight phone lines (flight info, Ben Gurion)',
'מידע טיסות': 'Flight information',
'קו טלפוני (איקול) למידע על טיסות: שעות המראה ונחיתה מעודכנות, לעדכון שעת הנחיתה במעקב.': 'A telephone line (Ikol) for flight information: updated takeoff and landing times, for updating the landing time in tracking.',
'נתב״ג – מידע המראות ונחיתות': 'Ben Gurion – takeoff and landing information',
'הקו הרשמי של נמל התעופה בן גוריון.': 'The official line of Ben Gurion Airport.',
'הקווים הם שירות של אחרים. חיוג ישיר אינו נתמך בתוך אוצריא: מעתיקים ומחייגים מהטלפון.': 'The lines are third-party services. Direct dialing is not supported inside Otzaria: copy and dial from your phone.',
'טיפ: בתצוגת הכדור אפשר לגרור את המטוס לאורך המסלול, והשעה, היום והלילה מתעדכנים.': 'Tip: in the globe view you can drag the plane along the route, and the time, day and night update.',
'טעינת מפת איכות': 'Load quality map',
'טעינה אוטומטית של מפת האיכות': 'Load the quality map automatically',
'כשמבוטל, מפת הרקע מקובץ לא נטענת לבד בפתיחה (אפשר לטעון אותה בלחיצה)': 'When unchecked, the background map from a file is not loaded automatically on opening (you can load it with a click)',
'הסתר מפת איכות': 'Hide quality map',
'הצג מפת איכות': 'Show quality map',
'מסתיר את מפת הרקע להפעם בלבד': 'Hides the background map for this time only',
'מחזיר את מפת הרקע': 'Restores the background map',
'הקובץ שנבחר אינו מפת רקע (אריחים). לשכבות נקודות וקווים: כפתור ▦ קובץ מפות.': 'The chosen file is not a background (tile) map. For point and line layers: the ▦ map file button.',
'הקובץ לא נטען:': 'The file did not load:',
'קרוב': 'Near',
'רחוק': 'Far',
// --- Prayer / text on Kotel background ---
'טקסט תפילה על רקע הכותל': 'Prayer text on the Kotel background',
'החלפת הטקסט': 'Change text',
'בדפדפן אין חיבור לסידורון. אפשר להדביק כאן את נוסח התפילה (או לטעון קובץ טקסט), והוא יוצג על רקע הכותל וישמר בדפדפן הזה.': 'In the browser there is no connection to Siduron. You can paste the prayer text here (or load a text file), and it will show on the Kotel background and be saved in this browser.',
'שם התפילה (למשל: שחרית)': 'Prayer name (for example: Shacharit)',
'הדביקו כאן את נוסח התפילה': 'Paste the prayer text here',
'הצג': 'Show',
'תפילה': 'Prayer',
'סידור': 'Siddur',
'לא נמצא סידור בספרייה': 'No siddur found in the library',
'קורא מהספרייה…': 'Reading from the library…',
'לא נמצאה התפילה בסידור הזה. נסו סידור אחר, או פתחו אותו בספרייה.': 'The prayer was not found in this siddur. Try another siddur, or open it in the library.',
'לא נמצא סידור בספריית אוצריא. אפשר להוריד סידור לספרייה, או להתקין את סידורון.': 'No siddur found in the Otzaria library. You can download a siddur to the library, or install Siduron.',
'לא נמצאה התפילה בסידור הזה. בחרו סידור אחר ברשימה למעלה.': 'The prayer was not found in this siddur. Choose another siddur from the list above.',
'אין סידור בספרייה': 'No siddur in the library',
'מקור התפילה:': 'Prayer source:',
'לשאול בכל פעם': 'Ask every time',
'הנוסח המובנה (ספריית אוצריא)': 'Built-in text (Otzaria library)',
'רגיל': 'Normal',
'רחב': 'Wide',
'רחב מאוד': 'Very wide',
'כל המסך': 'Full screen',
'רוחב העמודה': 'Column width',
'התפילה הקודמת': 'Previous prayer',
'התפילה הבאה': 'Next prayer',
'הנוסח מסידור שבספריית אוצריא': 'Text from a siddur in the Otzaria library',
'סידור: התפילה על רקע הכותל (מסידורון, או מסידור שבספריית אוצריא)': 'Siddur: the prayer on the Kotel background (from Siduron, or from a siddur in the Otzaria library)',
'מבקש את התפילה מסידורון…': 'Requesting the prayer from Siduron…',
'כדי להציג כאן תפילה: פותחים את סידורון, בוחרים את התפילה (שחרית, מנחה או ערבית), ולוחצים על כפתור "כיוון תפילה" בשורה העליונה שלו (או לוחצים כאן על "תפילה"). התפילה תעבור לכאן ותוצג על רקע הכותל.': 'To show a prayer here: open Siduron, choose the prayer (Shacharit, Mincha or Arvit), and click the "Prayer Direction" button in its top row (or click "Prayer" here). The prayer moves here and shows on the Kotel background.',
'נדרש סידורון בגרסה 3.7.2 ומעלה, עם ההרשאה "פתיחת תוסף אחר".': 'Requires Siduron version 3.7.2 or later, with the "open other plugin" permission.',
'פתח סידורון': 'Open Siduron',
'מעבר לתוסף סידורון': 'Switch to the Siduron plugin',
'📖 מעבר לסידורון': '📖 Switch to Siduron',
'📖 סידורון': '📖 Siduron',
'📚 מאוצריא': '📚 From Otzaria',
'התפילה הנוכחית מהסידורון על רקע הכותל': 'The current prayer from Siduron on the Kotel background',
'מאיפה להציג את התפילה?': 'Where should the prayer be shown from?',
'📚 הנוסח המובנה (מסידור בספריית אוצריא)': '📚 The built-in text (from a siddur in the Otzaria library)',
'📖 מהתוסף סידורון': '📖 From the Siduron plugin',
'לזכור את הבחירה (אפשר לשנות בהגדרות)': 'Remember the choice (can be changed in settings)',
// --- Bar / panels / buttons ---
'מפה מאוחדת': 'Unified map',
'כיוון לירושלים': 'Direction to Jerusalem',
'סגירת המפה המאוחדת': 'Close the unified map',
'✕ חזרה לכיוון תפילה': '✕ Back to Prayer Direction',
'מפה מאוחדת: ': 'Unified map: ',
'המפה המאוחדת בכיוון תפילה': 'The unified map in Prayer Direction',
'אותה מפה של מקוואות, גבולות עירוב ועינים למקרא, עם הקו לירושלים מהמיקום שלכם. מצבים: מפה · סביבה קרובה · רחובות · כדור. סגירת המסך המלא מחזירה לכיוון תפילה — שם כל המפות והכפתורים הרגילים נשארו כמו שהיו.': 'The same map as Mikvaot, Eruv Borders and Einayim LaMikra, with the line to Jerusalem from your location. Views: map · nearby · streets · globe. Closing the full screen returns to Prayer Direction, where all the usual maps and buttons stay as they were.',
'מפה מאוחדת — המפה המשותפת לכל התוספים, עם הכיוון לירושלים': 'Unified map: the map shared by all the plugins, with the direction to Jerusalem',
'עוד פעולות': 'More actions',
'הגדרות': 'Settings',
'הורדות': 'Downloads',
'הארות': 'Feedback',
'מיקום ידני / מיקוד': 'Manual location / postcode',
'מקומות שמורים': 'Saved places',
'שכבות': 'Layers',
'שכבות:': 'Layers:',
'בתי כנסת': 'Synagogues',
'בתי כנסת קרובים': 'Nearby synagogues',
'תחנות רכבת': 'Train stations',
'שדות תעופה': 'Airports',
'הורד שכבות המדינה': 'Download country layers',
'הורד כבישי המדינה': 'Download country roads',
'שם (ריק = הקרובים)': 'Name (empty = nearby)',
'שם': 'Name',
'נשמר ✓ (בתי כנסת ': 'Saved ✓ (synagogues ',
', תחנות ': ', stations ',
', שדות תעופה ': ', airports ',
'ההורדה עוד חסומה באוצריא: כתובת הקבצים טרם נוספה לרשימת הכתובות המאושרות של אוצריא (בקשה נשלחה). בינתיים: לחצו "העתק קישור", הקובץ יורד בדפדפן ולחצו "טען מקובץ".': 'The download is still blocked in Otzaria: the files address has not yet been added to Otzaria\'s allowed addresses (a request was sent). Meanwhile: click "Copy link", the file downloads in the browser, and click "Load file".',
'הקישור הועתק. הקובץ יורד בדפדפן לתיקיית ההורדות; אחר כך לחצו "טען מקובץ".': 'The link was copied. The file downloads in the browser to the Downloads folder; then click "Load file".',
'הקישור: ': 'Link: ',
'בחר את הקובץ layers-': 'Choose the file layers-',
'הקובץ אינו קובץ שכבות תקין.': 'The file is not a valid layers file.',
'לא זמין לגרסה זו.': 'Not available in this version.',
'אין עדיין קובץ ': 'No file yet for ',
' מוכן למדינה זו. ': ' ready for this country. ',
'בתי כנסת, תחנות ושדות תעופה נמצאים בחיפוש סביב המיקום (דרך האינטרנט).': 'Synagogues, stations and airports are in the search around the location (online).',
'אפשר לבקש קובץ דרך "דיווח".': 'You can request a file through "Report".',
'לא תקין': 'Invalid',
'כבישים': 'Roads',
'הורד ✓': 'Downloaded ✓',
'מוריד…': 'Downloading…',
'טוען מפה…': 'Loading map…',
'טוען…': 'Loading…',
'נשמר ✓': 'Saved ✓',
'שומר ': 'Saving ',
'נשמרו ': 'Saved ',
' קבצים ✓ — טוען מחדש…': ' files ✓ — reloading…',
'הקובץ אינו קובץ "כל הנתונים" של כיוון תפילה.': 'The file is not a Prayer Direction "all data" file.',
'השמירה של ': 'Saving ',
' נכשלה: ': ' failed: ',
'שמורים בתוסף: ': 'Saved in the plugin: ',
'שמות': 'names',
'נהרות': 'rivers',
'כבישים (': 'roads (',
'שכבות (': 'layers (',
'שמורים בתוסף: עדיין אין': 'Saved in the plugin: none yet',
'הקוטב הצפוני': 'North Pole',
'הקוטב הדרומי': 'South Pole',
'נפתח בדפדפן. אחרי ההורדה: "טען את כל הנתונים מקובץ"': 'Opened in the browser. After downloading: "Load all data from file"',
'הקישור הועתק': 'The link was copied',
'הקישור הועתק. פתחו אותו במחשב עם אינטרנט, שמרו, והעבירו לכאן.': 'The link was copied. Open it on a computer with internet, save, and move it here.',
'בחר את הקובץ kivun-tefila-all-data.json': 'Choose the file kivun-tefila-all-data.json',
// --- Messages and misc ---
'מאתר': 'Locating',
'מאתר מיקום…': 'Locating…',
'אין חיבור לאינטרנט: מיקום משוער אינו זמין': 'No internet connection: approximate location is not available',
'אין חיבור לאינטרנט (או שאוצריא במצב לא מקוון), ולכן מיקום משוער אינו זמין. אפשר לבחור עיר מהרשימה, לחפש רחוב או להזין קואורדינטות.': 'There is no internet connection (or Otzaria is offline), so approximate location is not available. You can choose a city from the list, search a street, or enter coordinates.',
'דף התוסף ב-GitHub': 'Plugin page on GitHub',
'קיצור הדרך נוצר בשולחן העבודה.': 'The desktop shortcut was created.',
'הפעולה בוטלה.': 'The action was cancelled.',
'יצירת קיצור דרך אינה נתמכת במערכת הזו.': 'Creating a shortcut is not supported on this system.',
'הכתובת הועתקה ללוח: ': 'The address was copied to the clipboard: ',
'הכתובת הועתקה ללוח:': 'The address was copied to the clipboard:',
'הכתובת הועתקה ללוח.': 'The address was copied to the clipboard.',
'הכתובת הועתקה ללוח': 'The address was copied to the clipboard',
'אל תציג מסך זה שוב': 'Don\'t show this screen again',
'אל תציג שוב': 'Don\'t show again',
'גרסה יציבה ואחרונה לתקופה הקרובה': 'stable release for the near future',
'✕ סגור': '✕ Close',
'✕ סגור מסך מלא': '✕ Exit full screen',
'סגור את ההודעה': 'Close message',
'העתק': 'Copy',
'העתק כתובת': 'Copy address',
'העתק מספר': 'Copy number',
'העתק לוח זמנים': 'Copy schedule',
'חייג': 'Dial',
'השמירה בוטלה.': 'Saving was cancelled.',
'הקובץ נשמר.': 'The file was saved.',
'השמירה לא הצליחה.': 'Saving failed.',
'ההדפסה אינה זמינה כאן.': 'Printing is not available here.',
'ייצוא PDF אינו זמין כאן.': 'PDF export is not available here.',
'שמירת דף כיוון': 'Save direction sheet',
'מכין קובץ…': 'Preparing file…',
'תצוגה מקדימה': 'Preview',
'הדפסה': 'Print',
'ייצוא PDF': 'Export PDF',
'ייצוא ל-Word': 'Export to Word',
'תצוגה מקדימה להדפסה': 'Print preview',
'סגור': 'Close',
'צור קיצור דרך בשולחן העבודה': 'Create a desktop shortcut',
'אודות וכלים': 'About and tools',
'אודות והארות': 'About & feedback',
'אודות': 'About',
'כיוון תפילה': 'Prayer Direction',
// --- Search / identify / misc v31-v42 ---
'ערכי המקדש': 'Temple values',
'ערכי המקדש — אנציקלופדיה (תוסף נפרד)': 'Temple values: encyclopedia (separate plugin)',
'מיקום מהמפה של תוסף אחר': 'Location from another plugin\'s map',
'התוסף "ערכי המקדש" לא נפתח. אם אינו מותקן — אפשר להתקין מחנות התוספים.': 'The "Temple values" plugin did not open. If it is not installed, you can install it from the plugin store.',
'לחנות': 'To the store',
'פתח את התוסף "ערכי המקדש" — כ-970 ערכים על בית המקדש': 'Open the "Temple values" plugin: about 970 entries about the Temple',
'בית המקדש': 'The Temple',
'ארכיאולוגיה — הכותל הישן': 'Archaeology: the old Kotel',
'דף הבית של עינים למקרא': 'Einayim LaMikra home page',
'עינים למקרא': 'Einayim LaMikra',
'פתח את "עינים למקרא"': 'Open Einayim LaMikra',
'🖼 פתח את "עינים למקרא"': '🖼 Open Einayim LaMikra',
'פתח בעינים למקרא את העמוד של בית המקדש': 'Open the Temple page in Einayim LaMikra',
'פתח בעינים למקרא את הארכיאולוגיה, עם תמונת הכותל הישן': 'Open the archaeology section in Einayim LaMikra, with a picture of the old Kotel',
'בתוסף "עינים למקרא" יש גלריות, מפות והסברים על הכותל, הר הבית ובית המקדש.': 'The "Einayim LaMikra" plugin has galleries, maps and explanations about the Kotel, the Temple Mount and the Temple.',
'הדפסת נוסח הקריעה': 'Print the tearing text',
'PDF עם הרקע': 'PDF with the background',
'מצב לילה': 'Night mode',
'מצב יום': 'Day mode',
'חיפוש עיר, רחוב, כביש או מקום שמור': 'Search city, street, road or saved place',
'חפש': 'Search',
'הכיוון לירושלים מ...': 'Direction to Jerusalem from...',
'מי זה?': 'Who is this?',
'תולדות גדולי ישראל': 'History of great Jewish leaders',
'ראשי תיבות': 'Abbreviations',
'לידת:': 'Born:',
'נולד:': 'Born:',
'נפטר:': 'Died:',
'מחפש באוצריא…': 'Searching in Otzaria…',
'מי זה? / פירוש ר״ת': 'Who is this? / abbreviation explanation',
'יישר את הרחוב': 'Level the street',
'להציע שליחת דיווח כשיש תקלה': 'Offer to send a report on a problem',
'להציע שליחת דיווח למפתח כשיש תקלה (פעם אחת בהפעלה, תמיד באישורך)': 'Offer to send a report to the developer on a problem (once per session, always with your approval)',
'ביישור הרחובות: ליישר לבד כל רחוב שלוחצים עליו': 'Street leveling: automatically level each street you click',
'קודם לחץ במפה על הרחוב שלידך, ואז על "יישר את הרחוב".': 'First click the street next to you on the map, then click "Level the street".',
'הרחוב שבחרת יעמוד מאוזן, והחץ יראה בכמה להסתובב ממנו': 'The chosen street will be level, and the arrow will show how much to turn from it',
'השמש': 'The sun',
'המטוס בשעה': 'The plane at',
'הצג את המיקום המשוער באותה שעה על הכדור': 'Show the approximate location at that time on the globe',
'מסלול הטיסה על כדור הארץ': 'Flight route on the globe',
'לא נמצא באוצריא פירוש או ערך עבור': 'No explanation or entry found in Otzaria for',
'הדפדפן לא נפתח.': 'The browser did not open.',
'הכתובת הועתקה ללוח:': 'The address was copied to the clipboard:',
'הכתובת:': 'Address:',
'אוצריא לא קיבלה הרשאה להתראות מערכת. ההודעה בתוך התוסף תמשיך לעבוד.': 'Otzaria did not grant notification permission. The message inside the plugin will keep working.',
'הלוח הועתק. אפשר להדביק בכל מקום.': 'The schedule was copied. You can paste it anywhere.',
'ההעתקה לא הצליחה.': 'Copy failed.',
'ההעתקה לא הצליחה. המספר: 077-693-5494': 'Copy failed. The number: 077-693-5494',
'ההעתקה לא הצליחה. המספר: *6837': 'Copy failed. The number: *6837',
'המספר 077-693-5494 הועתק ללוח.': 'The number 077-693-5494 was copied to the clipboard.',
'המספר *6837 הועתק ללוח.': 'The number *6837 was copied to the clipboard.',
'המספר הועתק ללוח.': 'The number was copied to the clipboard.',
'חיוג ישיר אינו נתמך בתוך אוצריא. אפשר להעתיק את המספר ולחייג מהטלפון.': 'Direct dialing is not supported inside Otzaria. You can copy the number and dial from your phone.',
'בחר עיר, הזן קואורדינטות או לחץ על מיקום משוער': 'Choose a city, enter coordinates or press Approximate location',
// --- v40/v41/v42 ---
'סגור את ההודעה': 'Close message',
'אודות וכלים': 'About and tools',
'חזור': 'Back',
'מפת האיכות נטענה': 'The quality map was loaded',
'אין מצפן': 'No compass',
'במטוס, בדרך ל': 'On the plane, en route to ',
'נחיתה: ': 'Landing: ',
// --- Map / files / misc errors ---
'הקובץ גדול מדי לטעינה מלאה (': 'The file is too large to load fully (',
'MB), והשרת המקומי לא תומך בקריאה בחלקים': 'MB), and the local server does not support partial reading',
'בקובץ CSV צריכות להיות עמודות lat ו-lon': 'A CSV file must have lat and lon columns',
'הקובץ הוא JSON, אבל אין בו GeoJSON ולא נמצאו בו נקודות עם קו רוחב ואורך': 'The file is JSON, but has no GeoJSON and no points with latitude and longitude',
'קובץ ZIP פגום': 'Damaged ZIP file',
'קובץ מפות מהמחשב (MBTiles, PMTiles, KML, GPX ועוד)': 'Map file from this computer (MBTiles, PMTiles, KML, GPX and more)',
'מה חדש': 'What\'s new',
'כל היכולות': 'All capabilities',
'אודות וכלים': 'About and tools',
'מיקום משוער': 'Approximate location',
'לא נמצא': 'Not found',
'אין גשר': 'No bridge',
'אחת שאלתי': 'Achat Shaalti',
'מאמת מיקום דרך Windows…': 'Getting location through Windows…',
'מיקום מ-Windows (דיוק כ-': 'Location from Windows (accuracy about ',
'המיקום של Windows כבוי (הגדרות › פרטיות ואבטחה › מיקום, כולל "גישה של אפליקציות שולחן עבודה"). בינתיים: מיקום משוער לפי רשת.': 'Windows location is off (Settings › Privacy & security › Location, including "Desktop app access"). Meanwhile: approximate location from the network.',
'מיקוד ': 'Postcode ',
' (נשלח על ידי משתמשים)': ' (sent by users)',
'המיקום הנוכחי הוא המיקוד הזה? שלח לשיפור הטבלה': 'Is the current location this postcode? Send to improve the table',
'[מיקוד] ': '[Postcode] ',
'נשלח ✓ תודה': 'Sent ✓ thanks',
'השליחה נכשלה (אין חיבור?)': 'Sending failed (no connection?)',
'המיקוד נמצא בכמה מקומות, בחר: ': 'The postcode appears in several places, choose: ',
'יש להזין מיקוד (בארץ 7 ספרות; בחו״ל כפי שהוא, למשל 11219 או N16 6XS).': 'Enter a postcode (7 digits in Israel; abroad as it is, for example 11219 or N16 6XS).',
'טבלת המיקודים אינה זמינה בגרסה זו.': 'The postcode table is not available in this version.',
'טבלת המיקודים בבנייה ותצורף בגרסה 1.3.0.': 'The postcode table is being built and will be added in version 1.3.0.',
'בארץ: 7 ספרות. בחו״ל: כפי שהוא, בריכוזי הקהילה.': 'In Israel: 7 digits. Abroad: as it is, in community centers.',
'☎ בדיקת מיקוד:': '☎ Postcode check:',
'הכיוון לירושלים מכל מקום — חוגה, מפה ומצפן, הלכות הכותל, קריעה וזכר לחורבן. עובד בלי אינטרנט.': 'The direction to Jerusalem from anywhere: dial, map and compass, laws of the Wall, tearing and remembrance of the destruction. Works offline.',
' (משוער לפי האזור)': ' (estimated by area)',
'☎ בדיקת מיקוד:': '☎ Postcode check:',
'· שלוחה 95': '· extension 95',
'בחר מיקום, תן לו שם ולחץ "שמור מיקום זה".': 'Choose a location, give it a name, and press "Save this location".',
'גופן +': 'Font +',
'גופן −': 'Font −',
'עיר ורחוב': 'City and street',
'כבישים ראשיים': 'Main roads',
'מריאנסקה לאזנה (מרינבאד)': 'Marianske Lazne (Marienbad)',
'© כל הזכויות שמורות — כיוון תפילה, תוסף לאוצריא מאת Hadabadra (חד בדרא).': '© All rights reserved. Prayer Direction, a plugin for Otzaria by Hadabadra.',
'להורדת התוסף:': 'To download the plugin:',
'חנות התוספים של אוצריא': 'Otzaria plugin store',
'שכבות מתוספים אחרים': 'Layers from other plugins',
'מקוואות': 'Mikvaot',
'מקוואות נשים, גברים וכלים ומסלול הליכה': 'Mikvaot for women, men and utensils, and a walking route',
'גבולות עירוב': 'Eruv Borders',
'מפות העירובים והאחראים בכל עיר': 'Eruv maps and contacts in each city',
'קווי עירוב (בקירוב — לפי מפת המוקד)': 'Eruv lines (approximate, from the hotline map)',
'בתוסף גבולות עירוב': 'In the Eruv Borders plugin',
'מקומות מהתנ״ך ומחז״ל, לפי תקופות': 'Places from Tanakh and the Sages, by period',
'כל תוסף מציג את השכבה שלו. הלחיצה פותחת אותו באותו מקום במפה.': 'Each plugin shows its own layer. Clicking opens it at the same place on the map.',
'שכבות בתוסף': 'Layers in this plugin',
'ביטול': 'Cancel',
'צ': 'N',
'ים המלח': 'Dead Sea', 'מנהטן': 'Manhattan', 'הר הבית': 'Temple Mount', 'אתה': 'You', 'לירושלים': 'to Jerusalem',
'מצפן המכשיר': 'Device compass',
'מצפן רגיל': 'Regular compass',
'מקום מוכר': 'Known place',
'לפי השמש': 'By the sun',
'לפי הצל': 'By the shadow',
'לפי כוכב הצפון': 'By Polaris',
'לפי הרחוב': 'By the street',
'מפת לוויין': 'Satellite map',
'זמין ביום בלבד.': 'Available by day only.',
'זמין ביום, כשהשמש לא גבוהה מדי.': 'Available by day, when the sun is not too high.',
'לא נראה בחצי הכדור הדרומי.': 'Not visible in the southern hemisphere.',
'זמין בלילה בלבד.': 'Available at night only.',
'החץ באיור = הכיוון לירושלים. האיור והמספרים מתעדכנים לפי השעה והמיקום.': 'The arrow in the drawing = the direction to Jerusalem. The drawing and numbers update with the time and location.',
'אין עיר מהרשימה בכיוון קרוב לכיוון ירושלים. אם אתה יודע לאיזה צד נמצא מקום מוכר, השווה לכיוון במפה ובחוגה.': 'No city from the list is in a direction close to Jerusalem. If you know which way a known place is, compare with the direction on the map and dial.',
'המיקום קרוב מאוד להר הבית, והכיוון משתנה בכל צעד. בחר שכונה מהרשימה או הזן קואורדינטות מדויקות.': 'The location is very close to the Temple Mount, and the direction changes with every step. Choose a neighborhood from the list or enter exact coordinates.',
'לא ניתן לזהות מיקום כרגע. בחר עיר מהרשימה או הזן קואורדינטות.': 'Cannot detect a location right now. Choose a city from the list or enter coordinates.',
'מיקום משוער לפי רשת': 'Approximate location from the network',
'יש להזין קו רוחב בין ‎-90 ל-90 וקו אורך בין ‎-180 ל-180.': 'Enter a latitude between -90 and 90 and a longitude between -180 and 180.',
'קואורדינטות ידניות': 'Manual coordinates',
'הכתובת הועתקה ללוח. אפשר להדביק אותה בדפדפן.': 'The address was copied to the clipboard. You can paste it in a browser.',
'המפה לא נפתחה. אפשר להעתיק את הכתובת לדפדפן: ': 'The map did not open. You can copy the address to a browser: ',
'יש לכתוב את תוכן ההארה.': 'Write the feedback content.',
'שליחת הארות זמינה רק מתוך אוצריא.': 'Sending feedback is available only from inside Otzaria.',
'שולח…': 'Sending…',
'נשלח. תודה!': 'Sent. Thanks!',
'נשמר ויישלח כשיהיה חיבור. תודה!': 'Saved and will be sent when there is a connection. Thanks!',
'השליחה בוטלה.': 'Sending was cancelled.',
'השליחה נכשלה. נסה שוב מאוחר יותר.': 'Sending failed. Try again later.',
'הכתובת הועתקה ללוח. אחרי ההורדה: התקנה מקובץ בחנות התוספים של אוצריא.': 'The address was copied to the clipboard. After downloading: install from file in the Otzaria plugin store.',
'חישוב: מפה': 'Calc: map',
'חישוב: כדור': 'Calc: globe',

});

// City and country names (shared with the other Hadabadra plugins)
const CITIES = {
'אביטל': 'Avital',
'אופקים': 'Ofakim',
'אזור': 'Azor',
'אילת': 'Eilat',
'אשדוד': 'Ashdod',
'אשקלון': 'Ashkelon',
'באר שבע': 'Beer Sheva',
'ביריה': 'Biria',
'בית אל': 'Beit El',
'בית שמש': 'Beit Shemesh',
'בני ברק': 'Bnei Brak',
'בת ים': 'Bat Yam',
'גבעת שמואל': 'Givat Shmuel',
'גבעתיים': 'Givatayim',
'גליל תחתון': 'Lower Galilee',
'גן יבנה': 'Gan Yavne',
'זכרון יעקב': 'Zichron Yaakov',
'חולון': 'Holon',
'חיפה': 'Haifa',
'טבריה': 'Tiberias',
'טירת כרמל': 'Tirat Carmel',
'יהוד-מונוסון': 'Yehud-Monosson',
'ייט"ב': 'Yitav',
'יצהר': 'Yitzhar',
'ירושלים': 'Jerusalem',
'כפר חב"ד': 'Kfar Chabad',
'לוד': 'Lod',
'מגדל': 'Migdal',
'מגדל העמק': 'Migdal HaEmek',
'מודיעין עילית': 'Modiin Illit',
'מודיעין-מכבים-רעות': 'Modiin-Maccabim-Reut',
'מטולה': 'Metula',
'מעלה אדומים': 'Maale Adumim',
'מעלה אפרים': 'Maale Efraim',
'מעלות-תרשיחא': 'Maalot-Tarshiha',
'נהריה': 'Nahariya',
'נוף הגליל': 'Nof HaGalil',
'נופית': 'Nofit',
'נתניה': 'Netanya',
'עלי': 'Eli',
'עפולה': 'Afula',
'עפולה עילית': 'Afula Illit',
'ערד': 'Arad',
'פתח תקווה': 'Petah Tikva',
'צפת': 'Safed',
'קרית אונו': 'Kiryat Ono',
'קרית ארבע': 'Kiryat Arba',
'קרית אתא': 'Kiryat Ata',
'קרית גת': 'Kiryat Gat',
'קרית שמואל': 'Kiryat Shmuel',
'קרית שמונה': 'Kiryat Shmona',
'רמת גן': 'Ramat Gan',
'רמת השרון': 'Ramat HaSharon',
'שכונת יעקב': 'Shchunat Yaakov',
'תל אביב-יפו': 'Tel Aviv-Yafo',
'תל מונד': 'Tel Mond',
'ראשון לציון': 'Rishon LeZion',
'תל אביב': 'Tel Aviv',
'אלעד': 'Elad',
'ביתר עילית': 'Beitar Illit',
'גבעת זאב': 'Givat Ze\'ev',
'גני תקווה': 'Ganei Tikva',
'מירון': 'Meron',
'ארצות הברית': 'USA',
'בריטניה': 'UK',
'צרפת': 'France',
'קנדה': 'Canada',
'מקסיקו': 'Mexico',
'ארגנטינה': 'Argentina',
'ברזיל': 'Brazil',
'גרמניה': 'Germany',
'רוסיה': 'Russia',
'אוקראינה': 'Ukraine',
'איטליה': 'Italy',
'ספרד': 'Spain',
'שווייץ': 'Switzerland',
'בלגיה': 'Belgium',
'הולנד': 'Netherlands',
'אוסטרליה': 'Australia',
'דרום אפריקה': 'South Africa',
'מרוקו': 'Morocco',
'קולומביה': 'Colombia',
'יפן': 'Japan',
'הודו': 'India',
'סין': 'China',
'פנמה': 'Panama',
'שוודיה': 'Sweden',
'אוסטריה': 'Austria',
'פורטוגל': 'Portugal',
'יוון': 'Greece',
'אורוגוואי': 'Uruguay',
'בלארוס': 'Belarus',
'קפריסין': 'Cyprus',
'הונגריה': 'Hungary',
'פולין': 'Poland',
'רומניה': 'Romania',
'צ\'כיה': 'Czechia',
'צ\'ילה': 'Chile',
'פרו': 'Peru',
'אוזבקיסטן': 'Uzbekistan',
'תאילנד': 'Thailand',
'טורקיה': 'Turkey',
'אירלנד': 'Ireland',
'דנמרק': 'Denmark',
'נורווגיה': 'Norway',
'פינלנד': 'Finland',
'בולגריה': 'Bulgaria',
'ליטא': 'Lithuania',
'לטביה': 'Latvia',
'אזרבייג\'ן': 'Azerbaijan',
'אסטוניה': 'Estonia',
'אקוודור': 'Ecuador',
'גאורגיה': 'Georgia',
'גואטמלה': 'Guatemala',
'דרום קוריאה': 'South Korea',
'הונג קונג': 'Hong Kong',
'הפיליפינים': 'Philippines',
'הרפובליקה הדומיניקנית': 'Dominican Republic',
'וייטנאם': 'Vietnam',
'ונצואלה': 'Venezuela',
'טאיוואן': 'Taiwan',
'מולדובה': 'Moldova',
'ניגריה': 'Nigeria',
'ניו זילנד': 'New Zealand',
'סינגפור': 'Singapore',
'סלובקיה': 'Slovakia',
'סרביה': 'Serbia',
'פרגוואי': 'Paraguay',
'קונגו': 'Congo',
'קוסטה ריקה': 'Costa Rica',
'קזחסטן': 'Kazakhstan',
'קמבודיה': 'Cambodia',
'קניה': 'Kenya',
'קרואטיה': 'Croatia',
'תוניסיה': 'Tunisia',
'ירושלים – גאולה': 'Jerusalem – Geula',
'ירושלים – רמות': 'Jerusalem – Ramot',
'ירושלים – הר נוף': 'Jerusalem – Har Nof',
'ירושלים – רמת שלמה': 'Jerusalem – Ramat Shlomo',
'ירושלים – בית וגן': 'Jerusalem – Bayit Vegan',
'ירושלים – נווה יעקב': 'Jerusalem – Neve Yaakov',
'ירושלים – גבעת שאול': 'Jerusalem – Givat Shaul',
'ירושלים – סנהדריה': 'Jerusalem – Sanhedria',
'ירושלים – קרית משה': 'Jerusalem – Kiryat Moshe',
'ירושלים – רוממה': 'Jerusalem – Romema',
'רמת בית שמש': 'Ramat Beit Shemesh',
'רכסים': 'Rechasim',
'עמנואל': 'Immanuel',
'נתיבות': 'Netivot',
'כוכב יעקב': 'Kokhav Yaakov',
'חריש': 'Harish',
'טלזסטון': 'Telzstone',
'ברוקלין – בורו פארק': 'Brooklyn – Borough Park',
'ברוקלין – וויליאמסבורג': 'Brooklyn – Williamsburg',
'לייקווד': 'Lakewood',
'מונסי': 'Monsey',
'קרית יואל': 'Kiryat Joel',
'בולטימור': 'Baltimore',
'שיקגו': 'Chicago',
'לוס אנג\'לס': 'Los Angeles',
'טורונטו': 'Toronto',
'מונטריאול': 'Montreal',
'מקסיקו סיטי': 'Mexico City',
'בואנוס איירס': 'Buenos Aires',
'מונטווידאו': 'Montevideo',
'לונדון – סטמפורד היל': 'London – Stamford Hill',
'מנצ\'סטר': 'Manchester',
'גייטסהד': 'Gateshead',
'אנטוורפן': 'Antwerp',
'פריז': 'Paris',
'ציריך': 'Zurich',
'שטרסבורג': 'Strasbourg',
'וינה': 'Vienna',
'פראג': 'Prague',
'מוסקבה': 'Moscow',
'יוהנסבורג': 'Johannesburg',
'מלבורן': 'Melbourne',
'ספסופה': 'Safsufa',
'ראש פינה': 'Rosh Pina',
'קצרין': 'Katzrin',
'ים המלח – עין בוקק': 'Dead Sea – Ein Bokek',
'הקטסקילס – סאות\' פולסבורג': 'Catskills – South Fallsburg',
'נתניה – קרית צאנז': 'Netanya – Kiryat Sanz',
'רחובות': 'Rehovot',
'קרית מלאכי': 'Kiryat Malachi',
'ברוקלין – פלטבוש': 'Brooklyn – Flatbush',
'ברוקלין – קראון הייטס': 'Brooklyn – Crown Heights',
'פאר רוקוויי': 'Far Rockaway',
'פסאיק': 'Passaic',
'קליבלנד': 'Cleveland',
'לונדון – גולדרס גרין': 'London – Golders Green',
'סרסל': 'Sercel',
'סידני': 'Sydney',
'חספין': 'Chaspin',
'עין גב': 'Ein Gev',
'מעלות': 'Maalot',
'שלומי': 'Shlomi',
'נווה אטי"ב': 'Neve Ativ',
'עין גדי': 'Ein Gedi',
'מצפה רמון': 'Mitzpe Ramon',
'ארוזה (שווייץ)': 'Arosa (Switzerland)',
'דאבוס': 'Davos',
'לוגאנו': 'Lugano',
'מיאמי ביץ\'': 'Miami Beach',
'דיל (ניו ג\'רזי)': 'Deal (New Jersey)',
'מונטיצ\'לו (הקטסקילס)': 'Monticello (Catskills)',
'בית שאן': 'Beit Shean',
'כרמיאל': 'Karmiel',
'עכו': 'Acre',
'ירוחם': 'Yeruham',
'דימונה': 'Dimona',
'יסוד המעלה': 'Yesod HaMaala',
'גינוסר': 'Ginosar',
'אמירים': 'Amirim',
'יבנאל': 'Yavneel',
'בית לחם הגלילית': 'Beit Lehem HaGlilit',
'אור הגנוז': 'Or HaGanuz',
'דלתון': 'Dalton',
'כרם בן זמרה': 'Kerem Ben Zimra',
'כפר שמאי': 'Kfar Shamai',
'אבני איתן': 'Avnei Eitan',
'נוב': 'Nov',
'אודם': 'Odem',
'חד נס': 'Had Nes',
'רמות (גולן)': 'Ramot (Golan)',
'אלוני הבשן': 'Alonei HaBashan',
'כנרת (המושבה)': 'Kinneret (moshava)',
'כפר תבור': 'Kfar Tavor',
'נווה זוהר': 'Neve Zohar',
'סנט מוריץ': 'St. Moritz',
'אנגלברג': 'Engelberg',
'צרמט': 'Zermatt',
'מריאנסקה לאזני (מרינבאד)': 'Marianske Lazne (Marienbad)',
'קרלובי וארי (קרלסבאד)': 'Karlovy Vary (Carlsbad)',
'אומן': 'Uman',
'מז\'יבוז\'': 'Mezhbizh',
'ליז\'נסק': 'Lizhensk',
'בורנמות\'': 'Bournemouth',
'ווסטקליף-און-סי': 'Westcliff-on-Sea',
'בית חלקיה': 'Beit Hilkiah',
'כל המדינות': 'All countries',
'ישראל': 'Israel',
'ירדן': 'Jordan',
'מצרים': 'Egypt',
'סודן': 'Sudan',
'אתיופיה': 'Ethiopia',
'טנזניה': 'Tanzania',
'זימבבואה': 'Zimbabwe',
'זמביה': 'Zambia',
'מוזמביק': 'Mozambique',
'אנגולה': 'Angola',
'נמיביה': 'Namibia',
'בוטסואנה': 'Botswana',
'גאנה': 'Ghana',
'סנגל': 'Senegal',
'חוף השנהב': 'Ivory Coast',
'קמרון': 'Cameroon',
'הרפובליקה הדמוקרטית של קונגו': 'DR Congo',
'רואנדה': 'Rwanda',
'מדגסקר': 'Madagascar',
'מאוריציוס': 'Mauritius',
'סיישל': 'Seychelles',
'כף ורדה': 'Cape Verde',
'גינאה המשוונית': 'Equatorial Guinea',
'גבון': 'Gabon',
'מאלי': 'Mali',
'ניז\'ר': 'Niger',
'צ\'אד': 'Chad',
'לוב': 'Libya',
'אלג\'יריה': 'Algeria',
'מאוריטניה': 'Mauritania',
'סהרה המערבית': 'Western Sahara',
'מונקו': 'Monaco',
'אנדורה': 'Andorra',
'מלטה': 'Malta',
'סן מרינו': 'San Marino',
'סלובניה': 'Slovenia',
'בוסניה והרצגובינה': 'Bosnia and Herzegovina',
'מונטנגרו': 'Montenegro',
'קוסובו': 'Kosovo',
'צפון מקדוניה': 'North Macedonia',
'אלבניה': 'Albania',
'איסלנד': 'Iceland',
'לוקסמבורג': 'Luxembourg',
'צ\'כיה': 'Czechia',
'ארה"ב': 'USA',
'צ\'ילה': 'Chile',
'בוליביה': 'Bolivia',
'גיאנה': 'Guyana',
'סורינאם': 'Suriname',
'ניקרגואה': 'Nicaragua',
'הונדורס': 'Honduras',
'אל סלוודור': 'El Salvador',
'בליז': 'Belize',
'קובה': 'Cuba',
'ג\'מייקה': 'Jamaica',
'האיטי': 'Haiti',
'איי בהאמה': 'Bahamas',
'טרינידד וטובגו': 'Trinidad and Tobago',
'ברבדוס': 'Barbados',
'צפון קוריאה': 'North Korea',
'טייוואן': 'Taiwan',
'מקאו': 'Macau',
'מונגוליה': 'Mongolia',
'לאוס': 'Laos',
'מיאנמר': 'Myanmar',
'מלזיה': 'Malaysia',
'אינדונזיה': 'Indonesia',
'ברוניי': 'Brunei',
'טימור': 'Timor',
'פקיסטן': 'Pakistan',
'בנגלדש': 'Bangladesh',
'סרי לנקה': 'Sri Lanka',
'נפאל': 'Nepal',
'בהוטן': 'Bhutan',
'מלדיבים': 'Maldives',
'סוריה': 'Syria',
'לבנון': 'Lebanon',
'עיראק': 'Iraq',
'איראן': 'Iran',
'סעודיה': 'Saudi Arabia',
'תימן': 'Yemen',
'עומאן': 'Oman',
'איחוד האמירויות': 'UAE',
'קטאר': 'Qatar',
'בחריין': 'Bahrain',
'כווית': 'Kuwait',
'אפגניסטן': 'Afghanistan',
'טורקמניסטן': 'Turkmenistan',
'טג\'יקיסטן': 'Tajikistan',
'קירגיזסטן': 'Kyrgyzstan',
'אזרבייג\'ן': 'Azerbaijan',
'ארמניה': 'Armenia',
'פיג\'י': 'Fiji',
'פפואה גינאה החדשה': 'Papua New Guinea',
'איי שלמה': 'Solomon Islands',
'ונואטו': 'Vanuatu',
'סמואה': 'Samoa',
'טונגה': 'Tonga',
'קיריבטי': 'Kiribati',
'טובאלו': 'Tuvalu',
'נאורו': 'Nauru',
'פלאו': 'Palau',
'איי מרשל': 'Marshall Islands',
'מיקרונזיה': 'Micronesia',
'איי סיישל': 'Seychelles',
'קלדוניה החדשה': 'New Caledonia',
'פולינזיה הצרפתית': 'French Polynesia',
'גوام': 'Guam',
'איי מריאנה הצפוניים': 'Northern Mariana Islands',
'סמואה האמריקנית': 'American Samoa',
'אנטארקטיקה': 'Antarctica',
'גרינלנד': 'Greenland',
'ברמודה': 'Bermuda',
'איי קיימן': 'Cayman Islands',
'איי טורקס וקאיקוס': 'Turks and Caicos Islands',
'איי הבתולה': 'Virgin Islands',
'אנגווילה': 'Anguilla',
'אנטיגואה וברבודה': 'Antigua and Barbuda',
'סנט קיטס ונוויס': 'Saint Kitts and Nevis',
'דומיניקה': 'Dominica',
'סנט לוסיה': 'Saint Lucia',
'סנט וינסנט': 'Saint Vincent',
'גרנדה': 'Grenada',
'קוראסאו': 'Curacao',
'ארובה': 'Aruba',
'בונייר': 'Bonaire',
'סבא': 'Saba',
'סנט מארטן': 'Sint Maarten',
'סנט ברתלמי': 'Saint Barthelemy',
'סנט מרטין': 'Saint Martin',
'איי פוקלנד': 'Falkland Islands',
'איי ג\'ורג\'יה': 'South Georgia',
'האייר': 'Heard Island',
'טריסטן דה קוניה': 'Tristan da Cunha',
'איי קוק': 'Cook Islands',
'ניואה': 'Niue',
'טוקלאו': 'Tokelau',
'ווליס ופוטונה': 'Wallis and Futuna',
'נורפוק': 'Norfolk Island',
'כריסמס': 'Christmas Island',
'איי קוקוס': 'Cocos Islands',
'האיי התעלה': 'Channel Islands',
'האי מאן': 'Isle of Man',
'הוותיקן': 'Vatican',
'פאלאס': 'Palau',
};

// --- Added in 5.7.3 ---
Object.assign(BASE, {
 "מפת רקע איכותית מקובץ מפות (למשל מפת ישראל)": "Quality background map from a map file (for example, a map of Israel)",
 "במחשב בלי אינטרנט": "On a computer without internet",
 "מדינה": "Country",
 "הביקורים שלי בכותל": "My Kotel visits",
 "עוד לא נרשם ביקור.": "No visit recorded yet.",
 "✔ הייתי בכותל היום": "✔ I was at the Kotel today",
 "תאריך אחר:": "Another date:",
 "הוסף": "Add",
 "תזכורת 30 יום אחרי הביקור האחרון (הודעת מערכת של אוצריא)": "Reminder 30 days after the last visit (Otzaria system notification)",
 "📅 שליחה ללוח השנה של אוצריא": "📅 Send to the Otzaria calendar",
 "קובץ ליומן חיצוני (.ics)": "File for an external calendar (.ics)",
 "כל הביקורים": "All visits",
 "התזכורת עוזרת לזכור את ענין הקריעה כשעברו שלושים יום. מתי חייבים ומי פטור (למשל תושבי ירושלים) — ראו בכפתור \"זכר לחורבן\", ובשאלה מעשית יש לשאול רב.": "The reminder helps you remember the tearing (keriah) after thirty days. For who is obligated and who is exempt (for example, residents of Jerusalem) see \"Remembrance of the destruction\", and ask a rabbi for practical questions.",
 "תמונות והסברים על הכותל ובית המקדש": "Pictures and explanations of the Kotel and the Beit HaMikdash",
 "בתוסף \"עינים למקרא\" יש גלריות, מפות והסברים על הכותל, הר הבית ובית המקדש.": "The \"Einayim LaMikra\" plugin has galleries, maps and explanations of the Kotel, the Temple Mount and the Beit HaMikdash.",
 "🖼 פתח את \"עינים למקרא\"": "🖼 Open \"Einayim LaMikra\"",
 "הביקור האחרון:": "Last visit:",
 "עברו שלושים יום.": "Thirty days have passed.",
 "כיוון התפילה לירושלים": "Prayer direction to Jerusalem",
 "המיקום": "Location",
 "). החישוב אל הר הבית; בשאלה מעשית יש להתייעץ עם רב.": "). Calculated to the Temple Mount; for practical questions consult a rabbi.",
});

Object.assign(BASE, {
 "קבע נחיתה לפי ההערכה": "Set landing by the estimate",
 "(הזמן בפועל תלוי ברוחות ובנתיב)": "(actual time depends on winds and route)",
 "זמני היום במיקום הנוכחי": "Zmanim at the current location",
 "לאורך הטיסה": "Along the flight",
 "לאורך הטיסה (מהעדכון האחרון)": "Along the flight (from the last update)",
 "חצות היום (השמש בשיאה)": "Midday (sun at its highest)",
 "שקיעה": "Sunset",
 "צאת הכוכבים (8.5°)": "Nightfall (8.5°)",
 "עלות השחר (16.1°)": "Dawn (16.1°)",
 "הנץ החמה": "Sunrise",
 "סוף זמן קריאת שמע (מג״א)": "Latest Shema (Magen Avraham)",
 "סוף זמן קריאת שמע (גר״א)": "Latest Shema (Gra)",
 "סוף זמן תפילה (גר״א)": "Latest Tefila (Gra)",
 "ישר לפנים": "straight ahead",
 "מאחור": "behind",
 "אין שינוי בשעות הקרובות.": "No change in the coming hours.",
 "אין זריחה, שקיעה או צאת הכוכבים בזמן הטיסה.": "No sunrise, sunset or nightfall during the flight.",
 "הטיסה הסתיימה לפי השעות שהוזנו.": "The flight has ended according to the times entered.",
 "✈ מצב טיסה פעיל · יציאה": "✈ Flight mode on · Exit",
 "עצירת המעקב וחזרה למיקום שלך": "Stop tracking and return to your location",
 "יצאת ממצב טיסה. הכיוון חוזר למיקום שלך (המקום שנבחר לפני הטיסה).": "You left flight mode. The direction returns to your location (the place chosen before the flight).",
 "לא זוהה מקום היציאה או הנחיתה. בחר מהרשימה, או הקלד קואורדינטות (למשל 40.64, -73.78).": "Departure or arrival place not recognized. Choose from the list, or type coordinates (e.g. 40.64, -73.78).",
 "שעת הנחיתה צריכה להיות אחרי שעת היציאה.": "Landing time must be after departure time.",
 "טיסה ארוכה מ-22 שעות? כדאי לבדוק את התאריכים.": "A flight longer than 22 hours? Check the dates.",
 "שעת הנחיתה המעודכנת צריכה להיות מאוחרת מעכשיו.": "The updated landing time must be later than now.",
 "עודכן.": "Updated.",
 "הלוח הועתק. אפשר להדביק בכל מקום.": "The schedule was copied. You can paste it anywhere.",
 "ההעתקה לא הצליחה.": "Copying failed.",
});

Object.assign(BASE, {
 "הצג המלצות": "Show recommendations",
 "הודעה קטנה על \"אחת שאלתי\", לכל היותר פעם בשבוע": "A small note about \"Achat Shaalti\", at most once a week",
});

var KTW = {}, tstr = s => s;
// --- Dynamic patterns (templates) ---
const HE_DIR = { 'צפון': 'north', 'צפון-מזרח': 'northeast', 'צפון־מזרח': 'northeast', 'צפון מזרח': 'northeast', 'מזרח': 'east', 'דרום-מזרח': 'southeast', 'דרום־מזרח': 'southeast', 'דרום מזרח': 'southeast', 'דרום': 'south', 'דרום-מערב': 'southwest', 'דרום־מערב': 'southwest', 'דרום מערב': 'southwest', 'מערב': 'west', 'צפון-מערב': 'northwest', 'צפון־מערב': 'northwest', 'צפון מערב': 'northwest' };
const WD_EN = { 'ראשון': 'Sunday', 'שני': 'Monday', 'שלישי': 'Tuesday', 'רביעי': 'Wednesday', 'חמישי': 'Thursday', 'שישי': 'Friday', 'שבת': 'Saturday' };
const MON_EN = { 'תשרי': 'Tishrei', 'חשון': 'Cheshvan', 'מרחשון': 'Cheshvan', 'כסלו': 'Kislev', 'טבת': 'Tevet', 'שבט': 'Shevat', 'אדר': 'Adar', 'אדר א': 'Adar I', 'אדר ב': 'Adar II', 'ניסן': 'Nisan', 'אייר': 'Iyar', 'סיון': 'Sivan', 'תמוז': 'Tamuz', 'אב': 'Av', 'אלול': 'Elul' };
const PAR_EN = { 'בראשית': 'Bereshit', 'נח': 'Noach', 'לך לך': 'Lech Lecha', 'וירא': 'Vayera', 'חיי שרה': 'Chayei Sarah', 'תולדות': 'Toldot', 'ויצא': 'Vayetze', 'וישלח': 'Vayishlach', 'וישב': 'Vayeshev', 'מקץ': 'Miketz', 'ויגש': 'Vayigash', 'ויחי': 'Vayechi', 'שמות': 'Shemot', 'וארא': 'Vaera', 'בא': 'Bo', 'בשלח': 'Beshalach', 'יתרו': 'Yitro', 'משפטים': 'Mishpatim', 'תרומה': 'Terumah', 'תצוה': 'Tetzaveh', 'כי תשא': 'Ki Tisa', 'ויקהל': 'Vayakhel', 'פקודי': 'Pekudei', 'ויקרא': 'Vayikra', 'צו': 'Tzav', 'שמיני': 'Shemini', 'תזריע': 'Tazria', 'מצרע': 'Metzora', 'אחרי מות': 'Acharei Mot', 'קדשים': 'Kedoshim', 'אמר': 'Emor', 'בהר': 'Behar', 'בחקתי': 'Bechukotai', 'במדבר': 'Bamidbar', 'נשא': 'Naso', 'בהעלתך': 'Beha\'alotcha', 'שלח': 'Shelach', 'קרח': 'Korach', 'חקת': 'Chukat', 'בלק': 'Balak', 'פינחס': 'Pinchas', 'מטות': 'Matot', 'מסעי': 'Masei', 'דברים': 'Devarim', 'ואתחנן': 'Vaetchanan', 'עקב': 'Ekev', 'ראה': 'Re\'eh', 'שופטים': 'Shoftim', 'כי תצא': 'Ki Tetze', 'כי תבוא': 'Ki Tavo', 'נצבים': 'Nitzavim', 'וילך': 'Vayelech', 'האזינו': 'Haazinu', 'וזאת הברכה': 'Vezot Haberakhah' };
const GEM = { 'א': 1, 'ב': 2, 'ג': 3, 'ד': 4, 'ה': 5, 'ו': 6, 'ז': 7, 'ח': 8, 'ט': 9, 'י': 10, 'כ': 20, 'ל': 30, 'מ': 40, 'נ': 50, 'ס': 60, 'ע': 70, 'פ': 80, 'צ': 90, 'ק': 100, 'ר': 200, 'ש': 300, 'ת': 400 };
function gemVal(t) {
  let s = String(t || '').replace(/[׳״'"\s]/g, ''), n = 0;
  if (s === 'טו') return 15; if (s === 'טז') return 16;
  for (const ch of s) n += GEM[ch] || 0;
  return n;
}
const trZman = s => KTW[s] || s;
// כיוון עם קיצור בסוגריים: "צפון-מזרח (NE)"
const dirEn = d => String(d).replace(/^([^(]+?)( \(.*\))?$/, (x, a, b) => (HE_DIR[a] || a) + (b || ''));
const P = [
  [/^המיקום בשולי האזור המובנה "(.*)", ולכן חלק מהרחובות סביבך עשויים לחסור\. אפשר להוריד את האזור המדויק בכפתור שבהגדרות\.$/, (m, n) => 'You are at the edge of the built-in area "' + (tstr(n) || n) + '", so some streets around you may be missing. You can download the exact area with the button in Settings.'],
  [/^ירושלים בערך בכיוון (.+)\.$/, (m, dir) => 'Jerusalem is roughly in the direction of ' + (tstr(dir) || dir) + '.'],
  [/^(\d+) מ׳ לרוחב$|^(\d+) מ' לרוחב$/, (m, a, b) => (a || b) + ' m across'],
  [/^\((?:היום|לפני (\d+) ימים)\)\.$/, (m, d) => d ? '(' + d + ' days ago).' : '(today).'],
  [/^שלושים יום ימלאו ב-(.+)\.$/, 'Thirty days will be complete on $1.'],
  [/^שיטת החישוב: (.+)$/, 'Method: $1'],
  [/^(\d+)° מהצפון · (\S+) \((.+)\)$/, (m, d, dir, abbr) => d + '° from north · ' + (HE_DIR[dir] || dir) + ' (' + abbr + ')'],
  [/^במפה: הנקודה השחורה היא המקום, והקו המקווקו מוביל לכיוון ירושלים\. הודפס ב-([\d./]+) מתוך התוסף "כיוון תפילה" לאוצריא \(להורדה מחנות התוספים:$/, 'On the map the black dot is the place, and the dashed line leads toward Jerusalem. Printed on $1 from the "Prayer Direction" plugin for Otzaria (download from the plugin store:'],
  // Hebrew date from modern.js: "יום רביעי · כ׳ בטבת תשפ״ז" / "... · פרשת X"
  [/^יום (ראשון|שני|שלישי|רביעי|חמישי|שישי|שבת) · ([א-ת׳״]+) (ב?[א-ת]+(?: [א-ת]+)?) ([א-ת׳״]+)( · פרשת (.+))?$/, (m, wd, d, mon, yr, p, par) => {
    const mo = mon.replace(/^ב/, '');
    return WD_EN[wd] + ' · ' + gemVal(d) + ' ' + (MON_EN[mo] || mo) + ' ' + (gemVal(yr) ? 5000 + gemVal(yr) % 5000 : yr) + (par ? ' · Parashat ' + (PAR_EN[par] || par) : '');
  }],
  // Version strings
  [/^גרסה ([\d.]+) — גרסה יציבה ואחרונה לתקופה הקרובה$/, 'Version $1 — stable release for the near future'],
  [/^גרסה ([\d.]+)$/, 'Version $1'],
  // Flight alert / status
  [/^✈ (.+) בעוד ([^ ]+) דק׳$/, (m, z, n) => '✈ ' + trZman(z) + ' in ' + n + ' min'],
  [/^(.+) בעוד ([^ ]+) דק׳ \(([^)]+)\)$/, (m, z, n, tm) => trZman(z) + ' in ' + n + ' min (' + tm + ')'],
  [/^בשעה ([^ ]+) \(שעון המכשיר\), לפי מיקום המטוס המשוער\. כיוון תפילה$/, 'At $1 (device clock), by the estimated plane location. Prayer Direction'],
  [/^לפני ההמראה \(עוד (\d+) דק׳\)\. המיקום: נקודת היציאה\.$/, 'Before takeoff (in $1 min). Location: departure point.'],
  [/^באוויר: (\d+)% מהדרך, נותרו כ-(\d+) דק׳\.$/, 'In the air: $1% of the way, about $2 min left.'],
  [/^ ?· גובה (משוער )?([\d,.\u200f]+) מ׳ \(([\d,.\u200f]+) רגל\)$/, (m, est, mt, ft) => ' · Altitude ' + (est ? 'estimated ' : '') + mt + ' m (' + ft + ' ft)'],
  [/^מיקום משוער: ([^·]+) · כיוון הטיסה (\d+)° \(([^()]+(?: \([^)]*\))?)\)(.*)$/, (m, ll, deg, dir, alt) => { const ta = alt ? (tstr(alt.trim()) || alt) : ''; return 'Approximate location: ' + ll + ' · Flight direction ' + deg + '° (' + dirEn(dir) + ')' + (ta && ' ' + ta.trim()); }],
  [/^ירושלים: (.+)$/, (m, x) => 'Jerusalem: ' + (tstr(x) || x)],
  [/^(אתמול|מחר) (.+)$/, (m, w, t) => (w === 'מחר' ? 'Tomorrow ' : 'Yesterday ') + t],
  [/^מהצפון: (\d+)° · ([^.]+)\. מרחק: ([^ ]+) ק״מ\.$/, (m, deg, dir, km) => 'From north: ' + deg + '° · ' + dirEn(dir) + '. Distance: ' + km + ' km.'],
  [/^השעות לפי השעון במכשיר שלך\. חישוב משוער .*בדיוק של דקות ספורות\. (.*) האם להתחשב בגובה המטוס, ובכלל הזמנים בטיסה, היא שאלה לרב\.$/, (m, sun) => 'Times are by the clock on your device. Estimated calculation (approximate route through the takeoff and landing paths, slow climb and descent), accurate to a few minutes. ' + (/פני הקרקע/.test(sun) ? 'Sunrise and sunset are by the ground level below the plane.' : 'Sunrise and sunset are by the aircraft altitude at each moment.') + ' Whether to take the altitude into account, and zmanim in flight in general, is a question for a rabbi.'],
  [/^מרחק: ([^ ]+) ק״מ · זמן טיסה משוער: כ-(\d+):(\d+) שעות$/, 'Distance: $1 km · Estimated flight time: about $2:$3 hours'],
  [/^(\d+)° מימין לכיוון הטיסה$/, '$1° right of flight direction'],
  [/^(\d+)° משמאל לכיוון הטיסה$/, '$1° left of flight direction'],
  [/^(.+) \(בכיוון השעה (\d+)\)$/, (m, side, clk) => { const r = tstr(side) || side; return r + ' (at ' + clk + ' o\'clock)'; }],
  [/^טיסה מ(.+) ל(.+) · המראה (.+) · נחיתה (.+) \(שעון המכשיר\)$/, 'Flight from $1 to $2 · Takeoff $3 · Landing $4 (device clock)'],
  [/^(.+) \(מהעדכון האחרון\)$/, '$1 (from the last update)'],
  [/^(.+) בעוד (\d+) דק׳ \(([^)]+)\)$/, (m, z, n, tm) => trZman(z) + ' in ' + n + ' min (' + tm + ')'],
  // Salaam extras
  [/^✡ (.+): (.+) ממך, לכיוון (.+)\.$/, (m, nm, dist, dir) => '✡ ' + nm + ': ' + dist + ' from you, toward ' + (HE_DIR[dir] || dir) + '.'],
  [/^במקום שלך: הקו הקצר (\d+)°, הכיוון הקבוע (\d+)° \(מהצפון, עם כיוון השעה\)\.(.*)$/, (m, a, b, tail) => 'At your place: shortest line ' + a + '°, fixed bearing ' + b + '° (from north, clockwise).' + (tail ? ' ' + (tstr(tail.trim()) || tail.trim()) : '')],
  [/^המיקוד (.+) לא נמצא בטבלה\. נסה קואורדינטות או בחירת עיר\.$/, 'Postcode $1 was not found in the table. Try coordinates or choosing a city.'],
  [/^לפי לוח השנה: (.+)$/, 'By the calendar: $1'],
  [/^עבור אל (.+)$/, 'Go to $1'],
  [/^מחק את (.+)$/, 'Delete $1'],
  [/^קורא את (.+) מתוך (.+)…$/, 'Reading $1 from $2…'],
  [/^לא נמצא באוצריא פירוש או ערך עבור "(.+)"\.$/, 'No explanation or entry found in Otzaria for "$1".'],
  [/^לא נמצא באוצריא פירוש או ערך עבור (.+)$/, 'No explanation or entry found in Otzaria for $1'],
  [/^כיוון תפילה · (\d+)°$/, 'Prayer Direction · $1°'],
  [/^כיוון תפילה\nהכיוון לירושלים: (\d+)° מהצפון$/, 'Prayer Direction\nDirection to Jerusalem: $1° from north'],
  [/^כיוון תפילה: (.+)$/, 'Prayer Direction: $1'],
  [/^מפה מאוחדת: (.+)$/, 'Unified map: $1'],
  [/^(\d+)° מהצפון · (.+)$/, (m, d, dir) => d + '° from north · ' + (HE_DIR[dir] || dir)],
  [/^מקום שמור: (.+)$/, 'Saved place: $1'],
  [/^הכתובת הועתקה ללוח: (.+)$/, 'The address was copied to the clipboard: $1'],
  [/^המיקוד (.+) הועתק ללוח\.$/, 'Postcode $1 was copied to the clipboard.'],
  [/^המיקוד (.+) נמצא בכמה מקומות, בחר: $/, 'Postcode $1 appears in several places, choose: '],
  [/^המספר (.+) הועתק ללוח\.$/, 'The number $1 was copied to the clipboard.'],
  [/^השליחה לא נשלחה: (.+)$/, 'Sending failed: $1'],
  [/^המיקום: (.+)$/, 'Location: $1'],
  [/^השיטה: (.+)$/, 'Method: $1'],
  [/^גרסה (.+) — גרסה יציבה ואחרונה לתקופה הקרובה$/, 'Version $1 — stable release for the near future'],
  [/^נשמר(ו)? (.+) קבצים ✓ — טוען מחדש…$/, 'Saved $2 files ✓ — reloading…'],
  [/^שמורים בתוסף: (.+)$/, 'Saved in the plugin: $1'],
  [/^טיסה מ(.+) ל(.+)$/, 'Flight from $1 to $2'],
  [/^(\d+) שעות$/, '$1 hours'],
  [/^(.+) שעות$/, '$1 hours'],
  [/^(\d+) דק׳$/, '$1 min'],
  [/^(\d+) ק״מ$/, '$1 km'],
  [/^(\d+) מ׳$/, '$1 m'],
  // ── inline script: location line, ways, feedback ──
  [/^([^:]+): ([\-\d.]+)°, ([\-\d.]+)°(.*)$/, (m, lab, la, lo, rest) => {
    let r = rest;
    r = r.replace(/ \(דיוק כ-([\d.]+) (מ'|ק"מ)\)/, (x, n, u) => ' (accuracy about ' + n + (u === "מ'" ? ' m' : ' km') + ')');
    r = r.replace(/ — באזור (.+)$/, (x, a) => ' — in the area of ' + (KTW[a] || CITIES[a] || a));
    r = r.replace(/ — העיר הקרובה מהרשימה: (.+) \((\d+) ק"מ\)$/, (x, c, d) => ' — nearest city from the list: ' + (KTW[c] || CITIES[c] || c) + ' (' + d + ' km)');
    r = r.replace(/ — (הים|מנהטן)$/, (x, c) => ' — ' + ({ 'הים': 'the sea', 'מנהטן': 'Manhattan' }[c] || c));
    r = r.replace(/מרחק מירושלים: ([\d,.\u200f]+) ק"מ \(לאורך הכיוון הקבוע\)/, 'Distance from Jerusalem: $1 km (along the fixed bearing)');
    r = r.replace(/מרחק מירושלים: ([\d,.\u200f]+) ק"מ \(בקו הקצר\)/, 'Distance from Jerusalem: $1 km (shortest line)');
    r = r.replace(/^ — (.+)$/, (x, p) => { const q = tstr(p); return ' — ' + (q || p); });
    const mine = typeof places !== 'undefined' && places.some(p => p.n === lab);
    return (mine ? lab : KTW[lab] || CITIES[lab] || lab.replace(/^במטוס, בדרך ל/, 'In flight to ').replace(/^נחיתה: /, 'Landing: ')) + ': ' + la + '°, ' + lo + '°' + r;
  }],
  [/^לוח השנה: (.+)$/, 'Calendar: $1'],
  [/^החוגה מסתובבת עם המכשיר וכבר מתוקנת לסטייה המגנטית \(([\d.\-]+)°\)\. החזק את המכשיר שטוח, הרחק ממתכת ומרמקולים, ועמוד בכיוון החץ\.$/, 'The dial turns with the device and is already corrected for magnetic declination ($1°). Hold the device flat, away from metal and speakers, and stand facing the arrow.'],
  [/^החזק את המצפן שטוח, חכה שהמחט תתייצב\. סובב את עצמך עד שהמחט מצביעה על צפון, ואז פנה (\d+)° בכיוון השעון\. המספר כבר כולל תיקון לסטייה המגנטית במקומך\.$/, 'Hold the compass flat and wait for the needle to settle. Turn yourself until the needle points north, then turn $1° clockwise. The number already includes magnetic declination correction at your place.'],
  [/^לפי מקום מוכר: ירושלים בערך בכיוון (.+)\.$/, 'By known place: Jerusalem is roughly in the direction of $1.'],
  [/^לפי מקום מוכר: פנה לכיוון (.+) והסתובב עוד (\d+)° (ימינה|שמאלה)\.$/, (m, dir, deg, side) => 'By known place: turn toward ' + (KTW[dir] || CITIES[dir] || dir) + ' and turn another ' + deg + '° ' + (side === 'ימינה' ? 'right' : 'left') + '.'],
  [/^(?:זה הכיוון|הסתובב (\d+)° (ימינה|שמאלה))$/, (m, deg, side) => deg ? 'Turn ' + deg + '° ' + (side === 'ימינה' ? 'right' : 'left') : 'That is the direction'],
  [/^השמש מסומנת בעיגול הזהוב שבחוגה\. בלי להביט ישירות בשמש, עמוד כשהיא מולך\. (.+)\.( כרגע השמש כמעט מעל הראש, ולכן קשה לדעת לאיזה צד היא נוטה\.)?$/, (m, turn, extra) => 'The sun is marked by the gold circle on the dial. Without looking directly at the sun, stand with it in front of you. ' + (tstr(turn) || turn) + '.' + (extra ? ' Right now the sun is almost overhead, so it is hard to tell which side it leans to.' : '')],
  [/^עמוד כך שהצל שלך נופל ישר לפניך\. (.+)\.$/, (m, turn) => 'Stand so that your shadow falls straight in front of you. ' + (tstr(turn) || turn) + '.'],
  [/^מצא את העגלה הגדולה \(שבעה כוכבים בצורת מצקת\)\. המשך את הקו שבין שני הכוכבים שבקצה ה"מצקת" כחמש פעמים את המרחק ביניהם, ותגיע לכוכב הצפון\. עמוד מולו\. (.+)\.$/, (m, turn) => 'Find the Big Dipper (seven stars shaped like a ladle). Extend the line between the two stars at the end of the ladle about five times their distance, and you reach Polaris. Stand facing it. ' + (tstr(turn) || turn) + '.'],
  [/^הזז את המחוון שמתחת לחוגה עד ש(.+)\. מאותו רגע החץ מצביע לירושלים\.$/, (m, what) => 'Move the slider under the dial until ' + (what === 'העיגול הזהוב מכוון לשמש האמיתית' ? 'the gold circle points to the real sun' : what === 'האות צ מכוונת לצפון, למשל לכוכב הצפון' ? 'the N mark points north, for example to Polaris' : what) + '. From then on the arrow points to Jerusalem.'],
  [/^בחר בתצוגת המפה "הרחובות סביבי" ולחץ על הרחוב שלידך\. אחרי הורדה אחת האזור עובד גם בלי אינטרנט \(ראה "הגדרות"\)\.$/, 'Choose "Streets around me" in the map view and click the street next to you. After one download the area works offline too (see "Settings").'],
  [/^דורש אינטרנט\. במפה הצפון למעלה, והכיוון הוא (\d+)° בכיוון השעון מהצפון\. התאם אותו לרחוב או לבניין שאתה מזהה סביבך\.$/, 'Requires internet. On the map north is up, and the direction is $1° clockwise from north. Match it to the street or building you recognize around you.'],
  [/^\(כאן ההפרש בין השיטות ([\d.]+)° בלבד — כמעט זהה\)$/, 'Here the difference between the methods is only $1° — almost the same'],
  [/^\(הפרש בין השיטות: (\d+)°\)$/, 'Difference between the methods: $1°'],
  [/^פנה לכיוון (.+) והסתובב עוד (\d+)° (ימינה|שמאלה)\.$/, (m, dir, deg, side) => 'Turn toward ' + (KTW[dir] || CITIES[dir] || dir) + ' and turn another ' + deg + '° ' + (side === 'ימינה' ? 'right' : 'left') + '.'],
  [/^פנים לכיוון (.+) \((\d+)° מהצפון\)$/, (m, dir, d) => 'Face ' + (KTW[dir.split(' ')[0]] || dir) + ' (' + d + '° from north)']
];

(function () {
  'use strict';
  const KEY = 'kivun-lang', CHOICES = ['auto', 'he', 'en'];
  const W = Object.assign({}, BASE, CITIES);
  const enDir = b => ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][Math.round(b / 45) % 8];
  const HE = '[\\u05d0-\\u05ea\\u05f3\\u05f4"\\\'\\s()\\-]{1,40}';
  const trStr = s => {
    const t = String(s || '').trim();
    if (!t || !/[\u0590-\u05ea]/.test(t)) return null;
    if (W[t]) return W[t];
    if (t.length > 420) return null;
    for (const [re, to] of P) {
      if (re.test(t)) {
        const r = typeof to === 'function' ? t.replace(re, to) : t.replace(re, to);
        if (r !== t) return r;
      }
    }
    return null;
  };
  KTW = W; tstr = trStr;
  const tr = s => {
    if (typeof s !== 'string') return null;
    const t = s.trim(); if (!t) return null;
    const r = trStr(t); if (r == null) return null;
    return s.replace(t, r);
  };
  const ATTRS = ['title', 'placeholder', 'aria-label', 'alt'];
  const SKIP = 'script,style,textarea,#news,#kotelBody,#kriaBody,#zecherBody,#tfTitle,#tfText,#stEmb,#wall,.hbrh-ov';
  // הטקסט המקורי נשמר לכל צומת; אם הקוד כתב מאז טקסט אחר, לא מחזירים את הישן
  const ORIG = new WeakMap();
  function keep(node, k, cur, next) {
    let m = ORIG.get(node); if (!m) ORIG.set(node, m = {});
    m[k] = { o: m[k] && m[k].t === cur ? m[k].o : cur, t: next };
  }
  function setText(n, next) { keep(n, 'text', n.nodeValue, next); n.nodeValue = next; }
  function restore() {
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = document.body; n; n = tw.nextNode()) {
      const m = ORIG.get(n); if (!m) continue;
      for (const k in m) {
        if (k === 'text') { if (n.nodeValue === m[k].t) n.nodeValue = m[k].o; }
        else if (n.getAttribute(k) === m[k].t) n.setAttribute(k, m[k].o);
      }
      ORIG.delete(n);
    }
  }
  function apply(root) {
    if (window.LANG !== 'en' || !root) return;
    try {
      if (root.nodeType === 3) { const p = root.parentElement; if (!p || p.closest(SKIP)) return; const r = tr(root.nodeValue); if (r != null) setText(root, r); return; }
      if (root.nodeType !== 1 && root.nodeType !== 9) return;
      const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [];
      while (tw.nextNode()) nodes.push(tw.currentNode);
      for (const n of nodes) {
        const p = n.parentElement; if (!p || p.closest(SKIP)) continue;
        if (p.tagName === 'OPTION' && p.closest('#pl') && p.getAttribute('value')) continue;
        if (p.closest('.mu-g')) { const g = { 'מ': 'M', 'ע': 'E', 'ת': 'T' }[n.nodeValue.trim()]; if (g && n.nodeValue.trim() !== g) setText(n, n.nodeValue.replace(n.nodeValue.trim(), g)); continue; }
        const r = tr(n.nodeValue); if (r != null && r !== n.nodeValue) setText(n, r);
      }
      const els = root.querySelectorAll ? [...root.querySelectorAll('[title],[placeholder],[aria-label],[alt]')] : [];
      if (root.matches && root.matches('[title],[placeholder],[aria-label],[alt]')) els.push(root);
      for (const el of els) {
        if (el.closest(SKIP) && !(el.tagName === 'TEXTAREA' && !el.parentElement.closest(SKIP))) continue;
        for (const a of ATTRS) { const v = el.getAttribute(a); if (!v) continue; const r = tr(v); if (r != null && r !== v) { keep(el, a, v, r); el.setAttribute(a, r); } }
      }
    } catch (e) { /* תרגום לא שובר את התוסף */ }
  }
  let observer = null;
  function watch() {
    if (observer || typeof MutationObserver === 'undefined' || !document.body) return;
    let busy = false;
    observer = new MutationObserver(ms => {
      if (busy) return; busy = true;
      try {
        for (const m of ms) {
          if (m.type === 'attributes') apply(m.target);
          else if (m.type === 'characterData') { if (m.target && m.target.parentElement) apply(m.target.parentElement); }
          else for (const n of m.addedNodes) { if (n.nodeType === 1) apply(n); else if (n.nodeType === 3 && n.parentElement) apply(n.parentElement); }
        }
      } finally { busy = false; }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  function unwatch() { if (observer) { observer.disconnect(); observer = null; } }

  function syncUi() {
    const b = document.getElementById('bLang');
    if (b) {
      const tx = window.LANG === 'en' ? 'ע' : 'E';
      if (b.textContent !== tx) b.textContent = tx;
      if (b.title !== 'English / עברית' && b.title !== 'English / Hebrew') b.title = 'English / עברית';
      const al = b.getAttribute('aria-label');
      if (al !== 'English / עברית' && al !== 'English / Hebrew') b.setAttribute('aria-label', 'English / עברית');
    }
    const s = document.getElementById('setUiLangSelect');
    if (s && s.value !== choice) s.value = choice;
  }
  function paintLangRow() {
    const body = document.getElementById('about') || document.getElementById('set');
    if (!body) return;
    if (body.querySelector('#setUiLangWrap')) { syncUi(); return; }
    const d = document.createElement('div');
    d.className = 'setrow lang-set'; d.id = 'setUiLangWrap';
    d.style.cssText = 'display:flex;align-items:center;gap:.6em;flex-wrap:wrap;margin:.3rem 0';
    d.innerHTML = '<label for="setUiLangSelect" style="font-weight:600">שפת ממשק</label>' +
      '<select id="setUiLangSelect" aria-label="בחירת שפת ממשק" style="font:inherit;padding:.3em .5em;border-radius:var(--radius-md,.5rem);color:var(--color-on-surface);background:var(--color-surface);border:1px solid var(--color-outline)">' +
      '<option value="auto">לפי אוצריא (ברירת מחדל)</option><option value="he">עברית</option><option value="en">English</option></select>';
    const head = body.querySelector(':scope > .pnlHd');
    if (head) head.after(d); else body.prepend(d);
    syncUi();
  }
  function applyLang(next) {
    const en = next === 'en', was = window.LANG === 'en';
    window.LANG = en ? 'en' : 'he';
    const h = document.documentElement; h.lang = en ? 'en' : 'he'; h.dir = en ? 'ltr' : 'rtl';
    if (en) {
      document.title = 'Prayer Direction';
      apply(document.body);
      watch();
    } else {
      unwatch();
      if (was) { document.title = heTitle; restore(); }
    }
    syncUi();
    try { if (typeof pos !== 'undefined' && pos && typeof draw === 'function') draw(); } catch (e) {}
    try { if (typeof pos !== 'undefined' && pos && typeof map === 'function' && !document.getElementById('map').hidden) map(); } catch (e) {}
    try { const pr = document.getElementById('pray'); if (was !== en && pr && !pr.hidden && typeof prayDraw === 'function') prayDraw(); } catch (e) {}
  }
  let choice = 'auto', bootLang = null, heTitle = '';
  const norm = v => (/^en/i.test(String(v || '')) ? 'en' : 'he');
  const hasOtz = () => !!(window.Otzaria && typeof window.Otzaria.call === 'function');
  const unwrap = r => (r && r.data !== undefined ? r.data : r);
  function readChoice() { try { const v = localStorage.getItem(KEY); return CHOICES.indexOf(v) >= 0 ? v : 'auto'; } catch (e) { return 'auto'; } }
  // באוצריא הבחירה נשמרת באחסון התוסף (כך גם בגרסאות הקודמות)
  async function readStored() {
    if (!hasOtz()) return null;
    try { const v = unwrap(await window.Otzaria.call('storage.get', { key: KEY })); return CHOICES.indexOf(v) >= 0 ? v : null; } catch (e) { return null; }
  }
  function otzLangOf(v) {
    if (!v) return null;
    if (typeof v === 'object') v = v.language || v.locale || v.lang || v.languageCode || v.value;
    return typeof v === 'string' ? (/^en/i.test(v) ? 'en' : /^(he|iw)/i.test(v) ? 'he' : null) : null;
  }
  async function otzariaLang() {
    for (const [m, a] of [['settings.get', { key: 'language' }], ['settings.get', { key: 'locale' }], ['app.getLocale', {}]]) {
      try { const l = otzLangOf(unwrap(await window.Otzaria.call(m, a))); if (l) return l; } catch (e) {}
    }
    return null;
  }
  // בתוך אוצריא, שפה לא ידועה = עברית (גם בווינדוס באנגלית)
  function detectAuto(done) {
    if (bootLang) { done(norm(bootLang)); return; }
    if (!hasOtz()) { done(norm(navigator.language || 'he')); return; }
    otzariaLang().then(v => done(norm(bootLang || v || 'he')));
  }
  function update() {
    if (choice !== 'auto') { applyLang(choice); return; }
    detectAuto(l => { if (choice === 'auto') applyLang(l); });
  }
  function setChoice(v) {
    choice = CHOICES.indexOf(v) >= 0 ? v : 'auto';
    try { localStorage.setItem(KEY, choice); } catch (e) {}
    if (hasOtz()) { try { Promise.resolve(window.Otzaria.call('storage.set', { key: KEY, value: choice })).catch(() => {}); } catch (e) {} }
    update();
  }
  window.KIVUN_I18N = { get lang() { return window.LANG; }, get choice() { return choice; }, setChoice, setLang: setChoice, t: s => (window.LANG === 'en' && tr(String(s || ''))) || s };
  function wire() {
    const b = document.getElementById('bLang');
    if (b && !b.__langWired) { b.__langWired = true; b.onclick = () => setChoice(window.LANG === 'en' ? 'he' : 'en'); }
    if (!window.__kivunLangDelegated) {
      window.__kivunLangDelegated = true;
      document.addEventListener('change', e => { if (e.target && e.target.id === 'setUiLangSelect') setChoice(e.target.value); }, true);
    }
  }
  function init() {
    window.LANG = 'he'; heTitle = document.title;
    if (window.MapUI && window.MapUI.EN) Object.assign(W, window.MapUI.EN);
    choice = readChoice();
    paintLangRow(); wire(); syncUi();
    const panelWatch = () => { try { paintLangRow(); } catch (e) {} };
    try { new MutationObserver(panelWatch).observe(document.body, { childList: true, subtree: true }); } catch (e) { setTimeout(panelWatch, 800); }
    const load = () => readStored().then(v => { if (v) choice = v; update(); });
    if (window.Otzaria && typeof Otzaria.on === 'function') {
      try {
        Otzaria.on('plugin.boot', p => {
          bootLang = otzLangOf(p && p.locale) || otzLangOf(p && p.language) || otzLangOf(p && p.lang) || otzLangOf(p && p.settings) || otzLangOf(p && p.app);
          load();
        });
      } catch (e) {}
    }
    if (hasOtz()) load(); else update();
  }
  // טקסטים מחושבים במצפן, במפה ובמצב תפילה
  if (typeof draw === 'function') {
    const d0 = draw;
    draw = function () {
      d0(); if (window.LANG !== 'en' || !pos) return;
      try {
        const b = bear(); document.getElementById('txt').textContent = dist(pos, J) < 2 ? 'Very close to the Temple Mount; the direction changes with every step.' : `Face ${enDir(b)} (${Math.round(b)}° from north)`;
      } catch (e) {}
    };
  }
  if (typeof map === 'function') {
    const m0 = map;
    map = function () { const r = m0(); if (window.LANG === 'en') { try { apply(document.getElementById('map')); } catch (e) {} } return r; };
  }
  if (typeof prayDraw === 'function') {
    const p0 = prayDraw;
    prayDraw = function () {
      p0(); if (window.LANG !== 'en' || !pos) return;
      try {
        const b = bear();
        document.getElementById('prayDeg').textContent = Math.round(b) + '° · ' + enDir(b);
        document.getElementById('prayTxt').textContent = (typeof heading !== 'undefined' && heading != null) ? 'The arrow points to Jerusalem. Face its direction.' : 'No compass: up = north. Turn so the arrow is in front of you, using the dial or map.';
        document.getElementById('prayHow').textContent = 'Method: ' + (meth() === 'rh' ? 'fixed bearing (map)' : 'shortest line (globe)') + '. ' + ((typeof heading !== 'undefined' && heading != null) ? 'Hold the device flat, away from metal; if the arrow jumps, move it in a figure 8.' : 'On an Android device with a built-in compass the arrow turns by itself.');
      } catch (e) {}
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
