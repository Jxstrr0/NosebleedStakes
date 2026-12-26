// Which career you're in. There can be two on a phone: your ordinary one, and a harder one (twists.js) once you've
// reached an ending. Whichever you're playing is saved under KEY and the other waits under WAITING, untouched, so
// starting a harder one never costs you anything. Both share a shelf: trophies, best hands and pins go with you.
import { Career, KEEP } from './career.js';
import { score } from './rules.js';
import { EXTRAS } from './climb.js';
import { STARTERS } from './starters.js';
import { TWISTS } from './twists.js';

export const KEY = 'nosebleeds-career', WAITING = `${KEY}-waiting`, TOP = `${KEY}-top`, MET = `${KEY}-met`; // MET: who you've met and can play as (game.js). TOP: { pins: { bus: ['clean'] } }, there once you've reached any ending
const here = {}; // a private window may not let us save, so keep a copy for as long as the page is open
export let unsaved = false; // true once this browser has refused to keep your career
try { localStorage.setItem(`${KEY}-probe`, '1'); localStorage.removeItem(`${KEY}-probe`); } catch { unsaved = true; }
const read = k => { if (k in here) return here[k]; try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
let moved = false; // a file has just been loaded, and the page is about to open again: nothing may write the old career back over it
const onPhone = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
let seen = onPhone(); // your career as this tab last read or wrote it
export const outOfDate = () => { const now = onPhone(); return now !== null && now !== seen; }; // another tab has written since, so this one holds an old career
export const CAUGHT_UP = `${KEY}-caught-up`; // in sessionStorage: the page opened again because it was out of date
// Returns false if nothing was written.
const write = (k, v) => {
  if (moved) return false;
  if (outOfDate()) { moved = true; try { sessionStorage.setItem(CAUGHT_UP, '1'); } catch { /* it just won't say why */ } globalThis.location?.reload(); return false; } // never over something newer: open again with that one
  here[k] = v; try { const text = JSON.stringify(v); localStorage.setItem(k, text); if (k === KEY) { seen = text; unsaved = false; } } catch { unsaved = true; /* only until the page closes */ }
  return true;
};
const hears = []; export const onStore = fn => { hears.push(fn); }; // told every time your career is saved (site/index.js)
export const store = career => { const save = career.save(); if (write(KEY, save)) for (const fn of hears) fn(save); };

// Call when a career loads and when it reaches an ending. It counts endings from before there were harder careers.
export function remember(c) {
  if (!c.endings.length) return; const top = read(TOP) || { pins: {} };
  if (c.twist) top.pins[c.twist] = [...new Set([...top.pins[c.twist] || [], ...c.endings])];
  write(TOP, top);
}
export const unlocked = () => !!read(TOP);
export const pins = () => read(TOP)?.pins || {};
export const waiting = () => { const w = read(WAITING); return w?.v === 1 ? new Career(w.seed, structuredClone(w)) : null; }; // a copy: opening a career takes its night out of what it was given

// All of it, for a file (backup.js), and all of it back again. What you've unlocked is only ever added to. Returns false, with
// nothing changed, if this browser won't keep it.
export const everything = () => ({ career: read(KEY), waiting: read(WAITING), top: read(TOP), met: read(MET) || [] });
export function replaceEverything({ career, waiting, top, met = [] }) {
  const all = [...new Set([...read(MET) || [], ...met])], old = [KEY, WAITING, TOP, MET].map(k => { try { return localStorage.getItem(k); } catch { return null; } }), pins = { ...read(TOP)?.pins }; for (const [k, v] of Object.entries(top?.pins || {})) pins[k] = [...new Set([...pins[k] || [], ...v])];
  const put = (k, text) => text === null ? localStorage.removeItem(k) : localStorage.setItem(k, text);
  try { put(KEY, JSON.stringify(career)); put(WAITING, waiting && JSON.stringify(waiting)); put(TOP, top || read(TOP) ? JSON.stringify({ pins }) : null); put(MET, all.length ? JSON.stringify(all) : null); return moved = true; }
  catch { try { [KEY, WAITING, TOP, MET].forEach((k, i) => put(k, old[i])); } catch { /* it couldn't be written to in the first place */ } return false; }
}

// Puts everything on one career's shelf onto another's.
export function sameShelf(from, to) {
  to.kept = [...new Set([...to.kept, ...from.kept, ...from.beaten])];
  const seen = new Set(), all = [...to.hands, ...from.hands].filter(h => { const k = JSON.stringify(h); return !seen.has(k) && seen.add(k); });
  to.hands = all.sort((a, b) => score(b.cards) - score(a.cards)).slice(0, KEEP);
}
// Go back to the one that's waiting. The one you leave is written down first, so nothing can be lost in between.
export function swap(c) { const next = waiting(); if (!next) return c; sameShelf(c, next); write(WAITING, c.save()); store(next); return next; }
// Start a harder career. An ordinary one waits; an earlier harder one is replaced.
export function startHarder(c, twist, who, seed) {
  const other = waiting(), next = new Career(seed, null, who, twist);
  if (other) sameShelf(other, next); sameShelf(c, next);
  if (!c.twist) write(WAITING, c.save()); store(next); return next;
}

// ---------- the pages ----------
const the = s => s.replace(/^The/, 'the'), seed = () => Math.floor(Math.random() * 2 ** 31);

async function whoSits(intro, { dialog, dollars, met }, bare, bank) {
  const ids = Object.keys(STARTERS), open = ids.filter(k => !STARTERS[k].meet || met.includes(k)), hidden = ids.length - open.length;
  return dialog(`<div class="in"><h2>Who sits down?</h2><p>${intro}</p>
    ${open.map(k => `<button class="who" value="${k}"><canvas id="w-${k}"></canvas><span>${STARTERS[k].name}<small>${bank && STARTERS[k].skint || !EXTRAS.on && STARTERS[k].cash || bare && STARTERS[k].bare || STARTERS[k].does} ${dollars(bank ?? STARTERS[k].bank)} to start.</small></span></button>`).join('')}
    ${hidden ? `<button class="who" disabled>${hidden > 1 ? `${hidden} people` : 'Someone'} you haven’t met<small>You’ll run into them during a career.</small></button>` : ''}
    <button class="plain" value="">Keep playing this one</button></div>`, open.map(k => [`#w-${k}`, STARTERS[k].drawn, '']));
}
// One wrong tap shouldn't cost a long career.
const sure = async (c, whose, go, { dialog, dollars }) => !c.nights || await dialog(`<div class="in"><h2>Leave ${whose} career?</h2><p>It’s on night ${c.nights + !c.night} with ${dollars(c.bank)}. Once ${go} sits down, it’s gone for good.</p><button class="go" value="yes">Start over</button><button class="plain" value="">Keep it</button></div>`) === 'yes';

// Starts over with an ordinary career. Returns the new one, or the same one if you changed your mind.
async function startOver(c, page) {
  const who = await whoSits('This starts over. Your money, notes and trophies go, and everyone’s habits are shuffled again.', page);
  if (!who || !await sure(c, 'this', the(STARTERS[who].name), page)) return c;
  const next = new Career(seed(), null, who); store(next); return next;
}
async function goHarder(c, page) {
  const done = pins(), twist = await page.dialog(`<div class="in"><h2>Make it harder</h2><p>Start again from nothing, with one thing different for the whole career. ${c.twist ? 'Your ordinary career still waits for you.' : 'The one you’re in waits for you, just as it is.'} Your trophies and best hands come along.</p>
    ${Object.entries(TWISTS).map(([k, t]) => `<button class="room" value="${k}">${t.name}<span>${done[k] ? 'Done ✓' : ''}</span><small>${t.does}</small></button>`).join('')}
    <button class="plain" value="">Keep playing this one</button></div>`); if (!twist) return c;
  const who = await whoSits(`<b>${TWISTS[twist].name}.</b> ${TWISTS[twist].play}`, page, TWISTS[twist].bare, TWISTS[twist].bank); if (!who) return c;
  const old = c.twist ? c : waiting(); if (old && !await sure(old, c.twist ? 'this' : 'your other harder', the(STARTERS[who].name), page)) return c;
  return startHarder(c, twist, who, seed());
}
// The button in the lobby. `harder` goes straight to picking a twist. Returns the career to play.
export async function careers(c, page, harder) {
  if (harder) return goHarder(c, page); if (!unlocked()) return startOver(c, page);
  const w = waiting(), pick = await page.dialog(`<div class="in"><h2>Your careers</h2><p>You’re ${the(c.self.name)}, on night ${c.nights + !c.night}${c.twist ? ` of a harder career: <b>${c.hard.name}</b>` : ''}.</p>
    ${w ? `<button class="room" value="back">${w.twist ? 'Your harder career' : 'Your ordinary career'}<span>${page.dollars(w.bank)}</span><small>${w.self.name}, night ${w.nights + !w.night}${w.twist ? `. ${w.hard.name}` : ''}. It’s been waiting, just as you left it.</small></button>` : ''}
    <button class="room" value="harder">Start a harder career<small>${c.twist ? 'A new twist, in place of this one. Your ordinary career still waits.' : `This career waits for you, just as it is.${w ? ' Your other harder one is replaced.' : ''}`}</small></button>
    ${c.twist ? '' : '<button class="room" value="over">Start over<small>An ordinary career again, in place of this one.</small></button>'}
    <button class="plain" value="">Keep playing this one</button></div>`);
  return pick === 'back' ? swap(c) : pick === 'harder' ? goHarder(c, page) : pick === 'over' ? startOver(c, page) : c;
}
