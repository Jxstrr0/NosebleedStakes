import test from 'node:test';
import assert from 'node:assert/strict';
import { Career, ROOMS } from '../career.js';
import { PEOPLE, decide } from '../players.js';
import { STARTERS } from '../starters.js';
import { Crowd, TABLES } from '../crowd.js';
import { viewFor } from '../rules.js';
import { SCENES, TURNS, EVERY, choose, place, price, turnNow, turnWords, newRounds, whoCame } from '../rounds.js';
import { FRIENDS, FOES } from '../story.js';
import { EXTRAS } from '../climb.js';

EXTRAS.on = true; // the career as it was before the climb, which is switched off but still looked after

// A career a few nights in, where you've met everyone.
const known = (seed = 3, who) => { const c = new Career(seed, null, who); c.nights = 4; c.taught = true; c.bank = c.best = 2500; for (const w in PEOPLE) c.tips[w] = [PEOPLE[w].tip ?? 'bluff']; return c; };

test('every scene can be walked past: the last choice is free, changes nothing and says nothing', () => {
  for (const s of SCENES) {
    const c = known(), was = c.save(), out = choose(c, s, s.choices.length - 1), now = c.save();
    assert.deepEqual(out, { clue: null, text: [] }, s.id); delete now.rounds; delete was.rounds; assert.deepEqual(now, was, s.id);
    assert.deepEqual(c.rounds, { ...newRounds(), seen: { [s.id]: s.choices.length - 1 }, last: 4 }, s.id);
  }
});

test('scenes are short, and everyone has their own way of coming across them', () => {
  for (const s of SCENES) {
    for (const who in STARTERS) assert.ok(place(known(3, who), s), `${s.id} ${who}`);
    assert.ok(`${s.text}`.split(' ').length <= 45, `${s.id} is too long`); assert.ok(s.choices.length <= 4);
    s.choices.forEach((p, i) => { if (p.turn) { assert.ok(TURNS[p.turn] && p.recall, `${s.id}: ${p.say}`); assert.ok(turnWords(s.who, [p.turn, s.id, i]).every(Boolean)); } });
  }
});

test('a look you’re told about is that person’s true one in this career, and goes in your notes', () => {
  let clues = 0;
  for (let seed = 1; seed <= 20; seed++) for (const s of SCENES) s.choices.forEach((p, i) => {
    const c = known(seed), tells = JSON.stringify(c.tells), { clue } = choose(c, s, i); assert.equal(JSON.stringify(c.tells), tells); if (!clue) return;
    clues++; assert.ok(c.tips[clue.who].includes(clue.kind)); assert.ok(c.tells[clue.who][clue.kind]);
  });
  assert.ok(clues);
});

test('scenes leave a night or more between them, never repeat, and only feature somebody you could sit with next', () => {
  const c = new Career(5); assert.equal(c.scene, null); c.nights = 1; assert.equal(c.scene, null, 'not before the lesson is over'); c.taught = true; c.tips.terry = ['bluff'];
  const first = c.scene; assert.equal(first.id, 'cab'); assert.equal(c.scene, first); choose(c, first, 0); assert.equal(c.scene, null); c.nights += EVERY;
  const d = known(); const seen = [];
  for (let i = 0; i < 200; i++) { d.nights++; d.visits.staff = d.visits.floor = d.visits.limit = i; d.bank = 2500; const s = d.scene; if (!s) continue; assert.ok(!s.who || d.sittable.some(r => d.peopleFor(r).includes(s.who))); seen.push(s.id); choose(d, s, 0); d.rounds.due = {}; }
  assert.equal(new Set(seen).size, seen.length); assert.ok(seen.length >= SCENES.length * .6, `${seen.length}`); // the rest need a crooked edge, another character or a different choice
});

test('what you did is paid back the next time you sit with them, once, and never at a final table or over a grudge', () => {
  const c = known(); choose(c, SCENES[0], 0); assert.deepEqual(c.rounds.due.terry, ['trusts', 'cab', 0]);
  const again = new Career(0, c.save()); assert.equal(again.tableFor(ROOMS[0]), 'regulars'); again.sit('staff');
  assert.deepEqual(again.night.table.turns, { terry: ['trusts', 'cab', 0] }); assert.deepEqual(again.rounds.due, {}); assert.equal(TABLES.regulars.turns, undefined);
  const top = known(); top.bank = top.best = 9000; top.rounds.due.terry = ['trusts', 'cab', 0]; top.sit('nosebleeds'); assert.equal(top.night.table.turns, undefined); assert.ok(top.rounds.due.terry);
  const foe = known(); foe.rounds.due.terry = ['trusts', 'cab', 0]; foe.rival = { who: 'terry', room: 'staff', back: 0 }; foe.sit('staff'); assert.deepEqual(foe.night.table.turns, {}); assert.ok(foe.rounds.due.terry);
});

test('somebody who trusts you lets go of more hands when you bet, and somebody who doesn’t calls more', () => {
  const folds = turn => { let n = 0; for (let s = 1; s <= 1500; s++) {
    const table = { ...TABLES.regulars, turns: turn ? { terry: [turn] } : {} }, t = new Crowd(s, table), g = t.startHand(), i = 3;
    const view = { ...viewFor(g, i), facingBet: true, bettor: 0, raises: 1, foes: 1, seated: 4, street: 1, board: [], pot: 40, toCall: 14, can: { fold: true, call: 14 } };
    n += decide('terry', view, t.you[i], {}, t.random, 30, { ...table.mood, grudge: turnNow(table, 'terry', true) }).type === 'fold';
  } return n; };
  const usual = folds(''), trusts = folds('trusts'), doubts = folds('doubts'); assert.ok(trusts > usual * 1.08 && doubts < usual * .92, JSON.stringify({ usual, trusts, doubts }));
  assert.equal(turnNow({ turns: { terry: ['trusts'] } }, 'terry', false), null, 'only when it’s your bet');
});

test('it’s pocket money: it never opens a room, and never costs you your seat', () => {
  const c = known(); c.bank = c.best = 990; const s = SCENES.find(s => s.id === 'ashtray'); choose(c, s, 1); assert.ok(c.bank > 990); assert.equal(c.best, 990);
  const poor = known(); poor.bank = 210; assert.throws(() => choose(poor, SCENES[0], 0)); choose(poor, SCENES[0], 2);
  for (const s of SCENES) for (const p of s.choices) assert.ok(Math.abs(price(known(), p)) <= 300);
});

test('follow-ups only come after the choice they follow, and some scenes belong to one character', () => {
  for (const s of SCENES.filter(s => s.after)) { const [id, i] = s.after, first = SCENES.find(x => x.id === id); assert.ok(first.choices[i] && i < first.choices.length - 1 && SCENES.indexOf(first) < SCENES.indexOf(s), s.id); }
  const all = (who, i) => { const c = known(3, who), ids = []; for (let k = 0; k < 200; k++) { c.nights++; c.visits.staff = c.visits.floor = c.visits.limit = k; c.bank = 3000; const s = c.scene; if (s) { ids.push(s.id); choose(c, s, Math.min(i, s.choices.length - 1)); c.rounds.due = {}; } } return ids; };
  assert.ok(all('cleaner', 0).includes('friday') && !all('cleaner', 0).includes('watch')); assert.ok(all('cleaner', 1).includes('watch') && !all('cleaner', 1).includes('friday'));
  assert.ok(all('priest', 0).includes('confession') && !all('priest', 0).includes('cards') && !all('cleaner', 0).includes('confession'));
});

test('the ending has your best friend and whoever you did wrong, and nobody if you kept to yourself', () => {
  const c = known(); assert.deepEqual(whoCame(c, FRIENDS, FOES), []); c.rounds.trust = { terry: 1, dot: 2, tanner: -2, penny: -1 };
  assert.deepEqual(whoCame(c, FRIENDS, FOES).map(b => b.text), [FRIENDS.dot, FOES.tanner]);
  for (const w of new Set(SCENES.map(s => s.who))) if (w && w !== 'ambrose') assert.ok(FRIENDS[w] && FOES[w], w);
});

test('time alone with the cards gives one unseen look at the backs, on the next night only', () => {
  const c = known(); choose(c, SCENES.find(s => s.id === 'cards'), 1); c.sit('staff'); c.night.startHand(); if (!c.night.g.over) { assert.ok(c.readBacks()); assert.equal(c.deeds.cheats, 0); assert.equal(c.readBacks(), null); }
  c.night.end = 'left'; c.finish(); c.sit('staff'); assert.equal(c.reads, 0);
});

test('tell the police about the game, and they come', () => {
  const c = known(), s = SCENES.find(s => s.id === 'police'); assert.ok(s.when(c)); choose(c, s, 1); c.nights++;
  assert.equal(c.special.next, 'raid'); assert.ok(!s.when(c)); assert.ok(c.sittable.some(r => c.seated(r).night === 'raid'));
});

test('a camera turned away hides one crooked move, on the next night only', () => {
  const c = known(); c.edges = ['marked']; choose(c, SCENES.find(s => s.id === 'monitors'), 1); c.sit('staff'); assert.equal(c.danger, -1); c.night.end = 'left'; c.finish(); c.sit('staff'); assert.equal(c.danger, 0);
});

test('a career saved before there were scenes still loads', () => {
  const old = known().save(); delete old.rounds; const c = new Career(0, old); assert.deepEqual(c.rounds, newRounds()); assert.equal(typeof c.reputation, 'number'); c.sit('staff');
});
