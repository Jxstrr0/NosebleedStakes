// Whole careers in the climb (climb.js), with the real career.js and crowd.js.
//   node sim/climb.js 60 100               60 careers a player, up to 100 nights
//   node sim/climb.js 60 100 good+bus      a harder career
//   TOPUP=1 node sim/climb.js 60 100       the same, topping up after every hand
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { viewFor } from '../rules.js';
import { TABLES } from '../crowd.js';
import { Career, ROOMS } from '../career.js';
import { LEVEL } from '../climb.js';
import { HEROES, run } from './deep.js';

const TOPS = !!process.env.TOPUP; // TOPUP=1: back to a full stack after every hand, when they can afford all of it
// plays: a brain in deep.js. rolls: buy-ins they want in the bank before sitting in a room. hands: when they get up
for (const [k, v] of Object.entries(JSON.parse(process.env.OPENS || '{}'))) ROOMS.find(r => r.id === k).opens = v; // try other numbers: OPENS='{"limit":2400}'
Object.assign(LEVEL, JSON.parse(process.env.LEVELS || '{}')); // and how well each room plays: LEVELS='{"floor":-0.8}'

const PLAYERS = {
  good: { plays: 'plays the people', rolls: 2, hands: 60 }, rush: { plays: 'plays the people', rolls: 1, hands: 60 }, short: { plays: 'plays the people', rolls: 2, hands: 30 }, long: { plays: 'plays the people', rolls: 2, hands: 120 },
  waits: { plays: 'waits for cards', rolls: 2, hands: 60 }, shoves: { plays: 'shoves', rolls: 1, hands: 60 }, 'shoves good cards': { plays: 'shoves good cards', rolls: 1, hands: 60 }, grinder: { plays: 'plays the people', rolls: 1, hands: 60, only: 'staff' }, 'lucky and gone': { plays: 'plays the people', rolls: 2, hands: 60, lucky: 40 },
  dealer: { as: 'dealer', plays: 'plays the people', rolls: 2, hands: 60 }, legend: { as: 'legend', plays: 'plays the people', rolls: 2, hands: 60 },
};
// How each person plays, roughly, from every table they're seen at. What a player who's been around would know.
export function habits(n = 1500) {
  const all = {}; for (const t of Object.values(TABLES).slice(0, 7)) run('plays well', t, n, 77).s.forEach((p, i) => { const a = all[t.people[i]] ??= { faced: 1, folded: .5, bets: [1, 1, 1, 1], bluffs: [.4, .4, .4, .4] }; a.faced += p.faced; a.folded += p.folded; p.bets.forEach((b, k) => { a.bets[k] += b; a.bluffs[k] += p.bluffs[k]; }); });
  return Object.fromEntries(Object.entries(all).map(([w, a]) => [w, { folds: a.folded / a.faced, bluffs: a.bluffs.map((b, k) => b / a.bets[k]) }]));
}
const USUAL = { folds: .48, bluffs: [.4, .4, .38, .3] };
export function career(name, seed, nights, know) {
  const [who, twist] = name.split('+'), p = PLAYERS[who], c = new Career(seed, null, p.as, twist), log = { rooms: {}, opened: {}, shifts: 0, end: 0, hands: 0, nights: 0 };
  while (c.nights < nights) {
    c.taught = c.nights > 0; if (c.stuck) { c.shift(); log.shifts++; continue; }
    const open = ROOMS.filter(r => !c.shut(r) && (!p.only || r.id === p.only)), room = open.findLast(r => c.bank >= r.buyIn * p.rolls) || open[0]; if (!room) { c.nights++; continue; }
    const t = c.sit(room.id).night, seat = [0, 1, 2].map(i => know[t.people[i + 1]] ?? USUAL);
    while (!t.end) { const g = t.startHand(); while (!g.over) g.turn ? t.theirs() : t.yours(HEROES[p.plays]({ view: viewFor(g, 0), random: t.random, g, t, know: seat })); c.afterHand(); if (TOPS && !t.end && t.hand < p.hands && c.refill === c.short) c.topUp(); if (!t.end && (t.hand >= p.hands || p.lucky && t.stacks[0] >= 200 + p.lucky)) t.cashOut(); }
    const hands = t.hand, busted = t.cleaned.length, out = c.finish(), s = log.rooms[room.id] ??= { nights: 0, up: 0, sq: 0, hands: 0, broke: 0, won: 0, busted: 0 }, up = out.won / room.buyIn * 100;
    s.nights++; s.up += up; s.sq += up * up; s.hands += hands; s.broke += out.end === 'broke'; s.won += out.end === 'won'; s.busted += busted; log.hands += hands;
    for (const r of out.opened) log.opened[r.id] ??= c.nights; if (out.ending) { log.end = c.nights; break; }
  }
  log.nights = c.nights; log.beat = c.beat.length; log.beaten = c.beaten.length; return log;
}
if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) {
  const [n = 60, nights = 100] = process.argv.slice(2).map(Number), names = process.argv[4]?.split(',') || Object.keys(PLAYERS), know = habits(), jobs = names.flatMap(name => Array.from({ length: Math.ceil(n / 5) }, (_, i) => ({ name, from: i * 5, to: Math.min(n, i * 5 + 5) }))), got = Object.fromEntries(names.map(k => [k, []])); // small jobs, so nobody waits on one slow lane
  await Promise.all([1, 2, 3, 4].map(() => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { climb: true, know, nights } }), next = () => { const j = jobs.shift(); if (j) w.postMessage(j); else { w.terminate(); ok(); } }; w.on('error', no).on('message', m => { got[m.name].push(...m.logs); next(); }); next(); })));
  const mid = (list, q = .5) => { const s = [...list].sort((a, b) => a - b), v = s[Math.min(s.length - 1, Math.floor(s.length * q))]; return v === Infinity ? `${nights}+` : v; };
  for (const [name, logs] of Object.entries(got)) {
    const when = f => { const l = logs.map(x => f(x) || Infinity); return `${Math.round(l.filter(x => x < Infinity).length / logs.length * 100)}% (${mid(l, .1)}/${mid(l)}/${mid(l, .9)})`; };
    console.log(`\n${name}: ${ROOMS.slice(1).map(r => `${r.id} ${when(x => x.opened[r.id])}`).join('  ')}  ending ${when(x => x.end)}  shifts ${(logs.reduce((a, l) => a + l.shifts, 0) / logs.length).toFixed(1)}  beaten ${mid(logs.map(l => l.beat))} people, ${mid(logs.map(l => l.beaten))} tables`);
    for (const r of ROOMS) { const s = {}; for (const l of logs) for (const k in l.rooms[r.id] || {}) s[k] = (s[k] || 0) + l.rooms[r.id][k]; if (!s.nights) continue; const m = s.up / s.nights; console.log(`  ${r.id.padEnd(11)} ${s.nights} nights, ${m.toFixed(0)}±${(1.96 * Math.sqrt((s.sq / s.nights - m * m) / s.nights)).toFixed(0)} big blinds a night over ${(s.hands / s.nights).toFixed(0)} hands, broke ${(s.broke / s.nights * 100).toFixed(0)}%, cleared ${(s.won / s.nights * 100).toFixed(0)}%, ${(s.busted / s.nights).toFixed(2)} people beaten`); }
  }
} else if (!isMainThread && workerData?.climb) parentPort.on('message', j => { const logs = []; for (let i = j.from; i < j.to; i++) logs.push(career(j.name, 1 + i * 7919, workerData.nights, workerData.know)); parentPort.postMessage({ name: j.name, logs }); });
