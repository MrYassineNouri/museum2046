import { addCredits, getState, setState } from '../store';
import { say } from '../nova';
import { sound } from '../audio';

/**
 * “Traversée sous la Manche” — a scripted Folkestone → Calais crossing.
 * Each event changes the whole museum: language, theme, network, motion.
 * `at` is the position along the journey (0 → 1).
 */
export const EVENTS = [
  { id: 'uk', at: 0.0, icon: '🇬🇧', fr: 'Contrôle britannique', en: 'British border control' },
  { id: 'tunnel', at: 0.1, icon: '🚇', fr: 'Entrée dans le tunnel', en: 'Entering the tunnel' },
  { id: 'remous', at: 0.24, icon: '〰️', fr: 'Remous', en: 'Turbulence' },
  { id: 'family', at: 0.4, icon: '👨‍👩‍👧', fr: 'Pause en famille', en: 'Family break' },
  { id: 'remous2', at: 0.62, icon: '〰️', fr: 'Remous · réseau dégradé', en: 'Turbulence · weak signal' },
  { id: 'exit', at: 0.8, icon: '🌅', fr: 'Sortie du tunnel', en: 'Leaving the tunnel' },
  { id: 'fr', at: 0.88, icon: '🇫🇷', fr: 'Retour côté français', en: 'Back on the French side' },
  { id: 'arrive', at: 1.0, icon: '🏁', fr: 'Arrivée à Coquelles', en: 'Arrival at Coquelles' },
];

export const DURATIONS = { demo: 150, real: 35 * 60 };

let raf = null;
let shakeTimer = null;

function shake(ms = 1400) {
  clearTimeout(shakeTimer);
  setState({ shake: true });
  if (navigator.vibrate) try { navigator.vibrate([60, 40, 90, 40, 60]); } catch { /* */ }
  shakeTimer = setTimeout(() => setState({ shake: false }), ms);
}

/** What each event does to the app. Also callable manually (judges / demo). */
export function fire(id) {
  const c = getState().crossing;
  if (c && !c.fired.includes(id)) setState(s => ({ crossing: { ...s.crossing, fired: [...s.crossing.fired, id], banner: id, bannerAt: Date.now() } }));
  else if (c) setState(s => ({ crossing: { ...s.crossing, banner: id, bannerAt: Date.now() } }));
  switch (id) {
    case 'uk':
      setState({ lang: 'en' });
      sound.horn();
      say('British border control. Passports ready, please! The museum now speaks English until we are back in France.', { mood: 'think' });
      break;
    case 'tunnel':
      setState({ theme: 'dark', simOffline: true });
      sound.whoosh(2.4);
      say(getState().lang === 'fr' ? 'Nous entrons dans le tunnel : 50 kilomètres sous la mer. Plus de réseau — mais le musée, le casino et les jeux sont stockés sur votre appareil. Mode nuit activé.' : 'We’re entering the tunnel: 50 kilometres under the sea. No signal — but the museum, casino and games are stored on your device. Night mode on.', { mood: 'wow' });
      break;
    case 'remous':
    case 'remous2':
      shake(id === 'remous' ? 1500 : 1100);
      sound.lose();
      if (id === 'remous2') setState({ simOffline: true });
      say(getState().lang === 'fr' ? 'Petits remous… accrochez-vous ! Tout va bien, c’est normal à cette vitesse.' : 'A little turbulence… hold on! All fine, that’s normal at this speed.', { mood: 'warn' });
      break;
    case 'family':
      setState({ quiz: true, casinoOpen: false });
      sound.chime(660);
      say(getState().lang === 'fr' ? 'Pause en famille ! Un quiz bilingue, sans réseau : chaque bonne réponse rapporte 100 jetons.' : 'Family break! A bilingual quiz, no network needed: each right answer earns 100 chips.', { mood: 'happy' });
      break;
    case 'exit':
      setState({ theme: 'light', simOffline: false });
      sound.chime(784);
      say(getState().lang === 'fr' ? 'Lumière du jour ! On sort du tunnel, le réseau revient.' : 'Daylight! We’re out of the tunnel and the network is back.', { mood: 'happy' });
      break;
    case 'fr':
      setState({ lang: 'fr' });
      sound.horn();
      say('Bienvenue en France ! Le musée repasse en français.', { mood: 'happy' });
      break;
    case 'arrive':
      sound.win(true);
      addCredits(300, getState().lang === 'fr' ? 'Traversée terminée' : 'Crossing complete');
      say(getState().lang === 'fr' ? 'Arrivés à Coquelles ! Merci d’avoir voyagé avec le Musée 2046. 300 jetons pour la traversée.' : 'Arrived at Coquelles! Thanks for travelling with Musée 2046. 300 chips for the crossing.', { mood: 'wow' });
      break;
    default:
  }
}

function loop() {
  const c = getState().crossing;
  if (!c) return;
  if (!c.paused) {
    const t = Math.min(1, (Date.now() - c.startedAt) / 1000 / c.duration);
    if (Math.abs(t - c.t) > 0.002) setState(s => ({ crossing: { ...s.crossing, t } }));
    for (const e of EVENTS) if (t >= e.at && !c.fired.includes(e.id)) { fire(e.id); break; }
    if (t >= 1 && getState().crossing.fired.includes('arrive')) {
      setTimeout(() => setState(s => (s.crossing ? { crossing: { ...s.crossing, done: true } } : {})), 200);
      raf = null;
      return;
    }
  }
  raf = setTimeout(loop, 250);
}

export function startCrossing(mode = 'demo') {
  stopCrossing(false);
  setState({ crossing: { mode, duration: DURATIONS[mode], startedAt: Date.now(), t: 0, fired: [], paused: false, banner: null } });
  loop();
}

export function togglePause() {
  const c = getState().crossing;
  if (!c) return;
  if (c.paused) setState({ crossing: { ...c, paused: false, startedAt: Date.now() - c.t * c.duration * 1000 } });
  else setState({ crossing: { ...c, paused: true } });
}

/** Jump straight to an event (manual trigger). */
export function jumpTo(id) {
  const c = getState().crossing;
  const e = EVENTS.find(x => x.id === id);
  if (!c || !e) return fire(id);
  const fired = EVENTS.filter(x => x.at < e.at).map(x => x.id);
  // apply the lasting state of the part of the trip we skipped over
  const inTunnel = e.at >= 0.1 && e.at < 0.8;
  setState({ lang: e.at >= 0.88 ? 'fr' : 'en', theme: inTunnel ? 'dark' : 'light', simOffline: inTunnel });
  setState({ crossing: { ...c, t: e.at, fired, done: false, paused: false, startedAt: Date.now() - e.at * c.duration * 1000 } });
  fire(id);
  if (!raf) loop();
}

export function stopCrossing(restore = true) {
  clearTimeout(raf);
  raf = null;
  if (restore) setState({ crossing: null, simOffline: false, shake: false });
}
