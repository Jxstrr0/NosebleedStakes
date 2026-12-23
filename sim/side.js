// The career test for the side games: does gambling on the way out change how fast you climb?
// Plays real nights of poker once, then runs thousands of careers by drawing from those nights.
//   node sim/side.js            about a minute
//   node sim/side.js 400 4000   nights at each table, careers for each line
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { randomFrom } from '../rules.js';
import { TABLES } from '../crowd.js';
import { Career, ROOMS } from '../career.js';
import { visit, bet } from '../side.js';
import { sit, measure } from './crowd.js';

const HEROES = ['good cards', 'habits'], LONG = 150; // nights before we stop watching a career
const PLANS = { 'never gambles': null, 'most on the banker': ['banker', c => c.max], 'most on a tie': ['tie', c => c.max], 'least on the player': ['player', c => c.min] };

function career(seed, nights, plan) {
  const c = new Career(seed), random = randomFrom(seed * 31 + 7), at = {}; let shifts = 0, side = 0;
  while (c.nights < LONG) {
    for (const r of ROOMS) if (c.best >= r.opens) at[r.id] ??= c.nights;
    if (at.nosebleeds !== undefined) break;
    if (c.stuck) { c.shift(); shifts++; continue; }
    const room = ROOMS.filter(r => !c.shut(r)).at(-1), list = nights[room.table], n = list[Math.floor(random() * list.length)];
    c.sit(room.id); c.night.stacks[0] = n.chips; c.night.end = n.won ? 'won' : n.chips ? 'left' : 'broke'; c.finish();
    if (plan) for (let can; (can = visit(c));) side += bet(c, plan[0], plan[1](can)).won;
  }
  return { at, shifts, side, nights: c.nights };
}
const middle = list => list.sort((a, b) => a - b)[list.length >> 1];

if (isMainThread) {
  const n = +process.argv[2] || 240, careers = +process.argv[3] || 4000, tables = [...new Set(ROOMS.map(r => r.table).filter(Boolean))];
  const jobs = HEROES.flatMap(hero => tables.map(table => ({ hero, table, n }))), nights = {};
  await Promise.all(jobs.map(j => new Promise((ok, no) => new Worker(fileURLToPath(import.meta.url), { workerData: j }).on('message', m => { (nights[j.hero] ??= {})[j.table] = m; ok(); }).on('error', no))));
  console.log(`${n} nights at each table, ${careers} careers a line, watched for up to ${LONG} nights. Give or take about ${(100 / Math.sqrt(careers)).toFixed(1)} points.`);
  for (const hero of HEROES) {
    console.log(`\nPlays poker by: ${hero}`);
    for (const [name, plan] of Object.entries(PLANS)) {
      const all = Array.from({ length: careers }, (_, i) => career(i + 1, nights[hero], plan)), when = id => middle(all.map(r => r.at[id] ?? LONG)), top = all.filter(r => r.at.nosebleeds !== undefined).length;
      const played = all.reduce((a, r) => a + r.nights, 0);
      console.log(`  ${name.padEnd(20)} main floor by night ${when('floor')}, high-limit by ${when('limit')}, nosebleeds by ${when('nosebleeds')}   gets there ${(top / careers * 100).toFixed(1)}%   shifts ${(all.reduce((a, r) => a + r.shifts, 0) / played * 100).toFixed(1)} per 100 nights   side games $${(all.reduce((a, r) => a + r.side, 0) / played).toFixed(1)} a night`);
    }
  }
} else {
  const { hero, table, n } = workerData, rates = measure(TABLES[table], 40);
  parentPort.postMessage(Array.from({ length: n }, (_, i) => { const r = sit(hero, 5 + i * 7919, TABLES[table], rates); return { chips: r.chips, won: r.won }; }));
}
