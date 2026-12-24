import test from 'node:test';
import assert from 'node:assert/strict';
import { card } from '../rules.js';
import { Career, ROOMS } from '../career.js';
import { TABLES } from '../crowd.js';
import { FINALS } from '../finals.js';
import { GOALS, pickGoal, checkGoal } from '../goals.js';
import { EXTRAS } from '../climb.js';

EXTRAS.on = true; // the career as it was before the climb, which is switched off but still looked after

const cards = s => s.split(' ').map(card);
// A finished hand at the regulars, with only what a goal looks at. Seats: you, Renata, Dominic, Terry.
function after(o = {}) {
  const { winners = [0], shown = false, busted = [], betOn = [1, -1, -1, -1], folded = [false, true, true, true], put = [20, 20, 1, 1], mine = 'Ah Kd', theirs = '7c 2d', board = '9s 5h 3c', angry = [0, 0, 0, 0], off, twin } = o;
  return { people: [null, 'renata', 'dominic', 'terry'], betOn, angry, g: { cards: [cards(mine), cards(theirs), [], []], board: cards(board), folded, put, house: { big: 4 } }, outcome: { winners, shown, busted, off, twin } };
}
const goal = (id, who = '') => ({ id, who, count: 0, hot: [], done: false });
const does = (id, o, who) => checkGoal(goal(id, who), after(o));

test('a bluff counts only when you had nothing, bet after the flop, and nobody saw', () => {
  assert.ok(does('bluff')); assert.ok(!does('bluff', { mine: '9d Kd' })); assert.ok(!does('bluff', { shown: true })); assert.ok(!does('bluff', { betOn: [0, -1, -1, -1] })); assert.ok(!does('bluff', { winners: [1] }));
  assert.ok(does('bluff', { board: '9s 9h 3c' }), 'a pair on the board is not yours');
});

test('catching a bluff is judged by the cards they turned up', () => {
  const o = { shown: true, folded: [false, false, true, true], betOn: [-1, 2, -1, -1], mine: '9d Kd', board: '9s 5h 3c Jh Qs' };
  assert.ok(does('catch', o)); assert.ok(!does('catch', { ...o, theirs: 'Jc 2d' })); assert.ok(!does('catch', { ...o, betOn: [2, -1, -1, -1] })); assert.ok(!does('catch', { ...o, winners: [1] }));
});

test('goals about one person: their money, or sending them home', () => {
  const o = { shown: true, busted: [1], put: [60, 60, 1, 1] };
  assert.ok(does('knockout', o, 'renata')); assert.ok(!does('knockout', o, 'terry')); assert.ok(!does('knockout', { ...o, winners: [2] }, 'renata'));
  assert.ok(does('big', o, 'renata')); assert.ok(!does('big', o, 'terry')); assert.ok(!does('big', { ...o, winners: [0, 2] }, 'renata'));
});

test('steaming means they were steaming when the hand began, and counting goals add up', () => {
  const s = goal('steam'); assert.ok(!checkGoal(s, after({ angry: [0, 3, 0, 0] }))); assert.ok(checkGoal(s, after()));
  const q = goal('quietly'); for (let i = 1; i < GOALS.quietly.need; i++) assert.ok(!checkGoal(q, after())); assert.ok(checkGoal(q, after())); assert.ok(!checkGoal(q, after()), 'only once');
  assert.ok(!does('bluff', { off: true })); assert.ok(!does('knockout', { busted: [1], twin: true }, 'renata'));
});

test('every table has at least three goals, and none turns up twice running', () => {
  for (const [id, t] of Object.entries(TABLES)) {
    const seen = new Set(); for (let s = 0, last = ''; s < 200; s++) { const g = pickGoal(s, id, t.people, last); assert.notEqual(g.id, last); if (g.who) assert.ok(t.people.includes(g.who)); seen.add(last = g.id); }
    if (!FINALS[id]) assert.ok(seen.size >= 3, id);
  }
  for (const g of Object.values(GOALS)) for (const t of g.at || []) assert.ok(TABLES[t], t);
});

test('no goal on the first night or at a final table, and looking again never changes it', () => {
  const c = new Career(5); assert.equal(c.goalFor(ROOMS[0]), null); c.taught = true; c.bank = c.best = 9000;
  const was = c.goalFor(ROOMS[0]); assert.deepEqual(c.goalFor(ROOMS[0]), was); assert.deepEqual(new Career(0, c.save()).goalFor(ROOMS[0]), was);
  assert.equal(c.goalFor(ROOMS.at(-1)), null); c.sit('staff'); assert.deepEqual(c.goal, was); assert.equal(c.goals.last, was.id);
});

test('the money comes on top at the end of the night, once, even if the game was closed. Missing it costs nothing', () => {
  const sit = () => { const c = new Career(5); c.taught = true; c.sit('staff'); return c; }, tip = 20;
  const a = sit(); a.goal.done = true; a.night.end = 'left'; const out = a.finish(); assert.equal(out.tip, tip); assert.equal(out.won, 0); assert.equal(a.bank, 400 + tip);
  const b = sit(); b.goal.done = true; const back = new Career(0, b.save()); assert.ok(back.goal.done); back.night.end = 'left'; assert.equal(back.finish().tip, tip); assert.equal(back.bank, 400 + tip); const lost = b.save(); delete lost.sitting.night; const again = new Career(0, lost); assert.equal(again.bank, 400 + tip); assert.equal(new Career(0, again.save()).bank, 400 + tip);
  const m = sit(); m.night.end = 'left'; assert.equal(m.finish().tip, 0); assert.equal(m.bank, 400);
});

test('a career saved before goals still loads, even one closed in the middle of a night', () => {
  const c = new Career(4); c.taught = true; c.sit('staff'); const old = c.save(); delete old.goals; delete old.sitting.goal; delete old.sitting.night;
  const n = new Career(0, old); assert.equal(n.bank, 400); assert.deepEqual(n.goals, { done: {}, last: '' }); assert.ok(n.goalFor(ROOMS[0]));
});
