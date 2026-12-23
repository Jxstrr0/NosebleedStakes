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
  trusts: { you: true, play: who => ({ nerve: (m, v) => PEOPLE[who].nerve(m, v) - .12 }), says: (name, v) => `When you bet, ${v.they}’ll believe you, and let go more easily.` },
  doubts: { you: true, play: who => ({ nerve: (m, v) => PEOPLE[who].nerve(m, v) + .12 }), says: (name, v) => `${cap(v.they)} won’t believe a bet you make. Bet your good hands, and don’t bluff ${v.them}.` },
  rattled: { play: more, says: (name, v) => `${cap(v.they)}’ll play more hands than usual, and bet with nothing more often.` },
  open: { clear: .8, says: (name, v) => `${cap(v.they)} isn’t hiding much from you. The small signs will be true more often than usual.` },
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
  stores: { cleaner: 'You’re getting bleach from the storeroom.', dealer: 'The storeroom’s where you used to nap.', priest: 'You’re dropping off a box for the food drive, in the storeroom.', legend: 'The storeroom used to be locked. It used to be locked because of you.' },
  monitors: { cleaner: 'You’re doing the floor in the security room.', dealer: 'You look in on the security room. You know everyone.', priest: 'You took a wrong turn, into the security room.', legend: 'The security room door is open. It never used to be.' },
};

// Security lets it go: the next time you're caught in a room counts as the first.
const forgiven = c => { const was = Object.values(c.caught).some(Boolean); c.caught = {}; return was ? '<b>Security’s letting go of what they caught you at.</b> Another catch counts as your first.' : ''; };
const crooked = c => c.edges.some(e => e === 'marked' || e === 'breaker'); // has something a camera could catch

// The scenes. They come up in this order, but only with somebody who's at a table you could sit at next.
//   who, look   whose face you see, and what it's doing       place   where, from PLACES
//   text        what you find (or a function of the career)   note    a scrap of handwriting, if there is one. Keep it short
//   after       only if you made that choice in an earlier scene: [scene, choice]     as   only for that starting character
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
  // One each for the others, which only make sense for them.
  { id: 'confession', as: 'priest', who: 'renata', look: 'closed', place: 'booth', title: 'Forgive me, Father', when: c => !c.tips.renata.includes('bluff'),
    text: '“I bluffed,” says Renata. “In March.” She’s sat down across from you. She tells you when, and why, and exactly what her face did.',
    choices: [
      { say: 'Forget you ever heard it', rep: 2, trust: 1, turn: 'trusts', recall: 'Renata feels much lighter.', then: 'You give her three Hail Marys and tell her not to raise on them.' },
      { say: 'Remember it', rep: -4, gives: c => tell(c, 'renata'), then: 'You nod in all the right places. You’ll have to tell somebody about this yourself.' },
      { say: 'Tell her March was a long time ago' }] },
  { id: 'trainee', as: 'dealer', place: 'lounge', title: 'The new dealer',
    text: 'The new dealer starts tomorrow, and she’s dropped the deck twice since you sat down. She doesn’t know who you are. She just likes your hands.',
    choices: [
      { say: 'Show her how to hold it', rep: 2, gives: forgiven, then: 'By closing she’s got it. She tells security you’re the nicest person in the building, and they have to think about that.' },
      { say: 'Teach her one bad habit', rep: -4, gives: c => { c.rounds.reads = 1; return '<b>The next night you play, she’ll lift the corners. You can read the backs of one hand more, and nobody will see.</b>'; }, then: 'She thinks that’s how everybody does it. You did teach half of everybody.' },
      { say: 'Finish your drink' }] },
  { id: 'picture', as: 'legend', place: 'monitors', title: 'Your picture’s back up',
    text: 'You’re on the wall over the screens, with a word under you. It’s a bad word, and it’s a worse picture.',
    choices: [
      { say: 'Bring them a better one', cost: 1, rep: 2, gives: forgiven, then: 'You sign it. The guard laughs, and takes the word down. He leaves the tape up, just in case.' },
      { say: 'Swap it for somebody else’s', rep: -4, gives: c => { c.rounds.unseen = 1; return '<b>The next night you play, your first crooked move goes unseen.</b>'; }, then: 'He has your haircut. They’ll be polite to him for about a day.' },
      { say: 'Straighten the frame' }] },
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
  { id: 'monitors', place: 'monitors', title: 'The night guard’s asleep', when: crooked,
    text: 'Eleven screens and one man snoring. One of the cameras is pointed right at your chair.',
    choices: [
      { say: 'Bring him a coffee', cost: 1, rep: 2, gives: forgiven, then: '“I was resting my eyes,” he says. You say everyone does.' },
      { say: 'Turn that camera to the wall', rep: -4, gives: c => { c.rounds.unseen = 1; return '<b>The next night you play, your first crooked move goes unseen.</b>'; }, then: 'Nobody watches the wall. That’s the trouble with it.' },
      { say: 'Shut the door quietly' }] },
  { id: 'toque', who: 'tanner', look: 'charm', place: 'step', title: 'Tanner, two days early',
    text: 'Tanner’s straight off the rig with two weeks’ pay in his jacket, and he’s telling everyone who walks by. Some of them have stopped walking.',
    choices: [
      { say: 'Walk him to his motel', rep: 1, trust: 1, turn: 'trusts', recall: 'Tanner got home with his pay.', then: 'He tells you about a dog he had, the whole way there. It sounds like a good dog.' },
      { say: 'Tell someone where he’s headed', cost: -2, rep: -4, trust: -2, turn: 'rattled', recall: 'Tanner’s trying to win back two weeks’ pay.', then: 'There’s always somebody who’ll pay to know. He calls all of them bud.' },
      { say: 'Wish him good luck' }] },
  { id: 'shoe', who: 'marivic', look: 'closed', place: 'booth', title: 'Marivic, one shoe off',
    text: 'Marivic sat down to change her shoes, and fell asleep with one in her hand. Her next shift starts at seven. It’s ten after six.',
    choices: [
      { say: 'Wake her, with a coffee', cost: 1, rep: 1, trust: 1, turn: 'trusts', recall: 'Marivic got to work on time.', then: '“I was awake,” she says. She drinks it in two goes, looks you over, and tells you to go to bed.' },
      { say: 'Rent out her parking spot', cost: -2, rep: -4, trust: -2, turn: 'doubts', recall: 'Marivic’s car was towed.', then: 'It’s the good one, by the door. By seven her car’s on the back of a truck, and she’s running for the bus.' },
      { say: 'Step around the other shoe' }] },
  { id: 'shelf', who: 'harpreet', look: 'up', place: 'stores', title: 'Harpreet and the shelf',
    text: 'Harpreet came down for an extra chair. That was a while ago. He’s holding the big shelf up with one hand. “Who built this?” he says.',
    choices: [
      { say: 'Find him a screwdriver', rep: 1, trust: 1, turn: 'open', recall: 'Harpreet’s shelf is still up.', then: 'He uses nine screws where there were two. Then he leans on it with his whole weight, and looks delighted.' },
      { say: 'Tell the boss he broke it', cost: -1, rep: -4, trust: -1, turn: 'rattled', recall: 'Harpreet was sent a bill for a shelf.', then: 'She finds you something for speaking up. He reads the bill twice, looking for the mistake.' },
      { say: 'Say it’s always done that' }] },
  { id: 'taxi', who: 'odette', look: 'charm', place: 'step', title: 'Odette at the bus stop',
    text: 'Odette bet her car tonight. The last bus was at one, it’s nearly four, and she’s having a lovely time.',
    choices: [
      { say: 'Get her a ride home', cost: 1, rep: 1, trust: 1, turn: 'open', recall: 'Odette remembers the ride.', then: '“I’ll win it back,” she says. “It’s a terrible car.” She waves until you can’t see her.' },
      { say: 'Buy her earrings, cheap', cost: -2, rep: -4, trust: -1, turn: 'doubts', recall: 'Odette saw her earrings in a shop window.', then: 'You sell them on before breakfast. She only wanted enough for a cab.' },
      { say: 'Tell her the buses start at six' }] },
  { id: 'window', who: 'marek', look: 'still', place: 'kitchen', title: 'The window that whistles',
    text: 'The window over the sink’s whistled since November. Marek’s taken it right out of the wall. He says he tried not to. He needs somebody on the other end.',
    choices: [
      { say: 'Take the other end', rep: 1, trust: 1, turn: 'trusts', recall: 'Marek’s window hasn’t whistled since.', then: 'It takes an hour. He shuts it, and you both stand there and listen to nothing. “There,” he says.' },
      { say: 'Send the boss a bill for it', cost: -3, rep: -4, trust: -1, turn: 'doubts', recall: 'Marek heard what his window cost.', then: 'He did it for nothing. She pays you, and then she thanks him for the good price.' },
      { say: 'Say you’d got used to it' }] },
  { id: 'marking', who: 'elaine', look: 'still', place: 'coats', title: 'Elaine’s marking',
    text: 'Elaine’s got forty math tests on the counter. One of the dealers is waiting beside you. His son wrote one, and he’d pay to know how it went.',
    choices: [
      { say: 'Help her add up the marks', rep: 1, trust: 1, turn: 'trusts', recall: 'Elaine checked your adding.', then: 'You do half. She goes over yours afterwards. “Good,” she says, and you’re prouder than you should be.' },
      { say: 'Read him the mark', cost: -2, rep: -4, trust: -1, turn: 'doubts', recall: 'Elaine knows who read out that mark.', then: 'Fifty-one. He tells the whole lounge ninety. Elaine knows what it was, and who was standing there.' },
      { say: 'Say you were never good at math' }] },
  { id: 'envelope', who: 'lorne', look: 'chips', place: 'lot', title: 'Lorne’s seed money', note: 'Seed. Do not touch.',
    text: 'Lorne’s got a thick envelope, and he wants somebody else to hold it until spring. He says his hands get ideas in here.',
    choices: [
      { say: 'Lock it up for him', rep: 1, trust: 1, turn: 'trusts', recall: 'Lorne knows his seed money’s safe.', then: 'He doesn’t count it and he doesn’t ask for a receipt. He just nods, and goes to look at the sky.' },
      { say: 'Hold it, and hold some back', cost: -3, rep: -4, trust: -2, turn: 'doubts', recall: 'Lorne counted the envelope.', then: 'You tell yourself it’s for the holding. It’s a big field. He’ll notice a bare corner.' },
      { say: 'Tell him to try the bank' }] },
  { id: 'paid', who: 'terry', look: 'charm', place: 'coats', after: ['cab', 0], title: 'An envelope from Terry', note: 'for the cab. your freind, T',
    text: 'Terry’s left you the cab money, and a good bit more. He can’t have meant to put that much in. He’s bad with envelopes.',
    choices: [
      { say: 'Slip the extra back in his coat', rep: 1, trust: 1, gives: c => tell(c, 'terry'), then: 'He finds it on the way out and thinks he’s won something. He’s so pleased he does all his faces for you.' },
      { say: 'Keep it. He said friend', cost: -2, then: 'He did say friend. He just didn’t spell it.' },
      { say: 'Leave it with Dot for now' }] },
  { id: 'sober', who: 'terry', look: 'still', place: 'step', after: ['cab', 1], title: 'Terry, stone sober',
    text: 'Terry’s waiting for you. The bartender told him. “I showed you my whole face,” he says. “I was having a bad night, and you took notes.”',
    choices: [
      { say: 'Say you’re sorry', rep: 1, trust: 1, turn: 'open', recall: 'Terry decided to forgive you.', then: '“Okay,” he says. That’s all it takes, with Terry. That’s sort of the trouble with him.' },
      { say: 'Tell him to learn a new face', rep: -4, trust: -1, turn: 'rattled', recall: 'Terry’s been trying to learn a new face.', then: 'He tries one. It’s the same one. You both know it.' },
      { say: 'Say nothing' }] },
  { id: 'friday', who: 'dominic', look: 'worry', place: 'lounge', after: ['ashtray', 0], title: 'It’s Friday',
    text: 'Two men in good coats are asking which one’s Dominic. He’s in the corner, being as small as a big shot can be. They get to you.',
    choices: [
      { say: 'Say he left an hour ago', rep: 1, trust: 1, gives: c => tell(c, 'dominic'), then: 'They look at the ashtray, and at you, and they go. Dominic breathes out. “Ask me anything,” he says. So you do.' },
      { say: 'Look over at the corner', cost: -3, rep: -4, trust: -2, turn: 'rattled', recall: 'Dominic’s had his Friday.', then: 'You never said a word. One of them tucks something in your pocket on the way past.' },
      { say: 'Say you’re new here' }] },
  { id: 'watch', who: 'dominic', look: 'charm', place: 'lounge', after: ['ashtray', 1], title: 'Dominic’s selling his watch',
    text: '“Swiss,” says Dominic. “It was my father’s.” It says Swis. He’s smiling, and he’s already asked everyone else in the lounge.',
    choices: [
      { say: 'Buy it, as if it’s real', cost: 2, rep: 1, trust: 2, turn: 'trusts', recall: 'Dominic saw you wearing the watch.', then: 'He tells you how to wind it. It has a battery.' },
      { say: 'Read the dial out loud', rep: -4, trust: -1, turn: 'rattled', recall: 'Everyone calls Dominic “Swis” now.', then: 'It gets a very big laugh. He laughs too, a bit after everyone else.' },
      { say: 'Say you’ve got a watch' }] },
  { id: 'pencil', who: 'renata', look: 'stare', place: 'booth', after: ['notebook', 1], title: 'Your page again', note: 'I know my own writing.',
    text: 'The notebook’s open on the seat, and that’s in ink beside your pencil. Renata’s across from it with her hands folded.',
    choices: [
      { say: 'Own up', rep: 1, trust: 1, turn: 'open', recall: 'Renata respects that you owned up.', then: '“You pressed too hard,” she says. “I never press.” She pours you some of her tea.' },
      { say: 'Say it looks like Terry’s writing', rep: -4, trust: -1, turn: 'doubts', recall: 'Renata compared the handwriting.', then: '“Terry,” she says, “would have spelled it wrong.” She writes that down as well.' },
      { say: 'Ask if this seat’s taken, and leave' }] },
  { id: 'menu', who: 'marcel', look: 'away', place: 'kitchen', title: 'Six tables, no slots',
    text: 'Marcel’s written a menu for a place of his own. He wants to know if it’s any good. He’s holding a knife, but only because he’s chopping.',
    choices: [
      { say: 'Read every line of it', rep: 1, trust: 1, turn: 'open', recall: 'Marcel put a dish on the menu for you.', then: 'You ask what a velouté is. It takes him twenty minutes, and he never once raises his voice.' },
      { say: 'Mention it to his boss', cost: -2, rep: -4, trust: -2, turn: 'rattled', recall: 'Marcel’s boss has read the menu.', then: 'She thanks you for your loyalty, and counts it out. Something breaks in the kitchen. Then something else.' },
      { say: 'Say you only eat toast' }] },
  { id: 'ice', who: 'konstantin', look: 'still', place: 'lot', title: 'Somebody’s done the whole row',
    text: 'Konstantin’s scraping the ice off a car that isn’t his. He’s already done six. He sees you, and he’d clearly rather you hadn’t.',
    choices: [
      { say: 'Start at the other end', rep: 1, trust: 1, turn: 'open', recall: 'Konstantin remembers who did the other end.', then: 'You meet in the middle. He shakes your hand, glove and all, and never does say why.' },
      { say: 'Say it was you, and take tips', cost: -2, rep: -4, trust: -1, turn: 'doubts', recall: 'Konstantin heard who did the windshields.', then: 'Everyone says how thoughtful you are. He’s standing right there. He says so too.' },
      { say: 'You didn’t see a thing' }] },
  { id: 'phone', who: 'ioana', look: 'charm', place: 'lounge', title: 'Ioana’s phone',
    text: 'Ioana’s phone has rung six times. It’s the company she sold, and something’s broken. She’s very relaxed about it. She’s told you so twice.',
    choices: [
      { say: 'Put it behind the bar for her', rep: 1, trust: 1, turn: 'open', recall: 'Ioana never did call them back.', then: 'She looks over at it nine times. Then she forgets to. She asks how your night was, and waits for the answer.' },
      { say: 'Answer it, and say where she is', cost: -2, rep: -4, trust: -1, turn: 'rattled', recall: 'Ioana’s old company found the front desk’s number.', then: 'They’re very grateful, and they’re quick at sending money. By midnight the front desk’s phone is ringing too.' },
      { say: 'Let it ring' }] },
  { id: 'change', who: 'penny', look: 'chips', place: 'lounge', title: 'Two dollars short',
    text: 'Mr. Penny’s counted his change four times. He’s right. The bartender does it to him every night, and you’ve seen her do it.',
    choices: [
      { say: 'Say what you saw', rep: 1, trust: 1, turn: 'open', recall: 'Mr. Penny got his two dollars back.', then: '“Three hundred and twelve nights,” he says, without looking anything up. He seems more relieved than angry.' },
      { say: 'Ask the bartender for your share', cost: -2, rep: -4, trust: -1, turn: 'doubts', recall: 'Mr. Penny knows who else was in on it.', then: 'It adds up. She keeps it in a jar. Mr. Penny starts counting for a fifth time.' },
      { say: 'Let him count' }] },
  { id: 'jar', who: 'dot', look: 'worry', place: 'coats', title: 'Dot’s tip jar',
    text: 'Someone’s been into the jar, and Dot wants to know who. You know. It’s Odette, who borrows from it on bad nights and puts back double on good ones.',
    choices: [
      { say: 'Tell her both halves', rep: 1, trust: 1, gives: c => gossip(c, 'dot'), then: '“Double?” says Dot. She moves the jar a little closer to the edge. Then she tells you one back.' },
      { say: 'Say no, and borrow from it too', cost: -1, rep: -4, trust: -2, turn: 'doubts', recall: 'Dot’s been counting the jar.', then: 'You don’t put back double. You don’t put back anything.' },
      { say: 'Say you’ll keep an eye out' }] },
  { id: 'tape', place: 'monitors', title: 'Last night, again',
    text: 'The guard’s eating soup and watching last night’s tables back. He pushes the other chair out with his foot.',
    choices: [
      { say: 'Sit and watch with him', rep: 1, gives: c => gossip(c, ''), then: '“You learn a lot when they don’t know you’re looking,” he says. There’s soup for you as well.' },
      { say: 'Give him somebody else to watch', cost: -1, rep: -4, gives: c => { c.rounds.unseen = 1; return crooked(c) ? '<b>He’ll be busy the next night you play. Your first crooked move goes unseen.</b>' : ''; }, then: 'You say a name, and it isn’t yours. He writes it down, and finds you something in the petty cash.' },
      { say: 'Tell him his soup’s getting cold' }] },
  { id: 'cards', place: 'stores', title: 'Tomorrow’s cards', when: c => !c.self.clean && !c.hard?.bare,
    text: 'There’s a box of new decks, open. Nobody’s signed for it, and nobody’s down here but you.',
    choices: [
      { say: 'Tape it shut and sign for it', rep: 2, gives: forgiven, then: 'The floor manager finds your name on it in the morning. She’s never had anyone do that before.' },
      { say: 'Take your time with it', rep: -4, gives: c => { c.rounds.reads = 1; return '<b>The next night you play, you can read the backs of one hand, and nobody will see.</b>'; }, then: 'A thumbnail here, a thumbnail there. It’s quiet work.' },
      { say: 'Turn the light off' }] },
  { id: 'police', place: 'step', title: 'A car with its lights off', when: c => c.nights >= 4 && !c.special.next,
    text: 'There’s a policeman in it, eating a sandwich. He rolls the window down and asks which night the big game is. He asks it nicely.',
    choices: [
      { say: 'Say you’ve never heard of one', rep: 1, gives: forgiven, then: 'He looks at you, and at the building, and finishes his sandwich. By morning everybody inside has heard what you said.' },
      { say: 'Tell him', cost: -2, rep: -4, gives: c => { c.book('raid'); return '<b>The police are coming.</b> You’ll hear which room before you sit down.'; }, then: 'He writes it on his napkin, and folds some money into yours.' },
      { say: 'Wish him a quiet night' }] },
  { id: 'nametag', who: 'ambrose', look: 'still', place: 'stores', title: 'An old name tag', note: 'AMBROSE. NIGHTS.', when: c => c.told.includes('up'),
    text: 'There’s a name tag at the back of the shelf. When you turn around, Ambrose is in the doorway. He hasn’t been down here in years.',
    choices: [
      { say: 'Hand it to him', rep: 1, trust: 1, turn: 'open', recall: 'Ambrose has something in his breast pocket.', then: '“Somebody ought to throw these out,” he says. He puts it in his pocket, and stands there a while.' },
      { say: 'Ask what it’s worth to him', cost: -3, rep: -4, trust: -1, turn: 'doubts', recall: 'Ambrose paid you for a name tag.', then: 'He pays without a word. “I’d have asked for more,” he says at the door.' },
      { say: 'Put it back behind the bleach' }] },
];

// What Renata wrote about you: the same habits Ambrose notices, in her words.
const PAGE = { folds: 'Lets go too easily.', wild: 'Bets with anything.', honest: 'Only bets when it’s real.', quiet: 'Hardly ever bets.', '': 'Can’t tell yet.' };

// A true look goes in your notes for good. The words come from this career's own tells. `known` says when they do it.
const WHEN = { bluff: 'a lot when bluffing', strong: 'a lot when holding something', weak: 'a lot when ready to give up' };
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

export const newRounds = () => ({ seen: {}, trust: {}, due: {}, rep: 0, last: 0, unseen: 0, reads: 0 }); // unseen, reads: a crooked move nobody sees and a look at the backs, for your next night. seen: scene id to the choice made. due: who owes you a different night, and why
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
  return SCENES.find(s => !(s.id in r.seen) && (!s.who || here.has(s.who) && c.tips[s.who] && !r.due[s.who]) && (!s.as || s.as === c.who) && (!s.after || r.seen[s.after[0]] === s.after[1]) && (!s.when || s.when(c))) || null;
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

// Who's there at the end: whoever thinks most of you, and whoever thinks least. Lines for the ending, in story.js's words.
export function whoCame(c, friends, foes) {
  const all = Object.entries(c.rounds.trust).sort((a, b) => b[1] - a[1]), best = all.find(([w, t]) => t > 0 && friends[w]), worst = all.findLast(([w, t]) => t < 0 && foes[w]);
  return [best && { text: friends[best[0]] }, worst && { text: foes[worst[0]] }].filter(Boolean);
}
