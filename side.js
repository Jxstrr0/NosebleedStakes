// The side games: a quick gamble on your way out, if you want one. Real rules, real odds, no drawing.
//
// The house wins these over time, so they can't be the way up. The career's rules for them:
//   - One visit after each night of poker, a few hands at most. Not if you were caught cheating.
//   - Each bet has a small limit, and it can't touch the money for tomorrow's seat at the staff game.
//   - Rooms open for what you earn at poker. Money you're up from side games doesn't count toward them.
import { randomFrom } from './rules.js';
import { ROOMS } from './career.js';

// ---------- baccarat ----------
// Bet on the player, the banker or a tie, then watch. Nearest to nine wins. Nobody makes a choice after that.
export const points = c => { const r = c >> 2; return r === 12 ? 1 : r < 8 ? r + 2 : 0; }; // aces are one, tens and faces nothing
const total = cards => cards.reduce((a, c) => a + points(c), 0) % 10;
// Whether the banker takes a third card. `third` is what the player drew, in points.
const bankerDraws = (bank, third) => bank < 3 || bank === 3 && third !== 8 || bank === 4 && third > 1 && third < 8 || bank === 5 && third > 3 && third < 8 || bank === 6 && third > 5 && third < 8;

// `next` hands out the cards, in the order they come out of the shoe.
export function baccarat(next) {
  const player = [next()], banker = [next()]; player.push(next()); banker.push(next());
  if (total(player) < 8 && total(banker) < 8) { // an eight or nine ends it there
    if (total(player) < 6) { player.push(next()); if (bankerDraws(total(banker), points(player[2]))) banker.push(next()); }
    else if (total(banker) < 6) banker.push(next());
  }
  const p = total(player), b = total(banker);
  return { player, banker, totals: { player: p, banker: b }, winner: p > b ? 'player' : b > p ? 'banker' : 'tie' };
}
// What a bet pays on top of getting it back. The house keeps 5% of a winning banker bet, and a tie returns the other two.
export const PAYS = { player: 1, banker: .95, tie: 8 };
export const paid = (on, winner) => on === winner ? PAYS[on] : winner === 'tie' ? 0 : -1;

// Eight fresh decks every hand, so there's nothing to count.
export function shoe(random, decks = 8) {
  const out = new Set();
  return () => { let k; do k = Math.floor(random() * decks * 52); while (out.has(k)); out.add(k); return k % 52; };
}

// ---------- the visit ----------
export const VISIT = { hands: 3, limit: .2, step: 20 }; // limit: a share of the room's buy-in. Bets go up by 20, so the 5% is always whole dollars

// What you could bet right now, or null if there's no visit to be had.
export function visit(career) {
  const { side } = career; if (!side || career.sitting || side.hands >= VISIT.hands) return null;
  const room = ROOMS.find(r => r.id === side.room), most = Math.min(room.buyIn * VISIT.limit, career.bank - ROOMS[0].buyIn);
  const max = Math.floor(most / VISIT.step) * VISIT.step;
  return max > 0 ? { min: VISIT.step, max, left: VISIT.hands - side.hands } : null;
}
// Bet and deal. The money moves right away, so closing the page can't take a bet back.
export function bet(career, on, amount) {
  const can = visit(career);
  if (!can || !Object.hasOwn(PAYS, on) || !(amount >= can.min && amount <= can.max) || amount % VISIT.step) throw new Error(`can't bet ${amount} on ${on}`);
  // Each hand has its own shuffle, so loading the page again never deals the same one twice.
  const hand = baccarat(shoe(randomFrom(career.seed ^ Math.imul(++career.dealt, 0x9E3779B1)))), won = Math.round(amount * paid(on, hand.winner));
  career.side.hands++; career.lucky(won);
  return { ...hand, on, amount, won };
}
