# תוסף לקלוד: פיתוח תוספים לאוצריא

תוסף (Plugin) ל-Claude שמרכז את מה שנלמד בבניית תוספים לאוצריא: מבנה, הרשאות, כללי העיצוב של החנות, קישור בין תוספים, שחרור ובדיקות.
אחרי ההתקנה Claude משתמש בו מעצמו בכל שיחה שעוסקת בתוסף לאוצריא.

## התקנה ב-Claude Code (תוסף מלא)

```
/plugin marketplace add https://github.com/Hadabadra/Prayer-pointA.git#otzaria-plugin-skill
/plugin install otzaria-plugin-dev@hadabadra-otzaria
```

עדכון לגרסה חדשה: `/plugin marketplace update hadabadra-otzaria`.

## התקנה באפליקציית Claude (אתר, מחשב)

- **כתוסף:** מורידים את [`otzaria-plugin-dev-plugin.zip`](https://github.com/Hadabadra/Prayer-pointA/raw/otzaria-plugin-skill/otzaria-plugin-dev-plugin.zip) ומעלים אותו במסך התוספים (Plugins ← העלאה).
- **כמיומנות (Skill) בלבד:** מורידים את [`otzaria-plugin-dev.zip`](https://github.com/Hadabadra/Prayer-pointA/raw/otzaria-plugin-skill/otzaria-plugin-dev.zip) ומעלים בהגדרות ← Capabilities ← Skills ← Upload skill.

## מבנה

```
.claude-plugin/marketplace.json                     ← הקטלוג (hadabadra-otzaria)
plugins/otzaria-plugin-dev/.claude-plugin/plugin.json
plugins/otzaria-plugin-dev/skills/otzaria-plugin-dev/SKILL.md
```

## מה חדש
- **1.1.0 (07/12/2026, [#87](https://github.com/Hadabadra/Prayer-pointA/issues/87)):** עבודה בצוות (Issue לפני ביצוע, בדיקת PRs פתוחים, מיזוג שנחסם), התווית ״דורש אינטרנט״ ו-allowlist, ראשי תיבות אורז, נטפרי, תוכנות Windows נלוות (Go + walk + NSIS).
- **1.0.0 (03/12/2026):** גרסה ראשונה כתוסף מלא.

## שימוש
מבקשים, למשל: ״תבנה לי תוסף לאוצריא ש...״, ״תוסיף לתוסף שלי כפתור שפותח את תוסף X״, או ״למה החנות דוחה את התוסף?״.

לתיקונים והצעות פותחים Pull Request לענף הזה.

כל הזכויות שמורות · חד בדרא · [GitHub](https://github.com/Hadabadra/Prayer-pointA/tree/otzaria-plugin-skill)
