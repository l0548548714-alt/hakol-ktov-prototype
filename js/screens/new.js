import { icon } from '../icons.js';
import { store, uid } from '../store.js';
import { navigate } from '../router.js';
import { $, fmtDuration, toast, esc } from '../ui.js';

const DEMO_FILE = { name: 'shiur-varera-24min.mp3', size: 24.6, duration: 1458, format: 'MP3 · 128kbps · 44.1kHz' };

export function render() {
  return `
  <div class="page-head">
    <div>
      <div class="eyebrow">תמלול חדש</div>
      <h1 class="page-title">שיעור חדש לאולפן</h1>
      <p class="page-sub">העלה קובץ שמע, בחר את מודל התמלול ואת המילון — והתמלול יתחיל לעבוד ברקע.</p>
    </div>
    <div class="page-head__actions">
      <button class="btn btn--ghost" data-go="/dashboard">${icon('arrowRight', 16)} חזרה ללוח הבקרה</button>
    </div>
  </div>

  <div class="mini-steps" aria-label="שלבי התמלול">
    <div class="mini-step is-on"><i>1</i><b>בוחרים קובץ</b><span>גרירה או בחירה</span></div>
    <div class="mini-step"><i>2</i><b>מגדירים</b><span>מודל ומילון</span></div>
    <div class="mini-step"><i>3</i><b>מתחילים</b><span>התמלול רץ ברקע</span></div>
    <div class="spacer"></div>
    <span class="tiny muted mini-steps__hint">${icon('info', 12)} אין לך קובץ? „קובץ הדגמה” מספיק כדי לראות את כל התהליך</span>
  </div>

  <div class="new-grid">
    <div>
      <div class="dropzone" id="dropzone" tabindex="0" role="button" aria-label="גרור קובץ שמע לכאן או לחץ לבחירת קובץ">
        <div class="dropzone__icon">${icon('upload', 26)}</div>
        <h3>גרור לכאן קובץ שמע</h3>
        <p>MP3, WAV, M4A או OGG — עד 2GB. אפשר גם להעלות הקלטה מהטלפון.</p>
        <div class="dropzone__actions">
          <button class="btn btn--primary" id="pickFile">${icon('folder', 16)} בחירת קובץ</button>
          <button class="btn" id="demoFile">${icon('zap', 16)} קובץ הדגמה</button>
        </div>
        <div class="dropzone__hint">בהדגמה: בחירת קובץ אינה מעלה דבר לשרת</div>
        <input type="file" id="fileInput" accept="audio/*" hidden>
      </div>

      <div id="fileArea"></div>

      <div class="card card--pad" style="margin-top:16px">
        <div class="row" style="margin-bottom:12px">
          <span class="stat-card__icon">${icon('book', 15)}</span>
          <b style="font-size:13px">מילון מונחים והנחיות</b>
          <div class="spacer"></div>
          <button class="btn btn--ghost btn--sm" data-go="/glossary">ניהול המילון ${icon('external', 13)}</button>
        </div>
        <div class="grid" style="grid-template-columns:1fr 1fr;gap:12px">
          <div class="field">
            <label class="field__label" for="glossarySel">מילון פעיל</label>
            <select class="select" id="glossarySel">
              <option value="torah">מילון תורני כללי (${store.state.glossary.length} מונחים)</option>
              <option value="parasha">פרשת השבוע — מונחים נבחרים</option>
              <option value="none">ללא מילון</option>
            </select>
          </div>
          <div class="field">
            <label class="field__label" for="speakersSel">זיהוי דוברים</label>
            <select class="select" id="speakersSel">
              <option value="auto">אוטומטי לפי קול</option>
              <option value="1">דובר אחד</option>
              <option value="2">שני דוברים</option>
            </select>
          </div>
        </div>
        <div class="field" style="margin-top:12px">
          <label class="field__label" for="prompt">הנחיה למודל <span class="tiny muted">(אופציונלי)</span></label>
          <textarea class="textarea" id="prompt" placeholder="לדוגמה: שיעור תורני בעברית, לשון ישיבתית, שמות פרשנים — רש״י, רמב״ן, רמב״ם. יש לשמור על מונחים כמו 'סוגיא' ו'מידת הדין'.">שיעור תורני בעברית, לשון ישיבתית. שמות פרשנים: רש״י, רמב״ן, רמב״ם, מדרש. לשמור על המונחים כפי שנאמרו.</textarea>
        </div>
      </div>
    </div>

    <aside>
      <div class="card card--pad">
        <div class="section-head" style="margin-bottom:12px"><h2>הגדרות תמלול</h2></div>
        <div class="settings-block">
          <div class="field">
            <span class="field__label">מודל</span>
            <label class="option-card"><input type="radio" name="model" value="accurate" checked>
              <span class="option-card__text"><b>עברית מדויקת</b><span>הדיוק הגבוה ביותר · איטי יותר</span></span></label>
            <label class="option-card"><input type="radio" name="model" value="fast">
              <span class="option-card__text"><b>עברית מהירה</b><span>מהיר פי 2 · מתאים לשיחות</span></span></label>
            <label class="option-card"><input type="radio" name="model" value="multi">
              <span class="option-card__text"><b>רב-לשוני</b><span>עברית, אנגלית ויידיש מעורבות</span></span></label>
          </div>

          <div class="field">
            <label class="field__label" for="langSel">שפת השיעור</label>
            <select class="select" id="langSel">
              <option>עברית</option><option>עברית + יידיש</option><option>עברית + אנגלית</option><option>אנגלית</option>
            </select>
          </div>

          <div>
            <div class="tone-row"><span class="tone-row__text">פיסוק אוטומטי<small>פסיקים, נקודות וסימני שאלה</small></span>
              <label class="switch"><input type="checkbox" id="setPunct" checked><span class="switch__track"><span class="switch__thumb"></span></span></label></div>
            <div class="tone-row"><span class="tone-row__text">חותמות זמן<small>סנכרון כל פסקה לשמע</small></span>
              <label class="switch"><input type="checkbox" id="setTime" checked><span class="switch__track"><span class="switch__thumb"></span></span></label></div>
            <div class="tone-row"><span class="tone-row__text">זיהוי דוברים<small>תיוג "הרב" / "שואל"</small></span>
              <label class="switch"><input type="checkbox" id="setSpeakers" checked><span class="switch__track"><span class="switch__thumb"></span></span></label></div>
          </div>

          <div class="progress-panel" id="progressPanel" hidden>
            <h4 id="progTitle">מתמלל…</h4>
            <p id="progSub">מכין את הקובץ</p>
            <div class="progress progress--gold"><div class="progress__bar" id="progBar" style="width:4%"></div></div>
            <div class="progress-steps" id="progSteps">
              <div data-step="1">${icon('checkCircle', 12)} פיצול השמע לקטעים</div>
              <div data-step="2">${icon('checkCircle', 12)} תמלול וזיהוי דוברים</div>
              <div data-step="3">${icon('checkCircle', 12)} החלת מילון המונחים</div>
              <div data-step="4">${icon('checkCircle', 12)} יישור חותמות זמן</div>
            </div>
          </div>

          <button class="btn btn--primary btn--lg btn--block" id="startBtn">${icon('mic', 18)} התחל תמלול</button>
          <div class="tiny muted center" style="line-height:1.6">בהדגמה: התמלול מדומה. לא נשלח שמע,<br>לא נדרש מפתח API ולא נצרך חיבור לשרת.</div>
        </div>
      </div>

      <div class="card card--pad" style="margin-top:14px;background:var(--surface-2)">
        <div class="row" style="align-items:flex-start">
          ${icon('info', 17)}
          <div class="tiny" style="line-height:1.7;color:var(--muted)">
            <b style="color:var(--ink);font-size:12px">איך זה עובד במערכת האמיתית?</b><br>
            הקובץ נחתך לקטעים של עד 20 דקות, כל קטע מתומלל בנפרד, והתוצאות מתמזגות לתמלול אחד עם חותמות זמן.
          </div>
        </div>
      </div>
    </aside>
  </div>`;
}

export function mount(root) {
  let file = null;
  let running = false;
  const dz = $('#dropzone');
  const input = $('#fileInput');
  const fileArea = $('#fileArea');

  const paintFile = () => {
    if (!file) { fileArea.innerHTML = ''; return; }
    fileArea.innerHTML = `<div class="file-pill">
      <span class="file-pill__icon">${icon('headphones', 18)}</span>
      <span class="file-pill__main">
        <span class="file-pill__name">${esc(file.name)}</span>
        <span class="file-pill__meta">${file.size}MB · ${fmtDuration(file.duration)} · ${esc(file.format)}</span>
        <span class="file-pill__bar"><span class="file-pill__fill" style="width:100%"></span></span>
      </span>
      <span class="badge badge--green">${icon('check', 11)} נקרא</span>
      <button class="icon-btn" id="removeFile" aria-label="הסר קובץ">${icon('x', 15)}</button>
    </div>`;
    $('#removeFile').addEventListener('click', () => { file = null; paintFile(); });
  };

  const useFile = (f) => {
    file = { ...DEMO_FILE, name: f.name || DEMO_FILE.name };
    paintFile();
    toast('הקובץ נקרא בהצלחה — אפשר להתחיל', 'ok');
  };

  dz.addEventListener('click', e => { if (e.target.closest('button')) return; input.click(); });
  dz.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  $('#pickFile').addEventListener('click', e => { e.stopPropagation(); input.click(); });
  $('#demoFile').addEventListener('click', e => { e.stopPropagation(); useFile({ name: DEMO_FILE.name }); });
  input.addEventListener('change', () => { if (input.files[0]) useFile(input.files[0]); });

  ['dragenter', 'dragover'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('is-drag'); }));
  ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('is-drag'); }));
  dz.addEventListener('drop', e => {
    const f = e.dataTransfer.files[0];
    if (f) useFile(f);
  });

  $('#startBtn').addEventListener('click', () => {
    if (running) return;
    if (!file) {
      toast('צריך לבחור קובץ שמע לפני שמתחילים', 'err');
      dz.style.borderColor = 'var(--red)';
      setTimeout(() => { dz.style.borderColor = ''; }, 1400);
      dz.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    running = true;
    const btn = $('#startBtn');
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner"></span> מתמלל…`;
    const panel = $('#progressPanel');
    panel.hidden = false;
    const model = document.querySelector('input[name="model"]:checked').value;
    const modelName = { accurate: 'עברית מדויקת', fast: 'עברית מהירה', multi: 'רב-לשוני' }[model];
    const steps = [1, 2, 3, 4];
    let pct = 0, stepIdx = 0;
    const timer = setInterval(() => {
      pct = Math.min(100, pct + 4 + Math.random() * 5);
      $('#progBar').style.width = pct + '%';
      $('#progSub').textContent = pct < 30 ? 'מפצל את השמע לקטעים…' : pct < 62 ? 'מתמלל קטע 2 מתוך 3…' : pct < 90 ? 'מחיל מילון מונחים ומסנכרן זמנים…' : 'מסיים…';
      const target = Math.min(4, Math.floor(pct / 25) + 1);
      if (target !== stepIdx) {
        stepIdx = target;
        steps.forEach(s => {
          const el = panel.querySelector(`[data-step="${s}"]`);
          el.classList.toggle('is-done', s < stepIdx);
          el.classList.toggle('is-now', s === stepIdx);
        });
      }
      if (pct >= 100) {
        clearInterval(timer);
        steps.forEach(s => panel.querySelector(`[data-step="${s}"]`).classList.add('is-done'));
        const id = uid('l');
        const title = 'שיעור חדש · ' + file.name.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]/g, ' ');
        store.addLesson({
          id, title, date: new Date().toISOString().slice(0, 10), duration: file.duration,
          status: 'ready', folder: 'parasha', tags: ['שיעור חדש'], words: 1840,
          lang: 'עברית', model: modelName, excerpt: 'תמלול הדגמה חדש — התוכן נוצר לצורך האבטיפוס.',
          cover: 'navy', progress: 100, transcriptId: 't1'
        });
        toast('התמלול הושלם — פותח את סביבת העבודה', 'ok');
        setTimeout(() => navigate(`/workspace/${id}`), 550);
      }
    }, 260);
  });
}
