// What goes in your notes (crowd.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Crowd, TABLES, betMind } from '../crowd.js';

test('a raise before the flop with a so-so hand isn’t written down as a bluff', () => {
  assert.equal(betMind({ mind: 'bluff', street: 0 }), 'medium'); assert.equal(betMind({ mind: 'bluff', street: 2 }), 'bluff'); assert.equal(betMind({ mind: 'strong', street: 0 }), 'strong');
  let early = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const n = new Crowd(seed, TABLES.regulars); const g = n.startHand(); while (!g.over) { if (g.turn) n.theirs(); else n.yours({ type: g.level > g.put[0] ? 'call' : 'check' }); }
    for (let i = 1; i < 4; i++) { const raises = n.seen[i].filter(s => s.type === 'raise'); if (!g.result.shown || g.folded[i] || raises.length !== 1 || raises[0].street || raises[0].mind !== 'bluff') continue; early++; assert.equal(n.notes[i].bet?.bluff || 0, 0); assert.equal(n.notes[i].bet.medium, 1); }
  }
  assert.ok(early, 'no such hand came up');
});
