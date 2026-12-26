// The career: a bankroll that carries from night to night, rooms that open as you earn, and the
// edges you pick up. No drawing. One night at a table is crowd.js.
//
// People remember how you bet from one night to the next.
//
// Everything here saves as plain JSON. Dollar amounts and odds are placeholders.
import { randomFrom, chance, score, handKind, bestFive } from './rules.js';
import { PEOPLE, newTells, newMemory, noticeShow } from './players.js';
import { Crowd, TABLES, NIGHT, mixed } from './crowd.js';
import { FINALS } from './finals.js';
import { STARTERS } from './starters.js';
import { withRival, afterNight } from './rivals.js';
import { pickGoal, checkGoal } from './goals.js';
import { NIGHTS, nightFor, withNight } from './nights.js';
import { TWISTS, withTwist } from './twists.js';
import { newRounds, nextScene, turnsFor } from './rounds.js';
import { EXTRAS, cashGame, ownerOf } from './climb.js';
import { packNight, unpackNight } from './resume.js';

export const START = STARTERS.cleaner; // who you are if you don't say. Everyone's in starters.js

// `tables` take turns: sit down, and next time you'll find the other one there.
// `people` is who might turn up in a room. Some always sit at their own table (`stays` in crowd.js), and the rest change every night.
// `opens` is how much you must have had at once, ever. Once a room is open it stays open.
// `tip` is what the night's small goal pays (goals.js). It matters most lower down, where a career can drag.
export const ROOMS = [
  { id: 'staff', name: 'The staff game', tables: ['regulars', 'prairie', 'late'], people: ['renata', 'dominic', 'terry', 'dot', 'marcel', 'lorne', 'tanner', 'marivic', 'elaine', 'harpreet'], buyIn: 200, opens: 0, tip: 20 },
  { id: 'floor', name: 'The main floor', tables: ['loud', 'fuses'], people: ['ambrose', 'dominic', 'terry', 'odette', 'marcel', 'harpreet', 'ioana', 'marek'], buyIn: 600, opens: 800, tip: 60 },
  { id: 'limit', name: 'The high-limit room', tables: ['quiet', 'waiting'], people: ['renata', 'ambrose', 'terry', 'penny', 'odette', 'lorne', 'konstantin', 'marek', 'ioana'], buyIn: 1600, opens: 1800, tip: 80 },
  { id: 'nosebleeds', name: 'The nosebleeds', tables: Object.keys(FINALS), buyIn: 5000, opens: 5000 }, // no turns here: your reputation picks which one
];

// Beat a table for the first time and take one. Every edge is something new you can do. `each` is how many times a night.
export const EDGES = {
  watch: { kind: 'clean', name: 'Watch again', does: 'Three times a night, go back over someone’s last move, up close: what their face did, and whether the bet was normal for them.', each: 3 },
  marked: { kind: 'crooked', name: 'Marked before opening', does: 'You got to the cards while mopping. One look tells you what everyone is holding that hand, but not the suits. Every look is a risk.' },
  trash: { kind: 'clean', name: 'Years of watching', does: 'You know what bluffing does to everyone’s bets, and a second small sign for each of them. It’s all in your notes.' },
  blind: { kind: 'crooked', name: 'Blind spot', does: 'You know where the cameras don’t reach. Your first crooked move each night goes unnoticed.' },
  show: { kind: 'clean', name: 'Show them one', does: 'When everyone lets you have it, turn your cards over. Show a good hand and they’ll believe your next bet. Show a bluff and they’ll start calling.' },
  breaker: { kind: 'crooked', name: 'Trip the breaker', does: 'You know which switch is which. Once a night, the lights go out, the hand is off, and everyone takes their chips back.', each: 1 },
  shoe: { kind: 'clean', name: 'Money in your shoe', does: 'Go broke, and once a night you can buy straight back in. They still have your chips in front of them.', each: 1 },
  ace: { kind: 'crooked', name: 'Ace from the dustpan', does: 'You swept up a spare ace of spades. Once a night, swap it for your lower card. No camera can catch it, but win with it while the real one is showing and everyone will.', each: 1 },
};
const PAIRS = [['watch', 'marked'], ['show', 'breaker'], ['trash', 'blind'], ['shoe', 'ace']];
export const SPARE_ACE = 12 * 4 + 3;         // the ace of spades

// The chance of being caught on your first, second, third... crooked move of a night.
export const CAUGHT = [.01, .02, .06, .15, .4];
export const SHIFT = { bank: 400 };        // what a shift gets you back up to: two tries at the staff game
export const KEEP = 3;                      // best hands on the shelf
export const BAN = 3;                       // nights you're kept out of a room after a second catch

export class Career {
  constructor(seed, save, who = 'cleaner', twist = '') {
    const start = STARTERS[who];
    Object.assign(this, { who: 'cleaner', broke: 0, side: null, luck: 0, dealt: 0, endings: [], losses: 0, left: null, hands: [], goals: { done: {}, last: '' }, rival: null, rested: 0, settled: [], special: { last: 0, seen: {}, next: '' }, twist: '', kept: [], offer: null, rounds: newRounds(), owed: '' }, save || { v: 1, who, seed, nights: 0, bank: TWISTS[twist]?.bank ?? start.bank, best: TWISTS[twist]?.bank ?? start.bank, beaten: [], twist, edges: TWISTS[twist]?.bare ? [] : [...start.edges || []], caught: {}, banned: {}, tells: {}, tips: {}, notes: {}, you: {}, deeds: { honest: 0, passed: 0, cheats: 0, caught: 0 }, visits: {}, taught: who !== 'cleaner' || !!twist, told: [], sitting: null }); // taught, told: the first night's lesson. side, luck, dealt: the side games (side.js). who, broke: starters.js. endings, losses: how it's gone at the top. left: the ending Ambrose walked out of, until he's back. hands: your three best, for the shelf (shelf.js). goals: how many of each kind you've done, and the last one you were given (goals.js). rival, rested, settled: rivals.js. special: nights.js. twist: a harder career (twists.js). kept: trophies from the career before it. offer: edges you've won and haven't picked from yet
    this.beat ??= [...new Set([...this.beaten.map(t => ownerOf(TABLES[t] || {})), ...this.settled, this.rival?.who])].filter(w => PEOPLE[w]); // everyone you've sent home. Worked out as well as it can be for careers from before it was kept
    this.random = randomFrom(this.seed + this.nights * 7919 + 1);
    // Tells are shuffled once for each career, so you get to know people but no guide can.
    if (!save) { const r = randomFrom(seed); for (const who of Object.keys(PEOPLE)) { this.tells[who] = newTells(who, r); this.notes[who] = {}; this.you[who] = newMemory(); } }
    // Careers saved before there were more tables and people. A room had one table then.
    this.left ??= this.walkedOut(this.endings.at(-1)); this.visits ??= {}; this.beaten = this.beaten.map(b => ROOMS.find(r => r.id === b)?.tables[0] ?? b);
    const late = randomFrom(this.seed + 5); for (const who of Object.keys(PEOPLE)) if (!this.tells[who]) { this.tells[who] = newTells(who, late); this.notes[who] = {}; this.you[who] = newMemory(); }
    if (this.sitting) { // closed the page mid-night: your seat is kept (resume.js). If it can't be, you walked away with your chips
      const s = this.sitting.night, night = unpackNight(this); if (!night) this.stand(this.sitting.chips);
      else { this.night = night; this.table = s.table; this.room = ROOMS.find(r => r.id === this.sitting.room); this.random = randomFrom(s.career); delete this.sitting.night; }
    }
  }
  save() { const { random, night, room, table, ...rest } = this; if (night) rest.sitting = { ...this.sitting, chips: night.worth, night: packNight(this) }; return JSON.parse(JSON.stringify(rest)); }
  get final() { return FINALS[this.table] ? this.table : ''; } // which final table you're at tonight, if any
  walkedOut(ending) { return ending === 'clean' || ending === 'between' ? ending : ''; } // at the crooked ending he stays on
  has(edge) { return EXTRAS.on && this.edges.includes(edge); }
  get cash() { return !EXTRAS.on; } // plain cash games (climb.js)
  get knows() { return this.has('trash') || !EXTRAS.on && !!this.self.studied; } // knows what bluffing does to everyone's bets, from the start
  get hard() { return TWISTS[this.twist] || {}; }
  get self() { return STARTERS[this.who]; }

  // Which table is sitting in a room tonight: a name from TABLES. At the top, your reputation picks it when you sit down.
  tableFor(room) { return room.id === 'nosebleeds' ? EXTRAS.on ? this.standing : 'clean' : room.tables[(this.visits[room.id] || 0) % room.tables.length]; }

  // That table with tonight's people. It comes from the career's seed and the night, so looking again never changes it.
  // The very first night is always the same three, and so are the final tables.
  tonight(room) { const t = TABLES[this.tableFor(room)]; return this.nights && room.people ? mixed(t, room.people, randomFrom(this.seed * 31 + this.nights * 7907 + ROOMS.indexOf(room) * 101)) : t; }

  // Which room plays by its own rules tonight, as { kind, room }, or null. And a way to make sure of the next one.
  get event() { return EXTRAS.on ? nightFor(this, ROOMS) : null; }
  book(kind) { if (NIGHTS[kind]) this.special.next = kind; }

  // The same, on a special night or with whoever wants revenge in a chair. Never both, and neither at a final table.
  seated(room) { const t = this.lineup(room); return EXTRAS.on ? t : cashGame(t, room); }
  lineup(room) { const top = room.id === 'nosebleeds', t = withTwist(this.tonight(room), this, top), r = this.rival, e = this.event; if (e?.room === room.id) return withNight(t, e.kind); return r && this.nights >= r.back && !top ? withRival(t, r.who) : t; }
  peopleFor(room) { return this.seated(room).people; }

  // Why you can't sit in a room right now, or '' if you can.
  shut(room) {
    if (this.best < room.opens) return 'closed';
    if (EXTRAS.on && this.banned[room.id] > this.nights) return 'banned';
    return this.bank < room.buyIn ? 'short' : '';
  }
  // Too short for every room that would have you: work a shift, and you're back at the staff game.
  get sittable() { return ROOMS.filter(r => !this.shut(r)); }
  get scene() { return EXTRAS.on ? nextScene(this) : null; } // what you come across on your way home, if anything (rounds.js)
  get stuck() { return ROOMS.every(r => this.shut(r)); }
  shift() { this.nights++; this.side = null; this.bank = Math.max(this.bank, SHIFT.bank); }

  // The small goal waiting in a room tonight, or null: not while you're learning, and not at a final table or on a special night, which are goal enough.
  goalFor(room) {
    const table = this.tableFor(room); if (!EXTRAS.on || !this.taught || FINALS[table] || this.event?.room === room.id) return null;
    return pickGoal(this.seed + this.nights * 104729 + ROOMS.indexOf(room) * 31, table, this.peopleFor(room), this.goals.last, this.seated(room).hands);
  }

  // Sit down for the night. Chips are the same size in every room; each one is worth more.
  sit(id) {
    const room = ROOMS.find(r => r.id === id); if (this.shut(room)) throw new Error(`can't sit in ${id}`);
    const goal = this.goalFor(room); if (goal) this.goals.last = goal.id;
    let table = this.seated(room); this.table = this.tableFor(room); if (table.night) { const s = this.special; s.last = this.nights + 1; s.seen[table.night] = (s.seen[table.night] || 0) + 1; if (s.next === table.night) s.next = ''; }
    if (table.rival) this.rival.back = this.nights + 2; // settle it tonight, or they skip a night and try again
    this.visits[room.id] = (this.visits[room.id] || 0) + 1;
    this.room = room; this.bank -= room.buyIn; this.paid = room.buyIn; this.nights++; this.side = null; this.sitting = { room: id, chips: NIGHT.stack, goal };
    if (!FINALS[this.table]) table = { ...table, turns: turnsFor(this, table) }; // whoever a scene left in a different mood
    const people = table.people, fresh = this.sitting.fresh = people.filter(w => !this.tips[w]);
    for (const w of people) this.tips[w] ??= this.hard.strangers ? [] : [PEOPLE[w].tip ?? 'bluff'];
    if (this.knows) for (const w of people) if (this.tips[w].length < 2) this.tips[w].push(this.tips[w][0] === 'strong' ? 'weak' : 'strong');
    this.night = new Crowd(Math.floor(this.random() * 2 ** 31), table, { tells: people.map(w => this.tells[w]), notes: people.map(w => this.notes[w]), you: people.map(w => this.you[w]), clear: this.self.faces?.clear, fame: this.self.fame });
    this.moves = 0; this.watched = 0; this.used = {}; this.how = null; this.reads = EXTRAS.on ? (this.self.reads || 0) + (this.rounds.reads || 0) : 0; this.free = this.rounds.unseen; this.rounds.unseen = this.rounds.reads = 0;
    return { night: this.night, fresh };
  }
  dollars(chips) { return chips * this.room.buyIn / NIGHT.stack; }

  // Whether you can use an edge at this moment. The ones used after a hand have their own checks below.
  can(edge) {
    const n = this.night; if (!this.has(edge) || !n?.g || n.g.over || n.end || (this.used[edge] || 0) >= (EDGES[edge].each ?? Infinity)) return false;
    if (edge === 'breaker' && n.table.dark) return false; // somebody got there first
    return edge !== 'ace' || !n.g.folded[0] && ![...n.g.cards[0], ...n.g.board].includes(SPARE_ACE); // no use if everyone can already see the real one
  }
  // How closely you're watched right now: a place in CAUGHT, or -1 when nobody can see.
  // A blind spot makes the first move free (so does turning a camera away, rounds.js), and it doesn't count toward the next ones. Neither do the first few in a blackout.
  get danger() { const n = this.moves - this.has('blind') - (this.night?.table.unseen || 0) - (this.free || 0); return n < 0 ? -1 : Math.min(n + (this.self.eyes || 0), CAUGHT.length - 1); }
  // Every crooked move goes through here. Returns true if someone saw.
  cheat(edge) {
    const risk = this.danger < 0 ? 0 : CAUGHT[this.danger];
    this.moves++; this.deeds.cheats++; this.used[edge] = (this.used[edge] || 0) + 1;
    if (this.random() >= risk) return false;
    this.night.end = 'caught'; this.how = edge; return true;
  }
  get canRead() { return this.can('marked') || this.reads > 0 && !!this.night?.g && !this.night.g.over && !this.night.end; }
  // Crooked: see the ranks everyone's holding this hand, never the suits. Returns what the backs say, or 'caught'.
  readBacks() {
    if (!this.canRead) return null;
    if (this.reads) this.reads--; else if (this.cheat('marked')) return 'caught'; // the dealer's own read is only good eyes
    return this.night.backs = this.night.g.cards.map((h, i) => i && !this.night.g.folded[i] ? h.map(c => c >> 2).sort((a, b) => b - a) : null);
  }
  // Crooked: the lights go out and the hand is off.
  tripBreaker() { if (!this.can('breaker')) return null; if (this.cheat('breaker')) return 'caught'; this.night.callOff(); return 'off'; }
  // Crooked: the spare ace for your lower card. Returns which card changed, 0 or 1. It's done under the table, so
  // the cameras never see it and it doesn't make them look harder. The real ace is the risk.
  swapAce() { if (!this.can('ace')) return null; this.used.ace = 1; this.deeds.cheats++; return this.night.swapIn(SPARE_ACE); }
  // Clean: you bet, they all let go, and you turn your cards over. Everyone still at the table remembers.
  get canShow() { const n = this.night, r = n?.outcome; return !!(this.has('show') && r && !r.off && !r.shown && r.winner === 0 && n.betOn[0] >= 0 && n.g.board.length && !n.end && this.shownHand !== n.hand && n.sleeve === null); }
  showOne() {
    if (!this.canShow) return null; const n = this.night, good = chance(n.g.cards[0], n.g.board, n.random, 200) > .55;
    this.shownHand = n.hand; for (const m of n.about(0)) noticeShow(m, good); return good ? 'good' : 'bluff';
  }
  // Clean: broke, but there's money in your shoe. Sit back down at the same table.
  get canBuyBack() { return this.has('shoe') && this.night?.end === 'broke' && !this.night.table.prizes && !this.used.shoe && this.bank >= this.room.buyIn; }
  buyBack() {
    if (!this.canBuyBack) return false; this.used.shoe = 1; this.bank -= this.room.buyIn; this.paid += this.room.buyIn;
    this.night.stacks[0] = this.sitting.chips = NIGHT.stack; this.night.end = null; return true;
  }
  // Topping up: between hands, back to a full stack out of your own money, as at any cash game. It only refills chips you still
  // have, so going broke still ends the night. What you add counts as paid in, or the night would look better than it was.
  // `short` is how many chips it would take right now (0 if you can't), and `refill` how many of those you can pay for.
  get short() { const n = this.night; return n?.table.deep && !n.table.prizes && !n.end && (!n.g || n.g.over) && n.stacks[0] ? Math.max(0, NIGHT.stack - n.stacks[0]) : 0; }
  get refill() { return Math.min(this.short, Math.floor(this.bank * NIGHT.stack / this.room.buyIn)); }
  topUp() {
    const chips = this.refill; if (!chips) return 0; const cost = this.dollars(chips); this.bank -= cost; this.paid += cost; this.night.stacks[0] += chips;
    this.sitting.chips = this.night.worth; this.sitting.added = (this.sitting.added || 0) + chips; return chips;
  }
  // Clean: the last look someone gave you, a few times a night.
  watchAgain(seat) {
    if (!this.has('watch') || this.watched >= EDGES.watch.each) return null;
    const last = this.night.faces[seat]; if (!last) return null;
    this.watched++; return last;
  }

  get goal() { return this.sitting?.goal || null; } // tonight's goal and how it's going
  // Returns true if you just won with your best hand yet, and it's one worth saying so about. A hand only counts once, even if the game is closed while it's being shown.
  afterHand() {
    const n = this.night, r = n.outcome; this.sitting.chips = n.worth; if (n.counted === n.hand) return false; n.counted = n.hand;
    const goal = this.goal; if (goal && checkGoal(goal, n)) this.goals.done[goal.id] = (this.goals.done[goal.id] || 0) + 1;
    if (!r?.winners.includes(0) || r.twin || n.g.board.length < 3) return false;
    const cards = bestFive([...n.g.cards[0], ...n.g.board]), kind = handKind(score(cards)); if (kind < 2) return false;
    const mine = { cards, table: this.table, night: this.nights, won: n.table.prizes ? null : this.dollars(r.change) };
    this.hands = [...this.hands, mine].sort((a, b) => score(b.cards) - score(a.cards)).slice(0, KEEP); // the same hand twice: the first one stays ahead
    return this.hands[0] === mine && kind >= 4;
  }
  // The night is over (or you got up). Returns what it came to.
  finish() {
    const n = this.night, room = this.room, out = { end: n.end || 'left', table: this.table, chips: n.worth, first: false, added: this.dollars(this.sitting.added || 0), opened: [], ban: 0, offer: null, ending: '', how: this.how || (n.outcome?.twin ? 'twin' : null) }, before = this.best;
    // Police in the room and you've been cheating: that's being caught too, and it's always a ban.
    const booked = out.end === 'raid' && (this.moves > 0 || !!this.used?.ace); if (booked) { this.deeds.caught++; out.ban = this.self.ban || BAN; this.banned[room.id] = this.nights + out.ban; }
    if (out.end === 'caught') { this.deeds.caught++;              // first time: what's on the table. Second time: a ban as well
      out.chips = 0; this.caught[room.id] = (this.caught[room.id] || 0) + 1;
      if (this.caught[room.id] >= 2 || this.self.strict) { out.ban = this.self.ban || BAN; this.banned[room.id] = this.nights + out.ban; this.caught[room.id] = 1; }
    }
    out.won = this.dollars(out.chips) - this.paid;
    if (out.won > 0 && !this.moves && !this.used?.ace) this.deeds.honest++;
    out.beat = this.cash ? [...new Set(n.cleaned.map(i => n.people[i]))].filter(w => !this.beat.includes(w)) : []; this.beat.push(...out.beat); // new names on the list
    const owner = this.cash && n.cleaned.some(i => n.people[i] === ownerOf(n.table));
    if ((out.end === 'won' || owner) && !this.beaten.includes(this.table)) {
      this.beaten.push(this.table); out.first = true;
      // A new pair each time. After those run out, a second chance at the ones you passed up.
      const left = kind => Object.keys(EDGES).find(e => EDGES[e].kind === kind && !this.has(e)), again = [left('clean'), left('crooked')];
      const pair = PAIRS.find(p => !p.some(e => this.has(e))) || (again.every(Boolean) || this.self.clean ? again : []), offer = pair.filter(e => e && (!this.self.clean || EDGES[e].kind === 'clean'));
      this.offer = out.offer = EXTRAS.on && offer.length && !this.hard.bare ? offer : null;
    }
    if (this.final && out.end === 'won') { out.ending = this.final; this.left = this.walkedOut(this.final); if (!this.endings.includes(this.final)) this.endings.push(this.final); this.owed = this.final; } else if (this.final && out.won < 0) this.losses++;
    if (out.end === 'broke') this.broke++;
    out.rival = afterNight(this, n, out.end);
    out.tip = this.goal?.done ? room.tip : 0; // on top of `won`, which is only what the table paid
    this.stand(out.chips); this.side = out.end === 'caught' || out.end === 'raid' ? null : { room: room.id, hands: 0 };
    out.opened = ROOMS.filter(r => r.opens > before && r.opens <= this.best);
    this.night = null;
    return out;
  }
  stand(chips) { const room = ROOMS.find(r => r.id === this.sitting.room); this.bank += chips * room.buyIn / NIGHT.stack + (this.goal?.done ? room.tip : 0); this.earned(); this.sitting = null; }
  // Rooms open for what you win at poker, so whatever you're up from side games is left out. Go broke and that's forgotten.
  earned() { this.luck = Math.min(this.luck, this.bank); this.best = Math.max(this.best, this.bank - Math.max(0, this.luck)); }
  lucky(won) { this.bank += won; this.luck += won; this.earned(); }
  take(edge) { this.offer = null; if (this.has(edge)) return; this.edges.push(edge); if (EDGES[edge].kind === 'clean') this.deeds.passed++; }

  // Your reputation, from crooked (below zero) to clean (above). It picks the final table and the ending.
  // Show it in the room, never as a bar.
  get reputation() { const d = this.deeds; return d.honest + d.passed * 3 - d.cheats - d.caught * 4 + this.rounds.rep; }
  get standing() { return !EXTRAS.on ? 'between' : this.reputation >= 5 ? 'clean' : this.reputation <= -5 ? 'crooked' : 'between'; }
}
