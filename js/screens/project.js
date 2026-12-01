import { icon } from '../icons.js';
import { store } from '../store.js';
import { navigate } from '../router.js';
import { esc, toast } from '../ui.js';
import { PROJECT_TASKS, PROJECT_PHASES, DECISIONS } from '../data.js';

const STATUS_CLASS = {
  'הושלם': 'status--done',
  'בביצוע': 'status--run',
  'בבדיקה': 'status--review',
  'ממתין לאישור': 'status--wait',
  'ממתין': 'status--plan'
};

const QA = [
  ['ניווט בין כל המסכים', 'עבר', 'כל קישור בסרגל ובכרטיסים נפתח'],
  ['כפתורים ופעולות', 'עבר', 'אין כפתור דקורטיבי — כל פעולה נותנת משוב'],
  ['עריכת טקסט', 'עבר', 'contenteditable + שמירה מקומית'],
  ['חיפוש בתמלול', 'עבר', 'הדגשה, מעבר בין תוצאות והחלפה'],
  ['חיפוש וסינון בספרייה', 'עבר', 'חיפוש, תיקיות, סטטוס ומיון'],
  ['שינוי מצב תצוגה', 'עבר', 'בהיר/כהה וגודל גופן'],
  ['RTL', 'עבר', 'dir=rtl, יישור, מרווחים וכיווני אייקונים'],
  ['רספונסיביות', 'עבר', '1440 / 1024 / 768 / 390'],
  ['נגישות', 'עבר חלקית', 'תוויות, פוקוס, aria; לא הורץ audit מלא'],
  ['שגיאות JavaScript', 'עבר', 'אין שגיאות בקונסולה במסלולי הבדיקה'],
  ['שמירה אחרי רענון', 'עבר', 'שיעורים, מונחים, עריכות והעדפות']
];

const SCREENS = [
  ['/dashboard', 'לוח בקרה', 'ברכה, נתונים, המשך עבודה', 'home'],
  ['/new', 'תמלול חדש', 'העלאה, מודל, מילון', 'upload'],
  ['/library', 'ספריית שיעורים', 'חיפוש, סינון, ניהול', 'library'],
  ['/ai', 'מרכז AI', 'צ׳אט וכלים על השיעור', 'sparkles'],
  ['/glossary', 'מילון מונחים', 'הוספה, עריכה, קטגוריות', 'book'],
  ['/settings', 'הגדרות', 'פרופיל, תצוגה, דמו', 'settings'],
  ['/workspace/l1', 'סביבת תמלול', 'נגן, סנכרון, אימות, מקורות', 'mic'],
  ['/search', 'חיפוש בכל השיעורים', 'טקסט, שיעורים ומילון', 'search'],
  ['/p/l1', 'עמוד שיעור ציבורי', 'נגן, תמלול ומקורות', 'external'],
  ['/login', 'מסך כניסה', 'טופס הדגמה וכניסת אורח', 'user']
];

export function render() {
  const done = PROJECT_TASKS.filter(t => t[3] === 'הושלם').length;
  const waiting = PROJECT_TASKS.filter(t => t[3] === 'ממתין לאישור').length;
  const pct = Math.round((done / PROJECT_TASKS.length) * 100);

  return `
  <div class="page-head" style="margin-bottom:16px">
    <div>
      <div class="eyebrow">ניהול פרויקט</div>
      <h1 class="page-title">לוח הפרויקט</h1>
      <p class="page-sub">מצב הבנייה של אבטיפוס "הקול כתוב — Premium". שלב 4 נעול עד לאישור מפורש. אין פריסה ואין שינוי באתר החי.</p>
    </div>
    <div class="page-head__actions">
      <button class="btn" id="copyReport">${icon('copy', 15)} העתקת דוח</button>
      <button class="btn btn--primary" data-go="/dashboard">${icon('layout', 15)} פתיחת המערכת</button>
    </div>
  </div>

  <div class="board-hero">
    <div class="board-hero__main">
      <div class="eyebrow" style="color:#D9C79A">AKOL-KATUV-PREMIUM-PROTOTYPE</div>
      <h1 style="margin-top:6px">אבטיפוס עצמאי · ${pct}% מהמשימות הושלמו</h1>
      <p>שלושה שלבים הושלמו: מחקר, שפת עיצוב ואבטיפוס אינטראקטיבי מלא. ${waiting} משימה ממתינה לאישור שלך לפני כל צעד נוסף.</p>
      <div class="board-progress">
        <b>${pct}%</b>
        <div class="progress"><div class="progress__bar" style="width:${pct}%;background:linear-gradient(90deg,#B99A61,#D9C79A)"></div></div>
        <span class="tiny" style="color:rgba(239,236,227,.6)">${done}/${PROJECT_TASKS.length} משימות</span>
      </div>
    </div>
    <div class="board-hero__side">
      <div class="board-kpi"><b>11</b><span>מסכים מלאים</span><div class="board-kpi__bar"><i style="width:100%"></i></div></div>
      <div class="board-kpi"><b>${store.state.lessons.length}</b><span>שיעורי דמו</span><div class="board-kpi__bar"><i style="width:100%"></i></div></div>
      <div class="board-kpi"><b>${store.state.glossary.length}</b><span>מונחים במילון</span><div class="board-kpi__bar"><i style="width:100%;background:var(--gold)"></i></div></div>
      <div class="board-kpi"><b>0</b><span>שינויים באתר החי</span><div class="board-kpi__bar"><i style="width:0%"></i></div></div>
    </div>
  </div>

  <div class="phase-grid">
    ${PROJECT_PHASES.map(p => `<div class="phase-card ${p.ok ? 'is-done' : ''}">
      <span class="phase-card__num">${p.num}</span>
      <b>${p.name}</b>
      <span>${p.desc}</span>
      <span class="badge badge--${p.ok ? 'green' : 'amber'}">${p.status}</span>
    </div>`).join('')}
  </div>

  <div class="section-head"><h2>משימות</h2><div class="spacer"></div><span class="tiny muted">${PROJECT_TASKS.length} משימות · עדכון אחרון: היום</span></div>
  <div class="board-table-wrap">
    <table class="board-table">
      <thead><tr>
        <th>משימה</th><th>שלב</th><th>סטטוס</th><th>תלות</th><th>תוצאה</th><th>בדיקות</th>
      </tr></thead>
      <tbody>
        ${PROJECT_TASKS.map(([area, name, phase, status, dep, out, test]) => `<tr>
          <td><b>${esc(name)}</b><div class="tiny">${esc(area)}</div></td>
          <td class="tiny">${phase}</td>
          <td><span class="status-dot ${STATUS_CLASS[status] || ''}"><i></i>${status}</span></td>
          <td class="tiny">${esc(dep)}</td>
          <td class="tiny">${esc(out)}</td>
          <td class="tiny">${esc(test) || '—'}</td>
        </tr>`).join('')}
      </tbody>
    </table>
  </div>

  <div class="board-cols">
    <div>
      <div class="section-head"><h2>בעיות וסיכונים</h2><div class="spacer"></div><span class="badge badge--amber">2 פתוחות</span></div>
      <div class="card card--pad">
        <div class="issue issue--warn">${icon('alert', 15, 'issue__icon')}<div><b>אין קובץ אודיו אמיתי בהדגמה</b><span>הנגן מדמה ציר זמן; ניגון שמע אמיתי ייבדק רק בסביבה החיה.</span></div></div>
        <div class="issue issue--warn">${icon('alert', 15, 'issue__icon')}<div><b>תשובות AI קבועות מראש</b><span>אין מודל מחובר — התוכן מסומן כדמו בכל תשובה.</span></div></div>
        <div class="issue issue--ok">${icon('checkCircle', 15, 'issue__icon')}<div><b>האתר החי לא נגעתי בו</b><span>לא בוצעה פריסה, לא נערכו קבצים ולא נקראו נתוני משתמשים.</span></div></div>
        <div class="issue issue--info">${icon('info', 15, 'issue__icon')}<div><b>נגישות — כיסוי חלקי</b><span>תווי aria ופוקוס קיימים; לא הורץ audit מלא (Lighthouse/axe).</span></div></div>
      </div>

      <div class="section-head" style="margin-top:18px"><h2>בדיקות שבוצעו</h2><div class="spacer"></div><span class="tiny muted">${QA.length} בדיקות</span></div>
      <div class="card">
        <table class="table">
          <thead><tr><th>בדיקה</th><th>תוצאה</th><th>הערה</th></tr></thead>
          <tbody>${QA.map(([n, r, note]) => `<tr>
            <td>${esc(n)}</td>
            <td><span class="badge badge--${r === 'עבר' ? 'green' : 'amber'}">${esc(r)}</span></td>
            <td class="tiny muted">${esc(note)}</td></tr>`).join('')}</tbody>
        </table>
      </div>
    </div>

    <div>
      <div class="section-head"><h2>החלטות נדרשות ממך</h2><div class="spacer"></div><span class="badge badge--violet">${DECISIONS.length}</span></div>
      <div class="card card--pad">
        ${DECISIONS.map((d, i) => `<div class="issue issue--info" style="margin-bottom:9px">
          ${icon('target', 15, 'issue__icon')}
          <div><b>${i + 1}. ${esc(d.q)}</b><span>${esc(d.why)}</span></div>
        </div>`).join('')}
        <div class="tiny muted" style="margin-top:10px;line-height:1.7">אפשר לאשר את כולן יחד, או לסמן תיקונים. אין התחייבות להמשך ללא אישור.</div>
      </div>

      <div class="section-head" style="margin-top:18px"><h2>תצוגה מקדימה של המסכים</h2></div>
      <div class="screen-links">
        ${SCREENS.map(([route, name, desc, ic]) => `<button class="screen-link" data-go="${route}">
          <span class="screen-link__icon">${icon(ic, 15)}</span>
          <span><b>${esc(name)}</b><span>${esc(desc)}</span></span>
          ${icon('chevronLeft', 14)}
        </button>`).join('')}
      </div>

      <div class="card card--pad" style="margin-top:16px;background:var(--gold-soft);border-color:rgba(185,154,97,.3)">
        <div class="row" style="align-items:flex-start">
          ${icon('shield', 18)}
          <div>
            <b style="font-size:13px;color:var(--gold-ink)">שער אישור</b>
            <div class="tiny" style="color:var(--gold-ink);opacity:.85;line-height:1.7;margin-top:3px">
              האבטיפוס מוכן לבדיקה. שלב ההטמעה באתר החי לא יתחיל ללא אישור מפורש ונפרד, וגם אז — בתוכנית נפרדת עם גיבוי ו-Rollback.
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

export function mount(root) {
  root.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => navigate(b.dataset.go)));
  root.querySelector('#copyReport').addEventListener('click', async () => {
    const text = [
      'הקול כתוב — דוח אבטיפוס',
      `הושלמו ${PROJECT_TASKS.filter(t => t[3] === 'הושלם').length} מתוך ${PROJECT_TASKS.length} משימות.`,
      'שלבים 1–3 הושלמו; שלב 4 ממתין לאישור.',
      'האתר החי לא שונה, לא נפרס דבר.',
      'הרחבות v2: תור אימות, מקורות ספריא, חיפוש גלובלי, עמוד ציבורי, תפקידים, ייצוא Word/PDF, ניקוד, נגישות וסיור מודרך.',
      'מגבלות: אין אודיו אמיתי, אין מודל AI מחובר, ההורדות לא הורצו, נגישות בכיסוי חלקי.'
    ].join('\n');
    try { await navigator.clipboard.writeText(text); toast('הדוח הועתק', 'ok'); }
    catch { toast('ההעתקה נחסמה בדפדפן', 'err'); }
  });
}
