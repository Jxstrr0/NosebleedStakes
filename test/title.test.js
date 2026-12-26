// The title screen in a real browser: what a new player and a returning one see, that every button comes back to it, and
// that no career is lost on the way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Career } from '../career.js';
import { begun, whichCareer } from '../title.js';
import { openChrome, skip } from './chrome.js';

const played = () => { const c = new Career(5); Object.assign(c, { taught: true, nights: 6, bank: 2340, best: 2340 }); c.rounds.last = c.nights; return c; };
const dollars = n => `$${n}`;

test('only someone who has played, or has a choice of who to be, can continue', () => {
  assert.ok(!begun(new Career(1), false)); assert.ok(begun(new Career(1), true)); assert.ok(begun(played(), false)); assert.ok(begun(new Career(1, null, 'priest'), false));
  assert.equal(whichCareer(played(), dollars), 'Night 7 with $2340'); assert.match(whichCareer(new Career(1, null, 'priest', 'bus'), dollars), /priest\. .+\. Night 1 with/i);
});

// Runs inside the page. Presses each thing in `steps` in turn, and says which page is up after each one.
async function press(steps) {
  const card = document.querySelector('#card'), nap = ms => new Promise(ok => setTimeout(ok, ms)), seen = [];
  const up = async () => { for (let i = 0; i < 1200; i++) { await nap(25); if (window.nosebleeds && card.open) { nosebleeds.room.draw = () => {}; return; } } throw new Error('nothing came up in 30 seconds'); };
  const now = () => `${card.className || 'page'}: ${card.innerText.replace(/\s+/g, ' ')}`; await up(); seen.push(now());
  for (const words of steps) { const b = [...card.querySelectorAll('button')].find(b => b.innerText.trim().startsWith(words)); if (!b) throw new Error(`no ${words} on ${now()}`); b.click(); await nap(100); await up(); seen.push(now()); }
  return { seen, nights: nosebleeds.career.nights, bank: nosebleeds.career.bank, saved: localStorage.getItem('nosebleeds-career') };
}

// Runs inside the page. Shuts the title screen the way a phone's Back does the second time, without asking the page first.
async function shut() {
  const card = document.querySelector('#card'), nap = ms => new Promise(ok => setTimeout(ok, ms));
  for (let i = 0; i < 1200 && !(window.nosebleeds && card.open); i++) await nap(25); nosebleeds.room.draw = () => {}; card.close(); await nap(200);
  return { open: card.open, buttons: card.querySelectorAll('button').length };
}

// Runs inside the page: Continue into a career whose last scene was cut off, and taps through to the lobby.
async function owed() {
  const card = document.querySelector('#card'), nap = ms => new Promise(ok => setTimeout(ok, ms)), seen = [];
  for (let i = 0; i < 1200; i++) {
    await nap(25); if (!window.nosebleeds) continue; nosebleeds.room.draw = () => {};
    if (card.open && card.classList.contains('lobby')) return { seen, owed: JSON.parse(localStorage.getItem('nosebleeds-career')).owed };
    if (card.open) { seen.push(card.innerText.replace(/\s+/g, ' ')); card.querySelector(card.classList.contains('title') ? '.first' : '.go').click(); } else document.querySelector('#moves button.next')?.click();
  }
  throw new Error('no lobby');
}
test('close the game during the last scene and it’s played again', { skip, timeout: 120000 }, async t => {
  const visit = await openChrome(t), c = played(); c.endings = ['clean']; c.owed = 'clean';
  const out = await visit('the last scene', c.save(), '?speed=.01', owed);
  assert.match(out.seen.at(-1), /Keep playing Start a harder career/); assert.equal(out.owed, '');
});

// Runs inside the page: a save the game can't open.
async function unread() {
  const card = document.querySelector('#card'), nap = ms => new Promise(ok => setTimeout(ok, ms));
  for (let i = 0; i < 1200 && !(window.nosebleeds && card.open); i++) await nap(25); nosebleeds.room.draw = () => {};
  return { title: card.innerText, aside: localStorage.getItem('nosebleeds-career-unread') };
}
test('a save the game can’t open is put aside, not a dead page', { skip, timeout: 120000 }, async t => {
  const visit = await openChrome(t);
  for (const bad of [{ ...played().save(), who: 'nobody' }, { ...played().save(), endings: null }]) {
    const out = await visit('unreadable', bad, '', unread); assert.match(out.title, /New career/); assert.deepEqual(JSON.parse(out.aside), bad);
  }
});

test('the title screen leads everywhere and loses nothing', { skip, timeout: 120000 }, async t => {
  const visit = await openChrome(t), c = played();
  await Promise.all([
    visit('shut behind our back', c.save(), '', shut).then(({ open, buttons }) => { assert.ok(open); assert.ok(buttons > 2); }),
    visit('a new player', null, '', press, ['New career']).then(({ seen }) => { assert.match(seen[0], /^title: /); assert.doesNotMatch(seen[0], /Continue/); assert.match(seen[1], /^lobby: .*Sit down with/); }),
    visit('a returning player', c.save(), '', press, ['The daily table', 'Not now', 'New career', 'Keep playing this one', 'New career', 'The night cleaner', 'Keep it', 'Continue', 'Title screen', 'Continue']).then(({ seen, nights, bank, saved }) => {
      for (const i of [0, 2, 4, 7, 9]) assert.match(seen[i], /^title: .*Continue Night 7 with \$2,340/); for (const i of [8, 10]) assert.match(seen[i], /^lobby: /);
      assert.equal(nights, 6); assert.equal(bank, 2340); if (saved) assert.equal(JSON.parse(saved).nights, 6);
    }),
    visit('starting over', c.save(), '', press, ['New career', 'The night cleaner', 'Start over']).then(({ seen, nights }) => { assert.match(seen[3], /^lobby: /); assert.equal(nights, 0); }),
    visit('a link from a friend', null, '?daily', press, ['Not now']).then(({ seen }) => { assert.match(seen[0], /The daily table .*Deal/); assert.match(seen[1], /^title: /); }),
  ]);
});
