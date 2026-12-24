import test from 'node:test';
import assert from 'node:assert/strict';
import { card, score, bestFive, handName } from '../rules.js';
import { TABLES } from '../crowd.js';
import { Career, KEEP } from '../career.js';
import { STARTERS } from '../starters.js';
import { TROPHIES, shelfButton, prize } from '../shelf.js';
import { EXTRAS } from '../climb.js';

EXTRAS.on = true; // the career as it was before the climb, which is switched off but still looked after

const hand = s => s.split(' ').map(card);
// Ends a hand at the staff game with these cards. You win unless it says otherwise.
function result(c, mine, board, o = {}) {
  const n = c.night; n.hand++; n.g = { cards: [hand(mine)], board: hand(board) }; n.outcome = { winners: [0], change: 40, ...o };
  return c.afterHand();
}

test('every table has a trophy, from somebody who sits there, and everyone has somewhere to keep it', () => {
  assert.deepEqual(Object.keys(TROPHIES).sort(), Object.keys(TABLES).sort());
  for (const [t, p] of Object.entries(TROPHIES)) { assert.ok(TABLES[t].people.includes(p.who), t); assert.ok(p.what && p.line && p.art); }
  for (const s of Object.values(STARTERS)) assert.ok(s.shelf.name && s.shelf.goes && s.shelf.empty);
});

test('the best five out of five, six or seven cards', () => {
  assert.equal(handName(score(bestFive(hand('As Kd 9c 9h 2s')))), 'a pair');
  assert.deepEqual(bestFive(hand('2c 9s 9d 9h Kc Ks')).sort(), hand('9s 9d 9h Kc Ks').sort());
  assert.deepEqual(bestFive(hand('3c 4h Ts Js Qs Ks As')).sort(), hand('Ts Js Qs Ks As').sort());
});

test('your best three winning hands are kept, best first, and only the ones that count', () => {
  const c = new Career(3); c.sit('staff');
  assert.equal(result(c, 'As Ad', '2c 7h 9d'), false); assert.equal(c.hands.length, 0);                  // a pair isn't worth a pin
  assert.equal(result(c, 'As Ad', '2c 2h 9d'), false); assert.equal(c.hands.length, 1);                  // two pair goes up, quietly
  assert.equal(result(c, 'As Ad', 'Ac 2h 2d', { winners: [1] }), false); assert.equal(c.hands.length, 1); // you lost
  assert.equal(result(c, 'As Ad', 'Ac 2h 2d', { twin: true }), false); assert.equal(c.hands.length, 1);   // caught with two aces
  assert.equal(result(c, 'Ks Qs', '', {}), false);                                                        // over before the flop
  assert.equal(result(c, '5s 6s', '7s 8s 9s'), true); assert.equal(result(c, '5h 6h', '7h 8h 9h'), false); // the first one stays ahead
  result(c, 'As Ad', 'Ac 2h 2d'); assert.equal(c.hands.length, KEEP);
  assert.deepEqual(c.hands.map(h => handName(score(h.cards))), ['a straight flush', 'a straight flush', 'a full house']); assert.deepEqual(c.hands[0].cards, hand('5s 6s 7s 8s 9s'));
  assert.equal(c.hands[0].won, 40); assert.deepEqual(new Career(0, c.save()).hands, c.hands);
});

test('a career from before the shelf loads, with trophies for the tables it already beat', () => {
  const old = new Career(8).save(); delete old.hands; old.beaten = ['staff', 'loud'];                     // the oldest saves named the room
  const c = new Career(0, old); assert.deepEqual(c.hands, []); assert.match(shelfButton(c), /2 of 10/);
  assert.match(prize(c, 'loud'), /Dominic’s lighter/);
});
