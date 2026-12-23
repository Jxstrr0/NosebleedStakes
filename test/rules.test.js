import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../rules.js';

const hand = s => s.split(' ').map(R.card);
const beats = (a, b) => assert.ok(R.score(hand(a)) > R.score(hand(b)), `${a} should beat ${b}`);
const ties = (a, b) => assert.equal(R.score(hand(a)), R.score(hand(b)), `${a} should tie ${b}`);

// A deck with the cards we want on top. Dealing order: you, them, you, them, then the board.
function stacked(you, them, board = '') {
  const y = hand(you), t = hand(them), b = board ? hand(board) : [];
  const top = [y[0], t[0], y[1], t[1], ...b];
  return [...top, ...Array.from({ length: 52 }, (_, i) => i).filter(c => !top.includes(c))];
}
const start = (o = {}) => R.deal({ stacks: [120, 120], dealer: 0, deck: stacked('As Ah', 'Kd Kc', '2c 7d 9h Js 3d'), ...o });
const call = { type: 'call' }, check = { type: 'check' }, fold = { type: 'fold' }, raise = to => ({ type: 'raise', to });

test('every five-card hand there is: the counts match the known ones', () => {
  const n = new Array(9).fill(0), h = [0, 0, 0, 0, 0];
  for (h[0] = 0; h[0] < 48; h[0]++) for (h[1] = h[0] + 1; h[1] < 49; h[1]++) for (h[2] = h[1] + 1; h[2] < 50; h[2]++)
    for (h[3] = h[2] + 1; h[3] < 51; h[3]++) for (h[4] = h[3] + 1; h[4] < 52; h[4]++) n[R.handKind(R.score(h))]++;
  assert.deepEqual(n, [1302540, 1098240, 123552, 54912, 10200, 5108, 3744, 624, 40]);
});

test('best five of seven: same answer as trying all 21 ways', () => {
  const random = R.randomFrom(7);
  for (let k = 0; k < 60000; k++) {
    const c = R.shuffled(random).slice(0, 7);
    let best = 0;
    for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) best = Math.max(best, R.score(c.filter((_, x) => x !== i && x !== j)));
    assert.equal(R.score(c), best, c.map(R.cardName).join(' '));
  }
});

test('close calls between hands', () => {
  beats('2s 3s 4s 5s 6s', 'As 2s 3s 4s 5s');          // ace is low in the wheel
  beats('2s 3d 4s 5s 6s', 'As 2d 3s 4s 5s');
  beats('As 2d 3s 4s 5s', 'As Ad Ac Ks Qs');          // but it still beats three aces
  assert.equal(R.handName(R.score(hand('Qs Kd As 2s 3s'))), 'high card'); // no wrapping round
  beats('As Kd 9s 9d 4c', 'Qs Jd 9h 9c 4s');          // kickers count
  ties('As Kd Qs Jd 9c', 'Ah Kc Qh Jc 9d');           // suits never do
  beats('3s 3d 3c 2s 2d', '2h 2c 2s As Ad');          // full house: the three decides
  ties('As Ad Ks Kd Qc 2h 3h', 'Ah Ac Kh Kc Qd 4s 4c'); // third pair is no help
  beats('5s 5d 5c 5h As', '5s 5d 5c 5h Ks');
});

test('the dealer posts the small blind, goes first before the flop and last after', () => {
  for (const dealer of [0, 1]) {
    const g = start({ dealer });
    assert.equal(g.put[dealer], 2); assert.equal(g.put[1 - dealer], 3); // antes included
    assert.equal(g.turn, dealer);
    R.play(g, call);
    assert.equal(g.street, 0, 'the big blind still gets a turn');
    assert.equal(g.turn, 1 - dealer);
    R.play(g, check);
    for (const street of [1, 2, 3]) {
      assert.equal(g.street, street); assert.equal(g.board.length, street + 2);
      assert.equal(g.turn, 1 - dealer);
      R.play(g, check); assert.equal(g.turn, dealer); R.play(g, check);
    }
    assert.ok(g.over && g.result.shown); assert.equal(g.result.winner, 0);
    assert.deepEqual(g.stacks, [123, 117]);
  }
});

test('a raise must be at least as big as the last one', () => {
  const g = start();
  assert.equal(R.choices(g).raise.min, 5);           // 3 in, plus one big blind
  R.play(g, raise(11));                               // raised by 8
  assert.equal(R.choices(g).raise.min, 19);           // so 8 more at least
  assert.throws(() => R.play(g, raise(18)));
  R.play(g, raise(19)); R.play(g, call);
  assert.equal(R.choices(g).raise.min, 21, 'a new street starts again from one big blind');
});

test('moves that are not allowed are refused', () => {
  const g = start();
  assert.throws(() => R.play(g, check));
  assert.throws(() => R.play(g, raise(41)));
  assert.throws(() => R.play(g, raise(10.5)));
  assert.throws(() => R.play(g, raise(NaN)));
  assert.throws(() => R.play(g, { type: 'steal' }));
  R.play(g, call);
  assert.throws(() => R.play(g, fold));               // nothing to fold to
  assert.throws(() => R.play(g, call));
  R.play(g, check); R.play(g, check); R.play(g, raise(5)); R.play(g, fold);
  assert.throws(() => R.play(g, check));
});

test('a bet nobody matched comes back', () => {
  const g = start();
  R.play(g, raise(40)); R.play(g, fold);
  assert.deepEqual(g.result.returned, { seat: 0, chips: 37 });
  assert.equal(g.result.pot, 6);
  assert.deepEqual(g.stacks, [123, 117]);
  assert.equal(g.result.shown, false);
});

test('the house limit: nobody loses more than 20 big blinds', () => {
  const g = start();
  R.play(g, raise(40)); R.play(g, call);
  assert.ok(g.over); assert.equal(g.board.length, 5);
  assert.deepEqual(g.stacks, [160, 80]);
});

test('short stacks: only what both can match is at stake', () => {
  let g = start({ stacks: [12, 200] });
  assert.equal(R.choices(g).raise.max, 12);
  R.play(g, raise(12)); R.play(g, call);
  assert.deepEqual(g.stacks, [24, 188]);
  g = start({ stacks: [200, 1] });                    // one chip only covers the ante
  assert.ok(g.over); assert.deepEqual(g.stacks, [201, 0]);
  g = start({ stacks: [200, 2] });                    // the big blind is all in for the small blind
  assert.ok(g.over); assert.deepEqual(g.stacks, [202, 0]);
  g = start({ stacks: [200, 3] });                    // all in for the big blind: the dealer may call or fold
  assert.ok(!g.over); assert.deepEqual([R.choices(g).call, R.choices(g).raise], [1, null]);
  R.play(g, call); assert.deepEqual(g.stacks, [203, 0]);
});

test('split pots split evenly', () => {
  const g = start({ deck: stacked('As Kh', 'Ad Kc', '2c 7d 9h Js 3d') });
  R.play(g, raise(17)); R.play(g, call);
  while (!g.over) R.play(g, check);
  assert.equal(g.result.winner, -1); assert.deepEqual(g.stacks, [120, 120]);
});

test('200,000 random hands: no chip is ever made, lost or split in half', () => {
  const random = R.randomFrom(42);
  let shown = 0, folded = 0;
  for (let k = 0; k < 200000; k++) {
    const stacks = [1 + Math.floor(random() * 90), 1 + Math.floor(random() * 90)], total = stacks[0] + stacks[1];
    const g = R.deal({ stacks, dealer: k & 1, deck: R.shuffled(random) });
    let moves = 0;
    while (!g.over) {
      const c = R.choices(g), x = random();
      assert.equal(g.stacks[0] + g.stacks[1] + R.pot(g), total);
      R.play(g, c.fold && x < .15 ? fold : c.raise && x > .6 ? raise(c.raise.min + Math.floor(random() ** 3 * (c.raise.max - c.raise.min + 1))) : c.call ? call : check);
      assert.ok(++moves < 100);
    }
    const [a, b] = g.stacks;
    assert.ok(Number.isInteger(a) && Number.isInteger(b) && a >= 0 && b >= 0);
    assert.equal(a + b, total);
    assert.ok(Math.abs(a - stacks[0]) <= Math.min(40, ...stacks), 'nobody loses more than both could match');
    if (g.result.shown) { shown++; assert.equal(g.board.length, 5); } else folded++;
    assert.equal(new Set([...g.cards.flat(), ...g.board]).size, 4 + g.board.length);
  }
  assert.ok(shown > 1000 && folded > 1000);
});

test('the shuffle is fair', () => {
  const random = R.randomFrom(5), seen = Array.from({ length: 52 }, () => new Array(52).fill(0)), N = 104000;
  for (let k = 0; k < N; k++) R.shuffled(random).forEach((c, i) => seen[i][c]++);
  let chi = 0; const e = N / 52;
  for (const row of seen) for (const n of row) chi += (n - e) ** 2 / e;
  assert.ok(chi > 2350 && chi < 2860, `spread ${chi} should be near 2601`); // 51 x 51, give or take about 3.5 sd
});

test('a view never holds the other player\'s cards or the deck', () => {
  const g = start(), v = JSON.parse(JSON.stringify(R.viewFor(g, 1)));
  assert.deepEqual(v.cards, hand('Kd Kc'));
  const g2 = start({ deck: stacked('4s 8h', 'Kd Kc', '5c 6d Th Qs 2d') });
  assert.deepEqual(JSON.parse(JSON.stringify(R.viewFor(g2, 1))), v);
});

test('the odds are right', () => {
  assert.ok(Math.abs(R.trueOdds(hand('As Ah'), hand('Kd Kc'), []) - .82) < .015);
  assert.equal(R.trueOdds(hand('As Ah'), hand('Kd Kc'), hand('2c 7d 9h Js')), 42 / 44);
  assert.ok(Math.abs(R.chance(hand('As Ah'), [], R.randomFrom(1), 20000) - .852) < .01);
});

// ---------- a full table ----------

const table = (o = {}) => R.deal({ stacks: [120, 120, 120, 120], dealer: 0, deck: R.shuffled(R.randomFrom(4)), ...o });

test('full table: blinds after the dealer, then round to the left', () => {
  const g = table();
  assert.deepEqual(g.put, [1, 2, 3, 1]); assert.equal(g.turn, 3);
  R.play(g, call); assert.equal(g.turn, 0); R.play(g, call); assert.equal(g.turn, 1); R.play(g, call);
  assert.equal(g.turn, 2, 'the big blind still gets a turn'); assert.equal(g.street, 0);
  R.play(g, check); assert.equal(g.street, 1); assert.equal(g.turn, 1, 'after the flop, the seat after the dealer');
  R.play(g, check); R.play(g, raise(11)); assert.equal(g.turn, 3); R.play(g, fold); R.play(g, call); assert.equal(g.turn, 1); R.play(g, fold);
  assert.equal(g.street, 2); assert.equal(g.turn, 2);
});

test('empty chairs are skipped, and two left play by the one-on-one rules', () => {
  let g = table({ stacks: [120, 0, 120, 120], dealer: 0 });
  assert.deepEqual(g.put, [1, 0, 2, 3]); assert.equal(g.turn, 0); assert.deepEqual(g.cards[1], []);
  g = table({ stacks: [120, 0, 120, 0], dealer: 2 });
  assert.deepEqual(g.put, [3, 0, 2, 0]); assert.equal(g.turn, 2);
});

test('a short all-in does not let people who already acted raise again', () => {
  const g = table({ stacks: [120, 120, 120, 14], dealer: 0 });
  R.play(g, call); R.play(g, raise(11));               // 3 calls, dealer raises by 8
  R.play(g, fold); R.play(g, fold);
  assert.deepEqual(R.choices(g).raise, { min: 14, max: 14 }); R.play(g, raise(14)); // all in, only 3 more
  assert.equal(g.turn, 0); assert.equal(R.choices(g).call, 3); assert.equal(R.choices(g).raise, null);
});

test('side pots: the short stack wins only what it matched', () => {
  // Seat 0 has aces with 10 chips, seat 1 kings with 30, seat 2 queens with 40 or more.
  const deck = hand('As Ks Qs Ad Kd Qd 2c 7d 9h Js 3d'), rest = Array.from({ length: 52 }, (_, i) => i).filter(c => !deck.includes(c));
  const g = R.deal({ stacks: [10, 30, 100], dealer: 0, deck: [...deck, ...rest] });
  assert.deepEqual(g.cards[0], hand('As Ad'));
  R.play(g, raise(10)); R.play(g, raise(30)); R.play(g, call);
  assert.ok(g.over); assert.deepEqual(g.stacks, [30, 40, 70]);
  assert.deepEqual(g.result.pots.map(p => p.chips), [30, 40]);
});

test('100,000 random full-table hands: every chip goes to the right person', () => {
  const random = R.randomFrom(77);
  for (let k = 0; k < 100000; k++) {
    const n = 3 + k % 3, stacks = Array.from({ length: n }, () => random() < .12 ? 0 : 1 + Math.floor(random() * 80));
    if (stacks.filter(Boolean).length < 2) continue;
    let dealer = k % n; while (!stacks[dealer]) dealer = (dealer + 1) % n;
    const g = R.deal({ stacks, dealer, deck: R.shuffled(random) }), total = stacks.reduce((a, b) => a + b, 0); let moves = 0;
    while (!g.over) {
      const c = R.choices(g), x = random(); assert.ok(!g.folded[g.turn] && g.stacks[g.turn] > 0);
      R.play(g, c.fold && x < .2 ? fold : c.raise && x > .65 ? raise(c.raise.min + Math.floor(random() ** 3 * (c.raise.max - c.raise.min + 1))) : c.call ? call : check);
      assert.ok(++moves < 200);
    }
    assert.equal(g.stacks.reduce((a, b) => a + b, 0), total); assert.ok(g.stacks.every(s => Number.isInteger(s) && s >= 0));
    // Work out the winnings another way: one chip layer at a time.
    const fair = stacks.map((s, i) => s - g.put[i]), alive = R.live(g), s = i => alive.length > 1 ? R.score([...g.cards[i], ...g.board]) : 1;
    for (let l = 1; l <= Math.max(...g.put); l++) { const paid = g.put.filter(p => p >= l).length, can = alive.filter(i => g.put[i] >= l), best = Math.max(...can.map(s)), take = can.filter(i => s(i) === best); assert.ok(take.length); for (const i of take) fair[i] += paid / take.length; }
    g.stacks.forEach((c, i) => assert.ok(Math.abs(c - fair[i]) <= 3, `${c} against ${fair[i]}`));
    if (g.result.winners.length === 1 || alive.length === 1) g.stacks.forEach((c, i) => assert.ok(Math.abs(c - fair[i]) < 1e-6));
  }
});

test('odds against several people', () => {
  assert.ok(Math.abs(R.chance(hand('As Ah'), [], R.randomFrom(1), 20000, 3) - .64) < .012);
  assert.ok(Math.abs(R.trueOdds(hand('As Ah'), [hand('Kd Kc'), hand('Qd Qc')], []) - .67) < .02);
});

test('win with less in than the antes and nobody’s chips disappear', () => {
  const g = R.deal({ stacks: [2, 159, 466, 173], dealer: 2, deck: R.shuffled(R.randomFrom(1)), house: { small: 8, big: 16, ante: 4, limit: 320 } });
  while (!g.over) R.play(g, { type: 'fold' });
  assert.deepEqual(g.stacks, [8, 157, 464, 171]);
});
