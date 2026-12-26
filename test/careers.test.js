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
