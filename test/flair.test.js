import test from 'node:test';
import assert from 'node:assert/strict';
import { ENTRANCE, inOrder } from '../flair.js';
import { HANDS, RANKS } from '../rules.js';

const id = c => '23456789TJQKA'.indexOf(c[0]) * 4 + 'cdhs'.indexOf(c[1]), order = cards => inOrder(cards.split(' ').map(id)).map(c => '23456789TJQKA'[c >> 2]).join('');

test('the winning five land in an order that shows the hand', () => {
  assert.equal(RANKS.length, 13);
  assert.equal(order('7c 5d 6h 9s 8c'), '56789');
  assert.equal(order('Ac 2d 3h 5s 4c'), 'A2345'); // an ace at the bottom
  assert.equal(order('Ac Kd Qh Ts Jc'), 'TJQKA');
  assert.equal(order('4c 9d 4h 9s 9c'), '99944');
  assert.equal(order('4c 4d Ah 4s 4h'), '4444A');
  assert.equal(order('4c 4d Ah Ks Kh'), 'KK44A');
});
test('every rare hand gets its own entrance, by the name rules.js gives it', () => {
  assert.deepEqual(Object.keys(ENTRANCE).sort(), HANDS.slice(4).sort());
});
