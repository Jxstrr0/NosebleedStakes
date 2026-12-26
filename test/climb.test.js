// The climb: plain cash games, who you've beaten, and careers saved before it (climb.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Career, ROOMS, EDGES } from '../career.js';
import { TABLES } from '../crowd.js';
import { EXTRAS, LEVEL, STACK, HOME, cashGame, ending, ownerOf, stakes } from '../climb.js';
import { STARTERS } from '../starters.js';
import { choices } from '../rules.js';

const again = c => new Career(0, JSON.parse(JSON.stringify(c.save()))), room = id => ROOMS.find(r => r.id === id);
const old = make => { EXTRAS.on = true; try { return make(); } finally { EXTRAS.on = false; } }; // a career played before the climb
const ready = (o = {}) => Object.assign(new Career(5), { taught: true, nights: 3, bank: 9000, best: 9000 }, o);
const playOut = n => { while (!n.end) { const g = n.startHand(); while (!g.over) g.turn ? n.theirs() : n.yours({ type: choices(g).check ? 'check' : 'fold' }); if (n.hand > 60) n.cashOut(); } };
const sendHome = (c, seats) => { const n = c.night; n.cleaned = seats; n.end = 'left'; return c.finish(); };

test('every room is a plain cash game: two blinds, no ante, no cap, 100 big blinds, and better players as you climb', () => {
  assert.equal(EXTRAS.on, false);
  assert.deepEqual(ROOMS.map(r => stakes(r)), ['$1/$2', '$3/$6', '$8/$16', '$25/$50']);
  const levels = ROOMS.map(r => LEVEL[r.id]); assert.deepEqual(levels, [...levels].sort((a, b) => a - b));
  for (const r of ROOMS) { const c = ready(); c.sit(r.id); const t = c.night.table; assert.ok(t.deep); assert.equal(t.stakes.ante, 0); assert.ok(t.stakes.limit > 1e6); assert.deepEqual(c.night.stacks, [STACK, STACK, STACK, STACK]); assert.equal(STACK, 100 * t.stakes.big);
    const g = c.night.startHand(); assert.equal(g.put.reduce((a, b) => a + b, 0), 3); }
});
test('nothing else goes on: no goals, scenes, special nights, edges, cheating or bans', () => {
  const c = old(() => { const c = ready({ nights: 6, edges: Object.keys(EDGES), offer: ['show', 'marked'], banned: { floor: 99 }, deeds: { honest: 0, passed: 0, cheats: 40, caught: 3 } }); c.book('raid'); return again(c); });
  assert.equal(c.event, null); assert.equal(c.scene, null); assert.equal(c.shut(room('floor')), '');
  for (const r of ROOMS) assert.equal(c.goalFor(r), null);
  c.sit('staff'); c.night.startHand(); for (const e in EDGES) assert.ok(!c.can(e), e); assert.ok(!c.canRead); assert.equal(c.readBacks(), null); assert.equal(c.tripBreaker(), null); assert.equal(c.swapAce(), null);
  assert.equal(c.edges.length, Object.keys(EDGES).length); // still in the save, for later
});
test('sending someone home puts them on your list once, and the owner of a table takes the table with them', () => {
  const c = ready(); c.sit('staff'); const n = c.night, own = n.people.indexOf(ownerOf(n.table)), other = [1, 2, 3].find(i => i !== own), table = c.table, who = n.people[other];
  let out = sendHome(c, [other]); assert.deepEqual(out.beat, [who]); assert.ok(!c.beaten.includes(table)); assert.equal(out.offer, null);
  c.visits.staff--; c.sit('staff'); out = sendHome(c, [c.night.people.indexOf(ownerOf(c.night.table))]); assert.ok(c.beaten.includes(table)); assert.ok(out.first);
  c.visits.staff--; c.sit('staff'); out = sendHome(c, [c.night.people.indexOf(ownerOf(c.night.table))]); assert.deepEqual(out.beat, []); assert.equal(new Set(c.beat).size, c.beat.length);
  assert.deepEqual(again(c).beat, c.beat);
});
test('people go home at a quarter of what they brought, and Ambrose at two thirds', () => {
  const c = ready(); c.sit('staff'); assert.equal(c.night.table.leaves, HOME + 1);
  const top = ready(); top.sit('nosebleeds'); assert.equal(top.night.table.boss, 'ambrose'); assert.equal(top.night.table.quits, 133);
});
test('beating Ambrose is the ending, told with your own climb', () => {
  const c = ready({ beat: ['tanner'], broke: 2 }); c.sit('nosebleeds'); c.night.end = 'won'; c.night.cleaned = [c.night.people.indexOf('ambrose')]; const out = c.finish();
  assert.ok(out.ending); assert.ok(c.beat.includes('ambrose')); const words = JSON.stringify(ending(c)); assert.match(words, /4 nights/); assert.match(words, /2 people beaten/); assert.match(words, /Broke 2 times/); assert.doesNotMatch(words, /undefined|NaN/);
  const more = again(c); more.sit('nosebleeds'); playOut(more.night); more.finish(); // and you can keep playing
});
// Ambrose is sent home first, by you or by somebody else, and then you send the other two home with one all in.
function lastTwo(c, mine) {
  c.sit('nosebleeds'); const n = c.night, boss = n.people.indexOf('ambrose'), others = [1, 2, 3].filter(i => i !== boss); if (mine) n.cleaned.push(boss); n.stacks[boss] = 0; n.stacks[0] = 500; for (const i of others) n.stacks[i] = 1;
  for (let h = 0; !n.end; h++) { assert.ok(h < 400); const g = n.startHand(); while (!g.over) g.turn ? n.theirs() : n.yours({ type: choices(g).check ? 'check' : 'call' }); if (!n.stacks[0]) n.stacks[0] = 500; }
  return n;
}
test('clearing the top table without sending Ambrose home yourself is an ordinary good night', () => {
  for (const twist of ['', 'empty', 'grudges', 'masks', 'bus']) {
    const c = Object.assign(new Career(5, null, 'cleaner', twist), { taught: true, nights: 3, bank: 9000, best: 9000 }), n = lastTwo(c, false);
    assert.equal(n.end, 'left', twist); assert.deepEqual(n.stacks.slice(1), [0, 0, 0]); const chips = n.stacks[0], out = c.finish();
    assert.equal(out.ending, ''); assert.deepEqual(c.endings, []); assert.equal(c.owed, ''); assert.ok(!out.first); assert.ok(!c.beaten.includes('clean')); assert.ok(!c.beat.includes('ambrose')); assert.equal(c.bank, 4000 + chips * 25);
    c.bank = 9000; c.sit('nosebleeds'); assert.ok(c.night.people.includes('ambrose'));
  }
  const c = ready(), n = lastTwo(c, true); assert.equal(n.end, 'won'); assert.ok(c.finish().ending); // you did it, so it's the ending
  const b = ready(); b.sit('staff'); b.night.stacks = [600, 0, 0, 0]; assert.ok(b.night.beaten); // no boss downstairs: being the last one left is still beating the table
});
test('a night the old version saved as won, with Ambrose sent home by somebody else, comes back as an ordinary one', () => {
  const c = ready(), n = lastTwo(c, false); n.end = 'won'; const now = again(c); assert.ok(now.night); assert.equal(now.night.end, 'left'); assert.equal(now.finish().ending, '');
  const d = ready(); lastTwo(d, true); assert.ok(again(d).finish().ending);
});
test('a career from before the climb keeps its money, its rooms and everyone it had beaten', () => {
  const c = old(() => ready({ beaten: ['prairie', 'late'], bank: 1234, best: 2100 })), s = JSON.parse(JSON.stringify(c.save())); delete s.beat;
  const now = new Career(0, s); assert.equal(now.bank, 1234); assert.equal(now.shut(room('limit')), 'short'); assert.deepEqual([...now.beat].sort(), ['prairie', 'late'].map(t => ownerOf(TABLES[t])).sort());
  now.sit('staff'); playOut(now.night); now.finish();
});
test('a night left half done under the old rules is finished under them, and the next one is a cash game', () => {
  const c = old(() => { const c = ready({ edges: ['marked', 'shoe'] }); c.sit('staff'); c.night.startHand(); while (c.night.g.turn) c.night.theirs(); return c; }), saved = JSON.parse(JSON.stringify(c.save()));
  const now = new Career(0, saved); assert.ok(now.night); assert.ok(!now.night.table.deep); assert.equal(now.night.table.stakes?.ante, c.night.table.stakes?.ante); assert.deepEqual(now.night.stacks, c.night.stacks);
  const g = now.night.g; while (!g.over) g.turn ? now.night.theirs() : now.night.yours({ type: choices(g).check ? 'check' : 'fold' }); now.afterHand(); playOut(now.night); now.finish();
  now.bank = 2000; now.sit('staff'); assert.ok(now.night.table.deep);
});
test('close a cash game at any move and it’s the same night', () => {
  const c = ready(); c.sit('floor'); const n = c.night; for (let h = 0; h < 4 && !n.end; h++) { const g = n.startHand(); while (!g.over) { const b = again(c); assert.deepEqual(b.save(), c.save()); g.turn ? (b.night.theirs(), n.theirs(), assert.deepEqual(b.save(), c.save())) : n.yours({ type: choices(g).check ? 'check' : 'call' }); } c.afterHand(); }
});
test('every way to start a career can play a night of it, and the last bus plays for double', () => {
  for (const who of Object.keys(STARTERS)) for (const twist of ['', 'empty', 'grudges', 'masks', 'bus']) { const c = new Career(7, null, who, twist), r = ROOMS.find(r => !c.shut(r)); c.sit(r.id); assert.ok(c.night.table.deep, who); assert.equal(c.night.table.stakes.big, twist === 'bus' ? 4 : 2); playOut(c.night); c.finish(); }
  assert.equal(cashGame({ ...TABLES.late, hands: 15 }, room('staff')).stakes.small, 2);
});
