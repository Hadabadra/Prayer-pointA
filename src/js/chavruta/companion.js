/* מתוך התוסף ״חברותא״ 13.0.0 (4e886d4), Copyright (c) 2026 Yehuda Zakesh, רישיון MIT.
   המקור: https://github.com/yeuda-zaksh/chavruta · נוסח הרישיון: docs/licenses/chavruta-MIT.txt, וגם בתחתית הקובץ הזה.
   שונה בשביל ״אברך״. השינויים: tools/fetch-chavruta.py. לא עורכים כאן ידנית. */
'use strict';

/**
 * הערוץ אל מתאם החברותא שרץ על המחשב הזה.
 *
 * המתאם מאזין ב-loopback בלבד, על הפורט הראשון הפנוי בטווח מוסכם. התוסף
 * אינו מקבל את הפורט בשום דרך חיצונית — הוא סורק את הטווח ומזהה את המתאם
 * לפי תשובת `/hello`. כך אין קונפיגורציה שצריך לתחזק בשני הצדדים.
 */
const Companion = (function () {
  /** הטווח שהמתאם מנסה, באותו סדר שבו הוא מנסה אותו. */
  const PORTS = [45871, 45872, 45873, 45874, 45875];

  /** הפורט שנמצא בפעם הקודמת — מנוסה ראשון בעלייה הבאה. */
  const PORT_KEY = 'x:zkPort';

  /** זמן המתנה לבקשה רגילה. המתאם הוא מקומי, ולכן זה נדיב מאוד. */
  const REQUEST_TIMEOUT_MS = 4000;

  /** בקשת `/events` נשארת פתוחה עד 25 שניות בצד המתאם. */
  const EVENTS_TIMEOUT_MS = 35000;

  let port = null;

  /**
   * מזהה המופע הזה של התוסף, כפי שהמתאם מכיר אותו.
   *
   * המתאם הוא שמכריע מי משני מופעי התוסף (לשונית ורקע) מריץ את הסנכרון,
   * ולכן כל פנייה שהיא סימן חיים של המנוע נושאת את המזהה. `''` = מופע
   * שאינו מנוע, ואז המתאם אינו נוגע בהחזקה בכלל.
   */
  let instance = '';
  let readiness = null;

  /**
   * מסווג כשל של קריאת רשת, כדי שהמסך יוכל להסביר אותו נכון.
   *
   * `network` הוא הכשל היחיד שמשמעותו "אין מתאם על הפורט הזה"; כל השאר
   * הם חסימה בצד אוצריא שתחזור זהה בכל פורט בטווח, ולכן אסור לתרגם
   * אותם ל"המתאם אינו פועל" — הודעה שתשלח את המשתמש לחפש תקלה במקום
   * הלא נכון. אוצריא מעבירה לזרם את הודעת השגיאה בלבד, בלי שדה ה-`code`
   * שלה, ולכן הסיווג נעשה לפי הטקסט.
   */
  function classify(message) {
    const text = String(message || '');
    if (/הרשא|permission/i.test(text)) return 'permission';
    if (/רשימת ההיתר|forbidden/i.test(text)) return 'allowlist';
    if (/async iterable|asyncIterator|unknown method|unsupported|לא נתמך/i.test(text)) {
      return 'unsupported';
    }
    return 'network';
  }

  /** שגיאה נושאת `kind`, בשפה שהמסך יודע לתרגם להסבר למשתמש. */
  function failure(kind, message) {
    const error = new Error(message);
    error.kind = kind;
    return error;
  }

  /**
   * הנקודה היחידה בתוסף שמדברת HTTP.
   *
   * `network.fetchStream` רץ בצד אוצריא (Flutter) ולכן אינו כפוף ל-CORS,
   * בשונה מ-`fetch()` רגיל מתוך ה-WebView. תשובות המתאם קטנות, ולכן אנחנו
   * אוספים את המקטעים למחרוזת אחת ומפענחים JSON בסוף.
   */
  async function request(path, options) {
    const opts = options || {};
    const params = {
      url: 'http://127.0.0.1:' + (opts.port || port) + path,
      method: opts.method || 'GET',
      timeoutMs: opts.timeoutMs || REQUEST_TIMEOUT_MS,
    };
    if (opts.body !== undefined) {
      params.headers = { 'Content-Type': 'application/json;charset=UTF-8' };
      params.body = JSON.stringify(opts.body);
    }

    let body = '';
    try {
      const chunks = Otzaria.call('network.fetchStream', params);
      for await (const chunk of chunks) {
        if (chunk.type === 'response') {
          // יציאה מהלופ מבטלת את הבקשה בצד אוצריא, ולכן אין כאן דליפה.
          //
          // `http` ולא `network`: תשובת שגיאה היא **מישהו שענה**, ולכן
          // אסור לתרגם אותה ל"אין מתאם כאן" — הודעה ששולחת את המשתמש
          // להתקין תוכנה שכבר רצה ועונה.
          if (!chunk.ok) {
            throw failure('http', 'המתאם החזיר שגיאה ' + chunk.status);
          }
          continue;
        }
        if (typeof chunk.body === 'string') body += chunk.body;
      }
    } catch (e) {
      const error = e instanceof Error ? e : new Error('קריאת הרשת נכשלה');
      if (!error.kind) error.kind = classify(error.message);
      throw error;
    }

    try {
      return JSON.parse(body);
    } catch (e) {
      throw failure('network', 'תשובה לא קריאה מהמתאם');
    }
  }

  async function readStoredPort() {
    try {
      const res = await Otzaria.call('storage.get', { key: PORT_KEY });
      const value = res && res.success ? res.data : null;
      return typeof value === 'number' && PORTS.indexOf(value) >= 0 ? value : null;
    } catch (e) {
      return null;
    }
  }

  async function writeStoredPort(value) {
    try {
      await Otzaria.call('storage.set', { key: PORT_KEY, value: value });
    } catch (e) {
      // זיכרון הפורט הוא קיצור דרך בלבד; כשלון בשמירה אינו מעניין.
    }
  }

  /**
   * סורק את הטווח. ראו [discover] — אין לקרוא לזה ישירות.
   */
  async function scan() {
    const stored = await readStoredPort();
    const order = stored
      ? [stored].concat(
          PORTS.filter(function (p) {
            return p !== stored;
          })
        )
      : PORTS.slice();

    for (let i = 0; i < order.length; i++) {
      const candidate = order[i];
      try {
        const hello = await request('/hello', { port: candidate, timeoutMs: 1500 });
        if (hello && hello.app === 'chavruta-companion') {
          port = candidate;
          if (candidate !== stored) await writeStoredPort(candidate);
          return hello;
        }
      } catch (e) {
        // חסימה בצד אוצריא (הרשאה, allowlist, גרסה) תחזור זהה בכל פורט,
        // ולכן עוצרים את הסריקה ומדווחים עליה כמו שהיא.
        //
        // `http` נחשב כאן ככשל של הפורט ולא של המערכת: מי שעונה בשגיאה
        // על `/hello` אינו המתאם שלנו, וייתכן שהוא ממשיך לשבת על הפורט
        // בזמן שהמתאם האמיתי עלה על הבא בטווח.
        if (e && e.kind && e.kind !== 'network' && e.kind !== 'http') {
          port = null;
          throw e;
        }
        // פורט שאין מאחוריו מתאם — ממשיכים לבא בטווח.
      }
    }
    port = null;
    return null;
  }

  /** סריקה שכבר רצה, אם יש. ראו [discover]. */
  let discovering = null;
  let missUntil = 0;
  let missCount = 0;

  /**
   * מחפש את המתאם בטווח הפורטים. מחזיר את תשובת `/hello` שלו, או `null`
   * אם אין מתאם על המחשב הזה.
   *
   * **סריקה אחת בכל רגע.** בלשונית פתוחה יש תמיד כמה פניות במקביל —
   * `/events` הארוכה של המנוע, הרענון שכל שלוש שניות, דיווח מקום — וכולן
   * מוצאות `port === null` באותו רגע ופותחות סריקה משלהן. במחשב בלי
   * מתאם זה חמישה פורטים כפול שנייה וחצי, שוב ושוב במקביל; וגרוע מכך,
   * סריקה שנכשלת על חסימה בצד אוצריא מאפסת את `port` — כולל פורט
   * שסריקה אחרת בדיוק מצאה, ואז הבקשה שממתינה לה יוצאת אל
   * `http://127.0.0.1:null/`.
   */
  function discover(force) {
    if (discovering) return discovering;
    // PERF-13: a negative result is remembered briefly (exponential, capped), so
    // concurrent consumers do not each rescan every port when no companion exists.
    if (!force && Date.now() < missUntil) return Promise.resolve(null);
    discovering = (async function () {
      try {
        const found = await scan();
        if (found) {
          missCount = 0;
          missUntil = 0;
        } else {
          missCount = Math.min(missCount + 1, 4);
          missUntil = Date.now() + Math.min(2000 * Math.pow(2, missCount - 1), 6000);
        }
        return found;
      } finally {
        discovering = null;
      }
    })();
    return discovering;
  }

  /** מריץ בקשה, ואם המתאם עוד לא נמצא — מחפש אותו קודם. */
  async function withCompanion(run) {
    if (port === null && !(await discover())) {
      throw failure('notFound', 'לא נמצא מתאם חברותא על המחשב הזה');
    }
    try {
      return await run();
    } catch (e) {
      // המתאם נסגר או התחלף פורט — הבקשה הבאה תחפש אותו מחדש.
      port = null;
      throw e;
    }
  }

  return {
    /** הפורט שבו נמצא המתאם, או `null` אם טרם נמצא. */
    get port() {
      return port;
    },

    /** שוכח את הפורט הידוע, כדי לאלץ חיפוש מחדש. */
    forget: function () {
      port = null;
      missUntil = 0;
      missCount = 0;
    },

    discover: discover,

    /**
     * קובע את מזהה המופע שייצורף לכל פנייה של המנוע. ראו [instance].
     */
    setInstance: function (value) {
      instance = typeof value === 'string' ? value : '';
    },

    setReadiness: function (value) { readiness = value; },

    get instance() {
      return instance;
    },

    /** מצב המתאם עכשיו: זיווג, מחוברים, מיקום מרוחק אחרון. */
    hello: function () {
      return withCompanion(function () {
        return request('/hello');
      });
    },

    /**
     * המתנה ארוכה לעדכון מהחברותא. חוזרת מיד אם יש עדכון חדש מ-[since],
     * ואחרת נשארת פתוחה עד שמשהו קורה או עד שיפוג הזמן בצד המתאם.
     *
     * התשובה נושאת `engineMine`: שקר פירושו שמופע אחר של התוסף הוא
     * שמסנכרן עכשיו, ואז אין כאן עדכון לנווט אליו.
     */
    events: function (since) {
      return withCompanion(function () {
        return request(
          '/events?since=' +
            encodeURIComponent(since) +
            '&instance=' +
            encodeURIComponent(instance) +
            (readiness ? '&readiness=' + encodeURIComponent(JSON.stringify(readiness)) : ''),
          { timeoutMs: EVENTS_TIMEOUT_MS }
        );
      });
    },

    /** דיווח על מקום הלימוד המקומי. */
    publish: function (location) {
      return withCompanion(function () {
        return request('/publish', {
          method: 'POST',
          body: Object.assign({ instance: instance }, location),
        });
      });
    },

    /**
     * דיווח על הספרים הפתוחים בשולחן כאן — **תמונת מצב מלאה**, ולא
     * רשימת חדשים.
     *
     * לאוצריא אין אירוע "נפתח טאב", ולכן התוסף סורק את מצב הקורא ואינו
     * יודע לומר מה השתנה; ההפרש — פתיחות וסגירות גם יחד — מחושב במתאם,
     * שהוא היחיד שרואה גם את הצד השני.
     *
     * `canClose` אומר למתאם אם יש טעם לבקש סגירות, ו-`failed` הם ספרים
     * שלא הצלחנו לפתוח כאן (בדרך כלל אינם בספרייה).
     */
    publishDesk: function (payload) {
      return withCompanion(function () {
        return request('/tabs', {
          method: 'POST',
          body: {
            instance: instance,
            tabs: payload.tabs,
            canClose: payload.canClose === true,
            failed: payload.failed || [],
          },
        });
      });
    },

    /** העברת ספרים שפתוחים כאן אל השולחן המשותף. */
    carryToDesk: function (bookIds) {
      return withCompanion(function () {
        return request('/desk/carry', {
          method: 'POST',
          body: { bookIds: bookIds },
        });
      });
    },

    /** "לא לסגור את הספר הזה" — כדי שהשאלה לא תחזור בכל סבב. */
    dismissClose: function (bookId) {
      return withCompanion(function () {
        return request('/desk/dismiss', {
          method: 'POST',
          body: { bookId: bookId },
        });
      });
    },

    /**
     * שינוי העדפות הסנכרון: מקום הלימוד, ומדיניות הסגירה.
     *
     * ההעדפות נשמרות במתאם ולא בזיכרון התוסף, כי **שני מופעי התוסף**
     * צריכים לראות אותן: הרקע הוא בדרך כלל זה שמסנכרן, והלשונית היא זו
     * שבה המשתמש לוחץ. המתאם הוא הנקודה היחידה ששניהם רואים.
     */
    setSettings: function (settings) {
      return withCompanion(function () {
        return request('/settings', { method: 'POST', body: settings });
      });
    },

    /**
     * מודיע למתאם שהמופע הזה מפסיק לסנכרן, כדי שהמופע האחר ייכנס מיד
     * ולא ימתין עד שההחזקה תפוג. כשל כאן אינו מעניין: ההחזקה פגה לבדה.
     */
    releaseEngine: function () {
      if (instance === '') return Promise.resolve(null);
      return withCompanion(function () {
        return request('/engine/release', {
          method: 'POST',
          body: { instance: instance },
        });
      });
    },

    /** כניסה לחברותא, או יציאה ממנה כאשר [code] ריק. */
    setRoom: function (code) {
      return withCompanion(function () {
        return request('/room', { method: 'POST', body: { code: code || null } });
      });
    },

    /** שינוי שם המכשיר כפי שהוא מוצג לחברותא. */
    setName: function (name) {
      return withCompanion(function () {
        return request('/name', { method: 'POST', body: { name: name } });
      });
    },

    /**
     * האם המתאם עולה עם המחשב.
     *
     * `{ supported, enabled }`. `supported: false` = אין מה להציע כאן
     * (המתאם רץ מתוך פיתוח, או לא ב-Windows), ואז אין להציג מתג.
     *
     * הרישום עצמו נעשה בצד המתאם. לתוסף אין — ובצדק — דרך לגעת ברישום
     * של Windows או להפעיל תוכניות; הוא רק שולח את הבקשה ב-loopback.
     */
    startup: function () {
      return withCompanion(function () {
        return request('/startup');
      });
    },

    /** הדלקה או כיבוי של עלייה עם המחשב. מחזיר את המצב בפועל. */
    setStartup: function (enabled) {
      return withCompanion(function () {
        return request('/startup', {
          method: 'POST',
          body: { enabled: enabled },
        });
      });
    },
  };
})();

/*
MIT License

Copyright (c) 2026 Yehuda Zakesh

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
