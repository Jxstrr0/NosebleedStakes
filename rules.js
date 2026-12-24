// The poker rules: cards, betting and showdown, for two players or a full table. No drawing, no opinions.
//
// Cards are numbers 0 to 51. Rank is card >> 2 (0 is a two, 12 is an ace), suit is card & 3.
// Chips are whole numbers. Seat 0 is you. The others go round the table from your left.

export const RANKS = '23456789TJQKA';
export const SUITS = 'cdhs';
export const cardName = c => RANKS[c >> 2] + SUITS[c & 3];
export const card = name => RANKS.indexOf(name[0]) * 4 + SUITS.indexOf(name[1]);

// The house rules. The limit is the most anyone can put in one hand (20 big blinds).
export const HOUSE = { small: 1, big: 2, ante: 1, limit: 40 };

// ---------- chance ----------

// A repeatable stream of random numbers, so any night can be replayed from its seed. `at()` is where it has got to:
// start another stream from that number and it carries on the same (resume.js).
export function randomFrom(seed) {
  let s = seed | 0;
  const next = () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.at = () => s; return next;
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
function findStraight(ranks) {
  for (let top = 12; top >= 4; top--) if (((ranks >> (top - 4)) & 31) === 31) return top;
  return (ranks & 0b1000000001111) === 0b1000000001111 ? 3 : 0;
}

// The best n ranks, packed into one number so they compare in order.
function findHighest(ranks, n) {
  let v = 0;
  for (let r = 12; r >= 0 && n; r--) if ((ranks >> r) & 1) { v = v * 13 + r; n--; }
  return v;
}

// Both are worked out once for every possible set of ranks, because score() runs thousands of times a hand.
const STRAIGHTS = Uint8Array.from({ length: 8192 }, (_, ranks) => findStraight(ranks));
const HIGHEST = [0, 1, 2, 3, 4, 5].map(n => Int32Array.from({ length: 8192 }, (_, ranks) => n ? findHighest(ranks, n) : 0));
const straightTop = ranks => STRAIGHTS[ranks], highest = (ranks, n) => HIGHEST[n][ranks];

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
// The five cards that make the best hand, out of five to seven.
export function bestFive(cards) {
  if (cards.length === 5) return cards; let best = -1, five = [];
  for (let i = 0; i < cards.length; i++) { const f = bestFive(cards.filter((_, k) => k !== i)), s = score(f); if (s > best) { best = s; five = f; } }
  return five;
}

// ---------- a hand of poker ----------

// Starts a hand for two to six seats. `stacks` is what each seat has (0 = an empty chair),
// `dealer` is a seat with chips, `deck` is shuffled.
export function deal({ stacks, dealer, deck, house = HOUSE }) {
  const n = stacks.length, seats = stacks.map((_, i) => i), cap = stacks.map(s => Math.min(s, house.limit));
  const inSeats = seats.map(i => (dealer + 1 + i) % n).filter(i => stacks[i] > 0); // dealt in order, dealer last
  if (inSeats.length < 2) throw new Error('two players need chips');
  if (!(stacks[dealer] > 0)) throw new Error('the dealer needs chips');
  const cards = seats.map(() => []);
  let next = 0;
  for (let k = 0; k < 2; k++) for (const i of seats) if (stacks[i] > 0) cards[i].push(deck[next++]);
  const g = {
    house, dealer, deck, cards, next,
    stacks: [...stacks], cap,
    board: [],
    put: seats.map(() => 0),       // chips put in this hand, antes included
    folded: stacks.map(s => !(s > 0)),
    // The most that can matter: what the second-richest player could put in.
    most: [...cap].sort((x, y) => y - x)[1],
    level: 0,                      // what it costs to stay in, for the whole hand
    street: 0,                     // 0 before the flop, 1 flop, 2 turn, 3 river
    raises: 0,                     // bets and raises this street
    lastBettor: -1,                // who bet or raised last this street
    step: house.big,               // the smallest full raise right now
    spoke: seats.map(() => null),  // the level each seat last answered this street, or null
    turn: -1,
    over: false, result: null,
    log: [],
  };
  const two = inSeats.length === 2;
  g.small = two ? dealer : inSeats[0]; g.bigSeat = two ? inSeats[0] : inSeats[1];
  for (const i of inSeats) pay(g, i, house.ante);
  pay(g, g.small, house.small); pay(g, g.bigSeat, house.big);
  g.level = Math.min(house.ante + house.big, g.most);
  g.turn = g.bigSeat;              // the seat after the big blind goes first
  settle(g);
  return g;
}

function pay(g, seat, chips) {
  const n = Math.max(0, Math.min(chips, g.cap[seat] - g.put[seat]));
  g.put[seat] += n; g.stacks[seat] -= n;
  return n;
}

export const pot = g => g.put.reduce((a, b) => a + b, 0);
export const live = g => g.put.map((_, i) => i).filter(i => !g.folded[i]);
export const toCall = (g, seat = g.turn) => Math.max(0, Math.min(g.level, g.cap[seat]) - g.put[seat]);
const canAct = (g, seat) => !g.folded[seat] && g.put[seat] < g.cap[seat];

// What the player whose turn it is may do. Raise sizes are "raise to": the total
// that seat will have in the pot for the whole hand.
export function choices(g) {
  if (g.over) return null;
  const me = g.turn, owe = toCall(g);
  // No use betting more than anyone left could match.
  const max = Math.min(g.cap[me], Math.max(...live(g).filter(i => i !== me).map(i => g.cap[i])));
  // Someone who already answered may only raise again if there's been a full raise since.
  const open = g.spoke[me] === null || g.level - g.spoke[me] >= g.step;
  return {
    fold: owe > 0,
    check: owe === 0,
    call: owe,
    raise: open && max > g.level ? { min: Math.min(g.level + g.step, max), max } : null,
  };
}

// Plays one move: { type: 'fold' | 'check' | 'call' | 'raise', to }. Throws if it isn't allowed.
export function play(g, move) {
  const can = choices(g);
  if (!can) throw new Error('the hand is over');
  const me = g.turn, note = more => g.log.push({ seat: me, type: move.type, street: g.street, ...more });
  if (move.type === 'fold') {
    if (!can.fold) throw new Error('nothing to fold to');
    note(); g.folded[me] = true;
  } else if (move.type === 'check') {
    if (!can.check) throw new Error('there is a bet to call');
    note();
  } else if (move.type === 'call') {
    if (!can.call) throw new Error('nothing to call');
    note({ chips: pay(g, me, can.call) });
  } else if (move.type === 'raise') {
    if (!can.raise) throw new Error('no room to raise');
    if (!Number.isInteger(move.to) || move.to < can.raise.min || move.to > can.raise.max) throw new Error(`raise to ${move.to} is outside ${can.raise.min} to ${can.raise.max}`);
    // An all-in can be smaller than a full raise. It doesn't make the next raise smaller.
    g.step = Math.max(g.step, move.to - g.level);
    note({ type: g.lastBettor < 0 && g.street > 0 ? 'bet' : 'raise', chips: pay(g, me, move.to - g.put[me]), to: move.to });
    g.level = move.to; g.raises++; g.lastBettor = me;
  } else throw new Error(`unknown move ${move.type}`);
  g.spoke[me] = g.level;
  return settle(g);
}

// Finds who's next, and moves the hand along when the betting on a street is done.
function settle(g) {
  const n = g.put.length;
  for (;;) {
    const left = live(g);
    if (left.length === 1) return finish(g);
    const able = left.filter(i => canAct(g, i));
    for (let k = 1; k <= n; k++) {
      const i = (g.turn + k) % n;
      if (!canAct(g, i)) continue;
      if (toCall(g, i) > 0) { g.turn = i; return g; }                                          // a bet to answer
      if (g.spoke[i] === null && able.length > 1 && g.level < g.most) { g.turn = i; return g; } // hasn't spoken, and betting is still possible
    }
    if (g.street === 3) return finish(g);
    if (g.turnedUp === undefined && (able.length < 2 || g.level >= g.most)) g.turnedUp = g.street; // cards go face up here, no more betting
    g.street++;
    for (let i = g.street === 1 ? 3 : 1; i; i--) g.board.push(g.deck[g.next++]);
    g.spoke.fill(null); g.raises = 0; g.lastBettor = -1; g.step = g.house.big;
    g.turn = g.dealer;             // after the flop the seat after the dealer goes first
  }
}

// Pays out, side pots included.
function finish(g) {
  const left = live(g), shown = left.length > 1, n = g.put.length;
  // Someone nearly out of chips can win when everyone else folds, with less in than the others' antes. What they couldn't match goes back.
  const most = Math.max(...left.map(i => g.put[i])); g.put.forEach((p, i) => { if (g.folded[i] && p > most) { g.put[i] = most; g.stacks[i] += p - most; } });
  // Chips nobody matched go back first, so the pot shown is the pot won.
  const sorted = [...g.put].sort((a, b) => b - a), back = sorted[0] - sorted[1], big = g.put.indexOf(sorted[0]);
  if (back) { g.put[big] -= back; g.stacks[big] += back; }
  const scores = shown ? g.cards.map((h, i) => g.folded[i] ? -1 : score([...h, ...g.board])) : null;
  const won = g.put.map(() => 0), pots = [];
  let below = 0;
  for (const top of [...new Set(left.map(i => g.put[i]))].sort((a, b) => a - b)) {
    // Each layer of the pot goes to the best hand among those who paid into it.
    const chips = g.put.reduce((a, p) => a + Math.min(p, top) - Math.min(p, below), 0), who = left.filter(i => g.put[i] >= top);
    const best = shown ? Math.max(...who.map(i => scores[i])) : 0, take = who.filter(i => !shown || scores[i] === best);
    for (const i of take) won[i] += Math.floor(chips / take.length);
    // A chip that won't split goes to the first winner after the dealer.
    let odd = chips % take.length;
    for (let k = 1; odd; k++) { const i = (g.dealer + k) % n; if (take.includes(i)) { won[i]++; odd--; } }
    if (chips) pots.push({ chips, who, take });
    below = top;
  }
  won.forEach((c, i) => { g.stacks[i] += c; });
  const winners = won.map((c, i) => c ? i : -1).filter(i => i >= 0);
  g.over = true; g.turn = -1;
  g.result = { winner: winners.length === 1 ? winners[0] : -1, winners, won, pots, pot: pot(g), returned: back ? { seat: big, chips: back } : null, shown, scores };
  return g;
}

// ---------- what one player is allowed to know ----------

// Everything a seat can honestly see. Computer players get this and nothing else, so
// they can't cheat even by accident: no deck, and never anyone else's cards.
export function viewFor(g, seat) {
  return {
    seat, cards: [...g.cards[seat]], board: [...g.board], street: g.street,
    dealer: g.dealer === seat, big: g.house.big,
    pot: pot(g), toCall: toCall(g, seat), put: g.put[seat],
    raises: g.raises, facingBet: g.lastBettor >= 0 && g.lastBettor !== seat, bettor: g.lastBettor,
    foes: live(g).filter(i => i !== seat).length,           // people still in, not counting you
    seated: g.cap.filter(c => c > 0).length,                // people dealt in
    in: g.folded.map(f => !f), most: g.most, can: g.turn === seat ? choices(g) : null,
    log: g.log.map(m => ({ ...m })),
  };
}

// ---------- the odds ----------

const seven = new Int8Array(7), other = new Int8Array(7);

// Chance of winning (a split counts as half) against cards we know nothing about.
// `foes` is how many people we'd have to beat.
export function chance(cards, board, random, tries = 100, foes = 1) {
  const used = new Uint8Array(52);
  let won = 0;
  const draw = () => { let c; do c = Math.floor(random() * 52); while (used[c]); used[c] = 1; return c; };
  for (let k = 0; k < tries; k++) {
    used.fill(0);
    for (const c of cards) used[c] = 1;
    for (const c of board) used[c] = 1;
    for (let i = 0; i < 5; i++) seven[i] = other[i] = i < board.length ? board[i] : draw();
    seven[5] = cards[0]; seven[6] = cards[1];
    const a = score(seven);
    let ties = 0, lost = false;
    for (let f = 0; f < foes && !lost; f++) { other[5] = draw(); other[6] = draw(); const b = score(other); if (b > a) lost = true; else if (b === a) ties++; }
    if (!lost) won += 1 / (ties + 1);
  }
  return won / tries;
}

// The real odds once everyone's cards are known, counting every card that could still come.
// Used only after the hand is over, to tell the player how good their bet was.
export function trueOdds(mine, others, board) {
  const hands = typeof others[0] === 'number' ? [others] : others, gone = [...mine, ...hands.flat(), ...board], left = [];
  for (let c = 0; c < 52; c++) if (!gone.includes(c)) left.push(c);
  let won = 0, n = 0;
  const tally = b => {
    const x = score([...mine, ...b]); let ties = 0; n++;
    for (const h of hands) { const y = score([...h, ...b]); if (y > x) return; if (y === x) ties++; }
    won += 1 / (ties + 1);
  };
  const go = (from, b) => { if (b.length === 5) return tally(b); for (let i = from; i < left.length; i++) go(i + 1, [...b, left[i]]); };
  if (board.length >= 3) go(0, [...board]);
  else { // too many boards to count before the flop, so take a big sample
    const random = randomFrom(mine[0] * 52 + hands[0][0] + 1);
    for (let k = 0; k < 20000; k++) { const b = [...board]; while (b.length < 5) { const c = left[Math.floor(random() * left.length)]; if (!b.includes(c)) b.push(c); } tally(b); }
  }
  return won / n;
}
