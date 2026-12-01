# שלב 1 · מחקר ואפיון
### הקול כתוב — מיפוי המערכת הקיימת ובסיס לשדרוג

> **שיטת הבדיקה:** קריאה בלבד של עותק קוד המקור שנמצא בתיקיית הפרויקט (`files (3)`): `app.html`, `app.js`, `index.html`, `chat.js`, `terms.html`, `firebase.json`, `voicelab-backend/server.js`, `firestore.rules`.
> לא בוצעה התחברות לפרודקשן, לא נקראו נתוני משתמשים, לא הופעלו בקשות API, ולא בוצעה פריסה.
> מה שלא ניתן היה לאמת מהקוד — מסומן במפורש כ**לא אומת**.

---

## 1. מיפוי המסכים במערכת הקיימת

| מסך | היכן | תוכן עיקרי |
|------|------|-------------|
| דף נחיתה | `index.html` | ניווט, "איך זה עובד", השוואה, FAQ, צור קשר, באנר |
| כניסה / הרשמה | `app.html` + `#authOverlay` | Google Sign-In, מגירת אימייל/סיסמה, באנר תחזוקה, הודעת כשל התחברות |
| לוח עבודה | `app.html` `#mainApp` | סרגל צד לקבצים, אזור העלאה, סטטיסטיקות, פעולות |
| לשונית תמלול | `#tabContent-transcription` | התקדמות, שגיאות, הודעת מכסה יומית |
| לשונית עורך | `#tabContent-editor` | עורך רציף / חלוקה לזמנים, חיפוש והחלפה, ייצוא |
| נגן | `#sidebarPlayerPanel` | WaveSurfer, ניגון/השהיה, ±5 שניות, מהירות, מצב מיקוד |
| מודאלים | `#uploadModal`, `#settingsModal`, `#profileModal`, `#apiErrorModal`, `#contactModal` | העלאה, הגדרות (מודל, פרומפט, נושא), פרופיל, שגיאת מפתח, משוב |
| צ׳אט | `chat.js` | מגירת שיחה, פעולות מהירות, תשובות עם חותמות זמן |
| תנאים | `terms.html` | מדיניות פרטיות ותנאי שימוש |

---

## 2. מיפוי הפונקציות (לפי `app.js`)

**קלט ואודיו**
`handleFileInput`, `onDrop`, `selectFile`, `removeFile`, `retryFile`, `getAudioDuration`, `readWavLayout`, `canByteSplitAudio`, `splitAudioIntoChunks`, `makeWavChunk`, `normalizeAudioMime`, `audioFileExt`.

**תמלול**
`submitTranscription`, `processQueue`, `processLongFile`, `transcribeChunk`, `uploadToGeminiFileAPI`, `waitForFileProcessing`, `fetchWithBackoff`, `restorePendingJobs`, `transcriptionLooksEmpty`, `setProgressiveBanner`, `updateProgress`, `updateFileStatusText`.

**עריכה**
`loadEditor`, `loadTranscription`, `switchEditorView`, `highlightActiveSub`, `focusSubOffset`, `performReplace`, `updateSub`, `autoResize`, `toggleFocusMode`.

**נגן**
`initWaveform`, `playPause`, `skip`, `setRate`, `formatTime`, `placePlayerPanel`, `toggleRateMenu`.

**תוצרים**
`exportTXT`, `exportSRT`, `exportDOC`, `copyTranscription`, `parseSRT`, `plainTextToSubs`, `timestampToSeconds`.

**מפתחות והגדרות**
`saveSettings`, `toggleSettings`, `toggleTheme`, `applyTheme`, `showApiKeyErrorModal`, `saveApiErrorKey`, `loadApiKeyFromCloud`, `saveApiKeyToCloud`, `showDailyQuotaBanner`, `toggleExportMenu`, `toggleSearchAccordion`, `showToast`, `showSmartErrorModal`, `wakeServer`, `showWakeIndicator`.

**שמירה מקומית**
`workOpenDb`, `workPut`, `workGetAll`, `workDelete`, `workPersistItem`, `persistItemToLocal`, `scheduleLocalSave`, `lsGet/lsSet/lsRemove`, `loadSavedTranscriptions`, `restorePendingJobs`.

**אימות**
`getAuthTokenOrWait` (Firebase), מגירת אימייל/סיסמה ב-`app.html`.

**שרת (`voicelab-backend/server.js`)**
`POST /api/transcribe`, `GET /api/transcribe/status/:jobId`, `POST /api/chat`,
`POST /api/save-user-key`, `GET /api/get-user-key`, `GET /api/wakeup`.

**צ׳אט (`chat.js`)**
`toggleChatDrawer`, `sendChatMessage`, `addMessageToChat`, `addQuickActionsToChat`,
`addContinueChatSuggestion`, `runQuickAction`, `typewriterEffect`, `parseResponseWithTimestamps`, `handleChatKey`.

---

## 3. תהליכי המשתמש שזוהו

1. **כניסה** — Google, או אימייל/סיסמה; מצב "אין מפתח" מוביל למודאל מפתח.
2. **העלאת קובץ** — בחירה/גרירה → בדיקת משך → אם ארוך, פיצול לקטעים.
3. **תמלול** — שליחה לשרת, פולינג סטטוס, באנר התקדמות, שמירה ל-IndexedDB אחרי כל קטע.
4. **המשך אחרי רענון** — שחזור משימות פתוחות מה-IndexedDB והמשך מהקטע הבא.
5. **עריכה** — מעבר בין תצוגות, חיפוש/החלפה, סימון פסקה פעילה לפי השמע.
6. **הפקה** — ייצוא TXT/SRT/DOC, העתקה, שמירה בהיסטוריה.
7. **שיחה עם ה-AI** — מגירה צדדית, פעולות מהירות, תשובות עם חותמות זמן.

---

## 4. בעיות UX שזוהו (מהקוד ומהתנהגות שנצפתה בגרסאות קודמות)

| # | בעיה | חומרה | ביטוי |
|---|------|--------|--------|
| 1 | עומס במסך אחד | גבוהה | כל הפעולות (העלאה, עורך, נגן, סטטיסטיקות, היסטוריה) בלשוניות צפופות; קשה להבין "איפה אני" |
| 2 | היררכיה חלשה | גבוהה | כפתורים ראשיים ומשניים באותו משקל חזותי; צבעים כהים דומים |
| 3 | הנגן לא יציב בגלילה | גבוהה | תוקן בסבב קודם, אך המבנה עדיין שברירי (גלילה פנימית כפולה) |
| 4 | מצבי מערכת לא אחידים | בינונית | טוסט, מודאל, באנר, הודעת שגיאה — כל אחד בשפה אחרת |
| 5 | חוסר בשפה עיצובית | בינונית | צבעים וטיפוגרפיה אד-הוק; אין טוקנים, אין מצב כהה מלא |
| 6 | טקסט עברי ארוך | בינונית | רוחב שורה וקצב קריאה לא מכוילים לעבודה ממושכת |
| 7 | משוב חלקי | בינונית | חלק מהפעולות מסתיימות בלי אישור; "נשמר" לא תמיד גלוי |
| 8 | מובייל | נמוכה | מותאם חלקית; העבודה הארוכה לא נוחה בטלפון |

---

## 5. יכולות שחייבות להישמר (ולכן נבנו גם באבטיפוס)

- העלאת קובץ בגרירה ובבחירה, כולל קבצים ארוכים.
- תמלול עם מודל, שפה, מילון מונחים והנחיה חופשית.
- עורך עם פסקאות, חותמות זמן, חיפוש והחלפה, סימון.
- סנכרון דו-כיווני בין פסקה לשמע (לחיצה על פסקה → קפיצה; ניגון → הדגשה).
- ייצוא TXT / SRT / DOC והעתקה.
- ספריית שיעורים עם חיפוש, תיקיות, תגיות וסטטוסים.
- כלי AI: סיכום, מקורות, נושאים, תיקון לשוני, תקציר, שאלות.
- מילון מונחים עם קטגוריות ודוגמאות.
- שמירה מקומית אוטומטית (באבטיפוס: localStorage במקום IndexedDB).
- העדפות: ערכת נושא, גודל גופן, ברירות תמלול.

יכולות **שלא** נבנו באבטיפוס (דורשות שרת/Backend): תמלול בפועל, פיצול שמע, Firebase Auth, סנכרון ענן, מכסת שימוש, ניהול מפתחות.

---

## 6. הצעות השדרוג (מה שנבנה)

1. **ארכיטקטורת מידע חדשה** — לוח בקרה, תמלול, ספרייה, AI, מילון, הגדרות, לוח פרויקט. כל מסך עונה על שאלה אחת.
2. **שפה עיצובית ייחודית** — "PREMIUM EDITORIAL AI": נייר חם, כחול דיו, זהב עדין, סגול כמערכת; טיפוגרפיה כפולה (Frank Ruhl Libre כותרות + Heebo/Assistant גוף).
3. **סביבת עבודה מפוצלת** — נגן דביק לצד עורך; פסקה פעילה מודגשת בזהב; מעבר חלק בין "עורך רציף" ל"חלוקה לזמנים".
4. **מצבי מערכת אחידים** — טוסט, מודאל, אישור, Empty State, מצב טעינה, שמירה גלויה.
5. **שקיפות הדגמה** — כל נתון דמו מסומן; באנר סביבה; לוח פרויקט עם מגבלות.
6. **נגישות בסיסית** — תוויות, `aria`, פוקוס נראה, ניגודיות, קיצורי מקלדת, `prefers-reduced-motion`.
7. **רספונסיביות** — דסקטופ בעדיפות, טאבלט עם ערימה, מובייל עם נגן→עורך→פרקים.

---

## 7. מה אומת ומה לא

**אומת (קריאה בלבד + בדיקות באבטיפוס):**
- מבנה הלשוניות, המודאלים וזרימת הקובץ בקוד הקיים.
- רשימת הפונקציות, נקודות הקצה של השרת ומפתחות ה-localStorage.
- שהאתר החי לא שונה: לא נערכו קבציו, לא נפרס דבר, לא בוצעה התחברות.

**לא אומת:**
- איכות התמלול מול Gemini (אין מפתח/אודיו).
- התנהגות ה-Backend ברינדור ובזמן אמת.
- התחברות Google אמיתית ומצב משתמש קיים.
- מדדי שימוש אמיתיים (אין אנליטיקה בקוד שנקרא).
