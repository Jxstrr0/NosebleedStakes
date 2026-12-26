// Who posts the blinds when the table gets smaller (crowd.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Crowd, TABLES } from '../crowd.js';

test('nobody posts the big blind twice running when the table drops to two', () => {
  for (let gone = 1; gone < 4; gone++) for (let other = 1; other < 4; other++) {
    if (other === gone) continue;
    for (let dealer = 0; dealer < 4; dealer++) {
      const n = new Crowd(7, TABLES.regulars); n.stacks = n.stacks.map((s, i) => i === other ? 0 : s); n.dealer = dealer;
      const g = n.startHand(), big = g.bigSeat; while (!g.over) if (g.turn) n.theirs(); else n.yours({ type: g.level > g.put[0] ? 'fold' : 'check' });
      if (big === gone) continue; n.stacks[gone] = 0; n.end = null; assert.notEqual(n.startHand().bigSeat, big, `${gone} goes, deal ${dealer}`);
    }
  }
});
