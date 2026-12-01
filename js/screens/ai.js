import { icon } from '../icons.js';
import { store } from '../store.js';
import { navigate } from '../router.js';
import { $, $$, esc, md, toast, confirmDialog, copyText, openMenu, openModal } from '../ui.js';
import { AI_ANSWERS, AI_GREETING, TRANSCRIPT } from '../transcript.js';
import { AI_SUGGESTIONS } from '../data.js';
import { NIKUD_CHANGES, PUNCT_CHANGES } from '../insights.js';

const TOOL_MAP = [
  { key: 'summary', label: 'סיכום השיעור', icon: 'fileText', prompt: 'סכם את השיעור בעשרה סעיפים' },
  { key: 'sources', label: 'חילוץ מקורות', icon: 'quote', prompt: 'חלץ את כל המקורות שהוזכרו' },
  { key: 'topics', label: 'חלוקה לנושאים', icon: 'layers', prompt: 'חלק את השיעור לנושאים' },
  { key: 'language', label: 'תיקון לשוני', icon: 'type', prompt: 'תקן את הלשון והפיסוק' },
  { key: 'nikud', label: 'ניקוד ופיסוק', icon: 'wand', prompt: 'הוסף ניקוד ופיסוק' },
  { key: 'abstract', label: 'תקציר קצר', icon: 'alignRight', prompt: 'כתוב תקציר קצר' },
  { key: 'questions', label: 'שאלות על השיעור', icon: 'message', prompt: 'נסח שאלות לבדיקת הבנה' }
];

const decodeEntities = s => String(s)
  .replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'")
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&amp;/g, '&');

export function render(route = {}) {
  const params = { query: route.query || {} };
  const lessons = store.state.lessons.filter(l => l.status !== 'processing');
  const current = store.lesson(params.query?.lesson) || lessons[0];
  const history = store.state.aiHistory || [];

  return `
  <div class="page-head" style="margin-bottom:16px">
    <div>
      <div class="eyebrow">מרכז AI</div>
      <h1 class="page-title">שאל את השיעור</h1>
      <p class="page-sub">סיכום, מקורות, נושאים ותיקון לשוני — מתוך התמלול הפתוח. כל התשובות כאן הן <b>הדגמה</b> ואינן נשלחות לשרת.</p>
    </div>
    <div class="page-head__actions">
      <button class="btn" id="lessonBtn">${icon('book', 16)} <span id="lessonLabel">${esc(current?.title || 'בחר שיעור')}</span> ${icon('chevronDown', 14)}</button>
      <button class="btn btn--ghost" id="clearChat" data-tip="ניקוי השיחה">${icon('refresh', 16)}</button>
    </div>
  </div>

  <div class="ai-grid">
    <section class="chat-panel">
      <header class="chat-head">
        <span class="chat-head__avatar">${icon('sparkles', 17)}</span>
        <div>
          <b>עוזר העריכה</b>
          <span>מחובר לתמלול · ${esc(current?.title?.split('·')[0] || 'שיעור')}</span>
        </div>
        <div class="spacer"></div>
        <span class="badge badge--gold">${icon('shield', 11)} הדגמה</span>
      </header>

      <div class="chat-stream" id="chatStream"></div>

      <div class="chat-compose">
        <div class="chat-compose__row">
          <textarea id="chatInput" rows="1" placeholder="שאל על השיעור, בקש סיכום או מקורות…" aria-label="הודעת צ'אט"></textarea>
          <button class="btn btn--primary" id="sendBtn" aria-label="שליחה">${icon('send', 17)}</button>
        </div>
        <div class="chat-compose__hint">${icon('keyboard', 11)} Enter לשליחה · Shift+Enter לשורה חדשה · התשובות לדוגמה בלבד, לא נשלח דבר לשרת</div>
      </div>
    </section>

    <aside class="ai-tools">
      <div class="ai-tool-group">
        <h3>${icon('wand', 13)} כלים על השיעור</h3>
        ${TOOL_MAP.map(t => `<button class="ai-tool" data-tool="${t.key}">
          <span class="ai-tool__icon">${icon(t.icon, 14)}</span>
          <span><b>${t.label}</b><span>${esc(t.prompt)}</span></span>
          ${icon('chevronLeft', 14)}
        </button>`).join('')}
      </div>
      <div class="ai-tool-group">
        <h3>${icon('info', 13)} מגבלות הדגמה</h3>
        <div class="ai-demo-note">
          ${icon('shield', 13)}
          <div>באבטיפוס אין חיבור למודל אמיתי: התשובות נכתבו מראש עבור שיעור הדמו. במערכת החיה כל בקשה תעבור דרך שרת התמלול עם מפתח ה-API של המשתמש.</div>
        </div>
        <div class="tiny muted" style="margin-top:9px;line-height:1.7">
          הזמנים בתשובות (למשל <span class="mono">00:05:49</span>) מצביעים על מיקום בנגן — לחיצה על סיכום תפתח את השיעור.
        </div>
      </div>
      <div class="ai-tool-group">
        <h3>${icon('layers', 13)} הקשר נוכחי</h3>
        <div class="match-card">
          <div class="match-card__row"><span>שיעור</span><b style="text-align:end">${esc(current?.title || '—')}</b></div>
          <div class="match-card__row"><span>משך</span><b>24:18</b></div>
          <div class="match-card__row"><span>מילים</span><b>1,840</b></div>
          <div class="match-card__row"><span>הודעות בשיחה</span><b id="msgCount">${history.length}</b></div>
        </div>
      </div>
    </aside>
  </div>`;
}

export function mount(root, params = {}) {
  params = { query: params.query || {} };
  const stream = $('#chatStream');
  const input = $('#chatInput');
  const lessonId = store.lesson(params.query?.lesson)?.id || store.state.lessons[0]?.id;
  let busy = false;

  const saveHistory = () => { store.state.aiHistory = messages; store.save(); };
  let messages = (store.state.aiHistory || []).slice();

  const linkTimecodes = src => String(src).replace(/\b(\d{1,2}):(\d{2})(?::(\d{2}))?\b/g, (full, a, b, c) => {
    const sec = c != null ? (+a) * 3600 + (+b) * 60 + (+c) : (+a) * 60 + (+b);
    if (sec > 6000) return full;
    return `<button class="cite" data-t="${sec}" title="פתיחת השיעור בזמן הזה">${icon('playCircle', 10)} ${full}</button>`;
  });

  const bubble = (role, html, { footer = true } = {}) => {
    const wrap = document.createElement('div');
    wrap.className = `bubble ${role === 'user' ? 'bubble--user' : ''}`;
    const linked = role === 'assistant' ? linkTimecodes(html) : html;
    wrap.innerHTML = `${role === 'user' ? '' : `<span class="bubble__avatar">${icon('sparkles', 14)}</span>`}
      <div class="bubble__body">${linked}
        ${role === 'assistant' && footer ? `<div class="bubble__foot">
          <span>${icon('shield', 10)} תשובת הדגמה</span>
          <button data-copy>${icon('copy', 10)} העתקה</button>
          <button data-open>${icon('playCircle', 10)} פתח בשיעור</button>
          <button data-regen>${icon('refresh', 10)} נסח מחדש</button>
        </div>` : ''}
      </div>`;
    stream.appendChild(wrap);
    if (role === 'assistant') {
      wrap.querySelector('[data-copy]')?.addEventListener('click', async () => {
        const ok = await copyText(wrap.querySelector('.bubble__body').innerText);
        toast(ok ? 'התשובה הועתקה' : 'ההעתקה נחסמה', ok ? 'ok' : 'err');
      });
      wrap.querySelector('[data-open]')?.addEventListener('click', () => lessonId && navigate(`/workspace/${lessonId}`));
      wrap.querySelector('[data-regen]')?.addEventListener('click', () => toast('בהדגמה התשובה קבועה — במערכת החיה המודל ינסח מחדש', 'info'));
      wrap.querySelectorAll('.cite').forEach(b => b.addEventListener('click', () => {
        if (lessonId) navigate(`/workspace/${lessonId}?t=${b.dataset.t}`);
      }));
    }
    stream.scrollTop = stream.scrollHeight;
    return wrap;
  };

  const paintEmpty = () => {
    stream.innerHTML = `
      <div class="chat-empty">
        <h3>איך אפשר לעזור?</h3>
        <p>בחר כלי מהצד, או שאל שאלה חופשית על השיעור הפתוח.</p>
        <div class="chat-suggestions">
          ${AI_SUGGESTIONS.map(s => `<button class="chat-suggestion" data-s="${s.title}">
            <b>${icon(s.icon, 12)} ${s.title}</b>
            <span>${s.desc}</span>
          </button>`).join('')}
        </div>
      </div>`;
    stream.querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => {
      const item = AI_SUGGESTIONS.find(s => s.title === b.dataset.s);
      send(item.prompt, item.title);
    }));
  };

  const paintHistory = () => {
    if (!messages.length) return paintEmpty();
    stream.innerHTML = '';
    messages.forEach(m => bubble(m.role, m.html || esc(m.text)));
  };

  const answerFor = text => {
    const t = text || '';
    if (/מקור|מקורות|פסוק|מדרש/.test(t)) return AI_ANSWERS.sources;
    if (/נושא|פרק|חלוקה|מבנה/.test(t)) return AI_ANSWERS.topics;
    if (/לשון|תיקון|פיסוק|ניסוח/.test(t)) return AI_ANSWERS.language;
    if (/תקציר|קצר/.test(t)) return AI_ANSWERS.abstract;
    if (/שאל/.test(t)) return AI_ANSWERS.questions;
    if (/סיכום|סכם|עיקר/.test(t)) return AI_ANSWERS.summary;
    return `### תשובת הדגמה
לא הצלחתי למצוא תשובה מדויקת לשאלה הזו בסט ההדגמה, אבל הנה מה שאני יודע על השיעור:

- **נושא מרכזי:** הכנסת אורחים כמידת החסד בפרשת וירא.
- **טענה חוזרת:** המידה נמדדת דווקא בשעת הקושי.
- **מקורות עיקריים:** בראשית י"ח, רש"י, רמב"ן ומדרש.

אפשר לנסות: "סכם את השיעור", "חלץ מקורות" או "חלק לנושאים".`;
  };

  const send = (text, forcedKey) => {
    if (busy) return;
    const q = (text || '').trim();
    if (!q) { toast('כתוב שאלה קודם', 'err'); return; }
    busy = true;
    messages.push({ role: 'user', text: q, html: esc(q) });
    paintHistory();
    input.value = '';
    input.style.height = 'auto';
    $('#msgCount') && ($('#msgCount').textContent = String(messages.length));

    const typing = document.createElement('div');
    typing.className = 'bubble';
    typing.innerHTML = `<span class="bubble__avatar">${icon('sparkles', 14)}</span><div class="bubble__body"><div class="typing-bubble"><i></i><i></i><i></i></div></div>`;
    stream.appendChild(typing);
    stream.scrollTop = stream.scrollHeight;

    setTimeout(() => {
      typing.remove();
      const key = forcedKey || TOOL_MAP.find(t => q.includes(t.label.replace('השיעור', '').trim()))?.key;
      const answer = AI_ANSWERS[key] || answerFor(q);
      const html = md(answer);
      messages.push({ role: 'assistant', html });
      bubble('assistant', html);
      saveHistory();
      busy = false;
    }, 850 + Math.random() * 500);
  };

  const submit = () => send(input.value);
  $('#sendBtn').addEventListener('click', submit);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); }
  });
  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = Math.min(120, input.scrollHeight) + 'px';
  });

  const openNikud = () => {
    const all = [...NIKUD_CHANGES, ...PUNCT_CHANGES];
    openModal({
      title: 'ניקוד ופיסוק',
      sub: 'הצעות לשיפור הלשון. אתה מאשר מה שנכון — שום דבר לא משתנה לבד.',
      wide: true,
      body: `<div class="nikud-note">${icon('info', 13)} בהדגמה ההצעות מגיעות ממילון מילים מוכר. מילה שאינה במילון נשארת כפי שהיא.</div>
        <div class="nikud-head"><span>הצעה</span><span>לפני</span><span>אחרי</span></div>
        <div class="nikud-list">${all.map(c => `<label class="nikud-row">
          <input type="checkbox" data-nk="${c.id}" checked>
          <span class="nikud-row__kind">${esc(c.kind)}</span>
          <span class="nikud-row__from">${esc(c.from)}</span>
          <span class="nikud-row__arrow">${icon('arrowLeft', 12)}</span>
          <span class="nikud-row__to">${esc(c.to)}</span>
        </label>`).join('')}</div>
        <div class="tiny muted" style="margin-top:10px;line-height:1.7">${icon('info', 11)} ההצעות יישמרו כטיוטה בשיעור הפתוח. אפשר לבטלן בעורך ב-Ctrl+Z.</div>`,
      footer: `<button class="btn" data-x>ביטול</button><div class="spacer"></div>
        <button class="btn btn--gold" data-apply>${icon('check', 14)} החל נבחרים (${all.length})</button>`,
      onMount(modal, close) {
        modal.querySelector('[data-x]').addEventListener('click', close);
        modal.querySelector('[data-apply]').addEventListener('click', () => {
          const chosen = all.filter(c => modal.querySelector(`[data-nk="${c.id}"]`)?.checked);
          let applied = 0;
          const drafts = store.state.editorDrafts || (store.state.editorDrafts = {});
          drafts[lessonId] = drafts[lessonId] || {};
          chosen.forEach(c => {
            TRANSCRIPT.paragraphs.forEach(p => {
              const cur = drafts[lessonId][p.id] != null
                ? decodeEntities(String(drafts[lessonId][p.id]).replace(/<[^>]+>/g, ''))
                : p.text;
              if (!cur.includes(c.from)) return;
              drafts[lessonId][p.id] = esc(cur.split(c.from).join(c.to));
              applied += 1;
            });
          });
          store.save();
          close();
          toast(applied ? `${applied} תיקוני ניקוד ופיסוק נשמרו בשיעור` : 'לא נמצא טקסט מתאים בעורך', applied ? 'ok' : 'info');
        });
      }
    });
  };

  $$('[data-tool]').forEach(btn => btn.addEventListener('click', () => {
    const t = TOOL_MAP.find(x => x.key === btn.dataset.tool);
    if (t.key === 'nikud') return openNikud();
    send(t.prompt, t.key);
  }));

  $('#clearChat').addEventListener('click', async () => {
    if (!messages.length) { toast('השיחה כבר ריקה', 'info'); return; }
    const ok = await confirmDialog({ title: 'לנקות את השיחה?', body: 'כל ההודעות בשיחה הנוכחית יימחקו. אפשר להתחיל שיחה חדשה בכל רגע.', confirmLabel: 'ניקוי' });
    if (!ok) return;
    messages = [];
    store.state.aiHistory = [];
    store.save();
    paintHistory();
    $('#msgCount').textContent = '0';
    toast('השיחה נוקתה', 'ok');
  });

  $('#lessonBtn').addEventListener('click', e => {
    openMenu(e.currentTarget, store.state.lessons.map(l => ({
      label: l.title,
      icon: l.id === lessonId ? 'check' : 'book',
      onClick: () => { navigate(`/ai?lesson=${l.id}`); }
    })), { align: 'end' });
  });

  paintHistory();
}
