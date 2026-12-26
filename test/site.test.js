// Everything shared with longlight.games (site/): backup codes, the Passport stamp, play counts, and that the page and the
// release robot agree with version.js. Nothing here talks to a real service.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Career } from '../career.js';
import { pack, unpack } from '../backup.js';
import { toCode, fromCode } from '../site/code.js';
import { cleanCode, showCode } from '../site/cloud.js';
import { clean, eventName, playCountsOn } from '../site/analytics.js';
import { VERSION, LIVE_HOST } from '../version.js';
import { openChrome, skip } from './chrome.js';
globalThis.self ??= globalThis; const { stampFields } = await import('../site/passport.js');

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const played = () => { const c = new Career(5); Object.assign(c, { taught: true, nights: 6, bank: 2340, best: 9000, beat: ['dot', 'terry'], beaten: ['regulars'] }); c.rounds.last = 6; return c.save(); };

test('a career survives being turned into a code and back, even through a chat app', async () => {
  const text = pack({ career: played(), waiting: null, top: null }), code = await toCode(text);
  assert.match(code, /^NBS1:z[\w-]+\.[0-9a-z]{7}$/); // the cloud only takes codes that look like this (GAMES in Kelbo.Website's saves.js)
  for (const c of [code, ` ${code.replace(/(.{40})/g, '$1\n')} `, code.replace(/-/g, '\u2013')]) { const got = await fromCode(c); assert.equal(got.text, text); assert.ok(!unpack(got.text).problem); }
});
test('a code that was cut short, changed or made by something else says so', async () => {
  const code = await toCode(pack({ career: played(), waiting: null, top: null }));
  assert.match((await fromCode(code.slice(0, -20))).problem, /missing/); assert.match((await fromCode(code.replace(/.\./, m => m[0] === 'A' ? 'B.' : 'A.'))).problem, /missing/);
  assert.match((await fromCode('TM1:zabc.1234567')).problem, /isn’t a Nosebleed Stakes code/); assert.match((await fromCode('')).problem, /Paste/);
});
test('cloud codes are read however they’re typed', () => {
  assert.equal(cleanCode('k7qf 2mxp-9wcd ht4r'), 'K7QF2MXP9WCDHT4R'); assert.equal(showCode('K7QF2MXP9WCDHT4R'), 'K7QF-2MXP-9WCD-HT4R'); for (const bad of ['', 'K7QF', 'K7QF2MXP9WCDHT4O']) assert.equal(cleanCode(bad), null);
});
test('the Passport stamp has headline numbers only, and starting over never shrinks them', () => {
  assert.equal(stampFields(new Career(1).save(), null, false), null); const first = stampFields(played(), null, false), id = (s, k) => s.stats.find(x => x.id === k)?.value;
  assert.equal(first.game, 'nbs'); assert.equal(id(first, 'best_money'), '$9,000'); assert.equal(id(first, 'people_beaten'), 2); assert.deepEqual(first.flags, []); assert.ok(!JSON.stringify(first).includes('seed'));
  const again = stampFields({ ...new Career(2).save(), nights: 1 }, { ...first, flags: ['career_complete'] }, false); assert.equal(id(again, 'best_money'), '$9,000'); assert.equal(id(again, 'nights'), 6); assert.deepEqual(again.flags, ['career_complete']);
});
test('play counts let through plain facts only, and only from the live address', () => {
  assert.deepEqual(clean({ room: 'floor', won: true, night: 3, save: { a: 1 }, words: '<b>', far: Infinity, long: 'x'.repeat(41) }), { room: 'floor', won: true, night: 3 });
  assert.ok(eventName('night_finished')); assert.ok(!eventName('Night finished!')); assert.ok(playCountsOn(LIVE_HOST, 'on')); assert.ok(!playCountsOn(LIVE_HOST, 'off')); assert.ok(!playCountsOn('localhost', 'on'));
  for (const [, words] of read('game.js').matchAll(/track\('\w+', \{([^}]*)\}/g)) assert.doesNotMatch(words, /save|code|seed|name/, words);
});
test('the version, the page and the release robot agree', () => {
  assert.match(VERSION, /^\d+\.\d+\.\d+\.\d+$/); assert.match(read('version.js'), /^export const VERSION = '\d+\.\d+\.\d+\.\d+';/m); // how publish-release.yml and site/update.js read it
  assert.ok(read('passport-stamp.html').includes('content="nosebleeds-passport"')); const page = read('index.html');
  for (const address of ['https://saves.longlight.games/v1/nbs/', 'https://account.longlight.games/api/me', 'https://us.i.posthog.com']) assert.ok(page.match(/connect-src [^;]*/)[0].includes(address), address);
});

// Runs inside the page: Saves and Help from the title screen, Saves again from Settings, then a career in by code.
async function codeIn(code) {
  const $ = s => document.querySelector(s), nap = ms => new Promise(ok => setTimeout(ok, ms)), until = async (what, fn) => { for (let i = 0; i < 1600; i++) { const got = fn(); if (got) return got; await nap(15); } throw new Error(`waited too long for ${what}`); };
  await until('the title', () => window.nosebleeds && $('dialog.title[open]')); nosebleeds.room.draw = () => {}; const out = {};
  $('.title [data-help]').click(); out.help = $('#help').innerText; $('#help [data-done]').click(); $('.title [data-settings]').click(); out.safe = $('#set-safe').innerText; out.about = $('#set-about').innerText;
  $('#settings [data-saves]').click(); out.cloud = !!$('#set-cloud'); $('#code-use').click(); $('#code-text').value = code; $('#code-find').click(); await until('the question', () => !$('#code-ask').hidden); out.ask = $('#code-ask').innerText; $('#code-ask [data-no]').click();
  $('#saves [data-done]').click(); await until('saves to shut', () => !$('#saves')); $('#set-done').click(); await until('settings to shut', () => !$('#settings')); return out;
}
test('saves, help and settings open from the title screen, and a code brings a career in', { skip, timeout: 120000 }, async t => {
  const visit = await openChrome(t), theirs = await toCode(pack({ career: { ...played(), nights: 11 }, waiting: null, top: null })), out = await visit('a code', played(), '', codeIn, theirs);
  assert.match(out.help, /How it works/); assert.equal(out.safe, 'Only on this phone'); assert.match(out.about, new RegExp(`Version ${VERSION}`)); assert.doesNotMatch(out.about, /Play counts/); assert.equal(out.cloud, false); // both of those are for the live address
  assert.match(out.ask, /bringing in: Night 12 with/);
});
// A short phone, as a frame inside the page. How much of the words about a bad code can be seen?
async function badCode() {
  const nap = ms => new Promise(ok => setTimeout(ok, ms)), until = async (what, fn) => { for (let i = 0; i < 1600; i++) { let got; try { got = fn(); } catch { /* not there yet */ } if (got) return got; await nap(15); } throw new Error(`waited too long for ${what}`); };
  await until('the title', () => window.nosebleeds && document.querySelector('dialog.title[open]')); nosebleeds.room.draw = () => {};
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;inset:0;border:0;width:360px;height:640px'; f.src = location.href; document.querySelector('dialog.title').append(f); const $ = s => f.contentDocument.querySelector(s);
  await until('the inner title', () => f.contentWindow.nosebleeds && $('dialog.title[open]')); f.contentWindow.nosebleeds.room.draw = () => {}; $('dialog.title [data-saves]').click(); $('#code-use').click(); $('#code-text').value = 'NBS1:zzz.0000000'; $('#code-find').click();
  await until('an answer', () => /Part of that code/.test($('#code-said').textContent)); await nap(100); const said = $('#code-said').getBoundingClientRect(), done = $('#saves [data-done]').getBoundingClientRect(); return { top: said.top, bottom: said.bottom, done: done.top };
}
test('what’s wrong with a code can be read above Done on a short phone', { skip, timeout: 120000 }, async t => {
  const visit = await openChrome(t), out = await visit('a bad code', played(), '', badCode); assert.ok(out.top >= 0 && out.bottom <= out.done, JSON.stringify(out));
});
