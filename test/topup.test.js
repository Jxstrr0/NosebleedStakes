// Topping up between hands: the money adds up, and it's never free.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Career, ROOMS } from '../career.js';
import { Daily } from '../daily.js';
import { choices, randomFrom } from '../rules.js';
import { openChrome, skip } from './chrome.js';

const at = (room, bank = 20000) => { const c = new Career(7); Object.assign(c, { taught: true, nights: 3, bank, best: 20000 }); c.sit(room); return c; };
const letGo = n => { while (!n.g.over) { if (n.g.turn) n.theirs(); else n.yours({ type: choices(n.g).check ? 'check' : 'fold' }); } };
const foldOut = c => { const n = c.night; n.startHand(); letGo(n); c.afterHand(); return n; };
const untilShort = c => { let n = foldOut(c); for (let i = 0; i < 30 && n.stacks[0] >= 200 && !n.end; i++) n = foldOut(c); return n; };

test('back to exactly a full stack, out of your own money, in every room', () => {
  for (const r of ROOMS) {
    const c = at(r.id), n = c.night; assert.equal(c.short, 0); untilShort(c); const short = 200 - n.stacks[0], bank = c.bank, all = bank + c.dollars(n.stacks[0]);
    assert.ok(short > 0); assert.equal(c.short, short); assert.equal(c.topUp(), short); assert.equal(n.stacks[0], 200); assert.equal(c.bank, bank - short * r.buyIn / 200); assert.equal(c.bank + c.dollars(200), all); assert.equal(c.topUp(), 0);
    n.cashOut(); const out = c.finish(); assert.equal(out.won, -short * r.buyIn / 200); assert.equal(out.added, short * r.buyIn / 200); assert.equal(c.bank, all);
  }
});

test('never during a hand, past your money, once you’re broke, or at the daily table', () => {
  const c = at('floor', 640), n = c.night; n.startHand(); n.stacks[0] = 100; assert.equal(c.short, 0); assert.equal(c.topUp(), 0); letGo(n);
  n.stacks[0] = 100; assert.equal(c.short, 100); assert.equal(c.refill, 13); c.topUp(); assert.equal(c.bank, 1); assert.equal(c.refill, 0); // $40 at home is 13 chips of $3
  c.bank = 5000; n.stacks[0] = 0; assert.equal(c.refill, 0); n.stacks[0] = 50; n.end = 'broke'; assert.equal(c.refill, 0);
  const d = new Daily(5); assert.equal(d.refill, 0); assert.equal(d.topUp(), 0);
});

test('it survives closing the game, and doesn’t open rooms', () => {
  const c = at('staff', 700), n = untilShort(c); c.best = 700; c.topUp(); const back = new Career(c.seed, c.save());
  assert.equal(back.night.stacks[0], 200); assert.equal(back.bank, c.bank); assert.equal(back.paid, c.paid); assert.equal(back.sitting.added, c.sitting.added); assert.equal(n.stacks[0], 200);
  back.night.cashOut(); back.finish(); assert.equal(back.best, 700);
});

test('money from side games still doesn’t open rooms', () => {
  const c = new Career(7); Object.assign(c, { taught: true, nights: 3, bank: 500, best: 500 }); c.lucky(400); assert.equal(c.best, 500);
  c.sit('staff'); const n = foldOut(c), r = randomFrom(1); for (let i = 0; i < 6 && !n.end; i++) { foldOut(c); if (r() < .7) c.topUp(); }
  const total = c.bank + n.stacks[0]; n.cashOut(); c.finish(); assert.equal(c.bank, total); assert.equal(c.best, Math.max(500, total - 400));
});

// Runs inside the page: folds until there's something to top up, then taps the button or lets the setting do it.
async function top(byItself) {
  const $ = s => document.querySelector(s), nap = ms => new Promise(ok => setTimeout(ok, ms));
  const until = async (what, fn) => { for (let i = 0; i < 4000; i++) { const got = fn(); if (got) return got; await nap(5); } throw new Error(`waited too long for ${what}. On screen: ${$('#story').innerText}`); };
  await until('the game to load', () => window.nosebleeds); const { room } = nosebleeds; room.draw = () => {}; Object.defineProperty(room, 'moving', { get: () => false });
  await until('the lobby', () => { $('dialog.title[open] .first')?.click(); return $('#card').open && $('#card [data-room]'); });
  if (byItself) { $('#card [data-settings]').click(); $('#set-topup').click(); $('#set-done').click(); }
  $('#card [data-room="staff"]').click(); $('#sit').click(); (await until('the card before the first hand', () => nosebleeds.night && $('#card').open && $('#card .go'))).click();
  const { night, career } = nosebleeds, all = () => career.bank + career.dollars(night.stacks[0]), move = t => [...document.querySelectorAll('#moves:not(.ahead) button:not(:disabled)')].find(b => b.innerText.startsWith(t));
  let offered = 0, b = null;
  await until('something to top up', () => {
    if (night.end) throw new Error(`the night ended: ${night.end}`); if (byItself && career.sitting.added) return true;
    b = move('Top up'); if (b) offered++; if (b) return true; (move('Next hand') || move('Check') || move('Fold') || move('Skip to'))?.click(); return false;
  });
  if (byItself) return { offered, added: career.sitting.added };
  const says = b.innerText, cost = career.dollars(career.refill), before = all(); b.click(); await until('the chips', () => night.stacks[0] === 200); await until('the buttons again', () => move('Next hand'));
  return { says, cost, same: all() === before, gone: !move('Top up'), saved: JSON.parse(localStorage.getItem('nosebleeds-career')).sitting.added };
}
test('by tap, or by itself from the settings page', { skip, timeout: 120000 }, async t => {
  const c = new Career(5); Object.assign(c, { taught: true, told: ['lift'], nights: 1, bank: 2000, best: 2000 }); c.rounds.last = 1;
  const visit = await openChrome(t), [tap, itself] = await Promise.all([visit('a tap', c.save(), '?speed=.05', top, false), visit('by itself', c.save(), '?speed=.05', top, true)]);
  assert.ok(tap.same && tap.gone, JSON.stringify(tap)); assert.ok(tap.says.endsWith(`$${tap.cost}`), tap.says); assert.equal(tap.saved, tap.cost); assert.equal(itself.offered, 0); assert.ok(itself.added > 0);
});
