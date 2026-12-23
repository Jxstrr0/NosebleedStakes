import test from 'node:test';
import assert from 'node:assert/strict';
import { Night, SETUP } from '../night.js';
import { choices, randomFrom } from '../rules.js';

test('400 whole nights: every one ends properly and no chips go missing', () => {
  const ends = {};
  for (let seed = 1; seed <= 400; seed++) {
    const n = new Night(seed), random = randomFrom(seed + 999), wild = seed % 3;
    let hands = 0, loans = 0;
    while (!n.end) {
      if (!n.nextMatch()) break;
      if (n.match.buyIn) assert.ok(n.chips >= n.match.buyIn && n.owed === 0);
      for (;;) {
        const g = n.startHand(), total = g.stacks[0] + g.stacks[1] + (g.over ? 0 : g.put[0] + g.put[1]); hands++;
        while (!g.over) {
          if (g.turn === 1) { n.theirs(); continue; }
          const c = choices(g), x = random();
          n.yours(c.raise && x < [.1, .3, .7][wild] ? { type: 'raise', to: x < .1 ? c.raise.max : c.raise.min } : c.check ? { type: 'check' } : x < .7 ? { type: 'call' } : { type: 'fold' });
        }
        assert.equal(n.chips + n.their, total); assert.ok(n.outcome);
        assert.ok(n.outcome.odds === null || (n.outcome.odds >= 0 && n.outcome.odds <= 1));
        if (n.outcome.bluffShown) assert.equal(n.outcome.winner, 1);
        const next = n.after();
        if (next === 'marker') loans++;
        if (next === 'match' || next === 'over') break;
      }
    }
    assert.ok(loans <= 1); assert.ok(hands <= 45);
    ends[n.end] = (ends[n.end] || 0) + 1;
  }
  assert.ok(ends.broke && ends.short && ends.won && ends.lost, JSON.stringify(ends));
});

test('the tip is always true, and the same seed is the same night', () => {
  for (let s = 0; s < 50; s++) { const a = new Night(s), b = new Night(s); a.nextMatch(); b.nextMatch(); assert.deepEqual(a.tip(), b.tip()); assert.equal(a.tip().look, a.tells.dominic.bluff); a.startHand(); b.startHand(); assert.deepEqual(a.g.cards, b.g.cards); }
});

test('a night can start differently', () => {
  const n = new Night(1, { ...SETUP, chips: 60, matches: [{ who: 'terry', hands: 3 }] });
  n.nextMatch(); assert.equal(n.chips, 60); assert.equal(n.who, 'terry'); assert.ok(n.last);
});
