#!/usr/bin/env node
/* ============================================================
   בודק תמלול אחרי שמורידים את קובץ ה-SRT מהסטודיו:

     node scripts/verify-transcript.mjs lesson.srt --duration 1:32:10
     node scripts/verify-transcript.mjs lesson.srt --audio lesson.m4a

   עונה על שתי שאלות:
     1. האם התמלול מגיע לסוף ההקלטה האמיתי (ולא נקטע באמצע).
     2. האם יש מילים כפולות בתפר בין חלקים של שיעור ארוך.

   יוצא בקוד 1 אם נמצאה בעיה, כדי שאפשר להריץ בשרשרת בדיקות.
   ============================================================ */
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const toMs = value => {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  if (/^\d+(\.\d+)?$/.test(text)) return Math.round(Number(text) * 1000);
  const m = /(?:(\d+):)?(\d{1,2}):(\d{1,2})(?:[,.](\d{1,3}))?/.exec(text);
  if (!m) return null;
  return (+(m[1] || 0)) * 3600000 + (+m[2]) * 60000 + (+m[3]) * 1000
    + (m[4] ? Number(m[4].padEnd(3, '0')) : 0);
};

const clock = ms => {
  const s = Math.max(0, Math.round(ms / 1000));
  const p = n => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
};

const cut = text => text
  .replace(/[.,!?;:…"׳״'()\-–—]/g, ' ')
  .split(/\s+/)
  .filter(Boolean);

const parseSrt = srt => srt
  .replace(/\r/g, '')
  .split(/\n{2,}/)
  .map(block => block.split('\n').filter(line => line.trim() !== ''))
  .map(lines => {
    const timeLine = lines.find(line => line.includes('-->'));
    if (!timeLine) return null;
    const [from, to] = timeLine.split('-->');
    const start = toMs(from);
    const end = toMs(to);
    const text = lines.filter(line => line !== timeLine && !/^\d+$/.test(line.trim())).join(' ')
      .replace(/<[^>]+>/g, '').trim();
    if (start === null || end === null || !text) return null;
    return { start, end, text };
  })
  .filter(Boolean);

const argv = process.argv.slice(2);
const flagValue = name => {
  const i = argv.indexOf(name);
  return i === -1 ? null : argv[i + 1];
};
const durationArg = flagValue('--duration');
const audioArg = flagValue('--audio');
const filePath = argv.find(a => !a.startsWith('--') && a !== durationArg && a !== audioArg);

if (!filePath) {
  console.error('שימוש: node scripts/verify-transcript.mjs <lesson.srt> [--duration 1:32:10] [--audio file]');
  process.exit(2);
}

let srt;
try {
  srt = readFileSync(filePath, 'utf8');
} catch (err) {
  console.error(`לא הצלחתי לקרוא את ${filePath}: ${err.message}`);
  process.exit(2);
}

const cues = parseSrt(srt);
if (!cues.length) {
  console.error('לא נמצאו כתוביות בקובץ. ודאו שהורדתם SRT ולא טקסט חופשי.');
  process.exit(2);
}

const problems = [];
const first = cues[0];
const last = cues[cues.length - 1];

/* ---- 1. האם הסוף מגיע לזמן האמיתי ---- */
let durationMs = toMs(durationArg);
let durationSource = durationArg ? 'שהוזן ב---duration' : '';
if (durationMs === null && audioArg) {
  try {
    const out = execFileSync('ffprobe', [
      '-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', audioArg
    ], { encoding: 'utf8' }).trim();
    durationMs = toMs(out);
    durationSource = `מתוך ${audioArg} (ffprobe)`;
  } catch {
    console.warn('אזהרה: ffprobe לא זמין — לא ניתן לקרוא את אורך ההקלטה. העבירו --duration.');
  }
}

console.log(`קובץ: ${filePath}`);
console.log(`בלוקים: ${cues.length} · טווח: ${clock(first.start)} → ${clock(last.end)}`);
console.log(`שלושת הבלוקים האחרונים:`);
for (const cue of cues.slice(-3)) console.log(`  ${clock(cue.start)}–${clock(cue.end)}  ${cue.text}`);

if (durationMs === null) {
  console.log('\nסוף מול ההקלטה: לא נבדק (לא הועבר --duration ולא נמצא ffprobe).');
} else {
  const diff = durationMs - last.end;
  const tolerance = Math.max(30000, Math.round(durationMs * 0.01));
  console.log(`\nאורך ההקלטה: ${clock(durationMs)} (${durationSource})`);
  console.log(`סוף התמלול: ${clock(last.end)} · פער מול ההקלטה: ${clock(Math.abs(diff))} ${diff > 0 ? '(חסר בסוף)' : '(חריגה אחרי הסוף)'}`);
  if (Math.abs(diff) <= tolerance) {
    console.log(`  PASS  הסוף מגיע לזמן האמיתי (סבילות ${Math.round(tolerance / 1000)} שנ׳)`);
  } else if (diff > 0) {
    problems.push(`התמלול נגמר ${clock(diff)} לפני סוף ההקלטה — חסר סוף.`);
    console.log(`  FAIL  חסר סוף של ${clock(diff)}`);
  } else {
    problems.push(`התמלול חורג ${clock(-diff)} אחרי סוף ההקלטה — זמנים מומצאים בסוף.`);
    console.log(`  FAIL  התמלול חורג ב-${clock(-diff)} אחרי סוף ההקלטה`);
  }
}

/* ---- 2. מילים כפולות בתפר ---- */
/* התפר בין חלקים נראה כמו אותה שרשרת מילים שמופיעה פעמיים בסמיכות,
   גם אם הבלוק עצמו נחתך אחרת. בודקים 5 מילים רצופות לכל היותר שני
   בלוקים קדימה. */
const grams = words => {
  const set = new Set();
  for (let i = 0; i + 5 <= words.length; i++) set.add(words.slice(i, i + 5).join(' '));
  return set;
};
const wordsOfCue = cues.map(cue => cut(cue.text));
const cueGrams = wordsOfCue.map(grams);
const repeats = [];
for (let i = 0; i < cues.length - 1; i++) {
  for (let j = i + 1; j <= Math.min(i + 2, cues.length - 1); j++) {
    const found = [...cueGrams[i]].filter(g => cueGrams[j].has(g));
    const exact = found.find(g => wordsOfCue[i].join(' ') === wordsOfCue[j].join(' '));
    if (found.length) {
      repeats.push({ at: cues[j].start, phrase: exact || found[0], text: cues[j].text });
    }
  }
}

console.log(`\nמילים כפולות בתפר: ${repeats.length}`);
for (const hit of repeats.slice(0, 5)) {
  console.log(`  ${clock(hit.at)}  חזרה: "${hit.phrase}"`);
  console.log(`      ${hit.text.slice(0, 90)}`);
}
if (!repeats.length) {
  console.log('  PASS  אין חזרה של 5 מילים בין בלוקים סמוכים');
} else {
  problems.push(`${repeats.length} מקומות עם מילים כפולות בין בלוקים סמוכים.`);
}

/* ---- 3. כיסוי ושתיקות ---- */
const gaps = cues.slice(1)
  .map((cue, i) => ({ at: cue.start, ms: cue.start - cues[i].end }))
  .sort((a, b) => b.ms - a.ms);
const spoken = cues.reduce((sum, cue) => sum + Math.max(0, cue.end - cue.start), 0);
const span = Math.max(1, last.end - first.start);
console.log(`\nכיסוי: ${Math.round((spoken / span) * 100)}% מהטווח · שתיקה ארוכה ביותר: ${clock(gaps[0]?.ms || 0)} ב-${clock(gaps[0]?.at || 0)}`);

if (problems.length) {
  console.log('\nנמצאו בעיות:');
  for (const problem of problems) console.log(`  - ${problem}`);
  process.exit(1);
}
console.log('\nהכול תקין: הסוף מגיע לזמן האמיתי ואין מילים כפולות בתפר.');
