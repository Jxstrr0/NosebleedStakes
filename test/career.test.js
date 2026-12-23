import test from 'node:test';
import assert from 'node:assert/strict';
import { choices, randomFrom } from '../rules.js';
import { Career, ROOMS, EDGES, START, BAN } from '../career.js';

// Plays a night with random but legal moves.
function playNight(c, room, random, wild = .3, crooked = false) {
  const { night: n } = c.sit(room);
  while (!n.end) {
    const g = n.startHand(), total = n.before.reduce((a, b) => a + b, 0);
    while (!g.over) {
      if (g.turn) { n.theirs(); continue; }
      if (crooked && c.readBacks() === 'caught') return c.finish();
      const can = choices(g), x = random();
      n.yours(can.raise && x < wild ? { type: 'raise', to: x < wild / 3 ? can.raise.max : can.raise.min } : can.check ? { type: 'check' } : x < .6 ? { type: 'call' } : { type: 'fold' });
    }
    assert.equal([...n.stacks, ...n.outcome.busted.map(i => n.took[i])].reduce((a, b) => a + b, 0), total); assert.ok(n.outcome); c.afterHand(); if (n.hand >= 30) n.cashOut();
  }
  return c.finish();
}

test('60 careers of 25 nights: the money always adds up, and you can never get stuck', () => {
  const ends = {}; let opened = 0, shifts = 0;
  for (let s = 1; s <= 60; s++) {
    let c = new Career(s); const random = randomFrom(s + 50);
    for (let i = 0; i < 25; i++) {
      if (c.stuck) { c.shift(); shifts++; assert.ok(!c.stuck); }
      const room = ROOMS.filter(r => !c.shut(r)).at(-1), before = c.bank, out = playNight(c, room.id, random);
      assert.equal(c.bank, before + out.won); assert.ok(c.bank >= 0 && Number.isInteger(c.bank) && c.best >= c.bank);
      ends[out.end] = (ends[out.end] || 0) + 1; opened += out.opened.length;
      if (out.offer) c.take(out.offer[i % 2]);
      c = new Career(0, JSON.parse(JSON.stringify(c.save())));             // saving and loading changes nothing
    }
  }
  assert.ok(ends.won && ends.broke && ends.left && shifts, JSON.stringify({ ends, opened, shifts }));
});

test('people keep their tells for the whole career, and a new career shuffles them', () => {
  const a = new Career(4), t = JSON.stringify(a.tells); playNight(a, 'staff', randomFrom(1)); assert.equal(JSON.stringify(a.tells), t);
  assert.equal(JSON.stringify(new Career(0, a.save()).tells), t); assert.notEqual(JSON.stringify(new Career(5).tells), t);
  assert.ok(Object.values(a.notes).some(n => Object.keys(n).length), 'notes from the night are kept');
});

test('caught once: you lose the table. Caught twice in a room: you are banned for a while', () => {
  const c = new Career(9); c.bank = 5000; c.best = 5000; c.take('marked'); const random = randomFrom(3); let catches = 0;
  for (let i = 0; i < 60 && catches < 2; i++) {
    const before = c.bank, out = playNight(c, 'staff', random, .1, true);
    if (out.end !== 'caught') continue;
    catches++; assert.equal(c.bank, before - ROOMS[0].buyIn); assert.equal(out.ban, catches === 2 ? BAN : 0);
  }
  assert.equal(catches, 2); assert.equal(c.shut(ROOMS[0]), 'banned'); assert.equal(c.shut(ROOMS[1]), '');
  for (let i = 0; i < BAN; i++) { assert.equal(c.shut(ROOMS[0]), 'banned'); c.nights++; } assert.equal(c.shut(ROOMS[0]), '');
});

test('the backs only ever say high or low, and only with the edge', () => {
  const c = new Career(2); c.sit('staff'); c.night.startHand(); assert.equal(c.readBacks(), null);
  c.take('marked'); c.take('blind'); const backs = c.readBacks(); assert.equal(backs[0], null);
  backs.slice(1).forEach((b, i) => { if (b) assert.deepEqual(b, c.night.g.cards[i + 1].map(x => x >> 2 >= 8)); });
});

test('closing the page mid-night keeps your chips', () => {
  const c = new Career(3); c.sit('staff'); c.night.startHand(); c.sitting.chips = 260;
  assert.equal(new Career(0, c.save()).bank, START.bank - 200 + 260);
  assert.ok(Object.keys(EDGES).length === 4);
});

test('people remember how you bet, from night to night, and only those who saw it', () => {
  const c = new Career(6), was = JSON.stringify(c.you.ambrose); playNight(c, 'staff', randomFrom(2), .95);
  assert.ok(c.you.renata.heat > .45); assert.equal(JSON.stringify(c.you.ambrose), was);
  assert.equal(new Career(0, c.save()).you.renata.heat, c.you.renata.heat);
});

test('you can cash out between hands, never during one', () => {
  const c = new Career(7), { night: n } = c.sit('staff'); n.startHand();
  if (!n.g.over) assert.equal(n.cashOut(), null); assert.ok(n.stacks[0] > 0);
});

test('rooms open when you have earned enough, and stay open', () => {
  const c = new Career(8); assert.equal(c.shut(ROOMS[1]), 'closed'); c.bank = 900; c.sit('staff'); c.night.stacks[0] = 620; c.night.end = 'won';
  const out = c.finish(); assert.equal(c.bank, 1320); assert.deepEqual(out.opened.map(x => x.id), ['floor']); assert.ok(out.first); assert.deepEqual(out.offer, ['watch', 'marked']);
  c.bank = 50; assert.equal(c.shut(ROOMS[1]), 'short'); assert.ok(c.stuck); c.shift(); assert.equal(c.bank, 200);
});

test('reputation: honest nights and passing up a cheat count one way, cheating and getting caught the other', () => {
  const c = new Career(1); c.take('watch'); assert.equal(c.reputation, 3); c.take('marked'); c.sit('staff'); c.night.startHand(); if (!c.night.g.over) c.readBacks(); assert.ok(c.reputation < 3);
});
