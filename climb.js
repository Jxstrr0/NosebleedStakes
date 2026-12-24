// The climb: the career is plain cash games, room by room (Kelbo, 24 December 2026). No drawing.
//
// Real no-limit hold'em: a small blind and a big blind, no ante, no cap, and everyone sits down with 100 big blinds.
// Your bankroll and the people you've beaten are the story. Beat somebody by sending them home: they get up once
// they're down to a quarter of what they brought, and it counts if it was you who won that pot.
//
// What used to go on around the poker is switched off, not deleted: scenes between nights, nightly goals, edges and
// cheating, reputation and special nights. ?extras on the end of the address turns it all back on, with the old capped
// betting, and so do the tests that look after it.
export const EXTRAS = { on: typeof location !== 'undefined' && new URLSearchParams(location.search).has('extras') };

// In chips. Every room uses the same chips, and each one is worth more as you go up: $1 and $2 at the staff game, $25 and $50 at the top.
export const BLINDS = { small: 1, big: 2, ante: 0, limit: 1e9 }, STACK = 200, HOME = 50; // HOME: at this many chips or fewer, they call it a night
export const stakes = (room, k = 1) => [BLINDS.small, BLINDS.big].map(b => `$${b * k * room.buyIn / STACK}`).join('/');

// How well people play in each room. Below zero they lean harder into their own mistakes, above it they make fewer (nolimit.js).
export const LEVEL = { staff: -1.1, floor: -.9, limit: -.65, nosebleeds: -.2 };

// Any table, as a cash game in that room. The last bus (twists.js) plays for double.
export function cashGame(t, room) {
  const k = t.hands ? 2 : 1;
  return { ...t, deep: true, brings: STACK, leaves: HOME + 1, stakes: { ...BLINDS, small: BLINDS.small * k, big: BLINDS.big * k }, mood: { ...t.mood, loose: Math.max(0, t.mood.loose ?? 0) + .03, respect: (t.mood.respect ?? 0) / 2, level: LEVEL[room.id] ?? 0 }, ...room.id === 'nosebleeds' && { name: 'The top table', boss: 'ambrose', quits: Math.round(STACK * 2 / 3), about: 'The hardest game in the building, against the three best players in it. Ambrose gets up once he’s lost a third of what he brought. Be the one who does it and the place is yours.' } };
}

// Whose table it is. Beat them and you've beaten the table.
export const ownerOf = t => t.boss || t.stays?.at(-1);

// The last scene, told with your own climb.
export function ending(c) {
  const n = c.beat.length, broke = c.broke ? ` Broke ${c.broke === 1 ? 'once' : `${c.broke} times`}.` : '';
  return { title: 'It’s your place now', beats: [
    { text: 'Ambrose looks at what he has left, and slides it across to you.', look: 'lose' },
    { text: `“${c.nights} night${c.nights === 1 ? '' : 's'},” he says. “It took me eleven years.”`, look: 'away', dawn: .5 },
    { text: `${n} ${n === 1 ? 'person' : 'people'} beaten on the way up.${broke} <b>He leaves the keys on the felt, and you let the morning in.</b>`, dawn: 1, empty: true }],
    after: 'You own the place, and everyone who works here watched you earn it.' };
}
