import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Pause, Play, TrainFront, X } from 'lucide-react';
import { useStore } from '../store';
import { useL } from '../i18n';
import { EVENTS, jumpTo, startCrossing, stopCrossing, togglePause } from './crossing';

/** Start sheet: pick demo (2½ min) or real-time (35 min). */
export function CrossingStart({ onClose }) {
  const L = useL();
  return (
    <motion.div className="modal-veil" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div className="crossing-start" initial={{ y: 30, scale: 0.96 }} animate={{ y: 0, scale: 1 }} exit={{ y: 20, opacity: 0 }} onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
        <button className="modal-close" onClick={onClose} aria-label="Close"><X size={16} /></button>
        <span className="eyebrow"><TrainFront size={13} /> GETLINK · EUROTUNNEL</span>
        <h2>{L('Traversée sous la Manche', 'Crossing under the Channel')}</h2>
        <p>{L('Folkestone → Coquelles. Pendant le trajet, le musée s’adapte : anglais au contrôle britannique, mode nuit et hors-ligne dans le tunnel, secousses dans les remous, quiz en famille, puis retour en français.', 'Folkestone → Coquelles. During the trip the museum adapts: English at British border control, night and offline mode in the tunnel, a shake in turbulence, a family quiz, then back to French.')}</p>
        <ol className="crossing-steps">
          {EVENTS.map(e => <li key={e.id}><i>{e.icon}</i> {L(e.fr, e.en)}</li>)}
        </ol>
        <div className="crossing-cta">
          <button className="cbtn primary" onClick={() => { startCrossing('demo'); onClose(); }}>{L('DÉMO · 2 MIN 30', 'DEMO · 2½ MIN')}</button>
          <button className="cbtn ghost" onClick={() => { startCrossing('real'); onClose(); }}>{L('TEMPS RÉEL · 35 MIN', 'REAL TIME · 35 MIN')}</button>
        </div>
        <small>{L('Tout fonctionne sans réseau : le musée est enregistré sur l’appareil (PWA).', 'Everything works without a network: the museum is stored on the device (PWA).')}</small>
      </motion.div>
    </motion.div>
  );
}

/** Live journey bar + event banners + manual triggers. */
export default function CrossingHUD() {
  const c = useStore(s => s.crossing);
  const L = useL();
  const [open, setOpen] = useState(false);
  if (!c) return null;
  const banner = EVENTS.find(e => e.id === c.banner);
  const mins = Math.max(0, Math.round((1 - c.t) * c.duration / 60));
  return (
    <>
      <motion.div className="crossing-hud" initial={{ y: 40, opacity: 0, x: '-50%' }} animate={{ y: 0, opacity: 1, x: '-50%' }}>
        <div className="crossing-row">
          <TrainFront size={14} />
          <b>FOLKESTONE</b>
          <div className="crossing-track">
            <span className="crossing-tunnel" style={{ left: '10%', width: '70%' }} />
            {EVENTS.map(e => (
              <button key={e.id} className={`crossing-dot ${c.fired.includes(e.id) ? 'is-done' : ''}`} style={{ left: `${e.at * 100}%` }} title={L(e.fr, e.en)} onClick={() => jumpTo(e.id)}>
                <i>{e.icon}</i>
              </button>
            ))}
            <span className="crossing-train" style={{ left: `${c.t * 100}%` }}>🚆</span>
          </div>
          <b>COQUELLES</b>
          <span className="crossing-eta">{c.done ? L('ARRIVÉ', 'ARRIVED') : `${mins} MIN`}</span>
          <button className="icon-button" onClick={togglePause} aria-label="Pause">{c.paused ? <Play size={13} /> : <Pause size={13} />}</button>
          <button className="icon-button" onClick={() => setOpen(v => !v)} aria-label={L('Déclencher un événement', 'Trigger an event')}>⚡</button>
          <button className="icon-button" onClick={() => stopCrossing()} aria-label="Stop"><X size={13} /></button>
        </div>
        <AnimatePresence>
          {open && (
            <motion.div className="crossing-triggers" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
              {EVENTS.map(e => <button key={e.id} onClick={() => jumpTo(e.id)}>{e.icon} {L(e.fr, e.en)}</button>)}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
      <AnimatePresence>
        {banner && Date.now() - c.bannerAt < 6000 && (
          <motion.div key={c.bannerAt} className={`crossing-banner b-${banner.id}`} initial={{ opacity: 0, y: -30, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, y: -20, x: '-50%' }}>
            <i>{banner.icon}</i>
            <div>
              <b>{L(banner.fr, banner.en)}</b>
              <small>{L(banner.en, banner.fr)}</small>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
