import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Coins, Headphones, Hourglass, Spade, TrainFront, WifiOff } from 'lucide-react';
import { decades } from '../data/decades';
import { setState, useStore } from '../store';
import { dl, useL, useLang } from '../i18n';
import { sound } from '../audio';

const ease = [0.16, 1, 0.3, 1];
const totalChapters = decades.reduce((n, d) => n + d.events.length, 0);

/** Year counter that rolls from 2026 to 2046 — the trip into the future. */
function YearRoll() {
  const [year, setYear] = useState(2026);
  useEffect(() => {
    let y = 2026;
    const id = setInterval(() => {
      y += 1;
      setYear(y);
      if (y >= 2046) clearInterval(id);
    }, 90);
    return () => clearInterval(id);
  }, []);
  return <b className="wl-year">{year}</b>;
}

/** Title letters rise one by one out of a soft blur. */
function Reveal({ text, delay = 0, className }) {
  return (
    <span className={className} aria-label={text}>
      {[...text].map((ch, i) => (
        <motion.span
          key={i}
          aria-hidden="true"
          style={{ display: 'inline-block', whiteSpace: 'pre' }}
          initial={{ opacity: 0, y: '0.5em', filter: 'blur(10px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 1.1, delay: delay + i * 0.06, ease }}
        >
          {ch}
        </motion.span>
      ))}
    </span>
  );
}

function Barcode({ seed }) {
  const bars = useMemo(() => {
    let s = seed;
    return Array.from({ length: 46 }, () => {
      s = (s * 9301 + 49297) % 233280;
      return 1 + Math.floor((s / 233280) * 3);
    });
  }, [seed]);
  let x = 0;
  return (
    <svg className="wl-barcode" viewBox="0 0 140 34" aria-hidden="true">
      {bars.map((w, i) => {
        const r = i % 2 ? null : <rect key={i} x={x} y="0" width={w} height="34" />;
        x += w + 0.8;
        return r;
      })}
    </svg>
  );
}

export default function Welcome({ onEnter, leaving, hallReady, warm = true, queued = false }) {
  const L = useL();
  const lang = useLang();
  const ticket = useRef();
  const pct = useStore(s => s.hallWarmPct);
  const [no] = useState(() => 2046000 + Math.floor(Math.random() * 999));

  useEffect(() => {
    const key = e => { if (e.key === 'Enter') onEnter(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onEnter]);

  // the ticket tilts toward the cursor
  const tilt = e => {
    const el = ticket.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--rx', `${-y * 8}deg`);
    el.style.setProperty('--ry', `${x * 10}deg`);
    el.style.setProperty('--gx', `${(x + 0.5) * 100}%`);
    el.style.setProperty('--gy', `${(y + 0.5) * 100}%`);
  };
  const untilt = () => {
    ticket.current?.style.setProperty('--rx', '0deg');
    ticket.current?.style.setProperty('--ry', '0deg');
  };

  return (
    <section className={`wl ${leaving ? 'is-leaving' : ''}`} aria-label="Musée 2046">
      {/* until the 3D museum is ready, a dark curtain hides the empty canvas */}
      <AnimatePresence>{!hallReady && <motion.div className="wl-curtain" exit={{ opacity: 0, transition: { duration: 1.6 } }} />}</AnimatePresence>
      <div className="wl-veil" />
      <div className="wl-grain" />

      <header className="wl-top">
        <span className="wl-brand"><i>M·</i> MUSÉE 2046</span>
        <span className="wl-kicker"><Hourglass size={12} /> {L('TRANSMISSION DEPUIS', 'TRANSMISSION FROM')} <YearRoll /></span>
        <div className="wl-lang" role="group" aria-label="Language">
          {['fr', 'en'].map(l => (
            <button key={l} className={lang === l ? 'is-on' : ''} onClick={() => { sound.tick(1500); setState({ lang: l }); }}>{l.toUpperCase()}</button>
          ))}
        </div>
      </header>

      <div className="wl-main">
        <div className="wl-copy">
          <motion.span className="wl-eyebrow" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1, delay: 0.3, ease }}>
            <i /> LA NUIT DE L’INFO 2026 · {L('SUJET 1', 'TOPIC 1')}
          </motion.span>
          <h1 className="wl-title">
            <Reveal text="Musée" delay={0.45} className="wl-t1" />
            <Reveal text="2046" delay={0.85} className="wl-t2" />
          </h1>
          <motion.p className="wl-lede" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, delay: 1.3, ease }}>
            {L('Vingt ans de réussites humaines,', 'Twenty years of human achievement,')} <em>{L('et vingt ans de futurs possibles.', 'and twenty years of possible futures.')}</em>
          </motion.p>
          <motion.p className="wl-story" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, delay: 1.55, ease }}>
            {L(
              'Une IA vous a projeté en 2046. Vous en revenez avec le souvenir d’un musée : quatre portails, quatre mondes, du premier smartphone aux villes qui réparent la planète. Visitez-le avant que la mémoire ne s’efface.',
              'An AI threw you forward to 2046. You came back remembering a museum: four portals, four worlds, from the first smartphone to cities that repair the planet. Walk through it before the memory fades.',
            )}
          </motion.p>

          <motion.ul className="wl-rooms" initial="h" animate="s" variants={{ s: { transition: { staggerChildren: 0.08, delayChildren: 1.8 } } }}>
            {decades.map(d => (
              <motion.li key={d.id} style={{ '--accent': d.color }} variants={{ h: { opacity: 0, y: 12 }, s: { opacity: 1, y: 0, transition: { duration: 0.7, ease } } }}>
                <b>{d.number}</b>
                <span>{d.years}</span>
                <small>{dl(d, 'envName', lang)}</small>
              </motion.li>
            ))}
          </motion.ul>

          <motion.div className="wl-features" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 2.3 }}>
            <span><Spade size={12} /> {L('Casino du Temps', 'Casino of Time')}</span>
            <span><TrainFront size={12} /> {L('Traversée sous la Manche', 'Channel crossing')}</span>
            <span><WifiOff size={12} /> {L('Fonctionne hors ligne', 'Works offline')}</span>
          </motion.div>
        </div>

        {/* the entrance ticket */}
        <motion.div
          className="wl-ticket-wrap"
          initial={{ opacity: 0, y: 40, rotate: 4 }}
          animate={leaving ? { opacity: 0, y: -24, scale: 0.97, rotate: -2 } : { opacity: 1, y: 0, scale: 1, rotate: -2 }}
          transition={leaving ? { duration: 0.55, ease: [0.4, 0, 0.2, 1] } : { duration: 1.3, delay: 1.1, ease }}
          onMouseMove={tilt}
          onMouseLeave={untilt}
        >
          <div ref={ticket} className="wl-ticket">
            <div className="wl-stub">
              <span>{L('BILLET D’ENTRÉE', 'ADMISSION')}</span>
              <b>{L('ADMET UN', 'ADMIT ONE')}</b>
              <small>N° {no}</small>
            </div>
            <div className="wl-body">
              <div className="wl-row">
                <span>{L('VISITEUR DU TEMPS', 'TIME VISITOR')}</span>
                <span>2006 → 2046</span>
              </div>
              <h2>Musée <em>2046</em></h2>
              <dl className="wl-facts">
                <div><dt>{L('Portails', 'Portals')}</dt><dd>04</dd></div>
                <div><dt>{L('Chapitres', 'Chapters')}</dt><dd>{totalChapters}</dd></div>
                <div><dt>{L('Jetons offerts', 'Free chips')}</dt><dd><Coins size={13} /> 5 000</dd></div>
              </dl>
              <button className={`wl-enter ${queued ? 'is-waiting' : ''}`} onClick={onEnter} disabled={leaving}>
                <span>{queued ? L('OUVERTURE DES PORTES…', 'OPENING THE DOORS…') : L('ENTRER DANS LE MUSÉE', 'ENTER THE MUSEUM')}</span>
                <ArrowRight size={17} />
              </button>
              <div className="wl-row wl-foot">
                <Barcode seed={no} />
                <span className={`wl-ready ${hallReady && warm ? 'is-ready' : ''}`}><i /> {hallReady && warm ? L('ARCHIVE PRÊTE', 'ARCHIVE READY') : `${L('PRÉPARATION', 'PREPARING')} ${pct ? pct + ' %' : '…'}`}</span>
              </div>
            </div>
          </div>
          <span className="wl-hint"><Headphones size={12} /> {L('MEILLEUR AVEC LE SON · TOUCHE ENTRÉE', 'BEST WITH SOUND · PRESS ENTER')}</span>
        </motion.div>
      </div>
    </section>
  );
}
