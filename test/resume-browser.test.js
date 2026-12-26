// Closes the real game partway through real nights, opens it again, and makes sure it's the same table and still plays on,
// all the way back to the lobby. What's saved and brought back is tested in resume.test.js; this is for game.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Career } from '../career.js';
import { NIGHTS } from '../nights.js';
import { KEY } from '../careers.js';
import { EXTRAS } from '../climb.js';
import { openChrome, skip } from './chrome.js';
import { choices } from '../rules.js';

// When the game gets closed, in this order, once each in every night.
const MOMENTS = ['welcome', 'dealt', 'mine', 'theirs', 'flop', 'folded', 'over', 'between', 'asked', 'mine'];
const KINDS = [['climb', 'staff'], ['climb', 'nosebleeds'], ['', 'staff'], ['', 'nosebleeds'], // the climb is the game as it is now; the rest is what's switched off (climb.js)
  ...Object.keys(NIGHTS).map(k => [k, ''])];

// Nights closed at an awkward moment, set up here and opened there. Each has to carry on to the lobby.
const mid = o => { const c = new Career(5); Object.assign(c, { taught: true, nights: 2, bank: 20000, best: 2000, told: ['up', 'lift'], edges: ['marked', 'breaker', 'shoe', 'watch'] }, o); c.rounds.last = 9; c.sit('staff'); c.night.startHand(); while (c.night.g.turn) c.night.theirs(); return c; };
const out = c => { const n = c.night; while (!n.g.over) if (n.g.turn) n.theirs(); else n.yours({ type: choices(n.g).check ? 'check' : 'fold' }); return c; };
const allIn = who => { for (let seed = 1; ; seed++) { const c = mid({ seed }), n = c.night; while (!n.g.over) if (n.g.turn) n.theirs(); else { const can = choices(n.g); n.yours(can.raise ? { type: 'raise', to: can.raise.max } : { type: can.check ? 'check' : 'call' }); } if (n.outcome.shown && n.g.turnedUp < 3 && n.outcome.winners.includes(0) === who) return c; } };
const AWKWARD = {
  'just caught by the cameras': () => { const c = mid(); c.night.end = 'caught'; c.how = 'marked'; return c; }, 'the lights just went out': () => { const c = mid(); c.moves = -1; c.tripBreaker(); return c; },
  'you just read the backs': () => { const c = mid(); c.moves = -1; c.readBacks(); return c; }, 'everyone all in, and you win': () => allIn(true), 'everyone all in, and you lose': () => allIn(false),
  'just broke, with money in your shoe': () => { const c = out(mid()); c.night.stacks[0] = 0; c.night.end = 'broke'; return c; }, 'just bought back in': () => { const c = out(mid()); c.night.stacks[0] = 0; c.night.end = 'broke'; c.afterHand(); c.buyBack(); return c; },
  'the last one just went out': () => { const c = out(mid()); c.night.end = 'won'; return c; }, 'an edge still to pick': () => { const c = out(mid()); c.night.end = 'won'; c.finish(); return c; },
};

// Runs inside the page. Taps along until `moment` comes, and says how things stood right then. Nothing is saved after that: the phone killed it.
// Most moments are over in no time, so they're caught inside the save itself, however slow the machine. The other two wait for a tap.
async function playUntil([moment, first, key]) {
  const $ = s => document.querySelector(s), nap = ms => new Promise(ok => setTimeout(ok, ms)), began = Date.now(), seen = [];
  while (!window.nosebleeds) await nap(2); const { room } = nosebleeds; room.draw = () => {}; Object.defineProperty(room, 'moving', { get: () => false });
  const now = () => { const save = JSON.parse(localStorage.getItem(key)), live = JSON.stringify(nosebleeds.career.save()) === JSON.stringify(save); Storage.prototype.setItem = () => {}; return { save, live, seen, hand, at: moment }; }, card = () => $('#card').open; const fresh = !nosebleeds.career.night && !nosebleeds.career.offer; let hand = 0, counted = false; const meet = n => { if (!counted) { hand = fresh ? 0 : n.hand; counted = true; } };
  const here = { dealt: (n, g) => !g.over && !g.log.length && n.hand > hand, mine: (n, g) => !g.over && g.turn === 0, theirs: (n, g) => !g.over && g.turn > 0 && g.log.length, flop: (n, g) => !g.over && g.street > 0, folded: (n, g) => !g.over && g.folded[0],
    over: (n, g) => g.over && n.counted !== n.hand && n.hand > hand, between: (n, g) => g.over && n.counted === n.hand && n.hand > hand }[moment];
  let caught = null; const write = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { write.call(this, k, v); const n = nosebleeds.night; if (here && k === key && n?.g && nosebleeds.career.sitting) { meet(n); if (here(n, n.g)) caught = now(); } };
  while (Date.now() - began < 90000) {
    if (caught) return caught;
    const n = nosebleeds.night, g = n?.g, all = [...document.querySelectorAll('#moves:not(.ahead) button:not(:disabled)')], say = t => all.find(b => b.innerText.startsWith(t));
    if (!n && card() && $('#card .desk')) { if (counted || !fresh) return { ...now(), at: 'lobby' }; const { event } = nosebleeds.career; $(`#card [data-room="${event?.room ?? first}"]`).click(); $('#sit').click(); await nap(5); continue; }
    if (n) meet(n);
    if (moment === 'welcome' && n && !g && card() && $('#card .go')?.innerText === 'Deal' || moment === 'asked' && g?.over && nosebleeds.career.sitting && (say('Next hand') || say('Go on'))) return now();
    if (moment === 'leave' && n && $('#leave').textContent === 'Get up' && !card()) $('#leave').click();
    if (card()) { const words = $('#card').innerText.trim(); if (words !== seen.at(-1)) seen.push(words); ($('#card .first') || $('#card .go') || $('#card button:not([type=button])'))?.click(); }
    else if (g?.over) (say('Next hand') || say('Go on') || say('Buy back') || all.at(-1))?.click();
    else if (moment === 'folded') (say('Fold') || say('Check') || all.at(-1))?.click(); // everything else wants to see the flop
    else (say('Check') || say('Call') || say('Fold') || all.at(-1))?.click();
    await nap(1);
  }
  throw new Error(`waited 90 seconds for ${moment}. On screen: ${card() ? $('#card').innerText : $('#story').innerText}`);
}

test('close the game at any moment of a night and you get your seat back', { skip, timeout: 420000 }, async t => {
  const visit = await openChrome(t), jobs = [...KINDS, ...Object.keys(AWKWARD).map(what => [what])], hit = new Set();
  await Promise.all([1, 2, 3, 4].map(async () => { for (let job; job = jobs.shift();) {
    const plain = job[0] === 'climb', [kind, room] = plain ? ['', job[1]] : job; EXTRAS.on = !plain; const set = AWKWARD[kind]?.(), c = set || new Career(5), what = `${plain ? 'climb, ' : ''}${kind || room}`; if (!set) { Object.assign(c, { taught: true, nights: kind ? 6 : 2, bank: 20000, best: room === 'nosebleeds' ? 20000 : 2000, told: ['up', 'lift'] }); c.rounds.last = c.nights; if (kind) c.book(kind); assert.equal(c.event?.kind ?? '', kind); }
    let was = c.save();
    for (const moment of [...set ? [] : MOMENTS, 'leave']) { // each time, a phone with only the save on it
      const at = `${what}, on the way to ${moment}`, now = await visit(at, was, `?speed=.02${plain ? '' : '&extras'}`, playUntil, [moment, room || 'staff', KEY]);
      for (const words of now.seen) assert.doesNotMatch(words, /undefined|NaN|\[object|couldn’t be picked up/, at);
      if (was.sitting) { assert.match(now.seen[0], new RegExp(`Continue\\s+.*Night ${was.nights}\\. The `), at); assert.equal(now.save.nights, was.nights, at); assert.equal(now.hand, was.sitting.night.night.hand, `${at}: the same hand`); }
      if (set) { assert.equal(now.at, 'lobby', at); assert.ok(!now.save.offer, at); }
      if (now.at === 'lobby') { assert.equal(now.save.sitting, null); hit.add('lobby'); break; } // the night can end by itself on the way
      hit.add(moment); was = now.save; assert.ok(was.sitting.night, at); assert.ok(now.live, `${at}: something had happened that wasn’t saved`);
    }
  } }));
  assert.deepEqual([...hit].sort(), [...new Set([...MOMENTS, 'lobby'])].sort());
});

test('at the top with everyone gone, and it wasn’t you who sent Ambrose home: an ordinary good night, on screen too', { skip, timeout: 120000 }, async t => {
  EXTRAS.on = false; const visit = await openChrome(t), c = new Career(5); Object.assign(c, { taught: true, nights: 2, bank: 20000, best: 20000, told: ['up', 'lift'] }); c.sit('nosebleeds'); const n = c.night, boss = n.people.indexOf('ambrose');
  n.stacks = n.stacks.map((s, i) => i === boss ? 0 : i ? 1 : 500); for (let h = 0; !n.end; h++) { assert.ok(h < 400); n.startHand(); while (!n.g.over) n.g.turn ? n.theirs() : n.yours({ type: choices(n.g).check ? 'check' : 'call' }); }
  n.end = 'won'; // what the old version saved
  const now = await visit('the top, cleared', c.save(), '?speed=.02', playUntil, ['leave', 'nosebleeds', KEY]), words = now.seen.join(' / ');
  assert.equal(now.at, 'lobby'); assert.match(words, /Nobody left to play\s+Somebody else sent Ambrose home tonight, so he’ll be back\. You leave (up|down) \$[\d,]+\./); assert.doesNotMatch(words, /You beat Ambrose|your place now|undefined|NaN/); assert.deepEqual(now.save.endings, []); assert.equal(now.save.owed, '');
});
