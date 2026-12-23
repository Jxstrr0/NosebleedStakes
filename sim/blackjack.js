// A pretend blackjack player who knows the usual best move for every hand, to check what the house really keeps.
//   node sim/blackjack.js 3000000
import { fileURLToPath } from 'node:url';
import { randomFrom } from '../rules.js';
import { blackjack, count } from '../blackjack.js';
import { shoe } from '../side.js';

const between = (x, a, b) => x >= a && x <= b;
// Basic strategy for many decks, when the dealer stands on every 17 and you can double after a split.
export function best({ hands, turn, dealer, can }) {
  const { cards } = hands[turn], { total, soft } = count(cards), d = count([dealer[0]]).total, one = count([cards[0]]).total;
  if (can.split && (one === 11 || one === 8 || one === 9 && d !== 7 && d < 10 || one === 7 && d < 8 || one === 6 && d < 7 || one === 4 && between(d, 5, 6) || one < 4 && d < 8)) return 'split';
  if (soft) {
    if (can.double && (total >= 17 && total <= 18 && between(d, 3, 6) || between(total, 15, 16) && between(d, 4, 6) || between(total, 13, 14) && between(d, 5, 6))) return 'double';
    return total > 18 || total === 18 && d < 9 ? 'stand' : 'hit';
  }
  if (can.double && (total === 11 && d < 11 || total === 10 && d < 10 || total === 9 && between(d, 3, 6))) return 'double';
  return total > 16 || total > 12 && d < 7 || total === 12 && between(d, 4, 6) ? 'stand' : 'hit';
}
// Plays n hands. Returns what the house keeps of each first bet, and how often a few things happen.
export function trial(n, seed = 1) {
  const random = randomFrom(seed); let lost = 0, square = 0, naturals = 0;
  for (let i = 0; i < n; i++) {
    const cards = [], from = shoe(random), moves = []; let g;
    const again = () => { let k = 0; return blackjack(() => cards[k++] ??= from(), moves); }; // the same cards, one more move
    for (g = again(); !g.over; g = again()) moves.push(best(g));
    const x = g.bets - g.back; lost += x; square += x * x; naturals += g.back === 2.5;
  }
  return { edge: lost / n, give: 1.96 * Math.sqrt(square / n / n), naturals: naturals / n };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const n = +process.argv[2] || 1e6, r = trial(n), pc = x => (x * 100).toFixed(2) + '%';
  console.log(`${n} hands, played well. The house keeps ${pc(r.edge)} of each bet, give or take ${pc(r.give)}. You get blackjack and win ${pc(r.naturals)} of the time.`);
}
