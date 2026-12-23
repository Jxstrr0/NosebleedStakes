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

// Call when you turn your cards over on purpose after they all let go. It sticks more than a showdown does.
export function noticeShow(memory, hadIt) {
  noticeCards(memory, hadIt);
  memory.heat += ((hadIt ? 0 : .8) - memory.heat) * .45; // "always has it", or "bets with anything"
}

// ---------- the cast ----------

const between = (v, a, b) => Math.max(a, Math.min(b, v));

// strong   how good a hand has to be before they bet it for real (before the flop, after it)
// bluffs   how often they bet with nothing        size   how big they bet, as a share of the pot
// nerve    how much worse than the odds they'll still call (below zero = folds easily)
// joins    how good two cards must be to play at a full table (one on one they play nearly everything)
// trap     how often they hide a great hand by checking
// tip      the one true look you know from years of watching them: 'bluff' unless it says otherwise
// waits    never bets or raises before this street (3 is the last card)
// back     how often they raise someone's bet with nothing, instead of folding
// opens    how often they raise before the flop with nothing much, when nobody else has
// floats   how often they call a bet after the flop with nothing, to take the pot on a later card if you check
// size     can also be worked out from how good their hand is. Only Harpreet: everyone else's size gives nothing away
// hot      what changes while they're angry
export const PEOPLE = {
  dominic: {
    name: 'Dominic', title: 'the big shot', joins: .47,
    strong: [.60, .72], size: 1.2, trap: 0, looks: ['charm', 'still', 'chips', 'away', 'up'], showsOff: .6,
    // Bets big with nothing. The more you fold, the more he does it.
    bluffs: (m, v, again) => (again ? .62 : .34) + between(m.folds - .45, -.25, .3) * .5,
    nerve: m => .02 + trust(m) * -.5,
  },
  renata: {
    name: 'Renata', title: 'the careful one', joins: .58,
    strong: [.62, .74], size: .7, trap: .45, tip: 'weak', looks: ['chips', 'away', 'worry', 'still', 'closed'], showsOff: 0,
    bluffs: () => .02,
    nerve: m => -.10 - trust(m) * .5,
  },
  terry: {
    name: 'Terry', title: 'the copycat', joins: .52,
    strong: [.60, .72], size: .9, trap: .1, looks: ['stare', 'chips', 'charm', 'worry', 'away'], showsOff: .25,
    // Plays the way you've been playing.
    bluffs: (m, v, again) => between(m.heat * (again ? 1.3 : .95), .05, .6),
    nerve: m => -.04 + m.heat * .1 - trust(m) * .5,
  },
  ambrose: {
    name: 'Ambrose', title: 'the boss', joins: .53,
    strong: [.60, .71], size: 1.1, trap: .2, looks: ['charm', 'still', 'up', 'away', 'closed'], showsOff: 0, fakes: .3,
    // Uses your habits: bluffs people who fold, and stops bluffing people who don't.
    bluffs: (m, v, again) => between((again ? .45 : .27) + (m.folds - .4) * .9, .04, .7),
    // Folds to people who only bet when they have it, calls people who don't.
    nerve: m => between((.6 - m.honest) * .25, -.08, .08) - trust(m) * .7,
  },
  dot: {
    name: 'Dot', title: 'the coat check', joins: .36, tip: 'strong',
    strong: [.66, .76], size: .5, trap: 0, looks: ['charm', 'worry', 'up', 'chips', 'closed'], showsOff: 0,
    // Came to see cards. Hardly ever lets go, whatever you've been doing, and hardly ever bluffs.
    bluffs: () => .03,
    nerve: () => .16,
  },
  marcel: {
    name: 'Marcel', title: 'the cook', joins: .54,
    strong: [.61, .73], size: .8, trap: 0, looks: ['stare', 'still', 'away', 'worry', 'up'], showsOff: .3,
    bluffs: () => .1,
    nerve: m => -.05 - trust(m) * .5,
    // Lose him a real pot and he plays like this for a few hands. crowd.js keeps track of his temper.
    hot: { joins: .34, strong: [.55, .64], size: 1.3, bluffs: () => .6, nerve: () => .1 },
  },
  odette: {
    name: 'Odette', title: 'all or nothing', joins: .55,
    strong: [.62, .72], size: [.9, 99], trap: 0, looks: ['still', 'charm', 'closed', 'stare', 'chips'], showsOff: .4,
    // After the flop she bets everything or she doesn't bet.
    bluffs: (m, v) => v.street ? .2 : .12,
    nerve: m => -.04 - trust(m) * .5,
  },
  penny: {
    name: 'Mr. Penny', title: 'the patient one', joins: .53,
    strong: [.62, .72], size: .55, trap: .9, tip: 'strong', looks: ['away', 'closed', 'charm', 'chips', 'worry'], showsOff: 0,
    // Backwards: checks when he has it, and makes small bets when he doesn't.
    bluffs: () => .42,
    nerve: m => -.05 - trust(m) * .5,
  },
  lorne: {
    name: 'Lorne', title: 'the grain farmer', joins: .5, waits: 3, tip: 'strong',
    strong: [.62, .72], size: 1.1, trap: 0, looks: ['up', 'still', 'chips', 'charm', 'away'], showsOff: 0,
    // Only checks and calls until the last card, whatever he's holding. Then he bets, and he has it.
    bluffs: () => .03,
    nerve: m => -.02 - trust(m) * .4,
  },
  tanner: {
    name: 'Tanner', title: 'off the rigs', joins: .44,
    strong: [.60, .72], size: .8, trap: 0, looks: ['charm', 'stare', 'up', 'worry', 'chips'], showsOff: .5, back: .7,
    // Leaves you alone if you check. Bet, and he'd sooner raise with nothing than fold.
    bluffs: () => .06,
    nerve: () => -.03,
  },
  // Only in town on a special night (nights.js). He isn't from here, so he never takes anything personally (rivals.js).
  cal: {
    name: 'Cal', title: 'the high roller', joins: .34,
    strong: [.58, .68], size: 1.3, trap: 0, looks: ['charm', 'up', 'still', 'stare', 'chips'], showsOff: .5,
    // Plays nearly everything and bets big, sometimes with nothing. Losing money doesn't bother him.
    bluffs: () => .3,
    nerve: () => .06,
  },
  konstantin: {
    name: 'Konstantin', title: 'the grain man', joins: .5, floats: .6,
    strong: [.62, .73], size: .9, trap: .1, looks: ['still', 'up', 'charm', 'closed', 'away'], showsOff: 0,
    // No pot bothers him. He calls you with nothing, and the first time you check, it's his.
    bluffs: () => .04,
    nerve: m => .02 - trust(m) * .3,
  },
  marek: {
    name: 'Marek', title: 'the window maker', joins: .52,
    strong: [.60, .72], size: .7, trap: 0, looks: ['charm', 'chips', 'up', 'worry', 'still'], showsOff: 0,
    // Leaves a pot alone until everyone has checked. Then he takes it, whatever he's holding.
    bluffs: (m, v) => unwanted(v) ? .95 : .02,
    nerve: m => -.05 - trust(m) * .5,
  },
  ioana: {
    name: 'Ioana', title: 'sold her company', joins: .38, opens: .55, tip: 'weak',
    strong: [.58, .73], size: [1.1, .7], trap: 0, looks: ['charm', 'away', 'closed', 'chips', 'up'], showsOff: .4,
    // Plays nearly every hand and raises first. Miss the flop, and she shrugs and lets go.
    bluffs: () => .03,
    nerve: m => -.13 - trust(m) * .4,
  },
  marivic: {
    name: 'Marivic', title: 'the night nurse', joins: .5,
    strong: [.60, .72], size: .75, trap: 0, looks: ['closed', 'worry', 'stare', 'charm', 'away'], showsOff: .4,
    // One try. She'll bet the flop with nothing, but never the next card.
    bluffs: (m, v) => v.street === 1 ? .8 : 0,
    nerve: m => -.04 - trust(m) * .5,
  },
  harpreet: {
    name: 'Harpreet', title: 'the bridge engineer', joins: .53,
    strong: [.60, .70], size: good => between(.35 + (good - .5) * 2.4, .35, 1.4), trap: 0, looks: ['chips', 'up', 'still', 'stare', 'worry'], showsOff: 0,
    // Builds every bet to suit the hand: a small one for nothing, a big one for the real thing.
    bluffs: () => .4,
    nerve: m => -.03 - trust(m) * .5,
  },
  elaine: {
    name: 'Elaine', title: 'the math teacher', joins: .52,
    strong: [.61, .72], size: .75, trap: .1, looks: ['stare', 'closed', 'chips', 'still', 'charm'], showsOff: 0,
    // It's all about the price, whoever's asking. She calls a small bet and folds to a big one.
    bluffs: () => .08,
    nerve: (m, v) => v.street ? cheap(v) ? .22 : -.2 : -.04,
  },
};

// Everyone still in has checked, and it's down to them.
const unwanted = v => v.street > 0 && !v.facingBet && v.log.filter(m => m.street === v.street).length >= v.foes;
// A bet of two thirds of the pot or less.
export const cheap = v => v.toCall <= (v.pot - v.toCall) * .67;

// Bet rarely and they believe you. Bet all the time and they stop.
const trust = m => between(.24 - .6 * m.heat, 0, .24);

// ---------- deciding ----------

// Returns { type, to, mind }. `view` is from viewFor(). `story` is a small object kept for one hand.
// `mood` is what the table itself does to people, see TABLES in crowd.js. `mood.hot` means this person is angry, and
// `mood.grudge` is what's different when they're here for you (rivals.js).
export function decide(who, view, memory, story, random, tries = 70, mood = {}) {
  const can = view.can, late = view.street > 0;
  const p = { ...PEOPLE[who], ...mood.grudge, ...mood.hot && PEOPLE[who].hot };
  const extra = view.foes - 1, full = view.seated > 2; // more than one person to beat
  const good = chance(view.cards, view.board, random, tries);
  const share = Array.isArray(p.size) ? p.size[late ? 1 : 0] : typeof p.size === 'function' ? p.size(good) : p.size;
  const odds = view.toCall / (view.pot + view.toCall);
  const has = good > p.strong[late ? 1 : 0] + Math.min(extra, 2) * .03;
  const calm = view.raises < 2; // nobody re-raises forever

  if (view.street < p.waits) { if (has) return { type: can.check ? 'check' : 'call', mind: 'strong' }; }
  else if (has) {
    // Hiding a great hand: check now, spring it when you bet.
    if (late && can.check && view.street < 3 && !story.trapped && random() < p.trap + (mood.trap ?? 0)) { story.trapped = true; return { type: 'check', mind: 'strong' }; }
    if (can.raise && (calm || good > .9)) return { ...bet(view, share, random), mind: 'strong' };
    return { type: can.check ? 'check' : 'call', mind: 'strong' };
  }
  // Betting with nothing. Someone who fired once with nothing will often fire again.
  const nothing = good < (late ? .46 : .5), back = p.back && view.facingBet, quiet = view.street < p.waits;
  // With several people in, bluffs get called more, so everyone tries fewer of them.
  const taking = story.floated < view.street && can.check, opens = p.opens && !late && !view.raises; // what a float was for, and raising first
  const dare = (back ? p.back : taking ? .95 : opens ? p.opens : p.bluffs(memory, view, story.bluffing) * (can.check ? 1 : .35)) * (mood.bluffs ?? 1) * .72 ** extra;
  if (nothing && !quiet && can.raise && view.raises < (view.street && !back ? 1 : 2) && random() < dare) {
    story.bluffing = true;
    return { ...bet(view, share, random), mind: 'bluff' };
  }
  story.bluffing = false;
  if (can.check) return { type: 'check', mind: nothing ? 'weak' : 'medium' };
  // At a full table, most hands aren't worth playing. That's what gets it down to two or three people.
  if (full && !late && good < p.joins - (mood.loose ?? 0) - (view.toCall < view.big ? .06 : 0) + (view.raises ? .06 : 0)) return { type: 'fold', mind: 'weak' };
  const real = extra ? chance(view.cards, view.board, random, tries, view.foes) : good;
  if (nothing && p.floats && late && view.street < 3 && view.foes === 1 && random() < p.floats) { story.floated = view.street; return { type: 'call', mind: 'weak' }; }
  // A bet from you is worth more than a random hand, so they mark their own chances down.
  // `respect` is how seriously a table takes a bet after the flop.
  // Once you bet nearly every hand, they stop doing that and start calling you.
  const fedUp = Math.max(0, memory.heat - .5) * .45;
  if (real - (.06 + (late ? mood.respect ?? 0 : 0)) / view.foes + (p.nerve(memory, view) + fedUp + (mood.nerve ?? 0)) / view.foes > odds) return { type: 'call', mind: nothing ? 'weak' : 'medium' };
  return { type: 'fold', mind: 'weak' };
}

// The size is picked the same way for real bets and bluffs. (Harpreet is the one exception, and his notes say so.) What a bluff does to it comes after, in manner().
export function bet(view, share, random) {
  const { raise } = view.can, level = view.put + view.toCall;
  const size = (view.pot + view.toCall) * share * (.85 + random() * .3);
  let to = Math.round(level + size);
  if (to > raise.max * .85) to = raise.max; // close enough to all in, so go all in
  return { type: 'raise', to: between(to, raise.min, raise.max) };
}

// ---------- the face ----------

// Each run, shuffle what a person's looks mean. Three mean something and two never do. All five turn up at random as well.
export function newTells(who, random) {
  const l = [...PEOPLE[who].looks];
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return { bluff: l[0], strong: l[1], weak: l[2], fidgets: l.slice(3) };
}

export const CLEAR = .5; // how often the true look shows
const STRAY = .7;         // the rest of the time, how often it's one of their five at random, meaning nothing. Otherwise a plain face

// What shows on their face for a given mind: { look, long }. look is '' for a plain face.
// `long` marks a look held a little too long, which is how Ambrose's fakes give themselves away.
// `fakes` is how often they fake one, if the table changes that.
export function showFace(who, mind, tells, random, clear = CLEAR, fakes = PEOPLE[who].fakes) {
  const p = PEOPLE[who];
  if (fakes && (mind === 'bluff' || mind === 'strong') && random() < fakes)
    return { look: tells[mind === 'bluff' ? 'strong' : 'bluff'], long: true };
  if (mind !== 'medium' && random() < clear) return { look: tells[mind], long: false };
  return { look: random() < STRAY ? p.looks[Math.floor(random() * p.looks.length)] : '', long: false };
}
// How likely a look is when they're up to something. For the pretend players in sim/, and it has to match showFace.
export function lookOdds(mind, look, tells, clear = CLEAR) {
  const rest = mind === 'medium' ? 1 : 1 - clear; return rest * (look ? STRAY / 5 : 1 - STRAY) + (mind !== 'medium' && look === tells[mind] ? clear : 0);
}

// ---------- how they bet ----------

// Bluffing changes how a person bets, a little and only some of the time: 'big' or 'small' bets for them, or 'slow' or 'quick'
// to make one. Everyone has one, it's shuffled for each career like the looks, and it stays put. It's worked out from the looks,
// so careers saved before this have one too. People whose size already follows their own rule show it in their timing.
export function leanOf(who, tells) {
  const l = PEOPLE[who].looks, at = look => l.indexOf(look), one = at(tells.fidgets[0]) < at(tells.fidgets[1]), two = at(tells.bluff) < at(tells.strong), { size } = PEOPLE[who];
  return typeof size === 'number' && two ? one ? 'big' : 'small' : one ? 'slow' : 'quick';
}
export const LEANS = .5;  // how often a bluff shows it
const CHANCE = .12;       // how often anyone is slow, or quick, for no reason at all. The same for a bet that's a little big or small
const FELT = { big: 1.3, small: .7 }; // bigger than this and waiting for a hand to call their big bluffs with starts to pay too well (the late shift)

// How likely a bet's size or pace is when it's a bluff, or a real one. For sim/, and it has to match manner().
export const betOdds = (mind, seen, kinds, lean) => { const slips = mind === 'bluff' && kinds.includes(lean) ? LEANS : 0; return (1 - slips) * (seen ? CHANCE : 1 - 2 * CHANCE) + (seen && seen === lean ? slips : 0); };
// Changes a move that's already been decided, never whether to make it: { to, size, pace }. size and pace are '' for the usual.
export function manner(who, a, view, tells, random) {
  const lean = leanOf(who, tells), slip = a.mind === 'bluff' && random() < LEANS, x = random(), y = random();
  const by = kinds => (slip && kinds.includes(lean) ? lean : (kinds[0] === 'big' ? x : y) < CHANCE ? kinds[0] : (kinds[0] === 'big' ? x : y) > 1 - CHANCE ? kinds[1] : '');
  let size = by(['big', 'small']), { to } = a; const pace = by(['slow', 'quick']);
  if (a.type !== 'raise' || typeof PEOPLE[who].size !== 'number' || to >= view.can.raise.max) size = '';
  if (size) { const level = view.put + view.toCall, { min, max } = view.can.raise, was = to; to = between(Math.round(level + (to - level) * FELT[size]), min, max); if (to === was || to === max) size = '', to = was; }
  return { to, size, pace };
}

// Some people can't help showing you the bluff you just folded to.
export const showsBluff = (who, random) => random() < PEOPLE[who].showsOff;
