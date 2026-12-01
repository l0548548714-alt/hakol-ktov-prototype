/* Tiny reactive-ish store with demo persistence (localStorage only). */
import { DEMO_USER, LESSONS, GLOSSARY, COMMENTS } from './data.js';

const KEY = 'akolPremium.v1';

function defaults() {
  return {
    user: { ...DEMO_USER },
    theme: 'light',
    fontSize: 1,
    lessons: JSON.parse(JSON.stringify(LESSONS)),
    glossary: JSON.parse(JSON.stringify(GLOSSARY)),
    settings: {
      model: 'accurate', language: 'he', punctuation: true, timestamps: true,
      speakers: true, autosave: true, glossaryId: 'torah', density: 'comfortable',
      defaultSpeed: 1, autoScroll: true
    },
    tourSeen: false,
    aiHistory: [],
    editorDrafts: {},
    reviews: {},
    comments: JSON.parse(JSON.stringify(COMMENTS)),
    viewAs: 'owner',
    helpSeen: false
  };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaults();
    const parsed = JSON.parse(raw);
    return { ...defaults(), ...parsed, settings: { ...defaults().settings, ...(parsed.settings || {}) } };
  } catch {
    return defaults();
  }
}

export const store = {
  state: load(),
  save() {
    try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch (e) { /* storage full/blocked */ }
  },
  update(mutator) {
    mutator(this.state);
    this.save();
    return this.state;
  },
  reset() {
    this.state = defaults();
    this.save();
    return this.state;
  },
  lesson(id) {
    return this.state.lessons.find(l => l.id === id) || null;
  },
  addLesson(lesson) {
    this.state.lessons.unshift(lesson);
    this.save();
    return lesson;
  },
  removeLesson(id) {
    this.state.lessons = this.state.lessons.filter(l => l.id !== id);
    this.save();
  },
  addTerm(term) {
    this.state.glossary.unshift(term);
    this.save();
  },
  removeTerm(id) {
    this.state.glossary = this.state.glossary.filter(t => t.id !== id);
    this.save();
  }
};

/* demo session lives in sessionStorage so a refresh keeps you inside the app */
const SKEY = 'akolPremium.session';
export const session = {
  get() {
    try { return JSON.parse(sessionStorage.getItem(SKEY) || 'null'); } catch { return null; }
  },
  set(user) { sessionStorage.setItem(SKEY, JSON.stringify(user)); },
  clear() { sessionStorage.removeItem(SKEY); }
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
  return prefix + Math.random().toString(36).slice(2, 8);
}

export function slugWords(s) {
  return s.split(/\s+/).filter(Boolean).length;
}
