/* ============================================================
   INSIGHTS — review queue, sources, nikud, global search.
   All demo content. Sefaria links point to real public texts.
   ============================================================ */
import { TRANSCRIPT } from './transcript.js';
import { store } from './store.js';
import { esc } from './ui.js';

/* ---------- תור האימות: מילים בסבירות נמוכה ---------- */
export const REVIEW_ITEMS = [
  { id: 'rv1', pid: 'p2', word: 'ממרא', suggestion: 'מַמְרֵא', reason: 'שם מקום', conf: 0.58 },
  { id: 'rv2', pid: 'p5', word: 'הרמב"ן', suggestion: 'הרמב״ן', reason: 'ראשי תיבות', conf: 0.71 },
  { id: 'rv3', pid: 'p5', word: 'וימהר', suggestion: 'וַיְמַהֵר', reason: 'פועל מקראי', conf: 0.64 },
  { id: 'rv4', pid: 'p6', word: 'תשעים ותשע', suggestion: 'תִּשְׁעִים וָתֵשַׁע', reason: 'שם מספר', conf: 0.69 },
  { id: 'rv5', pid: 'p8', word: 'יקח נא', suggestion: 'יֻקַּח נָא', reason: 'לשון מקרא', conf: 0.55 },
  { id: 'rv6', pid: 'p9', word: 'השכינה', suggestion: 'הַשְּׁכִינָה', reason: 'מונח תורני', conf: 0.73 },
  { id: 'rv7', pid: 'p11', word: 'עודנו', suggestion: 'עוֹדֶנּוּ', reason: 'צורת מקרא', conf: 0.61 },
  { id: 'rv8', pid: 'p12', word: 'חז"ל', suggestion: 'חז״ל', reason: 'ראשי תיבות', conf: 0.76 },
  { id: 'rv9', pid: 'p16', word: 'יהי רצון', suggestion: 'יְהִי רָצוֹן', reason: 'נוסח תפילה', conf: 0.67 }
].map(it => ({
  ...it,
  context: (TRANSCRIPT.paragraphs.find(p => p.id === it.pid) || {}).text || '',
  t: (TRANSCRIPT.paragraphs.find(p => p.id === it.pid) || {}).t || 0
}));

export function reviewState() {
  return store.state.reviews || {};
}
export function reviewPending() {
  const st = reviewState();
  return REVIEW_ITEMS.filter(it => !st[it.id]);
}
export function reviewCountLabel() {
  const n = reviewPending().length;
  return n ? `${n} לבדיקה` : 'הכול אומת';
}

/* מסמן מילה לא ודאית בתוך HTML של פסקה (רק כאשר אין טיוטה) */
export function markUncertain(html, pid) {
  const st = reviewState();
  let out = html;
  REVIEW_ITEMS.filter(it => it.pid === pid && !st[it.id]).forEach(it => {
    const needle = esc(it.word);
    const i = out.indexOf(needle);
    if (i === -1) return;
    out = out.slice(0, i) + `<mark class="conf-word" data-rv="${it.id}" tabindex="0" role="button" aria-label="מילה שזוהתה כלא ודאית">${needle}</mark>` + out.slice(i + needle.length);
  });
  return out;
}

/* ---------- מקורות: קישורים אמיתיים לספריא ---------- */
export const SOURCES = [
  {
    id: 's1', kind: 'פסוק', label: 'בראשית י״ח, א׳', t: 78, ref: 'Genesis.18.1',
    mention: 'וירא אליו ה\' באלוני ממרא, והוא יושב פתח האוהל כחום היום'
  },
  {
    id: 's2', kind: 'פרשן', label: 'רש״י על בראשית י״ח, א׳', t: 86, ref: 'Rashi_on_Genesis.18.1',
    mention: 'רש״י שואל מה עניין "כחום היום" ומביא את המדרש'
  },
  {
    id: 's3', kind: 'פרשן', label: 'רמב״ן על בראשית י״ח, ב׳', t: 349, ref: 'Ramban_on_Genesis.18.2',
    mention: 'הרמב״ן מעיר שהכתוב מדגיש את הריצה שלוש פעמים'
  },
  {
    id: 's4', kind: 'תלמוד', label: 'בבלי שבת קכ״ז, א׳', t: 703, ref: 'Shabbat.127a',
    mention: 'גדולה הכנסת אורחים מהקבלת פני השכינה'
  },
  {
    id: 's5', kind: 'פסוק', label: 'בראשית י״ח, ה׳', t: 614, ref: 'Genesis.18.5',
    mention: 'יקח נא מעט מים, ואקחה פת לחם'
  },
  {
    id: 's6', kind: 'פסוק', label: 'בראשית י״ח, כ״ב', t: 872, ref: 'Genesis.18.22',
    mention: 'ואברהם עודנו עומד לפני ה\''
  }
];

export const sefariaUrl = ref => `https://www.sefaria.org/${ref}?lang=he`;

/* ---------- ניקוד ופיסוק: הצעות לדוגמה ---------- */
export const NIKUD_CHANGES = [
  { id: 'n1', from: 'שלום וברכה', to: 'שָׁלוֹם וּבְרָכָה', kind: 'ניקוד' },
  { id: 'n2', from: 'הפרשה', to: 'הַפָּרָשָׁה', kind: 'ניקוד' },
  { id: 'n3', from: 'החסד', to: 'הַחֶסֶד', kind: 'ניקוד' },
  { id: 'n4', from: 'אברהם אבינו', to: 'אַבְרָהָם אָבִינוּ', kind: 'ניקוד' },
  { id: 'n5', from: 'התורה', to: 'הַתּוֹרָה', kind: 'ניקוד' },
  { id: 'n6', from: 'המידה', to: 'הַמִּדָּה', kind: 'ניקוד' },
  { id: 'n7', from: 'לכאורה', to: 'לִכְאוֹרָה', kind: 'ניקוד' },
  { id: 'n8', from: 'אבל שימו לב לפרט', to: 'אֲבָל שִׂימוּ לֵב לַפְּרָט', kind: 'ניקוד' },
  { id: 'n9', from: 'מכאן למדים כלל גדול', to: 'מִכָּאן לוֹמְדִים כְּלָל גָּדוֹל', kind: 'ניקוד' }
];

export const PUNCT_CHANGES = [
  { id: 'p1', from: 'אבל שימו לב לפרט שנראה טכני לכאורה:', to: 'אבל שִׂימוּ לֵב לַפְּרָט הַנִּרְאֶה טֶכְנִי לִכְאוֹרָה:', kind: 'פיסוק' },
  { id: 'p2', from: 'הוא לא רק מקום פיזי. הוא מידה.', to: 'הוא לֹא רַק מָקוֹם פִיזִי — הוּא מִדָּה.', kind: 'פיסוק' }
];

/* ---------- חיפוש בכל השיעורים ---------- */
export const FULLTEXT_LESSONS = ['l1', 'l2', 'l6'];

export function searchAll(raw) {
  const q = (raw || '').trim();
  if (!q) return { transcripts: [], lessons: [], terms: [], total: 0 };
  const transcripts = [];
  store.state.lessons.forEach(l => {
    if (!FULLTEXT_LESSONS.includes(l.id)) return;
    TRANSCRIPT.paragraphs.forEach(p => {
      const i = p.text.indexOf(q);
      if (i === -1) return;
      const start = Math.max(0, i - 60);
      const end = Math.min(p.text.length, i + q.length + 70);
      transcripts.push({
        lesson: l, pid: p.id, t: p.t,
        before: (start > 0 ? '…' : '') + p.text.slice(start, i),
        hit: q,
        after: p.text.slice(i + q.length, end) + (end < p.text.length ? '…' : '')
      });
    });
  });
  const lessons = store.state.lessons.filter(l =>
    (l.title + ' ' + l.tags.join(' ') + ' ' + (l.excerpt || '')).includes(q));
  const terms = store.state.glossary.filter(g =>
    (g.term + ' ' + g.definition + ' ' + (g.variants || '')).includes(q));
  return { transcripts, lessons, terms, total: transcripts.length + lessons.length + terms.length };
}

/* ---------- החלת תיקון בתוך פסקה ---------- */
export function replaceInElement(el, from, to) {
  if (!el) return false;
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let node, done = false;
  while ((node = walker.nextNode())) {
    const i = node.nodeValue.indexOf(from);
    if (i === -1) continue;
    node.nodeValue = node.nodeValue.slice(0, i) + to + node.nodeValue.slice(i + from.length);
    done = true;
    break;
  }
  return done;
}
