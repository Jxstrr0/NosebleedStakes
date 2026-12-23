// One night at a full table: you and three others, the same stakes all night. No drawing.
// It ends when you clean them all out (you've beaten the table), go broke, or cash out, which you can
// do after any hand. What the others brought is the most a table can pay.
import { deal, play, viewFor, shuffled, randomFrom, chance, trueOdds, live, pot } from './rules.js';
import { PEOPLE, decide, showFace, CLEAR, newTells, newMemory, noticeMove, noticeCards, showsBluff } from './players.js';

// The tables are the bosses. People are listed from your left to your right, which is the order they act in.
// Each has its own mood, which changes how everyone at it plays.
//   bluffs  more or less betting with nothing      loose  how many hands they'll play
//   respect how seriously they take a bet after the flop
export const TABLES = {
  regulars: { name: 'The regulars', people: ['renata', 'dominic', 'terry'], mood: { loose: .06, respect: .13 },
    about: 'They play a lot of hands and hate missing out. Pick your fights, then bet when they check.' },
  loud: { name: 'The loud table', people: ['ambrose', 'dominic', 'terry'], mood: { bluffs: 1.7, loose: .08, respect: .08 },
    about: 'Everyone here bets with nothing. Let them, and call more than feels right.' },
  quiet: { name: 'The quiet room', people: ['renata', 'ambrose', 'terry'], mood: { bluffs: .45, loose: -.03, respect: .2 },
    about: 'Nobody here wants trouble. Take the small pots. When one of them bets, believe it.' },
};
export const NIGHT = { stack: 200, theirs: 140, leaves: 24, stakes: { small: 2, big: 4, ante: 1, limit: 80 } }; // you bring 50 big blinds, they bring 35, and at most 20 go in one hand. Anyone down to 6 calls it a night

export class Crowd {
  constructor(seed, table = TABLES.regulars, o = {}) {
    this.random = randomFrom(seed); this.table = table; this.people = [null, ...table.people];
    this.stacks = [o.stack ?? NIGHT.stack, ...table.people.map(() => NIGHT.theirs)];
    // Everyone watches everyone. How the others play is common knowledge, one memory per seat. What they
    // think of you is their own, and it comes back with them the next night.
    this.you = [null, ...(o.you ?? table.people.map(() => newMemory()))];
    this.memory = this.people.map(() => newMemory());
    this.tells = [null, ...(o.tells ?? table.people.map(w => newTells(w, this.random)))]; this.notes = [{}, ...(o.notes ?? table.people.map(() => ({})))];
    this.clear = o.clear ?? CLEAR; this.fame = o.fame ?? 0; // how well faces give people away, and what your name does to them. See starters.js
    this.hand = 0; this.took = this.people.map(() => 0); this.dealer = Math.floor(this.random() * this.stacks.length); this.end = null;
  }

  startHand() {
    this.hand++;
    do this.dealer = (this.dealer + 1) % this.stacks.length; while (!this.stacks[this.dealer]);
    this.before = [...this.stacks]; this.story = this.people.map(() => ({})); this.seen = this.people.map(() => []); this.betOn = this.people.map(() => -1); this.faces = this.people.map(() => null); this.outcome = null;
    this.g = deal({ stacks: this.stacks, dealer: this.dealer, deck: shuffled(this.random), house: NIGHT.stakes });
    this.sync(); return this.g;
  }
  sync() { this.stacks = [...this.g.stacks]; if (this.g.over && !this.outcome) this.finish(); }
  about(seat) { return seat ? [this.memory[seat]] : this.you.filter((m, i) => m && this.before[i]); } // whoever's still at the table sees it
  watch(seat, type, view) { for (const m of this.about(seat)) noticeMove(m, type, view.facingBet && view.toCall > 0); if (type === 'raise') this.betOn[seat] = view.street; }

  yours(move) { this.watch(0, move.type, viewFor(this.g, 0)); play(this.g, move); this.sync(); }
  // One of theirs. The truth first, then the face.
  theirs() {
    const g = this.g, seat = g.turn, who = this.people[seat], view = viewFor(g, seat);
    // They think about whoever bet, or else about the next person still in.
    const about = view.facingBet ? view.bettor : live(g).find(i => i !== seat);
    const you = this.you[seat], a = decide(who, view, about ? this.memory[about] : { ...you, heat: Math.max(you.heat, this.fame) }, this.story[seat], this.random, 50, this.table.mood), face = showFace(who, a.mind, this.tells[seat], this.random, this.clear);
    this.seen[seat].push({ mind: a.mind, look: face.look, type: a.type, street: g.street });
    this.faces[seat] = face; this.watch(seat, a.type, view); play(g, a); this.sync();
    return { seat, type: a.type, to: a.to, mind: a.mind, face };
  }
  cashOut() { if (!this.end && (!this.g || this.g.over)) this.end = 'left'; return this.end; }
  note(seat, look, what) { if (!look) return; const n = this.notes[seat][look] ??= { strong: 0, bluff: 0, weak: 0 }; n[what]++; }

  // What happened, and what you could honestly have learned from it.
  finish() {
    const { g } = this, r = g.result, out = { ...r, change: g.stacks[0] - this.before[0], lessons: [], odds: null, bluffShown: -1, busted: [] };
    const learn = (seat, s) => { this.note(seat, s.look, s.mind); if (s.look) out.lessons.push({ seat, look: s.look, mind: s.mind }); };
    const lastBet = seat => this.seen[seat].findLast(s => s.type === 'raise');
    for (let i = 0; i < this.people.length; i++) {
      if (r.shown && !g.folded[i] && this.betOn[i] >= 0) { const real = chance(g.cards[i], g.board, this.random, 60) > .55; for (const m of this.about(i)) noticeCards(m, real); }
      if (!i || !g.cards[i].length) continue;
      const b = lastBet(i);
      if (r.shown && !g.folded[i]) { for (const s of this.seen[i]) if (s.mind !== 'medium' && s !== b) this.note(i, s.look, s.mind); if (b) learn(i, b); }
      else if (g.folded[i]) { const s = this.seen[i].at(-2); if (s?.type === 'check') learn(i, { ...s, mind: 'weak' }); } // checked, then let it go
      else if (!r.shown && b?.mind === 'bluff' && g.put[0] > 0 && showsBluff(this.people[i], this.random)) { out.bluffShown = i; learn(i, b); }

    }
    const money = g.log.findLast(m => m.chips);
    if (r.shown && !g.folded[0] && r.pot >= g.house.big * 15 && money && money.street < 3) out.odds = trueOdds(g.cards[0], live(g).filter(i => i).map(i => g.cards[i]), g.board.slice(0, [0, 3, 4][money.street]));
    // Broke, or too low to bother: they take what's left and go home.
    for (let i = 1; i < this.people.length; i++) if (this.before[i] && this.stacks[i] < NIGHT.leaves) { out.busted.push(i); this.took[i] = this.stacks[i]; this.stacks[i] = 0; }
    this.outcome = out;
    if (!this.stacks[0]) this.end = 'broke'; else if (this.stacks.filter(Boolean).length === 1) this.end = 'won';
  }
}
export { pot, live };
