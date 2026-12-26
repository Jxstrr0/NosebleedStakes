// Backup codes: everything in a career file (backup.js) as text you can keep in a note and paste back in on any phone.
//
//   NBS1:z<the file, squeezed with deflate, in base64url>.<7 check letters>      (p instead of z: not squeezed)
//
// The check letters catch a code that was cut short. What's inside is never trusted here: unpack() in backup.js checks it,
// the same as a file. Adapted from Tired Metal's src/site/backup.js (26 December 2026).
// Never drop a way of reading old codes: they're all some players have.
export const START = 'NBS1:';
const MOST = 5e6; // letters. Far past any real career, so a tiny code can't unpack into something huge
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function toLetters(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    out += LETTERS[(n >> 18) & 63] + LETTERS[(n >> 12) & 63];
    if (i + 1 < bytes.length) out += LETTERS[(n >> 6) & 63];
    if (i + 2 < bytes.length) out += LETTERS[n & 63];
  }
  return out;
}
const fromLetters = text => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

// FNV-1a, a quick fingerprint, as 7 letters and numbers
function checkLetters(text) {
  let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(36).padStart(7, '0');
}

const through = (bytes, machine) => new Blob([bytes]).stream().pipeThrough(machine);
async function unsqueeze(bytes) {
  const reader = through(bytes, new DecompressionStream('deflate-raw')).getReader(), parts = []; let size = 0;
  for (;;) {
    const { done, value } = await reader.read(); if (done) return new Blob(parts).text();
    size += value.length; if (size > MOST) { await reader.cancel(); throw new Error('too big'); }
    parts.push(value);
  }
}

const checked = body => `${body}.${checkLetters(body)}`;
// The same, not squeezed, ready at once: for a copy sent as the page is closing.
export const plainCode = text => checked(`${START}p${toLetters(new TextEncoder().encode(text))}`);

// A career file's text as a code.
export async function toCode(text) {
  const bytes = new TextEncoder().encode(text); let body;
  try { body = `${START}z${toLetters(new Uint8Array(await new Response(through(bytes, new CompressionStream('deflate-raw'))).arrayBuffer()))}`; }
  catch { body = `${START}p${toLetters(bytes)}`; } // an old browser that can't squeeze
  return checked(body);
}

// Reads a pasted code. Returns { text }, the file as it was, or { problem }, in words for the player.
export async function fromCode(pasted) {
  // chat and note apps add spaces and line breaks, and turn - into a longer dash
  const code = String(pasted).replace(/[\s\u200B-\u200D\u2060\uFEFF]+/g, '').replace(/[\u2010-\u2015\u2212]/g, '-');
  if (!code) return { problem: 'Paste a code first.' };
  if (!code.startsWith(START)) return { problem: `That isn’t a Nosebleed Stakes code. Backup codes start with ${START}` };
  const dot = code.lastIndexOf('.'), body = code.slice(0, dot);
  if (dot < 0 || checkLetters(body) !== code.slice(dot + 1).toLowerCase()) return { problem: 'Part of that code is missing. Copy all of it and try again.' };
  try { const bytes = fromLetters(body.slice(START.length + 1)); return { text: body[START.length] === 'z' ? await unsqueeze(bytes) : new TextDecoder().decode(bytes) }; }
  catch { return { problem: 'That code can’t be read. Nothing has changed.' }; }
}
