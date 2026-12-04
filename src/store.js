import { useSyncExternalStore } from 'react';

// Tiny global store (no dependency) persisted in localStorage so progress,
// credits and settings survive reloads — and work fully offline.
const KEY = 'musee2046:v1';
const START_CREDITS = 5000;

const defaults = {
  lang: 'fr',
  theme: 'light',
  voice: true,
  credits: START_CREDITS,
  visitedRooms: {},
  seenChapters: {},
  mastery: {}, // eventKey -> { right, wrong } : knowledge model used by Nova
  stats: { handsWon: 0, handsPlayed: 0, spins: 0, quizRight: 0 },
};

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { ...defaults, ...saved };
  } catch {
    return { ...defaults };
  }
}

let state = {
  ...load(),
  // volatile (never persisted)
  toasts: [],
  casinoOpen: false,
  crossing: null, // { t, phase, events } while the Channel crossing runs
  netOffline: typeof navigator !== 'undefined' ? !navigator.onLine : false,
  simOffline: false,
  shake: false,
  nova: null, // { text, mood } — what Nova is currently saying
  // 3D stage <-> HUD bridge
  diving: null, // { id, x } while the camera dives into a portal
  nearby: null, // portal index or 'casino'
  eventIndex: 0,
  roomLook: true,
  roomReady: false,
  hallReady: false,
  hallWarm: false,
  hallWarmPct: 0, // every hall shader compiled + Earth painted: the fly-in can start
  stageReady: false, // the current 3D scene has drawn its first frames
  warping: false, // the hyperspace tunnel covers the screen
  quiz: false,
};
const listeners = new Set();
const PERSIST = ['lang', 'theme', 'voice', 'credits', 'visitedRooms', 'seenChapters', 'mastery', 'stats'];

function emit() {
  try {
    const out = {};
    PERSIST.forEach(k => (out[k] = state[k]));
    localStorage.setItem(KEY, JSON.stringify(out));
  } catch {
    /* private mode */
  }
  listeners.forEach(l => l());
}

export function getState() {
  return state;
}
export function setState(patch) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  emit();
}
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function useStore(selector = s => s) {
  return useSyncExternalStore(subscribe, () => selector(state), () => selector(state));
}

let toastId = 0;
export function toast(text, kind = 'info', amount) {
  const id = ++toastId;
  setState(s => ({ toasts: [...s.toasts.slice(-3), { id, text, kind, amount }] }));
  setTimeout(() => setState(s => ({ toasts: s.toasts.filter(t => t.id !== id) })), 3800);
}

export function addCredits(amount, reason) {
  setState(s => ({ credits: Math.max(0, s.credits + amount) }));
  if (reason) toast(reason, amount >= 0 ? 'gain' : 'loss', amount);
}

/** Exploring the museum is what earns chips. */
export function visitRoom(id, reason) {
  if (state.visitedRooms[id]) return false;
  setState(s => ({ visitedRooms: { ...s.visitedRooms, [id]: Date.now() } }));
  addCredits(500, reason);
  return true;
}
export function seeChapter(key, reason) {
  if (state.seenChapters[key]) return false;
  setState(s => ({ seenChapters: { ...s.seenChapters, [key]: Date.now() } }));
  addCredits(100, reason);
  return true;
}
export function recordAnswer(key, right) {
  setState(s => {
    const m = s.mastery[key] || { right: 0, wrong: 0 };
    return { mastery: { ...s.mastery, [key]: { right: m.right + (right ? 1 : 0), wrong: m.wrong + (right ? 0 : 1) } } };
  });
}
export function resetProgress() {
  setState({ ...defaults });
}
export const isOffline = s => s.netOffline || s.simOffline;

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => setState({ netOffline: false }));
  window.addEventListener('offline', () => setState({ netOffline: true }));
}
