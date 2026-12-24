import test from 'node:test';
import assert from 'node:assert/strict';
import { choices, randomFrom } from '../rules.js';
import { Career, ROOMS } from '../career.js';
import { TABLES } from '../crowd.js';
import { STARTERS } from '../starters.js';
import { GRUDGES } from '../rivals.js';
import { TWISTS } from '../twists.js';
import { KEY, WAITING, TOP, store, remember, unlocked, pins, waiting, swap, startHarder } from '../careers.js';
import { EXTRAS } from '../climb.js';

EXTRAS.on = true; // the career as it was before the climb, which is switched off but still looked after

const hard = (twist, who) => { const c = new Career(4, null, who, twist); c.bank = c.best = 9000; return c; };
const finish = (c, set) => { Object.assign(c.night, { end: 'left' }, set); return c.finish(); };
const top = ROOMS.at(-1);

test('an ordinary career has no twist, and neither does a save from before', () => {
  const c = new Career(5); assert.equal(c.twist, ''); assert.equal(c.seated(ROOMS[0]), TABLES.regulars);
  const old = c.save(); delete old.twist; delete old.kept; assert.deepEqual(new Career(0, old).save(), c.save());
});

test('everyone can play every harder career, save it, and never get stuck', () => {
  for (const twist of Object.keys(TWISTS)) for (const who of Object.keys(STARTERS)) {
    let c = new Career(6, null, who, twist); const random = randomFrom(6);
    for (let i = 0; i < 6; i++) {
      for (let k = 0; c.stuck; k++) { c.shift(); assert.ok(k < 7); }
      const { night: n } = c.sit(ROOMS.findLast(r => !c.shut(r)).id);
      while (!n.end) { const g = n.startHand(); while (!g.over) { if (g.turn) { n.theirs(); continue; } const can = choices(g), x = random(); n.yours(can.raise && x < .4 ? { type: 'raise', to: can.raise.min } : { type: can.check ? 'check' : x < .7 ? 'call' : 'fold' }); } c.afterHand(); if (n.hand >= 16) n.cashOut(); }
      const out = c.finish(); if (out.offer) c.take(out.offer[0]); c = new Career(0, JSON.parse(JSON.stringify(c.save()))); assert.equal(c.twist, twist);
    }
  }
});

test('empty pockets: no edges for anyone, and no looks you haven’t seen yourself', () => {
  assert.deepEqual(new Career(1, null, 'legend', 'empty').edges, []); const c = hard('empty'); c.sit('staff');
  for (const w of c.night.people.slice(1)) assert.deepEqual(c.tips[w], []); assert.equal(finish(c, { end: 'won' }).offer, null);
});

test('everyone holds a grudge until you clean them out, one a night', () => {
  const c = hard('grudges'); c.sit('staff'); const n = c.night; assert.deepEqual(n.table.grudges, TABLES.regulars.people); n.startHand(); n.g.folded[0] = false;
  for (const i of [1, 2, 3]) assert.equal(n.moodOf(i).grudge, GRUDGES[n.people[i]].changes);
  const out = finish(c, { cleaned: [1, 3] }); assert.deepEqual([out.rival.who, out.rival.how], [n.people[3], 'settled']); assert.deepEqual(c.settled, [n.people[3]]); assert.equal(c.rival, null); assert.equal(c.tips[n.people[3]].length, 2);
  c.visits = {}; c.nights = 0; // back to the first night’s people
  assert.deepEqual(c.seated(ROOMS[0]).grudges, TABLES.regulars.people.slice(0, 2)); assert.ok(!TABLES.regulars.grudges);
  c.rounds.due.dominic = ['trusts', 'cab', 0]; assert.ok(!c.seated(ROOMS[0]).grudges.includes('dominic')); // he puts it aside for one night
  assert.ok(!c.seated(top).grudges.includes('ambrose')); // his own tables say how much he fakes, and that has to stay true
});

test('practised faces: half their looks are fakes downstairs, always held too long, and upstairs is as it was', () => {
  const c = hard('masks'); for (const r of ROOMS.slice(0, -1)) assert.equal(c.seated(r).mood.fakes, .5); assert.equal(c.seated(top), TABLES[c.standing]); assert.equal(TABLES.regulars.mood.fakes, undefined);
});

test('the last bus ends the night after 15 hands, but not upstairs', () => {
  const c = hard('bus'); c.sit('staff'); const n = c.night; while (!n.end) { const g = n.startHand(); while (!g.over) g.turn ? n.theirs() : n.yours({ type: choices(g).check ? 'check' : 'fold' }); }
  assert.equal(n.end, 'left'); assert.equal(n.hand, 15); assert.equal(c.seated(top).hands, undefined);
  for (let s = 0; s < 60; s++) { const c = new Career(s, null, 'cleaner', 'bus'); assert.notEqual(c.goalFor(ROOMS[0]).id, 'quietly'); } // ten pots is too many for one short night
});

test('starting a harder career costs nothing: the old one waits, and the shelf comes with you', () => {
  let c = new Career(9); assert.ok(!unlocked()); store(c); remember(c); assert.ok(!unlocked());
  Object.assign(c, { bank: 12000, best: 12000, nights: 30, beaten: ['regulars', 'between'], endings: ['between'], hands: [{ cards: [0, 1, 2, 3, 4], table: 'regulars', night: 3, won: 90 }] });
  remember(c); assert.ok(unlocked()); assert.deepEqual(pins(), {});                       // an ending from before counts
  const before = c.save(), h = startHarder(c, 'bus', 'priest', 11);
  assert.deepEqual([h.twist, h.who, h.bank, h.beaten, h.kept], ['bus', 'priest', STARTERS.priest.bank, [], ['regulars', 'between']]); assert.deepEqual(h.hands, c.hands); assert.deepEqual(waiting().save(), before);
  h.beaten.push('loud'); h.endings.push('clean'); remember(h); assert.deepEqual(pins(), { bus: ['clean'] });
  const back = swap(h); assert.equal(back.bank, 12000); assert.deepEqual(back.beaten, before.beaten); assert.ok(back.kept.includes('loud')); assert.equal(back.hands.length, 1); assert.equal(waiting().twist, 'bus');
  const again = swap(back), third = startHarder(again, 'masks', 'cleaner', 12); assert.equal(waiting().bank, 12000); assert.equal(waiting().twist, ''); assert.ok(third.kept.includes('loud')); // a second harder one never replaces the ordinary one
  assert.ok(KEY && WAITING && TOP);
});
