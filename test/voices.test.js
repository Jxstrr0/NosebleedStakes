import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { VOICES } from '../looks.js';
import { GRUDGES } from '../rivals.js';
import { PEOPLE } from '../players.js';

globalThis.addEventListener ??= () => {}; globalThis.document ??= { addEventListener() {} }; // sound.js listens for your first tap
const { LINES, fileFor } = await import('../voices.js');

// Someone new can sit down before they've been recorded: they're just quiet. Once they have a voice, it has to be complete.
const voiced = Object.keys(PEOPLE).filter(who => LINES[who]);
test('everything a regular with a voice says at the table has a recording, in the same words', () => {
  assert.ok(voiced.length >= 10);
  for (const who of voiced) {
    const v = VOICES[who], g = GRUDGES[who], lines = [v.hello, ...v.win, ...v.lose, v.show, v.hot, ...Object.values(v.habits || {}), g.want, g.settled, g.even].filter(Boolean);
    for (const line of lines) assert.ok(fileFor(who, line), `${who}: ${line}`);
    assert.equal(LINES[who].length, new Set(lines).size, `${who} has a recording nobody uses`);
  }
});
test('the dealer can name everyone who has a voice', () => { for (const who of voiced) assert.ok(fileFor('dealer', `${PEOPLE[who].name} takes it.`), who); });
test('every recording is there, small enough for a phone, and nothing is left over', () => {
  const files = readdirSync(new URL('../voices/', import.meta.url)).sort(), wanted = Object.entries(LINES).flatMap(([who, l]) => l.map((_, i) => `${who}-${i + 1}.mp3`)).sort();
  assert.deepEqual(files, wanted);
  for (const f of files) assert.ok(statSync(new URL(`../voices/${f}`, import.meta.url)).size < 45000, f);
});
