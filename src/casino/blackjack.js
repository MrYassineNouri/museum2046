import { QUESTIONS } from './roulette';

export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const SUITS = ['♠', '♥', '♦', '♣'];
export const isRed = s => s === '♥' || s === '♦';
export const cardValue = r => (r === 'A' ? 11 : ['J', 'Q', 'K'].includes(r) ? 10 : Number(r));
const vIndex = r => (r === 'A' ? 1 : Math.min(10, cardValue(r))); // 1..10

export function newShoe(decks = 2) {
  const cards = [];
  let id = 0;
  for (let d = 0; d < decks; d++)
    for (const s of SUITS)
      for (const r of RANKS) {
        // every card is also a piece of the collection
        const q = QUESTIONS[(id * 7 + RANKS.indexOf(r)) % QUESTIONS.length];
        cards.push({ id: id++, r, s, art: q.key });
      }
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export function handValue(cards) {
  let total = 0, aces = 0;
  for (const c of cards) {
    total += cardValue(c.r);
    if (c.r === 'A') aces++;
  }
  while (total > 21 && aces) { total -= 10; aces--; }
  return { total, soft: aces > 0 };
}
export const isBlackjack = cards => cards.length === 2 && handValue(cards).total === 21;

/** Hi-Lo running count for the cards that have left the shoe. */
export function hiLo(cards) {
  return cards.reduce((n, c) => n + (vIndex(c.r) >= 2 && vIndex(c.r) <= 6 ? 1 : vIndex(c.r) === 10 || vIndex(c.r) === 1 ? -1 : 0), 0);
}

/** Probability of each value 1..10 among the cards still unseen. */
export function composition(shoe) {
  const counts = new Array(11).fill(0);
  shoe.forEach(c => counts[vIndex(c.r)]++);
  const n = shoe.length || 1;
  return counts.map(c => c / n);
}

/** Dealer final-total distribution (stands on all 17) from a given start, infinite-deck from composition p. */
export function dealerDist(upRank, p) {
  const memo = new Map();
  const rec = (total, soft) => {
    const key = total * 2 + (soft ? 1 : 0);
    if (memo.has(key)) return memo.get(key);
    const out = { 17: 0, 18: 0, 19: 0, 20: 0, 21: 0, bust: 0 };
    if (total > 21) { out.bust = 1; memo.set(key, out); return out; }
    if (total >= 17) { out[total] = 1; memo.set(key, out); return out; }
    for (let v = 1; v <= 10; v++) {
      if (!p[v]) continue;
      const n = nextTotal(total, soft, v);
      const sub = rec(n.t, n.s);
      for (const k in out) out[k] += p[v] * sub[k];
    }
    memo.set(key, out);
    return out;
  };
  const v = vIndex(upRank);
  return rec(v === 1 ? 11 : v, v === 1);
}

function evStand(total, dd) {
  if (total > 21) return -1;
  let ev = dd.bust;
  for (const k of [17, 18, 19, 20, 21]) ev += total > k ? dd[k] : total < k ? -dd[k] : 0;
  return ev;
}

/**
 * Nova's advisor: exact-ish expected values (infinite deck from the live composition)
 * for stand / hit / double, plus bust odds and the Hi-Lo true count.
 */
export function advise(player, dealerUp, shoe, seenCards, canDouble) {
  const p = composition(shoe);
  const dd = dealerDist(dealerUp.r, p);
  const memo = new Map();
  const hitEV = (total, soft) => {
    const key = total * 2 + (soft ? 1 : 0);
    if (memo.has(key)) return memo.get(key);
    let ev = 0;
    for (let v = 1; v <= 10; v++) {
      if (!p[v]) continue;
      const n = nextTotal(total, soft, v);
      ev += p[v] * (n.t > 21 ? -1 : Math.max(evStand(n.t, dd), hitEV(n.t, n.s)));
    }
    memo.set(key, ev);
    return ev;
  };
  const { total, soft } = handValue(player);
  const stand = evStand(total, dd);
  const hit = hitEV(total, soft);
  let dbl = -Infinity;
  if (canDouble) {
    dbl = 0;
    for (let v = 1; v <= 10; v++) {
      if (!p[v]) continue;
      const n = nextTotal(total, soft, v);
      dbl += p[v] * 2 * (n.t > 21 ? -1 : evStand(n.t, dd));
    }
  }
  let bust = 0;
  for (let v = 1; v <= 10; v++) if (p[v] && nextTotal(total, soft, v).t > 21) bust += p[v];
  const decksLeft = Math.max(0.25, shoe.length / 52);
  const trueCount = hiLo(seenCards) / decksLeft;
  const options = [{ a: 'stand', ev: stand }, { a: 'hit', ev: hit }];
  if (canDouble) options.push({ a: 'double', ev: dbl });
  options.sort((x, y) => y.ev - x.ev);
  return { best: options[0].a, stand, hit, double: dbl, bust, dealerBust: dd.bust, dealer: dd, trueCount, margin: options[0].ev - (options[1]?.ev ?? 0) };
}

function nextTotal(total, soft, v) {
  let t = total + (v === 1 ? 11 : v);
  let s = soft;
  if (v === 1) s = true;
  if (t > 21 && v === 1) { t -= 10; s = soft; }
  if (t > 21 && s) { t -= 10; s = false; }
  return { t, s };
}

/** Bet suggestion from the true count (simple bet spread). */
export function countAdvice(trueCount) {
  if (trueCount >= 2) return 'raise';
  if (trueCount <= -1) return 'lower';
  return 'neutral';
}
