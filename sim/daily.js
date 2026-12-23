// Is a daily table a fair contest? Pretend players all sit at the same days, and we count who leaves with more.
//   node sim/daily.js 200 fuses     200 days of one table (about a minute)
import { viewFor, randomFrom } from '../rules.js';
import { TABLES } from '../crowd.js';
import { DailyNight, WEEKS } from '../daily.js';
import { HEROES, measure, learner, bettor } from './crowd.js';

const days = +process.argv[2] || 200, id = process.argv[3] || 'regulars', weekday = WEEKS[0].tables.indexOf(id), rates = measure(TABLES[id], 40), left = {};
for (const hero of ['learns faces', 'habits', '  patient', '  loose', 'all in']) left[hero] = Array.from({ length: days }, (_, k) => {
  const n = new DailyNight(7 * (k + 1) + weekday - 1), random = randomFrom(k * 31 + 7), knows = learner(n), says = bettor(n); // day 6 is a Monday
  while (!n.end) { const g = n.startHand(); while (!g.over) if (g.turn) n.theirs(); else n.yours(HEROES[hero]({ view: viewFor(g, 0), random, t: n, rates, knows, says })); n.handOver(); }
  return n.stacks[0];
});
for (const [hero, chips] of Object.entries(left)) console.log(`${id}  ${hero.trim().padEnd(13)} ${(chips.reduce((a, b) => a + b) / days - 200).toFixed(0).padStart(4)} dollars, broke ${(chips.filter(c => !c).length / days * 100).toFixed(0)}%, beaten by the good player ${(chips.filter((c, i) => left['learns faces'][i] > c).length / days * 100).toFixed(0)}% of days`);
