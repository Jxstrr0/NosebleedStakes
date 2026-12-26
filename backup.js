// Your careers in a file: saved from the saves page, and loaded there again on this phone or another one. It's also how a
// career moves from Safari to the home screen version, because an iPhone keeps their storage apart.
//
// The file holds what careers.js keeps: the career you're playing (with the night you're in the middle of), the one waiting, and what
// you've unlocked. Not your settings, and not the daily table, which is one try. A file from outside is never trusted:
// it's read, checked and tried out first, and nothing on the phone changes until all of that has worked.
import { Career, ROOMS, EDGES } from './career.js';
import { STARTERS } from './starters.js';
import { TWISTS } from './twists.js';
import { everything, replaceEverything } from './careers.js';
import { begun, whichCareer } from './title.js';

const GAME = 'nosebleed-stakes', V = 1, MOST = 5e6; // V: raise it only if an older game couldn't read the file. MOST: letters in a file. A real one is far smaller
const dollars = n => '$' + Math.round(n).toLocaleString('en-CA');
const kindOf = x => x === null ? 'null' : Array.isArray(x) ? 'list' : typeof x;
const fine = (ok, what) => { if (!ok) throw new Error(what); };

export const pack = ({ career, waiting, top, met }, now = new Date()) => JSON.stringify({ game: GAME, v: V, saved: now.toISOString(), career, waiting, top, met });

// Some of what's saved ends up written on a page, so nothing in it may look like part of one. (A special night's own words have <b> in them.)
function plain(x, deep = 0) {
  fine(deep < 20, 'too deep'); if (typeof x === 'string') return fine(!/[<"]/.test(x.replace(/<\/?b>/g, '')), 'odd words');
  if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) { fine(!/[<"]/.test(k) && k !== '__proto__', 'odd names'); plain(v, deep + 1); }
}
// One career out of a file: every field the kind of thing it should be, and it has to open, save and find you a table.
function checked(save) {
  fine(kindOf(save) === 'object' && save.v === 1, 'not a career'); fine(Object.hasOwn(STARTERS, save.who ?? 'cleaner') && (!save.twist || Object.hasOwn(TWISTS, save.twist)), 'who');
  const usual = new Career(1).save(); for (const [k, v] of Object.entries(usual)) if (k in save && v !== null) fine(kindOf(save[k]) === kindOf(v), k);
  for (const k of ['seed', 'nights', 'bank', 'best']) fine(Number.isFinite(save[k]) && save[k] >= 0, k); fine(save.edges.every(e => EDGES[e]), 'edges');
  fine((save.hands || []).every(h => h?.cards?.length === 5 && h.cards.every(c => Number.isInteger(c) && c >= 0 && c < 52)), 'hands');
  if (save.sitting) fine(ROOMS.some(r => r.id === save.sitting.room) && Number.isFinite(save.sitting.chips) && save.sitting.chips >= 0, 'the night');
  const c = new Career(save.seed, structuredClone(save)); c.save(); fine(Number.isFinite(c.bank), 'the bank'); whichCareer(c, dollars); for (const r of ROOMS) { c.shut(r); c.peopleFor(r); }
  return save;
}
// Returns { career, waiting, top, met }, or { problem } with something to tell you.
export function unpack(text) {
  const no = 'That isn’t a career from Nosebleed Stakes, or part of it is missing. Nothing has changed.';
  try {
    fine(text.length < MOST, 'too big'); const f = JSON.parse(text); fine(f?.game === GAME, 'another file');
    if (f.v > V) return { problem: 'That file is from a newer version of the game. Close the game, open it again and try once more.' };
    plain(f); const { pins = {} } = f.top || {}; fine(kindOf(pins) === 'object' && Object.values(pins).every(Array.isArray), 'pins');
    const met = Array.isArray(f.met) ? f.met.filter(k => Object.hasOwn(STARTERS, k)) : []; // files from before don't have it
    return { career: checked(f.career), waiting: f.waiting ? checked(f.waiting) : null, top: f.top ? { pins } : null, met };
  } catch (e) { console.warn(`career file: ${e.message}`); return { problem: no }; }
}

// ---------- on the saves page (saves.js) ----------
const who = save => whichCareer(new Career(save.seed, structuredClone(save)), dollars);
export const mine = () => { const e = everything(); return e.career && begun(new Career(e.career.seed, structuredClone(e.career)), !!e.waiting || !!e.top) ? e : null; }; // null: nothing here worth keeping yet

// A phone hands the file to its share sheet, where "Save to Files" is: a home screen game on an iPhone can't always download. Computers download.
// Phones differ on what they'll share, so if a .json isn't allowed it goes as .txt, and if neither is, it's downloaded. Loading takes any of them.
async function hand(text, name) {
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare) for (const [end, type] of [['json', 'application/json'], ['txt', 'text/plain']]) {
    const files = [new File([text], `${name}.${end}`, { type })]; if (!navigator.canShare({ files })) continue;
    try { await navigator.share({ files }); return 'Done. If you saved it to Files, it’s there whenever you need it.'; } catch (e) { if (e.name === 'AbortError') return ''; break; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = `${name}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return 'Saved. Look in your downloads.';
}

// Puts a career that came from outside in place of what's here, after asking if there's something to lose. `ask` is an empty box for the
// question and `say` writes one line. `then` runs once it's in place.
export function offer(got, ask, say, then = () => {}) {
  ask.hidden = true; if (got.problem) return say(got.problem);
  const go = () => { if (replaceEverything(got)) { then(); location.reload(); } else { ask.hidden = true; say('This browser won’t let the game save here, so nothing has changed. A private window does that.'); } };
  const now = mine(); if (!now) return go();
  const both = e => `${who(e.career)}${e.waiting ? `, and the one waiting: ${who(e.waiting)}` : ''}`;
  ask.innerHTML = `<p><b>What you’re bringing in:</b> ${both(got)}.</p><p><b>On here now:</b> ${both(now)}. It’s replaced for good, so save it to a file first if you want it.</p><button type="button" class="plain" data-yes>Replace what’s here</button><button type="button" class="plain" data-no>Keep what’s here</button>`;
  ask.hidden = false; ask.querySelector('[data-yes]').onclick = go; ask.querySelector('[data-no]').onclick = () => { ask.hidden = true; }; ask.scrollIntoView({ block: 'nearest' });
}

export function backupPart(box) {
  const old = mine();
  box.innerHTML = `<p><b>In a file</b></p><p class="soft">Keep a copy, or move your career to another phone or to the home screen version.</p>
    <div class="two"><button type="button" class="plain" id="file-save" ${old ? '' : 'disabled'}>Save to a file</button><button type="button" class="plain" id="file-load">Load a file</button></div>
    <input type="file" id="file-pick" hidden><div class="ask" id="file-ask" hidden></div><p class="soft" id="file-said" role="status" hidden></p>`; // no `accept`: an iPhone can grey out the very file you want
  const $ = id => box.querySelector(`#${id}`), say = words => { $('file-said').hidden = !words; $('file-said').textContent = words; }, ask = $('file-ask');
  $('file-save').onclick = async () => { const now = mine(); if (now) say(await hand(pack(now), `nosebleed-stakes-night-${now.career.nights + !now.career.sitting}`)); };
  $('file-load').onclick = () => $('file-pick').click();
  $('file-pick').onchange = async () => {
    const [file] = $('file-pick').files; $('file-pick').value = ''; ask.hidden = true; say(''); if (!file) return;
    offer(file.size > MOST ? unpack('') : unpack(await file.text().catch(() => '')), ask, say);
  };
}
