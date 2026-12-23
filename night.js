// One night: who you sit with, how many hands, your chips, and what you've noticed. No drawing.
import { deal, play, viewFor, shuffled, randomFrom, chance, trueOdds, choices, pot, HOUSE } from './rules.js';
import { PEOPLE, decide, showFace, newTells, newMemory, noticeMove, noticeCards, showsBluff } from './players.js';

// How a night is set up. Nothing below assumes these numbers, so a different start is just a
// different object. Chips are in units; the screen shows them as dollars.
export const SETUP = {
  chips: 120,                                   // 60 big blinds
  theirs: 200,
  matches: [{ who: 'dominic', hands: 10 }, { who: 'renata', hands: 10 }, { who: 'terry', hands: 10 }, { who: 'ambrose', hands: 15, buyIn: 160 }],
  marker: 40,                                   // the one loan, for the first time you go broke
};

export class Night {
  constructor(seed, setup = SETUP) {
    this.setup = setup; this.random = randomFrom(seed);
    this.chips = setup.chips; this.owed = 0; this.lent = false;
    this.at = -1; this.end = null;
    this.memory = newMemory();                  // everyone in the room has been watching you all night
    this.tells = {}; this.notes = {};
    for (const { who } of setup.matches) { this.tells[who] ??= newTells(who, this.random); this.notes[who] ??= {}; }
  }
  get match() { return this.setup.matches[this.at]; }
  get who() { return this.match.who; }
  get last() { return this.at === this.setup.matches.length - 1; }

  // Sits you down with the next person. Returns false if the night is over instead.
  nextMatch() {
    const next = this.setup.matches[this.at + 1];
    if (next.buyIn) {                           // the loan is due before the big table
      this.chips -= this.owed; this.paid = this.owed; this.owed = 0;
      if (this.chips < next.buyIn) { this.end = 'short'; return false; }
    }
    this.at++; this.hand = 0; this.sat = this.chips; this.their = this.setup.theirs;
    this.dealer = this.random() < .5 ? 0 : 1;
    return true;
  }

  // One true thing about this person, told to you when you sit down. The careful one hardly ever
  // bluffs, so the useful thing to know there is the look that goes with giving up.
  tip() { const mind = this.who === 'renata' ? 'weak' : 'bluff'; return { mind, look: this.tells[this.who][mind] }; }

  startHand() {
    this.hand++; this.dealer = 1 - this.dealer;
    this.rebought = this.their < this.setup.marker;
    if (this.rebought) this.their = this.setup.theirs;
    this.before = this.chips; this.story = {}; this.seen = []; this.betOn = -1; this.outcome = null;
    this.g = deal({ stacks: [this.chips, this.their], dealer: this.dealer, deck: shuffled(this.random), house: HOUSE });
    this.sync();
    return this.g;
  }
  sync() { [this.chips, this.their] = this.g.stacks; if (this.g.over && !this.outcome) this.finish(); }

  yours(move) {
    const v = viewFor(this.g, 0);
    noticeMove(this.memory, move.type, v.facingBet && v.toCall > 0);
    if (move.type === 'raise') this.betOn = this.g.street;
    play(this.g, move); this.sync();
  }
  // Their move. Returns { type, to, face }. The truth is settled first, then the face is picked from it.
  theirs() {
    const a = decide(this.who, viewFor(this.g, 1), this.memory, this.story, this.random);
    const face = showFace(this.who, a.mind, this.tells[this.who], this.random);
    this.seen.push({ mind: a.mind, look: face.look, type: a.type });
    play(this.g, a); this.sync();
    return { type: a.type, to: a.to, face };
  }

  note(look, what) { if (!look) return; const n = this.notes[this.who][look] ??= { strong: 0, bluff: 0, weak: 0 }; n[what]++; }

  // Works out what happened and what you could honestly have learned from it.
  finish() {
    const { g } = this, r = g.result, out = { ...r, change: this.chips - this.before, lesson: null, odds: null, bluffShown: false };
    const lastBet = this.seen.findLast(s => s.type === 'raise');
    if (r.shown) {
      for (const s of this.seen) if (s.mind !== 'medium') this.note(s.look, s.mind);
      if (lastBet?.look) out.lesson = { look: lastBet.look, mind: lastBet.mind };
      if (this.betOn >= 0) noticeCards(this.memory, chance(g.cards[0], g.board, this.random, 100) > .55);
      const money = g.log.findLast(m => m.chips);
      if (r.pot >= 40 && money && money.street < 3) out.odds = trueOdds(g.cards[0], g.cards[1], g.board.slice(0, [0, 3, 4][money.street]));
    } else if (r.winner === 0) {
      const s = this.seen.at(-2);               // the look just before they let it go
      if (s && s.type === 'check') { this.note(s.look, 'weak'); if (s.look) out.lesson = { look: s.look, mind: 'weak' }; }
    } else if (lastBet && lastBet.mind === 'bluff' && showsBluff(this.who, this.random)) {
      out.bluffShown = true; this.note(lastBet.look, 'bluff');
      if (lastBet.look) out.lesson = { look: lastBet.look, mind: 'bluff' };
    }
    this.outcome = out;
  }

  // What happens after a hand: 'hand', 'marker' (the loan), 'match' (move on), or 'over'.
  after() {
    if (this.chips < 1) {
      if (this.lent) { this.end = 'broke'; return 'over'; }
      this.lent = true; this.chips = this.owed = this.setup.marker;
      return 'marker';
    }
    if (this.hand < this.match.hands) return 'hand';
    if (!this.last) return 'match';
    this.end = this.chips - this.owed > this.sat ? 'won' : 'lost';
    return 'over';
  }

  // Ambrose says out loud what he's noticed, so you know what to change. Only from this night.
  habit() {
    const m = this.memory;
    if (m.shown >= 3 && m.honest > .8) return 'honest';
    if (m.faced >= 6 && m.folds > .55) return 'folds';
    if (m.heat > .5) return 'wild';
    if (m.heat < .16) return 'quiet';
    return null;
  }
}
export { PEOPLE, choices, pot };
