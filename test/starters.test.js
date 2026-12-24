import test from 'node:test';
import assert from 'node:assert/strict';
import { choices, randomFrom } from '../rules.js';
import { Career, ROOMS, EDGES, CAUGHT } from '../career.js';
import { STARTERS } from '../starters.js';
import { CLEAR } from '../players.js';
import { EXTRAS } from '../climb.js';

EXTRAS.on = true; // the career as it was before the climb, which is switched off but still looked after

const seat = (who, room = 'staff') => { const c = new Career(3, null, who); c.sit(room); c.night.startHand(); return c; };
const win = c => { c.night.end = 'won'; c.night.stacks[0] = 620; return c.finish(); };

test('the cleaner is who you are if you don’t say, and in every save from before', () => {
  const c = new Career(5), old = c.save(); assert.deepEqual(new Career(5, null, 'cleaner').save(), old);
  delete old.who; delete old.broke; const back = new Career(0, old);
  assert.equal(back.who, 'cleaner'); assert.equal(back.broke, 0); assert.deepEqual(back.save(), c.save());
  c.sit('staff'); assert.equal(c.canRead, false); assert.equal(c.danger, 0);
});
test('everyone can play a career, save it, and never get stuck', () => {
  for (const who of Object.keys(STARTERS)) for (let s = 1; s <= 8; s++) {
    let c = new Career(s, null, who); const random = randomFrom(s);
    for (let i = 0; i < 12; i++) {
      for (let k = 0; c.stuck; k++) { c.shift(); assert.ok(k < 7, who); }
      const { night: n } = c.sit(ROOMS.filter(r => !c.shut(r)).at(-1).id);
      while (!n.end) {
        const g = n.startHand();
        while (!g.over && !n.end) { if (g.turn) { n.theirs(); continue; } if (random() < .2 && c.readBacks() === 'caught') break; const can = choices(g), x = random(); n.yours(can.raise && x < .4 ? { type: 'raise', to: can.raise.min } : can.check ? { type: 'check' } : x < .7 ? { type: 'call' } : { type: 'fold' }); }
        if (n.end !== 'caught') c.afterHand(); if (n.hand >= 10) n.cashOut();
      }
      const out = c.finish(); if (out.offer) c.take(out.offer.at(-1)); assert.ok(c.bank >= 0);
      c = new Career(0, JSON.parse(JSON.stringify(c.save()))); assert.equal(c.who, who);
    }
  }
});
test('the dealer reads one hand a night for free, and after that needs marked cards with security watching', () => {
  const c = seat('dealer'); c.random = () => 0; assert.ok(c.canRead);
  assert.ok(Array.isArray(c.readBacks())); assert.equal(c.deeds.cheats, 0); assert.equal(c.readBacks(), null);
  c.take('marked'); assert.equal(CAUGHT[c.danger], CAUGHT[2]); assert.equal(c.readBacks(), 'caught');
  assert.equal(c.finish().ban, 3); assert.equal(c.shut(ROOMS[0]), 'banned');
});
test('the priest is only ever offered clean edges', () => {
  const c = seat('priest'), { offer } = win(c); assert.equal(offer.length, 1); assert.equal(EDGES[offer[0]].kind, 'clean');
  assert.ok(c.self.faces.clear > CLEAR && STARTERS.legend.faces.clear < CLEAR);
});
test('the legend starts with money, marked cards and one chance in each room', () => {
  const c = seat('legend', 'floor'); assert.ok(c.has('marked')); c.random = () => 0; assert.equal(c.readBacks(), 'caught'); assert.equal(c.finish().ban, 6);
});
test('you meet each of them at their own moment', () => {
  const c = new Career(1), now = () => Object.keys(STARTERS).filter(k => STARTERS[k].meet?.(c)); assert.deepEqual(now(), []);
  c.sit('staff'); win(c); assert.deepEqual(now(), ['dealer']);
  c.sit('staff'); c.night.end = 'broke'; c.night.stacks[0] = 0; c.finish(); assert.deepEqual(now(), ['dealer', 'priest']);
  c.best = 4000; assert.deepEqual(now(), ['dealer', 'priest', 'legend']);
});
