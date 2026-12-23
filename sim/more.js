// Smaller questions for the paper test: short matches, murkier faces, and a whole night.
//   node sim/more.js 1000
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { PEOPLE } from '../players.js';
import { many, match, measureHabits, night } from './table.js';

const n = +process.argv[2] || 1000;
if (isMainThread) {
  const jobs = [...Object.keys(PEOPLE).map(who => ({ who, n })), ...['good cards', 'habits', 'reads faces', 'learns faces', 'all in'].map(hero => ({ hero, n }))];
  const out = []; let next = 0;
  const lane = async () => { while (next < jobs.length) { const i = next++; out[i] = await new Promise((ok, no) => new Worker(fileURLToPath(import.meta.url), { workerData: jobs[i] }).on('message', ok).on('error', no)); } };
  await Promise.all([lane(), lane(), lane(), lane()]);
  console.log(out.join('\n'));
} else if (workerData.who) {
  const { who, n } = workerData, rates = measureHabits(150, [who]), lines = [PEOPLE[who].name];
  // Ten hands on its own: how often you finish ahead at all.
  for (const h of ['good cards', 'habits', 'reads faces', 'learns faces']) {
    let ahead = 0; for (let i = 0; i < n; i++) ahead += match(h, who, { seed: 1 + i * 7919, hands: 10, rates }).end > 120;
    lines.push(`  ten hands, finish ahead    ${h.padEnd(13)} ${(ahead / n * 100).toFixed(0)}%`);
  }
  for (const clear of [.7, .5]) lines.push(`  look shows ${clear * 100}% of the time  reads faces   up ${many('reads faces', who, n, { rates, clear }).up.toFixed(0)}%`);
  parentPort.postMessage(lines.join('\n'));
} else {
  const { hero, n } = workerData, rates = measureHabits(80), got = {};
  for (let i = 0; i < n; i++) { const r = night(hero, i + 1, rates); got[r] = (got[r] || 0) + 1; }
  parentPort.postMessage(`whole night, ${hero.padEnd(13)} ` + ['won', 'lost to the boss', 'short', 'broke'].map(k => `${k} ${((got[k] || 0) / n * 100).toFixed(0)}%`).join('   '));
}
