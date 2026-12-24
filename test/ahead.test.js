// Acting ahead (ahead.js): a move picked early is always allowed, and never costs a chip that wasn't agreed to.
import test from 'node:test';
import assert from 'node:assert/strict';
import { deal, play, choices, shuffled, randomFrom, toCall } from '../rules.js';
import { aheadFor, aheadMove } from '../ahead.js';
import { Career } from '../career.js';
import { openChrome, skip } from './chrome.js';

const HOUSES = [{ small: 1, big: 2, ante: 0, limit: Infinity }, { small: 2, big: 4, ante: 1, limit: 80 }];
const anyMove = (g, r) => { const can = choices(g), x = r(); if (can.raise && x < .3) return { type: 'raise', to: r() < .2 ? can.raise.max : can.raise.min }; return { type: can.check ? 'check' : x < .5 ? 'fold' : 'call' }; };

test('over thousands of hands, a move picked ahead costs what it said or is called off', () => {
  const r = randomFrom(11), used = { pass: 0, check: 0, call: 0 }, off = { check: 0, call: 0 };
  for (let k = 0; k < 6000; k++) {
    const g = deal({ stacks: [0, 1, 2, 3].map(() => 20 + Math.floor(r() * 200)), dealer: k % 4, deck: shuffled(r), house: HOUSES[k % 2] }); let plan = null;
    for (let n = 0; !g.over && n < 200; n++) {
      if (g.turn) { const list = aheadFor(g); if (!plan || plan.street !== g.street) plan = list[Math.floor(r() * list.length)] ?? null; play(g, anyMove(g, r)); continue; }
      const m = aheadMove(plan, g), had = g.put[0];
      if (plan && !m) off[plan.kind]++;
      if (m) { play(g, m); used[plan.kind]++; if (!g.over) assert.equal(g.put[0] - had, plan.kind === 'call' ? plan.price : 0); if (plan.kind === 'check') assert.equal(m.type, 'check'); assert.notEqual(m.type, 'raise'); } else play(g, anyMove(g, r));
      plan = null;
    }
  }
  for (const n of [...Object.values(used), ...Object.values(off)]) assert.ok(n > 50, JSON.stringify({ used, off }));
});

test('nothing to pick when it’s your turn, you’ve folded, or you won’t be asked again', () => {
  const g = deal({ stacks: [100, 100, 100, 100], dealer: 0, deck: shuffled(randomFrom(3)), house: HOUSES[0] }); // seat 3 first, then you
  assert.equal(g.turn, 3); assert.deepEqual(aheadFor(g).map(p => p.kind), ['pass', 'call']); assert.equal(aheadFor(g)[1].price, 2);
  play(g, { type: 'call' }); assert.deepEqual(aheadFor(g), []); play(g, { type: 'call' }); assert.deepEqual(aheadFor(g), []); // you're in, and nobody has raised
  play(g, { type: 'raise', to: 10 }); assert.equal(toCall(g, 0), 8); assert.equal(aheadFor(g)[1].price, 8);
  play(g, { type: 'fold' }); const call = aheadFor(g)[1]; play(g, { type: 'fold' }); assert.deepEqual(aheadMove(call, g), { type: 'call' });
  play(g, { type: 'fold' }); assert.deepEqual(aheadFor(g), []);
});

test('a raise calls off a call, even an all in that costs you the same', () => {
  const g = deal({ stacks: [10, 100, 100, 100], dealer: 1, deck: shuffled(randomFrom(3)), house: HOUSES[0] }); // seats 2 and 3 are the blinds, you're first
  play(g, { type: 'call' }); play(g, { type: 'raise', to: 30 }); const call = aheadFor(g)[1]; assert.equal(call.price, 8);
  play(g, { type: 'raise', to: 60 }); play(g, { type: 'fold' }); assert.equal(g.turn, 0); assert.equal(toCall(g, 0), 8); assert.equal(aheadMove(call, g), null);
});

// Runs inside the page: picks a move ahead whenever it can, and writes down what was then played for you.
async function pickAhead() {
  const $ = s => document.querySelector(s), nap = ms => new Promise(ok => setTimeout(ok, ms)), until = async (what, fn) => { for (let i = 0; i < 4000; i++) { const got = fn(); if (got) return got; await nap(5); } throw new Error(`waited too long for ${what}. On screen: ${$('#story').innerText}`); };
  await until('the game to load', () => window.nosebleeds); const { room } = nosebleeds, out = { played: [], back: 0 }; room.draw = () => {}; Object.defineProperty(room, 'moving', { get: () => false });
  await until('the lobby', () => { $('dialog.title[open] .first')?.click(); return $('#card').open && $('#card [data-room]'); }); $('#card [data-room="staff"]').click(); $('#sit').click();
  (await until('the card before the first hand', () => nosebleeds.night && $('#card').open && $('#card .go'))).click(); const { night } = nosebleeds;
  const move = t => [...document.querySelectorAll('#moves:not(.ahead) button:not(:disabled)')].find(b => b.innerText.startsWith(t)); let picked = null;
  await until('a few moves picked ahead', () => {
    if (night.end) return true; const g = night.g, mine = g?.log.filter(m => !m.seat).length ?? 0, on = $('#moves.ahead [aria-pressed=true]');
    if (picked && picked.g === g && mine > picked.mine) { const m = g.log.filter(m => !m.seat)[picked.mine]; if (!picked.asked) out.played.push([picked.kind, m.type, picked.kind === 'call' ? m.chips === picked.price : !m.chips]); picked = null; }
    if (picked && picked.g !== g) picked = null;
    if ($('#moves.ahead button') && !on && g.turn) { const list = [...document.querySelectorAll('#moves.ahead button')], b = list[night.hand % list.length]; b.click(); out.pressed = b.getAttribute('aria-pressed'); picked = { g, mine, kind: b.className, price: Math.max(...g.put) - g.put[0] }; return false; }
    if (move('Fold') || move('Check')) { if (picked) { out.back++; picked.asked = true; } (move('Check') || move('Fold')).click(); } else (move('Next hand') || move('Skip to'))?.click();
    return out.played.length >= 8;
  });
  return out;
}
test('a move picked ahead is played for you at the table', { skip, timeout: 120000 }, async t => {
  const c = new Career(5); Object.assign(c, { taught: true, told: ['lift'], nights: 1, bank: 2000, best: 2000 }); c.rounds.last = 1;
  const visit = await openChrome(t), { played, pressed } = await visit('picking ahead', c.save(), '?speed=.05', pickAhead); assert.equal(pressed, 'true'); assert.ok(played.length >= 5, JSON.stringify(played));
  for (const [kind, type, right] of played) { assert.ok(right, `${kind} became ${type}`); assert.ok({ pass: ['check', 'fold'], check: ['check'], call: ['call'] }[kind].includes(type), `${kind} became ${type}`); }
});
