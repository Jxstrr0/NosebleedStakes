import test from 'node:test';
import assert from 'node:assert/strict';
import { card } from '../rules.js';
import { blackjack, count } from '../blackjack.js';
import { trial } from '../sim/blackjack.js';

// Cards come you, dealer, you, dealer, then in the order they're needed.
const play = (text, ...moves) => { const cards = text.split(' ').map(card), g = blackjack(() => { assert.ok(cards.length, 'no card was due'); return cards.shift(); }, moves); assert.equal(cards.length, 0, 'a card was left over'); return g; };

test('aces count eleven until that would be too many', () => {
  const of = t => count(t.split(' ').map(card));
  assert.deepEqual(of('As 6d'), { total: 17, soft: true }); assert.deepEqual(of('As 6d Kc'), { total: 17, soft: false });
  assert.deepEqual(of('As Ad'), { total: 12, soft: true }); assert.deepEqual(of('As Ad 9c'), { total: 21, soft: true }); assert.equal(of('Ks Qd 2c').total, 22);
});

test('blackjack pays 3 to 2, ties with the dealer’s, and beats a plain 21', () => {
  assert.equal(play('As 9d Kd 9c').back, 2.5); assert.equal(play('As Ad Kd Kc').back, 1);
  const g = play('Ts Ad 9d Kc'); assert.ok(g.over); assert.equal(g.back, 0);       // the dealer has it, so nobody plays on
});

test('hitting, standing and going over', () => {
  assert.equal(play('Ts 9d 6d 8c Ks', 'hit').back, 0);                              // over: the dealer doesn't draw
  assert.equal(play('Ts 9d 6d 8c 5s', 'hit').back, 2);                              // 21 stands by itself
  assert.equal(play('Ts 9d 7d 8c', 'stand').back, 1); assert.equal(play('Ts 6d 3d Tc Ks', 'stand').back, 2);
  assert.equal(play('Ts 6d 8d Ac', 'stand').back, 2);                               // the dealer stands on ace-six
  assert.throws(() => play('Ts 9d 6d 8c', 'split')); assert.throws(() => play('As 9d Kd 9c', 'hit')); assert.throws(() => play('5s 9d 3d 9c 2c', 'hit', 'double')); assert.throws(() => play('Ts 9d 6d 8c', 'toString'));
});

test('doubling and splitting put more in and pay each hand by itself', () => {
  let g = play('6s 6d 5d Tc Ts Kd', 'double'); assert.equal(g.bets, 2); assert.equal(g.back, 4);
  g = play('8s 7d 8d Tc 3s Ts Kd', 'split', 'double', 'stand'); assert.equal(g.bets, 3); assert.equal(g.back, 6); // 8-3 doubled to 21, 8-T beats 17
  g = play('8s 7d 8d Tc 9s 8c Ks', 'split', 'stand', 'hit'); assert.equal(g.back, 1); // 17 ties, 16 goes over
  g = play('As 9d Ad 9c Ks 5s', 'split'); assert.ok(g.over); assert.equal(g.back, 2); // one card each, and 21 here isn't a blackjack
  assert.equal(play('8s 7d 8d Tc 8c 2d', 'split').can.split, false);
});

test('the real odds: the house keeps about half a percent from someone who plays well', () => {
  const r = trial(400000, 5), natural = 2 * 32 * 128 / (416 * 415), edge = r.edge;
  assert.ok(edge > -.002 && edge < .012, `the house keeps ${edge}`);
  assert.ok(Math.abs(r.naturals - natural * (1 - natural)) < .0015, `${r.naturals}`);
});
