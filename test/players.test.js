import test from 'node:test';
import assert from 'node:assert/strict';
import { randomFrom, shuffled, deal, play, viewFor, choices } from '../rules.js';
import { PEOPLE, decide, showFace, newTells, newMemory, noticeMove } from '../players.js';

const cast = Object.keys(PEOPLE);

test('they never cheat: change your cards and the rest of the deck, and they do the same thing', () => {
  const random = randomFrom(3);
  for (let k = 0; k < 600; k++) {
    const who = cast[k % cast.length], deck = shuffled(random), g = deal({ stacks: [120, 120], dealer: k % 2, deck });
    const check = () => {
      const seen = new Set([...g.cards[1], ...g.board]), rest = shuffled(random).filter(c => !seen.has(c));
      const other = { ...g, cards: [[rest[0], rest[1]], g.cards[1]], deck: rest.slice(2) };
      const m = newMemory(), one = decide(who, viewFor(g, 1), m, {}, randomFrom(k)), two = decide(who, viewFor(other, 1), m, {}, randomFrom(k));
      assert.deepEqual(one, two);
      return one;
    };
    const story = {};
    while (!g.over) {
      if (g.turn === 1) { check(); play(g, decide(who, viewFor(g, 1), newMemory(), story, random)); }
      else { const c = choices(g); play(g, { type: c.check ? 'check' : 'call' }); }
    }
  }
});

test('the face comes from the truth: tells are never part of a decision', () => {
  assert.equal(decide.length <= 6, true);
  assert.ok(!/tells|showFace/.test(decide.toString()));
});

test('looks mean what they should, about as often as they should', () => {
  for (const who of cast) {
    const random = randomFrom(11), tells = newTells(who, random);
    assert.equal(new Set([tells.bluff, tells.strong, tells.weak, ...tells.fidgets]).size, 5);
    for (const mind of ['bluff', 'strong', 'weak']) {
      let hit = 0; for (let i = 0; i < 4000; i++) { const f = showFace(who, mind, tells, random); if (!f.long && f.look === tells[mind]) hit++; }
      const want = .855 * (PEOPLE[who].fakes && mind !== 'weak' ? 1 - PEOPLE[who].fakes : 1);
      assert.ok(Math.abs(hit / 4000 - want) < .03, `${who} ${mind} ${hit / 4000}`);
    }
  }
});

test('what a look means changes between runs', () => {
  const random = randomFrom(8), seen = new Set();
  for (let i = 0; i < 200; i++) seen.add(newTells('dominic', random).bluff);
  assert.equal(seen.size, 5);
});

// Everyone's moves are legal, and bluff sizes look like real ones.
test('bet sizes give nothing away', () => {
  const size = { strong: [], bluff: [] }, random = randomFrom(21);
  for (let k = 0; k < 6000; k++) {
    const g = deal({ stacks: [120, 120], dealer: 0, deck: shuffled(random) });
    play(g, { type: 'call' }); play(g, { type: 'raise', to: 6 }); play(g, { type: 'call' });
    if (g.turn !== 1) continue;
    const a = decide('dominic', viewFor(g, 1), newMemory(), {}, random);
    if (a.type === 'raise') size[a.mind].push(a.to);
  }
  const mean = l => l.reduce((a, b) => a + b, 0) / l.length;
  assert.ok(size.bluff.length > 300 && size.strong.length > 300);
  assert.ok(Math.abs(mean(size.strong) - mean(size.bluff)) < .4);
});

test('they notice: people who always fold get bluffed more by Dominic, and betting every hand gets you called', () => {
  const folder = newMemory(), shover = newMemory();
  for (let i = 0; i < 30; i++) { noticeMove(folder, 'fold', true); noticeMove(shover, 'raise', false); }
  assert.ok(PEOPLE.dominic.bluffs(folder, {}, false) > PEOPLE.dominic.bluffs(newMemory(), {}, false));
  const calls = memory => {
    const random = randomFrom(31); let n = 0;
    for (let k = 0; k < 1500; k++) { const g = deal({ stacks: [120, 120], dealer: 0, deck: shuffled(random) }); play(g, { type: 'raise', to: 40 }); n += decide('renata', viewFor(g, 1), memory, {}, random).type !== 'fold'; }
    return n / 1500;
  };
  assert.ok(calls(shover) > calls(newMemory()) + .1);
});

// A new person has to be a new problem: each one does something nobody else does.
test('the newer people each play their own way', () => {
  const run = (who, street, act, mood = {}, n = 1500) => {
    const random = randomFrom(17), out = []; for (let k = 0; k < n; k++) { const g = deal({ stacks: [140, 140], dealer: 0, deck: shuffled(random) }); play(g, { type: 'call' }); if (street) play(g, { type: 'check' }); act?.(g); if (g.turn !== 1) { play(g, { type: 'check' }); } if (!g.over && g.turn === 1) out.push([decide(who, viewFor(g, 1), newMemory(), {}, random, 50, mood), g]); } return out;
  };
  const share = (list, f) => list.filter(f).length / list.length;
  const calls = who => { const random = randomFrom(23); let n = 0, all = 0; for (let k = 0; k < 1500; k++) { const g = deal({ stacks: [140, 140], dealer: 1, deck: shuffled(random) }); play(g, { type: 'call' }); play(g, { type: 'check' }); play(g, { type: 'raise', to: 12 }); if (g.turn !== 1) continue; all++; n += decide(who, viewFor(g, 1), newMemory(), {}, random).type !== 'fold'; } return n / all; };
  assert.ok(calls('dot') > calls('renata') + .2 && calls('dot') > calls('terry') + .1, `Dot hardly ever lets go ${calls('dot')}`);
  const late = who => run(who, 1), traps = who => { const l = late(who).filter(([a]) => a.mind === 'strong'); return share(l, ([a]) => a.type === 'check'); };
  assert.ok(traps('penny') > .8 && traps('penny') > traps('renata') + .2, 'Mr. Penny checks his good hands');
  assert.ok(share(late('odette').filter(([a]) => a.type === 'raise'), ([a, g]) => a.to === choices(g).raise.max) === 1, 'Odette bets it all or nothing');
  const bluffs = mood => share(run('marcel', 1, null, mood), ([a]) => a.mind === 'bluff'); assert.ok(bluffs({ hot: true }) > bluffs({}) * 3, 'Marcel goes wild when he is angry');
  const lorne = late('lorne'); assert.ok(lorne.some(([a]) => a.mind === 'strong') && lorne.every(([a]) => a.type !== 'raise'), 'Lorne waits for the last card');
  // Bet at them after the flop, with nobody else in, and see how often they raise with nothing. Then check to them.
  const back = (who, move) => { const random = randomFrom(29); let n = 0, all = 0; for (let k = 0; k < 1500; k++) { const g = deal({ stacks: [140, 140], dealer: 1, deck: shuffled(random) }); play(g, { type: 'call' }); if (g.turn === 0 && !g.street) play(g, { type: 'check' }); if (g.turn !== 0 || g.street !== 1) continue; play(g, move); if (g.over || g.turn !== 1) continue; all++; const a = decide(who, viewFor(g, 1), newMemory(), {}, random); n += a.type === 'raise' && a.mind === 'bluff'; } assert.ok(all > 500); return n / all; };
  assert.ok(back('tanner', { type: 'raise', to: 6 }) > .15 && back('tanner', { type: 'check' }) < .08, 'Tanner bluffs when you bet, not when you check');
  assert.equal(back('dominic', { type: 'raise', to: 6 }), 0, 'and nobody else does that');
});

// The six who joined on 23 December 2026, one thing each, and nobody else does it.
test('the newest six each play their own way too', () => {
  const deals = (n, start) => { const random = randomFrom(37), out = []; for (let k = 0; k < n; k++) { const g = deal({ stacks: [140, 140], dealer: 1, deck: shuffled(random) }); play(g, { type: 'call' }); if (g.turn === 0 && !g.street) play(g, { type: 'check' }); if (g.turn === 0 && g.street === 1) { start(g); if (!g.over && g.turn === 1) out.push(g); } } return out; };
  const ask = (who, g, story, random, m = newMemory()) => decide(who, viewFor(g, 1), m, story, random, 50), rate = (l, f) => l.filter(f).length / l.length, others = me => cast.filter(w => w !== me);
  // Bet the flop, then check the next card: who called with nothing, and now bets?
  const float = who => { const random = randomFrom(3), all = deals(900, g => play(g, { type: 'raise', to: 8 })); return all.filter(g => { const story = {}, a = ask(who, g, story, random); if (a.type !== 'call' || a.mind !== 'weak') return false; play(g, a); if (g.over || g.turn !== 0) return false; play(g, { type: 'check' }); return g.turn === 1 && ask(who, g, story, random).mind === 'bluff'; }).length / all.length; };
  const floats = float('konstantin'); for (const w of others('konstantin')) assert.ok(floats > float(w) * 2 && floats > .05, `Konstantin ${floats}, ${w} ${float(w)}`);
  const flop = act => deals(900, g => play(g, act)), first = (who, act) => { const random = randomFrom(5); return rate(flop(act).map(g => ask(who, g, {}, random)), a => a.mind === 'bluff'); };
  assert.ok(first('marek', { type: 'check' }) > .25, 'Marek takes what nobody wants'); assert.ok(first('marek', { type: 'raise', to: 8 }) < .03);
  // Before the flop, nobody has raised yet: how often do they raise with nothing much?
  const opens = who => { const random = randomFrom(7), l = []; for (let k = 0; k < 900; k++) { const g = deal({ stacks: [140, 140], dealer: 1, deck: shuffled(random) }); if (g.turn === 1) l.push(ask(who, g, {}, random)); } return rate(l, a => a.mind === 'bluff'); };
  for (const w of others('ioana')) assert.ok(opens('ioana') > opens(w) + .08, `Ioana ${opens('ioana')}, ${w} ${opens(w)}`);
  // One try: she bets the flop with nothing, never the turn.
  const next = who => { const random = randomFrom(9), l = deals(1500, g => play(g, { type: 'check' })).filter(g => { const story = {}, a = ask(who, g, story, random); if (a.mind !== 'bluff') return false; play(g, a); play(g, { type: 'call' }); if (g.over || g.turn !== 0) return false; play(g, { type: 'check' }); g.again = !g.over && g.turn === 1 && ask(who, g, story, random).mind === 'bluff'; return true; }); return [l.length, rate(l, g => g.again)]; };
  assert.ok(next('marivic')[0] > 150 && next('marivic')[1] === 0, 'Marivic tries once'); assert.ok(next('dominic')[1] > .2);
  const sizes = who => { const random = randomFrom(11), l = deals(2500, g => play(g, { type: 'check' })).map(g => [ask(who, g, {}, random), viewFor(g, 1).pot]), mean = m => { const x = l.filter(([a]) => a.type === 'raise' && a.mind === m).map(([a, pot]) => a.to / pot); return x.reduce((a, b) => a + b, 0) / x.length; }; return mean('strong') / mean('bluff'); };
  assert.ok(sizes('harpreet') > 1.7, 'Harpreet’s size tells you'); assert.ok(sizes('marcel') < 1.2);
  // A bigger pot, so there's room for a small bet: ten each before the flop, then a third of the pot or all of it.
  const calls = (who, bet) => { const random = randomFrom(13), l = []; for (let k = 0; k < 900; k++) { const g = deal({ stacks: [140, 140], dealer: 1, deck: shuffled(random) }); play(g, { type: 'raise', to: 10 }); play(g, { type: 'call' }); if (g.turn !== 0) continue; play(g, { type: 'raise', to: 10 + bet }); l.push(ask(who, g, {}, random)); } return rate(l, a => a.type !== 'fold'); }, gap = who => calls(who, 7) - calls(who, 22);
  for (const w of others('elaine')) assert.ok(gap('elaine') > gap(w) + .1, `Elaine ${gap('elaine')}, ${w} ${gap(w)}`);
});
