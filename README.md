# הקול כתוב · אולפן תמלול תורני

מערכת עובדת (לא דמו): חשבון אמיתי, העלאת שמע, תמלול Gemini בשני שלבים, עריכת תמלול עם נגן מסונכרן, מרכז AI וייצוא.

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

שירות **Web Service** יחיד (Node) שמגיש גם את האתר וגם את ה-API:

- Build Command: *(ריק)*
- Start Command: `npm start`
- Health Check Path: `/api/health`

שירות ה-Static Site הישן (`hakol-ktov-prototype`) נשאר כגרסת אבטיפוס; האפליקציה החיה היא שירות ה-Web.

## מגבלות ידועות

- השיעורים נשמרים בדפדפן (localStorage + IndexedDB), לא בענן — שיעור שנוצר במחשב אחד לא ייפתח באחר.
- עמוד השיעור הציבורי (`#/p/...`) מציג שיעור מהדפדפן שבו הוא נוצר.
- המשימות מחזיקות בזיכרון השרת; restart של השירות מאבד משימה בתהליך (התמלול עצמו עדיין רץ בגוגל).
- כניסת Google דורשת שהדומיין יהיה ברשימת ה-Authorized domains בפרויקט Firebase.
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
