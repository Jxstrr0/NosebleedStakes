// Rivalries: clean someone out and they come back for you, one person at a time. No drawing.
// They take a chair at your next table (unless they already sit there), bring more chips, and play you
// differently whenever you're in the hand. Clean them out again and it's settled. If they clean you out, you're even.
//
// They see no more than before: their own cards and what's in the open. They only watch you more closely, so what
// you do in the open sinks in twice as fast. And you're always told, before the first card, how they've changed.

import { cheap } from './players.js';

export const REVENGE = { brings: 200, deep: 300, rest: 3 }; // what they sit down with (`deep` in a cash game, climb.js), and how many nights before anyone else takes it personally

// changes  what's different about how they play, over what's in PEOPLE (players.js)
// want     what they say when they sit down        plays    what you're told about it
// settled  what they say when you do it again      even     what they say when they get you back
export const GRUDGES = {
  dominic: { changes: { size: 1.8, showsOff: .9 }, want: 'You. Me. The whole night.', plays: 'His bets are even bigger tonight. They mean just as little.', settled: 'Twice. Twice! Who are you?', even: 'Now we can be friends.' },
  renata: { changes: { bluffs: () => .3, trap: .1 }, want: 'I’ve thought about that hand. A lot.', plays: 'She’s counting on you to fold when she bets. Tonight, some of it is nothing.', settled: 'I should have waited.', even: 'There. That’s better.' },
  terry: { changes: { bluffs: (m, v, again) => Math.min(.75, .25 + m.heat * (again ? 1.3 : .95)) }, want: 'I’ve been practising. Being you, I mean.', plays: 'He still copies you, but with more nerve. Whatever you do, he does more of it.', settled: 'You’re a much better you than I am.', even: 'I did you! I did you to you!' },
  ambrose: { changes: { fakes: .55 }, want: 'Sit. I have some new faces to show you.', plays: 'He’s faking more than half of what his face does. A fake is still held too long, and his bets still say what they always did.', settled: 'You saw through all of them. Good.', even: 'You believed me. People do.' },
  dot: { changes: { bluffs: () => .4, strong: [.6, .68] }, want: 'I’ve decided to be sneaky tonight, dear.', plays: 'She’s started bluffing. She still can’t stand to fold.', settled: 'Well, that was more fun than winning.', even: 'Oh! Did I get you? I got you!' },
  marcel: { changes: { size: 1, bluffs: () => .34 }, want: 'You. I’ve been chopping onions about you.', plays: 'He hasn’t cooled off. He’ll bet at you with nothing far more often, and that’s before he loses a pot.', settled: 'Fine. FINE. I’ll make you a sandwich.', even: 'Now I can sleep.' },
  odette: { changes: { size: .7, bluffs: () => .32, trap: .1 }, want: 'I’ve learned to do small. Just for you.', plays: 'No huge bets tonight. She’s betting like everyone else, with a hand or without one.', settled: 'Never again. All or nothing, from now on.', even: 'So that’s what patience is for.' },
  penny: { changes: { trap: 0, bluffs: () => .06, size: .9 }, want: 'I’ve checked the figures. I know what I did wrong.', plays: 'He’s playing it straight. Tonight his bets are real, and a check means he has nothing much.', settled: 'I’ll have to start a new page for you.', even: 'The books balance.' },
  lorne: { changes: { waits: 0, bluffs: () => .15 }, want: 'Figured I’d come back and see about that.', plays: 'He isn’t waiting for the last card tonight. He’ll bet a good hand as soon as he has it.', settled: 'Well. You got her done, fair and square.', even: 'No hard feelings. Good game.' },
  tanner: { changes: { back: .95, size: 1.2 }, want: 'Oh, it’s on, bud. It is so on.', plays: 'When it’s down to you two, he’ll raise a lot more of your bets than usual, often with nothing. His own bets are bigger too. Bet a good hand and let him.', settled: 'Okay, okay. You’re just better, bud.', even: 'Let’s go! Next round’s on me.' },
  konstantin: { changes: { floats: .9, size: 1.2 }, want: 'I don’t mind losing. I do like to know why.', plays: 'When it’s down to you two, he’ll call almost any bet after the flop. Check after that and he may bet big, often with nothing.', settled: 'Now I know why. Thank you.', even: 'There. We never need to mention it.' },
  marek: { changes: { bluffs: () => .45 }, want: 'I’ve moved my flight. My daughter’s delighted.', plays: 'He isn’t waiting for everyone to check tonight. He’ll bet first, and some of it is nothing.', settled: 'All right. You win, and I catch my plane.', even: 'Now I can go home.' },
  ioana: { changes: { bluffs: (m, v) => v.street ? .45 : .03, nerve: () => -.02 }, want: 'My sister says I give up too easily. Let’s see.', plays: 'She isn’t letting go tonight. She’ll keep betting after the flop, with a hand or without one.', settled: 'I’ll tell my sister you were better.', even: 'That one’s for my sister.' },
  marivic: { changes: { bluffs: (m, v, again) => v.street ? again ? .9 : .3 : 0 }, want: 'I traded a shift for this. Sit down.', plays: 'One try isn’t enough tonight. When she bets with nothing, she’ll usually bet again on the next card.', settled: 'Okay. Okay! I’m going home to bed.', even: 'There. Now I’ll sleep.' },
  harpreet: { changes: { size: .9 }, want: 'I went over that hand on paper. Twice.', plays: 'Every bet is about the same size tonight, so the size won’t tell you anything.', settled: 'Back to the drawing board.', even: 'That’s the correction made.' },
  elaine: { changes: { nerve: (m, v) => v.street ? cheap(v) ? -.2 : .2 : -.04 }, want: 'We’re going to go over that hand together.', plays: 'She’s turned it around. After the flop she’ll call a big bet and let go of a small one.', settled: 'No more questions. Well done.', even: 'And that’s the lesson.' },
};

// The words after a night. `v` is their entry in VOICES (looks.js), `looks` says what each kind of look means.
export function rivalNews({ who, how, learned }, name, v, looks) {
  const say = line => `“${line}”`, They = v.they[0].toUpperCase() + v.they.slice(1);
  if (how === 'new') return [`${name} wants revenge`, `You cleaned ${v.them} out, and ${v.they} took it personally. ${They}’ll be at your next table.`];
  if (how === 'still') return [`It isn’t over`, `You and ${name} didn’t settle it. ${They}’ll sit out a night, and then ${v.they}’ll be back.`];
  if (how === 'even') return [`${name} got you back`, `${say(GRUDGES[who].even)} You’re even now.`];
  return [`Settled with ${name}`, `${say(GRUDGES[who].settled)}${learned ? ` Nobody hides much from someone who beat them twice. <b>${name} does this ${looks[learned]}.</b> It’s in your notes for good.` : ` There’s nothing left about ${v.them} that isn’t in your notes.`}`];
}

// Someone turns up: they get the last chair that isn't taken by a person who's always at that table.
export function takeChair(table, who) {
  const people = [...table.people]; if (!people.includes(who)) people[people.findLastIndex(w => !table.stays?.includes(w))] = who; return people;
}
// A table with someone at it who wants you. Everything else about the table stays the same.
export const withRival = (table, who) => ({ ...table, rival: who, people: takeChair(table, who) });

// Nobody holds back from someone who beat them twice: you know one more true look for good. Returns which, or ''.
function settle(c, who) {
  if (!c.settled.includes(who)) c.settled.push(who);
  const learned = ['bluff', 'strong', 'weak'].find(k => !c.tips[who].includes(k)) || ''; if (learned) c.tips[who].push(learned); return learned;
}

// What a night did to a rivalry. Changes the career and returns { who, how, learned } for the screen, or null.
//   new      you cleaned someone out, and they took it personally       settled  you did it again
//   even     they cleaned you out                                       still    neither, so they'll be back
export function afterNight(c, n, end) {
  const who = n.table.rival, seat = n.people.indexOf(who);
  if (n.table.grudges) { // everyone's after you (twists.js): settle with one a night, the last one you cleaned out
    const seat = n.cleaned.findLast(i => n.after(n.people[i])); return seat && !c.final && end !== 'caught' ? { who: n.people[seat], how: 'settled', learned: settle(c, n.people[seat]) } : null;
  }
  if (!who) {
    const last = n.cleaned.findLast(i => GRUDGES[n.people[i]]); // someone only here for a night doesn't come back
    if (c.rival || c.final || end === 'caught' || end === 'raid' || c.nights < c.rested || !last) return null;
    c.rival = { who: n.people[last], room: c.room.id, back: c.nights }; return { who: c.rival.who, how: 'new', learned: '' };
  }
  const how = n.cleaned.includes(seat) ? 'settled' : n.brokeBy.includes(seat) ? 'even' : 'still', out = { who, how, learned: '' };
  if (how === 'still') return out;
  c.rival = null; c.rested = c.nights + REVENGE.rest;
  if (how === 'settled') out.learned = settle(c, who);
  return out;
}
