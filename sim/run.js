// The paper test: pretend players sit down against the cast. No drawing.
//   node sim/run.js            2,000 matches each
//   node sim/run.js 500        quicker and rougher
//   node sim/run.js 2000 10    matches of 10 hands instead of 30
//   node sim/run.js 2000 10 dominic   one person
//   node sim/run.js 500 30 all "all in,habits"   only some pretend players
// Each person runs in their own worker, so it uses all the computer's cores.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { PEOPLE } from '../players.js';
import { HEROES } from './heroes.js';
import { many, measureHabits } from './table.js';

if (isMainThread) {
  const n = +process.argv[2] || 2000, hands = +process.argv[3] || 30, only = process.argv[4], heroes = process.argv[5]?.split(',');
  console.log(`${n} matches each, ${hands} hands, start with 60 big blinds. "up" = finished with 80 or more. Give or take ${(196 * Math.sqrt(.25 / n)).toFixed(1)} points.`);
  const people = Object.keys(PEOPLE).filter(w => !only || only === 'all' || w === only);
  const out = await Promise.all(people.map(who => new Promise((ok, no) => new Worker(fileURLToPath(import.meta.url), { workerData: { who, n, hands, heroes } }).on('message', ok).on('error', no))));
  console.log(out.join('\n'));
} else {
  const { who, n, hands, heroes } = workerData, rates = measureHabits(150, [who]), pc = x => (x * 100).toFixed(0) + '%';
  let text = `\n${PEOPLE[who].name}: ${pc(rates[who].bluff)} of bets are bluffs, ${pc(rates[who].weak)} of checks are weak, ${pc(rates[who].trap)} are traps`;
  for (const h of heroes || Object.keys(HEROES)) {
    const r = many(h, who, n, { hands, rates });
    text += `\n  ${h.padEnd(14)} up ${r.up.toFixed(0).padStart(3)}%   broke ${r.bust.toFixed(0).padStart(3)}%   average finish ${(r.end / 2).toFixed(0).padStart(4)}   biggest hand ${(r.big / 2).toFixed(0)}`;
  }
  parentPort.postMessage(text);
}
