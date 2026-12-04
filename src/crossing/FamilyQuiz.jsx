import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Users, X } from 'lucide-react';
import { addCredits, getState, recordAnswer, setState } from '../store';
import { el } from '../i18n';
import { QUESTIONS } from '../casino/roulette';
import { sound } from '../audio';
import { say } from '../nova';

const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);

const TUNNEL = [
  { fr: 'Combien de kilomètres du tunnel sous la Manche passent sous la mer ?', en: 'How many kilometres of the Channel Tunnel run under the sea?', answer: '38 km', options: ['12 km', '38 km', '75 km', '150 km'] },
  { fr: 'En quelle année le tunnel sous la Manche a-t-il ouvert ?', en: 'In which year did the Channel Tunnel open?', answer: '1994', options: ['1984', '1994', '2004', '2014'] },
];
const WORDS = [
  { fr: 'Traduisez : « la gare »', en: 'Translate: “the station”', answer: 'the station / la gare', options: ['the station / la gare', 'the bridge / le pont', 'the ticket / le billet', 'the sea / la mer'] },
  { fr: 'Traduisez : « la marée »', en: 'Translate: “the tide”', answer: 'the tide / la marée', options: ['the wave / la vague', 'the tide / la marée', 'the shore / la rive', 'the wind / le vent'] },
  { fr: 'Traduisez : « l’avenir »', en: 'Translate: “the future”', answer: 'the future / l’avenir', options: ['the past / le passé', 'the present / le présent', 'the future / l’avenir', 'the dream / le rêve'] },
];

function buildQuiz() {
  const seen = getState().seenChapters;
  const pool = shuffle(QUESTIONS.filter(q => !q.speculative));
  const known = pool.filter(q => seen[q.key]);
  const picks = [...known, ...pool].filter((q, i, a) => a.indexOf(q) === i).slice(0, 3);
  const museum = picks.map(q => {
    const y = q.year;
    const opts = new Set([y]);
    while (opts.size < 4) {
      const d = y + Math.round((Math.random() - 0.5) * 10);
      if (d >= 2006 && d <= 2025) opts.add(d);
    }
    return {
      key: q.key,
      fr: `En quelle année : « ${el(q.decade, q.index, 'title', 'fr')} » ?`,
      en: `Which year: “${q.decade.events[q.index].title}”?`,
      answer: String(y),
      options: shuffle([...opts].map(String)),
    };
  });
  const extra = [TUNNEL[Math.floor(Math.random() * TUNNEL.length)], WORDS[Math.floor(Math.random() * WORDS.length)]];
  return shuffle([...museum, ...extra]).map(q => ({ ...q, options: shuffle(q.options) }));
}

/** Offline family activity: 5 bilingual questions, no network required. */
export default function FamilyQuiz() {
  const quiz = useMemo(buildQuiz, []);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const q = quiz[i];
  const close = () => setState({ quiz: false });
  useEffect(() => {
    const key = e => e.key === 'Escape' && close();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  const pick = o => {
    if (picked) return;
    setPicked(o);
    const right = o === q.answer;
    if (q.key) recordAnswer(q.key, right);
    if (right) {
      setScore(s => s + 1);
      sound.win(false);
      addCredits(100, getState().lang === 'fr' ? 'Bonne réponse !' : 'Right answer!');
    } else sound.lose();
  };
  const next = () => {
    setPicked(null);
    if (i + 1 >= quiz.length) {
      setI(quiz.length);
      say({ fr: `Bravo la famille : ${score} sur ${quiz.length} !`, en: `Well done, family: ${score} out of ${quiz.length}!` }, { mood: 'wow' });
    } else setI(i + 1);
  };

  return (
    <motion.div className="modal-veil" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div className="family-quiz" initial={{ y: 30, scale: 0.95 }} animate={{ y: 0, scale: 1 }} exit={{ y: 20, opacity: 0 }} role="dialog" aria-modal="true" aria-label="Family quiz">
        <button className="modal-close" onClick={close} aria-label="Close"><X size={16} /></button>
        <span className="eyebrow"><Users size={13} /> PAUSE EN FAMILLE · FAMILY BREAK</span>
        <div className="quiz-progress">{quiz.map((_, k) => <i key={k} className={k < i ? 'done' : k === i ? 'on' : ''} />)}</div>
        <AnimatePresence mode="wait">
          {q ? (
            <motion.div key={i} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
              <h3>{q.fr}</h3>
              <p className="quiz-en">{q.en}</p>
              <div className="quiz-options">
                {q.options.map(o => (
                  <button key={o} className={picked ? (o === q.answer ? 'is-right' : o === picked ? 'is-wrong' : 'is-dim') : ''} onClick={() => pick(o)}>
                    {o} {picked && o === q.answer && <Check size={14} />}
                  </button>
                ))}
              </div>
              {picked && <button className="cbtn primary quiz-next" onClick={next}>{i + 1 >= quiz.length ? 'SCORE' : 'SUIVANT · NEXT'}</button>}
            </motion.div>
          ) : (
            <motion.div key="end" className="quiz-end" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
              <b>{score} / {quiz.length}</b>
              <p>+{score * 100} jetons · chips</p>
              <button className="cbtn primary" onClick={close}>OK</button>
            </motion.div>
          )}
        </AnimatePresence>
        <small>Aucun réseau nécessaire · No network needed</small>
      </motion.div>
    </motion.div>
  );
}
