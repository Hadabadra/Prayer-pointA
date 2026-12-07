**עדכון: התוסף לקלוד — גרסה 1.1.0**

התוסף מרכז את מה שלמדנו בבניית תוספים לאוצריא, ו-Claude משתמש בו מעצמו בכל שיחה על תוסף.

**מה חדש ב-1.1.0:**
- **עבודה בצוות:** קודם פותחים Issue לכל בקשה ורק אחר כך מבצעים; לפני משימה בודקים ענפים ו-PRs של מפתחים אחרים; commit אחרי כל שלב; מה עושים כשמיזוג נחסם.
- **רשת:** למה אי אפשר להסיר את התווית ״דורש אינטרנט״ (היא נגזרת מ-`network.enabled`), ושכל כתובת חייבת להופיע ב-`network.allowlist`.
- **שחרור:** ראשי תיבות של מי שארז בסוף החבילה; דרך חלופית למי שנטפרי חוסם אצלו הורדות מ-GitHub.
- **תוכנות Windows נלוות:** בנייה ב-Go עם חלון רגיל (lxn/walk), ותוכנית התקנה NSIS בלי הרשאות מנהל, כולל רישום ב״אפליקציות״.

**התקנה ב-Claude Code:**
```
/plugin marketplace add https://github.com/Hadabadra/Prayer-pointA.git#otzaria-plugin-skill
/plugin install otzaria-plugin-dev@hadabadra-otzaria
```
מי שכבר התקין: `/plugin marketplace update hadabadra-otzaria`

**באפליקציית Claude (אתר/מחשב):**
- כתוסף מלא: [otzaria-plugin-dev-plugin.zip](https://github.com/Hadabadra/Prayer-pointA/raw/otzaria-plugin-skill/otzaria-plugin-dev-plugin.zip) ← מסך התוספים ← העלאה
- כמיומנות בלבד: [otzaria-plugin-dev.zip](https://github.com/Hadabadra/Prayer-pointA/raw/otzaria-plugin-skill/otzaria-plugin-dev.zip) ← הגדרות ← Capabilities ← Skills

קוד: [GitHub](https://github.com/Hadabadra/Prayer-pointA/tree/otzaria-plugin-skill). לתיקונים והצעות: Pull Request לענף.

כל הזכויות שמורות · חד בדרא
