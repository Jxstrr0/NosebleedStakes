// The settings page, an exact bet, and skipping to the end of a hand, in the real game. See chrome.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Career } from '../career.js';
import { openChrome, chrome } from './chrome.js';

const saved = () => { const c = new Career(5); Object.assign(c, { taught: true, told: ['lift'], nights: 1, bank: 2000, best: 2000 }); c.rounds.last = c.nights; return c; };

// Everything below runs inside the page. `helpers` is what they share.
function helpers() {
  const $ = s => document.querySelector(s), nap = ms => new Promise(ok => setTimeout(ok, ms));
  const until = async (what, fn) => { for (let i = 0; i < 1600; i++) { const got = fn(); if (got) return got; await nap(15); } throw new Error(`waited too long for ${what}. On screen: ${$('#card').open ? $('#card').innerText : $('#story').innerText}`); };
  const move = t => [...document.querySelectorAll('#moves button:not(:disabled)')].find(b => b.innerText.startsWith(t)), slide = (el, v) => { el.value = v; el.dispatchEvent(new Event('input')); el.dispatchEvent(new Event('change')); };
  const sit = async () => {
    await until('the game to load', () => window.nosebleeds); const { room } = nosebleeds; room.draw = () => {}; Object.defineProperty(room, 'moving', { get: () => false }); // no pictures: see browser.test.js
    await until('the lobby', () => { $('dialog.title[open] .first')?.click(); return $('#card').open && $('#card [data-room]'); });
  };
  const deal = async () => { $('#card [data-room="staff"]').click(); $('#sit').click(); (await until('the card before the first hand', () => nosebleeds.night && $('#card').open && $('#card .go'))).click(); };
  return { $, until, move, slide, sit, deal };
}

// Folds every hand, asking for the end each time (or having it set to), and writes down what was on the table at the end.
async function foldAndSkip(always) {
  const { $, until, move, sit, deal } = helpers(), hands = []; await sit();
  if (always) { $('#card [data-settings]').click(); $('#set-skip').click(); $('#set-done').click(); }
  await deal(); const { night } = nosebleeds; let slips = 0;
  for (let tries = 0; hands.length < 14 && !night.end && tries < 80; tries++) {
    const what = await until('a move', () => night.end ? 'over' : ['Fold', 'Check', 'Next hand'].find(move)); if (what === 'over') break; move(what).click(); if (what !== 'Fold') continue;
    const { g, hand } = night; if (!always && !g.over && await until('the skip', () => g.over || move('Skip to the end')) !== true) { move('Skip to the end').click(); slips++; }
    await until('how it ended', () => g.over && (move('Next hand') || move('Go on') || night.hand !== hand)); if (night.hand !== hand) continue;
    const total = list => list.reduce((a, b) => a + b, 0); hands.push({ shown: night.outcome.shown, says: $('#story').innerText, board: nosebleeds.room.up === g.board.length, sum: total(night.stacks) + total(night.took) });
    move('Next hand')?.click(); await until('the next hand', () => night.end || night.hand !== hand);
  }
  return { hands, slips };
}

// Bets an amount between the ready-made sizes, and tells you what went in.
async function exactRaise() {
  const { $, until, move, slide, sit, deal } = helpers(); await sit(); await deal(); const { night } = nosebleeds;
  await until('a chance to bet', () => { const b = move('Raise') || move('Bet'); if (b) b.click(); else (move('Next hand') || move('Check') || move('Call'))?.click(); return b; });
  $('#exact').click(); const s = $('.exact input'), least = +s.min, most = +s.max, [less, more] = document.querySelectorAll('.exact button'), out = { least, most };
  slide(s, least); out.stopsLow = less.disabled; slide(s, most); out.stopsHigh = more.disabled; slide(s, least + 5); more.click(); more.click(); less.click(); out.says = $('.do').innerText;
  const { g } = night, had = out.had = g.put[0]; $('.do').click(); await until('the raise', () => g.put[0] !== had); out.put = g.put[0]; return out;
}

// Changes things on the page, then has the lesson again.
async function page() {
  const { $, until, move, slide, sit, deal } = helpers(), out = {}, lesson = () => JSON.stringify([nosebleeds.career.taught, nosebleeds.career.told]); await sit(); out.before = lesson();
  $('#card [data-settings]').click(); out.voices = $('[data-kind=voices]').value; slide($('[data-kind=music]'), 40); $('#set-calm').click(); out.calm = document.documentElement.classList.contains('calm'); $('#set-lesson').click(); $('#set-done').click();
  out.volume = JSON.parse(localStorage.getItem('nosebleeds-volume')); out.kept = JSON.parse(localStorage.getItem('nosebleeds-settings'));
  await deal(); await until('the lesson', () => $('#card').open && $('#card').innerText.includes('Skip the lesson')); out.lesson = $('#card h2').innerText; $('#card .go').click();
  await until('your move', () => move('Fold')); out.after = lesson(); return out;
}
const inPage = fn => `(arg => { const helpers = ${helpers}; return (${fn})(arg); })`;

test('exact bets, skipping after you fold, and the settings page', { skip: !chrome && !process.env.CI && 'no Chrome on this machine', timeout: 300000 }, async t => {
  const { visit } = await openChrome(t);
  const [tapped, always, raise, set] = await Promise.all([
    visit('skipping', saved(), '?speed=.05', inPage(foldAndSkip), false), visit('always skipping', saved(), '?speed=.05', inPage(foldAndSkip), true),
    visit('an exact raise', saved(), '?speed=.05', inPage(exactRaise)), visit('settings', saved(), '?speed=.05', inPage(page)),
  ]);
  for (const { hands } of [tapped, always]) {
    assert.ok(hands.length >= 5, `only ${hands.length} hands`); assert.ok(hands.some(h => h.shown), 'no hand went to a showdown');
    for (const h of hands) { assert.match(h.says, h.shown ? /wins with|Split pot/ : /takes it/); assert.ok(h.board); assert.equal(h.sum, hands[0].sum); }
  }
  assert.ok(tapped.slips);
  assert.ok(raise.stopsLow && raise.stopsHigh); assert.equal(raise.put, raise.least + 6); assert.ok(raise.put < raise.most); assert.match(raise.says, new RegExp(`\\$${raise.put - raise.had}$`));
  assert.equal(set.voices, '100'); assert.equal(set.volume.music, .4); assert.equal(set.volume.effects, 1); assert.ok(set.calm && set.kept.calm); assert.equal(set.lesson, 'Your two cards'); assert.equal(set.after, set.before);
});
