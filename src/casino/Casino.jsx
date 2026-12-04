import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Brain, Coins, Lock, RotateCcw, Sparkles, X } from 'lucide-react';
import NovaFace from '../components/NovaFace';
import { addCredits, getState, recordAnswer, setState, useStore } from '../store';
import { say } from '../nova';
import { sound } from '../audio';
import { dl, el, useL, useLang } from '../i18n';
import { decades } from '../data/decades';
import { advise, countAdvice, handValue, hiLo, isBlackjack, isRed, newShoe } from './blackjack';
import { BETS, YEARS, ZERO, decadeOfYear, kelly, knowledge, payout, pickQuestion, QUESTIONS, spin, yearColor } from './roulette';

const CHIP_VALUES = [25, 100, 500, 1000];
const CHIP_COLORS = { 25: '#1f8f5a', 100: '#111827', 500: '#7c3aed', 1000: '#d4a017' };
const qByKey = Object.fromEntries(QUESTIONS.map(q => [q.key, q]));

function useCountUp(value) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = performance.now(), a = from.current, b = value;
    let raf;
    const step = now => {
      const k = Math.min(1, (now - start) / 700);
      setShown(Math.round(a + (b - a) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
      else from.current = b;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return shown;
}

function ChipPicker({ value, onChange }) {
  return (
    <div className="chip-picker" role="radiogroup" aria-label="Chip value">
      {CHIP_VALUES.map(v => (
        <button key={v} role="radio" aria-checked={value === v} className={`chip ${value === v ? 'is-on' : ''}`} style={{ '--chip': CHIP_COLORS[v] }} onClick={() => { setTimeout(() => sound.chips(1), 0); onChange(v); }}>
          {v >= 1000 ? `${v / 1000}K` : v}
        </button>
      ))}
    </div>
  );
}

/* ─────────────────────────── BLACKJACK ─────────────────────────── */

function PlayingCard({ card, hidden, index, lang }) {
  const q = card ? qByKey[card.art] : null;
  const seen = useStore(s => (q ? Boolean(s.seenChapters[q.key]) : false));
  const red = card && isRed(card.s);
  return (
    <motion.div
      className={`pcard ${hidden ? 'is-hidden' : ''} ${red ? 'is-red' : ''}`}
      initial={{ y: -160, x: 60, rotate: 14, opacity: 0 }}
      animate={{ y: 0, x: 0, rotate: (index - 1) * 3, opacity: 1, rotateY: hidden ? 180 : 0 }}
      transition={{ type: 'spring', stiffness: 220, damping: 22, delay: index * 0.05 }}
    >
      <div className="pcard-face">
        <span className="pc-corner">{card.r}<i>{card.s}</i></span>
        {q && (
          <div className={`pc-art ${seen ? '' : 'is-locked'}`} style={{ '--accent': q.decade.color }}>
            <b className={`yr yr-${yearColor(q.year)}`}>{q.decade.events[q.index].year}</b>
            <small>{seen ? el(q.decade, q.index, 'title', lang) : <><Lock size={9} /> {lang === 'fr' ? 'Salle' : 'Room'} {q.decade.number}</>}</small>
          </div>
        )}
        <span className="pc-corner pc-bottom">{card.r}<i>{card.s}</i></span>
      </div>
      <div className="pcard-back"><span>M·2046</span></div>
    </motion.div>
  );
}

function EVBar({ label, ev, best }) {
  const pct = Math.max(-1, Math.min(1, ev));
  return (
    <div className={`ev-row ${best ? 'is-best' : ''}`}>
      <span>{label}</span>
      <div className="ev-track"><i className={pct >= 0 ? 'pos' : 'neg'} style={{ width: `${Math.abs(pct) * 50}%`, [pct >= 0 ? 'left' : 'right']: '50%' }} /></div>
      <b>{ev >= 0 ? '+' : ''}{(ev * 100).toFixed(1)}%</b>
    </div>
  );
}

function Blackjack({ chip }) {
  const L = useL();
  const lang = useLang();
  const credits = useStore(s => s.credits);
  const [shoe, setShoe] = useState(() => newShoe(2));
  const [seen, setSeen] = useState([]);
  const [player, setPlayer] = useState([]);
  const [dealer, setDealer] = useState([]);
  const [bet, setBet] = useState(() => Math.min(chip, getState().credits));
  const [phase, setPhase] = useState('bet');
  const [result, setResult] = useState(null);
  const [coach, setCoach] = useState(true);
  const [skill, setSkill] = useState({ good: 0, total: 0 });
  const [doubled, setDoubled] = useState(false);

  const draw = (s, n = 1) => {
    let cur = s;
    if (cur.length < 26) {
      cur = newShoe(2);
      setSeen([]);
      say({ fr: 'Je mélange un nouveau sabot. Le compte repart à zéro.', en: 'Shuffling a fresh shoe. The count resets to zero.' }, { mood: 'think' });
    }
    return { cards: cur.slice(0, n), rest: cur.slice(n) };
  };

  const advice = useMemo(() => {
    if (phase !== 'play' || !dealer[0]) return null;
    return advise(player, dealer[0], shoe.concat(dealer[1] ? [dealer[1]] : []), seen, player.length === 2 && credits >= bet);
  }, [phase, player, dealer, shoe, seen, credits, bet]);

  const tc = advice?.trueCount ?? hiLo(seen) / Math.max(0.25, shoe.length / 52);

  const deal = () => {
    if (bet <= 0 || bet > credits + 0) return;
    sound.unlock();
    const d = draw(shoe, 4);
    const [p1, d1, p2, d2] = d.cards;
    setShoe(d.rest);
    const P = [p1, p2], D = [d1, d2];
    setPlayer(P);
    setDealer(D);
    setSeen(s => [...s, p1, d1, p2]);
    setResult(null);
    setDoubled(false);
    addCredits(-bet);
    [0, 1, 2, 3].forEach(i => setTimeout(() => sound.card(), i * 140));
    if (isBlackjack(P) || isBlackjack(D)) {
      setTimeout(() => finish(P, D, bet, false), 700);
    } else {
      setPhase('play');
      const a = advise(P, d1, d.rest.concat([d2]), [...seen, p1, d1, p2], true);
      if (coach) narrate(a, P, d1);
    }
  };

  const narrate = (a, P, up) => {
    const { total } = handValue(P);
    const act = { hit: L('tirer', 'hit'), stand: L('rester', 'stand'), double: L('doubler', 'double') }[a.best];
    say({
      fr: `Vous avez ${total} contre un ${up.r}. Je conseille de ${act} : risque de dépasser ${Math.round(a.bust * 100)} %, le croupier saute dans ${Math.round(a.dealerBust * 100)} % des cas.`,
      en: `You have ${total} against a ${up.r}. I'd ${act}: ${Math.round(a.bust * 100)}% bust risk, and the dealer busts ${Math.round(a.dealerBust * 100)}% of the time.`,
    }, { mood: 'think' });
  };

  const track = action => {
    if (!advice) return;
    const good = action === advice.best || advice.margin < 0.01;
    setSkill(s => ({ good: s.good + (good ? 1 : 0), total: s.total + 1 }));
  };

  const hit = () => {
    track('hit');
    const d = draw(shoe);
    const P = [...player, d.cards[0]];
    setShoe(d.rest);
    setSeen(s => [...s, d.cards[0]]);
    setPlayer(P);
    sound.card();
    const v = handValue(P).total;
    if (v > 21) finish(P, dealer, bet, false);
    else if (v === 21) stand(P);
    else if (coach) narrate(advise(P, dealer[0], d.rest.concat([dealer[1]]), [...seen, d.cards[0]], false), P, dealer[0]);
  };

  const double = () => {
    if (credits < bet) return;
    track('double');
    addCredits(-bet);
    setDoubled(true);
    const d = draw(shoe);
    const P = [...player, d.cards[0]];
    setShoe(d.rest);
    setSeen(s => [...s, d.cards[0]]);
    setPlayer(P);
    sound.card();
    if (handValue(P).total > 21) finish(P, dealer, bet * 2, false);
    else stand(P, bet * 2, d.rest);
  };

  const stand = (P = player, stake = bet, sh = shoe) => {
    if (P === player) track('stand');
    setPhase('dealer');
    let D = [...dealer];
    let rest = sh;
    setSeen(s => [...s, D[1]]);
    const step = () => {
      if (handValue(D).total < 17) {
        const d = draw(rest);
        rest = d.rest;
        D = [...D, d.cards[0]];
        setDealer(D);
        setShoe(rest);
        setSeen(s => [...s, d.cards[0]]);
        sound.card();
        setTimeout(step, 650);
      } else finish(P, D, stake, true);
    };
    setTimeout(step, 600);
  };

  const finish = (P, D, stake, revealed) => {
    if (!revealed) setSeen(s => [...s, D[1]]);
    const p = handValue(P).total, d = handValue(D).total;
    let win = 0, key;
    if (isBlackjack(P) && !isBlackjack(D)) { win = Math.floor(stake * 2.5); key = 'bj'; }
    else if (p > 21) key = 'bust';
    else if (isBlackjack(D) && !isBlackjack(P)) key = 'dealerbj';
    else if (d > 21 || p > d) { win = stake * 2; key = 'win'; }
    else if (p === d) { win = stake; key = 'push'; }
    else key = 'lose';
    if (win) addCredits(win);
    setPhase('done');
    const msgs = {
      bj: L('BLACKJACK ! Payé 3 pour 2', 'BLACKJACK! Pays 3 to 2'),
      win: L('Gagné !', 'You win!'),
      push: L('Égalité — mise rendue', 'Push — bet returned'),
      bust: L('Dépassé… 22 et plus', 'Bust… over 21'),
      lose: L('Le croupier gagne', 'Dealer wins'),
      dealerbj: L('Blackjack du croupier', 'Dealer blackjack'),
    };
    setResult({ key, text: msgs[key], net: win - stake });
    setState(s => ({ stats: { ...s.stats, handsPlayed: s.stats.handsPlayed + 1, handsWon: s.stats.handsWon + (win > stake ? 1 : 0) } }));
    if (win > stake) sound.win(key === 'bj');
    else if (!win) sound.lose();
    // museum tie-in: point to a card from an unexplored chapter
    const locked = P.concat(D).map(c => qByKey[c.art]).find(q => q && !getState().seenChapters[q.key]);
    if (locked) {
      setTimeout(() => say({
        fr: `Cette main contenait « ${el(locked.decade, locked.index, 'title', 'fr')} », une pièce que vous n’avez pas encore vue. Elle est en salle ${locked.decade.number} : +100 jetons si vous allez la découvrir.`,
        en: `That hand held “${el(locked.decade, locked.index, 'title', 'en')}”, a piece you haven’t seen yet. It’s in Room ${locked.decade.number}: +100 chips if you go and discover it.`,
      }, { mood: 'wow' }), 900);
    }
  };

  const newRound = () => {
    setPlayer([]);
    setDealer([]);
    setResult(null);
    setPhase('bet');
    setBet(b => Math.min(b, getState().credits));
  };

  const pv = handValue(player), dv = handValue(phase === 'play' ? dealer.slice(0, 1) : dealer);
  const countTip = countAdvice(tc);

  return (
    <div className="bj">
      <div className="bj-table">
        <div className="bj-row">
          <span className="bj-label">{L('CROUPIER', 'DEALER')} {dealer.length > 0 && <b>{dv.total}</b>}</span>
          <div className="bj-cards">
            {dealer.map((c, i) => <PlayingCard key={c.id} card={c} index={i} lang={lang} hidden={i === 1 && phase === 'play'} />)}
          </div>
        </div>
        <div className="bj-center">
          <AnimatePresence mode="wait">
            {result ? (
              <motion.div key="res" className={`bj-result r-${result.key}`} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}>
                {result.text}
                <small>{result.net > 0 ? `+${result.net}` : result.net} {L('jetons', 'chips')}</small>
              </motion.div>
            ) : (
              <motion.div key="rules" className="bj-rules" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                {L('LE BLACKJACK PAIE 3 POUR 2 · LE CROUPIER RESTE À 17', 'BLACKJACK PAYS 3 TO 2 · DEALER STANDS ON 17')}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="bj-row">
          <div className="bj-cards">
            {player.map((c, i) => <PlayingCard key={c.id} card={c} index={i} lang={lang} />)}
          </div>
          <span className="bj-label">{L('VOUS', 'YOU')} {player.length > 0 && <b>{pv.total}{pv.soft && pv.total < 21 ? ` / ${pv.total - 10}` : ''}</b>} {bet > 0 && <em className="bj-bet">{L('MISE', 'BET')} {doubled ? bet * 2 : bet}</em>}</span>
        </div>
      </div>

      <div className="bj-controls">
        {phase === 'bet' && (
          <>
            <button className="cbtn" onClick={() => setBet(b => Math.min(getState().credits, b + chip))} disabled={credits < chip}>+{chip}</button>
            <button className="cbtn ghost" onClick={() => setBet(0)} aria-label={L('Annuler la mise', 'Clear bet')} title={L('Annuler la mise', 'Clear bet')}><RotateCcw size={13} /></button>
            <button className="cbtn primary" onClick={deal} disabled={bet <= 0}>{L('DISTRIBUER', 'DEAL')} · {bet}</button>
          </>
        )}
        {phase === 'play' && (
          <>
            <button className={`cbtn ${advice?.best === 'hit' && coach ? 'hint' : ''}`} onClick={hit}>{L('TIRER', 'HIT')}</button>
            <button className={`cbtn ${advice?.best === 'stand' && coach ? 'hint' : ''}`} onClick={() => stand()}>{L('RESTER', 'STAND')}</button>
            <button className={`cbtn ${advice?.best === 'double' && coach ? 'hint' : ''}`} onClick={double} disabled={player.length !== 2 || credits < bet}>{L('DOUBLER', 'DOUBLE')}</button>
          </>
        )}
        {phase === 'dealer' && <span className="bj-wait">{L('Le croupier joue…', 'Dealer plays…')}</span>}
        {phase === 'done' && <button className="cbtn primary" onClick={newRound}>{L('NOUVELLE MAIN', 'NEW HAND')}</button>}
      </div>

      <div className="ai-panel">
        <div className="ai-head">
          <span><Brain size={13} /> {L('NOVA · ANALYSE EN DIRECT', 'NOVA · LIVE ANALYSIS')}</span>
          <label className="switch"><input type="checkbox" checked={coach} onChange={e => setCoach(e.target.checked)} /> {L('Coach', 'Coach')}</label>
        </div>
        {advice && coach ? (
          <>
            <EVBar label={L('Rester', 'Stand')} ev={advice.stand} best={advice.best === 'stand'} />
            <EVBar label={L('Tirer', 'Hit')} ev={advice.hit} best={advice.best === 'hit'} />
            {advice.double > -Infinity && <EVBar label={L('Doubler', 'Double')} ev={advice.double} best={advice.best === 'double'} />}
            <div className="ai-stats">
              <span>{L('Risque de dépasser', 'Bust if you hit')} <b>{Math.round(advice.bust * 100)}%</b></span>
              <span>{L('Le croupier saute', 'Dealer busts')} <b>{Math.round(advice.dealerBust * 100)}%</b></span>
            </div>
          </>
        ) : (
          <p className="ai-idle">{coach ? L('Misez, puis je calcule l’espérance de chaque choix à partir des cartes restantes dans le sabot.', 'Place a bet — I’ll compute the expected value of every move from the cards left in the shoe.') : L('Coach désactivé. Jouez à l’instinct !', 'Coach off. Trust your gut!')}</p>
        )}
        <div className="ai-stats">
          <span>{L('Compte réel (Hi-Lo)', 'True count (Hi-Lo)')} <b className={tc >= 2 ? 'up' : tc <= -1 ? 'down' : ''}>{tc >= 0 ? '+' : ''}{tc.toFixed(1)}</b></span>
          <span>{L('Cartes restantes', 'Cards left')} <b>{shoe.length}</b></span>
          <span>{L('Vos choix optimaux', 'Optimal decisions')} <b>{skill.total ? Math.round((skill.good / skill.total) * 100) : '—'}{skill.total ? '%' : ''}</b></span>
        </div>
        <p className="ai-tip">
          {countTip === 'raise' ? L('Le sabot est riche en 10 et en As : c’est le moment d’augmenter la mise.', 'The shoe is rich in tens and aces: a good moment to raise your bet.')
            : countTip === 'lower' ? L('Beaucoup de figures sont déjà sorties : misez petit.', 'Many high cards are gone: keep bets small.')
            : L('Compte neutre : mise de base.', 'Neutral count: base bet.')}
        </p>
      </div>
    </div>
  );
}

/* ─────────────────────────── ROULETTE OF TIME ─────────────────────────── */

function Wheel({ angle, spinning, result }) {
  const n = YEARS.length;
  return (
    <div className="wheel-wrap">
      <svg viewBox="-110 -110 220 220" className="wheel" style={{ transform: `rotate(${angle}deg)`, transition: spinning ? 'transform 4.6s cubic-bezier(.12,.6,.12,1)' : 'none' }}>
        {YEARS.map((y, i) => {
          const a0 = (i / n) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
          const c = yearColor(y);
          const p = (r, a) => `${Math.cos(a) * r},${Math.sin(a) * r}`;
          return (
            <g key={y}>
              <path d={`M${p(62, a0)} L${p(100, a0)} A100 100 0 0 1 ${p(100, a1)} L${p(62, a1)} A62 62 0 0 0 ${p(62, a0)}`} className={`pocket p-${c} ${result === y && !spinning ? 'is-hit' : ''}`} />
              <text transform={`rotate(${((i + 0.5) / n) * 360} ) translate(0,-86) `} className="pocket-label" textAnchor="middle">{String(y).slice(2)}</text>
            </g>
          );
        })}
        <circle r="60" className="wheel-hub" />
        <circle r="38" className="wheel-hub2" />
        {[0, 1, 2, 3].map(i => <rect key={i} x="-2" y="-58" width="4" height="40" rx="2" className="wheel-spoke" transform={`rotate(${i * 90})`} />)}
      </svg>
      <div className="wheel-pointer" />
    </div>
  );
}

function Roulette({ chip, onGoRoom }) {
  const L = useL();
  const lang = useLang();
  const state = useStore(s => s);
  const credits = state.credits;
  const [q, setQ] = useState(() => pickQuestion(getState()));
  const [bets, setBets] = useState([]);
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState(null);
  const [hints, setHints] = useState(0);
  const p = knowledge(q, state);
  const staked = bets.reduce((a, b) => a + b.amount, 0);
  const f = kelly(p, BETS.year.pays);
  const ev = e => el(q.decade, q.index, e, lang);

  useEffect(() => {
    const seenIt = state.seenChapters[q.key];
    say({
      fr: seenIt
        ? `Question : « ${ev('title')} ». Vous avez vu ce chapitre, j’estime que vous connaissez l’année à ${Math.round(p * 100)} %.`
        : `Question : « ${ev('title')} ». Vous n’avez pas encore visité ce chapitre… misez prudemment, ou achetez un indice.`,
      en: seenIt
        ? `Question: “${ev('title')}”. You've seen this chapter, so I estimate you know the year with ${Math.round(p * 100)}% confidence.`
        : `Question: “${ev('title')}”. You haven't visited this chapter yet… bet carefully, or buy a hint.`,
    }, { mood: 'think' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.key]);

  const place = (type, value) => {
    if (spinning || result) return;
    if (credits - staked < chip) {
      say({ fr: 'Plus assez de jetons. Explorez une salle (+500) ou un chapitre (+100) pour en gagner !', en: 'Not enough chips. Explore a room (+500) or a chapter (+100) to earn more!' }, { mood: 'warn' });
      return;
    }
    sound.chips(2);
    setBets(bs => {
      const i = bs.findIndex(b => b.type === type && b.value === value);
      if (i >= 0) return bs.map((b, k) => (k === i ? { ...b, amount: b.amount + chip } : b));
      return [...bs, { type, value, amount: chip }];
    });
  };
  const stakeOn = (type, value) => bets.find(b => b.type === type && b.value === value)?.amount;

  const buyHint = () => {
    const cost = hints === 0 ? 150 : 300;
    if (credits - staked < cost || hints >= 2) return;
    addCredits(-cost, L(`Indice acheté (−${cost})`, `Hint bought (−${cost})`));
    setHints(h => h + 1);
    if (hints === 0) say({ fr: `Indice : cette pièce est exposée en salle ${q.decade.number}, « ${dl(q.decade, 'envName', 'fr')} ».`, en: `Hint: this piece is on display in Room ${q.decade.number}, “${dl(q.decade, 'envName', 'en')}”.` }, { mood: 'wow' });
    else say({ fr: `Dernier indice : l’année est entre ${q.year - 2} et ${q.year + 2}.`, en: `Last hint: the year is between ${q.year - 2} and ${q.year + 2}.` }, { mood: 'wow' });
  };

  const go = () => {
    if (!bets.length || spinning) return;
    addCredits(-staked);
    const r = spin(q);
    const idx = YEARS.indexOf(r);
    const target = 360 - ((idx + 0.5) / YEARS.length) * 360;
    setAngle(a => a - (a % 360) + 360 * 6 + target);
    setSpinning(true);
    sound.whoosh(1.2);
    let ticks = 0;
    const tick = setInterval(() => { sound.tick(1800 - ticks * 25); if (++ticks > 34) clearInterval(tick); }, 120);
    setTimeout(() => {
      clearInterval(tick);
      setSpinning(false);
      const won = payout(bets, r);
      if (won) addCredits(won);
      const exact = bets.some(b => b.type === 'year' && b.value === q.year);
      recordAnswer(q.key, exact);
      setState(s => ({ stats: { ...s.stats, spins: s.stats.spins + 1, quizRight: s.stats.quizRight + (exact ? 1 : 0) } }));
      setResult({ year: r, won, net: won - staked, present: r === ZERO && q.year !== ZERO });
      if (won > staked) sound.win(won > staked * 10);
      else sound.lose();
      if (r === ZERO && q.year !== ZERO) say({ fr: 'Le présent l’emporte ! 2026, le zéro vert. La maison garde la moitié des mises simples… et la vraie date reste un mystère.', en: 'The present wins! 2026, the green zero. The house keeps half of the even bets… and the real year stays a mystery.' }, { mood: 'wow' });
      else say({ fr: `C’était ${q.decade.events[q.index].year}. ${ev('description').split('. ')[0]}.`, en: `It was ${q.decade.events[q.index].year}. ${ev('description').split('. ')[0]}.` }, { mood: won > staked ? 'happy' : 'think' });
    }, 4700);
  };

  const next = () => {
    setBets([]);
    setResult(null);
    setHints(0);
    setQ(pickQuestion(getState(), q.key));
  };

  const suggested = Math.floor((credits * f) / 25) * 25;

  return (
    <div className="rl">
      <div className="rl-left">
        <div className="rl-question" style={{ '--accent': q.decade.color }}>
          <span>{q.speculative ? L('FUTUR IMAGINÉ · EN QUELLE ANNÉE ?', 'IMAGINED FUTURE · WHICH YEAR?') : L('EN QUELLE ANNÉE ?', 'WHICH YEAR?')}</span>
          <h3>{ev('title')}</h3>
          <p>{hints >= 1 ? `${L('Salle', 'Room')} ${q.decade.number} · ${dl(q.decade, 'envName', lang)}` : ev('place')}</p>
        </div>
        <Wheel angle={angle} spinning={spinning} result={result?.year} />
        <AnimatePresence>
          {result && (
            <motion.div className="rl-result" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <b className={`yr yr-${yearColor(result.year)}`}>{result.present ? '2026 · ZÉRO' : q.decade.events[q.index].year}</b>
              <span>{result.net > 0 ? `+${result.net}` : result.net} {L('jetons', 'chips')}</span>
              <div>
                <button className="cbtn ghost" onClick={() => onGoRoom(q.decade, q.index)}>{L('VOIR DANS LA SALLE', 'SEE IT IN THE ROOM')} {q.decade.number}</button>
                <button className="cbtn primary" onClick={next}>{L('QUESTION SUIVANTE', 'NEXT QUESTION')}</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="rl-right">
        <div className="rl-board" role="grid" aria-label="Year betting board">
          <button className={`cell zero ${stakeOn('year', ZERO) ? 'has-bet' : ''}`} onClick={() => place('year', ZERO)}>
            2026<small>{L('LE PRÉSENT', 'THE PRESENT')}</small>{stakeOn('year', ZERO) && <i>{stakeOn('year', ZERO)}</i>}
          </button>
          <div className="rl-years">
            {YEARS.filter(y => y !== ZERO).map(y => {
              const inHint = hints >= 2 && Math.abs(y - q.year) <= 2;
              const s = stakeOn('year', y);
              return (
                <button key={y} className={`cell c-${yearColor(y)} ${s ? 'has-bet' : ''} ${inHint ? 'is-hint' : ''} ${hints >= 1 && decadeOfYear(y)?.id !== q.decade.id ? 'is-dim' : ''}`} onClick={() => place('year', y)}>
                  {y}{s && <i>{s}</i>}
                </button>
              );
            })}
          </div>
          <div className="rl-outside">
            {[['red', L('ROUGE', 'RED')], ['black', L('NOIR', 'BLACK')], ['past', L('PASSÉ 06–25', 'PAST 06–25')], ['future', L('FUTUR 27–46', 'FUTURE 27–46')]].map(([t, label]) => (
              <button key={t} className={`cell out o-${t} ${stakeOn(t) ? 'has-bet' : ''}`} onClick={() => place(t)}>{label} <small>1:1</small>{stakeOn(t) && <i>{stakeOn(t)}</i>}</button>
            ))}
            {decades.map(d => (
              <button key={d.id} className={`cell out o-room ${stakeOn('room', d.id) ? 'has-bet' : ''}`} style={{ '--accent': d.color }} onClick={() => place('room', d.id)}>
                {L('SALLE', 'ROOM')} {d.number} <small>3:1</small>{stakeOn('room', d.id) && <i>{stakeOn('room', d.id)}</i>}
              </button>
            ))}
          </div>
        </div>

        <div className="ai-panel">
          <div className="ai-head"><span><Brain size={13} /> {L('NOVA · MODÈLE DE CONNAISSANCE', 'NOVA · KNOWLEDGE MODEL')}</span></div>
          <div className="ai-stats">
            <span>{L('Hasard pur', 'Pure luck')} <b>2,4%</b></span>
            <span>{L('Votre probabilité estimée', 'Your estimated odds')} <b className={p > 0.3 ? 'up' : ''}>{Math.round(p * 100)}%</b></span>
            <span>{L('Mise de Kelly (année exacte)', 'Kelly stake (exact year)')} <b>{suggested > 0 ? suggested : L('aucune', 'none')}</b></span>
          </div>
          <p className="ai-tip">
            {suggested > 0
              ? L(`Vous connaissez ce chapitre : le critère de Kelly suggère ${suggested} jetons sur l’année exacte (35 contre 1).`, `You know this chapter: the Kelly criterion suggests ${suggested} chips on the exact year (35 to 1).`)
              : L('Sans connaissance, l’année exacte a une espérance négative. Préférez une chance simple, un indice… ou allez visiter la salle !', 'Without knowledge, an exact-year bet has negative expected value. Prefer an even-money bet, a hint… or go visit the room!')}
          </p>
          <div className="rl-actions">
            <button className="cbtn ghost" onClick={buyHint} disabled={hints >= 2 || !!result || spinning}><Sparkles size={12} /> {L('INDICE', 'HINT')} · {hints === 0 ? 150 : 300}</button>
            <button className="cbtn ghost" aria-label={L('Effacer les mises', 'Clear bets')} title={L('Effacer les mises', 'Clear bets')} onClick={() => setBets([])} disabled={spinning || !!result}><RotateCcw size={12} /></button>
            <button className="cbtn primary" onClick={go} disabled={!bets.length || spinning || !!result}>{L('LANCER LA ROUE', 'SPIN THE WHEEL')} · {staked}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────── SHELL ─────────────────────────── */

export default function Casino({ onClose, onGoRoom }) {
  const L = useL();
  const credits = useStore(s => s.credits);
  const shown = useCountUp(credits);
  const [tab, setTab] = useState('roulette');
  const [chip, setChip] = useState(100);
  const nova = useStore(s => s.nova);

  useEffect(() => {
    say({
      fr: 'Bienvenue au Casino du Temps ! Ici on mise des jetons fictifs sur l’histoire. À la roulette, 2026 — le présent — est le zéro vert. Au blackjack, chaque carte est une pièce du musée.',
      en: 'Welcome to the Casino of Time! Here you bet play chips on history. On the roulette, 2026 — the present — is the green zero. At blackjack, every card is a piece of the museum.',
    });
    const key = e => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);

  return (
    <motion.div className="casino" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="Casino du Temps">
      <motion.div className="casino-panel" initial={{ y: 40, scale: 0.96 }} animate={{ y: 0, scale: 1 }} exit={{ y: 30, scale: 0.97 }} transition={{ type: 'spring', stiffness: 200, damping: 24 }}>
        <header className="casino-head">
          <div className="casino-title">
            <NovaFace size={46} croupier talking={nova?.talking} mood={nova?.mood} />
            <div>
              <h2>{L('Casino du Temps', 'Casino of Time')}</h2>
              <span>{L('Jetons fictifs · aucun argent réel · on mise sur l’histoire', 'Play chips · no real money · betting on history')}</span>
            </div>
          </div>
          <div className="casino-tabs" role="tablist">
            <button role="tab" aria-selected={tab === 'roulette'} className={tab === 'roulette' ? 'is-on' : ''} onClick={() => setTab('roulette')}>{L('Roulette du Temps', 'Roulette of Time')}</button>
            <button role="tab" aria-selected={tab === 'blackjack'} className={tab === 'blackjack' ? 'is-on' : ''} onClick={() => setTab('blackjack')}>{L('Blackjack des Époques', 'Blackjack of Eras')}</button>
          </div>
          <div className="casino-credits"><Coins size={16} /> <b>{shown.toLocaleString()}</b></div>
          <ChipPicker value={chip} onChange={setChip} />
          <button className="icon-button" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </header>
        <div className="casino-body">{tab === 'roulette' ? <Roulette chip={chip} onGoRoom={onGoRoom} /> : <Blackjack chip={chip} />}</div>
        <footer className="casino-foot">
          {L('Explorer le musée rapporte des jetons : +500 par nouvelle salle, +100 par chapitre, +300 par visite guidée terminée.', 'Exploring the museum earns chips: +500 per new room, +100 per chapter, +300 per completed guided tour.')}
        </footer>
      </motion.div>
    </motion.div>
  );
}
