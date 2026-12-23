// The short scenes at the top of the career, and what the staff do when you walk in. Words and stage
// directions only: game.js plays them on the real table. Every scene can be skipped.
//
// A scene is a list of beats: { text, look, dawn, lamp }.
//   look  what Ambrose does (a name from looks.js, or win / lose)   dawn  the sun comes up, 0 to 1
//   lamp  how bright the lamp is, 1 is normal

// The first time you go up.
export const ARRIVE = {
  clean: [{ text: 'The elevator only goes this high with a key. Tonight somebody sent it down for you.' }, { text: 'Ambrose stands up when you walk in. He doesn’t do that.', look: 'win' }],
  crooked: [{ text: 'The doorman takes the envelope and doesn’t count it. He’s seen you coming for weeks.', lamp: .7 }, { text: 'Ambrose smiles. “One of us, then.”', look: 'charm' }],
  between: [{ text: 'Nobody sent for you and nobody stops you. The talking does, though.', lamp: .85 }, { text: 'Ambrose looks at your hands, not your face. “So which are you?”', look: 'still' }],
};
export const WHO = cleaner => ({ text: cleaner ? '<b>He had your job once.</b> Same mop, same cupboard. He sat down one night and never went back.' : '<b>He used to clean this place.</b> He sat down one night and never went back to the mop.' });

// You lost up here. Ambrose tells you a little more each time, in order. After the last, he only holds the elevator.
export const LOST = [
  '“I lost my first night up here too,” says Ambrose. “I mopped this floor the next morning. They all said hello.”',
  '“The second time, I lost it to a man who called me by the wrong name,” says Ambrose. “I let him. You learn a lot when nobody looks at you.”',
  '“The third time, I stopped waiting for good cards,” says Ambrose. “I’d been watching them for eleven years. I knew them better than I knew the cards.”',
  '“You want to know how I won?” says Ambrose. “I helped myself along. Nobody checks the cleaner’s sleeves.”',
  '“I kept the mop,” says Ambrose. “It’s in the cupboard behind you. I’ve never told anyone that.”',
  'Ambrose holds the elevator for you. “Same time tomorrow?”',
];
export const lostLine = n => LOST[Math.min(n, LOST.length) - 1];

// You beat the final table.
export const ENDINGS = {
  clean: { title: 'It’s your place now', beats: [
    { text: 'Ambrose turns over his last chip and slides it across.', look: 'lose' },
    { text: '“I never did it clean,” he says. “I didn’t think it could be done.”', look: 'away', dawn: .5 },
    { text: 'He leaves the keys on the felt. <b>You open the curtains and let the morning in.</b>', dawn: 1, empty: true }],
    after: 'You own the place, and everyone who works here knows how you got it.' },
  crooked: { title: 'You run it from the dark', beats: [
    { text: 'Ambrose laughs until he has to hold the table.', look: 'charm', lamp: .75 },
    { text: '“That’s how I did it,” he says. “Watch the next one with a mop. That’s how it ends.”', look: 'still', lamp: .5 },
    { text: 'His name stays on the door. The cameras answer to you. <b>Downstairs, somebody new is mopping.</b>', lamp: .22, empty: true }],
    after: 'You run the place. Nobody says so out loud.' },
  between: { title: 'You won. Nobody claps', beats: [
    { text: 'Ambrose counts it twice. It’s all there.', look: 'chips' },
    { text: 'He looks at you for a long time, and decides not to say it.', look: 'stare', lamp: .8 },
    { text: 'He takes his coat and goes, without a word. The room empties around you. <b>You put the last chair up yourself.</b>', lamp: .55, dawn: .35, empty: true }],
    after: 'The top floor is yours. People are polite about it.' },
};

// Who comes up to see it, from what you did between nights (rounds.js): your best friend in the building, and whoever you did wrong.
export const FRIENDS = {
  terry: 'Terry’s already on the stairs, telling people he taught you.',
  dominic: 'Dominic sends up a bottle. There’s a boat on the label.',
  renata: 'Renata shuts her notebook on your page, and leaves her pencil in it.',
  marcel: 'Marcel sends up an omelette. It isn’t on the menu.',
  dot: 'Dot’s brought your coat up herself, all those stairs.',
  odette: 'Odette bet on you. She bet everything. She always does.',
  penny: 'Mr. Penny sends up two dollars, and a receipt.',
  lorne: 'Lorne shakes your hand. “Well,” he says, and he means it.',
  tanner: 'Down in the lot, Tanner’s leaning on his horn for you.',
  konstantin: 'Konstantin’s paid for everyone’s cab home. He says it was somebody else.',
  marek: 'Marek’s been up ahead of you. The big window doesn’t rattle now.',
  ioana: 'Ioana’s phone is off. She came to see you, and she stayed.',
  marivic: 'Marivic’s here on her night off. She’s even sitting down.',
  harpreet: 'Harpreet reads the weight limit, and takes the elevator up with you anyway.',
  elaine: 'Elaine nods to you from the door. Full marks.',
};
export const FOES = {
  terry: 'Terry’s on the back step. He doesn’t look up at the light.',
  dominic: 'Dominic’s chair is empty. Nobody’s heard from him since Friday.',
  renata: 'Renata tears out your page. She doesn’t need it any more.',
  marcel: 'The kitchen’s dark. Marcel’s hung up his apron.',
  dot: 'Your coat’s on the floor of the coat check. Dot’s gone home.',
  odette: 'Odette raises a glass at the window, and not to you.',
  penny: 'Mr. Penny has the exact amount you took. He’s written it on the wall.',
  lorne: 'Lorne’s truck pulls out of the lot. It started first try.',
  tanner: 'Nobody calls you bud on the way up.',
  konstantin: 'Konstantin wishes you a good evening. That’s all he says to you now.',
  marek: 'There’s a draft up here. Marek could tell you why. He won’t.',
  ioana: 'Ioana doesn’t ask how your night was.',
  marivic: 'Marivic’s taken the bus home. She didn’t say goodnight.',
  harpreet: 'Harpreet sees you get in the elevator, and takes the stairs.',
  elaine: 'Elaine’s gone home. She’s never had to mark anyone down for this before.',
};

// The next time Ambrose sits down after an ending where he left. He can't stay away.
export const BACK = {
  clean: 'Ambrose is in his old seat. “I gave you the keys,” he says. “I never said I’d stay away.”',
  between: 'Ambrose is in his old seat, coat still on. “I tried staying home,” he says. “Deal.”',
};

// How the staff are with you, by room. In between, nobody does anything, and that says it too.
export const STAFF = {
  clean: { staff: 'Someone has saved you the good chair.', floor: 'The floor manager nods and goes back to the slots.', limit: 'The guard at the door holds it open for you.', nosebleeds: 'The staff wave from the service door.' },
  crooked: { staff: 'The talk stops, then starts again quieter.', floor: 'A guard leaves the slots and finds a spot nearer your table.', limit: 'They count the decks twice before you sit.', nosebleeds: 'Nobody from downstairs will bring the drinks up.' },
};
export const staffLine = (standing, room) => STAFF[standing]?.[room] || '';
