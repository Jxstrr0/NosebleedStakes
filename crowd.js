// One night at a full table: you and three others, the same stakes all night. No drawing.
// It ends when you clean them all out (you've beaten the table), go broke, or cash out, which you can
// do after any hand. What the others brought is the most a table can pay.
import { deal, play, viewFor, shuffled, randomFrom, chance, trueOdds, live, pot } from './rules.js';
import { PEOPLE, CLEAR, decide, showFace, newTells, newMemory, noticeMove, noticeCards, showsBluff, manner } from './players.js';
import { decideDeep } from './nolimit.js';
import { FINALS } from './finals.js';
import { GRUDGES, REVENGE } from './rivals.js';
import { stakesAt, planRaid } from './nights.js';
import { turnNow } from './rounds.js';

// The tables are the bosses. People are listed from your left to your right, which is the order they act in.
// Each has its own mood, which changes how everyone at it plays.
//   bluffs  more or less betting with nothing      loose  how many hands they'll play
//   respect how seriously they take a bet after the flop
//   trap    how much more they hide good hands by checking
// `people` is the line-up on your first night and at the daily table. In a career only `stays` are there every time:
// it's their table, and the trophy is theirs. Whoever else sits down changes from night to night (mixed() below).
// `without` keeps someone away who'd make it too easy: Tanner bets, Dot calls, and all you'd have to do is wait.
// Something that changes the rules (rivals.js, twists.js) works on a copy of the table, and can add:
//   hands   the night ends after this many          grudges  the people here who play you their GRUDGES way
//   deep    ordinary no-limit hold'em: people think the way nolimit.js says instead of players.js
//   stakes  what everyone puts in, and the most that can go in one hand (the usual is in NIGHT)
export const TABLES = {
  regulars: { name: 'The regulars', people: ['renata', 'dominic', 'terry'], stays: ['terry'], mood: { loose: .06, respect: .05 },
    about: 'They play a lot of hands and hate missing out. Pick your fights, then bet when they check.' },
  loud: { name: 'The loud table', people: ['ambrose', 'dominic', 'terry'], stays: ['dominic'], mood: { bluffs: 1.35, loose: .08, respect: .08 },
    about: 'Half the bets here are nothing. Let them bet, and call more than feels right.' },
  quiet: { name: 'The quiet room', people: ['renata', 'ambrose', 'terry'], stays: ['renata'], mood: { bluffs: .45, loose: -.03, respect: .2 },
    about: 'Nobody here wants trouble. Take the small pots. When one of them bets, believe it.' },
  late: { name: 'The late shift', people: ['dot', 'marcel', 'terry'], stays: ['dot'], without: ['tanner'], mood: { loose: .09 },
    about: 'They’re here to see cards, and they’ll pay to see yours. Don’t bluff. Bet your good hands, and bet them again.' },
  fuses: { name: 'The short fuses', people: ['odette', 'marcel', 'dominic'], stays: ['marcel'], mood: { bluffs: 1.5, respect: .15 },
    about: 'Big bets and short tempers, and a lot of it is nothing. Remember what they’ve shown you before you let go.' },
  waiting: { name: 'The waiting room', people: ['renata', 'penny', 'odette'], stays: ['penny'], mood: { trap: .35, respect: .12 },
    about: 'A check here can be a trap. Don’t bet into it for the sake of it. Take the free card and see.' },
  prairie: { name: 'The Prairie boys', people: ['lorne', 'tanner', 'terry'], stays: ['lorne', 'tanner'], mood: { bluffs: 1.4, loose: .04, respect: .2 },
    about: 'One won’t bet until the last card. The other can’t let a bet go. Bet your good hands and let him raise. With nothing, just check.' },
  ...FINALS,
};
// A table with tonight's people at it: whoever always stays, and the rest from `pool`, in any order.
export function mixed(table, pool, random) {
  const mix = list => { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  return { ...table, people: mix([...table.stays, ...mix(pool.filter(w => !table.stays.includes(w) && !table.without?.includes(w))).slice(0, 3 - table.stays.length)]) };
}
export const NIGHT = { stack: 200, theirs: 140, leaves: 24, stakes: { small: 2, big: 4, ante: 1, limit: 80 } }; // you bring 50 big blinds, they bring 35, and at most 20 go in one hand. Anyone down to 6 calls it a night

export const LIT = .75; // how often the true look shows with a flashlight on it. Without one, see CLEAR in players.js
export const TEMPER = { pot: 20, deep: 120, hands: 3 }; // losing this many chips in a hand makes a hothead angry for this many hands

export class Crowd {
  constructor(seed, table = TABLES.regulars, o = {}) {
    this.random = randomFrom(seed); this.table = table; this.people = [null, ...table.people];
    this.stacks = [o.stack ?? table.mine ?? NIGHT.stack, ...table.people.map(w => w === table.rival ? table.deep ? REVENGE.deep : REVENGE.brings : table.purse?.[w] ?? table.brings ?? NIGHT.theirs)];
    this.cleaned = []; this.brokeBy = []; // seats you cleaned out yourself, and seats that cleaned you out
    // Everyone watches everyone. How the others play is common knowledge, one memory per seat. What they
    // think of you is their own, and it comes back with them the next night.
    this.you = [null, ...(o.you ?? table.people.map(() => newMemory()))];
    this.memory = this.people.map(() => newMemory());
    this.tells = [null, ...(o.tells ?? table.people.map(w => newTells(w, this.random)))]; this.notes = [{}, ...(o.notes ?? table.people.map(() => ({})))];
    this.clear = o.clear ?? CLEAR; this.fame = o.fame ?? 0; // how well faces give people away, and what your name does to them. See starters.js
    this.angry = this.people.map(() => 0); // hands left until they cool off
    this.hand = 0; this.took = this.people.map(() => 0); this.dealer = Math.floor(this.random() * this.stacks.length); this.end = null;
    this.raid = table.raid ? planRaid(this.random) : null; this.heat = 0; if (table.dark) this.light = 2; // when the police come (nights.js), and how close anyone can tell they are: 1 a siren, 2 lights outside
  }
  // A blackout (nights.js): the seat your flashlight is on, and the hand you last moved it in. One move a hand.
  light = 0; lit = -1;
  canShine(seat) { return !!this.table.dark && !this.end && seat > 0 && seat !== this.light && this.stacks[seat] + (this.g && !this.g.over ? this.g.put[seat] : 0) > 0 && (!this.light || this.lit !== this.hand); }
  shine(seat) { if (!this.canShine(seat)) return false; if (this.light) this.lit = this.hand; this.light = seat; return true; }
  // Tonight's blinds, ante and limit. Most nights they never change.
  get stakes() { return this.table.levels ? stakesAt(this.table.levels, this.hand) : this.table.stakes ?? NIGHT.stakes; }
  // What you'd walk away with right now, in chips. Playing for places, it's second prize once there are two of you left,
  // and before that what's in front of you, but never more than you paid.
  get worth() {
    const { prizes } = this.table, mine = this.stacks[0]; if (this.end === 'raid' || this.end === 'caught') return 0; if (!prizes) return mine;
    if (this.end === 'won') return prizes[0]; if (this.end === 'second') return prizes[1]; if (this.end === 'broke') return 0;
    const left = (this.g && !this.g.over ? this.before : this.stacks).filter((s, i) => i && s).length; return left === 1 ? prizes[1] : Math.min(mine, NIGHT.stack);
  }

  // Have you beaten the table? Where there's a boss (climb.js), only sending the boss home yourself does it (Kelbo, 26 December 2026). Anywhere else, being the last one left.
  get beaten() { const { boss } = this.table; return boss ? this.cleaned.some(i => this.people[i] === boss) : this.stacks.filter(Boolean).length === 1; }

  startHand() {
    this.hand++;
    // Just down to two: the deal goes to whoever had the big blind, so nobody posts it twice running. Not at the daily table, where it would change a day already being played.
    const heir = !this.day && this.g && this.before.filter(Boolean).length > 2 && this.stacks.filter(Boolean).length === 2 && this.stacks[this.g.bigSeat] ? this.g.bigSeat : -1;
    if (heir >= 0) this.dealer = heir;
    else do this.dealer = (this.dealer + 1) % this.stacks.length; while (!this.stacks[this.dealer]);
    this.before = [...this.stacks]; this.story = this.people.map(() => ({})); this.seen = this.people.map(() => []); this.betOn = this.people.map(() => -1); this.faces = this.people.map(() => null); this.outcome = null; this.sleeve = null; this.looked = 0; this.backs = null; // looked: who gave you the last look. backs: what you read off the backs this hand
    this.g = deal({ stacks: this.stacks, dealer: this.dealer, deck: this.shuffle(), house: this.stakes });
    this.sync(); return this.g;
  }
  shuffle() { return shuffled(this.random); } // the daily table brings its own (daily.js)
  sync() { this.stacks = [...this.g.stacks]; if (this.g.over && !this.outcome) this.finish(); }
  about(seat) { return seat ? [this.memory[seat]] : this.you.filter((m, i) => m && this.before[i]); } // whoever's still at the table sees it
  watch(seat, type, view) { const list = this.about(seat); if (!seat) list.push(...list.filter(m => this.after(this.people[this.you.indexOf(m)]))); /* a rival watches you twice as closely */ for (const m of list) noticeMove(m, type, view.facingBet && view.toCall > 0); if (type === 'raise') this.betOn[seat] = view.street; }

  yours(move) { this.watch(0, move.type, viewFor(this.g, 0)); play(this.g, move); this.sync(); }
  after(who) { return !!who && (who === this.table.rival || !!this.table.grudges?.includes(who)); } // is this person here for you?
  // The table's mood, and what's personal: a temper, a grudge while you're in the hand, or something from between nights.
  moodOf(seat) {
    const who = this.people[seat], { mood } = this.table, change = this.after(who) && !this.g.folded[0] ? GRUDGES[who].changes : turnNow(this.table, who, this.g.lastBettor === 0);
    return { ...mood, hot: !!this.angry[seat], ...change && { grudge: change, fakes: change.fakes ?? mood.fakes } };
  }
  // One of theirs. The truth first, then the face.
  theirs() {
    const g = this.g, seat = g.turn, who = this.people[seat], view = viewFor(g, seat);
    // They think about whoever bet, or else about the next person still in.
    const about = view.facingBet ? view.bettor : live(g).find(i => i !== seat);
    const mood = this.moodOf(seat), you = this.you[seat], seen = about ? this.memory[about] : { ...you, heat: Math.max(you.heat, this.fame) }, a = this.table.deep ? decideDeep(who, view, seen, this.story[seat], this.random, mood) : decide(who, view, seen, this.story[seat], this.random, 50, mood), { dark } = this.table, clear = mood.grudge?.clear ?? this.clear, shown = showFace(who, a.mind, this.tells[seat], this.random, dark ? Math.max(clear, LIT) : clear, mood.fakes), how = this.table.plain ? { to: a.to, size: '', pace: '' } : manner(who, a, view, this.tells[seat], this.random); a.to = how.to;
    const face = { ...dark && seat !== this.light ? { look: '', long: false } : shown, type: a.type, size: how.size, pace: how.pace }; // too dark to see a face, never a bet
    this.seen[seat].push({ mind: a.mind, look: face.look, long: face.long, type: a.type, street: g.street, size: how.size, pace: how.pace });
    this.faces[seat] = face; if (face.look || a.type === 'raise') this.looked = seat; this.watch(seat, a.type, view); play(g, a); this.sync();
    return { seat, type: a.type, to: a.to, mind: a.mind, face, pace: how.pace };
  }
  // The lights go out in the middle of a hand: it never happened, and everyone takes their chips back.
  callOff() {
    if (!this.g || this.g.over || this.end) return false;
    this.g.over = true; this.g.turn = -1; this.stacks = [...this.before]; this.g.stacks = [...this.before];
    this.outcome = { off: true, change: 0, shown: false, winner: -1, winners: [], lessons: [], odds: null, bluffShown: -1, busted: [], angry: [], twin: false }; this.knock();
    return true;
  }
  // Your lower card goes up your sleeve and a second copy of `ace` comes out. You have to show
  // your cards to win a showdown, and if the real one is up as well then everyone can count. Fold, lose, or win
  // without showing, and nobody knows.
  swapIn(ace) {
    const mine = this.g.cards[0], low = mine[0] >> 2 <= mine[1] >> 2 ? 0 : 1;
    mine[low] = ace; this.sleeve = ace; return low;
  }
  // The police come through the door between hands. A night that's already over is over.
  knock() { const r = this.raid; if (!r || this.end) return; this.heat = (this.hand >= r.siren) + (this.hand >= r.lights); this.late = this.hand - r.lights; if (this.hand >= r.door) this.end = 'raid'; } // late: hands since the lights
  cashOut() { if (!this.end && (!this.g || this.g.over)) this.end = 'left'; return this.end; }
  note(seat, look, what) { if (!look) return; const n = this.notes[seat][look] ??= { strong: 0, bluff: 0, weak: 0 }; n[what] = (n[what] || 0) + 1; }

  // What happened, and what you could honestly have learned from it.
  finish() {
    const { g } = this, r = g.result, out = { ...r, change: g.stacks[0] - this.before[0], lessons: [], odds: null, bluffShown: -1, busted: [], angry: [], twin: false };
    // Notes on a bet you saw the truth of: that it was one, and whether its size or how long it took was unusual for them.
    // Raising first with a so-so hand is ordinary poker, so the bet is written down as that, not as a bluff. (The look still goes by what they meant.)
    const noted = (seat, s) => { if (!s.long) this.note(seat, s.look, s.mind); if (s.type === 'raise') for (const k of ['bet', s.size, s.pace]) this.note(seat, k, betMind(s)); };
    const learn = (seat, s) => { noted(seat, s); if (s.look || s.type === 'raise') out.lessons.push({ seat, look: s.look, mind: s.mind, street: s.street, fake: !!s.long, type: s.type, size: s.size, pace: s.pace }); };
    const lastBet = seat => this.seen[seat].findLast(s => s.type === 'raise');
    for (let i = 0; i < this.people.length; i++) {
      if (r.shown && !g.folded[i] && this.betOn[i] >= 0) { const real = chance(g.cards[i], g.board, this.random, 60) > .55; for (const m of this.about(i)) noticeCards(m, real); }
      if (!i || !g.cards[i].length) continue;
      const b = lastBet(i);
      if (r.shown && !g.folded[i]) { for (const s of this.seen[i]) if (s.mind !== 'medium' && s !== b) noted(i, s); if (b) learn(i, b); }
      else if (g.folded[i]) { const s = this.seen[i].at(-2); if (s?.type === 'check') learn(i, { ...s, mind: 'weak' }); } // checked, then let it go
      else if (!r.shown && b?.mind === 'bluff' && g.put[0] > 0 && showsBluff(this.people[i], this.random)) { out.bluffShown = i; learn(i, b); }

    }
    const money = g.log.findLast(m => m.chips);
    if (r.shown && !g.folded[0] && r.pot >= g.house.big * 15 && money && money.street < 3) out.odds = trueOdds(g.cards[0], live(g).filter(i => i).map(i => g.cards[i]), g.board.slice(0, [0, 3, 4][money.street]));
    // Broke, or too low to bother: they take what's left and go home.
    for (let i = 1; i < this.people.length; i++) if (this.before[i] && this.stacks[i] < (this.table.boss === this.people[i] ? this.table.quits : this.table.leaves ?? NIGHT.leaves)) { out.busted.push(i); if (r.winners.includes(0)) this.cleaned.push(i); this.took[i] = this.stacks[i]; this.stacks[i] = 0; }
    if (!this.stacks[0]) this.brokeBy.push(...r.winners);
    // Everyone sees a hothead lose a big one, and everyone sees them cool off.
    for (let i = 1; i < this.people.length; i++) {
      if (this.angry[i]) this.angry[i]--;
      if (PEOPLE[this.people[i]].hot && this.stacks[i] && this.before[i] - this.stacks[i] >= (this.table.deep ? TEMPER.deep : TEMPER.pot) * g.house.big / NIGHT.stakes.big) { if (!this.angry[i]) out.angry.push(i); this.angry[i] = TEMPER.hands; }
    }
    if (this.light && !this.stacks[this.light]) { this.light = 0; this.lit = -1; this.shine(this.stacks.findIndex((s, i) => i && s)); } // they've gone home: the light finds somebody else
    this.outcome = out;
    if (this.sleeve !== null && r.shown && r.winners.includes(0)) out.twin = [...g.board, ...live(g).filter(i => i).flatMap(i => g.cards[i])].includes(this.sleeve);
    if (out.twin) this.end = 'caught'; else if (!this.stacks[0]) this.end = this.table.prizes && this.stacks.filter(Boolean).length === 1 && !out.busted.some(i => this.before[i] > this.before[0]) ? 'second' : 'broke'; else if (this.beaten) this.end = 'won'; else if (this.stacks.filter(Boolean).length === 1 || this.table.hands && this.hand >= this.table.hands) this.end = 'left'; // nobody left to play, or the last bus
    this.knock();
  }
}
export const betMind = s => s.mind === 'bluff' && s.street === 0 ? 'medium' : s.mind;
export { pot, live };
