/* ============================================================
   STORE — real per-account state. Lessons, transcripts, glossary,
   reviews and drafts belong to the signed-in user.
   ============================================================ */
import { GLOSSARY } from './data.js';
import { profileOf, getUser } from './auth.js';
import { STORE_PREFIX } from './config.js';

const clone = v => JSON.parse(JSON.stringify(v));

function defaults(user) {
  const profile = profileOf(user);
  return {
    user: profile,
    theme: 'light',
    fontSize: 1,
    lessons: [],
    transcripts: {},
    glossary: clone(GLOSSARY),
    settings: {
      model: 'accurate', language: 'he', punctuation: true, timestamps: true,
      speakers: true, autosave: true, glossaryId: 'torah', density: 'comfortable',
      defaultSpeed: 1, autoScroll: true
    },
    tourSeen: false,
    aiHistory: {},
    editorDrafts: {},
    reviews: {},
    comments: [],
    viewAs: 'owner',
    helpSeen: false
  };
}

const keyFor = user => `${STORE_PREFIX}:${user?.uid || 'guest'}`;

function load(user) {
  const base = defaults(user);
  try {
    const raw = localStorage.getItem(keyFor(user));
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    return {
      ...base,
      ...parsed,
      user: { ...base.user, ...(parsed.user || {}), uid: base.user.uid, email: base.user.email || parsed.user?.email },
      settings: { ...base.settings, ...(parsed.settings || {}) },
      lessons: Array.isArray(parsed.lessons) ? parsed.lessons : [],
      transcripts: parsed.transcripts || {},
      glossary: Array.isArray(parsed.glossary) && parsed.glossary.length ? parsed.glossary : base.glossary,
      comments: Array.isArray(parsed.comments) ? parsed.comments : []
    };
  } catch {
    return base;
  }
}

export const store = {
  state: defaults(getUser()),

  init(user) {
    this.state = load(user);
    return this.state;
  },

  save() {
    try { localStorage.setItem(keyFor(getUser()), JSON.stringify(this.state)); } catch { /* storage full */ }
  },

  update(mutator) {
    mutator(this.state);
    this.save();
    return this.state;
  },

  reset() {
    const user = getUser();
    this.state = defaults(user);
    try { localStorage.removeItem(keyFor(user)); } catch { /* ignore */ }
    this.save();
    return this.state;
  },

  lesson(id) {
    return this.state.lessons.find(l => l.id === id) || null;
  },

  transcript(id) {
    return this.state.transcripts[id] || null;
  },

  setTranscript(id, transcript) {
    this.state.transcripts[id] = transcript;
    this.save();
    return transcript;
  },

  addLesson(lesson, transcript) {
    this.state.lessons.unshift(lesson);
    if (transcript) this.state.transcripts[lesson.id] = transcript;
    this.save();
    return lesson;
  },

  removeLesson(id) {
    this.state.lessons = this.state.lessons.filter(l => l.id !== id);
    delete this.state.transcripts[id];
    delete this.state.editorDrafts[id];
    this.state.comments = (this.state.comments || []).filter(c => c.lessonId !== id);
    this.save();
  },

  addTerm(term) {
    this.state.glossary.unshift(term);
    this.save();
  },

  removeTerm(id) {
    this.state.glossary = this.state.glossary.filter(t => t.id !== id);
    this.save();
  },

  /* lessons that actually have a transcript, newest first */
  transcribed() {
    return this.state.lessons.filter(l => this.state.transcripts[l.id]);
  }
};

export const ROLES = {
  owner: { label: 'בעלים', canEdit: true, canComment: true, canDelete: true },
  editor: { label: 'מגיה', canEdit: true, canComment: true, canDelete: false },
  viewer: { label: 'צופה', canEdit: false, canComment: false, canDelete: false }
};

export function role() {
  return ROLES[store.state.viewAs] || ROLES.owner;
}
export function canEdit() { return role().canEdit; }
export function canComment() { return role().canComment; }

export function uid(prefix = 'x') {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

export function slugWords(s) {
  return s.split(/\s+/).filter(Boolean).length;
}
