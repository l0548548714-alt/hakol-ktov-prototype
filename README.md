# הקול כתוב · אולפן תמלול תורני

מערכת עובדת (לא דמו): חשבון אמיתי, העלאת שמע, תמלול Gemini בשני שלבים, עריכת תמלול עם נגן מסונכרן, מרכז AI וייצוא.

**כתובת חיה:** https://hakol-ktov-studio.onrender.com
(הכתובת הקודמת, https://hakol-ktov-prototype.onrender.com, מגישה את אותה מערכת ומפנה את ה-API לשירות החי.)

**בתוך האתר הרשמי:** https://akol-catuv.web.app/studio/ — הסטודיו מוגש מאותו דומיין מאושר ב-Firebase, ולכן כניסת Google עובדת שם. הכניסה מוסתרת: כפתור עגול קטן בתחתית דף הנחיתה (`index.html` של האתר החי) פותח חלון קוד; הקוד הנוכחי `7700` (נשמר כ-SHA-256 בקובץ).

הסנכרון נעשה בסקריפט אחד: `node scripts/sync-site.mjs` מעתיק את `index.html`, `css/` ו-`js/` אל `files (3)/studio/` ומפנה את `API_BASE` לשירות ב-Render; אחריו `cd "files (3)" && firebase deploy --only hosting`.

## מה עובד

| יכולות | איך זה עובד |
| --- | --- |
| כניסה והרשמה | Firebase Authentication של הפרויקט `akol-catuv` (דוא״ל + סיסמה, איפוס סיסמה, כניסת Google אם הדומיין מורשה) |
| העלאת שמע | הדפדפן מעלה את הקובץ ל-Gemini Files API עם מפתח המשתמש, וממתין ל-`ACTIVE` |
| תמלול | `POST /api/transcribe` — השרת מתמלל (Pass 1) ואז מריץ עריכת לשון (Pass 2), מנרמל SRT ומחזיר תוצאה |
| מעקב התקדמות | `GET /api/transcribe/status/:jobId` — סקר polling עם התקדמות אמיתית |
| סביבת העבודה | פסקאות וחיתוכי זמן מה-SRT האמיתי, נגן אודיו מההקלטה (נשמרת ב-IndexedDB), עריכה, חיפוש והחלפה, ייצוא |
| תור אימות | כל `[?]` בתמלול (סימון המודל לחוסר ודאות) הופך לפריט לבדיקה |
| מרכז AI | `POST /api/chat` — Gemini על התמלול כהקשר, עם היסטוריית שיחה לכל שיעור |
| ייצוא | TXT / SRT / Word (`.doc`) / PDF (הדפסה), RTL |
| שמירה | שיעורים, תמלולים, מילון והעדפות ב-localStorage לפי `uid`; קבצי שמע ב-IndexedDB |

## הרצה מקומית

```bash
cd AKOL-KATUV-PREMIUM-PROTOTYPE
node server.js            # http://127.0.0.1:8899
```

אין תלויות npm — Node 18+ בלבד (`fetch` גלובלי).

משתני סביבה אופציונליים:

- `PORT` (ברירת מחדל 8899)
- `HOST` (ברירת מחדל 127.0.0.1; ב-Render ‏0.0.0.0)
- `FIREBASE_PROJECT_ID` (ברירת מחדל `akol-catuv`)

## מפתח Gemini

התמלול והצ׳אט דורשים מפתח Gemini אישי (כמו באתר החי). מזינים אותו ב**הגדרות → מפתח API**; הוא נשמר בדפדפן בלבד ונשלח לשרת בכל בקשה. הוא אינו נכתב בשום מסד נתונים או קובץ.

## API

כל נקודות הקצה (למעט `/api/health`) דורשות `Authorization: Bearer <Firebase ID token>`.
השרת מאמת את הטוקן מול המפתחות הציבוריים של גוגל (`securetoken@system.gserviceaccount.com`) — אין צורך בחשבון שירות או בקובץ `FIREBASE_JSON`.

| Method | Path | Body / תוצאה |
| --- | --- | --- |
| GET | `/api/health` | `{status, project, time}` |
| POST | `/api/transcribe` | `{fileUri, mimeType, modelName, glossaryCtx, durationSec, apiKey}` → `{jobId}` |
| GET | `/api/transcribe/status/:jobId` | `{status, result:{text,...}, error}` |
| POST | `/api/chat` | `{apiKey, lessonTitle, subs, history, prompt}` → `{text}` |

`fileUri` חייב להיות `https://generativelanguage.googleapis.com/...` (הגנת SSRF).

## פריסה ב-Render

שירות **Web Service** (Node) שמגיש גם את האתר וגם את ה-API:

- שם השירות: `hakol-ktov-studio` (`srv-dc7fsbh5efls7387tgdg`), אזור Frankfurt, תוכנית Free
- Build Command: `npm install`
- Start Command: `npm start`
- Health Check Path: `/api/health`
- כתובת: https://hakol-ktov-studio.onrender.com

שירות ה-Static Site הישן (`hakol-ktov-prototype`, `srv-dc7f3859fdbs73ac40dg`) נבנה מאותו מאגר ומגיש את אותו אתר; כשהדף רץ עליו, `js/config.js` מפנה את הקריאות ל-API של שירות ה-Web.

**עדכון גרסה:** `git push` ואז Manual Deploy → Deploy latest commit בכל אחד מהשירותים (למאגר ציבורי אין auto-deploy ללא Blueprint).

### כניסת Google

כניסה עם דוא״ל וסיסמה עובדת מכל דומיין. כניסת Google דורשת דומיין שמופיע ב-Firebase Console → Authentication → Settings → Authorized domains, ולכן היא עובדת בכתובת שבתוך האתר הרשמי:

- `akol-catuv.web.app` (מאושר מראש) → https://akol-catuv.web.app/studio/

בכתובות Render (`hakol-ktov-studio.onrender.com`, `hakol-ktov-prototype.onrender.com`) אפשר להתחבר בדוא״ל וסיסמה; כניסת Google שם תחזיר `auth/unauthorized-domain` עד שהדומיינים יוספו לרשימה למעלה.

## מגבלות ידועות

- השיעורים, התמלולים וההעדפות נשמרים בענן בחשבון המשתמש — מסמך Firestore ‏`users/{uid}`, שדה `hakolStudio` (הפרויקט `akol-catuv`, תוכנית Spark החינמית). localStorage משמש רק כמטמון מקומי.
- תקרת מסמך Firestore היא 1MB לחשבון; האפליקציה מתריעה לפני שמגיעים לשם (מד ב-הגדרות → נתונים וחשבון).
- קבצי ההקלטה (השמע) נשמרים ב-IndexedDB במחשב הזה בלבד, כי Firebase Storage דורש שדרוג תוכנית; במחשב אחר התמלול נפתח בלי נגן השמע.
- עמוד השיעור הציבורי (`#/p/...`) מציג שיעור מהדפדפן שבו הוא נוצר.
- המשימות מחזיקות בזיכרון השרת; restart של השירות מאבד משימה בתהליך (התמלול עצמו עדיין רץ בגוגל).
- כניסת Google עובדת רק מדומיין מאושר — בפועל ב-https://akol-catuv.web.app/studio/.
- לא הורץ audit נגישות מלא (Lighthouse/axe).

## מבנה

```
server.js          שרת Node: אתר סטטי + API (אימות, תמלול, צ׳אט)
js/config.js       פרויקט Firebase, מודלים, כתובת ה-API
js/auth.js         Firebase Auth
js/api.js          קריאות לשרת עם טוקן
js/keys.js         מפתח Gemini בדפדפן
js/srt.js          SRT → פסקאות, פרקים וייצוא SRT
js/audio.js        IndexedDB להקלטות
js/store.js        מצב לפי חשבון
js/screens/*       המסכים
docs/              תיעוד וצילומים
```
