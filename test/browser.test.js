// Plays the real game in a real browser: sit down, finish a hand, and get all the way back to the lobby, for every way
// a night can end. The other tests can't see game.js, and a slip there once stopped every ordinary night at its last card.
// No Chrome here? It's skipped, but never on GitHub.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Career } from '../career.js';
import { NIGHTS } from '../nights.js';
import { EXTRAS } from '../climb.js';
import { openChrome, skip } from './chrome.js';

// Every way a night can end. A new kind of special night is picked up by itself.
// The plain cash games come first. 'extras' are the ones Kelbo switched off (climb.js), which still have to work.
const CLIMB = [['staff', 'left'], ['staff', 'broke'], ['staff', 'won'], ['floor', 'won'], ['limit', 'left'], ['nosebleeds', 'left'], ['nosebleeds', 'broke'], ['nosebleeds', 'won']].map(j => ['climb', ...j]);
const ENDS = [...CLIMB, ...['left', 'broke', 'won', 'caught'].map(end => ['', end]), ...['won', 'second', 'broke', 'left'].map(end => ['tournament', end]), ['raid', 'raid'], ...Object.keys(NIGHTS).map(kind => [kind, 'left'])];

// Runs inside the page. Gets from the title screen to a night, ends it the way it's told to, and taps through to the lobby again.
// After folding it watches to the end. Skipping there is in settings.test.js.
async function playNight([end, where]) {
  const $ = s => document.querySelector(s), nap = ms => new Promise(ok => setTimeout(ok, ms)), until = async (what, fn) => { for (let i = 0; i < 1200; i++) { const got = fn(); if (got) return got; await nap(25); } throw new Error(`waited 30 seconds for ${what}. On screen: ${$('#card').open ? $('#card').innerText : $('#story').innerText}`); };
  await until('the game to load', () => window.nosebleeds); const { room } = nosebleeds, seen = [];
  room.draw = () => {}; Object.defineProperty(room, 'moving', { get: () => false }); // no pictures: this machine has no graphics chip, and drawing is most of the time
  const lobby = () => $('#card').open && $('#card [data-room]'); (await until('the title screen', () => $('dialog.title[open] .first'))).click(); await until('the lobby', () => { const there = lobby(); if (!there && $('#card').open) $('#card .go')?.click(); return there; }); // someone new may say hello first
  const { event } = nosebleeds.career; $(`#card [data-room="${where ?? event?.room ?? 'staff'}"]`).click(); $('#sit')?.click();
  await until('a seat', () => nosebleeds.night); const { night } = nosebleeds; await until('the card before the first hand', () => { [...document.querySelectorAll('#moves button')].find(b => b.innerText === 'Skip')?.click(); return $('#card').open && $('#card .go'); }); $('#card .go').click();
  await until('the first hand', () => night.g); night.end = end; // the hand still plays out, and then the night is over this way
  await until('the lobby again', () => {
    if (!nosebleeds.night && lobby()) return true;
    if ($('#card').open) { const words = $('#card').innerText.trim(); if (words !== seen.at(-1)) seen.push(words); ($('#card .go') || $('#card button:not([type=button])'))?.click(); return false; }
    const all = [...document.querySelectorAll('#moves:not(.ahead) button:not(:disabled)')].filter(b => !b.innerText.startsWith('Skip to')), say = t => all.find(b => b.innerText.startsWith(t)); (say('Fold') || say('Check') || say('Go on') || say('Go home') || all.at(-1))?.click();
  });
  return seen;
}

test('every way a night can end gets you back to the lobby', { skip, timeout: 300000 }, async t => {
  const visit = await openChrome(t);
  const jobs = [...ENDS];
  await Promise.all([1, 2, 3].map(async () => { for (let job; job = jobs.shift();) {
    const plain = job[0] === 'climb', [kind, end] = plain ? ['', job[2]] : job, room = plain ? job[1] : null; EXTRAS.on = !plain; const c = new Career(5); Object.assign(c, { taught: true, nights: kind ? 6 : 1, bank: 2000, best: 2000 }); c.rounds.last = c.nights; if (kind) c.book(kind); if (plain) c.bank = c.best = 9000; assert.equal(c.event?.kind ?? '', kind);
    const what = `${plain ? room : kind || 'an ordinary night'}, ${end}`, seen = await visit(what, c.save(), `?speed=.01${plain ? '' : '&extras'}`, playNight, [end, room]); assert.ok(seen.length, what);
    for (const words of seen) assert.doesNotMatch(words, /undefined|NaN|\[object/, what); if (plain) assert.ok(!seen.some(w => /reputation|edge|Tonight’s goal/i.test(w)), `${what}: ${seen.join(' / ')}`);
  } }));
});
