// Cloud backup: a copy of your careers on Longlight's own save service, under a private code. Off until you switch it on.
// The code is the only key to the copy, so it stays on this phone: it's never in a career, a file, a backup code or the body of
// a request. The service is .github/worker/saves.js in Kelbo.Website. Adapted from Tired Metal's src/site/online.js (26 December 2026).
//
// A career is saved after every move, so copies go at most once a minute, and when the game is put away. It looks at
// what's there first, every few minutes and whenever you come back to the game: if another phone has sent something since, nothing is sent until you say which one to keep.
import { LIVE_HOST } from '../version.js';
import { everything } from '../careers.js';
import { pack } from '../backup.js';
import { toCode, fromCode } from './code.js';

const SERVICE = 'https://saves.longlight.games/v1/nbs/', KEY = 'nosebleeds-cloud';
const LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // no 0, 1, I, L or O to misread
const PAUSE = 60000, AGAIN = 5 * 60000, LOOK = 5 * 60000; // between copies, after one that didn't go, and how long a look is good for
export const canGoOnline = globalThis.location?.hostname === LIVE_HOST; // the service only answers the live address

// last: when the last copy that arrived was made. tried: the last one that was sent, whether or not we heard back.
// other: when another phone's newer copy was made, while you haven't said which to keep.
export const cloud = { code: null, on: false, last: 0, tried: 0, failed: false, other: 0 };
try { const old = JSON.parse(localStorage.getItem(KEY)); if (cleanCode(old.code)) Object.assign(cloud, { code: old.code, on: old.on === true, last: +old.last || 0, tried: +old.tried || 0 }); } catch { /* never switched on */ }
const keep = () => { try { const { code, on, last, tried } = cloud; localStorage.setItem(KEY, JSON.stringify({ code, on, last, tried })); } catch { /* only until the page closes */ } };

function newCode() {
  let code = ''; while (code.length < 16) for (const b of crypto.getRandomValues(new Uint8Array(24))) if (b < 248 && code.length < 16) code += LETTERS[b % 31]; // 248 is 8 x 31, so every letter is as likely
  return code;
}
export const showCode = code => code.replace(/(.{4})(?=.)/g, '$1-');
export function cleanCode(typed) { const code = String(typed).toUpperCase().replace(/[^0-9A-Z]/g, ''); return code.length === 16 && [...code].every(c => LETTERS.includes(c)) ? code : null; }

let dirty = false, seen = 0, timer = 0, busy = false; // seen: when we last looked at what's up there
const looked = () => Date.now() - seen < LOOK;
const later = ms => { clearTimeout(timer); timer = setTimeout(send, ms); };

export function setCloud(on) { cloud.on = on; cloud.other = 0; cloud.code ||= newCode(); keep(); clearTimeout(timer); if (!on) return; dirty = true; seen = 0; return send(); }
// Your career was just saved. A copy goes within the minute.
export function touch() { if (!cloud.on || cloud.other) return; if (!dirty && !busy) later(PAUSE); dirty = true; }

const ask = (code, more) => fetch(SERVICE + code, { cache: 'no-store', ...more });
// Is what's up there ours? Anything we didn't send came from another phone.
async function look() {
  const answer = await ask(cloud.code); if (answer.status === 404) return true; if (!answer.ok) throw new Error(answer.status);
  const at = +(await answer.json()).savedAt || 0; if (at === cloud.last || at === cloud.tried) return true;
  cloud.other = at || 1; return false;
}
async function send(leaving = false) {
  if (!dirty || !cloud.on || cloud.other || busy) return; if (leaving && !looked()) return; // no time to look on the way out
  clearTimeout(timer); busy = true; const { code } = cloud;
  try {
    if (!looked()) { if (!await look()) return; seen = Date.now(); }
    dirty = false; const { career, ...rest } = everything(); if (!career) return;
    const savedAt = Date.now(), body = JSON.stringify({ savedAt, code: await toCode(pack({ career, ...rest })) }); cloud.tried = savedAt; keep();
    const answer = await ask(code, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body, keepalive: leaving && body.length < 60000 }); // keepalive finishes after the page has gone, but only takes 64 KB
    if (!answer.ok) throw new Error(answer.status);
    if (code === cloud.code) Object.assign(cloud, { last: savedAt, failed: false }); keep();
  } catch { dirty = true; cloud.failed = true; }
  finally { busy = false; if (dirty && cloud.on && !cloud.other) later(cloud.failed ? AGAIN : PAUSE); }
}

// Looks up a cloud code. Returns { text, savedAt, code }, or { problem } in words for the player.
export async function findCloud(typed) {
  const code = cleanCode(typed); if (!code) return { problem: 'A cloud code has 16 letters and numbers, like K7QF-2MXP-9WCD-HT4R.' };
  try {
    const answer = await ask(code); if (answer.status === 404) return { problem: 'Nothing is saved under that code. Check each letter.' }; if (!answer.ok) throw new Error(answer.status);
    const found = await answer.json(), read = await fromCode(found?.code); return read.text ? { text: read.text, savedAt: +found.savedAt || 0, code } : read;
  } catch { return { problem: 'Couldn’t reach the cloud. Check your connection and try again.' }; }
}
// This phone carries on under the code it just brought a career back from.
export function carryOn(code, savedAt) { dirty = false; Object.assign(cloud, { code, on: true, last: savedAt, tried: 0, failed: false, other: 0 }); keep(); }
// Two phones: this one's career is the one to keep, so it goes over the other.
export function keepThis() { cloud.other = 0; seen = Date.now(); dirty = true; return send(); }

export function watchCloud() {
  document.addEventListener('visibilitychange', () => { if (document.hidden) { send(true); seen = 0; } }); // another phone may be used while this one is away
  addEventListener('online', () => send());
}
