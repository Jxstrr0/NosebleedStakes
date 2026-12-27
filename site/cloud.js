// Cloud backup: a copy of your careers on Longlight's own save service, under a private code. Off until you switch it on.
// The code is the only key to the copy, so it stays on this phone: it's never in a career, a file, a backup code or the body of
// a request. The service is .github/worker/saves.js in Kelbo.Website. Adapted from Tired Metal's src/site/online.js (26 December 2026).
//
// A career is saved after every move, so copies go at most once a minute, and when the game is put away. It looks at
// what's there before every copy: if another phone has sent something since, nothing is sent until you say which one to keep.
// (On the way out there's no time to look, so a recent look has to do.) Each copy also says which one it means to replace, so
// if another phone's lands in between, the service turns ours away (409) and we look again. Never send without that to get through.
import { LIVE_HOST } from '../version.js';
import { everything, outOfDate } from '../careers.js';
import { pack } from '../backup.js';
import { toCode, plainCode, fromCode } from './code.js';

const SERVICE = 'https://saves.longlight.games/v1/nbs/', KEY = 'nosebleeds-cloud';
const LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // no 0, 1, I, L or O to misread
const PAUSE = 60000, AGAIN = 5 * 60000, LOOK = 2 * PAUSE, TRIES = 10; // between copies, after one that didn't go, how long a look is good for on the way out, and how many copies we remember sending
export const canGoOnline = globalThis.location?.hostname === LIVE_HOST; // the service only answers the live address

// last: when the last copy that arrived was made. tried: the last ones sent, whether or not we heard back.
// other: when another phone's newer copy was made, while you haven't said which to keep. unsent: something saved here hasn't gone yet.
export const cloud = { code: null, on: false, last: 0, tried: [], failed: false, other: 0, unsent: false, behind: false }; // behind: unsent since an earlier visit
const kept = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const tries = old => [].concat(old?.tried || []).map(Number).filter(Boolean); // it used to be a single number
{ const old = kept(); if (old && cleanCode(old.code)) Object.assign(cloud, { code: old.code, on: old.on === true, last: +old.last || 0, tried: tries(old), failed: old.failed === true, other: +old.other || 0, unsent: old.unsent === true, behind: old.unsent === true }); }
function keep() {
  const old = kept(); if (old?.code === cloud.code) cloud.tried = [...new Set([...cloud.tried, ...tries(old)])].sort((a, b) => b - a).slice(0, TRIES); // another tab's copies are this phone's too
  try { const { code, on, last, tried, failed, other, unsent } = cloud; localStorage.setItem(KEY, JSON.stringify({ code, on, last, tried, failed, other, unsent })); } catch { /* only until the page closes */ }
}

function newCode() {
  let code = ''; while (code.length < 16) for (const b of crypto.getRandomValues(new Uint8Array(24))) if (b < 248 && code.length < 16) code += LETTERS[b % 31]; // 248 is 8 x 31, so every letter is as likely
  return code;
}
export const showCode = code => code.replace(/(.{4})(?=.)/g, '$1-');
export function cleanCode(typed) { const code = String(typed).toUpperCase().replace(/[^0-9A-Z]/g, ''); return code.length === 16 && [...code].every(c => LETTERS.includes(c)) ? code : null; }

let dirty = cloud.on && cloud.unsent, seen = 0, timer = 0, busy = false, there, instead = 0; // seen: when we last looked at what's up there. there: its receivedAt, the service's own clock (0: nothing there, undefined: it didn't say). instead: the other phone's copy you said to replace, as in cloud.other
const looked = () => Date.now() - seen < LOOK;
const later = ms => { clearTimeout(timer); timer = setTimeout(send, ms); };

export function setCloud(on) { cloud.on = on; cloud.other = 0; cloud.code ||= newCode(); cloud.unsent = on; keep(); clearTimeout(timer); if (!on) return; dirty = true; seen = 0; return send(); }
// Your career was just saved. A copy goes within the minute.
export function touch() { if (!cloud.on) return; if (!cloud.unsent) { cloud.unsent = true; keep(); } if (cloud.other) return; if (!dirty && !busy) later(PAUSE); dirty = true; }

const clock = at => Number.isSafeInteger(at) && at > 0 ? at : undefined;
const ask = (code, more) => fetch(SERVICE + code, { cache: 'no-store', ...more });
// May ours replace what's up there? Anything we didn't send came from another phone, so only if you've said so about that very copy.
async function look() {
  const answer = await ask(cloud.code); if (answer.status === 404) { there = 0; return true; } if (!answer.ok) throw new Error(answer.status);
  const found = await answer.json(), at = +found.savedAt || 0, old = kept(); there = clock(found.receivedAt); if (!cloud.on) return false; // switched off while we looked
  if ((at || 1) === instead || at === cloud.last || cloud.tried.includes(at) || old?.code === cloud.code && (at === +old.last || tries(old).includes(at))) return true;
  instead = 0; cloud.other = at || 1; keep(); return false;
}
async function send(leaving = false) {
  if (!dirty || !cloud.on || cloud.other || busy || outOfDate()) return; if (leaving && !looked()) return; // no time to look on the way out
  clearTimeout(timer); busy = true; const { code } = cloud;
  try {
    if (!leaving) { if (!await look()) return; seen = Date.now(); } // every time: another phone may have sent something a minute ago
    dirty = false; const { career, ...rest } = everything(); if (!career) return;
    const text = pack({ career, ...rest }), packed = leaving ? plainCode(text) : await toCode(text); // a closing page doesn't wait for squeezing
    const savedAt = Date.now(), body = JSON.stringify({ savedAt, code: packed, over: there }); cloud.tried = [savedAt, ...cloud.tried].slice(0, TRIES); keep();
    const answer = await ask(code, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body, keepalive: leaving && body.length < 60000 }); // keepalive finishes after the page has gone, but only takes 64 KB
    if (answer.status === 409) { dirty = true; instead = 0; if (cloud.on) await look(); return; } // another copy got there first. If it was ours (a lost answer, another tab), the next one goes in a minute
    if (!answer.ok) throw new Error(answer.status);
    instead = 0; there = clock((await answer.json().catch(() => { seen = 0; }))?.receivedAt); if (code === cloud.code) Object.assign(cloud, { last: savedAt, failed: false, unsent: dirty, behind: false }); keep();
  } catch { dirty = true; cloud.failed = true; keep(); }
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
export function carryOn(code, savedAt) { dirty = false; Object.assign(cloud, { code, on: true, last: savedAt, tried: [], failed: false, other: 0, unsent: false, behind: false }); keep(); }
// Two phones: this one's career is the one to keep, so it goes over the one you were told about, and no other.
export function keepThis() { instead = cloud.other || instead; cloud.other = 0; dirty = true; return send(); }

export function watchCloud() {
  document.addEventListener('visibilitychange', () => { if (document.hidden) { send(true); seen = 0; } }); // another phone may be used while this one is away
  addEventListener('online', () => send());
  if (dirty) later(PAUSE); // closed last time before the last copy got there
}
