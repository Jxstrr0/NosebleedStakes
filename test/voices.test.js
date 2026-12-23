import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { VOICES } from '../looks.js';
import { GRUDGES } from '../rivals.js';
import { PEOPLE } from '../players.js';
import { SCENES } from '../rounds.js';

globalThis.addEventListener ??= () => {}; globalThis.document ??= { addEventListener() {} }; // sound.js listens for your first tap
const { LINES, STORY, fileFor, storyFor } = await import('../voices.js');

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
test('every line in the story scenes is heard in exactly one place', () => {
  const heard = SCENES.flatMap(s => [s.title, ...s.choices.map(c => c.then || '')]).map(storyFor).filter(Boolean).sort();
  assert.deepEqual(heard, Object.keys(STORY).map(who => `voices/${who}-story.mp3`).sort());
});
test('every recording is there, small enough for a phone, and nothing is left over', () => {
  const files = readdirSync(new URL('../voices/', import.meta.url)).sort(), wanted = Object.entries(LINES).flatMap(([who, l]) => l.map((_, i) => `${who}-${i + 1}.mp3`)).concat(Object.keys(STORY).map(who => `${who}-story.mp3`)).sort();
  assert.deepEqual(files, wanted);
  for (const f of files) assert.ok(statSync(new URL(`../voices/${f}`, import.meta.url)).size < 45000, f);
});
