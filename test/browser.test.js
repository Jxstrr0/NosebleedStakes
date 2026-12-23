// Plays the real game in a real browser: sit down, finish a hand, and get all the way back to the lobby, for every way
// a night can end. The other tests can't see game.js, and a slip there once stopped every ordinary night at its last card.
// It drives Chrome directly, so there's nothing to install. No Chrome here? It's skipped, but never on GitHub.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { Career } from '../career.js';
import { NIGHTS } from '../nights.js';
import { KEY } from '../careers.js';

const chrome = [process.env.CHROME_BIN, '/usr/bin/google-chrome', '/opt/pw-browsers/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => p && existsSync(p));
const ROOT = new URL('../', import.meta.url).pathname, TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.png': 'image/png' };
// Every way a night can end. A new kind of special night is picked up by itself.
const ENDS = [...['left', 'broke', 'won', 'caught'].map(end => ['', end]), ...['won', 'second', 'broke', 'left'].map(end => ['tournament', end]), ['raid', 'raid'], ...Object.keys(NIGHTS).map(kind => [kind, 'left'])];

// Runs inside the page. Gets from the lobby to a night, ends it the way it's told to, and taps through to the lobby again.
async function playNight(end) {
  const $ = s => document.querySelector(s), nap = ms => new Promise(ok => setTimeout(ok, ms)), until = async (what, fn) => { for (let i = 0; i < 1200; i++) { const got = fn(); if (got) return got; await nap(25); } throw new Error(`waited 30 seconds for ${what}. On screen: ${$('#card').open ? $('#card').innerText : $('#story').innerText}`); };
  await until('the game to load', () => window.nosebleeds); const { room } = nosebleeds, seen = [];
  room.draw = () => {}; Object.defineProperty(room, 'moving', { get: () => false }); // no pictures: this machine has no graphics chip, and drawing is most of the time
  const lobby = () => $('#card').open && $('#card [data-room]'); await until('the lobby', lobby);
  const { event } = nosebleeds.career; $(`#card [data-room="${event?.room ?? 'staff'}"]`).click(); $('#sit')?.click();
  await until('a seat', () => nosebleeds.night); const { night } = nosebleeds; await until('the card before the first hand', () => $('#card').open && $('#card .go')); $('#card .go').click();
  await until('the first hand', () => night.g); night.end = end; // the hand still plays out, and then the night is over this way
  await until('the lobby again', () => {
    if (!nosebleeds.night && lobby()) return true;
    if ($('#card').open) { const words = $('#card').innerText.trim(); if (words !== seen.at(-1)) seen.push(words); ($('#card .go') || $('#card button:not([type=button])'))?.click(); return false; }
    const all = [...document.querySelectorAll('#moves button:not(:disabled)')], say = t => all.find(b => b.innerText.startsWith(t)); (say('Fold') || say('Check') || say('Go on') || say('Go home') || all.at(-1))?.click();
  });
  return seen;
}

test('every way a night can end gets you back to the lobby', { skip: !chrome && !process.env.CI && 'no Chrome on this machine', timeout: 300000 }, async t => {
  assert.ok(chrome, 'Chrome is missing');
  const server = createServer((q, r) => { try { const p = decodeURIComponent(q.url.split('?')[0]), file = readFileSync(join(ROOT, p === '/' ? 'index.html' : p)); r.setHeader('content-type', TYPES[extname(p) || '.html'] || 'text/plain'); r.end(file); } catch { r.statusCode = 404; r.end(); } }).listen(0, '127.0.0.1');
  const home = mkdtempSync(join(tmpdir(), 'nbs-')), browser = spawn(chrome, ['--headless=new', '--no-sandbox', '--mute-audio', '--remote-debugging-port=0', `--user-data-dir=${home}`, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=390,844', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  t.after(async () => { server.close(); const gone = new Promise(ok => browser.once('exit', ok)); browser.kill(); await gone;
    // Chrome's helpers can still be writing for a moment after it stops. rmSync's own retries don't clear out new files, so start over instead.
    for (let i = 0; ; i++) try { rmSync(home, { recursive: true, force: true }); break; } catch (e) { if (i === 20) throw e; await new Promise(ok => setTimeout(ok, 250)); } });
  const address = await new Promise((ok, no) => { let said = ''; browser.on('error', no).on('exit', () => no(new Error(`Chrome stopped: ${said}`))); browser.stderr.on('data', d => { said += d; const m = said.match(/listening on (ws:\S+)/); if (m) ok(m[1]); }); });
  const socket = new WebSocket(address); await new Promise((ok, no) => { socket.onopen = ok; socket.onerror = no; }); let id = 0; const waiting = {}, slips = {};
  socket.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) { waiting[m.id](m); delete waiting[m.id]; } else if (m.method === 'Runtime.exceptionThrown') (slips[m.sessionId] ??= []).push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { waiting[++id] = m => m.error ? no(new Error(`${method}: ${m.error.message}`)) : ok(m.result); socket.send(JSON.stringify({ id, method, params, sessionId })); });
  const jobs = [...ENDS];
  await Promise.all([1, 2, 3].map(async () => { for (let job; job = jobs.shift();) {
    const [kind, end] = job, c = new Career(5); Object.assign(c, { taught: true, nights: kind ? 6 : 1, bank: 2000, best: 2000 }); c.rounds.last = c.nights; if (kind) c.book(kind); assert.equal(c.event?.kind ?? '', kind);
    const { browserContextId } = await send('Target.createBrowserContext'), { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId }), { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    await send('Runtime.enable', {}, sessionId); await send('Page.enable', {}, sessionId); await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem(${JSON.stringify(KEY)}, ${JSON.stringify(JSON.stringify(c.save()))})` }, sessionId);
    await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/?speed=.01` }, sessionId);
    await new Promise(ok => setTimeout(ok, 300)); // the old blank page goes first
    const out = await send('Runtime.evaluate', { expression: `(${playNight})(${JSON.stringify(end)})`, awaitPromise: true, returnByValue: true }, sessionId), what = `${kind || 'an ordinary night'}, ${end}`;
    assert.deepEqual(slips[sessionId] ?? [], [], what); assert.ok(!out.exceptionDetails, `${what}: ${out.exceptionDetails?.exception?.description}`); assert.ok(out.result.value.length, what);
    for (const words of out.result.value) assert.doesNotMatch(words, /undefined|NaN|\[object/, what);
    await send('Target.disposeBrowserContext', { browserContextId });
  } }));
});
