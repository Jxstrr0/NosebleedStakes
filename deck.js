// How the cards and chips look: every style of face, and a back and a set of chips for each room.
// It only paints. room.js puts these on the table. The people are drawn by people.js.
import { PAINT as P, LAMP } from './paint.js';
import { RANKS } from './rules.js';

export const CARD = [320, 448];
const NARROW = "'Barlow Semi Condensed', 'Arial Narrow', sans-serif", FANCY = 'Limelight, Georgia, serif', INK = P.ink, NIGHT = '#17131f';
const box = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const ring = (c, x, y, w, h, r, col, line) => { c.strokeStyle = col; c.lineWidth = line; c.beginPath(); c.roundRect(x, y, w, h, r); c.stroke(); };
const dot = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const plate = (c, w, h, paper, edge = INK) => { box(c, 0, 0, w, h, 32, edge); box(c, 8, 8, w - 16, h - 16, 25, paper); };

// ---------- suits ----------
// Drawn, not typed, so they look the same on every phone. Each fits a box one wide and one high around the middle.
const SUITS = [
  c => { for (const [x, y] of [[0, -.24], [-.25, .1], [.25, .1]]) { c.moveTo(x + .235, y); c.arc(x, y, .235, 0, 7); } c.moveTo(-.1, -.05); c.lineTo(.1, -.05); c.quadraticCurveTo(.05, .32, .2, .48); c.lineTo(-.2, .48); c.quadraticCurveTo(-.05, .32, -.1, -.05); },
  c => { c.moveTo(0, -.52); c.quadraticCurveTo(.14, -.2, .38, 0); c.quadraticCurveTo(.14, .2, 0, .52); c.quadraticCurveTo(-.14, .2, -.38, 0); c.quadraticCurveTo(-.14, -.2, 0, -.52); },
  c => { c.moveTo(0, .48); c.bezierCurveTo(-.2, .24, -.48, .06, -.48, -.19); c.bezierCurveTo(-.48, -.52, -.08, -.54, 0, -.24); c.bezierCurveTo(.08, -.54, .48, -.52, .48, -.19); c.bezierCurveTo(.48, .06, .2, .24, 0, .48); },
  c => { c.moveTo(0, -.5); c.bezierCurveTo(.16, -.26, .47, -.1, .47, .14); c.bezierCurveTo(.47, .4, .14, .4, .06, .2); c.quadraticCurveTo(.07, .38, .2, .48); c.lineTo(-.2, .48); c.quadraticCurveTo(-.07, .38, -.06, .2); c.bezierCurveTo(-.14, .4, -.47, .4, -.47, .14); c.bezierCurveTo(-.47, -.1, -.16, -.26, 0, -.5); },
];
function suit(c, s, x, y, size, col) { c.save(); c.translate(x, y); c.scale(size, size); c.beginPath(); SUITS[s](c); c.restore(); c.fillStyle = col; c.fill(); }
const TWO = [P.black, P.red, P.red, P.black], FOUR = ['#11692f', '#1f5fc0', P.red, P.black];
const word = r => r === 'T' ? '10' : r;
function rank(c, r, x, y, size, col, font = NARROW, most = 999) { c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = `700 ${size}px ${font}`; if (r === 'T') c.letterSpacing = `${-size * .05}px`; c.fillText(word(r), x, y, most); c.letterSpacing = '0px'; }

// ---------- the people as kings, queens and jacks ----------
// Clubs, diamonds, hearts, spades.
const COURT = { K: ['farmer', 'collector', 'mentor', 'bigshot'], Q: ['dealer', 'allin', 'coats', 'careful'], J: ['cook', 'rigger', 'legend', 'drunk'] };
const GROUND = ['#1d4a3c', '#7a3324', '#6b2430', '#2a2a50'];
function hat(c, r, s) { // sits where the top of the head is. s: half a head
  c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 5; c.fillStyle = P.brass; c.beginPath();
  if (r === 'K') { c.moveTo(-.72 * s, 0); c.lineTo(-.86 * s, -.72 * s); c.lineTo(-.4 * s, -.36 * s); c.lineTo(0, -.9 * s); c.lineTo(.4 * s, -.36 * s); c.lineTo(.86 * s, -.72 * s); c.lineTo(.72 * s, 0); c.quadraticCurveTo(0, .2 * s, -.72 * s, 0); }
  else { c.moveTo(-.7 * s, .02 * s); c.quadraticCurveTo(-.44 * s, -.26 * s, -.24 * s, -.2 * s); c.quadraticCurveTo(-.08 * s, -.3 * s, 0, -.68 * s); c.quadraticCurveTo(.08 * s, -.3 * s, .24 * s, -.2 * s); c.quadraticCurveTo(.44 * s, -.26 * s, .7 * s, .02 * s); c.quadraticCurveTo(0, .2 * s, -.7 * s, .02 * s); }
  c.fill(); c.stroke(); for (const [x, y] of r === 'K' ? [[-.86, -.76], [0, -.94], [.86, -.76]] : [[0, -.7]]) { dot(c, x * s, y * s, .13 * s, INK); dot(c, x * s, y * s, .085 * s, P.glow); }
  dot(c, 0, -.08 * s, .1 * s, P.red);
}
function court(c, r, s, x, y, w, h) {
  const who = COURT[r][s], half = w * .285; c.save(); c.beginPath(); c.roundRect(x, y, w, h, 16); c.clip(); c.fillStyle = GROUND[s]; c.fillRect(x, y, w, h);
  c.fillStyle = 'rgb(255 206 134 / .2)'; c.beginPath(); c.moveTo(x + w * .3, y); c.lineTo(x + w * .7, y); c.lineTo(x + w * 1.15, y + h); c.lineTo(x - w * .15, y + h); c.fill(); // the lamp's beam
  const cy = y + h * (r === 'J' ? .43 : .49); window.People.person(c, who, x + w / 2, cy, half, { ...window.People.REST, yaw: r === 'Q' ? .16 : -.12, ex: r === 'Q' ? .3 : -.25, smirk: r === 'J' ? .7 : .2 }, LAMP, 0);
  if (r !== 'J') { c.save(); c.translate(x + w / 2 + (r === 'Q' ? .1 : -.08) * half, cy - (who === 'coats' ? 1.5 : 1.3) * half); hat(c, r, half); c.restore(); }
  c.restore(); ring(c, x, y, w, h, 16, INK, 6);
}
// The big ace of spades: the lamp cut out of it, and the cleaner's mop.
function mopAndLamp(c, x, y, k) {
  c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = P.glow; c.beginPath(); c.moveTo(-26, 0); c.quadraticCurveTo(-20, -24, -6, -28); c.lineTo(6, -28); c.quadraticCurveTo(20, -24, 26, 0); c.fill(); c.fillRect(-1.5, -46, 3, 20);
  c.globalAlpha = .3; c.beginPath(); c.moveTo(-24, 3); c.lineTo(24, 3); c.lineTo(46, 54); c.lineTo(-46, 54); c.fill(); c.globalAlpha = 1;
  c.strokeStyle = P.brass; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(16, 6); c.lineTo(-9, 40); c.stroke(); c.lineWidth = 3; for (const a of [-14, -8, -2, 4]) { c.beginPath(); c.moveTo(-9, 39); c.quadraticCurveTo(-12 + a * .6, 46, -11 + a * 1.2, 55); c.stroke(); } c.restore();
}

// ---------- faces ----------
export const FACES = {
  today: { name: 'Today’s', says: 'The rank and suit in the middle. The card on top covers most of the one under it.', paint(c, w, h, r, s, col) { plate(c, w, h, P.card); rank(c, r, w / 2, 200, 212, col); suit(c, s, w / 2, 326, 150, col); } },
  corner: { name: 'Big corner', says: 'A huge rank in the corner, so you can read both cards when they overlap or when you only lift an edge.',
    paint(c, w, h, r, s, col) { plate(c, w, h, P.card); c.save(); c.beginPath(); c.roundRect(8, 8, w - 16, h - 16, 25); c.clip(); suit(c, s, w * .67, h * .73, 262, col); c.restore(); rank(c, r, r === 'T' ? 98 : 84, 178, 210, col, NARROW, 164); suit(c, s, 78, 238, 84, col); } },
  people: { name: 'The regulars', says: 'Kings, queens and jacks are the people who play here. The ace of spades has your mop on it.',
    paint(c, w, h, r, s, col) { plate(c, w, h, P.card); const big = COURT[r]; if (big) court(c, r, s, 100, 26, w - 124, h - 52); else if (r === 'A') { suit(c, s, w * .6, h * .58, s === 3 ? 250 : 200, col); if (s === 3) mopAndLamp(c, w * .6, h * .6, 1.05); } else suit(c, s, w * .62, h * .66, 184, col);
      rank(c, r, r === 'T' ? 82 : 62, 138, big ? 144 : 160, col, NARROW, big ? 74 : 132); suit(c, s, 60, 190, 68, col); } },
  gilt: { name: 'Old casino', says: 'Lettering from the game’s own title and a double brass line, like a deck from 1930.',
    paint(c, w, h, r, s, col) { plate(c, w, h, '#fff6df'); ring(c, 21, 21, w - 42, h - 42, 15, P.brass, 5); ring(c, 31, 31, w - 62, h - 62, 9, P.brass, 2); rank(c, r, w / 2, 212, 196, col, FANCY, 236); suit(c, s, w / 2, 318, 142, col); for (const [x, y] of [[31, 31], [w - 31, 31], [31, h - 31], [w - 31, h - 31]]) { dot(c, x, y, 13, '#fff6df'); suit(c, s, x + Math.sign(w / 2 - x) * 4, y + Math.sign(h / 2 - y) * 4, 26, col); } } },
  dark: { name: 'After dark', says: 'Black cards with bright suits. The boldest one, and the furthest from a real deck.', light: true,
    paint(c, w, h, r, s, col) { plate(c, w, h, NIGHT, P.brass); suit(c, s, w * .64, h * .68, 216, col); rank(c, r, r === 'T' ? 96 : 82, 172, 200, col, NARROW, 160); suit(c, s, 76, 228, 76, col); } },
};
const BRIGHT = ['#fff0d8', '#ff5a5f', '#ff5a5f', '#fff0d8'], BRIGHT4 = ['#5fd08a', '#62a8ff', '#ff5a5f', '#fff0d8'];

// ---------- what each room does to its cards and chips ----------
const wear = (c, w, h) => { // the same scuffs on every card, front and back, so a crease can never give a card away
  c.save(); c.beginPath(); c.roundRect(8, 8, w - 16, h - 16, 25); c.clip(); c.fillStyle = 'rgb(168 116 52 / .16)'; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgb(120 78 40 / .3)'; c.lineWidth = 16; c.beginPath(); c.roundRect(10, 10, w - 20, h - 20, 24); c.stroke();
  c.fillStyle = 'rgb(255 250 235 / .5)'; c.beginPath(); c.moveTo(w, h - 74); c.lineTo(w - 70, h); c.lineTo(w, h); c.fill(); c.strokeStyle = 'rgb(70 42 26 / .55)'; c.lineWidth = 3; c.beginPath(); c.moveTo(w, h - 74); c.lineTo(w - 70, h); c.stroke(); c.restore(); };
const gilt = (c, w, h) => { ring(c, 5, 5, w - 10, h - 10, 28, P.brass, 7); };
const lampMark = (c, x, y, k, a, b) => { c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = b; c.globalAlpha *= .3; c.beginPath(); c.moveTo(-30, -2); c.lineTo(30, -2); c.lineTo(56, 56); c.lineTo(-56, 56); c.fill(); c.globalAlpha /= .3; c.fillStyle = a; c.beginPath(); c.moveTo(-38, 0); c.quadraticCurveTo(-30, -34, -9, -40); c.lineTo(9, -40); c.quadraticCurveTo(30, -34, 38, 0); c.fill(); c.fillRect(-2.5, -64, 5, 26); c.fillStyle = b; c.beginPath(); c.arc(0, 1, 12, 0, Math.PI); c.fill(); c.restore(); };
const panel = (c, w, h, col, pad = 24, r = 14) => { box(c, pad, pad, w - pad * 2, h - pad * 2, r, col); c.save(); c.beginPath(); c.roundRect(pad, pad, w - pad * 2, h - pad * 2, r); c.clip(); };
const twice = (c, w, h, fn) => { for (const a of [0, Math.PI]) { c.save(); c.translate(w / 2, h / 2); c.rotate(a); fn(c); c.restore(); } }; // the same both ways up, like a real back
function stripes(c, w, h, back, line, gap = 45, thick = 9) { panel(c, w, h, back, 30, 15); c.strokeStyle = line; c.lineWidth = thick; for (let i = -h; i < w + h; i += gap) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.moveTo(i, 0); c.lineTo(i - h, h); c.stroke(); } c.restore(); }
function skyline(c, w, y, col, lit) { let r = 5; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let x = 0; x < w;) { const b = 24 + rnd() * 26, t = 34 + rnd() * 96; c.fillStyle = col; c.fillRect(x, y - t, b - 3, t); c.fillStyle = lit; for (let a = x + 6; a < x + b - 9; a += 10) for (let v = y - t + 9; v < y - 8; v += 14) if (rnd() < .5) c.fillRect(a, v, 5, 7); x += b; } }

const face = (c, a, edge = INK) => { dot(c, 128, 128, 128, edge); dot(c, 128, 128, 119, a); };
const spots = (c, b, n, wide, from = 0, to = 119) => { c.fillStyle = b; for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n; c.beginPath(); c.arc(128, 128, to, a, a + wide); c.arc(128, 128, from, a + wide, a, true); c.fill(); } };
const circle = (c, r, col, line) => { c.strokeStyle = col; c.lineWidth = line; c.beginPath(); c.arc(128, 128, r, 0, 7); c.stroke(); };
const band = (c, a, b, n, share, foot = INK) => { c.fillStyle = a; c.fillRect(0, 0, 512, 64); c.fillStyle = b; for (let i = 0; i < n; i++) c.fillRect(i * 512 / n, 0, 512 / n * share, 64); c.fillStyle = foot; c.fillRect(0, 54, 512, 10); };

// top(c, colours): the round face, 256 wide. side(c, colours): the edge, unrolled, 512 by 64.
export const ROOMS_LOOK = {
  today: { name: 'Today’s', says: 'The same cards and chips in every room.',
    back(c, w, h, paper = P.card, edge) { plate(c, w, h, paper, edge); stripes(c, w, h, P.back, P.backLine); }, chips: P.chips,
    top(c, [a, b]) { face(c, a); spots(c, b, 6, .42); dot(c, 128, 128, 80, a); circle(c, 64, b, 8); }, side(c, [a, b]) { band(c, a, b, 6, 6 / 13); } },
  staff: { name: 'The staff game', says: 'A tired deck with a bent corner, and cheap plastic chips that don’t quite match. Every card is worn the same way, so the wear never gives one away.', wear,
    back(c, w, h, paper = '#f4e6c8', edge) { plate(c, w, h, paper, edge); panel(c, w, h, '#3d6f96', 34, 10); c.fillStyle = '#a9c4d2'; for (let y = 0; y < 13; y++) for (let x = 0; x < 9; x++) { const X = 40 + x * 30, Y = 44 + y * 30; c.beginPath(); c.moveTo(X, Y - 10); c.lineTo(X + 10, Y); c.lineTo(X, Y + 10); c.lineTo(X - 10, Y); c.fill(); } c.restore(); ring(c, 34, 34, w - 68, h - 68, 10, '#f4e6c8', 5); },
    chips: [['#b5473f', '#8d2f2c'], ['#e6dcc2', '#b8a988'], ['#3f6f9c', '#2a4f74']],
    top(c, [a, b]) { face(c, a); spots(c, b, 28, .1, 96); circle(c, 92, b, 5); circle(c, 58, b, 4); c.strokeStyle = 'rgb(255 250 235 / .4)'; c.lineWidth = 5; c.lineCap = 'round'; for (const [x, y, u, v] of [[84, 110, 122, 92], [140, 168, 178, 150]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.stroke(); } }, side(c, [a, b]) { band(c, a, b, 26, .4); } },
  floor: { name: 'The main floor', says: 'The house deck: casino red with the lamp on it. Striped clay chips with the lamp in the middle.',
    back(c, w, h, paper = P.card, edge) { plate(c, w, h, paper, edge); panel(c, w, h, '#8f1f36', 24, 14); c.strokeStyle = '#b23a4e'; c.lineWidth = 5; for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + Math.cos(a) * 400, h / 2 + Math.sin(a) * 400); c.stroke(); } c.restore(); ring(c, 36, 36, w - 72, h - 72, 9, '#f0c9a0', 4); dot(c, w / 2, h / 2, 98, P.card); dot(c, w / 2, h / 2, 90, '#8f1f36'); twice(c, w, h, c => { c.translate(0, -26); lampMark(c, 0, 0, .8, '#ffe2a0', '#ffce86'); }); },
    chips: [['#c5283d', '#fff3df'], ['#1f7a52', '#fff3df'], ['#1c1a33', '#ffc857']],
    top(c, [a, b]) { face(c, a); spots(c, b, 8, .36, 84); circle(c, 84, b, 5); dot(c, 128, 128, 72, b); lampMark(c, 128, 134, .98, a, a); }, side(c, [a, b]) { band(c, a, b, 8, .45); } },
  limit: { name: 'The high-limit room', says: 'Midnight blue with brass fans. Heavy, quiet chips with a brass ring let into them.', edge: gilt,
    back(c, w, h) { plate(c, w, h, '#141a3a', P.brass); panel(c, w, h, '#161d44', 20, 14); c.lineWidth = 4; for (let y = 9; y >= 0; y--) for (let x = -1; x < 6; x++) { const X = x * 64 + (y % 2 ? 32 : 0) + 16, Y = 448 - y * 46 + 14; dot(c, X, Y, 44, '#161d44'); for (const r of [43, 30, 17]) { c.strokeStyle = r === 43 ? P.brass : '#8d6b34'; c.beginPath(); c.arc(X, Y, r, 0, 7); c.stroke(); } } c.restore(); ring(c, 20, 20, w - 40, h - 40, 14, P.brass, 5); },
    chips: [['#5a1526', '#e0a53c'], ['#152a5c', '#e0a53c'], ['#e9dcc2', '#8c5a24']],
    top(c, [a, b]) { face(c, a); spots(c, b, 4, .2, 92); circle(c, 90, b, 9); c.save(); c.translate(128, 128); c.fillStyle = b; for (let i = 0; i < 16; i++) { c.rotate(Math.PI / 8); c.beginPath(); c.moveTo(-3, 0); c.lineTo(0, -70); c.lineTo(3, 0); c.fill(); } c.restore(); dot(c, 128, 128, 26, a); circle(c, 26, b, 6); }, side(c, [a, b]) { band(c, a, b, 4, .22); c.fillStyle = b; c.fillRect(0, 22, 512, 9); } },
  nosebleeds: { name: 'The nosebleeds', says: 'Black and gold, with the city below. Your biggest chips become gold plaques.', edge: gilt, plaque: 2,
    back(c, w, h) { plate(c, w, h, '#0d0a14', P.brass); panel(c, w, h, '#120d1e', 20, 14); twice(c, w, h, c => { dot(c, 58, 74, 26, '#ffdf9a'); dot(c, 47, 67, 24, '#120d1e'); for (const [x, y] of [[-96, 36], [-54, 66], [-10, 30], [104, 32], [-118, 78]]) dot(c, x, y, 3.5, P.glow); c.translate(-160, 0); skyline(c, 330, 206, '#3b2a18', P.brass); }); c.fillStyle = P.brass; c.fillRect(0, h / 2 - 3, w, 6); c.restore(); ring(c, 20, 20, w - 40, h - 40, 14, P.brass, 5); },
    chips: [['#15111f', '#e0a53c'], ['#f1e7dc', '#a8763a'], ['#d9992e', '#5a3410']],
    top(c, [a, b]) { face(c, a, b === '#e0a53c' ? '#6b4a1c' : INK); circle(c, 104, b, 14); for (let i = 0; i < 12; i++) dot(c, 128 + Math.cos(i * .5236) * 104, 128 + Math.sin(i * .5236) * 104, 6, a); c.save(); c.beginPath(); c.arc(128, 128, 78, 0, 7); c.clip(); c.translate(48, 0); skyline(c, 170, 186, b, a); c.fillStyle = b; c.fillRect(0, 186, 170, 5); dot(c, 104, 74, 13, b); c.restore(); }, side(c, [a, b]) { band(c, a, b, 1, 0); c.fillStyle = b; c.fillRect(0, 14, 512, 7); c.fillRect(0, 38, 512, 7); },
    slab(c, [a, b]) { box(c, 0, 0, 256, 160, 26, INK); box(c, 6, 6, 244, 148, 22, a); ring(c, 20, 20, 216, 120, 12, b, 6); c.save(); c.translate(46, 0); skyline(c, 164, 128, b, a); c.restore(); dot(c, 196, 44, 11, b); } },
};
const roomLook = id => ROOMS_LOOK[id] || ROOMS_LOOK.today;

// The three things room.js and the picking page ask for.
export function paintFace(c, id, { face: f = 'today', four = false, room = 'today' } = {}) {
  const F = FACES[f], s = id & 3, R = roomLook(room); F.paint(c, ...CARD, RANKS[id >> 2], s, (F.light ? four ? BRIGHT4 : BRIGHT : four ? FOUR : TWO)[s]); R.wear?.(c, ...CARD); if (!F.light) R.edge?.(c, ...CARD);
}
// A black deck is black at the edges on the back too.
export function paintBack(c, { face: f, room = 'today' } = {}) { const R = roomLook(room); R.back(c, ...CARD, ...(FACES[f]?.light ? [NIGHT, P.brass] : [])); R.wear?.(c, ...CARD); }
