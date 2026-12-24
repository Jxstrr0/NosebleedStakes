import test from 'node:test';
import assert from 'node:assert/strict';
import { deal, play, choices, viewFor, shuffled, randomFrom, live, pot } from '../rules.js';
import { PEOPLE, newMemory } from '../players.js';
import { STYLE, place, decideDeep } from '../nolimit.js';
import { TABLES } from '../crowd.js';
import { run, DEEP } from '../sim/deep.js';

const card = name => '23456789TJQKA'.indexOf(name[0]) * 4 + 'cdhs'.indexOf(name[1]);

test('everyone has a deep-stack style', () => { for (const who of Object.keys(PEOPLE)) assert.ok(STYLE[who], who); });

test('hands are in a sensible order before the flop', () => {
  const p = (a, b) => place([card(a), card(b)]);
  assert.ok(p('As', 'Ah') < p('Ks', 'Kh') && p('As', 'Ks') < p('As', 'Kh') && p('Js', 'Ts') < p('Kh', '2c') && p('7h', '2c') > .9);
  assert.ok(p('As', 'Ah') < .01);
});

test('deep side pots pay the right people, chip by chip', () => {
  const house = DEEP.stakes; let side = 0;
  for (let s = 1; s <= 3000; s++) {
    const r = randomFrom(s), stacks = Array.from({ length: 4 }, () => 1 + Math.floor(r() * (r() < .5 ? 60 : 900))), total = stacks.reduce((a, b) => a + b), g = deal({ stacks, dealer: s % 4, deck: shuffled(r), house });
    while (!g.over) { const c = choices(g), x = r(); play(g, c.raise && x < .35 ? { type: 'raise', to: x < .1 ? c.raise.max : c.raise.min } : { type: c.check ? 'check' : x < .85 ? 'call' : 'fold' }); }
    assert.equal(g.stacks.reduce((a, b) => a + b), total);
    const { won, pots, scores, shown } = g.result, due = g.put.map(() => 0); if (pots.length > 1) side++;
    for (let c = 0; c < Math.max(...g.put); c++) { // each chip goes to the best hand among those who matched it
      const who = live(g).filter(i => g.put[i] > c), best = shown ? Math.max(...who.map(i => scores[i])) : 0, take = who.filter(i => !shown || scores[i] === best);
      for (const i of take) due[i] += g.put.filter(p => p > c).length / take.length;
    }
    due.forEach((d, i) => assert.ok(Math.abs(d - won[i]) < pots.length + .01, `seed ${s}`)); // odd chips
  }
  assert.ok(side > 500);
});

test('a decision only depends on what that person can see', () => {
  for (let s = 1; s < 60; s++) {
    const deck = shuffled(randomFrom(s)), g = deal({ stacks: [200, 200, 200, 200], dealer: s % 4, deck, house: DEEP.stakes });
    const h = structuredClone(g), me = g.turn, hidden = h.cards.map((_, i) => i).filter(i => i !== me); // swap everyone else's cards about
    [h.cards[hidden[0]], h.cards[hidden[1]], h.cards[hidden[2]]] = [h.cards[hidden[2]], h.cards[hidden[0]], h.cards[hidden[1]]]; h.deck.reverse();
    const act = x => decideDeep('ambrose', viewFor(x, me), newMemory(), {}, randomFrom(9));
    assert.deepEqual(act(g), act(h));
  }
});

test('the poker looks like poker, and shoving or waiting is no way to win', () => {
  const t = TABLES.regulars, { all, s, n } = run('waits for cards', t, 2500), pots = all.pots / n;
  assert.ok(pots > 5 && pots < 20, `average pot ${pots}`); assert.ok(all.allin / n < .04, `all in ${all.allin / n}`);
  s.forEach(p => assert.ok(p.plays / p.hands > .08 && p.plays / p.hands < .65));
  assert.ok(run('shoves', t, 1200).per100 < -100);
});
