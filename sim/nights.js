// Is a special night still poker? Every kind at every table it can land on: big blinds a night for waiting for cards,
// outplaying people, reading faces too, and shoving every hand, next to the same player on an ordinary night there.
//   node sim/nights.js 400            node sim/nights.js 1000 tournament
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { ROOMS } from '../career.js';
import { TABLES } from '../crowd.js';
import { NIGHTS, withNight } from '../nights.js';
import { sit, measure } from './crowd.js';
import { EXTRAS } from '../climb.js';
EXTRAS.on = true; // the career from before the climb. For the climb it's sim/climb.js

const PLAYERS = ['  patient', 'habits', 'reads faces', 'all in'], show = x => ((x < 0 ? '' : '+') + x.toFixed(1)).padStart(6);
if (isMainThread) {
  const [n = 400, only] = process.argv.slice(2), jobs = ['', ...Object.keys(NIGHTS)].filter(k => !only || (k || 'ordinary') === only).flatMap(k => ROOMS.filter(r => (k ? NIGHTS[k].rooms : ['staff', 'floor', 'limit']).includes(r.id)).flatMap(r => r.tables).map(t => ({ k, t })));
  console.log(`${n} nights each, give or take ${(1.96 * 50 / Math.sqrt(n)).toFixed(1)}.   ${PLAYERS.map(p => p.trim()).join(', ')}, then for "habits": hands a night and how it ended.`);
  for (let i = 0; i < 4; i++) { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { n: +n } }), next = () => { const j = jobs.shift(); if (j) w.postMessage(j); else w.terminate(); }; w.on('message', line => { console.log(line); next(); }); next(); }
} else parentPort.on('message', ({ k, t }) => {
  const { n } = workerData, table = k ? withNight(TABLES[t], k) : TABLES[t], rates = measure(table), ends = {}; let hands = 0;
  const up = PLAYERS.map(p => { let sum = 0; for (let i = 0; i < n; i++) { const r = sit(p, 1 + i * 7919, table, rates); sum += (r.chips - 200) / 4; if (p === 'habits') { hands += r.hands; ends[r.end] = (ends[r.end] || 0) + 1; } } return sum / n; });
  parentPort.postMessage(`${(k || 'ordinary').padEnd(10)} ${t.padEnd(9)} ${up.map(show).join(' ')}   ${(hands / n).toFixed(0)} hands, ${Object.entries(ends).map(([e, x]) => `${e} ${Math.round(x / n * 100)}%`).join(', ')}${up[1] < up[0] + 6 ? '   close' : ''}`);
});
