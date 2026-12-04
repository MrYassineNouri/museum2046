import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Volume2, VolumeX, X } from 'lucide-react';
import NovaFace from './NovaFace';
import { setState, useStore } from '../store';
import { hush } from '../nova';
import { useT } from '../i18n';

function Typewriter({ text }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    const id = setInterval(() => setN(v => (v >= text.length ? (clearInterval(id), v) : v + 2)), 22);
    return () => clearInterval(id);
  }, [text]);
  return <>{text.slice(0, n)}<span className="tw-caret" /></>;
}

/** Floating speech bubble — Nova talks to the visitor everywhere in the museum. */
export default function NovaSpeech() {
  const nova = useStore(s => s.nova);
  const voice = useStore(s => s.voice);
  const t = useT();
  return (
    <AnimatePresence>
      {nova && (
        <motion.div key="nova" className="nova-speech" role="status" aria-live="polite" initial={{ opacity: 0, y: 30, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.95 }} transition={{ type: 'spring', stiffness: 260, damping: 24 }}>
          <NovaFace talking={nova.talking} mood={nova.mood} size={58} />
          <div className="nova-bubble">
            <b>NOVA</b>
            <p><Typewriter text={nova.text} /></p>
          </div>
          <div className="nova-speech-tools">
            <button onClick={() => setState({ voice: !voice })} aria-label={voice ? t('voiceOn') : t('voiceOff')} title={voice ? t('voiceOn') : t('voiceOff')}>
              {voice ? <Volume2 size={12} /> : <VolumeX size={12} />}
            </button>
            <button onClick={hush} aria-label="Close"><X size={12} /></button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
