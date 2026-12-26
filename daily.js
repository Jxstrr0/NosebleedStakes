// The table of the day: everyone in the world gets the same people, the same looks and the same cards, once a day.
// No drawing (that's daily-table.js), and nothing here touches a career: no money, edges, goals or reputation.
//
// What "the same cards" means: every hand has its own shuffle, fixed by the day. Your two cards, the cards of everyone
// still sitting, and all five in the middle are the same for everybody, whatever happened in the hands before. And each
// person's choices come from the day, the hand and how often they've acted, so play the same way and you get the same night.
import { choices, randomFrom, shuffled } from './rules.js';
import { PEOPLE, newMemory, newTells } from './players.js';
import { Crowd, TABLES, NIGHT } from './crowd.js';
import { ROOMS } from './career.js';
import { cashGame, STACK } from './climb.js';
import { STARTERS } from './starters.js';

export const HANDS = 12;

// Which table sits on which day, Monday first. To change it, add a line that starts on a day that hasn't come yet:
// changing a line that's in use would give people different tables on the same day. A test checks.
export const WEEKS = [
  { from: 1, tables: ['prairie', 'late', 'regulars', 'fuses', 'loud', 'waiting', 'quiet'] },
  { from: 3, cash: true, tables: ['prairie', 'late', 'regulars', 'fuses', 'loud', 'waiting', 'quiet'] }, // Christmas Day 2026: a plain cash game, like the career (climb.js)
];

// ---------- which day it is ----------
// The table changes at midnight in Saskatoon, everywhere at once, so two friends in different places always have the
// same one. Saskatchewan never changes its clocks: it's always six hours behind UTC. Day 1 is 23 December 2026.
const DAY = 864e5, SHIFT = 6 * 36e5, FIRST = Date.UTC(2026, 11, 23);
export const dayAt = time => Math.max(1, Math.floor((time - SHIFT - FIRST) / DAY) + 1);
export const opensAt = day => FIRST + SHIFT + (day - 1) * DAY; // when that day's table opened
export const dateOf = day => new Date(FIRST + (day - 1) * DAY).toLocaleDateString('en-CA', { timeZone: 'UTC', month: 'long', day: 'numeric' });
const weekOf = day => WEEKS.findLast(w => w.from <= day);
export const tableOn = day => weekOf(day).tables[(day + 1) % 7]; // day 1 was a Wednesday

// A stream of random numbers for one thing on one day.
function stream(...parts) {
  let h = 0x4e425344; for (const n of parts) { h = Math.imul(h ^ n, 0x9E3779B1); h ^= h >>> 15; h = Math.imul(h, 0x85EBCA77); h ^= h >>> 13; }
  return randomFrom(h);
}
export const dayTells = day => { const id = tableOn(day); return Object.fromEntries(TABLES[id].people.map((who, i) => [who, newTells(who, stream(day, 0, i + 1))])); };

// ---------- the night ----------
const KEPT = ['stacks', 'cleaned', 'brokeBy', 'you', 'memory', 'notes', 'angry', 'hand', 'took', 'dealer', 'end']; // everything that carries over between hands

export class DailyNight extends Crowd {
  constructor(day, saved) {
    const id = tableOn(day), old = { ...TABLES[id], plain: day < 2 }, table = weekOf(day).cash ? cashGame(old, ROOMS.find(r => r.tables.includes(id))) : old, tells = dayTells(day); // plain: day 1 had already begun when people's bets started saying something (docs/tells.md)
    super(0, table, { tells: table.people.map(w => tells[w]) });
    this.day = day; this.dealer = Math.floor(stream(day, 0)() * 4);
    this.moves = saved?.moves || []; this.at = 0; // your moves this hand, and how many have been played
    if (saved) for (const k of KEPT) this[k] = structuredClone(saved.night[k]);
    this.keep();
  }
  // How things stood before this hand. Close the game and it's dealt again, with the moves you'd already made.
  keep() { this.kept = structuredClone(Object.fromEntries(KEPT.map(k => [k, this[k]]))); }

  // Seat 2 gets the same two cards whether or not seat 1 is still here.
  shuffle() {
    const deck = shuffled(stream(this.day, this.hand)), here = this.stacks.map((s, i) => s ? i : -1).filter(i => i >= 0);
    const hands = [...here, ...here.map(i => i + 4)].map(i => deck[i]);
    return [...hands, ...deck.slice(8), ...deck.slice(0, 8).filter(c => !hands.includes(c))];
  }
  startHand() { this.at = 0; return super.startHand(); }
  // A move you made before the game was closed, or null if this one is new.
  get again() {
    const m = this.moves[this.at]; if (!m || this.g.turn) return m || null; // only judged on your own turn: what you can do then depends on whose turn it is
    const can = choices(this.g);
    const fine = m.type === 'raise' ? can.raise && m.to >= can.raise.min && m.to <= can.raise.max : can[m.type];
    if (!fine) this.moves.length = this.at; // the game was updated in between and this no longer fits, so it's your move again
    return fine ? m : null;
  }
  yours(move) {
    if (this.at >= this.moves.length) this.moves.push({ ...move }); this.at++;
    this.random = stream(this.day, this.hand, 0, this.at); super.yours(move);
  }
  theirs() { this.random = stream(this.day, this.hand, this.g.turn, this.seen[this.g.turn].length + 1); return super.theirs(); }
  handOver() { this.moves = []; this.at = 0; if (this.hand >= HANDS && !this.end) this.end = 'left'; this.keep(); }
}

// ---------- your one try ----------
// It answers to the same names as a Career, for what the table on screen asks of one, but it has no edges and no bank.
// Everyone sits as the night cleaner with the same money, so nothing from a career helps or hurts.
export class Daily {
  constructor(day, saved) {
    this.day = day; this.table = tableOn(day); this.tells = dayTells(day);
    this.tally = saved?.tally || { won: 0, lost: 0, folded: 0 };
    this.night = new DailyNight(day, saved);
    const people = TABLES[this.table].people, each = list => Object.fromEntries(people.map((w, i) => [w, list(w, i + 1)]));
    this.tips = each(w => [PEOPLE[w].tip ?? 'bluff']); this.you = each((w, i) => this.night.you[i]); this.notes = each((w, i) => this.night.notes[i]);
    this.room = { id: ROOMS.find(r => r.tables.includes(this.table)).id, name: 'The daily table', buyIn: NIGHT.stack }; // that room's cards and chips, but a chip is always a dollar
    this.sitting = { chips: this.night.stacks[0] }; this.self = STARTERS.cleaner;
    this.taught = true; this.told = ['lift']; this.caught = {};
  }
  save() { const { day, tally, night: n } = this; return structuredClone({ v: 1, day, tally, moves: n.moves, night: n.kept, chips: this.done ? n.stacks[0] : undefined, hands: n.hand }); }
  get done() { return !!this.night.end; }
  get line() { return `Hand ${Math.max(1, this.night.hand)} of ${HANDS}`; }
  dollars(chips) { return chips; }
  afterHand() {
    const n = this.night, r = n.outcome; this.sitting.chips = n.stacks[0];
    this.tally[r.winners.includes(0) ? 'won' : n.g.folded[0] ? 'folded' : 'lost']++; n.handOver(); return false;
  }
  // What a career can do that this can't.
  has() { return false; } can() { return false; }
  get canRead() { return false; } get canShow() { return false; } get canBuyBack() { return false; }
  get short() { return 0; } get refill() { return 0; } topUp() { return 0; } // everyone gets the same chips
  get goal() { return null; } get final() { return ''; } get danger() { return 0; } get standing() { return 'between'; }
}

// What's saved on this phone, read back carefully. A try from another day is over, finished or not.
export function readTry(text, day) {
  try { const s = JSON.parse(text); return s?.v === 1 && s.day === day && s.night?.stacks?.length === 4 ? s : null; } catch { return null; }
}

// ---------- telling a friend ----------
export const upDown = chips => { const n = chips - NIGHT.stack; return n > 0 ? `up $${n}` : n < 0 ? `down $${-n}` : 'even'; };
// It says how you did, never which hands you won: your friend is about to be dealt the same ones.
export function shareText(s) {
  const { won, lost, folded } = s.tally, end = s.night.end;
  return `Nosebleed Stakes, the daily table for ${dateOf(s.day)}\n${end === 'won' ? 'I cleaned them out' : end === 'broke' ? 'I went broke' : `I left ${upDown(s.chips)}`} in ${s.hands} hand${s.hands === 1 ? '' : 's'}.\n${'🟩'.repeat(won)}${'🟥'.repeat(lost)}${'⬜'.repeat(folded)}`;
}
// The link carries your score, so the game can compare the two of you. "3-262-12" is day 3, $262, 12 hands.
export const shareCode = s => [s.day, s.chips, s.hands].join('-');
export function readCode(text) {
  const m = /^(\d{1,5})-(\d{1,3})-(\d{1,2})$/.exec(text || ''); if (!m) return null; const [day, chips, hands] = m.slice(1).map(Number);
  return day >= 1 && chips <= most(day) && hands >= 1 && hands <= HANDS ? { day, chips, hands } : null;
}
const most = day => NIGHT.stack + 3 * (weekOf(day).cash ? STACK : 140); // all the chips on the table: everyone brought 140 before the cash games
// Who did better: more money, and if it's the same, fewer hands to clean them out. Above zero is you.
export const compare = (a, b) => a.chips - b.chips || (a.chips ? b.hands - a.hands : a.hands - b.hands);
