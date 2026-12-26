import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { choices, viewFor, chance, randomFrom } from '../rules.js';
import { TABLES } from '../crowd.js';
import { Daily, DailyNight, HANDS, WEEKS, dayAt, opensAt, dateOf, tableOn, dayTells, readTry, readCode, shareCode, shareText, compare } from '../daily.js';

// Someone who plays by the odds, a bit differently for each `style`.
const player = style => { const random = randomFrom(style); return n => { const v = viewFor(n.g, 0), e = chance(v.cards, v.board, random, 40, v.foes); return v.can.raise && e > .4 + style * .07 ? { type: 'raise', to: v.can.raise.min } : v.can.check ? { type: 'check' } : { type: e > .3 ? 'call' : 'fold' }; }; };
const playHand = (d, choose) => { const n = d.night, g = n.startHand(), log = []; while (!g.over) { if (g.turn) log.push(n.theirs()); else { const m = n.again || choose(n); log.push(m); n.yours(m); } } const seen = { cards: g.cards, board: g.deck.slice(g.next - g.board.length).slice(0, 5), log }; d.afterHand(); return seen; };
const playNight = (d, choose) => { const all = []; while (!d.done) all.push(playHand(d, choose)); return all; };

test('the deal for a day never changes, even if the game does', () => {
  // If this fails, people playing today would get different cards depending on when they opened the game. Don't change
  // the number: put it back the way it was, or start the change on a day that hasn't come yet (WEEKS in daily.js).
  const days = [1, 2, 3, 4, 5, 6, 7, 365].map(day => { const n = new DailyNight(day), people = n.people, dealer = n.dealer; return [tableOn(day), people, dealer, dayTells(day), Array.from({ length: 12 }, (_, i) => { n.hand = i + 1; return n.shuffle(); })]; });
  assert.equal(createHash('sha256').update(JSON.stringify(days)).digest('hex').slice(0, 16), '0b433011d6097778');
  for (const w of WEEKS) { assert.equal(w.tables.length, 7); for (const t of w.tables) assert.ok(TABLES[t], t); }
});
test('everyone still sitting gets the same cards, whatever happened before', () => {
  for (let day = 1; day <= 40; day++) {
    const nights = [1, 2, 3].map(s => playNight(new Daily(day), player(s)));
    for (let h = 0; h < HANDS; h++) {
      const hands = nights.map(n => n[h]).filter(Boolean), whole = new DailyNight(day); whole.hand = h + 1; const deck = whole.shuffle();
      for (const x of hands) x.cards.forEach((c, i) => { if (c.length) assert.deepEqual(c, [deck[i], deck[i + 4]]); });
      for (const x of hands) assert.deepEqual(x.board, deck.slice(8, 8 + x.board.length));
    }
  }
});
test('it’s a full, honest deck with any chairs empty', () => {
  const n = new DailyNight(9); for (const stacks of [[200, 140, 140, 140], [200, 0, 140, 140], [200, 0, 0, 300]]) { n.stacks = stacks; n.hand++; assert.deepEqual(n.shuffle().sort((a, b) => a - b), Array.from({ length: 52 }, (_, i) => i)); }
  const aces = Array(4).fill(0); for (let day = 1; day <= 4000; day++) { n.day = day; n.stacks = [1, 1, 1, 1]; const d = n.shuffle(); for (let i = 0; i < 4; i++) aces[i] += (d[i] >> 2 === 12) + (d[i + 4] >> 2 === 12); }
  for (const a of aces) assert.ok(Math.abs(a - 8000 / 13) < 90, `nobody gets more aces: ${aces}`);
});
test('play the same way and you get the same night', () => {
  for (const day of [1, 5, 30]) assert.deepEqual(playNight(new Daily(day), player(2)), playNight(new Daily(day), player(2)));
});
test('close the game at any moment and you’re back in the same spot, with the moves you made', () => {
  for (const day of [1, 2, 3, 8]) {
    const whole = new Daily(day); playNight(whole, player(1));
    let d = new Daily(day); const choose = player(1), back = () => { d = new Daily(day, readTry(JSON.stringify(d.save()), day)); };
    while (!d.done) { // shut after every single move
      const had = d.night.moves.length, hand = d.night.hand; let g = d.night.startHand();
      while (!g.over) { if (g.turn) { d.night.theirs(); continue; } const again = d.night.again, m = again || choose(d.night); d.night.yours(m); if (!again) break; }
      if (g.over) { if (d.night.moves.length > had) { back(); continue; } d.afterHand(); assert.equal(d.night.hand, hand + 1); } back();
    }
    assert.deepEqual(d.save(), whole.save());
  }
});
test('looking at your moves while somebody else decides forgets none of them', () => { // game.js looks on every turn (offerAhead)
  for (const day of [1, 2, 3, 8]) {
    const d = new Daily(day), choose = player(1);
    while (!d.done) {
      const before = new Daily(day, readTry(JSON.stringify(d.save()), day)), g = d.night.startHand(); while (!g.over) if (g.turn) d.night.theirs(); else d.night.yours(d.night.again || choose(d.night));
      const moves = [...d.night.moves], n = before.night; n.moves = [...moves]; const again = n.startHand();
      while (!again.over) { const kept = n.again; assert.deepEqual(n.moves, moves); if (again.turn) n.theirs(); else n.yours(kept || choose(n)); }
      d.afterHand();
    }
  }
});
test('a move that no longer fits is yours to make again', () => {
  const d = new Daily(1), n = d.night; n.moves = [{ type: 'raise', to: 9999 }]; const g = n.startHand(); while (g.turn > 0) n.theirs();
  assert.ok(g.turn === 0 && choices(g)); assert.equal(n.again, null); assert.equal(n.moves.length, 0);
});
test('one table for the whole world, changing at midnight in Saskatoon', () => {
  assert.equal(dayAt(Date.parse('2026-12-23T00:00:00-06:00')), 1); assert.equal(dayAt(Date.parse('2026-12-23T23:59:59-06:00')), 1); assert.equal(dayAt(Date.parse('2026-12-24T00:00:00-06:00')), 2);
  assert.equal(dayAt(Date.parse('2026-12-24T16:00:00+11:00')), 1); assert.equal(dayAt(Date.parse('2027-07-01T12:00:00-06:00')), 191); assert.equal(dayAt(0), 1);
  assert.equal(dayAt(opensAt(50)), 50); assert.equal(dayAt(opensAt(50) - 1), 49); assert.equal(dateOf(1), 'December 23'); assert.equal(tableOn(1), WEEKS[0].tables[2]); assert.equal(tableOn(6), WEEKS[0].tables[0]);
});
test('yesterday’s try and broken saves are left behind', () => {
  const s = JSON.stringify(new Daily(4).save()); assert.ok(readTry(s, 4)); for (const [t, day] of [[s, 5], ['', 4], [null, 4], ['{', 4], ['{"v":1,"day":4}', 4]]) assert.equal(readTry(t, day), null);
});
test('telling a friend gives away the score and nothing about the hands', () => {
  const d = new Daily(3); playNight(d, player(1)); const s = d.save(), { won, lost, folded } = s.tally; assert.equal(won + lost + folded, s.hands);
  const squares = shareText(s).split('\n').at(-1); assert.equal(squares, '🟩'.repeat(won) + '🟥'.repeat(lost) + '⬜'.repeat(folded)); // sorted, so no hand can be picked out
  assert.deepEqual(readCode(shareCode(s)), { day: 3, chips: s.chips, hands: s.hands });
  for (const bad of ['', null, '3', '2-621-12', '3-801-12', '3-200-13', '0-200-12', '3-200-0', '<b>-1-1', '3-200-12-1']) assert.equal(readCode(bad), null);
  const r = (chips, hands) => ({ chips, hands }); assert.ok(compare(r(300, 12), r(200, 12)) > 0); assert.ok(compare(r(620, 5), r(620, 9)) > 0); assert.ok(compare(r(0, 5), r(0, 9)) < 0); assert.equal(compare(r(210, 12), r(210, 12)), 0);
});
