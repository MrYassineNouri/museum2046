import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Dices, MousePointer2, Spade, TrainFront, Users } from 'lucide-react';
import { decades } from '../data/decades';
import { getState, setState, useStore } from '../store';
import { dl, useL, useLang, useT } from '../i18n';
import { say } from '../nova';
import { sound } from '../audio';
import { view } from '../stage/Stage';
import NovaFace from '../components/NovaFace';
import { CreditsChip, FullscreenToggle, LangToggle, SoundToggle, ThemeToggle } from '../components/HudControls';

const rise = (delay = 0) => ({
  // opacity + transform only: no blur filter while the camera is still flying in
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 1.1, delay, ease: [0.16, 1, 0.3, 1] },
});

const spoken = new Set();

/** Random-room mini roulette: the four rooms flash like pockets until one wins. */
function RoomRoulette({ onDone }) {
  const lang = useLang();
  const [i, setI] = useState(0);
  useEffect(() => {
    const target = Math.floor(Math.random() * decades.length);
    const steps = 14 + target + decades.length * 2;
    let k = 0, t;
    const tick = () => {
      k++;
      setI(k % decades.length);
      sound.tick(900 + (k % decades.length) * 160);
      if (k >= steps) {
        sound.chips(4);
        t = setTimeout(() => onDone(decades[k % decades.length], k % decades.length), 650);
        return;
      }
      t = setTimeout(tick, 60 + Math.pow(k / steps, 3) * 320);
    };
    t = setTimeout(tick, 100);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <motion.div className="room-roulette" initial={{ opacity: 0, scale: 0.9, x: '-50%', y: '-50%' }} animate={{ opacity: 1, scale: 1, x: '-50%', y: '-50%' }} exit={{ opacity: 0, x: '-50%', y: '-50%' }}>
      {decades.map((d, k) => (
        <span key={d.id} className={k === i ? 'is-on' : ''} style={{ '--accent': d.color }}>
          <b>{d.years}</b>
          <small>{dl(d, 'envName', lang)}</small>
        </span>
      ))}
    </motion.div>
  );
}

export default function Hall({ onEnter, onCasino, onCrossing, hold = false }) {
  const t = useT();
  const L = useL();
  const lang = useLang();
  const nearby = useStore(s => s.nearby);
  const diving = useStore(s => s.diving);
  const casinoOpen = useStore(s => s.casinoOpen);
  const visited = useStore(s => s.visitedRooms);
  const nova = useStore(s => s.nova);
  const [rolling, setRolling] = useState(false);
  const compass = useRef();

  // compass follows the camera without re-rendering React
  useEffect(() => {
    let raf;
    const loop = () => {
      if (compass.current) compass.current.style.transform = `rotate(${(view.yaw * 180) / Math.PI}deg)`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Nova greets the visitor once the hall is visible
  useEffect(() => {
    if (hold) return;
    const n = Object.keys(getState().visitedRooms).length;
    const id = setTimeout(() => {
      if (n === 0)
        say({
          fr: 'Bienvenue au Musée 2046 ! Je suis Nova, votre guide. Marchez vers un portail pour voyager dans le temps. Chaque nouvelle salle vous rapporte 500 jetons, à jouer au Casino du Temps, à gauche.',
          en: 'Welcome to Musée 2046! I’m Nova, your guide. Walk into a portal to travel through time. Every new room earns you 500 chips to play at the Casino of Time, on your left.',
        });
      else if (n < decades.length)
        say({ fr: `Content de vous revoir. Vous avez exploré ${n} salle${n > 1 ? 's' : ''} sur 4. Il en reste à découvrir !`, en: `Welcome back. You’ve explored ${n} of 4 rooms. There’s more to discover!` });
      else say({ fr: 'Vous avez exploré toutes les salles ! Le Casino du Temps vous attend pour tester votre mémoire.', en: 'You’ve explored every room! The Casino of Time is waiting to test your memory.' }, { mood: 'wow' });
    }, 1200); // the HUD appears once the camera has landed; Nova speaks right after
    return () => clearTimeout(id);
  }, [hold]);

  // Nova comments when you approach something (once per object per session)
  useEffect(() => {
    if (hold || nearby == null || spoken.has(nearby)) return;
    const id = setTimeout(() => {
      if (getState().nearby !== nearby) return;
      spoken.add(nearby);
      if (nearby === 'casino') {
        say({ fr: 'Le Casino du Temps ! Ici 2026, le présent, est le zéro vert. Appuyez sur Entrée ou cliquez sur la table pour jouer — sans argent réel, bien sûr.', en: 'The Casino of Time! Here 2026, the present, is the green zero. Press Enter or click the table to play — no real money, of course.' }, { mood: 'wow' });
      } else {
        const d = decades[nearby];
        say({
          fr: `Portail ${d.number} : ${dl(d, 'envName', 'fr')}, ${d.years}. ${dl(d, 'envTagline', 'fr')}${d.future ? ' Attention, ce sont des futurs imaginés.' : ''}`,
          en: `Gateway ${d.number}: ${d.envName}, ${d.years}. ${d.envTagline}${d.future ? ' Careful — these are imagined futures.' : ''}`,
        });
      }
    }, 450);
    return () => clearTimeout(id);
  }, [nearby, hold]);

  // keyboard: 1–4 jump, Enter = nearby thing, C casino, R random
  useEffect(() => {
    if (hold) return;
    const key = e => {
      if (e.target?.matches?.('input,textarea') || getState().casinoOpen || getState().quiz) return;
      const i = Number(e.key) - 1;
      if (i >= 0 && i < decades.length) onEnter(decades[i], i);
      const near = getState().nearby;
      if (e.key === 'Enter' && near != null) near === 'casino' ? onCasino() : onEnter(decades[near], near);
      if (e.key.toLowerCase() === 'c') onCasino();
      if (e.key.toLowerCase() === 'r') setRolling(true);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [hold, onEnter, onCasino]);

  const show = !hold && !diving && !casinoOpen;

  return (
    <main className={`museum hud-only ${diving ? 'is-diving' : ''}`}>
      <AnimatePresence>{rolling && <RoomRoulette onDone={(d, i) => { setRolling(false); onEnter(d, i); }} />}</AnimatePresence>
      {show && (
        <>
          <motion.header className="museum-top" {...rise(0.2)}>
            <a className="museum-brand" href="/" onClick={e => e.preventDefault()}>
              <span className="brand-icon">M<span>·</span></span>
              <span>MUSÉE <i>2046</i><small>{t('brandSub')}</small></span>
            </a>
            <div className="top-nav">
              <span>HUMANITY · 2006—2046</span><i>✦</i><span>{t('interactive')}</span>
            </div>
            <div className="top-right">
              <CreditsChip onClick={onCasino} />
              <LangToggle />
              <ThemeToggle />
              <SoundToggle />
              <FullscreenToggle />
            </div>
          </motion.header>

          <motion.div className="museum-title" style={{ x: '-50%' }} {...rise(0.45)}>
            <span className="eyebrow"><i /> {t('hallEyebrow')}</span>
            <h1>{t('hallTitleA')} <em>{t('hallTitleB')}</em></h1>
            <p>{t('hallSub')}</p>
          </motion.div>

          <motion.nav className="museum-timeline" aria-label="Decade gateways" style={{ x: '-50%' }} {...rise(0.65)}>
            <div className="timeline-heading"><span>{t('humanStory')}</span><b>2006 <i>—</i> 2046</b><span>{t('fourWorlds')}</span></div>
            <div className="timeline-track"><span className="timeline-fill" />
              {[0, 1, 2, 3, 4].map(i => <i key={i} className={`timeline-point p${i + 1}`} />)}
            </div>
            <div className="timeline-gates">
              {decades.map((d, i) => (
                <button key={d.id} style={{ '--accent': d.color }} className={`${nearby === i ? 'is-near' : ''} ${visited[d.id] ? 'is-visited' : ''}`} onClick={() => onEnter(d, i)} onMouseEnter={() => sound.tick(900 + i * 160)}>
                  <kbd>{i + 1}</kbd>
                  <span>{d.years}</span>
                  <small>{dl(d, 'envName', lang)}{visited[d.id] ? ' ✓' : ' · +500'}</small>
                </button>
              ))}
            </div>
          </motion.nav>

          <motion.div className="explore-hud" {...rise(0.85)}>
            <span className="eyebrow">{t('status')}</span>
            <b>{t('gallery')}</b>
            <div className="museum-legend"><i className="legend-history" /> {t('legendHistory')}</div>
            <div className="museum-legend"><i className="legend-future" /> {t('legendFuture')}</div>
            <div className="hall-actions">
              <button className="hall-action is-casino" onClick={onCasino}><Spade size={14} /> {t('playCasino')} <kbd>C</kbd></button>
              <button className="hall-action" onClick={() => setRolling(true)}><Dices size={14} /> {t('randomRoom')} <kbd>R</kbd></button>
              <button className="hall-action" onClick={onCrossing}><TrainFront size={14} /> {t('crossingBtn')}</button>
              <button className="hall-action" onClick={() => setState({ quiz: true })}><Users size={14} /> {L('PAUSE EN FAMILLE', 'FAMILY BREAK')}</button>
            </div>
            <button className="mouse-look-button" onClick={() => document.querySelector('.stage canvas')?.requestPointerLock?.()}>
              <MousePointer2 size={14} /> {t('lockMouse')}
            </button>
            <small style={{ whiteSpace: 'pre-line' }}>{t('hallHelp')}</small>
          </motion.div>

          {!nova && (
            <motion.button className="nova-dock" {...rise(1.05)} onClick={() => say(nearby != null && nearby !== 'casino' ? { fr: dl(decades[nearby], 'summary', 'fr'), en: decades[nearby].summary } : { fr: 'Besoin d’aide ? Marchez avec Z Q S D, entrez dans un portail, ou appuyez sur C pour le casino. Explorer rapporte des jetons !', en: 'Need help? Walk with W A S D, step into a portal, or press C for the casino. Exploring earns chips!' })}>
              <NovaFace size={54} />
              <span><b>NOVA</b><small>{L('Cliquez pour me parler', 'Click to talk to me')}</small></span>
            </motion.button>
          )}

          <motion.div className="museum-footer" {...rise(1.2)}>
            <span><span className="live-dot" /> {t('footerPortals')}</span>
            <span>{t('footerLook')}</span>
            <span>{t('footerWalk')}</span>
          </motion.div>
          <motion.div className="museum-compass" aria-hidden="true" {...rise(1.3)}>
            <div ref={compass} className="compass-rose">
              <span className="compass-n">N</span><span className="compass-e">E</span><span className="compass-s">S</span><span className="compass-w">W</span>
            </div>
            <i />
          </motion.div>
          {nearby != null && (
            <motion.div key={String(nearby)} className="portal-prompt" style={{ '--accent': nearby === 'casino' ? '#ff4d6d' : decades[nearby].color }} initial={{ opacity: 0, y: 10, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }}>
              <kbd>ENTER</kbd>
              {nearby === 'casino' ? t('playCasino') : `${t('stepInto')} ${decades[nearby].years} · ${dl(decades[nearby], 'envName', lang).toUpperCase()}`}
            </motion.div>
          )}
        </>
      )}
    </main>
  );
}
