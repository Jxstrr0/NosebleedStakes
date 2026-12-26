// Picking a night up where it stopped. A phone can close the game at any moment, so the career is saved after every single
// move, with the whole table inside it. No drawing: game.js puts it back on screen (sitBack).
//
// Closing the game must never pay. So:
//   - Everything that has happened stays happened: moves, cards, chips, looks, edges used, how closely you're watched.
//   - What hasn't happened yet is already decided. The random numbers carry on from the same place, so the next card, the
//     next player's move and the camera are what they would have been.
//   - Nothing you'd already seen is shown a second time. (Seeing a look again is an edge.)
// Anything new that's worked out at the table belongs on the Crowd or the Career, never only in game.js, and comes back
// by itself as long as it's plain data. If a new version can't read a saved night, you go home with your chips.
import { choices, randomFrom } from './rules.js';
import { PEOPLE } from './players.js';
import { Crowd } from './crowd.js';

const V = 1; // raise it when an older saved night can't be played on
export const TRIES = 3; // times in a row a night may stop the game before you can do anything. After that it's let go

// What people make of you, their looks and your notes are the career's own, and saved there.
export function packNight(c) { const { random, you, tells, notes, ...night } = c.night; return { v: V, table: c.table, night, next: random.at(), career: c.random.at() }; }

function build(c, s) {
  const { table } = s.night, each = from => table.people.map(w => from[w]);
  const n = Object.assign(new Crowd(0, table, { tells: each(c.tells), notes: each(c.notes), you: each(c.you) }), structuredClone(s.night)); n.random = randomFrom(s.next);
  if (table.boss && n.end === 'won' && !n.beaten) n.end = 'left'; // saved before 0.9.1.0, when clearing the table counted even if somebody else sent the boss home
  return n;
}
const chips = list => list.length === 4 && list.every(x => Number.isInteger(x) && x >= 0);
const fine = (ok, what) => { if (!ok) throw new Error(`saved night: ${what}`); };

// The night in a career's save, ready to play, or null if this version of the game can't play it.
export function unpackNight(c) {
  const s = c.sitting.night; if (s?.v !== V || c.sitting.tries >= TRIES) return null;
  try {
    const { table, stacks, g, before, dealer } = s.night; fine([0, 1, 2, 3].includes(dealer), 'the dealer'); // or passing the deal on would never end
    fine(table.people.length === 3 && table.people.every(w => PEOPLE[w] && c.tells[w] && c.tips[w]), 'people'); fine(chips(stacks) && stacks.some(Boolean), 'chips'); fine(Number.isInteger(s.next) && Number.isInteger(s.career), 'chance');
    if (g) { fine(chips(g.stacks) && chips(g.put) && chips(before) && [0, 1, 2, 3].includes(g.street), 'the hand'); fine(new Set(g.deck).size === 52 && g.deck.every(x => x >= 0 && x < 52), 'the deck'); }
    // Play a copy to the end of the hand and deal the next one. If that works, so will the real thing.
    const copy = build(structuredClone({ tells: c.tells, notes: c.notes, you: c.you }), s); let moves = 0;
    if (g && !copy.end) while (!copy.g.over) { fine(moves++ < 200, 'it never ends'); if (copy.g.turn) copy.theirs(); else copy.yours({ type: choices(copy.g).check ? 'check' : 'fold' }); }
    if (!copy.end) copy.startHand();
    return build(c, s);
  } catch (e) { console.warn(e); return null; }
}
