import { icon, logoSvg } from '../icons.js';
import { session } from '../store.js';
import { navigate } from '../router.js';
import { toast, $ } from '../ui.js';

export function render() {
  return `
  <div class="auth">
    <section class="auth__hero" aria-label="הקול כתוב">
      <div class="auth__brand">
        ${logoSvg(42)}
        <div class="brand__text">
          <div class="brand__name">הקול כתוב</div>
          <div class="brand__sub">Premium Editorial AI</div>
        </div>
      </div>
      <div class="auth__mark">${logoSvg(420, '#B99A61')}</div>

      <div class="auth__quote">
        <div class="eyebrow" style="color:#D9C79A">אולפן תמלול תורני</div>
        <blockquote style="margin-top:14px">הקול נשמע פעם אחת.<br>הטקסט נשאר <em>לדורות</em>.</blockquote>
        <p>מתמללים שיעור, עורכים אותו בעזרת כלי AI, ומגישים טקסט מדויק — במקום אחד, בלי לאבד את הרצף.</p>
        <div class="auth__hero-foot">
          <div class="auth__stat"><b>98.2%</b><span>דיוק ממוצע</span></div>
          <div class="auth__stat"><b>24 דק׳</b><span>שיעור ממוצע</span></div>
          <div class="auth__stat"><b>12</b><span>מונחים בשיעור</span></div>
        </div>
      </div>
    </section>

    <section class="auth__panel">
      <div class="auth__card">
        <div class="auth__panel-head">
          ${logoSvg(34)}
          <div class="brand__name" style="font-family:var(--font-display);font-size:var(--fs-18)">הקול כתוב</div>
        </div>
        <h1 class="auth__hello">ברוכים הבאים לאולפן</h1>
        <p class="auth__sub">כניסה לסביבת ההדגמה. אין חיבור לחשבון אמיתי, ואין שימוש בפרטים שלך.</p>

        <div class="auth__demo">
          ${icon('shield', 18)}
          <div><b>סביבת Demo בלבד.</b> כל שיעור, מונח ושם הם פיקטיביים. אפשר להזין כל כתובת דוא״ל וסיסמה בת 4 תווים.</div>
        </div>

        <form class="auth__form" id="loginForm" novalidate>
          <div class="field">
            <label class="field__label" for="email">כתובת דוא״ל</label>
            <input class="input" id="email" name="email" type="email" inputmode="email" placeholder="demo@akol-studio.local" autocomplete="username" dir="ltr">
            <div class="field__error" id="emailErr" hidden>יש להזין כתובת דוא״ל תקינה</div>
          </div>
          <div class="field">
            <label class="field__label" for="password">סיסמה</label>
            <input class="input" id="password" name="password" type="password" placeholder="••••••" autocomplete="current-password">
            <div class="field__error" id="passErr" hidden>הסיסמה קצרה מדי — לפחות 4 תווים</div>
          </div>
          <div class="row" style="justify-content:space-between;font-size:12px">
            <label class="switch" style="gap:8px">
              <input type="checkbox" id="remember" checked>
              <span class="switch__track"><span class="switch__thumb"></span></span>
              <span class="switch__text">זכור אותי</span>
            </label>
            <button type="button" class="btn btn--ghost btn--sm" id="forgot">שכחתי סיסמה</button>
          </div>
          <button class="btn btn--primary btn--lg btn--block" type="submit" id="submitBtn">
            ${icon('arrowLeft', 18)} כניסה למערכת
          </button>
        </form>

        <div class="auth__sep">או</div>

        <button class="btn btn--block" id="googleBtn" style="height:44px">
          <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.6z"/><path fill="#34A853" d="M12 24c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.3 1.1-3.9 1.1-3 0-5.6-2-6.5-4.8H1.7v3A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.5 14.6a7.2 7.2 0 0 1 0-4.6v-3H1.7a12 12 0 0 0 0 10.6z"/><path fill="#EA4335" d="M12 4.8c1.7 0 3.2.6 4.4 1.7l3.2-3.2A12 12 0 0 0 1.7 7l3.8 3c.9-2.8 3.5-5.2 6.5-5.2z"/></svg>
          כניסה עם Google (הדגמה)
        </button>

        <button class="btn btn--ghost btn--block btn--sm" id="guestBtn" style="margin-top:8px">
          ${icon('eye', 15)} כניסת אורח — סיור מהיר
        </button>

        <p class="auth__legal">
          הכניסה לאבטיפוס אינה יוצרת חשבון ואינה שולחת נתונים לשרת.<br>
          <a href="#" id="termsLink">תנאי שימוש</a> · <a href="#/project">לוח הפרויקט</a>
        </p>
      </div>
    </section>
  </div>`;
}

export function mount() {
  const form = $('#loginForm');
  const email = $('#email');
  const pass = $('#password');
  const sign = (name, mail) => {
    session.set({ name, email: mail, via: 'demo' });
    toast(`שלום ${name} — נכנסת לסביבת ההדגמה`, 'ok');
    navigate('/dashboard');
  };
  const submit = e => {
    e?.preventDefault();
    let ok = true;
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()) || email.value.trim() === 'demo';
    $('#emailErr').hidden = emailOk;
    email.setAttribute('aria-invalid', String(!emailOk));
    if (!emailOk) ok = false;
    const passOk = pass.value.length >= 4;
    $('#passErr').hidden = passOk;
    if (!passOk) ok = false;
    if (!ok) return;
    const btn = $('#submitBtn');
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner"></span> מתחבר…`;
    setTimeout(() => {
      btn.disabled = false;
      btn.innerHTML = `${icon('arrowLeft', 18)} כניסה למערכת`;
      sign('הרב דוד כהן', email.value.trim());
    }, 650);
  };
  form.addEventListener('submit', submit);
  $('#googleBtn').addEventListener('click', () => {
    toast('כניסת Google היא הדגמה — מתחבר כאורח מקומי', 'info');
    setTimeout(() => sign('הרב דוד כהן', 'demo@akol-studio.local'), 400);
  });
  $('#guestBtn').addEventListener('click', () => sign('אורח', 'guest@demo.local'));
  $('#forgot').addEventListener('click', () => toast('בסביבת הדגמה אין איפוס סיסמה — הזן כל סיסמה בת 4 תווים', 'info'));
  $('#termsLink').addEventListener('click', e => { e.preventDefault(); toast('מסמך תנאים אינו חלק מהאבטיפוס', 'info'); });
  email.value = 'demo@akol-studio.local';
  pass.value = 'demo1234';
}
