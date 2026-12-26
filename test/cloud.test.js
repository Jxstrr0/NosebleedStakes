// Cloud backup (site/cloud.js) against a pretend service and a pretend clock. Nothing here talks to anything real.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Career } from '../career.js';

const kept = {}, heard = {};
globalThis.localStorage = { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = String(v); }, removeItem: k => { delete kept[k]; } };
globalThis.document = { hidden: false, addEventListener: (what, fn) => { heard[what] = fn; } };
globalThis.addEventListener = (what, fn) => { heard[what] = fn; };
let now = 1e12, timers = []; Date.now = () => now;
const realTimeout = setTimeout;
globalThis.setTimeout = (fn, ms) => { const t = { fn, at: now + ms }; timers.push(t); return t; }; globalThis.clearTimeout = t => { timers = timers.filter(x => x !== t); };
let up = null, down = false, lost = false, asked = [];
globalThis.fetch = async (url, more = {}) => {
  asked.push(more.method || 'GET'); if (down) throw new Error('no signal');
  if (more.method === 'PUT') { up = JSON.parse(more.body); if (lost) throw new Error('no answer'); return { ok: true, status: 200 }; }
  return up ? { ok: true, status: 200, json: async () => up } : { ok: false, status: 404 };
};
const settle = () => new Promise(ok => realTimeout(ok, 250)); // squeezing takes real moments, more on a busy machine
const pass = async ms => { now += ms; for (const t of timers.filter(t => t.at <= now)) { clearTimeout(t); t.fn(); } await settle(); };
const careers = await import('../careers.js');
const open = async name => { const c = await import(`../site/cloud.js?${name}`); careers.onStore(() => {}); c.watchCloud(); return c; }; // the page opened again
const play = (c, nights) => { careers.store(Object.assign(new Career(5), { nights })); c.touch(); };
const restart = () => { up = null; down = lost = false; asked = []; timers = []; for (const k in kept) delete kept[k]; };

test('it looks before every copy, so a newer one from another phone is left alone', async () => {
  restart(); const c = await open('a'); play(c, 7); await c.setCloud(true); await settle(); assert.ok(up);
  up = { savedAt: now + 1000, code: 'theirs' }; await pass(30000); play(c, 8); await pass(60000);
  assert.equal(up.code, 'theirs'); assert.ok(c.cloud.other);
  await c.keepThis(); await settle(); assert.notEqual(up.code, 'theirs'); assert.equal(c.cloud.other, 0);
});
test('a lost answer and then no signal isn’t another phone', async () => {
  restart(); const c = await open('b'); play(c, 7); await c.setCloud(true); await settle();
  lost = true; play(c, 8); await pass(60000); lost = false; down = true; play(c, 9); await pass(300000); down = false; await pass(300000);
  assert.equal(c.cloud.other, 0); assert.equal(c.cloud.unsent, false);
});
test('another tab’s copy isn’t another phone', async () => {
  restart(); const one = await open('c1'); play(one, 7); await one.setCloud(true); await settle();
  const two = await open('c2'); await pass(1000); play(one, 8); await pass(60000); play(two, 9); await pass(60000);
  assert.equal(two.cloud.other, 0);
});
test('a copy that never went is remembered and sent next time', async () => {
  restart(); let c = await open('d'); play(c, 7); await c.setCloud(true); await settle();
  down = true; play(c, 8); await pass(60000); timers = []; // closed
  c = await open('d2'); assert.ok(c.cloud.behind && c.cloud.failed); down = false; asked = []; await pass(60000);
  assert.deepEqual(asked, ['GET', 'PUT']); assert.ok(!c.cloud.behind && !c.cloud.unsent);
  c = await open('d3'); assert.ok(!c.cloud.behind);
});
test('another phone’s newer copy is still known about next time', async () => {
  restart(); let c = await open('e'); play(c, 7); await c.setCloud(true); await settle(); up = { savedAt: now + 5, code: 'theirs' }; play(c, 8); await pass(60000);
  c = await open('e2'); assert.ok(c.cloud.other);
});
test('closing the page sends at once, not squeezed', async () => {
  restart(); const c = await open('f'); play(c, 7); await c.setCloud(true); await settle(); play(c, 8); asked = [];
  document.hidden = true; heard.visibilitychange(); assert.deepEqual(asked, ['PUT']); assert.match(up.code, /^NBS1:p/); document.hidden = false; await settle();
});
