import test from 'node:test';
import assert from 'node:assert/strict';
import { choices, randomFrom, viewFor, chance } from '../rules.js';
import { Career } from '../career.js';
import { NIGHTS } from '../nights.js';
import { TWISTS } from '../twists.js';
import { TRIES } from '../resume.js';
import { EXTRAS } from '../climb.js';

EXTRAS.on = true; // the career as it was before the climb, which is switched off but still looked after

const plain = x => JSON.parse(JSON.stringify(x)), reopen = c => { const d = new Career(0, plain(c.save())); assert.ok(d.night, 'the seat is kept'); return d; };
function career({ seed = 3, kind = '', twist = '', who = 'cleaner', rival = '', top = false, edges = ['marked', 'breaker', 'ace', 'show', 'shoe', 'watch'] }) {
  const c = new Career(seed, null, who, twist); Object.assign(c, { taught: true, nights: 6, bank: 20000, best: top ? 20000 : 5000, edges: TWISTS[twist]?.bare ? [] : edges }); c.rounds.due.terry = ['rattled', 'cab', 0];
  if (kind) c.book(kind); if (rival) c.rival = { who: rival, room: 'staff', back: 0 }; c.sit(kind ? c.event.room : top ? 'nosebleeds' : 'staff'); return c;
}
// Plays a whole night, using everything there is to use. `close` runs after every single thing that happens, and may hand back a reopened career.
function playNight(c, seed, close = c => c) {
  const random = randomFrom(seed), log = []; let hands = 0; const did = (...what) => { log.push(plain(what)); c = close(c); };
  while (!c.night.end) {
    c.night.startHand(); did('deal', c.night.g.cards);
    while (!c.night.g.over && !c.night.end) {
      const n = c.night, g = n.g; if (g.turn) { const a = n.theirs(); did(a, g.board); continue; }
      const x = random(), can = choices(g);
      if (x < .04 && c.canRead) { did('backs', c.readBacks()); continue; } if (x < .06 && c.can('ace')) { did('ace', c.swapAce()); continue; } if (x < .07 && c.can('breaker')) { did('dark', c.tripBreaker()); continue; }
      if (x < .12 && n.looked && c.watched < 3 && c.has('watch')) { did('watch', c.watchAgain(n.looked)); continue; } if (x < .2 && n.table.dark) n.shine(1 + Math.floor(random() * 3));
      const odds = chance(g.cards[0], g.board, random, 30, viewFor(g, 0).foes); n.yours(can.raise && odds > .5 ? { type: 'raise', to: random() < .3 ? can.raise.max : can.raise.min } : can.check ? { type: 'check' } : { type: odds > .3 ? 'call' : 'fold' }); did('you', g.board);
    }
    if (!c.night.g.over) break; const best = c.afterHand(); did('over', c.night.outcome, best); assert.equal(c.afterHand(), false); // it was already counted
    if (c.canShow && random() < .5) did('show', c.showOne()); if (c.canBuyBack) did('shoe', c.buyBack()); if (++hands >= 40) c.night.cashOut();
  }
  const out = c.finish(); return { log, out: plain(out), save: c.save() };
}
const NIGHTS_TO_TRY = [{}, { seed: 8, rival: 'marcel' }, { top: true }, { who: 'dealer' }, { who: 'legend', seed: 5 }, ...Object.keys(NIGHTS).map(kind => ({ kind })), ...Object.keys(TWISTS).map(twist => ({ twist }))];

test('close the game after every move of a night, and it’s the same night: no redeal, no second chance, nothing lost', () => {
  for (const o of NIGHTS_TO_TRY) for (const seed of [1, 2, 3]) {
    const whole = playNight(career(o), seed), broken = playNight(career(o), seed, reopen);
    assert.deepEqual(broken.log, whole.log, JSON.stringify(o)); assert.deepEqual(broken.out, whole.out); assert.deepEqual(broken.save, whole.save);
  }
});

test('everything about a night survives being saved, so nothing new can be forgotten', () => {
  for (const o of NIGHTS_TO_TRY) {
    const c = career(o); assert.deepEqual(plain(reopen(c).night), plain(c.night)); c.night.startHand(); for (let i = 0; i < 3 && !c.night.g.over; i++) if (c.night.g.turn) c.night.theirs(); else c.night.yours({ type: choices(c.night.g).check ? 'check' : 'call' });
    const d = reopen(c), look = (x, at) => { if (typeof x === 'function' || x instanceof Map || x instanceof Set || Number.isNaN(x)) assert.fail(`${at} can’t be saved`); if (x && typeof x === 'object') for (const k in x) look(x[k], `${at}.${k}`); }; const { random, ...rest } = c.night; look(rest, 'night');
    assert.deepEqual(plain(d.night), plain(c.night)); assert.equal(d.night.worth, c.night.worth); assert.deepEqual(d.save(), c.save()); for (const k of ['table', 'room', 'goal', 'danger', 'final']) assert.deepEqual(d[k], c[k], k);
    d.night.people.forEach((w, i) => { if (i) { assert.equal(d.night.you[i], d.you[w]); assert.equal(d.night.notes[i], d.notes[w]); } }); // what they learn tonight still follows you home
  }
});

test('reopening doesn’t give the cameras another try at missing you', () => {
  let caught = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const c = career({ seed }); c.moves = 4; c.night.startHand(); const d = reopen(c), a = c.readBacks(), b = d.readBacks(); assert.deepEqual(a, b); if (a !== 'caught') continue;
    caught++; const e = reopen(c); assert.equal(e.night.end, 'caught'); assert.equal(e.finish().chips, 0);
  }
  assert.ok(caught > 10);
});

test('a night that can’t be read costs you the night, never the career', () => {
  const c = career({}); c.night.startHand(); while (c.night.g.turn) c.night.theirs(); const good = JSON.stringify(c.save()), { bank } = c, home = bank + c.dollars(c.night.worth);
  const broken = {
    'an older kind of save': s => { s.sitting.night.v = 0; }, 'a save from before seats were kept': s => { delete s.sitting.night; }, 'someone who isn’t in the game any more': s => { s.sitting.night.night.table.people[1] = 'nobody'; },
    'no table': s => { delete s.sitting.night.night.table; }, 'chips that aren’t numbers': s => { s.sitting.night.night.stacks[2] = null; }, 'half a hand': s => { s.sitting.night.night.g = { street: 1 }; }, 'a deck with two of a card': s => { s.sitting.night.night.g.deck[0] = s.sitting.night.night.g.deck[1]; },
    'no luck left': s => { delete s.sitting.night.next; }, 'nothing at all': s => { s.sitting.night = 'x'; }, 'a night that keeps stopping the game': s => { s.sitting.tries = TRIES; },
  };
  const warn = console.warn; console.warn = () => {};
  try { for (const [what, spoil] of Object.entries(broken)) { const s = JSON.parse(good); spoil(s); const d = new Career(0, s); assert.ok(!d.night, what); assert.equal(d.sitting, null, what); assert.equal(d.bank, home, what); assert.equal(d.nights, c.nights); assert.doesNotThrow(() => d.sit('staff'), what); } } finally { console.warn = warn; }
  assert.ok(new Career(0, JSON.parse(good)).night);
});

test('the edge you won waits until you’ve picked it', () => {
  const c = career({ edges: [] }); c.night.end = 'won'; const { offer } = c.finish(); assert.equal(offer.length, 2);
  const d = new Career(0, c.save()); assert.deepEqual(d.offer, offer); d.take(offer[0]); assert.equal(new Career(0, d.save()).offer, null); assert.deepEqual(d.edges, [offer[0]]);
  const old = new Career(1).save(); delete old.offer; assert.equal(new Career(0, old).offer, null);
});

test('a saved night with a dealer who isn’t there is let go, not waited on for ever', () => {
  const c = new Career(5); c.bank = 9000; c.sit('staff'); c.night.startHand(); const save = c.save();
  for (const dealer of ['x', {}, null, 9]) { const s = structuredClone(save); s.sitting.night.night.dealer = dealer; assert.ok(!new Career(s.seed, s).night, String(dealer)); }
  assert.ok(new Career(save.seed, structuredClone(save)).night);
});
