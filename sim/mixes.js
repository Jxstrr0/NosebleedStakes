// Is every group of people that can turn up at a table fair? Run it after adding a person, or changing who can sit in a room.
// Big blinds a night for waiting for cards, outplaying them, and reading faces too.
//   node sim/mixes.js 300            node sim/mixes.js 1500 late       only one table
//   node sim/mixes.js 1500 late renata,marcel                          only one group, by its guests
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { ROOMS } from '../career.js';
import { TABLES } from '../crowd.js';
import { sit, measure } from './crowd.js';
import { EXTRAS } from '../climb.js';
EXTRAS.on = true; // the career from before the climb. For the climb it's sim/climb.js

const PLAYERS = ['  patient', 'habits', 'reads faces'];
// Everyone who can fill the chairs beside the people who always sit there.
export function groups(room, id) {
  const { stays, without = [] } = TABLES[id], pool = room.people.filter(w => !stays.includes(w) && !without.includes(w)), pick = (list, n) => n ? list.flatMap((w, i) => pick(list.slice(i + 1), n - 1).map(rest => [w, ...rest])) : [[]];
  return pick(pool, 3 - stays.length);
}
if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) {
  const [n = 300, table, only] = process.argv.slice(2), jobs = ROOMS.filter(r => r.people).flatMap(r => r.tables.flatMap(t => groups(r, t).map(guests => ({ t, guests })))).filter(j => (!table || j.t === table) && (!only || only.split(',').every(w => j.guests.includes(w)) && only.split(',').length === j.guests.length));
  console.log(`${jobs.length} groups, ${n} nights each, give or take ${(1.96 * 50 / Math.sqrt(n)).toFixed(1)}. "close" marks one where outplaying people wins less than 6 more than waiting.`);
  for (let i = 0; i < 4; i++) { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { mixes: true, n: +n } }), next = () => { const j = jobs.shift(); if (j) w.postMessage(j); else w.terminate(); }; w.on('message', line => { console.log(line); next(); }); next(); }
} else if (workerData?.mixes) parentPort.on('message', ({ t, guests }) => {
  const [a, b = '', ...rest] = guests, table = { ...TABLES[t], people: rest.length ? guests : [a, ...TABLES[t].stays, b].filter(Boolean) }, rates = measure(table);
  const up = PLAYERS.map(p => { let sum = 0; for (let i = 0; i < workerData.n; i++) sum += (sit(p, 1 + i * 7919, table, rates).chips - 200) / 4; return sum / workerData.n; });
  parentPort.postMessage(`${t.padEnd(9)} ${guests.join(', ').padEnd(20)} ${up.map(x => ((x < 0 ? '' : '+') + x.toFixed(1)).padStart(6)).join(' ')}${up[1] < up[0] + 6 ? '   close' : ''}`);
});
