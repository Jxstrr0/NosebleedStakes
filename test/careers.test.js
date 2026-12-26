// What careers.js keeps on the phone, with a pretend phone that two tabs can share.
import test from 'node:test';
import assert from 'node:assert/strict';

const kept = {}; let full = false, reloads = 0;
globalThis.localStorage = { getItem: k => kept[k] ?? null, setItem: (k, v) => { if (full) throw new Error('full'); kept[k] = String(v); }, removeItem: k => { delete kept[k]; } };
globalThis.sessionStorage = { setItem() {}, getItem: () => null, removeItem() {} };
globalThis.location = { reload: () => { reloads++; } };
const { Career } = await import('../career.js');
const tab = name => import(`../careers.js?${name}`); // each tab has its own copy of the game
const at = nights => Object.assign(new Career(5), { nights });
const nightsKept = () => JSON.parse(kept['nosebleeds-career']).nights;

test('an old tab never writes its old career over a newer one', async () => {
  const old = await tab('old'); old.store(at(7)); const other = await tab('other'); other.store(at(10));
  let told = 0; old.onStore(() => told++); old.store(at(7));
  assert.equal(nightsKept(), 10); assert.equal(reloads, 1); assert.equal(told, 0);
  other.store(at(11)); assert.equal(nightsKept(), 11);
});

test('looking at the waiting career leaves its night where it is', async () => {
  const c = await tab('waiting'), w = at(9); Object.assign(w, { taught: true, bank: 20000, best: 20000 }); w.sit('nosebleeds'); w.night.startHand();
  c.store(w); c.startHarder(c.waiting() || w, 'bus', 'cleaner', 3);
  for (let i = 0; i < 2; i++) assert.ok(c.waiting().night, `look ${i + 1}`);
  assert.ok(c.everything().waiting.sitting.night);
});

test('when the phone won’t save, the game knows', async () => {
  const c = await tab('full'); c.store(at(1)); assert.equal(c.unsaved, false); full = true; c.store(at(2)); assert.equal(c.unsaved, true);
  full = false; c.store(at(3)); assert.equal(c.unsaved, false); full = true; assert.equal((await tab('blocked')).unsaved, true); full = false;
});

test('the people you’ve met come along in a file', async () => {
  const c = await tab('met'), { pack, unpack } = await import('../backup.js'); c.store(at(4)); kept['nosebleeds-career-met'] = JSON.stringify(['dealer', 'priest']);
  const got = unpack(pack(c.everything())); assert.deepEqual(got.met, ['dealer', 'priest']);
  kept['nosebleeds-career-met'] = JSON.stringify(['legend']); assert.ok(c.replaceEverything(got)); assert.deepEqual(JSON.parse(kept['nosebleeds-career-met']), ['legend', 'dealer', 'priest']);
  const old = JSON.parse(pack(c.everything())); delete old.met; assert.deepEqual(unpack(JSON.stringify(old)).met, []);
});
