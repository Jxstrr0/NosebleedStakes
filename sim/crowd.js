// The paper test for a full table: how much does a pretend player win in a night?
// Poker first, people second: outplaying the table should beat waiting for cards, and faces add to it.
//   node sim/crowd.js 600
//   node sim/crowd.js 600 regulars habits "any win"   one table, one player, one plan for getting up
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { viewFor, score, chance, live } from '../rules.js';
import { bet, newMemory, PEOPLE, CLEAR, lookOdds, betOdds, leanOf } from '../players.js';
import { Crowd, TABLES, LIT } from '../crowd.js';


const MINDS = ['strong', 'bluff', 'weak', 'medium'];
const used = new Uint8Array(52), mine = new Array(7), their = new Array(7);
// Chances against one person who's strong, in the middle, or has nothing.
// `backs`: what you know about their cards, if you cheated to find out. Either [high, high], ten and up, or { ranks: [r, r] }.
// Then `odds` says how likely each of the three is now.
function threeWays(cards, board, random, n = 45, backs = null) {
  used.fill(0); for (const c of cards) used[c] = 1; for (const c of board) used[c] = 1;
  const draw = () => { let c; do c = Math.floor(random() * 52); while (used[c]); used[c] = 1; return c; };
  const early = ([a, b]) => { const x = a >> 2, y = b >> 2; return Math.max(x, y) * 1.6 + Math.min(x, y) * .7 + (x === y ? 14 : 0) + ((a & 3) === (b & 3) ? 1.5 : 0) - Math.min(4, Math.abs(x - y)) * .4; };
  const rate = h => board.length ? score([...h, ...board]) : early(h);
  const deals = Array.from({ length: n }, () => { const h = [draw(), draw()]; used[h[0]] = used[h[1]] = 0; return { h, v: rate(h) }; }).sort((a, b) => b.v - a.v);
  mine[5] = cards[0]; mine[6] = cards[1];
  const s = Math.round(n * .22), m = Math.round(n * .52);
  // My share of the pot against some hands, each played out twice.
  const share = hands => { let w = 0; for (const { h } of hands) for (let k = 0; k < 2; k++) { used[h[0]] = used[h[1]] = 1; their[5] = h[0]; their[6] = h[1]; for (let j = 0; j < 5; j++) mine[j] = their[j] = j < board.length ? board[j] : draw(); const x = score(mine), y = score(their); w += x > y ? 1 : x === y ? .5 : 0; for (let j = board.length; j < 5; j++) used[mine[j]] = 0; used[h[0]] = used[h[1]] = 0; } return hands.length ? w / hands.length / 2 : .5; };
  const groups = [deals.slice(0, s), deals.slice(s, m), deals.slice(m)];
  if (!backs) { const [strong, medium, nothing] = groups.map(share); return { strong, medium, nothing }; }
  if (backs.ranks) { // you know both ranks, so only the suits are left to guess
    const [x, y] = backs.ranks, them = [];
    for (let p = 0; p < 4; p++) for (let q = 0; q < 4; q++) { const h = [x * 4 + p, y * 4 + q]; if (h[0] !== h[1] && !used[h[0]] && !used[h[1]]) them.push({ h, v: rate(h) }); }
    const e = share(them), place = them.reduce((a, o) => a + deals.filter(d => d.v > o.v).length, 0) / them.length, is = (a, b) => place >= a && place < b ? 1 : .02;
    return { strong: e, medium: e, nothing: e, odds: { strong: is(0, s), medium: is(s, m), nothing: is(m, n + 1) } };
  }
  const highs = ([a, b]) => (a >> 2 >= 8) + (b >> 2 >= 8), fit = groups.map(g => g.filter(d => highs(d.h) === backs[0] + backs[1])), part = k => (fit[k].length + .1) / groups[k].length;
  const [strong, medium, nothing] = fit.map(f => share(f.slice(0, 24)));
  return { strong, medium, nothing, odds: { strong: part(0), medium: part(1), nothing: part(2) } };
}

const cards = (raiseAt, extra) => ({ view, random }) => {
  const e = chance(view.cards, view.board, random, 60, view.foes), fair = 1 / (view.foes + 1), odds = view.toCall / (view.pot + view.toCall);
  if (e > fair + (1 - fair) * raiseAt && view.can.raise && view.raises < 3) return bet(view, .75, random);
  if (view.can.check) return { type: 'check' };
  return e - .04 * view.raises > odds + extra ? { type: 'call' } : { type: 'fold' };
};
// One brain for "habits", "reads bets" and "reads faces". It works out what each move is worth from the bets, the
// position and how each person usually plays. "reads bets" also knows what bluffing does to the size and pace of each
// person's bets, and "reads faces" knows that and the small signs. "learns" ones only know what's in their notes.
const MIX = { strong: .2, bluff: 0, weak: .48, medium: .32 };
const FOLDS = { strong: .03, medium: .4, weak: .85, bluff: .85 }; // how often each folds to a fair-sized bet
const thinker = (faces, bets) => ({ view, random, t, rates, knows, says, backs }) => {
  const open = threeWays(view.cards, view.board, random), g = t.g, { can, pot, toCall } = view; let e = 1, known = 1, gone = 1, callers = 0, soft = 0;
  for (const i of live(g)) {
    if (!i) continue;
    const w = backs?.[i] ? threeWays(view.cards, view.board, random, 150, backs[i]) : open, last = t.seen[i].at(-1), stale = !last || (last.street < g.street && last.type === 'check'), type = stale ? 'none' : last.type, r = rates[t.people[i]];
    let p = type === 'none' ? { ...MIX } : { ...r[type] };
    if (faces && last && type !== 'none') for (const m of MINDS) p[m] *= knows(i, m, last.look, last.long);
    if (bets && type === 'raise') for (const m of ['strong', 'bluff']) p[m] *= says(i, m, last);
    if (w.odds) { p.strong *= w.odds.strong; p.medium *= w.odds.medium; p.weak *= w.odds.nothing; p.bluff *= w.odds.nothing; }
    const sum = MINDS.reduce((a, m) => a + p[m], 0) || 1; for (const m of MINDS) p[m] /= sum;
    e *= p.strong * w.strong + p.medium * w.medium + (p.weak + p.bluff) * w.nothing;
    const f = !view.street && type === 'none' ? r.early : Math.min(.95, MINDS.reduce((a, m) => a + p[m] * FOLDS[m], 0) * r.late / .54);
    gone *= f; callers += 1 - f; if (w.odds) known *= MINDS.reduce((a, m) => a + p[m] * (1 - FOLDS[m]) * (w[m] ?? w.nothing), 0) / (MINDS.reduce((a, m) => a + p[m] * (1 - FOLDS[m]), 0) || 1); soft += (!view.street ? 1 - r.early : 1 - r.late) / view.foes;
  }
  // The more people a table calls with, the weaker the hands that call you.
  const a = Math.min(1, .22 / soft), b = Math.min(1 - a, .3 / soft), called = backs ? known : (a * open.strong + b * open.medium + (1 - a - b) * open.nothing) ** Math.max(1, callers);
  const worth = b => gone * pot + (1 - gone) * (called * (pot + 2 * b - toCall) - b);
  let best = can.check ? { type: 'check' } : { type: 'fold' }, top = can.check ? e * pot * .85 : 0;
  if (can.call) { const v = (e * (pot + toCall) - toCall) * .95; if (v > top + pot * .02) { top = v; best = { type: 'call' }; } }
  if (can.raise && view.raises < 3) for (const share of [.6, 1]) { const v = worth(toCall + (pot + toCall) * share); if (v > top + pot * .04) { top = v; best = bet(view, share, random); } }
  return best;
};
export const HEROES = { 'good cards': cards(.45, .02), '  loose': cards(.32, -.02), '  patient': cards(.55, .08), 'habits': thinker(false, false), 'reads bets': thinker(false, true), 'reads faces': thinker(true, true), 'learns bets': thinker(false, true), 'learns faces': thinker(true, true), 'all in': ({ view }) => view.can.raise ? { type: 'raise', to: view.can.raise.max } : { type: view.can.check ? 'check' : 'call' } };

// When to get up. The default is to stay for 40 hands, or until someone's cleaned out.
export const PLANS = {
  stay: t => t.table.prizes ? t.hand >= 150 : t.hand >= 40 || t.heat === 2 && t.late >= 1, // in a raid, take the one safe hand and go
  'one lucky hand': t => t.hand >= 40 || t.stacks[0] >= 200 + 40,      // up ten big blinds, gone
  'to the end': t => t.hand >= 150,
  'any win': t => t.hand >= 40 || t.stacks[0] > 200,
  'dodge blinds': t => t.stacks[0] && t.ducked,                         // leaves before the blinds reach them
};
// What the learner makes of a look: only what its notes say, plus the true tips it has about each person.
export const learner = (t, tips = t.people.map(w => w && [PEOPLE[w].tip ?? 'bluff'])) => (i, m, look, long) => {
  if (m === 'medium' || long) return 1 / 6; // a look held too long is a fake, and says nothing it knows
  const n = t.notes[i], tip = tips[i].includes(m), sum = PEOPLE[t.people[i]].looks.reduce((a, l) => a + (n[l]?.[m] || 0), 0);
  return ((n[look]?.[m] || 0) + .5 + (tip && look === t.tells[i][m] ? 3 : 0)) / (sum + 3 + (tip ? 6 : 0));
};
// What a bet's size and pace say, from the notes: how many of the bets seen turned over were like this one. `told`: knows how bluffing changes them (an edge).
const KINDS = [['size', ['big', 'small']], ['pace', ['slow', 'quick']]];
export const bettor = (t, told) => (i, m, last) => KINDS.reduce((a, [key, kinds]) => {
  if (told) return a * betOdds(m, last[key], kinds, leanOf(t.people[i], t.tells[i]));
  const n = t.notes[i], all = n.bet?.[m] || 0, odd = kinds.reduce((a, k) => a + (n[k]?.[m] || 0), 0), hit = last[key] ? n[last[key]]?.[m] || 0 : all - odd; return a * (hit + (last[key] ? .8 : 4.4)) / (all + 6);
}, 1);
export function sit(hero, seed, table, rates, count, clear = CLEAR, plan = 'stay') {
  const t = new Crowd(seed, table), random = t.random, tells = t.tells;
  // A look held too long is a fake: a bluffer's face means strong, and the other way round.
  const sure = (i, m, look, long) => { if (long) return m === (look === tells[i].strong ? 'bluff' : 'strong') ? 1 : .01; return lookOdds(m, look, tells[i], t.table.dark ? Math.max(clear, LIT) : clear); };
  const learnt = learner(t), learns = hero.startsWith('learns'), says = bettor(t, !learns);
  let faced = 0, shown = 0;
  while (!t.end) {
    const g = t.startHand(); if (t.light) t.shine(1 + Math.floor(random() * 3)); // a blackout: the light goes anywhere
    while (!g.over) {
      if (g.turn) { const facing = g.lastBettor === 0 && (g.street ? 'late' : 'early'), a = t.theirs(); if (count) { if (facing) { const e = count[t.people[a.seat]][facing] ??= [0, 0]; e[0] += a.type === 'fold'; e[1]++; } const k = count[t.people[a.seat]][a.type] ??= {}; k[a.mind] = (k[a.mind] || 0) + 1; } }
      else { const view = viewFor(g, 0); if (view.street) faced += view.foes, shown++; t.yours(HEROES[hero]({ view, random, t, rates, says, knows: learns ? learnt : sure })); }
    }
    t.ducked = (t.dealer + 2) % 4 === 3 || t.hand >= 40; // next hand would be your big blind
    if (!t.end && PLANS[plan](t)) t.cashOut();
  }
  return { won: t.end === 'won', end: t.end, hands: t.hand, foes: faced / (shown || 1), chips: t.worth };
}
export function measure(table, n = 60) {
  const start = { strong: .4, bluff: .2, weak: .2, medium: .2 }; let rates = Object.fromEntries(table.people.map(w => [w, { early: .5, late: .54, raise: start, call: start, check: start, fold: start }]));
  const count = Object.fromEntries(table.people.map(w => [w, {}]));
  for (let i = 0; i < n; i++) sit('habits', 9000 + i, table, rates, count);
  for (const w of table.people) for (const k of ['raise', 'call', 'check', 'fold']) { const c = count[w][k] || {}, s = Object.values(c).reduce((a, b) => a + b, 0) || 1; rates[w] = { ...rates[w], [k]: Object.fromEntries(MINDS.map(m => [m, (c[m] || 0) / s])) }; }
  for (const w of table.people) for (const k of ['early', 'late']) { const e = count[w][k] || [1, 2]; rates[w][k] = e[0] / e[1]; }
  return rates;
}
if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) {
  const n = +process.argv[2] || 600, only = process.argv[3];
  console.log(`${n} nights each. A night is up to 40 hands with 50 big blinds. Give or take ${(1.96 * 50 / Math.sqrt(n)).toFixed(1)} big blinds.`);
  for (const name of Object.keys(TABLES)) {
    if (only && only !== name) continue;
    const names = process.argv[4]?.split(',') || Object.keys(HEROES), out = []; let next = 0, bets;
    const lane = async () => { while (next < names.length) { const i = next++; out[i] = await new Promise((ok, no) => new Worker(fileURLToPath(import.meta.url), { workerData: { hero: names[i], n, name, plan: process.argv[5] || 'stay' } }).on('message', m => { bets = m.bets; ok(m.line); }).on('error', no)); } };
    await Promise.all([lane(), lane(), lane(), lane()]);
    console.log(`\n${TABLES[name].name}   (bets that are bluffs: ${bets})\n${out.join('\n')}`);
  }
} else if (!isMainThread && workerData.name) { // side.js starts its own workers
  const { hero, n, name, plan } = workerData, table = TABLES[name], rates = measure(table); let won = 0, hands = 0, foes = 0, up = 0, ahead = 0, broke = 0;
  for (let i = 0; i < n; i++) { const r = sit(hero, 1 + i * 7919, table, rates, null, CLEAR, plan); won += r.won; up += (r.chips - 200) / 4; ahead += r.chips > 200; broke += !r.chips; hands += r.hands; foes += r.foes; }
  parentPort.postMessage({ line: `  ${hero.padEnd(13)} ${up < 0 ? '' : '+'}${(up / n).toFixed(1)} big blinds a night, ${(up / hands * 100).toFixed(0)} per 100 hands   ahead ${(ahead / n * 100).toFixed(0)}%   cleans them out ${(won / n * 100).toFixed(0)}%   broke ${(broke / n * 100).toFixed(0)}%   ${(hands / n).toFixed(0)} hands, ${(foes / n).toFixed(1)} against you after the flop`, bets: table.people.map(w => `${PEOPLE[w].name} ${(rates[w].raise.bluff * 100).toFixed(0)}%, folds ${(rates[w].early * 100).toFixed(0)}/${(rates[w].late * 100).toFixed(0)}%`).join(', ') });
}
