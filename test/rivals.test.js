import test from 'node:test';
import assert from 'node:assert/strict';
import { Career, ROOMS } from '../career.js';
import { TABLES, NIGHT } from '../crowd.js';
import { PEOPLE, newMemory, decide } from '../players.js';
import { deal, play, shuffled, randomFrom, viewFor, choices } from '../rules.js';
import { GRUDGES, REVENGE, withRival, rivalNews } from '../rivals.js';
import { VOICES } from '../looks.js';
import { EXTRAS } from '../climb.js';

EXTRAS.on = true; // the career as it was before the climb, which is switched off but still looked after

// A career where Marcel wants revenge at your next table.
const wronged = (who = 'marcel') => { const c = new Career(3); c.bank = 900; c.rival = { who, room: 'staff', back: 0 }; return c; };
const finish = (c, set = {}) => { Object.assign(c.night, { end: 'left' }, set); return c.finish(); };

test('everyone has a grudge of their own, with something to say about it', () => {
  assert.deepEqual(Object.keys(GRUDGES).sort(), Object.keys(PEOPLE).filter(w => w !== 'cal').sort()); // Cal is only in town for a night
  for (const [who, g] of Object.entries(GRUDGES)) { for (const k of ['want', 'plays', 'settled', 'even']) assert.ok(g[k], `${who} ${k}`); for (const k of Object.keys(g.changes)) assert.ok(k in PEOPLE[who] || ['fakes', 'trap'].includes(k), `${who} ${k}`); }
});

test('clean someone out and they are at your next table, with more chips, in place of a guest', () => {
  const c = new Career(3); c.sit('staff'); const out = finish(c, { cleaned: [2] }), who = TABLES.regulars.people[1];
  assert.deepEqual([out.rival.who, out.rival.how], [who, 'new']); assert.equal(c.rival.who, who);
  c.rival.who = 'marcel'; assert.deepEqual([...c.peopleFor(ROOMS[0])].sort(), ['lorne', 'marcel', 'tanner']);
  c.bank = 900; c.sit('staff'); const n = c.night; assert.deepEqual([...n.people.slice(1)].sort(), ['lorne', 'marcel', 'tanner']); assert.deepEqual(n.stacks, [NIGHT.stack, ...n.people.slice(1).map(w => w === 'marcel' ? REVENGE.brings : NIGHT.theirs)]);
  assert.deepEqual(TABLES.prairie.people, ['lorne', 'tanner', 'terry']); assert.ok(!TABLES.prairie.rival);
  assert.deepEqual(withRival({ ...TABLES.late, people: ['terry', 'renata', 'dot'] }, 'marcel').people, ['terry', 'marcel', 'dot']); // Dot's table, so Dot stays
  assert.deepEqual(withRival(TABLES.late, 'marcel').people, TABLES.late.people); // already sits there
});

test('beat them again and it is settled: you learn a true look, and nobody else starts one for a while', () => {
  const c = wronged(); c.sit('staff'); const seat = c.night.people.indexOf('marcel'), out = finish(c, { cleaned: [seat] });
  assert.equal(out.rival.how, 'settled'); assert.deepEqual(c.settled, ['marcel']); assert.equal(c.rival, null); assert.ok(c.tips.marcel.includes(out.rival.learned)); assert.equal(c.tips.marcel.length, 2);
  c.bank = 900; c.sit('staff'); assert.equal(finish(c, { cleaned: [1] }).rival, null);
  c.nights = c.rested; c.bank = 900; c.sit('staff'); assert.equal(finish(c, { cleaned: [1] }).rival.how, 'new');
});

test('if they clean you out you are even, and if nobody does they skip a night', () => {
  let c = wronged(); c.sit('staff'); assert.equal(finish(c, { end: 'broke', brokeBy: [c.night.people.indexOf('marcel')], stacks: [0, 1, 1, 1] }).rival.how, 'even'); assert.equal(c.rival, null);
  c = wronged(); c.sit('staff'); assert.equal(finish(c).rival.how, 'still'); assert.ok(!c.seated(ROOMS[0]).rival); c.bank = 900; c.sit('staff'); assert.equal(finish(c).rival, null); assert.equal(c.seated(ROOMS[0]).rival, 'marcel');
});

test('no rivals at a final table, and the career still saves and loads', () => {
  const c = wronged(); assert.ok(!c.seated(ROOMS.at(-1)).rival); assert.deepEqual(new Career(0, c.save()).rival, c.rival);
  const old = c.save(); delete old.rival; delete old.rested; delete old.settled; const o = new Career(0, old); assert.equal(o.rival, null); assert.deepEqual(o.settled, []); o.sit('staff');
});

test('a grudge changes how they play only while you are in the hand, and a rival learns twice as fast from what you do', () => {
  const c = wronged(); c.sit('staff'); const n = c.night; n.startHand(); const seat = n.people.indexOf('marcel');
  const [one, two] = [1, 2, 3].filter(i => i !== seat); n.g.folded[0] = false; assert.equal(n.moodOf(seat).grudge, GRUDGES.marcel.changes); assert.ok(!n.moodOf(one).grudge); n.g.folded[0] = true; assert.ok(!n.moodOf(seat).grudge);
  n.before = [200, 140, 140, 140]; n.you = [null, newMemory(), newMemory(), newMemory()]; n.watch(0, 'raise', { facingBet: false, toCall: 0, street: 0 });
  assert.ok(n.you[seat].heat > n.you[one].heat && n.you[one].heat === n.you[two].heat);
});

test('what you are told about them is true', () => {
  // After the flop, checked to them or bet at, heads up.
  const run = (who, bet, grudge) => { const random = randomFrom(41), out = []; for (let k = 0; k < 1200; k++) { const g = deal({ stacks: [140, 140], dealer: bet ? 1 : 0, deck: shuffled(random) }); play(g, { type: 'call' }); if (!g.street) play(g, { type: 'check' }); if (g.turn === 0) play(g, bet ? { type: 'raise', to: 6 } : { type: 'check' }); if (g.over || g.turn !== 1) continue; out.push([decide(who, viewFor(g, 1), newMemory(), {}, random, 40, grudge ? { grudge: GRUDGES[who].changes } : {}), choices(g)]); } return out; };
  const share = (l, f) => l.filter(f).length / l.length, bluffs = (w, grudge, bet = false) => share(run(w, bet, grudge), ([a]) => a.mind === 'bluff');
  for (const w of ['renata', 'terry', 'dot', 'marcel']) assert.ok(bluffs(w, true) > bluffs(w, false) + .05, `${w} bluffs more`);
  assert.ok(bluffs('tanner', true, true) > bluffs('tanner', false, true) + .05); assert.ok(bluffs('penny', true) < bluffs('penny', false) / 3);
  assert.ok(share(run('lorne', false, true), ([a]) => a.type === 'raise') > .2); assert.equal(share(run('lorne', false, false), ([a]) => a.type === 'raise'), 0);
  assert.ok(share(run('penny', false, true).filter(([a]) => a.mind === 'strong'), ([a]) => a.type === 'raise') > .95);
  assert.ok(bluffs('marek', true) > .15 && bluffs('ioana', true) > bluffs('ioana', false) + .1);
  assert.ok(share(run('elaine', true, true), ([a]) => a.type !== 'fold') < share(run('elaine', true, false), ([a]) => a.type !== 'fold') - .1);
  assert.ok(run('odette', false, true).filter(([a]) => a.type === 'raise').every(([a, can]) => a.to < can.raise.max));
});

test('the words after a night', () => {
  for (const who of Object.keys(GRUDGES)) for (const how of ['new', 'settled', 'even', 'still']) for (const learned of ['', 'bluff']) { const text = rivalNews({ who, how, learned }, PEOPLE[who].name, VOICES[who], { bluff: 'when bluffing' }).join(' '); assert.ok(!/undefined|null/.test(text), text); }
});

test('tonight’s goal is about someone who is really at the table', () => {
  let named = 0; for (let s = 1; s < 60; s++) { const c = new Career(s); c.taught = true; c.nights = 4; c.bank = 900; c.rival = { who: 'penny', room: 'staff', back: 0 }; const told = c.goalFor(ROOMS[0]); c.sit('staff'); assert.deepEqual(c.goal, told); if (c.goal?.who) { named++; assert.ok(c.night.people.includes(c.goal.who)); } } assert.ok(named > 5);
});
