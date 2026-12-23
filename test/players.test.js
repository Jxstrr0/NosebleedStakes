import test from 'node:test';
import assert from 'node:assert/strict';
import { randomFrom, shuffled, deal, play, viewFor, choices } from '../rules.js';
import { PEOPLE, decide, showFace, newTells, newMemory, noticeMove, lookOdds, betOdds, leanOf, manner } from '../players.js';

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
      const want = .57 * (PEOPLE[who].fakes && mind !== 'weak' ? 1 - PEOPLE[who].fakes : 1);
      assert.ok(Math.abs(hit / 4000 - want) < .03, `${who} ${mind} ${hit / 4000}`);
    }
  }
});

test('what a look means changes between runs', () => {
  const random = randomFrom(8), seen = new Set();
  for (let i = 0; i < 200; i++) seen.add(newTells('dominic', random).bluff);
  assert.equal(seen.size, 5);
});

// The odds the pretend players use have to be the ones the game uses, or their numbers mean nothing.
test('the pretend players know the real odds of a look and of a bet', () => {
  const random = randomFrom(12), who = 'dominic', tells = newTells(who, random), n = 20000, view = { put: 0, toCall: 0, can: { raise: { min: 4, max: 400 } } };
  for (const mind of ['bluff', 'strong', 'weak', 'medium']) { const seen = {}; for (let i = 0; i < n; i++) { const { look } = showFace(who, mind, tells, random); seen[look] = (seen[look] || 0) + 1; } for (const look of ['', ...PEOPLE[who].looks]) assert.ok(Math.abs((seen[look] || 0) / n - lookOdds(mind, look, tells)) < .015, `${mind} ${look}`); }
  const lean = leanOf(who, tells); for (const mind of ['bluff', 'strong']) { const seen = {}; for (let i = 0; i < n; i++) { const m = manner(who, { type: 'raise', to: 40, mind }, view, tells, random); for (const k of [m.size, m.pace]) seen[k] = (seen[k] || 0) + 1; } for (const kinds of [['big', 'small'], ['slow', 'quick']]) for (const k of kinds) assert.ok(Math.abs((seen[k] || 0) / n - betOdds(mind, k, kinds, lean)) < .015, `${mind} ${k}`); }
});

// Tells are the smaller half of the game: one alone is never proof, of a bluff or of a hand (docs/tells.md).
test('no single look or bet gives anyone away', () => {
  for (const who of cast) { const tells = newTells(who, randomFrom(2)), lean = leanOf(who, tells);
    for (const look of PEOPLE[who].looks) { const a = lookOdds('bluff', look, tells), b = lookOdds('strong', look, tells); assert.ok(Math.max(a / b, b / a) < 9, `${who} ${look}`); }
    for (const k of ['big', 'small', 'slow', 'quick']) { const kinds = ['big', 'small'].includes(k) ? ['big', 'small'] : ['slow', 'quick']; assert.ok(betOdds('bluff', k, kinds, lean) / betOdds('strong', k, kinds, lean) < 6); } }
});

test('how a bluff changes someone’s bets is shuffled between careers, stays put in one, and only ever changes the size and the pace', () => {
  const random = randomFrom(4), seen = {}; for (let i = 0; i < 400; i++) { const t = newTells('dominic', random), l = leanOf('dominic', t); assert.equal(leanOf('dominic', structuredClone(t)), l); seen[l] = (seen[l] || 0) + 1; }
  for (const k of ['big', 'small', 'slow', 'quick']) assert.ok(seen[k] > 60, k);
  const view = { put: 0, toCall: 10, can: { raise: { min: 20, max: 80 } } }, tells = newTells('dominic', random);
  for (let i = 0; i < 2000; i++) { const a = { type: 'raise', to: 20 + i % 61, mind: 'bluff' }, m = manner('dominic', a, view, tells, random); assert.ok(m.to >= 20 && m.to <= 80 && Number.isInteger(m.to)); if (!m.size) assert.equal(m.to, a.to); }
  for (const type of ['call', 'check', 'fold']) assert.equal(manner('dominic', { type, mind: 'weak' }, view, tells, random).size, '');
});

// Everyone's moves are legal, and before manner() has touched them bluffs are sized like real bets.
test('a bet is decided the same way with or without a hand', () => {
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
