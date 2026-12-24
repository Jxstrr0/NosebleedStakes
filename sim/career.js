// The career test: pretend players go through whole careers, using the real career.js and crowd.js.
// How many nights does each room take, who gets stuck, and is there a shortcut that beats playing well?
//   node sim/career.js                    everyone, 60 careers each of up to 80 nights
//   node sim/career.js 200 80 good,cheat  200 careers, up to 80 nights, only these players
//   node sim/career.js edges 1500         what each edge is worth in each room, 1,500 nights each
//   TUNE='{"CAUGHT":[0.02,0.1],"ROOMS.limit.opens":3000}' node sim/career.js    try numbers without editing the game
//
// ADDING THINGS
//   A room or table: nothing to do. It's picked up from ROOMS and TABLES.
//   An edge: say how a player uses it in USES below, or nobody will. The test prints a warning until you do.
//   A new way to play a career: add a line to PLAYERS.
//   A harder career (twists.js): nothing to do. Put its name after anyone's: good+bus,priest+masks
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { viewFor, chance } from '../rules.js';
import { TABLES } from '../crowd.js';
import * as CAREER from '../career.js';
import { HEROES, PLANS as SIT, learner, bettor, measure } from './crowd.js';
import { TWISTS } from '../twists.js';
import { choose, afford } from '../rounds.js';
import { EXTRAS } from '../climb.js';
EXTRAS.on = true; // the career from before the climb. For the climb it's sim/climb.js

const { Career, ROOMS, EDGES } = CAREER;
// Numbers to try out. "ROOMS.limit.opens" finds a room by its id; a list is swapped whole.
for (const [path, value] of Object.entries(JSON.parse(process.env.TUNE || '{}'))) {
  const keys = path.split('.'), find = (o, k) => o[k] ?? o.find?.(x => x.id === k) ?? (() => { throw new Error(`TUNE: no ${path}`); })();
  let o = { ...CAREER, TABLES }; for (const k of keys.slice(0, -1)) o = find(o, k);
  const key = keys.at(-1); if (Array.isArray(value)) o[key].splice(0, Infinity, ...value); else o[key] = value;
}

// plays    how they play a hand (HEROES in crowd.js). `slips` is how often they do something from the second one instead
// eyes     how often they catch the small sign on someone's face. A guess: nobody has been timed at it, so 'good no faces' has to do well too
// takes    which kind of edge they pick
// cheats   the most crooked moves they'll try in a night
// rolls    how many buy-ins they want in the bank before sitting in a room (they need one at the last resort)
// only     never leaves this room      leaves  when they get up (PLANS below)
// scenes   what they do between nights (rounds.js): 'kind', 'mean' or 'walk' past. Left out, it follows `takes`
const PLAYERS = {
  beginner: { plays: '  loose', eyes: .3, takes: 'clean', rolls: 1 },
  average: { plays: 'learns faces', slips: [.5, 'good cards'], eyes: .2, takes: 'clean', rolls: 1 },
  good: { plays: 'learns faces', eyes: .5, takes: 'clean', rolls: 2 },
  'good no faces': { plays: 'learns bets', eyes: 0, takes: 'clean', rolls: 2 },
  'good in a rush': { plays: 'learns faces', eyes: .5, takes: 'clean', rolls: 1 },
  'no edges': { plays: 'learns faces', eyes: .5, takes: null, rolls: 2 },
  'cheats a bit': { plays: 'learns faces', eyes: .5, takes: 'crooked', cheats: 2, rolls: 2 },
  'cheats a lot': { plays: 'learns faces', eyes: .5, takes: 'crooked', cheats: 6, rolls: 2 },
  'average cheat': { plays: 'learns faces', slips: [.5, 'good cards'], eyes: .2, takes: 'crooked', cheats: 2, rolls: 1 },
  'waits for cards': { plays: '  patient', eyes: 0, takes: 'clean', rolls: 1 },
  'all in': { plays: 'all in', eyes: 0, takes: 'clean', rolls: 1 },
  grinder: { plays: 'learns faces', eyes: .5, takes: 'clean', rolls: 1, only: 'staff' },
  // The other starting characters (starters.js), played well. `as` is who they are.
  dealer: { as: 'dealer', plays: 'learns faces', eyes: .5, takes: 'clean', rolls: 2 },
  priest: { as: 'priest', plays: 'learns faces', eyes: .5, takes: 'clean', rolls: 2 },
  legend: { as: 'legend', plays: 'learns faces', eyes: .5, takes: 'crooked', cheats: 2, rolls: 2 },
  'patient legend': { as: 'legend', plays: '  patient', eyes: 0, takes: 'clean', rolls: 1 },
  'one lucky hand': { plays: 'learns faces', eyes: .5, takes: 'clean', rolls: 2, leaves: 'lucky' },
  'kind to everyone': { plays: 'learns faces', eyes: .5, takes: 'clean', rolls: 2, scenes: 'kind' },
  'sells everyone out': { plays: 'learns faces', eyes: .5, takes: 'clean', rolls: 2, scenes: 'mean' },
  'walks on by': { plays: 'learns faces', eyes: .5, takes: 'clean', rolls: 2, scenes: 'walk' },
  'goal and go': { plays: 'learns faces', eyes: .5, takes: 'clean', rolls: 2, leaves: 'goal' },
};
const player = name => { const [who, twist = ''] = name.split('+'); if (!PLAYERS[who] || twist && !TWISTS[twist]) throw new Error(`no player called ${name}`); return { ...PLAYERS[who], twist }; };
const PLANS = { stay: SIT.stay, lucky: t => t.hand >= 40 || t.stacks[0] >= 240, goal: (t, c) => t.hand >= 40 || c.goal?.done };

// How a pretend player uses each edge. `act` runs before each of their moves: { c: career, t: night, view, me }.
// me.backs[seat] = { ranks: [12, 7] } or [high, high] tells the brain what someone's holding. me.missed holds the looks they didn't catch.
// `act` can return a move to make instead of what the brain would do.
// `after` runs once a hand is over. An edge that works by itself gets an empty one.
export const USES = {
  marked: { act: ({ c, t, view, me }) => { if (me.read !== t.hand && c.moves < me.cheats && view.street && view.facingBet && view.pot >= view.big * 8) { me.read = t.hand; const b = c.readBacks(); if (b && b !== 'caught') me.backs = b.map(h => h && { ranks: h }); } } },
  watch: { act: ({ c, t, view, me }) => { if (view.facingBet && view.pot >= view.big * 8) { const last = t.seen[view.bettor].at(-1); if (me.missed.has(last) && c.watchAgain(view.bettor)) me.missed.delete(last); } } },
  trash: {}, blind: {},
  // Let them see a good hand, so the next bet gets believed.
  show: { after: ({ c, t }) => { if (c.canShow && chance(t.g.cards[0], t.g.board, t.random, 60) > .55) c.showOne(); } },
  shoe: { after: ({ c }) => c.buyBack() },
  // Call the hand off when a lot of money is in and it's probably lost.
  breaker: { act: ({ c, view, me }) => { if (c.moves < me.cheats && view.facingBet && view.put >= view.big * 5 && chance(view.cards, view.board, c.night.random, 60, view.foes) < .4) c.tripBreaker(); } },
  // To make a pair of aces: with one in hand before the flop, or one on the board. If the real ace of spades turns up, get out.
  ace: { act: ({ c, t, view, me }) => {
    if (t.sleeve !== null && view.board.includes(CAREER.SPARE_ACE)) return { type: view.can.check ? 'check' : 'fold' };
    if (me.cheats && (view.street ? view.board : view.cards).some(x => x >> 2 === 12)) { c.swapAce(); view.cards = [...t.g.cards[0]]; }
  } },
};

function playNight(c, room, player, rates) {
  c.sit(room.id);
  const t = c.night, random = t.random, key = [c.table, t.table.night, t.table.rival, c.twist, t.table.grudges, ...[...t.table.people].sort()].filter(x => x?.length).join(' '), r = rates[key] ??= measure(t.table, 40); // who's there changes every night, so each group is worked out once
  const me = { cheats: player.cheats || 0, missed: new Set(), backs: null, read: 0 }, notes = learner(t, t.people.map(w => w && c.tips[w]));
  const knows = (i, m, look, long) => me.missed.has(t.seen[i].at(-1)) ? 1 : notes(i, m, look, long);
  const says = bettor(t, c.has('trash'));
  while (!t.end) {
    const g = t.startHand(); if (t.light) t.shine(1 + Math.floor(random() * 3)); me.backs = null; me.missed.clear();
    while (!g.over && !t.end) {
      if (g.turn) { const { seat } = t.theirs(); if (random() > player.eyes) me.missed.add(t.seen[seat].at(-1)); continue; }
      const view = viewFor(g, 0);
      if (c.reads && view.street && view.pot >= view.big * 8) { me.backs = c.readBacks().map(h => h && { ranks: h }); me.read = t.hand; } // the dealer's own look, once a night
      let move; for (const e of c.edges) move = USES[e]?.act?.({ c, t, view, me }) || move;
      if (t.end || g.over) break;
      if (move) { t.yours(move); continue; }
      const brain = player.slips && random() < player.slips[0] ? player.slips[1] : player.plays;
      t.yours(HEROES[brain]({ view, random, t, rates: r, knows, says, backs: me.backs }));
    }
    if (t.end === 'caught') break;
    c.afterHand(); for (const e of c.edges) USES[e]?.after?.({ c, t, me });
    if (!t.end && PLANS[player.leaves || 'stay'](t, c)) t.cashOut();
  }
  return { hands: t.hand, chips: t.worth, ...c.finish() };
}

// One whole career, until the last room is open (or beaten, once it has a table) or the nights run out.
export function live(player, seed, nights, rates) {
  const c = new Career(seed, null, player.as, player.twist), last = ROOMS.at(-1), log = { opened: Object.fromEntries(ROOMS.filter(r => r.opens <= c.best).map(r => [r.id, { nights: 0, hands: 0 }])), hands: 0, shifts: 0, drops: 0, dry: 0, rooms: {}, caught: 0, nights: 0, bank: 0, ending: 0 }; let peak = c.best, since = 0, was = 0;
  while (c.nights < nights) {
    c.taught = c.nights > 0; // goals start after the first night. Nobody here tries for them: this is how often they happen anyway
    const met = c.scene, does = player.scenes ?? (player.takes === 'crooked' ? 'mean' : 'kind'), sign = does === 'mean' ? -1 : 1;
    if (met) choose(c, met, does === 'walk' ? met.choices.length - 1 : met.choices.map((x, i) => i).filter(i => afford(c, met.choices[i])).sort((a, b) => sign * ((met.choices[b].rep || 0) - (met.choices[a].rep || 0)))[0]);
    log.scenes = Object.keys(c.rounds.seen).length;
    if (c.stuck) { c.shift(); log.shifts++; log.dry = Math.max(log.dry, ++since); continue; }
    const open = ROOMS.filter(r => !c.shut(r) && (!player.only || r.id === player.only)), room = open.findLast(r => c.bank >= r.buyIn * player.rolls) || open[0];
    if (!room) { c.nights++; continue; }                                    // banned from the only room they want
    if (ROOMS.indexOf(room) < was) log.drops++; was = ROOMS.indexOf(room);
    const out = playNight(c, room, player, rates), s = log.rooms[room.id] ??= { nights: 0, up: 0, sq: 0, won: 0, broke: 0, goals: 0 }, bb = out.won / room.buyIn * 50;
    log.hands += out.hands; s.nights++; s.up += bb; s.sq += bb * bb; s.won += out.end === 'won'; s.broke += out.end === 'broke'; s.goals += out.tip > 0; log.caught += out.end === 'caught';
    for (const r of out.opened) log.opened[r.id] = { nights: c.nights, hands: log.hands };
    const pick = player.takes && out.offer?.find(e => EDGES[e].kind === player.takes); if (pick) c.take(pick);
    if (c.best > peak) { peak = c.best; since = 0; } else log.dry = Math.max(log.dry, ++since); // nights in a row without a new high
    if (c.best >= last.opens && (!last.table && !last.tables?.length || room === last && out.end === 'won')) { log.ending = c.nights; break; }
  }
  log.nights = c.nights; log.bank = c.best; log.standing = c.standing; return log;
}

// One night after another in one room with the same edges, to see what an edge is worth. Money never runs out.
export function nightsWith(edges, roomId, player, seed, n, rates) {
  const room = ROOMS.find(r => r.id === roomId), log = { nights: 0, up: 0, sq: 0, caught: 0 }; let c;
  for (let i = 0; i < n; i++) {
    if (i % 10 === 0) { c = new Career(seed + i); c.edges = [...edges]; c.best = 1e9; } // a new career, with new tells, every ten nights
    c.bank = 1e6; c.banned = {};
    const out = playNight(c, room, player, rates), bb = out.won / room.buyIn * 50; log.nights++; log.up += bb; log.sq += bb * bb; log.caught += out.end === 'caught';
  }
  return log;
}

const at = (list, q) => { const s = [...list].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * q))]; };
const pct = x => `${Math.round(x * 100)}%`;
export function report(name, logs, nights) {
  const n = logs.length, reach = r => { const all = logs.map(l => l.opened[r.id]?.nights ?? Infinity), show = q => { const v = at(all, q); return v === Infinity ? `${nights}+` : v; }; return `${r.id} ${pct(all.filter(x => x < Infinity).length / n)} (${show(.1)} / ${show(.5)} / ${show(.9)})`; };
  const rooms = ROOMS.map(r => { const s = { nights: 0, up: 0, sq: 0, won: 0, broke: 0, goals: 0 }; for (const l of logs) for (const k in s) s[k] += l.rooms[r.id]?.[k] || 0; if (s.nights < 30) return ''; const m = s.up / s.nights; return `${r.id} ${m < 0 ? '' : '+'}${m.toFixed(1)}±${(1.96 * Math.sqrt((s.sq / s.nights - m * m) / s.nights)).toFixed(1)} won ${pct(s.won / s.nights)} broke ${pct(s.broke / s.nights)} goal ${pct(s.goals / s.nights)}`; }).filter(Boolean);
  const avg = k => logs.reduce((a, l) => a + l[k], 0) / n;
  return `${name}\n  opens     ${ROOMS.filter(r => r.opens).map(reach).join('   ')}   an ending ${pct(logs.filter(l => l.ending).length / n)} (night ${at(logs.map(l => l.ending || Infinity), .5)})\n  a night   ${rooms.join('   ')}\n  feel      ${(avg('hands') / avg('nights')).toFixed(0)} hands a night, longest run without a new high ${at(logs.map(l => l.dry), .5)} nights (worst tenth ${at(logs.map(l => l.dry), .9)}), drops a room ${avg('drops').toFixed(1)}, shifts ${avg('shifts').toFixed(1)}, caught ${avg('caught').toFixed(1)}\n  known as  ${['clean', 'between', 'crooked'].map(k => `${k} ${pct(logs.filter(l => l.standing === k).length / n)}`).join(', ')}, after ${avg('scenes').toFixed(0)} scenes`;
}

// Splits the work over four threads. `done` gets each finished job as it comes in.
function share(jobs, rates, done) {
  return Promise.all(Array.from({ length: 4 }, () => new Promise((ok, no) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { career: true, rates } }), next = () => { const j = jobs.shift(); if (j) w.postMessage(j); else { w.terminate(); ok(); } };
    w.on('error', no).on('message', m => { done(m); next(); }); next();
  })));
}

if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const e of Object.keys(EDGES)) if (!USES[e]) console.log(`! Nobody knows how to use the edge "${e}" yet. Add it to USES in sim/career.js.`);
  const rates = Object.fromEntries(Object.entries(TABLES).map(([k, t]) => [k, measure(t)])), args = process.argv.slice(2);
  if (args[0] === 'edges') {
    const n = +args[1] || 1500, who = args[2] || 'good', rooms = ROOMS.filter(r => r.table || r.tables?.length), sets = [[0, []], ...Object.keys(EDGES).flatMap(e => EDGES[e].kind === 'clean' ? [[0, [e]]] : e === 'marked' ? [1, 2, 3, 5].map(k => [k, [e]]) : USES[e]?.act ? [[1, [e]], [2, ['marked', e]]] : [[2, ['marked', e]], [3, ['marked', e]]])];
    const cells = sets.flatMap(([cheats, edges]) => rooms.map(r => ({ edges, cheats, room: r.id, sum: { nights: 0, up: 0, sq: 0, caught: 0 } })));
    await share(cells.flatMap((c, k) => Array.from({ length: Math.ceil(n / 100) }, (_, i) => ({ night: true, k, name: who, edges: c.edges, cheats: c.cheats, room: c.room, seed: 1 + i * 7919, n: 100 }))), rates, m => { for (const x in m.log) cells[m.k].sum[x] += m.log[x]; });
    console.log(`Big blinds a night for "${who}", ${n} nights each. Crooked edges: how many times a night they use it.`);
    for (const [cheats, edges] of sets) console.log(`${(edges.join('+') || 'no edge').padEnd(14)} ${cheats ? 'x' + cheats : '  '}  ` + cells.filter(c => c.edges === edges && c.cheats === cheats).map(({ room, sum: x }) => { const m = x.up / x.nights; return `${room} ${m < 0 ? '' : '+'}${m.toFixed(1)}±${(1.96 * Math.sqrt((x.sq / x.nights - m * m) / x.nights)).toFixed(1)}${cheats ? ` caught ${pct(x.caught / x.nights)}` : ''}`; }).join('   '));
  } else {
    const n = +args[0] || 60, nights = +args[1] || 80, names = args[2]?.split(',') || Object.keys(PLAYERS), got = Object.fromEntries(names.map(x => [x, []])); let printed = 0;
    console.log(`${n} careers each, up to ${nights} nights. "opens" is how many ever open a room, and the night it takes the luckiest tenth / the middle / the unluckiest tenth.\n"a night" is big blinds won, and how often they clean out the table or go broke.\n`);
    await share(names.flatMap(name => { player(name); return Array.from({ length: Math.ceil(n / 5) }, (_, i) => ({ name, nights, from: i * 5, to: Math.min(n, i * 5 + 5) })); }), rates, m => {
      got[m.name].push(...m.logs); while (printed < names.length && got[names[printed]].length === n) console.log(report(names[printed], got[names[printed++]], nights) + '\n');
    });
  }
} else if (!isMainThread && workerData?.career) {
  const { rates } = workerData;
  parentPort.on('message', j => {
    if (j.night) return parentPort.postMessage({ k: j.k, log: nightsWith(j.edges, j.room, { ...PLAYERS[j.name], cheats: j.cheats }, j.seed, j.n, rates) });
    const logs = []; for (let i = j.from; i < j.to; i++) logs.push(live(player(j.name), 1 + i * 7919, j.nights, rates)); parentPort.postMessage({ name: j.name, logs });
  });
}
