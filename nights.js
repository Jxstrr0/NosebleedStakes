// Special nights: now and then, one room plays by its own rules for one night. No drawing.
//
// The lobby says so before you sit, and there's always an ordinary room or a shift instead. Never while you're
// learning, never at a final table. A rival waits for an ordinary night, and there's no small goal: the night is enough.
//
// A night's rules are a changed copy of the table, like withRival in rivals.js. Crowd only reads the table it's given:
//   stakes   other blinds, ante or limit                     mine, brings   the chips you sit down with, and theirs
//   levels   blinds that go up every few hands               leaves         when someone calls it a night
//   prizes   you play for places, not for the chips          raid           the police are on their way
//   hands    0 if it ends in its own time, whatever else would end it sooner (twists.js)
//   dark     you only see the face your flashlight is on      unseen         crooked moves the cameras miss
//   purse    what one person brings, by name                  people, about  who's here, and the table's own words
import { randomFrom } from './rules.js';
import { takeChair } from './rivals.js';

export const RARE = { from: 4, rest: 4, chance: .3 }; // none in your first few nights, a few quiet nights after each one, and then how likely one is

// lobby   what the room's line says      title, about   the card before the first hand      rooms   where it can happen
export const NIGHTS = {
  raid: { rooms: ['staff', 'floor', 'limit'], lobby: 'Word is, the police are coming', title: 'The police are coming',
    about: 'Nobody knows when, so everyone’s in a hurry: the ante is three times the usual, and they’re playing fast and loose. When they walk in, <b>they take all the money on the table</b>. First you’ll hear a siren. Later you’ll see blue lights. After the lights, one more hand is safe, and every hand past that is a gamble. Get up in time.',
    rules: t => ({ mood: { ...t.mood, loose: (t.mood.loose || 0) + .08, bluffs: (t.mood.bluffs ?? 1) * 1.25 }, stakes: { small: 2, big: 4, ante: 3, limit: 80 }, raid: true, hands: 0 }) },
  tournament: { rooms: ['staff', 'floor', 'limit'], lobby: 'Tournament tonight', title: 'Tournament night',
    about: 'Everyone paid the same and has the same chips. The chips aren’t money tonight: you’re playing for places. The blinds go up every six hands, so waiting for good cards costs more and more. Nobody goes home until they’re out of chips.',
    rules: () => ({ brings: 200, leaves: 1, levels: LEVELS, prizes: [560, 240], hands: 0 }) },
  blackout: { rooms: ['staff', 'floor', 'limit'], lobby: 'The power’s out. They’re playing anyway', title: 'Blackout',
    about: 'You brought your flashlight. <b>You can only see the face it’s shining on,</b> and up close it hides less than usual. The bets you can always see. Tap a face to move the light, once a hand. Everyone else is in the dark, so they bluff more. The cameras are out too: nobody will see your first three crooked moves.',
    rules: t => ({ mood: { ...t.mood, bluffs: (t.mood.bluffs ?? 1) * 1.5 }, dark: true, unseen: 3 }) },
  roller: { rooms: ['floor', 'limit'], lobby: 'A high roller’s in town', title: 'A high roller’s in town',
    about: 'Cal is in from Calgary with more than twice the usual chips, and wants to see every one of them move. <b>For him, the blinds and the most you can bet are doubled, and the ante is four times the usual.</b> You’ve got what you always bring, so it goes half as far.',
    rules: t => ({ people: takeChair(t, 'cal'), purse: { cal: 300 }, stakes: { small: 4, big: 8, ante: 4, limit: 160 }, about: 'Everyone’s here for his money, and so are you. It costs too much to sit and wait, so get into hands with him, and bet big when you’ve got something.' }) },
};
// Blinds that go up. The most anyone can put in one hand is still 20 big blinds.
export const LEVELS = { every: 6, bigs: [4, 6, 8, 12, 16, 24, 32, 48] };
export const stakesAt = ({ every, bigs }, hand) => { const big = bigs[Math.min(bigs.length - 1, Math.floor(Math.max(0, hand - 1) / every))]; return { small: big / 2, big, ante: Math.round(big / 4), limit: big * 20 }; };

export const withNight = (table, kind) => ({ ...table, ...NIGHTS[kind].rules(table), night: kind });

// When the police come, in hands: a siren, then lights, then the door. Nobody at the table knows, and you only ever
// hear about each one once it's happened.
export function planRaid(random) { const roll = n => Math.floor(random() * n), siren = 9 + roll(6), lights = siren + 4 + roll(4); return { siren, lights, door: lights + 2 + roll(4) }; }

// What's special in the building tonight: { kind, room } or null. Worked out from the career's seed and the night, so
// looking in the lobby again never changes it. `special` in the save: last is the night you last sat at one, seen counts
// each kind, and next is one that's been booked (career.book), which comes as soon as it can and waits for you.
export function nightFor(c, rooms) {
  const s = c.special, booked = NIGHTS[s.next] ? s.next : '';
  if (!c.taught || !booked && (c.nights < RARE.from || s.last && c.nights - s.last < RARE.rest)) return null;
  const random = randomFrom(c.seed + c.nights * 15485863 + 7); if (random() >= RARE.chance && !booked) return null;
  const open = rooms.filter(r => !c.shut(r)), where = k => open.filter(r => NIGHTS[k].rooms.includes(r.id)), pick = list => list[Math.floor(random() * list.length)];
  // The kinds you've seen least come first, so it takes a while to see the same one twice.
  const kinds = (booked ? [booked] : Object.keys(NIGHTS)).filter(k => where(k).length); if (!kinds.length) return null;
  const least = Math.min(...kinds.map(k => s.seen[k] || 0)), kind = pick(kinds.filter(k => (s.seen[k] || 0) === least));
  return { kind, room: pick(where(kind).slice(-2)).id }; // one of the two best rooms you can sit in
}
