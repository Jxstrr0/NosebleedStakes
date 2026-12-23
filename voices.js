// The spoken lines: what the regulars say out loud, and the dealer's calls. Rare on purpose, with their own switch.
// A voice can't be a tell. The regulars only speak before the first card or once a hand is over, in words the game
// shows anyway, and the dealer only says what everyone can already see.
import { fetchVoice, playVoice, sound } from './sound.js';

const KEY = 'nosebleeds-voices';
let on = true; try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* private window: starts on */ }

// Each person's recordings, in order: the first is voices/dominic-1.mp3. The words have to match what the game shows.
// Change a line in looks.js or rivals.js and it goes quiet until it's recorded again, rather than saying the old words.
export const LINES = {
  dominic: ['Pay the man. Oh wait, that’s me.', 'The cleaner? Sit, sit. This will be fun.', 'You’ll get used to it.', 'Fine. Enjoy it.', 'Beginner’s luck.', 'Look at that. Nothing!', 'You. Me. The whole night.', 'Twice. Twice! Who are you?', 'Now we can be friends.'],
  renata: ['I don’t gamble. I wait.', 'As expected.', 'Patience.', 'Noted.', 'That one was yours.', 'I’ve thought about that hand. A lot.', 'I should have waited.', 'There. That’s better.'],
  terry: ['Ha! Did I do it right?', 'I’ll have whatever you’re having.', 'Learned that from you.', 'Good one. I’m stealing that.', 'Again, again.', 'Had nothing. Like you, right?', 'I’ve been practising. Being you, I mean.', 'You’re a much better you than I am.', 'I did you! I did you to you!'],
  ambrose: ['I wondered when you’d put the mop down.', 'I’ve been watching you all night.', 'You told me what to do.', 'Better.', 'Now you’re playing.', 'You only bet when you have it.', 'You let go too easily.', 'Nobody has it every time.', 'So quiet. When you bet, I’ll believe you.', 'Sit. I have some new faces to show you.', 'You saw through all of them. Good.', 'You believed me. People do.'],
  dot: ['Oh! Did I get you? I got you!', 'Oh good, somebody new to look at.', 'Well, I had to see it!', 'Would you look at that.', 'Worth it to see them.', 'Oh, those are lovely.', 'I’ve decided to be sneaky tonight, dear.', 'Well, that was more fun than winning.'],
  marcel: ['Again. Deal. Now.', 'Kitchen’s closed. Deal.', 'Order up.', 'That’s how it’s done.', 'Unbelievable.', 'With THAT?', 'I had garbage! Garbage!', 'You. I’ve been chopping onions about you.', 'Fine. FINE. I’ll make you a sandwich.', 'Now I can sleep.'],
  odette: ['Nothing at all. Wasn’t it fun?', 'I don’t do small.', 'All of it, please.', 'You could have said no.', 'Easy come.', 'Good. I was getting bored.', 'I’ve learned to do small. Just for you.', 'Never again. All or nothing, from now on.', 'So that’s what patience is for.'],
  penny: ['Thank you. That’s the exact amount.', 'Take your time. I do.', 'I was hoping you’d bet.', 'I’ll make a note of it.', 'It comes around.', 'I’ve checked the figures. I know what I did wrong.', 'I’ll have to start a new page for you.', 'The books balance.'],
  lorne: ['There’s always next year.', 'Evening. No rush, crop’s in.', 'Well, how about that.', 'Turned out all right.', 'Yep. Fair enough.', 'Figured I’d come back and see about that.', 'Well. You got her done, fair and square.', 'No hard feelings. Good game.'],
  tanner: ['Ah, whatever. Payday’s Friday.', 'Two weeks on, one week off. Let’s go, bud.', 'Oh, that’s beauty.', 'Next round’s on me.', 'Good on ya, bud.', 'Had nothing, bud. Not a thing.', 'Oh, it’s on, bud. It is so on.', 'Okay, okay. You’re just better, bud.', 'Let’s go! Next round’s on me.'],
  konstantin: ['Good evening. Is this chair free?', 'Thank you. Shall we go on?', 'It was only waiting for someone.', 'It’s only money.', 'Well played. Truly.', 'I don’t mind losing. I do like to know why.', 'Now I know why. Thank you.', 'There. We never need to mention it.'],
  marek: ['Evening. My daughter says I have until midnight.', 'Nobody else wanted it.', 'That’s dinner with my daughter.', 'Good hand. Good price, too.', 'You earned that one.', 'I’ve moved my flight. My daughter’s delighted.', 'All right. You win, and I catch my plane.', 'Now I can go home.'],
  ioana: ['I sold my company in the spring. I’m very relaxed.', 'Oh, nice. I’d forgotten about that one.', 'See? Always stay for the flop.', 'That’s fine. Next one.', 'Ah well. Pretty cards.', 'Nothing. I just like to be in it.', 'My sister says I give up too easily. Let’s see.', 'I’ll tell my sister you were better.', 'That one’s for my sister.'],
  marivic: ['Twelve hours on my feet. Let me sit.', 'Okay, that woke me up.', 'That’s my parking paid for the month.', 'Fine. I’m too tired to argue.', 'You’re lucky I like you.', 'I had nothing. It was worth one try.', 'I traded a shift for this. Sit down.', 'Okay. Okay! I’m going home to bed.', 'There. Now I’ll sleep.'],
  harpreet: ['I promised myself one hour. That was yesterday.', 'It held.', 'The numbers were on my side.', 'I missed something. What did I miss?', 'Fair. That was well built.', 'I went over that hand on paper. Twice.', 'Back to the drawing board.', 'That’s the correction made.'],
  elaine: ['Marking’s done. Deal me in.', 'Show your work next time.', 'That’s one for the teacher.', 'Full marks.', 'Hm. I’d have bet that too.', 'We’re going to go over that hand together.', 'No more questions. Well done.', 'And that’s the lesson.'],
  dealer: ['The flop.', 'The turn.', 'The river.', 'All in.', 'Cards up, please.', 'Split pot.', 'Your pot.', 'Dominic takes it.', 'Renata takes it.', 'Terry takes it.', 'Ambrose takes it.', 'Dot takes it.', 'Marcel takes it.', 'Odette takes it.', 'Mr. Penny takes it.', 'Lorne takes it.', 'Tanner takes it.', 'Konstantin takes it.', 'Marek takes it.', 'Ioana takes it.', 'Marivic takes it.', 'Harpreet takes it.', 'Elaine takes it.'],
};
// One line each in the scenes on your way home (rounds.js), in voices/<who>-story.mp3. It's heard when the same words come
// up in quotes, or as the scene's title, so changed words go quiet here too.
export const STORY = { terry: 'You’re a good one.', dominic: 'There’s no boat.', renata: 'Hm.', marcel: 'Six tables. No slots.', dot: 'That’s what I thought too, dear.', odette: 'I’ll win it back. It’s a terrible car.', penny: 'Three hundred and twelve nights.', lorne: 'Well. I owe you one.', tanner: 'That’s cold, bud.', ambrose: 'Somebody ought to throw these out.' };
const plain = words => words.toLowerCase().replace(/[^a-z]/g, '');
export const storyFor = text => { const said = plain([...text.matchAll(/“(.*?)”/g)].map(q => q[1]).join('') || text), who = Object.keys(STORY).find(w => plain(STORY[w]) === said); return who ? `voices/${who}-story.mp3` : ''; };
export const fileFor = (who, text) => { const n = LINES[who]?.indexOf(text) ?? -1; return n < 0 ? '' : `voices/${who}-${n + 1}.mp3`; };

// What waits to be said: one line each from the dealer and from the people. Whoever is told to speak last is the one
// who does, the same as the bubble on screen, and the dealer goes first. Nobody talks over anybody.
let said = new Set(), next = {}, timer = 0, talking = null;
const quiet = () => !on || !sound.on;
async function talk() {
  if (talking || quiet()) return; const line = next.dealer || next.people; if (!line) return;
  delete next[line === next.dealer ? 'dealer' : 'people'];
  if (Date.now() - line.at < 3500) { talking = line; await playVoice(line.file, () => talking === line); if (talking !== line) return; talking = null; } // too late, and the moment has passed
  talk();
}
export function speak(who, text) {
  const file = fileFor(who, text), dealer = who === 'dealer'; if (!file || quiet() || !dealer && said.has(file)) return; // nobody repeats themselves in a night
  if (!dealer) said.add(file); next[dealer ? 'dealer' : 'people'] = { file, at: Date.now() }; clearTimeout(timer); timer = setTimeout(talk, 60);
}
// A new night: everyone may say everything again, and their recordings are fetched so nobody speaks late.
export function newNight(people) { silence(); said = new Set(); if (!quiet()) for (const who of [...people, 'dealer']) LINES[who]?.forEach((_, i) => fetchVoice(`voices/${who}-${i + 1}.mp3`)); }
export function storyLine(text) { silence(); const file = storyFor(text); if (file && !quiet()) playVoice(file); }
export function silence() { next = {}; clearTimeout(timer); talking = null; playVoice(''); }

export const voices = {
  get on() { return on; },
  set on(yes) { on = yes; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* not remembered */ } if (!on) silence(); },
};
