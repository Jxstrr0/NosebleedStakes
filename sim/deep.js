// Deep, ordinary no-limit hold'em: what kind of poker do the computer players play, and does playing well pay?
// Every hand starts with everyone on 100 big blinds, so one big pot never colours the next hand.
//   node sim/deep.js 20000             every table
//   node sim/deep.js 20000 regulars "plays well,shoves"    one table, some players
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { viewFor, chance, live, pot } from '../rules.js';
import { place, guess, against, decideDeep } from '../nolimit.js';
import { PEOPLE } from '../players.js';
import { Crowd, TABLES } from '../crowd.js';

export const DEEP = { deep: !process.env.OLD, stakes: { small: 1, big: 2, ante: 0, limit: 1e9 }, mine: 200, brings: 200, leaves: 0 };
const BIG = DEEP.stakes.big, to = (view, n) => { const { min, max } = view.can.raise; return { type: 'raise', to: Math.max(min, Math.min(max, Math.round(n))) }; };
const idle = view => ({ type: view.can.check ? 'check' : 'fold' });

// Pretend players for your seat.
const waits = ({ view, random }) => { // only the best cards, then bets them. Never bluffs, never adjusts
  const c = place(view.cards);
  if (!view.street) return c < .05 && view.can.raise && view.raises < 3 ? to(view, (view.put + view.toCall) * 3 + view.pot * .2) : c < .09 && view.can.call && view.toCall <= 8 * BIG ? { type: 'call' } : idle(view);
  const e = chance(view.cards, view.board, random, 60, view.foes);
  if (e > .75 && view.can.raise && view.raises < 2) return to(view, view.put + view.toCall + (view.pot + view.toCall) * .7);
  return view.can.check ? { type: 'check' } : e > .68 + .08 * view.raises ? { type: 'call' } : { type: 'fold' };
};
// Ordinary sound poker: position, sensible sizes, bets good hands, one try at a pot nobody wants, and believes big bets.
const sound = ({ view, random, g }) => {
  const c = place(view.cards), after = live(g).filter(i => i && (i - g.dealer + 3) % 4 > (0 - g.dealer + 3) % 4).length, last = !after;
  if (!view.street) {
    const extra = view.put + view.toCall;
    if (!view.raises) return c < (last ? .38 : .24) && view.can.raise ? to(view, BIG * 3 + (view.pot - 3 * BIG / 2)) : view.can.check ? { type: 'check' } : { type: 'fold' };
    if (c < .045 && view.can.raise && view.raises < 4) return to(view, extra * 3);
    return c < (view.raises > 1 ? .06 : last ? .24 : .16) && view.toCall <= view.pot ? { type: 'call' } : idle(view);
  }
  const e = chance(view.cards, view.board, random, 80, view.foes), share = view.toCall / (view.pot - view.toCall || 1), odds = view.toCall / (view.pot + view.toCall);
  if (view.can.check) {
    if (e > .62 && view.can.raise) return to(view, view.put + view.pot * .66);
    if (view.street < 3 && view.foes === 1 && view.can.raise && random() < (last ? .5 : .25)) return to(view, view.put + view.pot * .5);
    return { type: 'check' };
  }
  const mark = .10 + .06 * Math.min(share, 2) + .05 * (view.street - 1) + .08 * (view.raises - 1); // what a bet says about their cards
  if (e - mark > .74 && view.can.raise && view.raises < 3) return to(view, view.put + view.toCall + (view.pot + view.toCall) * .8);
  return e - mark > odds ? { type: 'call' } : { type: 'fold' };
};
// The same sound start, but knows how each person here plays: how often they let go of a bet, and how often their own bets are nothing.
// It's what someone who has watched them for a few nights would know. Never their cards, and never a face.
const reader = o => {
  const { view, random, g, t, know } = o; if (!view.street) return sound(o);
  const foes = live(g).filter(Boolean), lists = guess(view, foes, { heat: .45, honest: .6 }, random, 40, view.bettor), { can, pot: chips, toCall } = view, who = i => know[i - 1], back = l => l.slice(Math.floor(l.length * .5)), front = l => l.slice(0, Math.ceil(l.length * .4));
  const e = against(view, lists, random, 120), called = against(view, lists, random, 90, .5), gone = foes.reduce((a, i) => a * who(i).folds, 1);
  if (can.check) {
    const bet = chips * .66, worth = gone * chips + (1 - gone) * (called * (chips + 2 * bet) - bet), free = e * chips * .9;
    return can.raise && worth > free + chips * .05 && (called > .5 || view.street < 3 || gone > .5) ? to(view, view.put + bet) : { type: 'check' };
  }
  const b = view.bettor > 0 ? who(view.bettor).bluffs[view.street] : .2, i = foes.indexOf(view.bettor), real = view.raises > 1 ? b * .4 : b;
  const strong = against(view, lists.map((l, k) => k === i ? front(l) : l), random, 90), weak = i < 0 ? e : against(view, lists.map((l, k) => k === i ? back(l) : l), random, 90), mine = real * weak + (1 - real) * strong;
  if (strong > .66 && can.raise && view.raises < 3) return to(view, view.put + toCall + (chips + toCall) * .75);
  return mine > toCall / (chips + toCall) + (view.street < 3 ? .04 : .01) ? { type: 'call' } : { type: 'fold' };
};
export const HEROES = {
  'plays the people': reader,
  'folds': ({ view }) => idle(view),
  'waits for cards': waits,
  'plays well': sound,
  'shoves': ({ view }) => view.can.raise ? to(view, 1e9) : { type: view.can.check ? 'check' : 'call' },
  'shoves good cards': ({ view }) => view.street ? { type: view.can.check ? 'check' : 'call' } : place(view.cards) < .09 ? view.can.raise ? to(view, 1e9) : { type: view.can.check ? 'check' : 'call' } : idle(view),
  'calls everything': ({ view }) => ({ type: view.can.check ? 'check' : 'call' }),
  'bets everything': ({ view }) => view.can.raise && view.raises < 2 ? to(view, view.put + view.toCall + (view.pot + view.toCall) * .6) : { type: view.can.check ? 'check' : 'call' },
};

// `n` hands at one table. Returns your winnings per 100 hands in big blinds, and how each person played.
export function run(hero, table, n, seed = 1) {
  const know = hero === 'plays the people' ? run('plays well', table, 2500, 77).s.map(p => ({ folds: p.folded / (p.faced || 1), bluffs: p.bluffs.map((b, k) => b / (p.bets[k] || 1)) })) : null;
  const t = new Crowd(seed, { ...table, ...DEEP }), s = table.people.map(() => ({ hands: 0, plays: 0, raises: 0, again: 0, facedRaise: 0, saw: 0, showed: 0, bets: [0, 0, 0, 0], bluffs: [0, 0, 0, 0], faced: 0, folded: 0, won: 0 })), all = { pots: 0, allin: 0, walks: 0, flop: 0, big: 0 };
  let sum = 0, sq = 0;
  for (let h = 0; h < n; h++) {
    t.stacks = t.stacks.map(() => 200); t.end = null;
    const g = t.startHand(), did = s.map(() => ({}));
    while (!g.over) {
      if (!g.turn) { t.yours(HEROES[hero]({ view: viewFor(g, 0), random: t.random, g, t, know })); continue; }
      const i = g.turn - 1, v = viewFor(g, g.turn), a = t.theirs(), p = s[i];
      if (!a.type) throw new Error('no move');
      if (!v.street) { if (a.type === 'raise') { did[i].raise = did[i].play = 1; } if (a.type === 'call') did[i].play = 1; if (v.raises === 1 && v.facingBet) { p.facedRaise++; p.again += a.type === 'raise'; } }
      else if (v.facingBet && v.toCall) { p.faced++; p.folded += a.type === 'fold'; }
      if (a.type === 'raise') { p.bets[v.street]++; p.bluffs[v.street] += a.mind === 'bluff'; }
    }
    s.forEach((p, i) => { p.hands++; p.plays += !!did[i].play; p.raises += !!did[i].raise; if (g.board.length && g.log.every(m => m.seat !== i + 1 || m.type !== 'fold' || m.street)) p.saw++; if (g.result.shown && !g.folded[i + 1]) p.showed++; p.won += g.stacks[i + 1] - 200; });
    all.pots += pot(g) / BIG; all.flop += g.board.length > 0; all.big += pot(g) > 100 * BIG; all.allin += g.put.filter(x => x >= 200).length > 1;
    const x = (g.stacks[0] - 200) / BIG; sum += x; sq += x * x;
  }
  const mean = sum / n; return { per100: mean * 100, give: 196 * Math.sqrt((sq / n - mean * mean) / n), s, all, n };
}
const pc = (a, b) => `${Math.round(a / (b || 1) * 100)}%`.padStart(4);
if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) {
  const n = +process.argv[2] || 20000, jobs = Object.keys(TABLES).filter(k => !process.argv[3] || process.argv[3].split(',').includes(k)).flatMap(id => (process.argv[4]?.split(',') || Object.keys(HEROES)).map(hero => ({ id, hero, n }))), out = [];
  let next = 0; const lane = async () => { while (next < jobs.length) { const i = next++; out[i] = await new Promise((ok, no) => new Worker(fileURLToPath(import.meta.url), { workerData: jobs[i] }).on('message', ok).on('error', no)); } };
  await Promise.all([lane(), lane(), lane(), lane()]);
  for (const id of new Set(jobs.map(j => j.id))) {
    const rows = out.filter((_, i) => jobs[i].id === id), names = jobs.filter(j => j.id === id).map(j => j.hero), { s, all } = rows[0];
    console.log(`\n${TABLES[id].name}\n${rows.map((r, i) => `  ${names[i].padEnd(18)} ${(r.per100 > 0 ? '+' : '') + r.per100.toFixed(0)} big blinds per 100 hands (give or take ${r.give.toFixed(0)})`).join('\n')}`);
    console.log(`  pot ${(all.pots / n).toFixed(1)} big blinds, flop seen ${pc(all.flop, n)}, over 100 big blinds ${pc(all.big, n)}, all in ${pc(all.allin, n)}`);
    s.forEach((p, i) => console.log(`  ${PEOPLE[TABLES[id].people[i]].name.padEnd(11)} plays ${pc(p.plays, p.hands)}  raises first ${pc(p.raises, p.hands)}  re-raises ${pc(p.again, p.facedRaise)}  folds to a bet ${pc(p.folded, p.faced)}  shows down ${pc(p.showed, p.saw)}  bluffs flop/turn/river ${[1, 2, 3].map(k => pc(p.bluffs[k], p.bets[k])).join('')}  ${(p.won / 2 / p.hands * 100).toFixed(0)} per 100`));
  }
} else if (!isMainThread && workerData?.hero) parentPort.postMessage(run(workerData.hero, TABLES[workerData.id], workerData.n));
