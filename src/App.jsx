import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { decades, routeDecade } from './data/decades';
import Welcome from './components/Welcome';
import WarpOverlay from './components/WarpOverlay';
import NovaSpeech from './components/NovaSpeech';
import NovaFace from './components/NovaFace';
import { OfflineBanner, Toasts } from './components/HudControls';
import TouchStick from './components/TouchStick';
import Stage from './stage/Stage';
import Hall from './hall/Hall';
import { portalX } from './hall/Portal';
import DecadeVisit from './decade/DecadeVisit';
import Casino from './casino/Casino';
import CrossingHUD, { CrossingStart } from './crossing/CrossingHUD';
import FamilyQuiz from './crossing/FamilyQuiz';
import { addCredits, getState, setState, useStore } from './store';
import { say, hush } from './nova';
import { roomRoots, sound } from './audio';

const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const T = ms => (reduced ? Math.round(ms * 0.35) : ms);
const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];

function isKnownPath() {
  const p = window.location.pathname.replace(/\/+$/, '');
  return p === '' || p === '/index.html' || Boolean(routeDecade());
}

/** Themed 404: a busted hand. 4 + 0 + 4 = 8 — not a blackjack. */
function NotFound({ onHome }) {
  const lang = useStore(s => s.lang);
  const fr = lang === 'fr';
  return (
    <section className="not-found">
      <div className="nf-cards">
        {['4', '0', '4'].map((c, i) => (
          <motion.div key={i} className={`pcard nf-card ${i === 1 ? 'is-green' : i === 2 ? 'is-red' : ''}`} initial={{ y: -200, rotate: 30, opacity: 0 }} animate={{ y: 0, rotate: (i - 1) * 9, opacity: 1 }} transition={{ type: 'spring', delay: 0.2 + i * 0.15 }}>
            <div className="pcard-face"><span className="pc-corner">{c}<i>{i === 1 ? '◆' : i === 2 ? '♥' : '♠'}</i></span><b className="nf-big">{c}</b></div>
          </motion.div>
        ))}
      </div>
      <h1>{fr ? '4 + 0 + 4 = 8. Pas un blackjack.' : '4 + 0 + 4 = 8. Not a blackjack.'}</h1>
      <p>{fr ? 'Cette salle n’existe dans aucune décennie. Le croupier vous rend votre mise.' : 'This room doesn’t exist in any decade. The dealer returns your bet.'}</p>
      <div className="nf-nova"><NovaFace size={64} croupier mood="think" /></div>
      <button className="cbtn primary" onClick={onHome}>{fr ? 'RETOUR AU MUSÉE' : 'BACK TO THE MUSEUM'}</button>
    </section>
  );
}

export default function App() {
  const initial = routeDecade();
  const [lost, setLost] = useState(() => !isKnownPath());
  const [view, setView] = useState(initial ? 'decade' : 'welcome');
  const [decadeId, setDecadeId] = useState(initial);
  const [arrival, setArrival] = useState('direct');
  const [leavingWelcome, setLeavingWelcome] = useState(false);
  // the camera starts flying in the instant you click, while the welcome page fades over it
  const [entering, setEntering] = useState(false);
  const [hallIntro, setHallIntro] = useState({ mode: 'welcome', index: 0, n: 0 });
  const [warp, setWarp] = useState(null);
  const [crossingSheet, setCrossingSheet] = useState(false);
  const hallReady = useStore(s => s.hallReady);
  const hallWarm = useStore(s => s.hallWarm);
  const [queued, setQueued] = useState(false);
  const theme = useStore(s => s.theme);
  const lang = useStore(s => s.lang);
  const shake = useStore(s => s.shake);
  const casinoOpen = useStore(s => s.casinoOpen);
  const quiz = useStore(s => s.quiz);
  const busy = useRef(false);
  const timers = useRef([]);

  const later = (fn, ms) => timers.current.push(setTimeout(fn, T(ms)));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // theme + language on <html> (CSS + screen readers)
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#070c16' : '#efe6d6');
  }, [theme]);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const enterMuseum = useCallback(() => {
    if (busy.current || view !== 'welcome') return;
    // still preparing: remember the click and start the moment the hall is ready,
    // instead of flying in while shaders compile (that was the freeze)
    if (!getState().hallWarm || !getState().hallReady) {
      sound.unlock();
      setQueued(true);
      return;
    }
    busy.current = true;
    sound.unlock();
    sound.whoosh(1.5);
    sound.ambient(roomRoots.hall);
    setLeavingWelcome(true);
    setEntering(true);
    // the welcome page fades out in ~1.1s; the hall HUD only mounts once the camera has
    // landed (2.1s fly-in), so that React work never lands in the middle of the move
    later(() => {
      setView('hall');
      setLeavingWelcome(false);
      busy.current = false;
    }, 2300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  // a click made while the hall was still preparing starts as soon as it is ready
  useEffect(() => {
    if (!(queued && hallWarm && hallReady)) return undefined;
    // let the hall draw its first frames (shadows, effects) before the camera moves
    const id = setTimeout(() => {
      setQueued(false);
      enterMuseum();
    }, 700);
    return () => clearTimeout(id);
  }, [queued, hallWarm, hallReady, enterMuseum]);

  /** From the hall: camera dives through the portal, then hyperspace. From a room: hyperspace only. */
  const enterDecade = useCallback((decade, index, eventIndex = 0) => {
    if (busy.current) return;
    busy.current = true;
    sound.unlock();
    setState({ casinoOpen: false });
    const fromHall = !routeDecade();
    if (fromHall) {
      setState({ diving: { id: decade.id, x: portalX(index) } });
      sound.whoosh(2.1);
    } else sound.whoosh(1.2);
    later(() => {
      setState({ warping: true });
      setWarp({ color: decade.color, color2: decade.color2, phase: 'in' });
    }, fromHall ? 1150 : 0);
    later(() => {
      window.history.pushState({ decade: decade.id }, '', `/decade/${decade.id}`);
      setState({ diving: null, eventIndex, roomReady: false, roomLook: true, nearby: null, stageReady: false });
      setDecadeId(decade.id);
      setArrival('portal');
      setHallIntro(h => ({ mode: 'return', index, n: h.n + 1 }));
      setView('decade');
      sound.ambient(roomRoots[decade.env]);
      revealWhenReady();
    }, fromHall ? 1750 : 650);
    later(() => sound.chime(decade.future ? 523 : 660), fromHall ? 2000 : 850);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * The tunnel stays fully opaque until the new scene has drawn a few frames (its
   * shader compile hides behind it), then opens. Its streaks are CSS-only, so they
   * keep moving even while WebGL is busy compiling.
   */
  const revealWhenReady = () => {
    const t0 = performance.now();
    const check = () => {
      if (getState().stageReady || performance.now() - t0 > 12000) {
        setState({ warping: false });
        setWarp(w => (w ? { ...w, phase: 'out' } : w));
        later(() => {
          setWarp(null);
          busy.current = false;
        }, 800);
      } else setTimeout(check, 50);
    };
    // a short beat after the scene is ready, so its first frames are behind us
    setTimeout(check, 250);
  };

  const backToHall = useCallback(() => {
    if (busy.current) return;
    busy.current = true;
    const d = decades.find(x => x.id === decadeId);
    const index = Math.max(0, decades.indexOf(d));
    sound.whoosh(1.1);
    hush();
    setState({ warping: true });
    setWarp({ color: d?.color || '#6bdcff', color2: '#ffffff', phase: 'in' });
    later(() => {
      window.history.pushState({}, '', '/');
      setState({ roomLook: true, nearby: null, stageReady: false });
      setHallIntro(h => ({ mode: 'return', index, n: h.n + 1 }));
      setView('hall');
      sound.ambient(roomRoots.hall);
      revealWhenReady();
    }, 650);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [decadeId]);

  const openCasino = useCallback(() => {
    sound.unlock();
    sound.chips(4);
    setState({ casinoOpen: true });
  }, []);
  const closeCasino = useCallback(() => setState({ casinoOpen: false }), []);
  const goRoom = useCallback((decade, eventIndex) => {
    setState({ casinoOpen: false });
    if (routeDecade() === decade.id) setState({ eventIndex });
    else enterDecade(decade, decades.indexOf(decade), eventIndex);
  }, [enterDecade]);

  // browser back / forward
  useEffect(() => {
    const sync = () => {
      const id = routeDecade();
      setLost(!isKnownPath());
      if (id) {
        setState({ eventIndex: 0, roomReady: false, roomLook: true });
        setDecadeId(id);
        setArrival('direct');
        setView('decade');
      } else {
        setView(v => (v === 'welcome' ? v : 'hall'));
      }
    };
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  // Konami code → jackpot easter egg
  useEffect(() => {
    let k = 0;
    const key = e => {
      const want = KONAMI[k];
      k = e.key.toLowerCase() === want ? k + 1 : e.key.toLowerCase() === KONAMI[0] ? 1 : 0;
      if (k === KONAMI.length) {
        k = 0;
        sound.win(true);
        addCredits(2046, getState().lang === 'fr' ? 'JACKPOT secret ! Code Konami' : 'Secret JACKPOT! Konami code');
        say({ fr: 'Haut, haut, bas, bas… Vous connaissez les classiques ! 2046 jetons offerts par la maison.', en: 'Up, up, down, down… you know the classics! 2046 chips on the house.' }, { mood: 'wow' });
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  const decade = decades.find(d => d.id === decadeId);

  if (lost)
    return (
      <div className="app-root">
        <NotFound onHome={() => { window.history.pushState({}, '', '/'); setLost(false); setView('welcome'); }} />
      </div>
    );

  return (
    <div className={`app-root ${shake ? 'is-shaking' : ''}`}>
      <Stage
        mode={view === 'decade' ? 'decade' : 'hall'}
        decade={decade}
        arrival={arrival}
        hold={view === 'welcome' && !entering}
        hallIntro={hallIntro}
        onEnter={enterDecade}
        onCasino={openCasino}
      />
      {(view === 'welcome' || view === 'hall') && (
        <Hall hold={view === 'welcome'} onEnter={enterDecade} onCasino={openCasino} onCrossing={() => setCrossingSheet(true)} />
      )}
      {view === 'decade' && decade && <DecadeVisit key={decade.id} decade={decade} onBack={backToHall} onCasino={openCasino} arrival={arrival} />}
      {view === 'welcome' && <Welcome onEnter={enterMuseum} leaving={leavingWelcome} hallReady={hallReady} warm={hallWarm} queued={queued} />}

      <AnimatePresence>{casinoOpen && <Casino key="casino" onClose={closeCasino} onGoRoom={goRoom} />}</AnimatePresence>
      <AnimatePresence>{crossingSheet && <CrossingStart key="cs" onClose={() => setCrossingSheet(false)} />}</AnimatePresence>
      <AnimatePresence>{quiz && <FamilyQuiz key="quiz" />}</AnimatePresence>
      {view !== 'welcome' && !casinoOpen && !warp && <TouchStick key={view} />}
      {view !== 'welcome' && <CrossingHUD />}
      <OfflineBanner />
      <Toasts />
      {view !== 'welcome' && <NovaSpeech />}
      {warp && <WarpOverlay color={warp.color} color2={warp.color2} phase={warp.phase} />}
    </div>
  );
}
