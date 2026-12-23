// The side games: a quick gamble on your way out, if you want one. Real rules, real odds, no drawing.
//
// The house wins these over time, so they can't be the way up. The career's rules for them:
//   - One visit after each night of poker, a few hands at most. Not if you were caught cheating.
//   - Each bet has a small limit, and no bet can touch the money for tomorrow's seat at the staff game.
//   - Rooms open for what you earn at poker. Money you're up from side games doesn't count toward them.
import { randomFrom } from './rules.js';
import { ROOMS } from './career.js';
import { blackjack } from './blackjack.js';

// Which game each room has. A room that isn't here has none.
export const GAMES = { floor: 'blackjack', limit: 'baccarat' };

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
  const { side } = career; if (!side || !GAMES[side.room] || career.sitting || side.play || side.hands >= VISIT.hands) return null;
  const room = ROOMS.find(r => r.id === side.room), max = Math.floor(Math.min(room.buyIn * VISIT.limit, spare(career)) / VISIT.step) * VISIT.step;
  return max > 0 ? { game: GAMES[side.room], min: VISIT.step, max, left: VISIT.hands - side.hands } : null;
}
// Go home: no more tonight.
export const leave = career => { career.side = null; };
const spare = career => career.bank - ROOMS[0].buyIn;
// Each hand has its own shuffle, so loading the page again never deals the same one twice.
const cards = (career, n) => shoe(randomFrom(career.seed ^ Math.imul(n, 0x9E3779B1)));
// The money moves right away, so closing the page can't take a bet back.
function open(career, game, amount) {
  const can = visit(career);
  if (can?.game !== game || !(amount >= can.min && amount <= can.max) || amount % VISIT.step) throw new Error(`can't bet ${amount} at ${game}`);
  career.side.hands++; return ++career.dealt;
}

// Baccarat: one bet and it's all over.
export function bet(career, on, amount) {
  if (!Object.hasOwn(PAYS, on)) throw new Error(`can't bet on ${on}`);
  const hand = baccarat(cards(career, open(career, 'baccarat', amount))), won = Math.round(amount * paid(on, hand.winner));
  career.lucky(won); return { ...hand, on, amount, won };
}

// Blackjack: deal, then a move at a time until `over`. A hand you leave half played is still there when you come back.
export function deal(career, amount) {
  const n = open(career, 'blackjack', amount); career.lucky(-amount); career.side.play = { n, amount, moves: [] };
  return hand(career);
}
export function move(career, what) {
  const { play } = career.side, now = hand(career); if (!now?.can[what]) throw new Error(`can't ${what} now`);
  if (what === 'double' || what === 'split') career.lucky(-play.amount); // a second bet, the same size
  play.moves.push(what); return hand(career);
}
// The hand in front of you, or null. Pays it out when it ends. While it's going, the dealer's second card stays secret.
export function hand(career) {
  const play = career.side?.play; if (!play) return null;
  const g = blackjack(cards(career, play.n), play.moves), { amount } = play;
  if (!g.over) { g.dealer = g.dealer.slice(0, 1); if (spare(career) < amount) g.can.double = g.can.split = false; return { ...g, amount }; }
  career.side.play = null; career.lucky(amount * g.back);
  return { ...g, amount, won: amount * (g.back - g.bets) };
}
