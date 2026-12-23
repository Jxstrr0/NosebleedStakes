import test from 'node:test';
import assert from 'node:assert/strict';
import { card, randomFrom } from '../rules.js';
import { Career, ROOMS } from '../career.js';
import { baccarat, paid, points, shoe, visit, bet, VISIT, PAYS } from '../side.js';

const deal = text => { const cards = text.split(' ').map(card); return baccarat(() => { assert.ok(cards.length, 'no card was due'); return cards.shift(); }); };
const near = (a, b, by = 1e-5) => assert.ok(Math.abs(a - b) < by, `${a} should be ${b}`);
// A career that has just got up from a night of poker.
function after(room, bank, seed = 1, end = 'left') { const c = new Career(seed); c.bank = c.best = bank; c.sit(room); c.night.end = end; c.finish(); return c; }

test('baccarat: who draws and who wins', () => { // cards come player, banker, player, banker
  assert.equal(points(card('As')), 1); assert.equal(points(card('9s')), 9); assert.equal(points(card('Ts')), 0); assert.equal(points(card('Kd')), 0);
  assert.deepEqual(deal('9c 2c Kd 5d').totals, { player: 9, banker: 7 });            // a natural nine stops it
  assert.equal(deal('2c 9c Kd Kh').banker.length, 2); assert.equal(deal('6c 6d Kd Kh').winner, 'tie');
  assert.equal(deal('6c 5d Kd Kh 4s').winner, 'banker');                              // player stands, banker draws on five
  assert.equal(deal('2c 3d Kd Kh 8s').banker.length, 2); assert.equal(deal('2c 3d Kd Kh 9s 2s').banker.length, 3); // three draws, except against an eight
  assert.equal(deal('2c 6d Kd Kh 5s').banker.length, 2); assert.equal(deal('2c 6d Kd Kh 6s As').banker.length, 3); // six draws only against six or seven
});

test('baccarat: the real odds, from every possible hand of eight decks', () => {
  // Work through each run of six card values, weighted by how often it comes up.
  const left = Array(10).fill(32), odds = { player: 0, banker: 0, tie: 0 }, run = [], one = v => v === 0 ? card('Ts') : v === 1 ? card('As') : (v - 2) * 4; left[0] = 128;
  const go = (chance, n) => {
    if (n === 6) { let i = 0; odds[baccarat(() => run[i++]).winner] += chance; return; }
    for (let v = 0; v < 10; v++) { const p = left[v] / (416 - n); left[v]--; run[n] = one(v); go(chance * p, n + 1); left[v]++; }
  };
  go(1, 0);
  near(odds.banker, .458597); near(odds.player, .446247); near(odds.tie, .095156);
  const edge = on => Object.keys(odds).reduce((a, w) => a - odds[w] * paid(on, w), 0);
  near(edge('banker'), .010579); near(edge('player'), .012351); near(edge('tie'), .143596);
});

test('the shoe is fair, and a career’s own hands are too', () => {
  const next = shoe(randomFrom(3)), seen = Array(52).fill(0); for (let i = 0; i < 416; i++) seen[next()]++;
  assert.ok(seen.every(n => n === 8));
  const c = after('limit', 1e6), n = 40000, won = { player: 0, banker: 0, tie: 0 };
  for (let i = 0; i < n; i++) { c.side.hands = 0; won[bet(c, 'player', 20).winner]++; }
  near(won.banker / n, .4586, .01); near(won.player / n, .4462, .01); near(won.tie / n, .0952, .006);
});

test('one short visit after each night of poker, with a limit, and never when you were caught', () => {
  const c = new Career(1); assert.equal(visit(c), null); assert.throws(() => bet(c, 'player', 20));
  const d = after('floor', 5000); assert.deepEqual(visit(d), { min: 20, max: 120, left: VISIT.hands });
  for (const bad of [0, -20, 30, 140, NaN, '20x']) assert.throws(() => bet(d, 'player', bad)); assert.throws(() => bet(d, 'toString', 20));
  for (let i = 0; i < VISIT.hands; i++) bet(d, 'banker', 120);
  assert.equal(visit(d), null); d.sit('staff'); assert.equal(visit(d), null);
  assert.equal(visit(after('floor', 5000, 1, 'caught')), null);
  const e = after('staff', 5000); e.shift(); assert.equal(visit(e), null);
});

test('side games never cost you your seat at the staff game, and closing the page changes nothing', () => {
  assert.equal(visit(after('staff', ROOMS[0].buyIn)), null); assert.equal(visit(after('staff', 230)).max, 20);
  for (let s = 1; s <= 300; s++) {
    let c = after('staff', 300, s), copy = new Career(0, c.save()), can;
    while ((can = visit(c))) {
      const was = c.bank, r = bet(c, ['player', 'banker', 'tie'][s % 3], can.max);
      assert.deepEqual(bet(copy, r.on, r.amount), r); copy = new Career(0, copy.save());
      assert.equal(c.bank, was + r.won); assert.ok(Number.isInteger(c.bank) && c.bank >= ROOMS[0].buyIn);
    }
    assert.deepEqual(copy.save(), c.save());
  }
});

test('luck never opens a room, and poker money always does', () => {
  const c = after('staff', 980); c.lucky(500); assert.equal(c.bank, 1480); assert.equal(c.best, 980); assert.equal(c.shut(ROOMS[1]), 'closed');
  c.sit('staff'); c.night.stacks[0] += 20; c.night.end = 'left'; const out = c.finish(); assert.deepEqual(out.opened.map(r => r.id), ['floor']);
  const d = after('staff', 980); d.lucky(-100); d.lucky(100); assert.equal(d.best, 980); assert.equal(d.luck, 0); // losing it and winning it back is not earning
  d.lucky(300); d.bank = 0; d.earned(); assert.equal(d.luck, 0);
});

test('an older save still loads', () => {
  const old = new Career(5).save(); delete old.side; delete old.luck; delete old.dealt;
  const c = new Career(0, old); assert.equal(visit(c), null); assert.equal(c.luck, 0); assert.equal(PAYS.player, 1);
});
