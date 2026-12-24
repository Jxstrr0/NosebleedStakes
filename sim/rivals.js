// Is it still fair when someone comes back for revenge? Every table, with every person who could be in the last chair.
// Big blinds a night for waiting for cards, outplaying them, and reading faces too.
//   node sim/rivals.js 400            node sim/rivals.js 1000 fuses marcel
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { ROOMS } from '../career.js';
import { TABLES } from '../crowd.js';
import { GRUDGES, withRival } from '../rivals.js';
import { sit, measure } from './crowd.js';
import { EXTRAS } from '../climb.js';
EXTRAS.on = true; // the career from before the climb. For the climb it's sim/climb.js

const PLAYERS = ['  patient', 'habits', 'reads faces'];
if (isMainThread) {
  const [n = 400, table, who] = process.argv.slice(2), jobs = ROOMS.filter(r => r.id !== 'nosebleeds').flatMap(r => r.tables).flatMap(t => Object.keys(GRUDGES).map(w => ({ t, w }))).filter(j => (!table || j.t === table) && (!who || j.w === who));
  console.log(`${n} nights each, give or take ${(1.96 * 50 / Math.sqrt(n)).toFixed(1)}. "close" marks a table where outplaying people wins less than 6 more than waiting.`);
  for (let i = 0; i < 4; i++) { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { n: +n } }), next = () => { const j = jobs.shift(); if (j) w.postMessage(j); else w.terminate(); }; w.on('message', line => { console.log(line); next(); }); next(); }
} else parentPort.on('message', ({ t, w }) => {
  const table = withRival(TABLES[t], w), rates = measure(table), up = PLAYERS.map(p => { let sum = 0; for (let i = 0; i < workerData.n; i++) sum += (sit(p, 1 + i * 7919, table, rates).chips - 200) / 4; return sum / workerData.n; });
  parentPort.postMessage(`${t.padEnd(9)} ${w.padEnd(8)} ${up.map(x => ((x < 0 ? '' : '+') + x.toFixed(1)).padStart(6)).join(' ')}${up[1] < up[0] + 6 ? '   close' : ''}`);
});
