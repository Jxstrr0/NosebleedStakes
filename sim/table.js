// Plays a whole match between a pretend player and one of the cast. Used by the tests and sim/run.js.
import { deal, play, viewFor, shuffled, randomFrom, chance, HOUSE } from '../rules.js';
import { PEOPLE, decide, showFace, newTells, newMemory, noticeMove, noticeCards, showsBluff, CLEAR } from '../players.js';
import { HEROES } from './heroes.js';

const MINDS = ['bluff', 'strong', 'weak', 'medium'];

// How sure the pretend player is that a look goes with a mind.
function sureReader(tells, clear, fakes, missesFakes) {
  return (mind, { look, long }) => {
    if (long && !missesFakes) return mind === 'medium' || mind === 'weak' ? .01 : look === tells[mind] ? .01 : .3;
    const base = mind === 'medium' ? 1 : 1 - clear;
    const slip = look === '' ? .4 : (tells.fidgets.includes(look) ? .25 : 0) + .02;
    return base * slip + (mind !== 'medium' && look === tells[mind] ? clear : 0);
  };
}
// Starts knowing nothing about the looks and counts what it sees when cards are turned up.
function learningReader(looks) {
  const seen = {}; for (const m of MINDS) seen[m] = { n: 0 };
  return {
    knows: (mind, { look }) => ((seen[mind][look] || 0) + .5) / (seen[mind].n + .5 * (looks.length + 1)),
    learn: (mind, look) => { seen[mind][look] = (seen[mind][look] || 0) + 1; seen[mind].n++; },
  };
}

// Options: hands, start (your chips), theirs, clear, house, seed, tip (told one true look at the start)
export function match(heroName, who, o = {}) {
  const { hands = 30, start = 120, theirs = 200, clear = CLEAR, house = HOUSE, rates, tip = false, marker = 0, count } = o;
  const random = randomFrom(o.seed ?? 1), hero = HEROES[heroName];
  const tells = newTells(who, random), memory = newMemory(), learner = learningReader(PEOPLE[who].looks);
  if (tip) for (let i = 0; i < 6; i++) learner.learn('bluff', tells.bluff);
  const learns = heroName === 'learns faces';
  const knows = learns ? learner.knows : sureReader(tells, clear, PEOPLE[who].fakes, heroName === 'misses fakes');
  let mine = start, their = theirs, biggest = 0, owed = 0, lent = false;
  for (let h = 0; h < hands; h++) {
    if (mine < 1) { if (marker && !lent) { mine = owed = marker; lent = true; } else break; }
    if (their < 40) their = theirs; // they buy in again so the match always has a full stack to win
    const before = mine, g = deal({ stacks: [mine, their], dealer: h % 2, deck: shuffled(random), house });
    let face = null, story = {}, seen = [], iBet = false, last = null;
    let street = 0;
    while (!g.over) {
      if (g.street !== street) { street = g.street; last = null; }
      if (g.turn === 0) {
        const view = viewFor(g, 0); view.theyChecked = last === 'check' || (view.street > 0 && view.dealer);
        const a = hero({ view, random, face, knows, rates: rates[who], memory });
        noticeMove(memory, a.type, view.toCall > 0 && view.facingBet);
        if (a.type === 'raise') iBet = view.street;
        play(g, a);
      } else {
        const a = decide(who, viewFor(g, 1), memory, story, random);
        face = showFace(who, a.mind, tells, random, clear);
        seen.push([a.mind, face.look]); last = a.type;
        if (count) { const k = a.type === 'raise' ? 'bet' : a.type === 'check' ? 'check' : 'other'; count[k] ??= {}; count[k][a.mind] = (count[k][a.mind] || 0) + 1; }
        play(g, a);
      }
    }
    // What you can learn: everything if cards were shown, the last look if they folded or showed off a bluff.
    if (g.result.shown) {
      for (const [m, l] of seen) learner.learn(m, l);
      if (iBet !== false) noticeCards(memory, chance(g.cards[0], g.board, random, 60) > .55);
    } else if (seen.length) {
      const [m, l] = seen.at(-1);
      if (g.result.winner === 0) learner.learn('weak', seen.length > 1 ? seen.at(-2)[1] : l);
      else if (m === 'bluff' && showsBluff(who, random)) learner.learn(m, l);
    }
    [mine, their] = g.stacks;
    biggest = Math.max(biggest, Math.abs(mine - before));
  }
  return { end: mine - owed, biggest, lent };
}

// How often each person's bets are bluffs, and checks are weak or traps. The pretend players
// who "know habits" are told the real numbers, so they're the toughest fair comparison.
export function measureHabits(matches = 150, people = Object.keys(PEOPLE)) {
  const start = { bluff: .4, weak: .5, trap: .1 }, rates = {};
  for (const who of people) {
    const count = {}; rates[who] = start;
    for (let i = 0; i < matches; i++) match('habits', who, { seed: 5000 + i, rates, count });
    const share = (k, m) => (count[k]?.[m] || 0) / Object.values(count[k] || { x: 1 }).reduce((a, b) => a + b, 0);
    rates[who] = { bluff: share('bet', 'bluff'), weak: share('check', 'weak'), trap: share('check', 'strong') };
  }
  return rates;
}

// Many matches: how often it passed (chips up by a third), went broke, and the average finish.
export function many(hero, who, n, o) {
  let up = 0, bust = 0, end = 0, big = 0;
  const start = o.start ?? 120, target = o.target ?? start * 4 / 3;
  for (let i = 0; i < n; i++) { const r = match(hero, who, { ...o, seed: 1 + i * 7919 }); up += r.end >= target; bust += r.end < 1; end += r.end; big += r.biggest; }
  return { up: up / n * 100, bust: bust / n * 100, end: end / n, big: big / n };
}

// A whole night, as in the first version: ten hands each with Dominic, Renata and Terry, carrying
// your chips along, then fifteen with Ambrose. His table costs 80 big blinds to sit at. Beat him by
// finishing ahead of where you sat down.
export const NIGHT = { people: ['dominic', 'renata', 'terry'], hands: 10, buyIn: 160, boss: 'ambrose', bossHands: 15, marker: 40 };
export function night(hero, seed, rates, o = {}) {
  let chips = 120, owed = 0, lent = false;
  for (const [i, who] of NIGHT.people.entries()) {
    const r = match(hero, who, { ...o, seed: seed * 31 + i, rates, start: chips, hands: NIGHT.hands });
    chips = r.end;
    if (chips < 1) { if (lent) return 'broke'; chips = owed = NIGHT.marker; lent = true; }
  }
  chips -= owed;
  if (chips < NIGHT.buyIn) return 'short';
  return match(hero, NIGHT.boss, { ...o, seed: seed * 31 + 9, rates, start: chips, hands: NIGHT.bossHands }).end > chips ? 'won' : 'lost to the boss';
}
