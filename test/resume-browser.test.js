// Closes the real game partway through real nights, opens it again, and makes sure it's the same table and still plays on,
// all the way back to the lobby. What's saved and brought back is tested in resume.test.js; this is for game.js.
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
import { choices } from '../rules.js';

const chrome = [process.env.CHROME_BIN, '/usr/bin/google-chrome', '/opt/pw-browsers/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => p && existsSync(p));
const ROOT = new URL('../', import.meta.url).pathname, TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.png': 'image/png' };
// When the game gets closed, in this order, once each in every night.
const MOMENTS = ['welcome', 'dealt', 'mine', 'theirs', 'flop', 'folded', 'over', 'asked', 'between', 'mine'];
const KINDS = [['', 'staff'], ['', 'nosebleeds'], ...Object.keys(NIGHTS).map(k => [k, ''])];

// Nights closed at an awkward moment, set up here and opened there. Each has to carry on to the lobby.
const mid = o => { const c = new Career(5); Object.assign(c, { taught: true, nights: 2, bank: 20000, best: 2000, told: ['up', 'lift'], edges: ['marked', 'breaker', 'shoe', 'watch'] }, o); c.rounds.last = 9; c.sit('staff'); c.night.startHand(); while (c.night.g.turn) c.night.theirs(); return c; };
const out = c => { const n = c.night; while (!n.g.over) if (n.g.turn) n.theirs(); else n.yours({ type: choices(n.g).check ? 'check' : 'fold' }); return c; };
const allIn = who => { for (let seed = 1; ; seed++) { const c = mid({ seed }), n = c.night; while (!n.g.over) if (n.g.turn) n.theirs(); else { const can = choices(n.g); n.yours(can.raise ? { type: 'raise', to: can.raise.max } : { type: can.check ? 'check' : 'call' }); } if (n.outcome.shown && n.g.turnedUp < 3 && n.outcome.winners.includes(0) === who) return c; } };
const AWKWARD = {
  'just caught by the cameras': () => { const c = mid(); c.night.end = 'caught'; c.how = 'marked'; return c; }, 'the lights just went out': () => { const c = mid(); c.moves = -1; c.tripBreaker(); return c; },
  'you just read the backs': () => { const c = mid(); c.moves = -1; c.readBacks(); return c; }, 'everyone all in, and you win': () => allIn(true), 'everyone all in, and you lose': () => allIn(false),
  'just broke, with money in your shoe': () => { const c = out(mid()); c.night.stacks[0] = 0; c.night.end = 'broke'; return c; }, 'just bought back in': () => { const c = out(mid()); c.night.stacks[0] = 0; c.night.end = 'broke'; c.afterHand(); c.buyBack(); return c; },
  'the last one just went out': () => { const c = out(mid()); c.night.end = 'won'; return c; }, 'an edge still to pick': () => { const c = out(mid()); c.night.end = 'won'; c.finish(); return c; },
};

// Runs inside the page. Taps along until `moment` comes, and says how things stood right then. Nothing is saved after that: the phone killed it. `done` is the lobby.
async function playUntil(moment, first, key) {
  const $ = s => document.querySelector(s), nap = ms => new Promise(ok => setTimeout(ok, ms)), began = Date.now(), seen = [];
  while (!window.nosebleeds) await nap(2); const { room } = nosebleeds; room.draw = () => {}; Object.defineProperty(room, 'moving', { get: () => false });
  const now = () => { const save = JSON.parse(localStorage.getItem(key)), live = JSON.stringify(nosebleeds.career.save()) === JSON.stringify(save); Storage.prototype.setItem = () => {}; return { save, live, seen, hand, at: moment }; }, card = () => $('#card').open; let hand = 0, counted = false;
  while (Date.now() - began < 40000) {
    const n = nosebleeds.night, g = n?.g, all = [...document.querySelectorAll('#moves button:not(:disabled)')], say = t => all.find(b => b.innerText.startsWith(t));
    if (!n && card() && $('#card .desk')) { if (!first || counted) return { ...now(), at: 'lobby' }; const { event } = nosebleeds.career; $(`#card [data-room="${event?.room ?? first}"]`).click(); $('#sit').click(); await nap(5); continue; }
    if (n && !counted) { hand = n.hand; counted = true; }
    const here = { welcome: () => n && !g && card() && $('#card .go')?.innerText === 'Deal', dealt: () => g && !g.over && !g.log.length, mine: () => g && !g.over && g.turn === 0 && say('Fold'), theirs: () => g && !g.over && g.turn > 0 && g.log.length, flop: () => g && !g.over && g.street > 0,
      folded: () => g && !g.over && g.folded[0], over: () => g?.over && n.counted !== n.hand, asked: () => g?.over && (say('Next hand') || say('Go on')), between: () => g?.over && n.counted === n.hand && !all.length, leave: () => false }[moment];
    if (n && nosebleeds.career.sitting && here() && (moment === 'welcome' || moment === 'asked' || n.hand > hand || moment !== 'dealt' && !['over', 'between'].includes(moment))) return now();
    if (moment === 'leave' && n && $('#leave').textContent === 'Get up' && !card()) $('#leave').click();
    if (card()) { const words = $('#card').innerText.trim(); if (words !== seen.at(-1)) seen.push(words); ($('#card .go') || $('#card button:not([type=button])'))?.click(); }
    else if (g?.over) (say('Next hand') || say('Go on') || say('Buy back') || all.at(-1))?.click();
    else if (moment === 'folded') (say('Fold') || say('Check') || all.at(-1))?.click(); // everything else wants to see the flop
    else (say('Check') || say('Call') || say('Fold') || all.at(-1))?.click();
    await nap(1);
  }
  throw new Error(`waited 40 seconds for ${moment}. On screen: ${card() ? $('#card').innerText : $('#story').innerText}`);
}

test('close the game at any moment of a night and you get your seat back', { skip: !chrome && !process.env.CI && 'no Chrome on this machine', timeout: 300000 }, async t => {
  assert.ok(chrome, 'Chrome is missing');
  const server = createServer((q, r) => { try { const p = decodeURIComponent(q.url.split('?')[0]), file = readFileSync(join(ROOT, p === '/' ? 'index.html' : p)); r.setHeader('content-type', TYPES[extname(p) || '.html'] || 'text/plain'); r.end(file); } catch { r.statusCode = 404; r.end(); } }).listen(0, '127.0.0.1');
  const home = mkdtempSync(join(tmpdir(), 'nbs-')), browser = spawn(chrome, ['--headless=new', '--no-sandbox', '--mute-audio', '--remote-debugging-port=0', `--user-data-dir=${home}`, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=390,844', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  t.after(async () => { server.close(); const gone = new Promise(ok => browser.once('exit', ok)); browser.kill(); await gone; rmSync(home, { recursive: true, force: true, maxRetries: 5 }); });
  const address = await new Promise((ok, no) => { let said = ''; browser.on('error', no).on('exit', () => no(new Error(`Chrome stopped: ${said}`))); browser.stderr.on('data', d => { said += d; const m = said.match(/listening on (ws:\S+)/); if (m) ok(m[1]); }); });
  const socket = new WebSocket(address); await new Promise((ok, no) => { socket.onopen = ok; socket.onerror = no; }); let id = 0; const waiting = {}, slips = {};
  socket.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) { waiting[m.id](m); delete waiting[m.id]; } else if (m.method === 'Runtime.exceptionThrown') (slips[m.sessionId] ??= []).push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { waiting[++id] = m => m.error ? no(new Error(`${method}: ${m.error.message}`)) : ok(m.result); socket.send(JSON.stringify({ id, method, params, sessionId })); });
  const jobs = [...KINDS, ...Object.keys(AWKWARD).map(what => [what])], hit = new Set();
  await Promise.all([1, 2, 3, 4].map(async () => { for (let job; job = jobs.shift();) {
    const [kind, room] = job, set = AWKWARD[kind]?.(), c = set || new Career(5), what = kind || room; if (!set) { Object.assign(c, { taught: true, nights: kind ? 6 : 2, bank: 20000, best: room === 'nosebleeds' ? 20000 : 2000, told: ['up', 'lift'] }); c.rounds.last = c.nights; if (kind) c.book(kind); assert.equal(c.event?.kind ?? '', kind); }
    const { browserContextId } = await send('Target.createBrowserContext'), { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId }), { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    await send('Runtime.enable', {}, sessionId); await send('Page.enable', {}, sessionId); await send('Page.addScriptToEvaluateOnNewDocument', { source: `location.protocol === 'http:' && (localStorage.getItem(${JSON.stringify(KEY)}) || localStorage.setItem(${JSON.stringify(KEY)}, ${JSON.stringify(JSON.stringify(c.save()))}))` }, sessionId);
    const url = `http://127.0.0.1:${server.address().port}/?speed=.02`; let was = set ? c.save() : null;
    for (const moment of [...set ? [] : MOMENTS, 'leave']) {
      await send('Page.navigate', { url: 'about:blank' }, sessionId); await send('Page.navigate', { url }, sessionId); await new Promise(ok => setTimeout(ok, 200)); // gone, without a word, and opened again
      const out = await send('Runtime.evaluate', { expression: `(${playUntil})(${JSON.stringify(moment)}, ${JSON.stringify(was ? '' : room || 'staff')}, ${JSON.stringify(KEY)})`, awaitPromise: true, returnByValue: true }, sessionId), at = `${what}, on the way to ${moment}`;
      assert.deepEqual(slips[sessionId] ?? [], [], at); assert.ok(!out.exceptionDetails, `${at}: ${out.exceptionDetails?.exception?.description}`); const now = out.result.value;
      for (const words of now.seen) assert.doesNotMatch(words, /undefined|NaN|\[object|couldn’t be picked up/, at);
      if (was?.sitting) { assert.match(now.seen[0], /Your seat is still here/, at); assert.equal(now.save.nights, was.nights, at); assert.equal(now.hand, was.sitting.night.night.hand, `${at}: the same hand`); }
      if (set) { assert.equal(now.at, 'lobby', at); assert.ok(!now.save.offer, at); }
      if (now.at === 'lobby') { assert.equal(now.save.sitting, null); hit.add('lobby'); break; } // the night can end by itself on the way
      hit.add(moment); was = now.save; assert.ok(was.sitting.night, at); assert.ok(now.live, `${at}: something had happened that wasn’t saved`);
    }
    await send('Target.disposeBrowserContext', { browserContextId });
  } }));
  assert.deepEqual([...hit].sort(), [...new Set([...MOMENTS, 'lobby'])].sort());
});
