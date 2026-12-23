// The top of the career: the three final tables, what people make of your reputation, and what Ambrose
// has noticed about you. No drawing. The words for the scenes are in story.js.

// Your reputation picks the table. Same shape as TABLES in crowd.js. One extra mood:
//   fakes  how often everyone here puts on a false look. Always held a little too long, so you can catch it
// and `brings`, if they sit down with more chips than usual.
// Nobody up here sees more than anyone downstairs: their own cards and what's in the open.
export const FINALS = {
  clean: { name: 'The straight table', people: ['renata', 'ambrose', 'dominic'], mood: { respect: .13, fakes: 0 },
    about: 'You were invited, so they play you straight. No false signs tonight, not even from Ambrose. What you see is true, and the poker is hard.' },
  crooked: { name: 'The crooked table', people: ['dominic', 'ambrose', 'terry'], mood: { bluffs: 1.5, loose: .05, respect: .08, fakes: .5 },
    about: 'Everyone up here got in the way you did. Half of what their faces tell you is a lie, so trust the bets. A lie is held a little too long.' },
  between: { name: 'The cold table', people: ['renata', 'ambrose', 'terry'], mood: { bluffs: 1.2, loose: -.02, respect: .08, fakes: .25 }, brings: 200,
    about: 'Nobody knows what you are, so nobody trusts you. They brought as much as you did, and anyone might fake a sign. This is the hardest seat in the building.' },
};

// What Ambrose has noticed, or '' if nothing stands out yet. `m` is his memory of you, the same one he plays
// by, so what he says is true and changing it changes how he plays you. The words are in looks.js.
export function habit(m) {
  if (m.faced >= 8 && m.folds > .58) return 'folds';
  if (m.heat > .5) return 'wild';
  if (m.shown >= 3 && m.honest > .78) return 'honest';
  if (m.faced >= 8 && m.heat < .14) return 'quiet';
  return '';
}

// What the room shows. The camera is tonight's risk: it turns as you make crooked moves. The guard is your
// reputation: out of sight, relaxed by the window, or close and watching you.
export function watching(career) {
  const moves = Math.max(0, career.danger), known = career.standing; // danger is how closely you're watched, the same number that sets the odds of being caught
  const camera = Math.min(1, moves / 2);
  const guard = moves >= 3 || known === 'crooked' && moves ? 'close' : known === 'crooked' || career.caught[career.room?.id] ? 'watching' : known === 'clean' ? 'easy' : '';
  return { camera, guard };
}
