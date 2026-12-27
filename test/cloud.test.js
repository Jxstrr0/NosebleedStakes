// Cloud backup (site/cloud.js) against a pretend service and a pretend clock. Nothing here talks to anything real.
// To run it all against the real service's code, with a database in memory (still nothing online):
//   SAVES_WORKER=<Kelbo.Website>/.github/worker/saves.js node --test test/cloud.test.js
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

// The service: { get, put, clear }, each answering { status, body }. The pretend one keeps the real one's rules about `over`.
async function pretend() {
  let row = null;
  return { clear: () => { row = null; }, get: () => row ? { status: 200, body: row } : { status: 404 }, put: ({ savedAt, code, over }) => {
    if (row?.code === code) return { status: 200, body: { ok: true, receivedAt: row.receivedAt, unchanged: true } };
    if (over !== undefined && over !== (row?.receivedAt ?? 0)) return { status: 409, body: { receivedAt: row?.receivedAt ?? 0 } };
    row = { savedAt, receivedAt: now, code }; return { status: 200, body: { ok: true, receivedAt: now } };
  } };
}
async function real(path) {
  const { DatabaseSync } = await import('node:sqlite'), { readFileSync } = await import('node:fs'), { default: worker } = await import(path); let db;
  const ready = (sql, args = []) => ({ bind: (...a) => ready(sql, a), first: async () => db.prepare(sql).get(...args) ?? null, run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }) });
  const DB = { prepare: sql => ready(sql), batch: async list => { const out = []; for (const s of list) out.push(await s.run()); return out; } };
  const call = async (method, body) => { const answer = await worker.fetch(new Request('https://saves.longlight.games/v1/nbs/K7QF2MXP9WCDHT4R', { method, body: body && JSON.stringify(body) }), { DB }); return { status: answer.status, body: await answer.json() }; };
  return { clear: () => { worker.limits.reset(); db = new DatabaseSync(':memory:'); db.exec(readFileSync(path.replace(/\.js$/, '-schema.sql'), 'utf8')); }, get: () => call('GET'), put: body => call('PUT', body) };
}
const service = await (process.env.SAVES_WORKER ? real(process.env.SAVES_WORKER) : pretend());
// down: no signal. lost: a copy arrives but its answer doesn't. old: answers with no receivedAt. between: runs once, just before the next copy arrives.
let down = false, lost = false, old = false, between = null, asked = [], sent = null;
globalThis.fetch = async (url, more = {}) => {
  asked.push(more.method || 'GET'); if (more.method === 'PUT') sent = JSON.parse(more.body); if (down) throw new Error('no signal');
  const body = sent, first = more.method === 'PUT' && between; if (first) { between = null; await first(); }
  now++; const { status, body: said = {} } = await (more.method === 'PUT' ? service.put(body) : service.get()); if (more.method === 'PUT' && lost) throw new Error('no answer');
  const { receivedAt, ...rest } = said; return { ok: status < 300, status, json: async () => old ? rest : said };
};
const up = async () => (await service.get()).body, THEIRS = 'NBS1:ptheirs.0000000';
const theirs = async (code = THEIRS) => { now++; assert.equal((await service.put({ savedAt: now, code })).status, 200); }; // another phone sends one
const settle = () => new Promise(ok => realTimeout(ok, 250)); // squeezing takes real moments, more on a busy machine
const pass = async ms => { now += ms; for (const t of timers.filter(t => t.at <= now)) { clearTimeout(t); t.fn(); } await settle(); };
const careers = await import('../careers.js');
const open = async name => { const c = await import(`../site/cloud.js?${name}`); careers.onStore(() => {}); c.watchCloud(); return c; }; // the page opened again
const play = (c, nights) => { careers.store(Object.assign(new Career(5), { nights })); c.touch(); };
const restart = () => { service.clear(); down = lost = old = false; between = sent = null; asked = []; timers = []; for (const k in kept) delete kept[k]; };

test('it looks before every copy, so a newer one from another phone is left alone', async () => {
  restart(); const c = await open('a'); play(c, 7); await c.setCloud(true); await settle(); assert.ok((await up()).code);
  await theirs(); await pass(30000); play(c, 8); await pass(60000);
  assert.equal((await up()).code, THEIRS); assert.ok(c.cloud.other);
  await c.keepThis(); await settle(); assert.notEqual((await up()).code, THEIRS); assert.equal(c.cloud.other, 0);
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
  restart(); let c = await open('e'); play(c, 7); await c.setCloud(true); await settle(); await theirs(); play(c, 8); await pass(60000);
  c = await open('e2'); assert.ok(c.cloud.other);
});
test('closing the page sends at once, not squeezed', async () => {
  restart(); const c = await open('f'); play(c, 7); await c.setCloud(true); await settle(); play(c, 8); asked = [];
  document.hidden = true; heard.visibilitychange(); assert.deepEqual(asked, ['PUT']); assert.match(sent.code, /^NBS1:p/); document.hidden = false; await settle(); assert.equal((await up()).code, sent.code);
});

// Each copy says which one it replaces, so two phones in the same second can't replace each other (26 December 2026).
const start = async name => { restart(); const c = await open(name); play(c, 7); await c.setCloud(true); await settle(); return c; };
const leave = async () => { document.hidden = true; heard.visibilitychange(); document.hidden = false; await settle(); };
const mine = async () => (await up()).code === sent.code;

test('two phones in the same second: the later one is turned away, looks again and asks', async () => {
  const c = await start('g'); play(c, 8); asked = []; between = theirs; await pass(60000);
  assert.equal((await up()).code, THEIRS); assert.deepEqual(asked, ['GET', 'PUT', 'GET']); assert.equal(c.cloud.other, (await up()).savedAt); assert.ok(c.cloud.unsent);
  asked = []; play(c, 9); await pass(600000); assert.deepEqual(asked, []); // and waits for an answer
  await c.keepThis(); await settle(); assert.ok(await mine()); assert.ok(!c.cloud.other && !c.cloud.unsent);
});
test('two phones switching on in the same second', async () => {
  restart(); const c = await open('h'); play(c, 7); between = theirs; await c.setCloud(true); await settle();
  assert.equal(sent.over, 0); assert.equal((await up()).code, THEIRS); assert.ok(c.cloud.other);
});
test('keep this one replaces only the copy you were told about', async () => {
  const c = await start('i'), other = 'NBS1:pathird.0000000'; await theirs(); play(c, 8); await pass(60000); const told = c.cloud.other; assert.ok(told);
  await theirs(other); await c.keepThis(); await settle(); assert.equal((await up()).code, other); assert.ok(c.cloud.other > told); // it came before the tap
  between = theirs; await c.keepThis(); await settle(); assert.equal((await up()).code, THEIRS); assert.equal(c.cloud.other, (await up()).savedAt); // during it
  await c.keepThis(); await settle(); assert.ok(await mine()); assert.equal(c.cloud.other, 0);
});
test('keep this one works after the game is opened again, and with no signal at first', async () => {
  let c = await start('j'); await theirs(); play(c, 8); await pass(60000); c = await open('j2'); assert.ok(c.cloud.other);
  down = true; await c.keepThis(); await settle(); assert.ok(c.cloud.failed); down = false; await pass(300000); assert.ok(await mine()); assert.equal(c.cloud.other, 0);
});
test('a lost answer, then leaving: turned away quietly, and put right next time', async () => {
  let c = await start('k'); lost = true; play(c, 8); await pass(60000); lost = false; play(c, 9); await leave();
  assert.ok(!await mine()); assert.equal(c.cloud.other, 0); timers = []; // closed
  c = await open('k2'); assert.ok(c.cloud.unsent); await pass(60000); assert.ok(await mine()); assert.ok(!c.cloud.other && !c.cloud.unsent);
});
test('leaving can’t replace another phone’s copy, even just after a look', async () => {
  let c = await start('l'); await pass(1000); await theirs(); await pass(1000); play(c, 8); asked = []; await leave(); assert.equal((await up()).code, THEIRS); assert.deepEqual(asked, ['PUT', 'GET']); assert.ok(c.cloud.other);
  c = await start('l2'); await pass(1000); await theirs(); await pass(1000); play(c, 8); const { fetch } = globalThis; // the page is gone before the answer
  globalThis.fetch = (...a) => { fetch(...a); return new Promise(() => {}); }; await leave(); globalThis.fetch = fetch; timers = [];
  c = await open('l3'); assert.equal(c.cloud.other, 0); await pass(60000); assert.equal((await up()).code, THEIRS); assert.ok(c.cloud.other);
});
test('leaving twice in a row, and a quick close and reopen, aren’t another phone', async () => {
  let c = await start('m'); play(c, 8); await leave(); assert.ok(await mine()); play(c, 9); await c.setCloud(true); await settle(); play(c, 10); await leave(); assert.ok(await mine());
  play(c, 11); const late = { savedAt: now, code: 'NBS1:plate.0000000' }; kept['nosebleeds-cloud'] = JSON.stringify({ ...JSON.parse(kept['nosebleeds-cloud']), tried: [now], unsent: true }); timers = [];
  c = await open('m2'); between = () => service.put(late); await pass(60000); // the closing page's copy lands after the new page looked
  assert.equal((await up()).code, late.code); assert.equal(c.cloud.other, 0); await pass(60000); assert.ok(await mine()); assert.ok(!c.cloud.other && !c.cloud.failed);
});
test('an answer with no receivedAt: it sends as it used to', async () => {
  const c = await start('n'); old = true; play(c, 8); await pass(60000); assert.ok(!('over' in sent)); assert.ok(await mine());
  play(c, 9); await leave(); assert.ok(!('over' in sent)); assert.ok(await mine()); assert.equal(c.cloud.other, 0);
});
test('off: nothing is asked or sent, even when it’s switched off in the middle of a copy', async () => {
  const c = await start('o'); play(c, 8); between = async () => { await theirs(); await c.setCloud(false); }; await pass(60000);
  assert.ok(!c.cloud.on && !c.cloud.other); asked = []; play(c, 9); await pass(600000); await leave(); assert.deepEqual(asked, []);
});
test('ordinary play asks no more than it did, and the new value isn’t kept', async () => {
  const c = await start('p'); asked = []; for (let n = 8; n < 11; n++) { play(c, n); await pass(60000); assert.ok(await mine()); } assert.deepEqual(asked, ['GET', 'PUT', 'GET', 'PUT', 'GET', 'PUT']);
  assert.deepEqual(Object.keys(JSON.parse(kept['nosebleeds-cloud'])), ['code', 'on', 'last', 'tried', 'failed', 'other', 'unsent']);
});
