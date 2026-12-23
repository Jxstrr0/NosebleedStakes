import test from 'node:test';
import assert from 'node:assert/strict';
import { choices, randomFrom } from '../rules.js';
import { Career, ROOMS, BAN } from '../career.js';
import { TABLES, NIGHT, Crowd } from '../crowd.js';
import { NIGHTS, RARE, LEVELS, stakesAt, withNight, nightFor } from '../nights.js';
import { TWISTS } from '../twists.js';

// A career with money, where `kind` is what's on tonight.
const booked = (kind, seed = 3) => { const c = new Career(seed); c.taught = true; c.nights = 6; c.bank = c.best = 5000; c.book(kind); return c; };
// Plays random but legal moves until the night ends, or `leave` says to get up.
function playOut(n, random, leave = () => false, wild = .3, after) {
  while (!n.end) {
    const g = n.startHand(), total = n.before.reduce((a, b) => a + b, 0);
    while (!g.over) { if (g.turn) { n.theirs(); continue; } const can = choices(g), x = random(); n.yours(can.raise && x < wild ? { type: 'raise', to: x < wild / 2 ? can.raise.max : can.raise.min } : can.check ? { type: 'check' } : x < .6 ? { type: 'call' } : { type: 'fold' }); }
    assert.equal([...n.stacks, ...n.outcome.busted.map(i => n.took[i])].reduce((a, b) => a + b, 0), total); after?.(n); if (leave(n)) n.cashOut();
  }
}

test('special nights are rare, never early, never at a final table, and looking again changes nothing', () => {
  let nights = 0, special = 0;
  for (let s = 1; s <= 150; s++) {
    const c = new Career(s); c.taught = true; c.bank = c.best = 9000; let last = 0;
    while (c.nights < 40) {
      const e = c.event; assert.deepEqual(c.event, e); nights++; if (!e) { c.nights++; continue; }
      assert.ok(c.nights >= RARE.from && (!last || c.nights + 1 - last >= RARE.rest)); assert.notEqual(e.room, 'nosebleeds'); assert.ok(NIGHTS[e.kind].rooms.includes(e.room));
      c.sit(e.room); assert.equal(c.night.table.night, e.kind); last = c.nights; c.night.cashOut(); c.finish(); special++;
    }
  }
  assert.ok(special / nights > .08 && special / nights < .2, `${special / nights}`);
  const c = booked('raid'); c.taught = false; assert.equal(c.event, null); // not while you're learning
});

test('there is always an ordinary room, and no goal or rival on a special night', () => {
  const c = booked('raid'), e = c.event, room = ROOMS.find(r => r.id === e.room); c.rival = { who: 'marcel', room: 'staff', back: 0 };
  assert.equal(c.goalFor(room), null); assert.ok(!c.seated(room).rival);
  for (const r of ROOMS.slice(0, 3)) if (r !== room) { assert.ok(!c.seated(r).night); assert.equal(c.seated(r).rival, 'marcel'); }
  c.sit(e.room); assert.equal(c.goal, null); assert.equal(c.rival.back, 0, 'the rival waits'); assert.equal(c.special.next, '');
});

test('a booked night waits for you, and old saves still load', () => {
  const c = booked('tournament'); c.nights++; assert.equal(c.event.kind, 'tournament'); c.book('nonsense'); assert.equal(c.event.kind, 'tournament');
  const old = new Career(4).save(); delete old.special; const d = new Career(0, old); assert.deepEqual(d.special, { last: 0, seen: {}, next: '' }); d.taught = true; assert.doesNotThrow(() => d.event);
});

test('the raid: a siren, then lights, then one safe hand, and only then the door', () => {
  const lengths = new Set();
  for (let s = 1; s <= 120; s++) {
    const n = new Crowd(s, withNight(TABLES.regulars, 'raid')), heat = []; playOut(n, randomFrom(s), () => false, .02, n => heat.push(n.heat));
    if (n.end !== 'raid') continue; const lights = heat.indexOf(2); lengths.add(heat.length - lights);
    assert.ok(heat.indexOf(1) >= 8 && lights - heat.indexOf(1) >= 4); assert.ok(heat.length - 1 - lights >= 2, 'one more hand is safe'); assert.equal(n.worth, 0);
  }
  assert.ok(lengths.size > 2, 'you can’t count on when');
});

test('caught by the police you lose the table, and if you had been cheating you are banned too', () => {
  for (const cheat of [false, true]) {
    const c = booked('raid'), before = c.bank, room = ROOMS.find(r => r.id === c.event.room); c.sit(room.id); if (cheat) c.moves = 1; c.night.end = 'raid';
    const out = c.finish(); assert.equal(c.bank, before - room.buyIn); assert.equal(out.ban, cheat ? BAN : 0); assert.equal(c.deeds.caught, +cheat); assert.equal(c.side, null);
  }
  const c = booked('raid'), before = c.bank; c.sit(c.event.room); c.night.cashOut(); c.finish(); assert.equal(c.bank, before); // got up in time
});

test('the tournament: blinds go up, the prizes are what everyone paid, and places are what pays', () => {
  assert.equal(stakesAt(LEVELS, 1).big, 4); assert.equal(stakesAt(LEVELS, LEVELS.every).big, 4); assert.equal(stakesAt(LEVELS, LEVELS.every + 1).big, 6); assert.equal(stakesAt(LEVELS, 999).big, LEVELS.bigs.at(-1));
  const ends = {};
  for (let s = 1; s <= 80; s++) {
    const c = booked('tournament', s), before = c.bank, room = ROOMS.find(r => r.id === c.event.room); c.sit(room.id); const n = c.night, { prizes } = n.table;
    assert.equal(prizes[0] + prizes[1], n.stacks.reduce((a, b) => a + b)); assert.deepEqual(new Set(n.stacks), new Set([NIGHT.stack]));
    playOut(n, randomFrom(s), () => false, .3, n => { assert.ok(n.g.put.every(x => x <= n.stakes.big * 20)); c.afterHand(); });
    const out = c.finish(), pays = { won: prizes[0], second: prizes[1], broke: 0 }[out.end]; ends[out.end] = (ends[out.end] || 0) + 1;
    assert.equal(c.bank, before - room.buyIn + pays * room.buyIn / NIGHT.stack); assert.equal(c.broke, +(out.end === 'broke')); assert.ok(c.hands.every(h => h.won === null));
  }
  assert.ok(ends.won && ends.second && ends.broke, JSON.stringify(ends));
});

test('getting up from a tournament, or losing the page, never pays more than you paid until second place is yours', () => {
  const c = booked('tournament'); c.sit(c.event.room); const n = c.night;
  n.stacks = [420, 200, 180, 0]; assert.equal(n.worth, NIGHT.stack); n.stacks = [60, 400, 340, 0]; assert.equal(n.worth, 60); n.stacks = [60, 740, 0, 0]; assert.equal(n.worth, n.table.prizes[1]);
  n.stacks = [420, 200, 180, 0]; c.sitting.chips = n.worth; const d = new Career(0, c.save()); assert.equal(d.bank, 5000);
});

test('a harder career still has special nights, and a raid or a tournament runs past the last bus', () => {
  for (const kind of Object.keys(NIGHTS)) for (const twist of Object.keys(TWISTS)) {
    const c = booked(kind); c.twist = twist; const room = ROOMS.find(r => r.id === c.event.room), t = c.seated(room), own = NIGHTS[kind].rules(TABLES.loud);
    assert.equal(t.night, kind); if (own.stakes) assert.deepEqual(t.stakes, own.stakes); assert.equal(!!t.hands, twist === 'bus' && own.hands !== 0);
    c.sit(room.id); playOut(c.night, randomFrom(4), () => c.night.hand >= 60, .1); assert.doesNotThrow(() => c.finish());
  }
});
