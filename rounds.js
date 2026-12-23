// Your rounds: the short scenes between one night and the next. You come across somebody, and you help them, use them or
// keep walking. What you choose is paid back at a table, and it counts toward your reputation. No drawing: game.js shows them.
//
// Three promises, all tested:
//   1. A clue is true for this career. It comes from the career itself (their tells, what they've noticed about you).
//   2. Nobody ever tells you what cards anyone holds.
//   3. The last choice is always to keep walking. It's free, changes nothing, and closes the scene in one tap.
import { PEOPLE, newMemory } from './players.js';
import { VOICES } from './looks.js';
import { habit } from './finals.js';

// What a scene can do to somebody for one night, the next time you sit with them. You're told before the first card.
//   play   what's different about how they play       clear   how often their true look shows
//   you    only while they're answering your bet
const more = who => ({ joins: PEOPLE[who].joins - .1, bluffs: (m, v, again) => Math.min(.75, PEOPLE[who].bluffs(m, v, again) + .2) });
export const TURNS = {
  trusts: { you: true, play: who => ({ nerve: m => PEOPLE[who].nerve(m) - .12 }), says: (name, v) => `When you bet, ${v.they}’ll believe you, and let go more easily.` },
  doubts: { you: true, play: who => ({ nerve: m => PEOPLE[who].nerve(m) + .12 }), says: (name, v) => `${cap(v.they)} won’t believe a bet you make. Bet your good hands, and don’t bluff ${v.them}.` },
  rattled: { play: more, says: (name, v) => `${cap(v.they)}’ll play more hands than usual, and bet with nothing more often.` },
  open: { clear: .97, says: (name, v) => `${cap(v.they)} isn’t hiding anything from you. Nearly every look you see will be a true one.` },
};
const cap = s => s[0].toUpperCase() + s.slice(1);

// Where you were when it happened. The scenes are the same for everyone; how you came to be there isn't.
const PLACES = {
  step: { cleaner: 'You’re taking the bins out.', dealer: 'You still leave by the staff door.', priest: 'You came out for some air.', legend: 'You leave by the back. Old habit.' },
  lounge: { cleaner: 'You’re emptying ashtrays in the lounge.', dealer: 'You stop in the lounge to rest your knees.', priest: 'You’re finishing your ginger ale in the lounge.', legend: 'You take a table in the lounge, facing the door.' },
  booth: { cleaner: 'You’re wiping down the corner booth.', dealer: 'You always have a tea in the corner booth.', priest: 'You sit down in the corner booth to do your crossword.', legend: 'The corner booth used to have your name on it.' },
  kitchen: { cleaner: 'You’re mopping the kitchen.', dealer: 'The kitchen still feeds you for free.', priest: 'You’re picking up soup for the parish hall.', legend: 'You cut through the kitchen. No cameras.' },
  coats: { cleaner: 'You’re sweeping around the coat check.', dealer: 'You’re waiting for your coat.', priest: 'You’re waiting for your coat.', legend: 'You’re waiting for your coat. It’s a very good coat.' },
  lot: { cleaner: 'You’re salting the parking lot. It’s minus thirty.', dealer: 'You’re scraping your windshield. It’s minus thirty.', priest: 'You’re scraping your windshield. It’s minus thirty.', legend: 'Your car is warming up. It’s minus thirty.' },
  monitors: { cleaner: 'You’re doing the floor in the security room.', dealer: 'You look in on the security room. You know everyone.', priest: 'You took a wrong turn, into the security room.', legend: 'The security room door is open. It never used to be.' },
};

// The scenes. They come up in this order, but only with somebody who's at a table you could sit at next.
//   who, look   whose face you see, and what it's doing       place   where, from PLACES
//   text        what you find (or a function of the career)   note    a scrap of handwriting, if there is one. Keep it short
//   when        anything else that has to be true
// Each choice:
//   say     the button                     then   what happens, in a line or two. Left out, the scene just closes
//   cost    what it costs you, or pays you if it's below zero, in small bets (see `price`)
//   rep     what it does to your reputation             trust  what it does to how they feel about you
//   turn    what it does to them for one night (TURNS)  recall how it's brought up when you next sit down
//   gives   something else it does. Returns more words, if there's something to tell
export const SCENES = [
  { id: 'cab', who: 'terry', look: 'worry', place: 'step', title: 'Terry on the back step',
    text: 'Terry’s sitting in the snow with one shoe on. He lost his cab money, and he won’t say how much else.',
    choices: [
      { say: 'Put him in a cab', cost: 1, rep: 1, trust: 1, turn: 'trusts', recall: 'Terry remembers the cab.', then: '“You’re a good one,” he tells the driver. The driver is not you.' },
      { say: 'Buy him one more, and let him talk', cost: 1, rep: -4, trust: -1, gives: c => tell(c, 'terry'), then: 'He does his whole face for you, one look at a time, and explains each one. He won’t remember. The bartender will.' },
      { say: 'Keep walking' }] },
  { id: 'ashtray', who: 'dominic', look: 'away', place: 'lounge', title: 'Something in the ashtray', note: 'Friday, Dom. All of it.',
    text: 'There’s a note in the last one, half burnt and not signed. Dominic’s two tables over, telling somebody about his boat.',
    choices: [
      { say: 'Slip it back to him', rep: 1, trust: 1, turn: 'open', recall: 'Dominic knows what you know.', then: 'He folds it very small. “There’s no boat,” he says. You tell him you’d heard it was a nice one.' },
      { say: 'Leave it on the bar, face up', cost: -2, rep: -4, trust: -2, turn: 'rattled', recall: 'Everyone has asked Dominic about Friday.', then: 'The bartender slides you something for the laugh. By midnight the whole kitchen is asking about the boat.' },
      { say: 'Empty the ashtray' }] },
  { id: 'notebook', who: 'renata', look: 'still', place: 'booth', title: 'Renata’s notebook',
    text: 'Renata’s left her notebook on the seat. There’s a page for everyone she plays with, and one of them is yours. She’s on her way back for it.',
    choices: [
      { say: 'Hand it to her, shut', rep: 1, trust: 1, turn: 'trusts', recall: 'Renata got her notebook back.', then: 'She checks that a hair is still between the pages. It is. “Hm,” she says. From her, that’s a hug.' },
      { say: 'Fix your page', rep: -4, trust: -1, gives: c => { Object.assign(c.you.renata, newMemory(), { heat: .1, honest: .9 }); return 'Now it says you only bet when you have it. <b>She’ll play you that way until you show her different.</b>'; }, then: 'You have a pencil and about a minute.' },
      { say: 'Read your page, and put it back', gives: c => `<span class="scrap">${PAGE[habit(c.you.renata)]}</span>That’s what she thinks of you so far.`, then: '' },
      { say: 'Leave it there' }] },
  { id: 'plates', who: 'marcel', look: 'worry', place: 'kitchen', title: 'A bin full of plates',
    text: 'The plates in the bin were whole an hour ago. Then Marcel lost a big pot, and went back to work. The floor manager’s on her way down to count.',
    choices: [
      { say: 'Say you dropped them', cost: 1, rep: 1, trust: 1, turn: 'trusts', recall: 'Marcel owes you for the plates.', then: '“All of them?” she says. “I was carrying a lot,” you say. Marcel makes you an omelette and doesn’t speak.' },
      { say: 'Let her find them', cost: -1, rep: -4, trust: -1, turn: 'rattled', recall: 'Marcel is still paying for those plates.', then: 'She gives you a little something for pointing at the bin. You can hear him from the parking lot.' },
      { say: 'Mind your own business' }] },
  { id: 'coat', who: 'dot', look: 'up', place: 'coats', title: 'The coat nobody came for',
    text: 'One coat has hung there since spring. Dot’s just found money in the lining, and she’s looking at you as if you’d know what to do.',
    choices: [
      { say: 'Sew it back in for him', rep: 1, trust: 1, gives: c => gossip(c, 'dot'), then: '“That’s what I thought too, dear.” She threads the needle, and she talks while she sews.' },
      { say: 'Tell her you know the man', cost: -3, rep: -4, trust: -1, turn: 'doubts', recall: 'Dot has been thinking about that coat.', then: 'You say you’ll see that he gets it. She hands it over, and watches you all the way to the door.' },
      { say: 'Tell her it’s up to her' }] },
  { id: 'truck', who: 'lorne', look: 'chips', place: 'lot', title: 'Lorne’s truck won’t start',
    text: 'Lorne’s truck only clicks. Tanner’s parked beside him with the heater on, enjoying it. There are cables on the wall inside.',
    choices: [
      { say: 'Go and get the cables', rep: 1, trust: 1, turn: 'open', recall: 'Lorne’s truck started.', then: 'It catches on the third try. “Well,” says Lorne. “I owe you one.” For Lorne, that’s a speech.' },
      { say: 'Rent him the cables', cost: -2, rep: -4, trust: -1, turn: 'doubts', recall: 'Lorne paid you for those cables.', then: 'He pays, and he doesn’t argue. Tanner’s stopped laughing. “That’s cold, bud,” he says, and he doesn’t mean the weather.' },
      { say: 'Go back in where it’s warm' }] },
  { id: 'monitors', place: 'monitors', title: 'The night guard’s asleep', when: c => c.edges.some(e => e === 'marked' || e === 'breaker'),
    text: 'Eleven screens and one man snoring. One of the cameras is pointed right at your chair.',
    choices: [
      { say: 'Bring him a coffee', cost: 1, rep: 2, gives: c => { const was = Object.values(c.caught).some(Boolean); c.caught = {}; return was ? '<b>He’ll forget what they caught you at.</b> Another catch counts as your first.' : ''; }, then: '“I was resting my eyes,” he says. You say everyone does.' },
      { say: 'Turn that camera to the wall', rep: -4, gives: c => { c.rounds.unseen = 1; return '<b>The next night you play, your first crooked move goes unseen.</b>'; }, then: 'Nobody watches the wall. That’s the trouble with it.' },
      { say: 'Shut the door quietly' }] },
];

// What Renata wrote about you: the same habits Ambrose notices, in her words.
const PAGE = { folds: 'Lets go too easily.', wild: 'Bets with anything.', honest: 'Only bets when it’s real.', quiet: 'Hardly ever bets.', '': 'Can’t tell yet.' };

// A true look goes in your notes for good. The words come from this career's own tells. `known` says when they do it.
const WHEN = { bluff: 'when bluffing', strong: 'when holding something', weak: 'when ready to give up' };
function tell(c, who) {
  const left = ['bluff', 'strong', 'weak'].find(k => !c.tips[who]?.includes(k)); if (!left) return 'You knew all of it already.';
  (c.tips[who] ??= [PEOPLE[who].tip ?? 'bluff']).includes(left) || c.tips[who].push(left);
  return { who, kind: left, text: `<b>${PEOPLE[who].name} does this ${WHEN[left]}.</b> It’s in your notes for good.` };
}
// Somebody tells you about somebody else: whoever you've met and know least about.
function gossip(c, from) {
  const met = Object.keys(PEOPLE).filter(w => w !== from && c.tips[w]?.length < 3).sort((a, b) => c.tips[a].length - c.tips[b].length);
  return met.length ? tell(c, met[0]) : '';
}

// ---------- when a scene turns up ----------

export const newRounds = () => ({ seen: {}, trust: {}, due: {}, rep: 0, last: 0, unseen: 0 }); // seen: scene id to the choice made. due: who owes you a different night, and why
export const EVERY = 2; // nights between scenes, at least

// A small bet is a tenth of a buy-in, and never more than $100: this is pocket money, not a way up.
export const price = (c, choice) => (choice.cost || 0) * Math.min(100, (c.sittable.at(-1)?.buyIn ?? 200) / 10);
export const place = (c, scene) => PLACES[scene.place][c.who] ?? PLACES[scene.place].cleaner;
// You can always do it, unless paying for it would leave you without a seat anywhere.
export const afford = (c, choice) => price(c, choice) <= 0 || c.bank - price(c, choice) >= 200;

// The scene waiting tonight, or null. The same one every time you ask, until you've been through it.
export function nextScene(c) {
  const r = c.rounds; if (!c.nights || !c.taught || r.last && c.nights - r.last < EVERY) return null;
  const here = new Set(c.sittable.filter(room => room.id !== 'nosebleeds').flatMap(room => c.peopleFor(room)));
  return SCENES.find(s => !(s.id in r.seen) && (!s.who || here.has(s.who) && c.tips[s.who] && !r.due[s.who]) && (!s.when || s.when(c))) || null;
}

// You chose. Changes the career and returns { text, clue } for the screen: lines to read, and a look you learned, { who, kind, text }.
// No text and no clue means nothing more to say.
export function choose(c, scene, i) {
  const r = c.rounds, pick = scene.choices[i]; if (!afford(c, pick)) throw new Error(`can't pay for ${scene.id}`);
  r.seen[scene.id] = i; r.last = c.nights; r.rep += pick.rep || 0;
  if (pick.cost) c.lucky(-price(c, pick)); // like the side games, it isn't poker money, so it never opens a room
  if (scene.who) { if (pick.trust) r.trust[scene.who] = (r.trust[scene.who] || 0) + pick.trust; if (pick.turn) r.due[scene.who] = [pick.turn, scene.id, i]; }
  const more = pick.gives?.(c) || '', clue = more.kind ? more : null;
  const next = pick.turn ? `<b>Next time you sit with ${PEOPLE[scene.who].name}: ${TURNS[pick.turn].says(PEOPLE[scene.who].name, VOICES[scene.who]).replace(/^./, x => x.toLowerCase())}</b>` : '';
  return { clue, text: [pick.then, clue ? '' : more, next].filter(Boolean) };
}

// ---------- at the table ----------

// Sitting down: whoever's at the table and owes you a different night. Used up once they've sat with you. Somebody here for
// revenge has made their own plans, so theirs waits.
export function turnsFor(c, table) {
  const out = {}; for (const who of table.people) if (c.rounds.due[who] && who !== table.rival) { out[who] = c.rounds.due[who]; delete c.rounds.due[who]; }
  return out;
}
// The words for it: what they remember, and what it does.
export const turnWords = (who, [turn, id, i]) => [SCENES.find(s => s.id === id)?.choices[i]?.recall || '', TURNS[turn].says(PEOPLE[who].name, VOICES[who])];
// What's different about somebody right now. `yours`: they're answering a bet you made.
export function turnNow(table, who, yours) { const t = TURNS[table.turns?.[who]?.[0]]; return t && (!t.you || yours) ? { ...t.play?.(who), ...t.clear && { clear: t.clear, fakes: 0 } } : null; }
export const trustWords = (c, who) => { const t = c.rounds?.trust[who] || 0, v = VOICES[who]; return t > 0 ? `${cap(v.they)} trusts you.` : t < 0 ? `${cap(v.they)} doesn’t trust you.` : ''; };
