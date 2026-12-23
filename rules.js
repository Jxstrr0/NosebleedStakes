// The poker rules: cards, betting and showdown, one on one. No drawing, no opinions.
//
// Cards are numbers 0 to 51. Rank is card >> 2 (0 is a two, 12 is an ace), suit is card & 3.
// Chips are whole numbers. Seats are 0 (you) and 1 (them).

export const RANKS = '23456789TJQKA';
export const SUITS = 'cdhs';
export const cardName = c => RANKS[c >> 2] + SUITS[c & 3];
export const card = name => RANKS.indexOf(name[0]) * 4 + SUITS.indexOf(name[1]);

// The house rules. The limit is the most anyone can put in one hand (20 big blinds).
export const HOUSE = { small: 1, big: 2, ante: 1, limit: 40 };

// ---------- chance ----------

// A repeatable stream of random numbers, so any night can be replayed from its seed.
export function randomFrom(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A fair shuffle (Fisher-Yates).
export function shuffled(random) {
  const deck = Array.from({ length: 52 }, (_, i) => i);
  for (let i = 51; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// ---------- which hand wins ----------

export const HANDS = ['high card', 'a pair', 'two pair', 'three of a kind', 'a straight', 'a flush', 'a full house', 'four of a kind', 'a straight flush'];
const STEP = 1e6; // room for the tie-breakers under each kind of hand

// Top rank of the best straight in a set of ranks (bit r set = rank r is there), or 0.
// The ace also counts low, so A-2-3-4-5 is a straight with a five on top.
function straightTop(ranks) {
  for (let top = 12; top >= 4; top--) if (((ranks >> (top - 4)) & 31) === 31) return top;
  return (ranks & 0b1000000001111) === 0b1000000001111 ? 3 : 0;
}

// The best n ranks, packed into one number so they compare in order.
function highest(ranks, n) {
  let v = 0;
  for (let r = 12; r >= 0 && n; r--) if ((ranks >> r) & 1) { v = v * 13 + r; n--; }
  return v;
}

const count = new Int8Array(13), bySuit = new Int32Array(4), suitCount = new Int8Array(4);

// Scores the best five cards out of 5, 6 or 7. A higher number wins, equal numbers split.
export function score(cards) {
  count.fill(0); bySuit.fill(0); suitCount.fill(0);
  let all = 0;
  for (let i = 0; i < cards.length; i++) {
    const r = cards[i] >> 2, s = cards[i] & 3;
    count[r]++; suitCount[s]++; bySuit[s] |= 1 << r; all |= 1 << r;
  }
  let flush = -1;
  for (let s = 0; s < 4; s++) if (suitCount[s] >= 5) flush = s;
  if (flush >= 0) { const t = straightTop(bySuit[flush]); if (t) return 8 * STEP + t; }

  let four = -1, three = -1, three2 = -1, pair = -1, pair2 = -1;
  for (let r = 12; r >= 0; r--) {
    if (count[r] === 4) { if (four < 0) four = r; }
    else if (count[r] === 3) { if (three < 0) three = r; else if (three2 < 0) three2 = r; }
    else if (count[r] === 2) { if (pair < 0) pair = r; else if (pair2 < 0) pair2 = r; }
  }
  if (four >= 0) return 7 * STEP + four * 13 + highest(all & ~(1 << four), 1);
  if (three >= 0 && (three2 >= 0 || pair >= 0)) return 6 * STEP + three * 13 + Math.max(three2, pair);
  if (flush >= 0) return 5 * STEP + highest(bySuit[flush], 5);
  const t = straightTop(all);
  if (t) return 4 * STEP + t;
  if (three >= 0) return 3 * STEP + three * 169 + highest(all & ~(1 << three), 2);
  if (pair2 >= 0) return 2 * STEP + (pair * 13 + pair2) * 13 + highest(all & ~(1 << pair) & ~(1 << pair2), 1);
  if (pair >= 0) return STEP + pair * 2197 + highest(all & ~(1 << pair), 3);
  return highest(all, 5);
}

export const handKind = s => Math.floor(s / STEP);
export const handName = s => HANDS[handKind(s)];

// ---------- a hand of poker ----------

// Starts a hand. `stacks` is what each seat has, `dealer` is 0 or 1, `deck` is shuffled.
export function deal({ stacks, dealer, deck, house = HOUSE }) {
  const g = {
    house, dealer, deck,
    stacks: [...stacks],
    cards: [[deck[0], deck[2]], [deck[1], deck[3]]],
    board: [],
    next: 4,                 // next card in the deck
    put: [0, 0],             // chips put in this hand, antes included
    // Nobody can put in more than the other can match, or more than the house limit.
    most: Math.min(stacks[0], stacks[1], house.limit),
    street: 0,               // 0 before the flop, 1 flop, 2 turn, 3 river
    raises: 0,               // bets and raises this street
    lastBettor: -1,          // who bet or raised last this street
    step: house.big,         // the smallest raise allowed right now
    acted: [false, false],
    turn: dealer,            // one on one, the dealer goes first before the flop
    over: false, result: null,
    log: [],
  };
  if (g.most < 1) throw new Error('both players need chips');
  const small = dealer, big = 1 - dealer;
  pay(g, small, house.ante); pay(g, big, house.ante);
  pay(g, small, house.small); pay(g, big, house.big);
  settle(g);
  return g;
}

function pay(g, seat, chips) {
  const n = Math.min(chips, g.most - g.put[seat]);
  g.put[seat] += n; g.stacks[seat] -= n;
  return n;
}

export const pot = g => g.put[0] + g.put[1];
export const toCall = (g, seat = g.turn) => Math.max(0, g.put[1 - seat] - g.put[seat]);

// What the player whose turn it is may do. Raise sizes are "raise to": the total
// that seat will have in the pot for the whole hand.
export function choices(g) {
  if (g.over) return null;
  const me = g.turn, owe = toCall(g), top = g.put[1 - me];
  const room = g.most > top;
  return {
    fold: owe > 0,
    check: owe === 0,
    call: owe,
    raise: room ? { min: Math.min(top + g.step, g.most), max: g.most } : null,
  };
}

// Plays one move: { type: 'fold' | 'check' | 'call' | 'raise', to }. Throws if it isn't allowed.
export function play(g, move) {
  const can = choices(g);
  if (!can) throw new Error('the hand is over');
  const me = g.turn;
  if (move.type === 'fold') {
    if (!can.fold) throw new Error('nothing to fold to');
    g.log.push({ seat: me, type: 'fold', street: g.street });
    return finish(g, 1 - me);
  }
  if (move.type === 'check') {
    if (!can.check) throw new Error('there is a bet to call');
    g.log.push({ seat: me, type: 'check', street: g.street });
  } else if (move.type === 'call') {
    if (!can.call) throw new Error('nothing to call');
    g.log.push({ seat: me, type: 'call', street: g.street, chips: pay(g, me, can.call) });
  } else if (move.type === 'raise') {
    if (!can.raise) throw new Error('no room to raise');
    if (!Number.isInteger(move.to) || move.to < can.raise.min || move.to > can.raise.max) throw new Error(`raise to ${move.to} is outside ${can.raise.min} to ${can.raise.max}`);
    const by = move.to - g.put[1 - me];
    // An all-in can be smaller than a full raise. It doesn't make the next raise smaller.
    g.step = Math.max(g.step, by);
    g.log.push({ seat: me, type: can.call || g.street === 0 ? 'raise' : 'bet', street: g.street, chips: pay(g, me, move.to - g.put[me]), to: move.to });
    g.raises++; g.lastBettor = me;
    g.acted[1 - me] = false;
  } else throw new Error(`unknown move ${move.type}`);
  g.acted[me] = true;
  g.turn = 1 - me;
  settle(g);
  return g;
}

// Moves the hand along when the betting on a street is done.
function settle(g) {
  while (!g.over) {
    const level = g.put[0] === g.put[1];
    const full = g.put[0] >= g.most || g.put[1] >= g.most; // someone can't put in any more
    // A turn is still needed if there's a bet to answer...
    if (!level && toCall(g, g.turn) > 0) return;
    // ...or, with room left to bet, if someone hasn't spoken this street.
    if (!full && !(g.acted[0] && g.acted[1])) return;
    if (g.street === 3) return finish(g, -1);
    g.street++;
    for (let i = g.street === 1 ? 3 : 1; i; i--) g.board.push(g.deck[g.next++]);
    if (g.turnedUp === undefined && full) g.turnedUp = g.street - 1; // cards go face up here, no more betting
    g.acted = [false, false]; g.raises = 0; g.lastBettor = -1; g.step = g.house.big;
    g.turn = 1 - g.dealer; // after the flop the dealer goes last
  }
  return g;
}

// Pays out. `winner` is the seat left after a fold, or -1 to compare hands.
function finish(g, winner) {
  // A bet nobody matched goes back first, so the pot shown is the pot won.
  const extra = g.put[0] - g.put[1], big = extra > 0 ? 0 : 1, back = Math.abs(extra);
  if (back) { g.put[big] -= back; g.stacks[big] += back; }
  const total = pot(g), shown = winner < 0;
  let scores = null;
  if (shown) {
    scores = g.cards.map(h => score([...h, ...g.board]));
    winner = scores[0] > scores[1] ? 0 : scores[1] > scores[0] ? 1 : -1;
  }
  // Both sides matched, so the pot is always even and splits cleanly.
  if (winner < 0) { g.stacks[0] += total / 2; g.stacks[1] += total / 2; }
  else g.stacks[winner] += total;
  g.over = true;
  g.result = { winner, pot: total, returned: back ? { seat: big, chips: back } : null, shown, scores };
  return g;
}

// ---------- what one player is allowed to know ----------

// Everything a seat can honestly see. Computer players get this and nothing else, so
// they can't cheat even by accident: no deck, and never the other player's cards.
export function viewFor(g, seat) {
  return {
    seat, cards: [...g.cards[seat]], board: [...g.board], street: g.street,
    dealer: g.dealer === seat, big: g.house.big,
    pot: pot(g), toCall: toCall(g, seat), put: g.put[seat], theirPut: g.put[1 - seat],
    raises: g.raises, facingBet: g.lastBettor === 1 - seat,
    most: g.most, can: g.turn === seat ? choices(g) : null,
    log: g.log.map(m => ({ ...m })),
  };
}

// ---------- the odds ----------

const seven = new Int8Array(7), other = new Int8Array(7);

// Chance of winning (a split counts as half) against cards we know nothing about.
export function chance(cards, board, random, tries = 100) {
  const used = new Uint8Array(52);
  let won = 0;
  const draw = () => { let c; do c = Math.floor(random() * 52); while (used[c]); used[c] = 1; return c; };
  for (let k = 0; k < tries; k++) {
    used.fill(0);
    for (const c of cards) used[c] = 1;
    for (const c of board) used[c] = 1;
    for (let i = 0; i < 5; i++) seven[i] = other[i] = i < board.length ? board[i] : draw();
    seven[5] = cards[0]; seven[6] = cards[1]; other[5] = draw(); other[6] = draw();
    const a = score(seven), b = score(other);
    won += a > b ? 1 : a === b ? .5 : 0;
  }
  return won / tries;
}

// The real odds once both hands are known, counting every card that could still come.
// Used only after the hand is over, to tell the player how good their bet was.
export function trueOdds(mine, theirs, board) {
  const left = [];
  for (let c = 0; c < 52; c++) if (!mine.includes(c) && !theirs.includes(c) && !board.includes(c)) left.push(c);
  let won = 0, n = 0;
  const go = (from, b) => {
    if (b.length === 5) {
      const x = score([...mine, ...b]), y = score([...theirs, ...b]);
      won += x > y ? 1 : x === y ? .5 : 0; n++;
      return;
    }
    for (let i = from; i < left.length; i++) go(i + 1, [...b, left[i]]);
  };
  if (board.length >= 3) go(0, [...board]);
  else { // too many boards to count before the flop, so take a big sample
    const random = randomFrom(mine[0] * 52 + theirs[0] + 1);
    for (let k = 0; k < 20000; k++) {
      const b = [...board];
      while (b.length < 5) { const c = left[Math.floor(random() * left.length)]; if (!b.includes(c)) b.push(c); }
      const x = score([...mine, ...b]), y = score([...theirs, ...b]);
      won += x > y ? 1 : x === y ? .5 : 0; n++;
    }
  }
  return won / n;
}
