import test from 'node:test';
import assert from 'node:assert/strict';
import { randomFrom } from '../rules.js';
import { Career, ROOMS } from '../career.js';
import { Crowd } from '../crowd.js';
import { newMemory, noticeMove, PEOPLE } from '../players.js';
import { FINALS, habit, watching } from '../finals.js';
import { ARRIVE, ENDINGS, LOST } from '../story.js';
import { LOOKS } from '../looks.js';
import { EXTRAS } from '../climb.js';

EXTRAS.on = true; // the career as it was before the climb, which is switched off but still looked after

const DEEDS = { clean: { honest: 9 }, crooked: { cheats: 9 }, between: {} };
const upstairs = (standing, seed = 3) => { const c = new Career(seed); c.bank = c.best = 20000; Object.assign(c.deeds, DEEDS[standing]); return c; };

test('reputation picks the final table, settled when you sit down, and winning it gives that ending', () => {
  for (const s of Object.keys(FINALS)) {
    const c = upstairs(s); assert.equal(c.standing, s); c.sit('nosebleeds'); assert.equal(c.night.table, FINALS[s]);
    c.deeds.cheats += 40; c.night.stacks[0] = 620; c.night.end = 'won';
    const out = c.finish(); assert.equal(out.ending, s); assert.deepEqual(c.endings, [s]);
    const again = new Career(0, c.save()); assert.deepEqual(again.endings, [s]); assert.equal(again.shut(ROOMS.find(r => r.id === 'nosebleeds')), '', 'you can keep playing');
  }
});

test('no ending for losing or cashing out, and losses upstairs are counted', () => {
  const c = upstairs('clean'); c.sit('nosebleeds'); c.night.stacks[0] = 0; c.night.end = 'broke'; assert.equal(c.finish().ending, ''); assert.equal(c.losses, 1);
  c.sit('nosebleeds'); c.night.stacks[0] = 300; c.night.cashOut(); assert.equal(c.finish().ending, ''); assert.equal(c.losses, 1);
});

test('a save from before the nosebleeds was built still opens', () => {
  const old = new Career(4).save(); delete old.endings; delete old.losses; const c = new Career(0, old); assert.deepEqual(c.endings, []); assert.equal(c.losses, 0);
});

test('nobody fakes at the straight table, everybody does at the other two, and a fake is always held too long', () => {
  const fakes = table => { const seen = {}; for (let s = 1; s < 60; s++) { const n = new Crowd(s, table), r = randomFrom(s); for (let h = 0; h < 6 && !n.end; h++) { const g = n.startHand(); while (!g.over) if (g.turn) { const a = n.theirs(), who = n.people[a.seat]; if (a.face.long) { seen[who] = (seen[who] || 0) + 1; assert.equal(a.face.look, n.tells[a.seat][a.mind === 'bluff' ? 'strong' : 'bluff']); } } else n.yours({ type: g.level > g.put[0] ? r() < .7 ? 'call' : 'fold' : 'check' }); } } return seen; };
  assert.deepEqual(fakes(FINALS.clean), {}); for (const t of [FINALS.crooked, FINALS.between]) assert.deepEqual(Object.keys(fakes(t)).sort(), [...t.people].sort());
});

test('Ambrose only says what he has really seen', () => {
  const m = newMemory(); assert.equal(habit(m), ''); for (let i = 0; i < 12; i++) noticeMove(m, 'fold', true); assert.equal(habit(m), 'folds');
  const w = newMemory(); for (let i = 0; i < 12; i++) noticeMove(w, 'raise', false); assert.equal(habit(w), 'wild');
});

test('the camera follows tonight’s cheating, the guard follows your reputation', () => {
  const c = upstairs('clean'); c.take('marked'); c.sit('nosebleeds'); assert.deepEqual(watching(c), { camera: 0, guard: 'easy' });
  c.moves = 2; assert.equal(watching(c).camera, 1); c.moves = 3; assert.equal(watching(c).guard, 'close');
  const d = upstairs('crooked'); d.sit('nosebleeds'); assert.equal(watching(d).guard, 'watching');
});

test('every scene has words, and looks that exist', () => {
  for (const s of Object.keys(FINALS)) { for (const w of FINALS[s].people) assert.ok(PEOPLE[w]); for (const b of [...ARRIVE[s], ...ENDINGS[s].beats]) { assert.ok(b.text); if (b.look) assert.ok(LOOKS[b.look] || ['win', 'lose'].includes(b.look), b.look); } } assert.ok(LOST.length);
});

test('the camera matches the real odds of being caught, whoever you are', () => {
  const c = new Career(3, null, 'dealer'); c.bank = c.best = 20000; c.sit('nosebleeds'); assert.equal(watching(c).camera, 1); // security already knows the dealer
});

test('after an ending where he leaves, Ambrose is due a line, and only then', () => {
  for (const [ending, due] of [['clean', 'clean'], ['between', 'between'], ['crooked', '']]) {
    const c = new Career(5), old = { ...c.save(), endings: [ending] }; delete old.left;
    assert.equal(new Career(5, old).left, due);                          // a career saved before he could come back
    assert.equal(new Career(5, { ...old, left: '' }).left, '');          // said once
    Object.assign(c, { bank: 9000, best: 9000 }); c.deeds.honest = ending === 'clean' ? 9 : 0; c.deeds.cheats = ending === 'crooked' ? 9 : 0;
    c.sit('nosebleeds'); c.night.stacks = [620, 0, 0, 0]; c.night.end = 'won'; c.finish(); assert.equal(c.left, due);
  }
});
