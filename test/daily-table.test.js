// The daily table's cards and your one try (daily-table.js), with a pretend phone and clock.
import test from 'node:test';
import assert from 'node:assert/strict';

const kept = {}; globalThis.localStorage = { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = String(v); }, removeItem: k => { delete kept[k]; } };
globalThis.history = { replaceState() {} }; globalThis.document = { getElementById: () => ({}) };
const { opensAt } = await import('../daily.js'), { dailyTable } = await import('../daily-table.js');
let now; Date.now = () => now; const at = day => { now = opensAt(day) + 12 * 36e5; };
let card = '';
const table = (say = 'go', before = () => {}) => dailyTable({ dialog: async html => { card = html; before(); return say; }, hello: () => '', dollars: n => '$' + n });
const play = (t, d) => { while (!d.done) { const n = d.night, g = n.startHand(); while (!g.over) if (g.turn) n.theirs(); else n.yours({ type: g.level > g.put[0] ? 'fold' : 'check' }); d.afterHand(); t.save(d); } };
const restart = () => { for (const k in kept) delete kept[k]; };

test('a finished try stays finished when the clock runs ahead and comes back', async () => {
  restart(); at(5); const t = table(); play(t, await t.open(false));
  at(6); const next = table(); next.save(await next.open(false));
  at(5); assert.equal(await table().open(false), null); assert.match(card, /you won/);
});
test('a card left open in another tab doesn’t give a second try', async () => {
  restart(); at(5); const other = table();
  const slow = dailyTable({ dialog: async html => { card = html; if (html.includes('one try')) { const d = await table().open(false); play(other, d); } return 'go'; }, hello: () => '', dollars: n => '$' + n });
  assert.equal(await slow.open(false), null); assert.match(card, /you won/);
});
test('an old friend’s score is mentioned once', async () => {
  restart(); at(7); const t = table(''); t.fromLink({ searchParams: new URLSearchParams('daily=5-262-12') }); await t.open(false); assert.match(card, /another day/);
  await table('').open(false); assert.doesNotMatch(card, /friend/);
});
test('a night finished after midnight says today’s table is open', async () => {
  restart(); at(5); const t = table(), d = await t.open(false); at(6); play(t, d); await t.result(d.save()); assert.match(card, /Today’s table is open now/);
});
