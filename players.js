// The people across the table. No drawing here, only what they do and what shows on their face.
//
// Two promises, both tested:
//   1. They never cheat. decide() gets viewFor() from rules.js: their own cards and what's in the open.
//   2. The truth comes first. decide() says what they're really doing (the "mind"), and only
//      then does showFace() pick a look from it.
import { chance } from './rules.js';

// What someone can be up to:
//   strong  has it          bluff  betting with nothing
//   weak    ready to let go  medium in between, nothing to read

// ---------- what they've seen you do ----------

// Everyone starts with the same guess about you, then learns from what you do in the open.
export const newMemory = () => ({ heat: .3, folds: .4, honest: .6, bets: 0, shown: 0, faced: 0 });

// Call after each of the player's moves. `facing` is true if there was a bet to answer.
export function noticeMove(memory, type, facing) {
  const drift = (key, hit, rate) => { memory[key] += (hit - memory[key]) * rate; };
  drift('heat', type === 'raise' ? 1 : 0, .1);        // how often you bet or raise
  if (type === 'raise') memory.bets++;
  if (facing) { drift('folds', type === 'fold' ? 1 : 0, .12); memory.faced++; } // how often you give up to a bet
}
// Call when your cards were turned up after you had bet. `hadIt` is true if the bet was a real one.
export function noticeCards(memory, hadIt) {
  memory.honest += ((hadIt ? 1 : 0) - memory.honest) * .3;
  memory.shown++;
}

// ---------- the cast ----------

const between = (v, a, b) => Math.max(a, Math.min(b, v));

// strong   how good a hand has to be before they bet it for real (before the flop, after it)
// bluffs   how often they bet with nothing        size   how big they bet, as a share of the pot
// nerve    how much worse than the odds they'll still call (below zero = folds easily)
// trap     how often they hide a great hand by checking
export const PEOPLE = {
  dominic: {
    name: 'Dominic', title: 'the big shot',
    strong: [.60, .72], size: 1.2, trap: 0, looks: ['charm', 'still', 'chips', 'away', 'frown'], showsOff: .6,
    // Bets big with nothing. The more you fold, the more he does it.
    bluffs: (m, v, again) => (again ? .62 : .34) + between(m.folds - .45, -.25, .3) * .5,
    nerve: m => .02 + trust(m) * -.5,
  },
  renata: {
    name: 'Renata', title: 'the careful one',
    strong: [.62, .74], size: .7, trap: .45, looks: ['chips', 'away', 'press', 'still', 'glasses'], showsOff: 0,
    bluffs: () => .02,
    nerve: m => -.10 - trust(m) * .5,
  },
  terry: {
    name: 'Terry', title: 'the copycat',
    strong: [.60, .72], size: .9, trap: .1, looks: ['stare', 'chips', 'charm', 'press', 'away'], showsOff: .25,
    // Plays the way you've been playing.
    bluffs: (m, v, again) => between(m.heat * (again ? 1.3 : .95), .05, .6),
    nerve: m => -.04 + m.heat * .1 - trust(m) * .5,
  },
  ambrose: {
    name: 'Ambrose', title: 'the boss',
    strong: [.60, .71], size: 1.1, trap: .2, looks: ['charm', 'still', 'frown', 'away', 'glasses'], showsOff: 0, fakes: .3,
    // Uses your habits: bluffs people who fold, and stops bluffing people who don't.
    bluffs: (m, v, again) => between((again ? .45 : .27) + (m.folds - .4) * .9, .04, .7),
    // Folds to people who only bet when they have it, calls people who don't.
    nerve: m => between((.6 - m.honest) * .25, -.08, .08) - trust(m) * .7,
  },
};

// Bet rarely and they believe you. Bet all the time and they stop.
const trust = m => between(.24 - .6 * m.heat, 0, .24);

// ---------- deciding ----------

// Returns { type, to, mind }. `view` is from viewFor(). `story` is a small object kept for one hand.
export function decide(who, view, memory, story, random, tries = 70) {
  const p = PEOPLE[who], can = view.can, late = view.street > 0;
  const good = chance(view.cards, view.board, random, tries);
  const odds = view.toCall / (view.pot + view.toCall);
  const has = good > p.strong[late ? 1 : 0];
  const calm = view.raises < 2; // nobody re-raises forever

  if (has) {
    // Hiding a great hand: check now, spring it when you bet.
    if (late && can.check && view.street < 3 && !story.trapped && random() < p.trap) { story.trapped = true; return { type: 'check', mind: 'strong' }; }
    if (can.raise && (calm || good > .9)) return { ...bet(view, p.size, random), mind: 'strong' };
    return { type: can.check ? 'check' : 'call', mind: 'strong' };
  }
  // Betting with nothing. Someone who fired once with nothing will often fire again.
  const nothing = good < (late ? .46 : .5);
  if (nothing && can.raise && view.raises < (view.street ? 1 : 2) && random() < p.bluffs(memory, view, story.bluffing) * (can.check ? 1 : .35)) {
    story.bluffing = true;
    return { ...bet(view, p.size, random), mind: 'bluff' };
  }
  story.bluffing = false;
  if (can.check) return { type: 'check', mind: nothing ? 'weak' : 'medium' };
  // A bet from you is worth more than a random hand, so they mark their own chances down a little.
  // Once you bet nearly every hand, they stop doing that and start calling you.
  const fedUp = Math.max(0, memory.heat - .5) * .45;
  if (good - .06 + p.nerve(memory) + fedUp > odds) return { type: 'call', mind: nothing ? 'weak' : 'medium' };
  return { type: 'fold', mind: 'weak' };
}

// The size is picked the same way for real bets and bluffs, so it never gives anything away.
export function bet(view, share, random) {
  const { raise } = view.can, level = view.put + view.toCall;
  const size = (view.pot + view.toCall) * share * (.85 + random() * .3);
  let to = Math.round(level + size);
  if (to > raise.max * .85) to = raise.max; // close enough to all in, so go all in
  return { type: 'raise', to: between(to, raise.min, raise.max) };
}

// ---------- the face ----------

// Each run, shuffle what a person's looks mean. Three mean something and two are just fidgets.
export function newTells(who, random) {
  const l = [...PEOPLE[who].looks];
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return { bluff: l[0], strong: l[1], weak: l[2], fidgets: l.slice(3) };
}

export const CLEAR = .85; // how often the true look shows

// What shows on their face for a given mind: { look, long }. look is '' for a plain face.
// `long` marks a look held a little too long, which is how Ambrose's fakes give themselves away.
export function showFace(who, mind, tells, random, clear = CLEAR) {
  const p = PEOPLE[who], fidget = () => tells.fidgets[Math.floor(random() * tells.fidgets.length)];
  if (p.fakes && (mind === 'bluff' || mind === 'strong') && random() < p.fakes)
    return { look: tells[mind === 'bluff' ? 'strong' : 'bluff'], long: true };
  if (mind !== 'medium' && random() < clear) return { look: tells[mind], long: false };
  const x = random(); // the rest of the time: a fidget, a plain face, or now and then the wrong look
  if (x < .5) return { look: fidget(), long: false };
  if (x < .9) return { look: '', long: false };
  return { look: p.looks[Math.floor(random() * p.looks.length)], long: false };
}

// Some people can't help showing you the bluff you just folded to.
export const showsBluff = (who, random) => random() < PEOPLE[who].showsOff;
