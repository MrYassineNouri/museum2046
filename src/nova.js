import { getState, setState } from './store';

// Nova speaks with the browser's speech synthesis (local voices → works offline)
// and shows a typewriter bubble. Lines are queued so Nova never talks over itself.
let seq = 0;
let voices = [];
function loadVoices() {
  try { voices = window.speechSynthesis?.getVoices() || []; } catch { voices = []; }
}
if (typeof window !== 'undefined' && window.speechSynthesis) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

function pickVoice(lang) {
  const want = lang === 'fr' ? ['fr-FR', 'fr'] : ['en-GB', 'en-US', 'en'];
  for (const w of want) {
    const local = voices.find(v => v.lang?.startsWith(w) && v.localService);
    if (local) return local;
    const any = voices.find(v => v.lang?.startsWith(w));
    if (any) return any;
  }
  return null;
}

let hideTimer;
/**
 * say({ fr, en } | string, { mood, priority, hold })
 * mood: 'happy' | 'think' | 'warn' | 'wow'
 */
export function say(line, opts = {}) {
  const s = getState();
  const text = typeof line === 'string' ? line : line[s.lang] || line.en || line.fr;
  if (!text) return;
  const id = ++seq;
  setState({ nova: { id, text, mood: opts.mood || 'happy', talking: true } });
  clearTimeout(hideTimer);
  const readMs = Math.min(14000, 2200 + text.length * 55);
  const done = () => {
    if (getState().nova?.id !== id) return;
    setState(st => ({ nova: { ...st.nova, talking: false } }));
    if (!opts.hold) hideTimer = setTimeout(() => getState().nova?.id === id && setState({ nova: null }), 4200);
  };
  const synth = window.speechSynthesis;
  if (s.voice && synth) {
    try {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/[·•—]/g, ', '));
      u.lang = s.lang === 'fr' ? 'fr-FR' : 'en-GB';
      const v = pickVoice(s.lang);
      if (v) u.voice = v;
      u.rate = 1.04;
      u.pitch = 1.15;
      u.onend = done;
      u.onerror = done;
      synth.speak(u);
      setTimeout(done, readMs + 4000); // safety if onend never fires
      return;
    } catch {
      /* fall through to silent mode */
    }
  }
  setTimeout(done, readMs);
}

export function hush() {
  try { window.speechSynthesis?.cancel(); } catch { /* */ }
  setState({ nova: null });
}
