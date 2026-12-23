// A paper test for the handoff, not the game. Real hold'em with rough computer players, to answer two questions:
// can reading people beat simply waiting for good cards, and how much does one hand decide a run?
// node poker-sim.js            everything, about a minute and a half
// node poker-sim.js 800 A      800 floors of one set of rules, so you can run several side by side
'use strict';
let seed = 1; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// cards are 0..51: rank = c>>2 (0 = two, 12 = ace), suit = c&3
const straight = m => { m = m << 1 | (m >> 12 & 1); for (let i = 13; i >= 4; i--) if ((m >> i - 4 & 31) === 31) return i; return 0; };
const hi = (m, n) => { let v = 0; for (let r = 12, k = 0; r >= 0 && k < n; r--) if (m >> r & 1) { v = v * 13 + r; k++; } return v; };
const cnt = new Int8Array(13), suits = new Int32Array(4), sc = new Int8Array(4);
function score(h, b) { // best five of seven, higher is better
  cnt.fill(0); suits.fill(0); sc.fill(0); let all = 0;
  for (let i = 0; i < 7; i++) { const c = i < 2 ? h[i] : b[i - 2], r = c >> 2, s = c & 3; cnt[r]++; suits[s] |= 1 << r; sc[s]++; all |= 1 << r; }
  let fl = -1; for (let s = 0; s < 4; s++) if (sc[s] > 4) fl = s;
  if (fl >= 0) { const t = straight(suits[fl]); if (t) return 8e6 + t; }
  let q = -1, t1 = -1, t2 = -1, p1 = -1, p2 = -1;
  for (let r = 12; r >= 0; r--) { const n = cnt[r]; if (n === 4) q = r; else if (n === 3) { if (t1 < 0) t1 = r; else if (t2 < 0) t2 = r; } else if (n === 2) { if (p1 < 0) p1 = r; else if (p2 < 0) p2 = r; } }
  if (q >= 0) return 7e6 + q * 13 + hi(all & ~(1 << q), 1);
  if (t1 >= 0 && (t2 >= 0 || p1 >= 0)) return 6e6 + t1 * 13 + Math.max(t2, p1);
  if (fl >= 0) return 5e6 + hi(suits[fl], 5);
  const st = straight(all); if (st) return 4e6 + st;
  if (t1 >= 0) return 3e6 + t1 * 169 + hi(all & ~(1 << t1), 2);
  if (p2 >= 0) return 2e6 + (p1 * 13 + p2) * 13 + hi(all & ~(1 << p1) & ~(1 << p2), 1);
  if (p1 >= 0) return 1e6 + p1 * 2197 + hi(all & ~(1 << p1), 3);
  return hi(all, 5);
}
const B = new Array(5), O = [0, 0];
function equity(h, board, foes, n = 70) { // share of the pot against hands we know nothing about
  let used = new Uint8Array(52), won = 0; const draw = () => { let c; do c = rnd() * 52 | 0; while (used[c]); used[c] = 1; return c; };
  for (let k = 0; k < n; k++) {
    used.fill(0); used[h[0]] = used[h[1]] = 1; for (const c of board) used[c] = 1;
    for (let i = 0; i < 5; i++) B[i] = i < board.length ? board[i] : draw();
    const me = score(h, B); let ok = 1; for (let f = 0; f < foes && ok; f++) { O[0] = draw(); O[1] = draw(); const s = score(O, B); if (s > me) ok = 0; else if (s === me) ok = .5; } won += ok;
  } return won / n;
}

// ---------- the people. They only ever know their own cards. mind = what they think they are doing. ----------
const act = (type, size = 0, mind = 'weak') => ({ type, size, mind });
// They notice how you play. Bet rarely and they believe you and fold; bet all the time and they stop believing you.
const believe = s => s.aggressor && s.aggressor.hero ? Math.max(0, .24 - .6 * s.heroHeat) * s.adapt : 0;
const PEOPLE = {
  bluffer(s) { const { e, fair, odds, toCall, raises } = s; if (e > fair * 1.45) return act(raises < 3 ? 'raise' : 'call', .75, 'strong'); if (raises < 2 && rnd() < .42) return act('raise', .9, 'bluff'); if (!toCall) return act('check', 0, e < fair * .95 ? 'weak' : 'medium'); return e > odds - .02 + believe(s) * .5 ? act('call', 0, 'weak') : act('fold'); },
  rock(s) { const { e, fair, odds, toCall, raises, street } = s; if (e > fair * 1.75) return act(raises < 3 ? 'raise' : 'call', .6, 'strong'); if (!toCall) return act('check', 0, e < fair * .95 ? 'weak' : 'medium'); return e - .12 - believe(s) > odds && e > fair * (street ? 1.35 : 1.25) ? act('call', 0, 'medium') : act('fold'); },
  mirror(s) { const { e, fair, odds, toCall, raises, heroHeat } = s; const hot = heroHeat; if (e > fair * (1.7 - hot * .4)) return act(raises < 3 ? 'raise' : 'call', .7, 'strong'); if (!toCall) return rnd() < hot * .5 ? act('raise', .6, 'bluff') : act('check', 0, e < fair * .95 ? 'weak' : 'medium'); return e > odds + .05 + believe(s) - hot * .1 ? act('call', 0, 'weak') : act('fold'); },
};
// what shows on the face. acc = how often a real signal shows, false alarms happen too
function tell(mind, acc) { const x = rnd(); if (mind === 'weak' || mind === 'medium') return x < (mind === 'weak' ? acc : 1 - acc) * .8 ? 'down' : ''; if (mind === 'bluff') return x < acc ? 'nervous' : x < acc + .08 ? 'calm' : ''; if (mind === 'strong') return x < acc ? 'calm' : x < acc + .08 ? 'nervous' : ''; return x < .1 ? 'nervous' : x < .2 ? 'calm' : ''; }

const HEROES = {
  // plays its cards and the pot odds properly, and never looks up
  cards(s) { const e = s.e - .05 * s.raises; if (e > s.fair * 1.5) return act(s.raises < 3 ? 'raise' : 'call', .75); if (!s.toCall) return act('check'); return e > s.odds + .03 ? act('call') : act('fold'); },
  // the same player, but knows each person's habits
  habits(s) { return read(s, false); },
  // the same again, and also watches the face
  reader(s) { return read(s, true); },
  // how a person really plays: good cards, plus three plain rules about faces
  faces(s) { const a = s.aggressor, f = a && a.face, one = s.foes.length === 1;
    if (f === 'nervous' && s.e > .22 / s.foes.length) return one && s.raises < 2 && s.e < .6 ? act('raise', .6) : act('call');
    if (f === 'calm' && s.e < .78) return s.toCall ? act('fold') : act('check');
    if (!s.raises && s.foes.every(x => x.face === 'down') && s.foes.length <= 2) return act('raise', .5);
    return HEROES.cards(s); },
  // the cheap strategies that must not work
  shover(s) { return act('raise', 99); },
  station(s) { return act(s.toCall ? 'call' : 'check'); },
};
function read(s, faces) {
  let e = s.e, bluff = 0; const a = s.aggressor, live = s.foes;
  if (a) { // how likely is it that they have nothing? start from the habit, then let the face move it
    bluff = { bluffer: .52, rock: .01, mirror: .08 + s.heroHeat * .35 }[a.who];
    if (faces && a.face) { const n = a.face === 'nervous', L = n ? s.faces : .08, M = n ? .08 : s.faces; bluff = bluff * L / (bluff * L + (1 - bluff) * M); }
    e = bluff * (s.e + .06) + (1 - bluff) * (s.e - { bluffer: .16, rock: .24, mirror: .2 }[a.who]);
  }
  if (e > s.fair * 1.5) return act(s.raises < 3 ? 'raise' : 'call', live.some(f => f.who === 'bluffer') && !a ? 1 : .75);
  if (a && bluff > .8 && live.length === 1 && s.raises < 2 && rnd() < .5) return act('raise', .7);            // they've got nothing, so take it
  if (!s.raises && s.street && live.every(f => f.who === 'rock') && rnd() < .75) return act('raise', .5);      // the rock lets go of anything
  // everyone left looks beaten, and they still believe your bets: take it
  if (faces && !s.raises && s.street && live.length <= 2 && live.every(f => f.face === 'down') && s.heroHeat < .34) return act('raise', .6);
  if (!s.toCall) return act('check');
  return e > s.odds + .03 ? act('call') : act('fold');
}

function hand(P, btn, bb, o) { // P: [{who, chips}], seat 0 is you. returns what you put in
  const live = P.filter(p => p.chips > 0); if (live.length < 2) return; const n = P.length, deck = [...Array(52).keys()]; for (let i = 0; i < 20; i++) { const j = i + (rnd() * (52 - i) | 0); [deck[i], deck[j]] = [deck[j], deck[i]]; } let top = 0;
  for (const p of P) { p.in = 0; p.fold = p.chips <= 0; p.hero = p === P[0]; p.face = ''; p.h = [deck[top++], deck[top++]]; p.max = o.cap ? Math.min(p.chips, o.cap * bb) : p.chips; }
  const order = []; for (let i = 1; i <= n; i++) if (P[(btn + i) % n].chips > 0) order.push(P[(btn + i) % n]);
  const pay = (p, x) => { x = Math.min(x, p.max - p.in); p.in += x; p.chips -= x; return x; };
  const post = order.length === 2 ? [order[1], order[0]] : order; pay(post[0], bb / 2); pay(post[1], bb); if (o.ante) for (const p of order) pay(p, o.ante * bb / 2);
  const board = [], hero = P[0]; let aggressor = null;
  const alive = () => P.filter(p => !p.fold), can = () => alive().filter(p => p.in < p.max);
  for (let street = 0; street < 4; street++) {
    if (street) while (board.length < street + 2) board.push(deck[top++]);
    if (can().length < 2 && alive().every(p => p.in >= p.max || p.in >= Math.max(...alive().map(q => q.in)))) continue;
    let bet = Math.max(...P.map(p => p.in)), raises = 0, todo = (street || order.length < 3 ? order : [...order.slice(2), ...order.slice(0, 2)]).slice(); aggressor = null;
    while (todo.length) {
      const p = todo.shift(); if (p.fold || p.in >= p.max || alive().length < 2) continue; const toCall = Math.max(0, Math.min(bet, p.max) - p.in), foes = alive().filter(q => q !== p); if (!toCall && can().length < 2) continue;
      const pot = P.reduce((a, q) => a + q.in, 0), s = { e: equity(p.h, board, foes.length), fair: 1 / (foes.length + 1), odds: toCall / (pot + toCall), toCall, raises, street, foes, aggressor: aggressor && !aggressor.fold && aggressor !== p ? aggressor : null, heroHeat: o.heat, adapt: o.adapt ?? 1, faces: o.acc };
      const a = (p === hero ? HEROES[p.who] : PEOPLE[p.who])(s); if (p === hero) o.heat = o.heat * .93 + (a.type === 'raise' ? .07 : 0) * 1.6; else p.face = tell(a.mind, o.acc);
      if (a.type === 'fold') p.fold = true; else if (a.type === 'raise' && p.max > bet) { pay(p, toCall); pay(p, Math.max(bb, (pot + toCall) * a.size)); if (p.in > bet) { bet = p.in; raises++; aggressor = p; const i = order.indexOf(p); todo = [...order.slice(i + 1), ...order.slice(0, i)]; } } else pay(p, toCall);
    }
    if (alive().length < 2) break;
  }
  const put = hero.in;
  const stay = alive(), levels = [...new Set(stay.map(p => p.in))].sort((a, b) => a - b); let prev = 0, dead = 0;
  while (board.length < 5) board.push(deck[top++]);        // showdown, side pots and all
  const top2 = Math.max(...levels); for (const L of [...levels]) { const pot = P.reduce((a, p) => a + Math.max(0, Math.min(p.in, L) - prev), 0) + (L === top2 ? P.reduce((a, p) => a + Math.max(0, p.in - L), 0) : 0), elig = stay.filter(p => p.in >= L); const sc2 = elig.map(p => elig.length > 1 ? score(p.h, board) : 1), m = Math.max(...sc2), w = elig.filter((_, i) => sc2[i] === m); for (const p of w) p.chips += pot / w.length; prev = L; }
  return put;
}
// one floor: start with 60 big blinds, 30 hands
function floor(who, o) {
  const P = [{ who, chips: 60 }, ...(o.at || ['bluffer', 'rock', 'mirror']).map(w => ({ who: w, chips: 100 }))]; o.heat = .25; let big = 0;
  for (let h = 0; h < o.hands; h++) { const before = P[0].chips; if (before < 1) break; for (const p of P.slice(1)) if (p.chips < 20) p.chips = 100; hand(P, h % P.length, 1, o); big = Math.max(big, Math.abs(P[0].chips - before)); }
  return { end: P[0].chips, big };
}
module.exports = { score, equity, hand, floor, PEOPLE, HEROES };
if (require.main === module) {
  const N = +process.argv[2] || 600, only = process.argv[3];
  const all = ['bluffer', 'rock', 'mirror'], one = { acc: .85, cap: 20, at: 1, ante: 1 }, modes = {
    'A one on one            ': one,
    'B ... with nobody capped': { ...one, cap: 0 },
    'C ... for 60 hands      ': { ...one, hands: 60 },
    'D ... faces hard to read': { ...one, acc: .5 },
    'E ... the bluffer only  ': { ...one, only: 'bluffer' },
    'F ... the rock only     ': { ...one, only: 'rock' },
    'G ... the mirror only   ': { ...one, only: 'mirror' },
    'H four at the table     ': { acc: .85, cap: 20, ante: 1 } };
  if (!only) console.log('30 hands from 60 chips (blinds 0.5 and 1, ante 0.5, no bet over 20 in one hand unless it says so). "up" = finished with 80 or more.\nrules                    player    average end  up   bust  biggest hand');
  for (const [name, m] of Object.entries(modes)) for (const w of Object.keys(HEROES)) { if (only && name[0] !== only) continue; seed = 99; let s = 0, q = 0, u = 0, b = 0, g = 0; for (let i = 0; i < N; i++) { const r = floor(w, { hands: 30, ...m, at: m.only ? [m.only] : m.at ? [all[i % 3]] : all }); s += r.end; q += r.end ** 2; u += r.end >= 80; b += r.end < 1; g += r.big; } const av = s / N, se = Math.sqrt((q / N - av * av) / N); console.log(name.padEnd(25), w.padEnd(9), `${av.toFixed(0)} (+-${(2 * se).toFixed(0)})`.padStart(10), (u / N * 100).toFixed(0).padStart(5) + '%', (b / N * 100).toFixed(0).padStart(4) + '%', (g / N).toFixed(0).padStart(7)); }
}
