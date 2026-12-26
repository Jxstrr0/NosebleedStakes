// Who you are in a career. Each one has to change how you play, not just how much money you start with.
// The night cleaner is the default, and an old save with nobody named in it is a cleaner's.
//
//   bank     what they start with, which can open rooms        edges   what they already have
//   reads    hands a night they can read the backs of, for free and unseen
//   eyes     how many crooked moves security acts as if they've already seen, every night
//   strict   the first time they're caught in a room, they're kept out
//   ban      how many nights that lasts (the usual is BAN in career.js)
//   clean    never takes a crooked edge
//   faces    how often people's true sign shows (the usual is CLEAR in players.js), and how big it is
//   shelf    where they keep what they've won (shelf.js)
//   studied  knows how bluffing changes everyone's bets, without needing the edge for it
//   cash     what they're like now that a career is plain cash games (climb.js)
//   bare     what they're like in a career with no edges (twists.js), if that's different
//   fame     the least anyone thinks you bet, from 0 to 1. High means they won't believe you
// An edge's name (marked, ace) gives this person's own words for it.
// `meet` says when you run into them during a career, which unlocks them for good on this phone.
export const STARTERS = {
  cleaner: {
    name: 'The night cleaner', drawn: 'cleaner', bank: 400, does: 'Knows the building and everyone in it. Nobody expects much.',
    intro: 'You’ve mopped around these tables for years. The staff play after closing, and tonight there’s an empty chair.',
    broke: 'There’s always the mop.', shift: ['Work a shift', 'Mop the floors, get paid, and buy back in at the staff game.'],
    shelf: { name: 'The closet', goes: 'It goes on the shelf in your closet.', empty: 'Bleach, rags and a cleared shelf. Beat a table and you’ll have something to put on it.' },
  },
  dealer: {
    name: 'The retired dealer', drawn: 'retired', bank: 400, reads: 1, eyes: 2, strict: true, studied: true,
    does: 'Reads the backs of one hand a night, and nobody sees. Pick the hand well. Cheat any other way and security is already watching.',
    cash: 'Thirty years of watching people bet. You know what bluffing does to everyone’s bets, and a second small sign for each of them.',
    intro: 'You dealt here for thirty years. You know how a card wears, and security knows you know.',
    broke: 'There’s always a wedding that needs a blackjack table.', shift: ['Deal a wedding', 'Fake money, real tips. Enough to buy back in at the staff game.'],
    shelf: { name: 'Your old locker', goes: 'It goes in your old locker.', empty: 'They never asked for the key back. Beat a table and you’ll have something to put in it.' },
    know: 'You’ve dealt to them for years.',
    meet: c => c.beaten.length > 0,
    hello: 'You play like you’ve watched a lot of hands. I dealt most of them.',
    marked: 'You can still read a card by its back, though never the suit. One hand at a time, and every look after your free one is a risk.',
    ace: 'You kept an ace of spades from your last shift. Once a night, swap it for your lower card. If the real one gets shown beside it, you’re caught.',
  },
  priest: {
    name: 'The priest', drawn: 'priest', bank: 400, clean: true, faces: { clear: .8, size: 1.6 },
    does: 'People can’t hide much from you. The small signs are plainer to you, and more often true. You never cheat.',
    cash: 'People can’t hide much from you. The small signs are plainer to you, and more often true.',
    intro: 'You’ve heard what they’ve all done. Now you’d like to see what they’re holding.',
    broke: 'You’ve preached about this.', shift: ['Run the bingo', 'The parish hall pays a little. Enough to buy back in at the staff game.'],
    shelf: { name: 'The vestry cupboard', goes: 'It goes in the vestry cupboard.', empty: 'Candles, and a cleared shelf. Beat a table and you’ll have something to put on it.' },
    know: 'You’ve heard them on a bad week.',
    meet: c => c.broke > 0,
    hello: 'Lost it all? Sit a minute. You’d be surprised what people’s faces tell you, once you stop talking.',
  },
  legend: {
    name: 'The banned legend', drawn: 'legend', bank: 2000, edges: ['marked'], strict: true, ban: 6, faces: { clear: .3, size: .8 }, fame: .4,
    does: 'Starts rich, with marked cards. But everyone’s on guard: faces give less away and nobody believes your bets. Caught once and you’re out of that room for six nights.',
    cash: 'Starts rich. But everyone’s on guard: faces give less away and nobody believes your bets.',
    bare: 'Starts rich, but they took the marked cards. Everyone’s on guard: faces give less away and nobody believes your bets.',
    skint: 'Everyone’s on guard: faces give less away and nobody believes your bets.', // when a harder career takes the money
    intro: 'They took your picture down, but they all remember it. You’re back, with money.',
    broke: 'You’ve been here before.', shift: ['Sell the watch', 'You have a drawer of them. Enough to buy back in at the staff game.'],
    shelf: { name: 'The hotel safe', goes: 'It goes in the hotel safe.', empty: 'They took the last lot when they threw you out. Beat a table and start again.' },
    know: 'You asked around first.',
    meet: c => c.best >= 3000,
    hello: 'High-limit, already? They threw me out of there. Best night of my life.',
    marked: 'You got to the cards before you got here. One look tells you what everyone is holding that hand, but not the suits. Every look is a risk.',
    ace: 'There’s an ace of spades in your sleeve. There always was. Once a night, swap it for your lower card. If the real one gets shown beside it, you’re caught.',
  },
};
