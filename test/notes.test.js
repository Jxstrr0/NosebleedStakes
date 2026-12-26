// What goes in your notes (crowd.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Crowd, TABLES, betMind } from '../crowd.js';
import { ROOMS } from '../career.js';
import { cashGame } from '../climb.js';
import { GRUDGES, withRival } from '../rivals.js';
import { viewFor, live } from '../rules.js';

test('a raise before the flop with a so-so hand isn’t written down as a bluff', () => {
  assert.equal(betMind({ mind: 'bluff', street: 0 }), 'medium'); assert.equal(betMind({ mind: 'bluff', street: 2 }), 'bluff'); assert.equal(betMind({ mind: 'strong', street: 0 }), 'strong');
  let early = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const n = new Crowd(seed, TABLES.regulars); const g = n.startHand(); while (!g.over) { if (g.turn) n.theirs(); else n.yours({ type: g.level > g.put[0] ? 'call' : 'check' }); }
    for (let i = 1; i < 4; i++) { const raises = n.seen[i].filter(s => s.type === 'raise'); if (!g.result.shown || g.folded[i] || raises.length !== 1 || raises[0].street || raises[0].mind !== 'bluff') continue; early++; assert.equal(n.notes[i].bet?.bluff || 0, 0); assert.equal(n.notes[i].bet.medium, 1); }
  }
  assert.ok(early, 'no such hand came up');
});

// What you're told in words has to be what they do. Heads up after the flop, in a plain cash game.
const words = readFileSync(new URL('../game.js', import.meta.url), 'utf8'), night = (who, table, seed, rival) => { const t = { ...TABLES[table], stays: [], people: ['renata', who, 'terry'] }; return new Crowd(seed, cashGame(rival ? withRival(t, who) : t, ROOMS[0])); };
const deal = n => { n.stacks = [200, 200, 200, 200]; n.end = null; return n.startHand(); };
test('Marivic bluffs the flop, never keeps it up on the turn, and sometimes tries again on the river, as her notes say', () => {
  const n = night('marivic', 'regulars', 8), did = [0, 0, 0, 0];
  for (let h = 0; h < 2500; h++) { const g = deal(n); let bluffed = false; while (!g.over) {
    if (!g.turn) { const v = viewFor(g, 0); n.yours(v.can.check ? { type: 'check' } : v.toCall <= Math.max(6, v.pot / 2) ? { type: 'call' } : { type: 'fold' }); continue; }
    const seat = g.turn, { street } = g, asked = viewFor(g, seat).can.check; n.theirs(); const s = n.seen[seat].at(-1); if (seat === 2 && street && asked && s.type === 'raise' && s.mind === 'bluff') { if (street === 1) bluffed = true; did[street] += street === 1 || bluffed; } } }
  assert.ok(did[1] > 150, did); assert.equal(did[2], 0); assert.ok(did[3] > did[1] * .08, did);
  const about = [...words.matchAll(/^ .*\bmarivic: '([^']*)'/gm)].map(m => m[1]); assert.equal(about.length, 2); for (const w of about) { assert.match(w, /try again on the last/); assert.doesNotMatch(w, /once/); }
});
test('what Tanner and Konstantin do when they want revenge is no more than you’re told', () => {
  // You bet two thirds of the pot on the flop, heads up, and check the turn if they call.
  const run = (who, rival) => { const n = night(who, 'regulars', 4, rival), s = { flop: 0, raise: 0, fold: 0, turn: 0, bet: 0 };
    for (let h = 0; h < 1200; h++) { const g = deal(n); let step = 0; while (!g.over) {
      if (g.turn) { const v = viewFor(g, g.turn); n.theirs(); const { type } = n.seen[v.seat].at(-1); if (step === 1) { step = 2; s.flop++; s.raise += type === 'raise'; s.fold += type === 'fold'; } else if (step === 2 && v.street === 2 && v.can.check) { step = 3; s.turn++; s.bet += type === 'raise'; } continue; }
      const v = viewFor(g, 0); if (v.street === 1 && !step && live(g).length === 2 && !g.folded[2] && v.can.check && v.can.raise) { step = 1; n.yours({ type: 'raise', to: Math.max(v.can.raise.min, Math.round(v.put + v.pot * .66)) }); } else n.yours({ type: v.can.check ? 'check' : !v.street && v.toCall <= 8 && v.can.call ? 'call' : 'fold' }); } }
    assert.ok(s.flop > 150); return { raises: s.raise / s.flop, folds: s.fold / s.flop, bets: s.bet / s.turn }; };
  const tanner = run('tanner', true), konstantin = run('konstantin', true);
  assert.ok(tanner.raises > run('tanner', false).raises * 1.4 && tanner.raises < .7, tanner.raises); assert.match(GRUDGES.tanner.plays, /a lot more of your bets than usual/); assert.doesNotMatch(GRUDGES.tanner.plays, /nearly every/);
  assert.ok(konstantin.folds < .1 && konstantin.bets > .1 && konstantin.bets < .7, konstantin.bets); assert.match(GRUDGES.konstantin.plays, /may bet big/);
});
