import test from 'node:test';
import assert from 'node:assert/strict';
import { TABLES } from '../crowd.js';
import { CAUGHT } from '../career.js';
import { sit, measure } from '../sim/crowd.js';

// The loud table bluffs a lot. If it bluffs too much, waiting for a good hand is enough and nobody has to be outplayed.
test('the loud table can’t be beaten by just waiting', () => {
  const table = TABLES.loud, rates = measure(table, 40), n = 260;
  const night = hero => { let up = 0; for (let i = 0; i < n; i++) up += (sit(hero, 1 + i * 7919, table, rates, null).chips - 200) / 4; return up / n; };
  const patient = night('  patient'), learns = night('learns faces');
  assert.ok(learns > patient + 5, `outplaying ${learns}, waiting ${patient}`);
});

// A look at the backs earns about two big blinds and getting caught costs about 55. Twice a night has to pay, and leaning on it must not.
test('a little cheating is worth the risk, a lot of it is not', () => {
  const caught = looks => 1 - CAUGHT.slice(0, looks).reduce((a, x) => a * (1 - x), 1);
  assert.ok(caught(2) * 55 < 2 * 2, `two looks: caught ${caught(2)}`); assert.ok(caught(5) * 55 > 5 * 2 * 1.5, `five looks: caught ${caught(5)}`);
});
