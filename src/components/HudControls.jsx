import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Coins, Maximize2, Moon, Sun, Volume2, VolumeX, WifiOff } from 'lucide-react';
import { setState, useStore, isOffline } from '../store';
import { useT, useL } from '../i18n';
import { useMuted } from '../useMuted';
import { sound } from '../audio';

/** Animated chip counter: rolls up/down and pulses on change. */
export function CreditsChip({ onClick }) {
  const credits = useStore(s => s.credits);
  const t = useT();
  const [shown, setShown] = useState(credits);
  const [pulse, setPulse] = useState(null);
  const from = useRef(credits);
  useEffect(() => {
    if (credits === from.current) return;
    setPulse(credits > from.current ? 'up' : 'down');
    const start = performance.now(), a = from.current, b = credits;
    let raf;
    const step = now => {
      const k = Math.min(1, (now - start) / 800);
      setShown(Math.round(a + (b - a) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    from.current = b;
    const p = setTimeout(() => setPulse(null), 900);
    return () => { cancelAnimationFrame(raf); clearTimeout(p); };
  }, [credits]);
  return (
    <button className={`credits-chip ${pulse ? `is-${pulse}` : ''}`} onClick={onClick} title={t('noRealMoney')}>
      <span className="credits-coin"><Coins size={13} /></span>
      <b>{shown.toLocaleString()}</b>
      <small>{t('credits')}</small>
    </button>
  );
}

export function LangToggle() {
  const lang = useStore(s => s.lang);
  return (
    <div className="lang-toggle" role="group" aria-label="Language / Langue">
      {['fr', 'en'].map(l => (
        <button key={l} aria-pressed={lang === l} className={lang === l ? 'is-on' : ''} onClick={() => { sound.tick(1500); setState({ lang: l }); }}>{l.toUpperCase()}</button>
      ))}
    </div>
  );
}

export function ThemeToggle() {
  const theme = useStore(s => s.theme);
  const t = useT();
  const dark = theme === 'dark';
  return (
    <button className="icon-button theme-toggle" onClick={() => { sound.tick(dark ? 1600 : 700); setState({ theme: dark ? 'light' : 'dark' }); }} aria-label={dark ? t('themeLight') : t('themeDark')} title={dark ? t('themeLight') : t('themeDark')}>
      {dark ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
}

export function SoundToggle() {
  const muted = useMuted();
  const t = useT();
  return (
    <button className="icon-button" onClick={() => sound.toggle()} aria-label={muted ? t('unmute') : t('mute')}>
      {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
    </button>
  );
}

export function FullscreenToggle() {
  const t = useT();
  const toggle = async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch { /* not allowed */ }
  };
  return <button className="icon-button" onClick={toggle} aria-label={t('fullscreen')}><Maximize2 size={16} /></button>;
}

/** Banner shown whenever the network is gone (real or simulated in the tunnel). */
export function OfflineBanner() {
  const off = useStore(isOffline);
  const sim = useStore(s => s.simOffline && !s.netOffline);
  const L = useL();
  return (
    <AnimatePresence>
      {off && (
        <motion.div className="offline-banner" role="status" initial={{ y: -40, opacity: 0, x: '-50%' }} animate={{ y: 0, opacity: 1, x: '-50%' }} exit={{ y: -40, opacity: 0, x: '-50%' }}>
          <WifiOff size={13} />
          <b>{L('HORS LIGNE', 'OFFLINE')}</b>
          <span>{sim ? L('Réseau coupé dans le tunnel — tout le musée reste disponible.', 'No signal in the tunnel — the whole museum still works.') : L('Pas de réseau — le musée, le casino et les jeux restent disponibles.', 'No network — the museum, casino and games keep working.')}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Toasts() {
  const toasts = useStore(s => s.toasts);
  return (
    <div className="toasts" aria-live="polite">
      <AnimatePresence>
        {toasts.map(t => (
          <motion.div key={t.id} layout className={`toast toast-${t.kind}`} initial={{ opacity: 0, x: 40, scale: 0.9 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 30 }}>
            {t.amount != null && <b>{t.amount > 0 ? `+${t.amount}` : t.amount}</b>}
            <span>{t.text}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
