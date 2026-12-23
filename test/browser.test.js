// Plays the real game in a real browser: sit down, finish a hand, and get all the way back to the lobby, for every way
// a night can end. The other tests can't see game.js, and a slip there once stopped every ordinary night at its last card.
// No Chrome here? It's skipped, but never on GitHub.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Career } from '../career.js';
import { NIGHTS } from '../nights.js';
import { openChrome, skip } from './chrome.js';

// Every way a night can end. A new kind of special night is picked up by itself.
const ENDS = [...['left', 'broke', 'won', 'caught'].map(end => ['', end]), ...['won', 'second', 'broke', 'left'].map(end => ['tournament', end]), ['raid', 'raid'], ...Object.keys(NIGHTS).map(kind => [kind, 'left'])];

// Runs inside the page. Gets from the title screen to a night, ends it the way it's told to, and taps through to the lobby again.
// After folding it watches to the end. Skipping there is in settings.test.js.
async function playNight(end) {
  const $ = s => document.querySelector(s), nap = ms => new Promise(ok => setTimeout(ok, ms)), until = async (what, fn) => { for (let i = 0; i < 1200; i++) { const got = fn(); if (got) return got; await nap(25); } throw new Error(`waited 30 seconds for ${what}. On screen: ${$('#card').open ? $('#card').innerText : $('#story').innerText}`); };
  await until('the game to load', () => window.nosebleeds); const { room } = nosebleeds, seen = [];
  room.draw = () => {}; Object.defineProperty(room, 'moving', { get: () => false }); // no pictures: this machine has no graphics chip, and drawing is most of the time
  const lobby = () => $('#card').open && $('#card [data-room]'); (await until('the title screen', () => $('dialog.title[open] .first'))).click(); await until('the lobby', lobby);
  const { event } = nosebleeds.career; $(`#card [data-room="${event?.room ?? 'staff'}"]`).click(); $('#sit')?.click();
  await until('a seat', () => nosebleeds.night); const { night } = nosebleeds; await until('the card before the first hand', () => $('#card').open && $('#card .go')); $('#card .go').click();
  await until('the first hand', () => night.g); night.end = end; // the hand still plays out, and then the night is over this way
  await until('the lobby again', () => {
    if (!nosebleeds.night && lobby()) return true;
    if ($('#card').open) { const words = $('#card').innerText.trim(); if (words !== seen.at(-1)) seen.push(words); ($('#card .go') || $('#card button:not([type=button])'))?.click(); return false; }
    const all = [...document.querySelectorAll('#moves button:not(:disabled)')].filter(b => !b.innerText.startsWith('Skip to')), say = t => all.find(b => b.innerText.startsWith(t)); (say('Fold') || say('Check') || say('Go on') || say('Go home') || all.at(-1))?.click();
  });
  return seen;
}

test('every way a night can end gets you back to the lobby', { skip, timeout: 300000 }, async t => {
  const visit = await openChrome(t);
  const jobs = [...ENDS];
  await Promise.all([1, 2, 3].map(async () => { for (let job; job = jobs.shift();) {
    const [kind, end] = job, c = new Career(5); Object.assign(c, { taught: true, nights: kind ? 6 : 1, bank: 2000, best: 2000 }); c.rounds.last = c.nights; if (kind) c.book(kind); assert.equal(c.event?.kind ?? '', kind);
    const what = `${kind || 'an ordinary night'}, ${end}`, seen = await visit(what, c.save(), '?speed=.01', playNight, end); assert.ok(seen.length, what);
    for (const words of seen) assert.doesNotMatch(words, /undefined|NaN|\[object/, what);
  } }));
});
