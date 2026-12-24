import test from 'node:test';
import assert from 'node:assert/strict';
import { choices, randomFrom } from '../rules.js';
import { Career, ROOMS, EDGES, START, SHIFT, BAN, SPARE_ACE } from '../career.js';
import { PEOPLE, newMemory, noticeShow } from '../players.js';
import { TABLES, TEMPER } from '../crowd.js';
import { EXTRAS } from '../climb.js';

EXTRAS.on = true; // the career as it was before the climb, which is switched off but still looked after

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
      assert.equal(c.bank, before + out.won + out.tip); assert.ok(c.bank >= 0 && Number.isInteger(c.bank) && c.best >= c.bank);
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

test('the backs only ever name the ranks, high one first, and only with the edge', () => {
  const c = new Career(2); c.sit('staff'); c.night.startHand(); assert.equal(c.readBacks(), null);
  c.take('marked'); c.take('blind'); const backs = c.readBacks(); assert.equal(backs[0], null);
  backs.slice(1).forEach((b, i) => { if (b) assert.deepEqual(b, c.night.g.cards[i + 1].map(x => x >> 2).sort((a, b) => b - a)); });
});

test('a night from before seats were kept still pays your chips', () => { // closing the game now keeps your seat: resume.test.js
  const c = new Career(3); c.sit('staff'); c.night.startHand(); const old = c.save(); delete old.sitting.night; old.sitting.chips = 260;
  assert.equal(new Career(0, old).bank, START.bank - 200 + 260);
  assert.ok(Object.values(EDGES).every(e => e.name && e.does && ['clean', 'crooked'].includes(e.kind)));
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
  c.bank = 50; assert.equal(c.shut(ROOMS[1]), 'short'); assert.ok(c.stuck); c.shift(); assert.equal(c.bank, SHIFT.bank);
});

test('reputation: honest nights and passing up a cheat count one way, cheating and getting caught the other', () => {
  const c = new Career(1); c.take('watch'); assert.equal(c.reputation, 3); c.take('marked'); c.sit('staff'); c.night.startHand(); if (!c.night.g.over) c.readBacks(); assert.ok(c.reputation < 3);
});

// Sits down with the edges you ask for, at the start of a hand where it's your turn.
function yourTurn(seed, ...edges) {
  for (let s = seed; ; s++) { const c = new Career(s); edges.forEach(e => c.take(e)); c.sit('staff'); const g = c.night.startHand(); while (!g.over && g.turn) c.night.theirs(); if (!g.over) return c; }
}

test('tables take turns in a room, and each one is beaten by itself', () => {
  const c = new Career(8), seen = [];
  for (let i = 0; i < 4; i++) { c.bank = 900; seen.push(c.tableFor(ROOMS[0])); c.sit('staff'); for (const w of TABLES[seen[i]].stays) assert.ok(c.night.people.includes(w), w); c.night.stacks[0] = 620; c.night.end = 'won'; const out = c.finish(); assert.equal(out.first, i < 3); if (out.offer) c.take(out.offer[0]); }
  assert.deepEqual(seen, ['regulars', 'prairie', 'late', 'regulars']); assert.deepEqual(c.beaten, ['regulars', 'prairie', 'late']);
  for (const r of ROOMS) for (const t of r.tables) for (const w of TABLES[t].people) assert.ok(PEOPLE[w], w);
});

test('who sits together changes every night, but not when you look again, and a table keeps its own people', () => {
  const c = new Career(8), groups = new Set(); assert.deepEqual(c.peopleFor(ROOMS[0]), TABLES.regulars.people); // the first night is always the same
  for (c.nights = 1; c.nights < 60; c.nights++) for (const r of ROOMS.slice(0, 3)) {
    c.visits[r.id] = c.nights; const people = c.peopleFor(r), t = TABLES[c.tableFor(r)]; assert.deepEqual(people, c.peopleFor(r));
    assert.equal(new Set(people).size, 3); for (const w of t.stays) assert.ok(people.includes(w)); for (const w of people) assert.ok(r.people.includes(w), w); groups.add([...people].sort().join());
  }
  assert.ok(groups.size > 25, `${groups.size} different groups`); assert.deepEqual(TABLES.regulars.people, ['renata', 'dominic', 'terry']); // the daily table needs these left alone
  c.best = 9e3; assert.deepEqual(c.peopleFor(ROOMS[3]), TABLES[c.standing].people); // and so do the final ones
});

test('a new pair of edges for each table, then a second chance at the ones you passed up', () => {
  const c = new Career(3), got = [];
  for (const [room, n] of [['staff', 2], ['floor', 2], ['limit', 2]]) for (let i = 0; i < n; i++) { c.bank = c.best = 9000; c.sit(room); c.night.end = 'won'; const o = c.finish().offer; assert.deepEqual(o.map(e => EDGES[e].kind), ['clean', 'crooked']); assert.ok(!o.some(e => c.has(e))); c.take(o[i]); got.push(o[i]); }
  assert.equal(new Set(got).size, 6);
});

test('a career saved before the new tables and people still loads', () => {
  const old = new Career(4).save(); delete old.visits; old.beaten = ['staff']; for (const w of ['dot', 'marcel', 'odette', 'penny', 'lorne', 'tanner']) { delete old.tells[w]; delete old.notes[w]; delete old.you[w]; }
  const c = new Career(0, old); assert.deepEqual(c.beaten, ['regulars']); assert.ok(c.tells.dot.bluff && c.you.penny);
  assert.deepEqual(new Career(0, old).tells, c.tells); c.sit('staff');
});

test('the breaker: the hand never happened, once a night', () => {
  const c = yourTurn(5, 'breaker', 'blind'), n = c.night, before = [...n.before]; assert.equal(c.tripBreaker(), 'off');
  assert.deepEqual(n.stacks, before); assert.ok(n.g.over && !n.end); assert.equal(n.outcome.change, 0); c.afterHand();
  n.startHand(); assert.equal(c.tripBreaker(), null);
});

test('the spare ace: takes your lower card, and gives you away only if you win while the real one is showing', () => {
  let safe = 0, twin = 0;
  for (let s = 1; s < 400; s++) {
    const c = yourTurn(s * 50, 'ace', 'blind'), n = c.night, was = [...n.g.cards[0]], k = c.swapAce(); if (k === null) { assert.ok(was.includes(SPARE_ACE) || n.g.board.includes(SPARE_ACE)); continue; }
    assert.equal(n.g.cards[0][k], SPARE_ACE); assert.ok(was[k] >> 2 <= was[1 - k] >> 2);
    while (!n.g.over) { if (n.g.turn) n.theirs(); else n.yours({ type: choices(n.g).check ? 'check' : 'call' }); }
    const two = n.g.result.shown && n.g.result.winners.includes(0) && [...n.g.board, ...n.g.cards.filter((h, i) => i && !n.g.folded[i]).flat()].includes(SPARE_ACE);
    assert.equal(n.end === 'caught', two); if (!two) { safe++; continue; }
    twin++; const out = c.finish(); assert.equal(out.how, 'twin'); assert.equal(out.chips, 0);
  }
  assert.ok(safe > 100 && twin > 10, `${safe} ${twin}`);
});

test('money in your shoe: one more buy-in, once a night, and the sums still work', () => {
  const c = new Career(6); c.take('shoe'); c.bank = 700; c.sit('staff'); c.night.startHand(); c.night.stacks[0] = 0; c.night.end = 'broke';
  assert.ok(c.buyBack()); assert.equal(c.bank, 300); assert.equal(c.night.end, null); assert.equal(c.night.stacks[0], 200);
  c.night.end = 'broke'; assert.ok(!c.canBuyBack); c.night.end = 'left'; const out = c.finish(); assert.equal(out.won, -200); assert.equal(c.bank, 500);
});

test('showing a good hand makes them believe you, and showing a bluff makes them call', () => {
  const good = newMemory(), bluff = newMemory(), was = newMemory(); noticeShow(good, true); noticeShow(bluff, false);
  assert.ok(good.heat < was.heat && good.honest > was.honest); assert.ok(bluff.heat > was.heat && bluff.honest < was.honest);
  for (const w of ['renata', 'marcel', 'odette', 'penny']) assert.ok(PEOPLE[w].nerve(good) < PEOPLE[w].nerve(bluff), w);
});

test('a hothead who loses a real pot is angry for a few hands, then cools off', () => {
  let c, n, seat = 0, tries = 0;
  do { c = new Career(100 + tries++); c.visits.staff = 2; c.sit('staff'); n = c.night; for (let h = 0; h < 25 && !n.end && !seat; h++) { const g = n.startHand(); while (!g.over) g.turn ? n.theirs() : n.yours({ type: choices(g).check ? 'check' : 'call' }); seat = n.outcome.angry[0] || 0; } } while (!seat);
  assert.equal(n.people[seat], 'marcel'); assert.ok(n.before[seat] - n.stacks[seat] >= TEMPER.pot); assert.equal(n.angry[seat], TEMPER.hands);
});
