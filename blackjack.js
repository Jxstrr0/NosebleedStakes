// Blackjack: the rules only, no money and no drawing. Get nearer to 21 than the dealer without going over.
//
// House rules, the fair kind: eight decks, the dealer stands on every 17 and checks for blackjack before you
// play, blackjack pays 3 to 2, double on any two cards, split a pair once. Split aces get one card each.
//
// A hand is its cards, in the order they come out of the shoe, and your moves. The same ones always give the
// same hand, so a half-played one can be saved as just its moves.
const value = c => { const r = c >> 2; return r === 12 ? 11 : r > 7 ? 10 : r + 2; };
// Your total, and whether an ace is still counting as eleven.
export function count(cards) {
  let sum = 0, aces = 0; for (const c of cards) { sum += value(c); if (value(c) === 11) aces++; }
  while (sum > 21 && aces) { sum -= 10; aces--; }
  return { total: sum, soft: aces > 0 };
}
const natural = cards => cards.length === 2 && count(cards).total === 21;

// `next` hands out the cards. Returns the hand so far, what you can do next, and how it came out once it's over.
export function blackjack(next, moves = []) {
  const first = [next()], dealer = [next()]; first.push(next()); dealer.push(next());
  const g = { hands: [{ cards: first, bets: 1, done: false }], dealer, turn: 0, over: natural(first) || natural(dealer), can: null, back: null };
  const settle = () => { const at = g.hands.findIndex(h => !h.done); g.turn = at < 0 ? g.turn : at; if (at < 0) g.over = true; };
  const options = () => { const h = g.hands[g.turn], two = h.cards.length === 2; return { hit: true, stand: true, double: two, split: two && g.hands.length === 1 && value(h.cards[0]) === value(h.cards[1]) }; };
  for (const move of moves) {
    if (g.over || !Object.hasOwn(options(), move) || !options()[move]) throw new Error(`can't ${move} now`);
    const h = g.hands[g.turn];
    if (move === 'split') {
      const aces = value(h.cards[0]) === 11;
      g.hands = h.cards.map(c => ({ cards: [c], bets: 1, done: aces })); for (const x of g.hands) x.cards.push(next());
      for (const x of g.hands) if (count(x.cards).total === 21) x.done = true;
    } else {
      if (move !== 'stand') h.cards.push(next()); if (move === 'double') h.bets = 2;
      h.done = move !== 'hit' || count(h.cards).total >= 21;
    }
    settle();
  }
  if (!g.over) { g.can = options(); return g; }
  // The dealer only plays on if someone's still in.
  const mine = natural(first) && !moves.length, theirs = natural(dealer), alive = g.hands.some(h => count(h.cards).total <= 21);
  if (alive && !mine && !theirs) while (count(dealer).total < 17) dealer.push(next());
  const d = count(dealer).total;
  // What comes back to you, counted in bets. A lost bet gives 0, a tie gives it back.
  for (const h of g.hands) { const t = count(h.cards).total; h.back = mine ? (theirs ? 1 : 2.5) : theirs || t > 21 ? 0 : d > 21 || t > d ? 2 * h.bets : t === d ? h.bets : 0; }
  g.back = g.hands.reduce((a, h) => a + h.back, 0); g.bets = g.hands.reduce((a, h) => a + h.bets, 0);
  return g;
}
