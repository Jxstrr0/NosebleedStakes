import assert from 'node:assert/strict';
import { TABLES } from '../crowd.js';
import { withNight } from '../nights.js';
import { sit, measure } from './crowd.js';

// Poker first, people second. At a full table, outplaying people has to clearly beat waiting for cards,
// and faces have to be worth having on top. Leaving after one lucky hand must not beat staying.
export function rewardsPlay(id) {
  const table = TABLES[id], rates = measure(table, 40), n = 220;
  const night = (hero, plan) => { let up = 0; for (let i = 0; i < n; i++) up += (sit(hero, 1 + i * 7919, table, rates, null, undefined, plan).chips - 200) / 4; return up / n; };
  const patient = night('  patient'), habits = night('habits'), faces = night('reads faces'), quick = night('habits', 'any win');
  assert.ok(habits > patient + 6, `outplaying ${habits}, waiting ${patient}`);
  assert.ok(faces > patient + 9, `with faces ${faces}, waiting ${patient}`);
  assert.ok(Math.max(habits, faces) > quick + 3, `staying ${habits}, leaving early ${quick}`);
}

// A special night is still poker: outplaying people beats waiting for cards. How much depends on the night (sim/nights.js).
export function stillPoker(kind, id, by = 4) {
  const table = withNight(TABLES[id], kind), rates = measure(table, 40), n = 260;
  const night = hero => { let up = 0; for (let i = 0; i < n; i++) up += (sit(hero, 1 + i * 7919, table, rates).chips - 200) / 4; return up / n; };
  const patient = night('  patient'), faces = night('reads faces'); assert.ok(faces > patient + by && faces > 0, `reading people ${faces}, waiting ${patient}`);
}
