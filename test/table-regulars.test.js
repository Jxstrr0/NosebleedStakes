import test from 'node:test';
import assert from 'node:assert/strict';
import { TABLES } from '../crowd.js';
import { sit, measure } from '../sim/crowd.js';

// Poker first, people second. At a full table, outplaying people has to clearly beat waiting for cards,
// and faces have to be worth having on top. Leaving after one lucky hand must not beat staying.
test('a full table rewards playing the people, not waiting for cards', () => {
  const table = TABLES.regulars, rates = measure(table, 40), n = 220;
  const night = (hero, plan) => { let up = 0; for (let i = 0; i < n; i++) up += (sit(hero, 1 + i * 7919, table, rates, null, undefined, plan).chips - 200) / 4; return up / n; };
  const patient = night('  patient'), habits = night('habits'), faces = night('reads faces'), quick = night('habits', 'any win');
  assert.ok(habits > patient + 6, `outplaying ${habits}, waiting ${patient}`);
  assert.ok(faces > patient + 9, `with faces ${faces}, waiting ${patient}`);
  assert.ok(Math.max(habits, faces) > quick + 3, `staying ${habits}, leaving early ${quick}`);
});
