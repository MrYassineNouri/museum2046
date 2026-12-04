import { decades } from '../data/decades';

/** Roulette of Time — one pocket per year. 2026, the present, is the green zero. */
export const YEARS = Array.from({ length: 41 }, (_, i) => 2006 + i);
export const ZERO = 2026;

export function yearColor(y) {
  if (y === ZERO) return 'green';
  return Math.abs(y - ZERO) % 2 === 1 ? 'red' : 'black';
}

export const BETS = {
  year: { pays: 35 },
  red: { pays: 1 },
  black: { pays: 1 },
  past: { pays: 1 },
  future: { pays: 1 },
  room: { pays: 3 },
};

export function decadeOfYear(y) {
  return decades.find(d => {
    const [a, b] = d.id.split('-').map(Number);
    return y >= a && y <= b;
  });
}

/** All museum chapters as quiz questions. */
export const QUESTIONS = decades.flatMap(d =>
  d.events.map((e, i) => ({ key: `${d.id}:${i}`, decade: d, index: i, year: parseInt(e.year, 10), speculative: d.future })),
);

/**
 * Nova's knowledge model: probability that the visitor knows this event's year.
 * Prior from exposure (did they visit the chapter?) + Beta posterior from past answers.
 */
export function knowledge(q, state) {
  const seen = Boolean(state.seenChapters[q.key]);
  const m = state.mastery[q.key] || { right: 0, wrong: 0 };
  const prior = seen ? 0.45 : 1 / 41;
  const n = m.right + m.wrong;
  const posterior = (m.right + prior * 2) / (n + 2);
  return Math.min(0.95, Math.max(1 / 41, posterior));
}

/**
 * Adaptive question choice: favour chapters the visitor has seen but not mastered
 * (spaced-repetition style), sometimes tease an unseen one to drive exploration.
 */
export function pickQuestion(state, avoidKey) {
  const pool = QUESTIONS.filter(q => q.key !== avoidKey);
  const weights = pool.map(q => {
    const seen = Boolean(state.seenChapters[q.key]);
    const k = knowledge(q, state);
    return seen ? 0.25 + (1 - k) * 1.5 : 0.45;
  });
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r <= 0) return pool[i];
  }
  return pool[0];
}

/** Kelly criterion: optimal fraction of bankroll for a bet with win prob p paying b:1. */
export function kelly(p, b) {
  return Math.max(0, (b * p - (1 - p)) / b);
}

/** Resolve the spin. With 1/41 odds the present (green 2026) wins: “la partage”. */
export function spin(q) {
  const presentWins = Math.random() < 1 / 41;
  return presentWins ? ZERO : q.year;
}

export function payout(bets, result) {
  let total = 0;
  const color = yearColor(result);
  const d = decadeOfYear(result);
  for (const b of bets) {
    let win = false;
    if (b.type === 'year') win = b.value === result;
    else if (result === ZERO) win = false;
    else if (b.type === 'red' || b.type === 'black') win = b.type === color;
    else if (b.type === 'past') win = result < ZERO;
    else if (b.type === 'future') win = result > ZERO;
    else if (b.type === 'room') win = d?.id === b.value;
    if (win) total += b.amount * (BETS[b.type].pays + 1);
    else if (result === ZERO && b.type !== 'year') total += Math.floor(b.amount / 2); // la partage
  }
  return total;
}
