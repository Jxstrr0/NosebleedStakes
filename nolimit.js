// How the people play ordinary no-limit hold'em with deep stacks. decide() in players.js was built for small, capped
// pots, where a pair is often worth everything. Here a hand can cost 100 big blinds, so they think about where
// they sit, what the others' bets say, the price, and what would call them.
//
// The same promise as players.js: they get viewFor() and nothing else, so they know their own cards and what happened
// in the open. The truth comes first (the "mind"), and faces and timing are picked from it afterwards.
import { score } from './rules.js';

const between = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- two cards ----------

// How good two cards are to start with: a share of all hands, so .05 means "in the best 5%".
const early = (a, b) => {
  const hi = Math.max(a >> 2, b >> 2), lo = Math.min(a >> 2, b >> 2), pts = r => r === 12 ? 10 : r === 11 ? 8 : r === 10 ? 7 : r === 9 ? 6 : (r + 2) / 2, gap = hi - lo - 1;
  if (hi === lo) return Math.max(5, pts(hi) * 2) + hi * .01;
  return pts(hi) + ((a & 3) === (b & 3) ? 2 : 0) - [0, 1, 2, 4][Math.min(gap, 3)] - (gap > 3 ? 1 : 0) + (gap < 2 && hi < 10 ? 1 : 0) + hi * .02 + lo * .01;
};
const PLACE = new Float32Array(52 * 52);
{ const all = []; for (let a = 0; a < 52; a++) for (let b = 0; b < a; b++) all.push([early(a, b), a, b]); all.sort((x, y) => y[0] - x[0]); all.forEach(([, a, b], i) => { PLACE[a * 52 + b] = PLACE[b * 52 + a] = (i + 1) / all.length; }); }
export const place = ([a, b]) => PLACE[a * 52 + b];

// ---------- the people ----------

// plays   share of hands they'll put money in with, before the flop     opens  share they raise with when nobody has
// again   share they raise a raise with                                 fires  how often they bet with nothing when it's checked to them
// more    how often they keep going with it on the next card            calls  how much worse than the price they'll still pay (below zero = folds easily)
// size    their bets after the flop, as a share of the pot               trap   how often they check a great hand
// back    how often they raise a bet with nothing                       floats how often they call the flop with nothing, to take it later
// only    a street they need to reach before they bet
// Marivic's `more: 0` means a bluff on the flop is never kept up on the turn. Once she's checked, she may try again on the river.
export const STYLE = {
  dominic:    { plays: .40, opens: .30, again: .09, fires: .62, more: .8, calls: .03, size: .85, trap: 0, back: .10 },
  renata:     { plays: .17, opens: .13, again: .03, fires: .22, more: .12, calls: -.03, size: .6, trap: .3 },
  terry:      { plays: .30, opens: .20, again: .06, fires: .38, more: .35, calls: 0, size: .66, trap: .1, copies: true },
  ambrose:    { plays: .29, opens: .24, again: .09, fires: .48, more: .45, calls: 0, size: .7, trap: .15, back: .08 },
  dot:        { plays: .42, opens: .05, again: .015, fires: .04, more: 0, calls: .13, size: .45, trap: 0 },
  marcel:     { plays: .28, opens: .20, again: .05, fires: .35, more: .25, calls: 0, size: .7, trap: 0, hot: { plays: .52, opens: .40, again: .14, fires: .75, more: .7, calls: .09, size: 1 } },
  odette:     { plays: .25, opens: .20, again: .08, fires: .34, more: .4, calls: 0, size: 1.25, trap: 0 },
  penny:      { plays: .25, opens: .14, again: .03, fires: .45, more: .2, calls: 0, size: .4, trap: .75 },
  lorne:      { plays: .32, opens: .06, again: .02, fires: .03, more: 0, calls: .03, size: .8, trap: 0, only: 3 },
  tanner:     { plays: .40, opens: .24, again: .12, fires: .25, more: .3, calls: .01, size: .75, trap: 0, back: .28 },
  cal:        { plays: .58, opens: .38, again: .12, fires: .6, more: .5, calls: .07, size: 1, trap: 0, back: .08 },
  konstantin: { plays: .33, opens: .20, again: .06, fires: .3, more: .4, calls: .02, size: .75, trap: .1, floats: .4 },
  marek:      { plays: .27, opens: .19, again: .05, fires: .06, more: .15, calls: 0, size: .6, trap: 0, unwanted: .85 },
  ioana:      { plays: .46, opens: .42, again: .09, fires: .12, more: .1, calls: -.04, size: .6, trap: 0 },
  marivic:    { plays: .28, opens: .21, again: .05, fires: .8, more: 0, calls: 0, size: .55, trap: 0 },
  harpreet:   { plays: .27, opens: .20, again: .05, fires: .4, more: .35, calls: 0, size: good => between(good * 1.1, .33, 1), trap: 0 },
  elaine:     { plays: .27, opens: .20, again: .05, fires: .32, more: .25, calls: 0, size: .6, trap: .1, price: true },
};

// How they change when they're here for you. The words are in GRUDGES (rivals.js), and the two have to say the same thing.
export const REMATCH = {
  dominic: { size: 1.4 }, renata: { fires: .55, more: .4, trap: .1 }, terry: { opens: .28, again: .1, fires: .6, more: .55 }, ambrose: {},
  dot: { opens: .16, fires: .5, more: .4 }, marcel: { fires: .7, more: .6, size: .85 }, odette: { size: .65, fires: .5, trap: .1 }, penny: { trap: 0, fires: .08, size: .8 },
  lorne: { only: 0, fires: .15 }, tanner: { back: .6, size: 1 }, konstantin: { floats: .75, size: 1 }, marek: { fires: .5, more: .4, unwanted: 0 },
  ioana: { fires: .5, more: .55, calls: .01 }, marivic: { more: .7 }, harpreet: { size: .66 }, elaine: { price: 'big' },
};
// Good all-round poker. A room's level moves everyone toward it, or away from it lower down (climb.js), where people also pay too much to see your cards. Their own habits stay.
const SOUND = { plays: .27, opens: .22, again: .07, fires: .45, more: .4, calls: 0, size: .66, trap: .15 };
const atLevel = (p, level) => { if (level) for (const k in SOUND) if (typeof p[k] === 'number') p[k] = Math.max(k === 'calls' ? -.1 : 0, p[k] + (SOUND[k] - p[k]) * level); if (level < 0) p.calls -= level * .11; return p; };

// ---------- what the others might have ----------

// A hand's worth on this board, for putting hands in order. A big draw counts for about a pair while cards are still to come.
function rate(h, board) {
  let v = score([...h, ...board]); if (board.length === 5 || v >= 2e6) return v;
  const suits = [0, 0, 0, 0]; let ranks = 0; for (const c of [...h, ...board]) { suits[c & 3]++; ranks |= 1 << (c >> 2); }
  if (suits.includes(4)) v = Math.max(v, 1.02e6); else for (let r = 1; r < 9; r++) if ((ranks >> r & 15) === 15) { v = Math.max(v, 1.01e6); break; }
  return v;
}
// How wide someone is, from what they did before the flop: a share of all hands.
function width(view, seat, heat) {
  let raises = 0, w = 1; for (const m of view.log) { if (m.street) break; if (m.type === 'raise') raises++; if (m.seat === seat && (m.type === 'raise' || m.type === 'call')) w = Math.min(w, m.type === 'raise' ? [1, .24, .07, .035, .025][Math.min(raises, 4)] : [.55, .34, .10, .04, .03][Math.min(raises, 4)]); }
  return between(w * (1 + Math.max(0, heat - .4) * 5), .02, 1);
}
const used = new Uint8Array(52), seven = new Array(7);
// For each person still in: some hands they could have, best first. Bets cut away most of the bad ones, big bets more of them.
// `memory` is what they've seen of whoever is betting: someone caught with nothing, or always betting, gets believed less.
// `skip` leaves out one person's bet on this street, for a pretend player who weighs that bet up itself (sim/deep.js).
export function guess(view, foes, memory, random, n = 26, skip = -1) {
  const { heat } = memory, lies = between(.22 + (heat - .3) * .9 + (.6 - memory.honest) * .5, .06, .8);
  used.fill(0); for (const c of view.cards) used[c] = 1; for (const c of view.board) used[c] = 1;
  return foes.map(seat => {
    const about = seat === view.bettor || foes.length === 1 ? heat : .3, w = width(view, seat, about), hands = [];
    for (let k = 0; hands.length < n && k < 4000; k++) { const a = Math.floor(random() * 52), b = Math.floor(random() * 52); if (a !== b && !used[a] && !used[b] && PLACE[a * 52 + b] <= w) hands.push([a, b]); }
    if (!hands.length) hands.push([0, 1].map(() => { let c; do c = Math.floor(random() * 52); while (used[c]); used[c] = 1; return c; }));
    if (!view.street) return hands;
    // What they did after the flop, one street at a time.
    let list = hands.map(h => ({ h, v: rate(h, view.board) })).sort((a, b) => b.v - a.v).map(x => x.h);
    for (const m of view.log) if (m.street && m.seat === seat && !(seat === skip && m.street === view.street && m.type !== 'call') && (m.type === 'raise' || m.type === 'bet' || m.type === 'call')) {
      const loose = Math.max(0, about - .4) * .7, keep = between((m.type === 'call' ? .68 : m.type === 'raise' ? .34 : .52 - .06 * (m.street - 1)) + loose, .2, 1), cut = Math.max(3, Math.ceil(list.length * keep)), bluffs = m.type === 'call' ? 0 : Math.round(cut * (seat === view.bettor || foes.length === 1 ? lies : .22));
      list = [...list.slice(0, cut), ...list.slice(cut).filter((_, i, l) => i >= l.length - bluffs)];
    }
    return list;
  });
}
// My share of the pot against those hands. `top` looks only at the best part of them: the ones that would call.
export function against(view, lists, random, tries, top = 1) {
  let won = 0, n = 0; used.fill(0); for (const c of view.cards) used[c] = 1; for (const c of view.board) used[c] = 1;
  for (let k = 0; k < tries; k++) {
    const theirs = []; let clash = false;
    for (const l of lists) { const h = l[Math.floor(random() * Math.max(1, Math.ceil(l.length * top)))]; if (used[h[0]] || used[h[1]]) { clash = true; break; } used[h[0]] = used[h[1]] = 1; theirs.push(h); }
    if (!clash) {
      const drawn = []; for (let j = 0; j < 5; j++) if (j < view.board.length) seven[j] = view.board[j]; else { let c; do c = Math.floor(random() * 52); while (used[c]); used[c] = 1; drawn.push(c); seven[j] = c; }
      seven[5] = view.cards[0]; seven[6] = view.cards[1]; const mine = score(seven); let ties = 1, lost = false;
      for (const h of theirs) { seven[5] = h[0]; seven[6] = h[1]; const s = score(seven); if (s > mine) { lost = true; break; } if (s === mine) ties++; }
      if (!lost) won += 1 / ties; n++; for (const c of drawn) used[c] = 0;
    }
    for (const h of theirs) used[h[0]] = used[h[1]] = 0;
  }
  return n ? won / n : .5;
}

// ---------- deciding ----------

const raiseTo = (view, to) => { const { min, max } = view.can.raise; to = Math.round(to); if (to > max * .8) to = max; return { type: 'raise', to: between(to, min, max) }; };
// Same shape as decide() in players.js: { type, to, mind }.
export function decideDeep(who, view, memory, story, random, mood = {}) {
  const p = atLevel({ ...STYLE[who], ...mood.grudge && REMATCH[who], ...mood.hot && STYLE[who].hot }, mood.level ?? 0); if (p.copies) { const h = between(memory.heat / .3, .6, 1.8); p.opens *= h; p.again *= h; p.fires = between(p.fires * h, 0, .8); }
  const wild = mood.bluffs ?? 1, calls = p.calls + (mood.nerve ?? 0) - (mood.respect ?? 0) * .2;
  return view.street ? after(view, memory, story, random, p, wild, calls, mood) : before(view, memory, random, p, wild, calls, mood);
}

function before(view, memory, random, p, wild, calls, mood) {
  const { can, big } = view, mine = place(view.cards), loose = 1 + (mood.loose ?? 0) * 3;
  // Last to act is the best seat, first is the worst. The blinds play every street out of turn.
  const seat = view.seated < 3 ? 1.6 : view.dealer ? 1.3 : view.put >= big ? 1 : view.put ? .85 : .9;
  const strong = mine < .08 ? 'strong' : 'medium', pass = { type: can.check ? 'check' : 'fold', mind: 'weak' };
  if (!view.raises) {
    const limps = Math.max(0, Math.round((view.pot - big * 1.5) / big));
    if (can.raise && mine < p.opens * seat * loose * (limps ? .75 : 1)) return { ...raiseTo(view, big * (2.6 + random() * .7 + limps)), mind: mine < .25 ? strong : 'bluff' };
    return mine < p.plays * seat * loose && can.call ? { type: 'call', mind: 'medium' } : pass;
  }
  const level = view.put + view.toCall, bigs = view.toCall / big, wide = 1 + Math.max(0, memory.heat - .42) * 9; // someone who raises everything stops being believed
  const price = view.toCall / (view.pot + view.toCall), all = view.toCall > 40 * big;
  // Raise again: the best hands, and now and then something further down.
  const best = [0, .035 + p.again * .3, .018, .009][Math.min(view.raises, 3)] * Math.min(wide, 3), bluff = view.raises === 1 && mine > .1 && mine < .4 && random() < p.again * .8 * wild * (view.foes > 1 ? .6 : 1);
  if (can.raise && !all && (mine < best || bluff)) return { ...raiseTo(view, level * (view.dealer ? 2.9 : 3.5) + (view.pot - level * 2 > 0 ? (view.pot - level * 2) * .5 : 0)), mind: bluff ? 'bluff' : 'strong' };
  // Call: the bigger the bet, the better the hand.
  const share = all ? .032 : view.raises > 1 ? .085 * (p.plays / .28) ** .5 : p.plays * .72 * (view.dealer || view.put >= big ? 1.15 : .75) * loose * between(3 / bigs, .25, 1.3) ** .6;
  return mine < share * wide * (1 + calls * 3) * (price < .2 ? 1.5 : 1) ? { type: 'call', mind: strong } : pass;
}

function after(view, memory, story, random, p, wild, calls, mood) {
  const { can, street } = view, foes = [...new Set(view.log.map(m => m.seat).concat([0, 1, 2, 3]))].filter(i => i !== view.seat && view.in[i]);
  const lists = guess(view, foes, memory, random), good = against(view, lists, random, 90), called = against(view, lists, random, 60, .6), alone = foes.length === 1;
  const left = view.most - view.put, size = typeof p.size === 'function' ? p.size(called) : p.size;
  const sized = (share = size) => { const whole = view.pot + view.toCall; return raiseTo(view, view.put + view.toCall + whole * share * (.88 + random() * .24)); };
  const bar = [0, .56, .57, .60][street] + (view.raises ? .12 + .07 * (view.raises - 1) : 0), quiet = street < (p.only ?? 0); // how sure to be before putting more in
  const led = view.log.findLast(m => !m.street && m.type === 'raise')?.seat === view.seat; // raised last before the flop, so a bet now is believable
  if (can.check) {
    if (called > bar && !quiet && can.raise) {
      if (called > .8 && street < 3 && !story.trapped && random() < p.trap + (mood.trap ?? 0)) { story.trapped = true; return { type: 'check', mind: 'strong' }; }
      return { ...sized(), mind: 'strong' };
    }
    const unwanted = p.unwanted && view.log.filter(m => m.street === street).length >= foes.length, nothing = good < .5;
    const draw = street < 3 && good > .28; // something to fall back on
    let dare = (story.floated < street ? .8 : story.bluffing ? p.more : led ? p.fires : p.fires * .55) * wild * (draw ? 1.25 : .85) * (alone ? 1 : .4) * between(.75 + (memory.folds - .3), .6, 1.25);
    if (street === 3 && story.bluffing) dare *= .65; // the last card is where bluffs get called
    if (unwanted) dare = p.unwanted; if (story.bluffing === false && street > 1 && !unwanted && !(story.floated < street)) dare *= .5;
    if (nothing && !quiet && can.raise && left > view.pot * .4 && random() < dare) { story.bluffing = true; return { ...sized(), mind: 'bluff' }; }
    story.bluffing = false; return { type: 'check', mind: called > bar ? 'strong' : nothing ? 'weak' : 'medium' };
  }
  const price = view.toCall / (view.pot + view.toCall), bet = view.toCall / Math.max(1, view.pot - view.toCall);
  if (called > bar + .06 && can.raise && !quiet && view.raises < 3) return { ...sized(Math.min(1, size + .1)), mind: 'strong' };
  // Raising with nothing: mostly with a draw, rarely with a lot of people about.
  if (p.back && alone && street < 3 && view.raises < 2 && can.raise && good < .45 && left > view.pot && random() < p.back * wild * (good > .25 ? 1.4 : .5)) { story.bluffing = true; return { ...sized(.8), mind: 'bluff' }; }
  // Chips can still go in later, so a hand that's behind now needs a better price early, and a draw can take a little worse.
  const later = street < 3 ? (good < price + .1 && good > .25 ? -.02 : .015) : 0, stubborn = p.price ? ((bet < .6) === (p.price !== 'big') ? .07 : -.06) : 0;
  if (p.floats && alone && street < 3 && good < .4 && bet < .9 && random() < p.floats) { story.floated = street; return { type: 'call', mind: 'weak' }; }
  // The more of their chips it takes, the surer they want to be.
  const scared = .06 * Math.min(1, view.toCall / (40 * view.big));
  if (good + calls + stubborn - later - scared > price) return { type: 'call', mind: called > bar ? 'strong' : good < .4 ? 'weak' : 'medium' };
  return { type: 'fold', mind: 'weak' };
}
