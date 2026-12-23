// A small goal for each night, with a little money for doing it. The night crew puts it up, so missing one costs you
// nothing. What it pays is `tip` in ROOMS (career.js). No drawing.
//
// A goal is only ever judged once a hand is over, from what everyone at the table saw: who won, who left, and cards
// that were turned up. (Your own cards count too, since you know them.) It never hints at what somebody is holding.
import { randomFrom, score, handKind } from './rules.js';
import { PEOPLE } from './players.js';

const nothing = (cards, board) => handKind(score([...cards, ...board])) === handKind(score(board)); // no better than what's on the table
const won = r => r.winners.includes(0);

// Only goals that are good poker at that table are offered there. `at` lists the tables a goal suits, by their names
// in crowd.js. With no `at` it suits any table, so a new one works without touching this file.
//   text   what you have to do. `who` is a name, `$` turns chips into dollars
//   hit    did that hand do it? n: the night, r: how the hand ended, g: the hand, goal: tonight's goal
//   fits   can it be done with these people? Left out, it always can
//   who    it's about one person at the table         need   how many hands it takes, if more than one
export const GOALS = {
  bluff: { at: ['regulars', 'quiet', 'fuses'], fits: people => !people.includes('dot'), text: () => 'Win a pot with nothing',
    how: 'Bet after the flop with no pair of your own, and get everyone to let go.',
    hit: (n, r, g) => won(r) && !r.shown && n.betOn[0] > 0 && nothing(g.cards[0], g.board) },
  catch: { at: ['regulars', 'loud', 'fuses', 'prairie'], text: () => 'Catch someone betting with nothing',
    how: 'Stay in against a bet after the flop, and win when the cards are turned up.',
    hit: (n, r, g) => won(r) && r.shown && n.betOn.some((street, i) => i && street > 0 && !g.folded[i] && nothing(g.cards[i], g.board)) },
  quietly: { at: ['quiet', 'waiting', 'regulars'], need: 10, text: () => 'Win ten pots without a showdown',
    how: 'Bet, and get everyone to let go.',
    hit: (n, r) => won(r) && !r.shown && n.betOn[0] >= 0 },
  steam: { at: ['late', 'fuses'], fits: people => people.some(w => PEOPLE[w].hot), text: () => 'Win a pot off someone who’s steaming',
    how: 'A hothead who loses a big pot plays wild for a few hands.',
    hit: (n, r, g, goal) => won(r) && goal.hot.some(i => g.put[i] >= g.house.big * 2) },
  big: { who: true, chips: 48, text: (who, $) => `Take ${$(48)} off ${who} in one hand`,
    how: 'Win a pot with that much of their money in it.',
    hit: (n, r, g, goal) => won(r) && r.winners.length === 1 && g.put[n.people.indexOf(goal.who)] >= 48 },
  knockout: { who: true, text: who => `Knock out ${who}`,
    how: 'Win the hand that sends them home.',
    hit: (n, r, g, goal) => won(r) && r.busted.includes(n.people.indexOf(goal.who)) },
};

// Tonight's goal at a table. It's worked out from the career's seed and the night, so closing the game or looking in
// the lobby again never changes it. Never the same kind twice running,
// and nothing that takes most of a night with only so many `hands`.
export function pickGoal(seed, table, people, last = '', hands = Infinity) {
  const random = randomFrom(seed), pick = list => list[Math.floor(random() * list.length)];
  const id = pick(Object.keys(GOALS).filter(k => k !== last && !(GOALS[k].need > hands / 2) && (!GOALS[k].at || GOALS[k].at.includes(table)) && (GOALS[k].fits?.(people) ?? true)));
  return { id, who: GOALS[id].who ? pick(people) : '', count: 0, hot: [], done: false };
}
export const goalText = (goal, dollars) => GOALS[goal.id].text(PEOPLE[goal.who]?.name, dollars);

// Call when a hand is over. True if that was the one that did it.
export function checkGoal(goal, n) {
  const r = n.outcome; if (goal.done || !r || r.off || r.twin) return false;
  if (GOALS[goal.id].hit(n, r, n.g, goal)) goal.count++;
  goal.hot = n.angry.map((left, i) => left ? i : 0).filter(Boolean); // who starts the next hand steaming
  return goal.done = goal.count >= (GOALS[goal.id].need || 1);
}
