// The career: a bankroll that carries from night to night, rooms that open as you earn, and the
// edges you pick up. No drawing. One night at a table is crowd.js.
//
// People remember how you bet from one night to the next.
//
// Everything here saves as plain JSON. Dollar amounts and odds are placeholders.
import { randomFrom } from './rules.js';
import { PEOPLE, newTells, newMemory } from './players.js';
import { Crowd, TABLES, NIGHT } from './crowd.js';
import { STARTERS } from './starters.js';

export const START = STARTERS.cleaner; // who you are if you don't say. Everyone's in starters.js

// `opens` is how much you must have had at once, ever. Once a room is open it stays open.
export const ROOMS = [
  { id: 'staff', name: 'The staff game', table: 'regulars', buyIn: 200, opens: 0 },
  { id: 'floor', name: 'The main floor', table: 'loud', buyIn: 600, opens: 1000 },
  { id: 'limit', name: 'The high-limit room', table: 'quiet', buyIn: 1600, opens: 4000 },
  { id: 'nosebleeds', name: 'The nosebleeds', table: null, buyIn: 5000, opens: 12000 }, // after the fun check
];

// Beat a room for the first time and take one. Every edge is something new you can do.
export const EDGES = {
  watch: { kind: 'clean', name: 'Watch again', does: 'Once a night, see someone’s last look a second time.', each: 1 },
  marked: { kind: 'crooked', name: 'Marked before opening', does: 'You got to the cards while mopping. The backs tell you high from low, one hand at a time. Every look is a risk.' },
  trash: { kind: 'clean', name: 'Years of watching', does: 'You know a second true look for everyone you meet.' },
  blind: { kind: 'crooked', name: 'Blind spot', does: 'You know where the cameras don’t reach. Your first crooked move each night goes unnoticed.' },
};
const PAIRS = [['watch', 'marked'], ['trash', 'blind']];

// The chance of being caught on your first, second, third... crooked move of a night.
export const CAUGHT = [.04, .1, .2, .35, .5];
export const BAN = 3;                       // nights you're kept out of a room after a second catch

export class Career {
  constructor(seed, save, who = 'cleaner') {
    const start = STARTERS[who];
    Object.assign(this, { who: 'cleaner', broke: 0, side: null, luck: 0, dealt: 0 }, save || { v: 1, who, seed, nights: 0, bank: start.bank, best: start.bank, beaten: [], edges: [...start.edges || []], caught: {}, banned: {}, tells: {}, tips: {}, notes: {}, you: {}, deeds: { honest: 0, passed: 0, cheats: 0, caught: 0 }, taught: who !== 'cleaner', told: [], sitting: null }); // taught, told: the first night's lesson. side, luck, dealt: the side games (side.js). who, broke: starters.js
    this.random = randomFrom(this.seed + this.nights * 7919 + 1);
    // Tells are shuffled once for each career, so you get to know people but no guide can.
    if (!save) { const r = randomFrom(seed); for (const who of Object.keys(PEOPLE)) { this.tells[who] = newTells(who, r); this.notes[who] = {}; this.you[who] = newMemory(); } }
    if (this.sitting) this.stand(this.sitting.chips); // closed the page mid-night: you walked away with your chips
  }
  save() { const { random, night, room, ...rest } = this; return JSON.parse(JSON.stringify(rest)); }
  has(edge) { return this.edges.includes(edge); }
  get self() { return STARTERS[this.who]; }

  // Why you can't sit in a room right now, or '' if you can.
  shut(room) {
    if (!room.table) return this.best >= room.opens ? 'soon' : 'closed';
    if (this.best < room.opens) return 'closed';
    if (this.banned[room.id] > this.nights) return 'banned';
    return this.bank < room.buyIn ? 'short' : '';
  }
  // Too short for every room that would have you: work a shift, and you're back at the staff game.
  get stuck() { return ROOMS.every(r => this.shut(r)); }
  shift() { this.nights++; this.side = null; this.bank = Math.max(this.bank, ROOMS[0].buyIn); }

  // Sit down for the night. Chips are the same size in every room; each one is worth more.
  sit(id) {
    const room = ROOMS.find(r => r.id === id); if (this.shut(room)) throw new Error(`can't sit in ${id}`);
    this.room = room; this.bank -= room.buyIn; this.nights++; this.side = null; this.sitting = { room: id, chips: NIGHT.stack };
    const people = TABLES[room.table].people, fresh = people.filter(w => !this.tips[w]);
    for (const w of people) this.tips[w] ??= [w === 'renata' ? 'weak' : 'bluff'];
    if (this.has('trash')) for (const w of people) if (this.tips[w].length < 2) this.tips[w].push('strong');
    this.night = new Crowd(Math.floor(this.random() * 2 ** 31), TABLES[room.table], { tells: people.map(w => this.tells[w]), notes: people.map(w => this.notes[w]), you: people.map(w => this.you[w]), clear: this.self.faces?.clear, fame: this.self.fame });
    this.moves = 0; this.watched = 0; this.reads = this.self.reads || 0;
    return { night: this.night, fresh };
  }
  dollars(chips) { return chips * this.room.buyIn / NIGHT.stack; }

  get canRead() { return this.reads > 0 || this.has('marked'); }
  // How closely you're watched right now: a place in CAUGHT, or -1 when nobody can see.
  get danger() { return this.reads || this.has('blind') && !this.moves ? -1 : Math.min(this.moves + (this.self.eyes || 0), CAUGHT.length - 1); }
  // Crooked: see who's holding high cards this hand. Returns what the backs say, or 'caught'.
  readBacks() {
    if (!this.canRead || this.night.end || this.night.g.over) return null;
    const risk = this.danger < 0 ? 0 : CAUGHT[this.danger];
    if (this.reads) this.reads--; else { this.moves++; this.deeds.cheats++; } // the dealer's own read is only good eyes
    if (this.random() < risk) { this.night.end = 'caught'; return 'caught'; }
    return this.night.g.cards.map((h, i) => i && !this.night.g.folded[i] ? h.map(c => c >> 2 >= 8) : null); // ten and up
  }
  // Clean: the last look someone gave you, once a night.
  watchAgain(seat) {
    if (!this.has('watch') || this.watched >= EDGES.watch.each) return null;
    const last = this.night.faces[seat]; if (!last) return null;
    this.watched++; return last;
  }

  afterHand() { this.sitting.chips = this.night.stacks[0]; }
  // The night is over (or you got up). Returns what it came to.
  finish() {
    const n = this.night, room = this.room, out = { end: n.end || 'left', chips: n.stacks[0], first: false, opened: [], ban: 0, offer: null }, before = this.best;
    if (out.chips > NIGHT.stack && !this.moves) this.deeds.honest++;
    if (out.end === 'caught') { this.deeds.caught++;              // first time: what's on the table. Second time: a ban as well
      out.chips = 0; this.caught[room.id] = (this.caught[room.id] || 0) + 1;
      if (this.caught[room.id] >= 2 || this.self.strict) { out.ban = this.self.ban || BAN; this.banned[room.id] = this.nights + out.ban; this.caught[room.id] = 1; }
    }
    out.won = this.dollars(out.chips) - room.buyIn;
    if (out.end === 'won' && !this.beaten.includes(room.id)) {
      this.beaten.push(room.id); out.first = true; out.offer = PAIRS.find(p => !p.some(e => this.has(e)))?.filter(e => !this.self.clean || EDGES[e].kind === 'clean') || null;
    }
    if (out.end === 'broke') this.broke++;
    this.stand(out.chips); this.side = out.end === 'caught' ? null : { room: room.id, hands: 0 };
    out.opened = ROOMS.filter(r => r.opens > before && r.opens <= this.best);
    this.night = null;
    return out;
  }
  stand(chips) { this.bank += chips * ROOMS.find(r => r.id === this.sitting.room).buyIn / NIGHT.stack; this.earned(); this.sitting = null; }
  // Rooms open for what you win at poker, so whatever you're up from side games is left out. Go broke and that's forgotten.
  earned() { this.luck = Math.min(this.luck, this.bank); this.best = Math.max(this.best, this.bank - Math.max(0, this.luck)); }
  lucky(won) { this.bank += won; this.luck += won; this.earned(); }
  take(edge) { if (this.has(edge)) return; this.edges.push(edge); if (EDGES[edge].kind === 'clean') this.deeds.passed++; }

  // Your reputation, from crooked (below zero) to clean (above). It picks the career's ending, which gets
  // built after the fun check. Until then it's only counted. Show it in the room, never as a bar.
  get reputation() { const d = this.deeds; return d.honest + d.passed * 3 - d.cheats - d.caught * 4; }
  get standing() { return this.reputation >= 5 ? 'clean' : this.reputation <= -5 ? 'crooked' : 'between'; }
}
