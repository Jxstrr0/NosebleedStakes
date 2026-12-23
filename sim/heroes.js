// Pretend players who sit in your seat, to test the game. None of this ships in the game.
import { score, chance } from '../rules.js';
import { bet } from '../players.js';

// How good two cards are before the flop, roughly 0 to 20 (Chen's rule of thumb).
function chen([a, b]) {
  const hi = Math.max(a >> 2, b >> 2), lo = Math.min(a >> 2, b >> 2), pts = r => r === 12 ? 10 : r === 11 ? 8 : r === 10 ? 7 : r === 9 ? 6 : (r + 2) / 2;
  if (hi === lo) return Math.max(5, pts(hi) * 2);
  const gap = hi - lo - 1;
  return pts(hi) + ((a & 3) === (b & 3) ? 2 : 0) - [0, 1, 2, 4][Math.min(gap, 3)] - (gap > 3 ? 1 : 0) + (gap < 2 && hi < 10 ? 1 : 0);
}

// My chances if they have a good hand, and if they have nothing. Deals them hands, sorts by how
// good each is right now, and plays the top and bottom groups to the end.
const used = new Uint8Array(52), mine7 = [0, 0, 0, 0, 0, 0, 0], their7 = [0, 0, 0, 0, 0, 0, 0];
function twoWays(cards, board, random, n = 50) {
  used.fill(0); for (const c of cards) used[c] = 1; for (const c of board) used[c] = 1;
  const draw = () => { let c; do c = Math.floor(random() * 52); while (used[c]); used[c] = 1; return c; };
  const hands = [];
  for (let i = 0; i < n; i++) { const h = [draw(), draw()]; used[h[0]] = used[h[1]] = 0; hands.push({ h, v: board.length ? score([...h, ...board]) : chen(h) }); }
  hands.sort((a, b) => b.v - a.v);
  mine7[5] = cards[0]; mine7[6] = cards[1];
  const share = (from, to) => {
    let w = 0;
    for (let i = from; i < to; i++) for (let k = 0; k < 2; k++) {
      const h = hands[i].h; used[h[0]] = used[h[1]] = 1; their7[5] = h[0]; their7[6] = h[1];
      for (let j = 0; j < 5; j++) mine7[j] = their7[j] = j < board.length ? board[j] : draw();
      const x = score(mine7), y = score(their7); w += x > y ? 1 : x === y ? .5 : 0;
      for (let j = board.length; j < 5; j++) used[mine7[j]] = 0;
      used[h[0]] = used[h[1]] = 0;
    }
    return w / ((to - from) * 2);
  };
  return { strong: share(0, Math.round(n * .22)), nothing: share(Math.round(n * .52), n) };
}

// Plays good cards and the pot odds, and never looks up. Three amounts of patience.
const cards = (raiseAt, callExtra) => ({ view, random }) => {
  const e = chance(view.cards, view.board, random, 70) - .05 * view.raises, odds = view.toCall / (view.pot + view.toCall);
  if (e > raiseAt && view.can.raise && view.raises < 3) return bet(view, .75, random);
  if (view.can.check) return { type: 'check' };
  return e > odds + callExtra ? { type: 'call' } : { type: 'fold' };
};

// Knows each person's habits. `faces`: also reads the face. The belief starts from how often this
// person's bets are bluffs (or checks are weak), and the face moves it.
const thinker = faces => ({ view, random, face, knows, rates, memory }) => {
  const w = twoWays(view.cards, view.board, random), odds = view.toCall / (view.pot + view.toCall);
  if (view.facingBet) {
    let bluff = rates.bluff;
    if (faces && face) bluff = shift(bluff, knows('bluff', face), knows('strong', face));
    const e = bluff * w.nothing + (1 - bluff) * w.strong;
    if (e > .72 && view.can.raise && view.raises < 3) return bet(view, .9, random);
    if (bluff > .8 && w.nothing < .75 && view.can.raise && view.raises < 2 && random() < .6) return bet(view, .7, random); // they have nothing, so take it
    return e > odds + .02 ? { type: 'call' } : { type: 'fold' };
  }
  const e = chance(view.cards, view.board, random, 70);
  if (!view.can.check) { // the dealer, before the flop
    if (e > .6 && view.can.raise) return bet(view, .8, random);
    return e > .38 ? { type: 'call' } : { type: 'fold' };
  }
  let weak = view.street && view.theyChecked ? rates.weak : .4, trap = view.theyChecked ? rates.trap : .2;
  if (faces && face) {
    const a = weak * knows('weak', face), b = trap * knows('strong', face), c = Math.max(0, 1 - weak - trap) * knows('medium', face), t = a + b + c || 1;
    weak = a / t; trap = b / t;
  }
  if (e > .7 && view.can.raise) return bet(view, .75, random);
  // Take the pot from someone who's ready to let go, as long as they still believe your bets.
  if (view.street && view.can.raise && trap < .3 && weak > (memory.heat < .4 ? .5 : .65)) return bet(view, .6, random);
  return { type: 'check' };
};
const shift = (p, a, b) => p * a / (p * a + (1 - p) * b || 1);

export const HEROES = {
  'good cards':   cards(.75, .03),
  '  loose':      cards(.65, -.03),
  '  patient':    cards(.80, .10),
  '  calls down': cards(.72, -.12),
  'habits':       thinker(false),
  'reads faces':  thinker(true),
  'learns faces': thinker(true),
  'misses fakes': thinker(true),
  'all in':       ({ view }) => view.can.raise ? { type: 'raise', to: view.can.raise.max } : { type: view.can.check ? 'check' : 'call' },
  'calls all':    ({ view }) => ({ type: view.can.check ? 'check' : 'call' }),
};
