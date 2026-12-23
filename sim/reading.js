// The check that matters: reading a face has to clearly beat just playing good cards.
// If this goes red, the game has stopped being about people. Used by test/reading-*.test.js.
import assert from 'node:assert/strict';
import { many, measureHabits } from './table.js';

export function readingWins(who) {
  const rates = measureHabits(60, [who]), up = h => many(h, who, 400, { rates }).up, reader = up('reads faces');
  for (const h of ['good cards', '  loose', '  patient', 'habits']) { const u = up(h); assert.ok(reader > u + 7, `${who}: reads faces ${reader}%, ${h.trim()} ${u}%`); }
  assert.ok(up('all in') < 42, 'going all in every hand must stay a joke');
}
