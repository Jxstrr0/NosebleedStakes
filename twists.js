// Harder careers: reach an ending and you can start again with a twist. No drawing.
//
// A twist lasts the whole career and has to change how you play, not just make the numbers bigger. A good player must
// still be able to get to the top: `node sim/career.js 60 80 good+bus` tries one. None of them lets anyone see your cards.
//
//   does      what's different          play     how to play it
//   table     a changed copy of tonight's table, or the same one. `c` is the career, `top` is true at a final table
//   downstairs  it stops at the door of the top room
//   bare      no edges, ever            strangers  you don't know a look for anyone until you've seen it yourself
//   pin       what goes on the shelf when you reach an ending this way
export const TWISTS = {
  empty: {
    name: 'Empty pockets', bare: true, strangers: true, pin: 'A pocket, inside out',
    bank: 200,
    does: 'You start with one buy-in instead of two. And nobody’s small signs are in your notes, so everyone starts as a blank page.',
    play: 'Your notes are all you’ve got. Watch the hands you’re not in, too.',
  },
  grudges: {
    name: 'Everyone holds a grudge', pin: 'A guest list, all crossed off',
    does: 'All of them play you the way they’d play for revenge. Clean someone out yourself and it’s settled with them, one person a night.',
    play: 'What you know about them is out of date. Tap a face to see how each one has changed.',
    table: (t, c, top) => ({ ...t, grudges: t.people.filter(w => !c.settled.includes(w) && !c.rounds.due[w] && !(top && w === 'ambrose')) }), // upstairs, Ambrose’s table already says how much he fakes. And something from between nights (rounds.js) takes someone’s mind off it for one night
  },
  masks: {
    name: 'They’ve been practising', downstairs: true, pin: 'A very straight face',
    does: 'Everyone downstairs has learned to fake a sign, and half of what you see on a face is a lie.',
    play: 'A lie is held a little too long. Or forget the faces: nobody has learned to fake a bet.',
    table: (t, c, top) => top ? t : { ...t, mood: { ...t.mood, fakes: .5 } }, // upstairs they already have their own ways of lying
  },
  bus: {
    name: 'The last bus', hands: 15, stakes: { small: 4, big: 8, ante: 2, limit: 160 }, downstairs: true, pin: 'A bus transfer, never used',
    does: 'The last bus home goes after 15 hands, so they play for double to fit it all in. Upstairs they’ll wait for you.',
    play: 'Fifteen hands, everything doubled. You can’t sit and wait for good cards, and one bad call can cost you the night.',
    table: (t, c, top) => top ? t : { ...t, hands: TWISTS.bus.hands, stakes: TWISTS.bus.stakes },
  },
};
export const withTwist = (table, c, top) => TWISTS[c.twist]?.table?.(table, c, top) ?? table;
