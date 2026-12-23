// Does each starting character play differently, and is it fair? The same brain sits down as each of them,
// once reading faces and once not, next to someone who only waits for good cards.
//   node sim/starters.js 400
//   node sim/starters.js 400 legend
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { sit, measure } from './crowd.js';
import { TABLES } from '../crowd.js';
import { CLEAR } from '../players.js';
import { CAUGHT } from '../career.js';
import { STARTERS } from '../starters.js';
import { pot } from '../rules.js';

// Looks at the backs when there's real money in the middle. The dealer has one free look a night. The
// legend takes one or two with the marked cards, and can be caught.
function reader(who) {
  let left = who.reads || (who.edges ? 2 : 0), used = 0; if (!left) return undefined;
  return (t, view) => {
    if (!left || t.backs || pot(t.g) < 40 || !view.toCall && view.street < 2) return;
    left--; if (!who.reads && t.random() < CAUGHT[used++ + (who.eyes || 0)]) { t.end = 'caught'; return; }
    t.backs = t.g.cards.map((h, i) => i && !t.g.folded[i] ? h.map(c => c >> 2 >= 8) : null);
  };
}
if (isMainThread) {
  const n = +process.argv[2] || 400, jobs = Object.keys(TABLES).flatMap(table => Object.keys(STARTERS).filter(w => !process.argv[3] || w === process.argv[3]).map(who => ({ table, who, n }))), out = []; let next = 0;
  const lane = async () => { while (next < jobs.length) { const i = next++; out[i] = await new Promise((ok, no) => new Worker(fileURLToPath(import.meta.url), { workerData: jobs[i] }).on('message', ok).on('error', no)); } };
  await Promise.all([lane(), lane(), lane(), lane()]);
  console.log(`Big blinds a night, ${n} nights each, give or take ${(1.96 * 50 / Math.sqrt(n)).toFixed(0)}.`);
  jobs.forEach((j, i) => console.log(`${j.table.padEnd(9)} ${j.who.padEnd(8)} ${out[i]}`));
} else {
  const { table, who, n } = workerData, t = TABLES[table], me = STARTERS[who], clear = me.faces?.clear ?? CLEAR, rates = measure(t, 60, clear, { fame: me.fame });
  parentPort.postMessage(['good cards', 'habits', 'reads faces'].map(hero => {
    let up = 0, won = 0, broke = 0; for (let i = 0; i < n; i++) { const r = sit(hero, 1 + i * 7919, t, rates, null, clear, 'stay', { fame: me.fame, before: reader(me) }); up += (r.chips - 200) / 4; won += r.won; broke += !r.chips; }
    return `${hero} ${(up / n).toFixed(1).padStart(6)} (beats it ${(won / n * 100).toFixed(0)}%, loses it all ${(broke / n * 100).toFixed(0)}%)`;
  }).join('   '));
}
