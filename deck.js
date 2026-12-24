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

// A sheet of dark glass with a bright edge, and light across one corner.
function sheet(c, w, h, edge, dark, light) { box(c, 0, 0, w, h, 26, edge); box(c, 6, 6, w - 12, h - 12, 21, dark); const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, `rgb(170 255 226 / ${light})`); g.addColorStop(.45, `rgb(170 255 226 / ${light * .2})`); g.addColorStop(1, `rgb(170 255 226 / ${light * .6})`); box(c, 6, 6, w - 12, h - 12, 21, g); }

// ---------- faces ----------
export const FACES = {
  glass: { name: 'Glass', says: 'Black glass with a lit edge. The rank is as big as it can be, so you can read it from across the table.', light: true, // Kelbo picked this look, 23 December 2026
    paint(c, w, h, r, s, col) { sheet(c, w, h, '#bff3e0', '#0a1311', .17); c.fillStyle = col; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.font = `600 200px Geist, 'Arial Narrow', sans-serif`; c.letterSpacing = r === 'T' ? '-22px' : '0px'; c.fillText(word(r), r === 'T' ? 14 : 26, 176, 200); c.letterSpacing = '0px'; suit(c, s, w * .64, h * .7, 200, col); suit(c, s, 66, 234, 74, col); } },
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
const BRIGHT = ['#f2fffa', '#ff5468', '#ff5468', '#f2fffa'], BRIGHT4 = ['#5fd08a', '#62a8ff', '#ff5a5f', '#fff0d8'];

// ---------- what each room does to its cards and chips ----------
const wear = (c, w, h) => { // the same scuffs on every card, front and back, so a crease can never give a card away
  c.save(); c.beginPath(); c.roundRect(6, 6, w - 12, h - 12, 21); c.clip(); c.lineCap = 'round'; c.strokeStyle = 'rgb(225 245 238 / .3)'; c.lineWidth = 2.5; for (const [x, y, u, v] of [[210, 60, 290, 24], [226, 84, 300, 58], [40, 400, 120, 420], [30, 372, 74, 392]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.stroke(); }
  c.fillStyle = 'rgb(225 245 238 / .5)'; c.beginPath(); c.moveTo(w, h - 60); c.lineTo(w - 24, h - 40); c.lineTo(w - 56, h); c.lineTo(w, h); c.fill(); c.restore(); };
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
  staff: { name: 'The staff game', says: 'A scratched deck and cloudy acrylic chips that don’t quite match. Every card is worn the same way, so the wear never gives one away.', wear,
    back(c, w, h) { sheet(c, w, h, '#6f988b', '#12231f', .1); c.strokeStyle = 'rgb(150 200 185 / .4)'; c.lineWidth = 5; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(34, 50 + i * 43.5); c.lineTo(w - 34, 50 + i * 43.5); c.stroke(); } },
    chips: [['#a9beb7', '#4b635b'], ['#466c60', '#a9cabf'], ['#33403d', '#8aa49c']],
    top(c, [a, b]) { face(c, a); circle(c, 94, b, 7); c.strokeStyle = 'rgb(240 255 250 / .35)'; c.lineWidth = 4; c.lineCap = 'round'; for (const [x, y, u, v] of [[84, 110, 122, 92], [140, 168, 178, 150]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.stroke(); } }, side(c, [a, b]) { band(c, a, b, 12, .3); } },
  floor: { name: 'The main floor', says: 'Rings of light pressed into the glass, on the cards and the chips.',
    back(c, w, h) { sheet(c, w, h, '#9fe0cb', '#0b1f1a', .14); c.save(); c.beginPath(); c.roundRect(20, 20, w - 40, h - 40, 12); c.clip(); c.strokeStyle = 'rgb(150 240 210 / .5)'; c.lineWidth = 4; for (const r of [40, 80, 120, 160, 200, 240]) { c.beginPath(); c.arc(w / 2, h / 2, r, 0, 7); c.stroke(); } c.restore(); },
    chips: P.chips, top(c, [a, b]) { face(c, a, b); circle(c, 90, b, 8); dot(c, 128, 128, 34, b); }, side(c, [a, b]) { band(c, a, a, 1, 0); c.fillStyle = b; c.fillRect(0, 22, 512, 8); } },
  limit: { name: 'The high-limit room', says: 'One frame inside another, like looking down a hall of glass doors.',
    back(c, w, h) { sheet(c, w, h, '#bff3e0', '#0b1f1a', .16); c.strokeStyle = 'rgb(160 245 216 / .55)'; c.lineWidth = 4; for (let i = 0; i < 6; i++) { c.beginPath(); c.roundRect(34 + i * 21, 34 + i * 30, w - 68 - i * 42, h - 68 - i * 60, 12); c.stroke(); } },
    chips: P.chips, top(c, [a, b]) { face(c, a, b); circle(c, 100, b, 5); circle(c, 84, b, 5); spots(c, b, 4, .5, 100); suit(c, 1, 128, 128, 84, b); }, side(c, [a, b]) { band(c, a, b, 4, .18); c.fillStyle = b; c.fillRect(0, 22, 512, 7); } },
  nosebleeds: { name: 'The nosebleeds', says: 'The city in lit glass. Your biggest chips become clear plaques.', plaque: 2,
    back(c, w, h) { sheet(c, w, h, '#ffffff', '#0a1916', .22); twice(c, w, h, c => { dot(c, 58, 74, 24, '#eafff6'); dot(c, 47, 67, 22, '#0d1e1a'); c.translate(-140, 0); skyline(c, 280, 206, '#2f6a5b', '#eafff6'); }); c.fillStyle = '#eafff6'; c.fillRect(20, h / 2 - 2, w - 40, 4); },
    chips: [['#ffffff', '#2b7a66'], ['#10211d', '#eafff6'], ['#c9f5e6', '#0f4f40']],
    top(c, [a, b]) { face(c, a, b); circle(c, 102, b, 9); c.save(); c.beginPath(); c.arc(128, 128, 82, 0, 7); c.clip(); c.translate(44, 0); skyline(c, 176, 186, b, a); c.fillStyle = b; c.fillRect(0, 186, 176, 5); c.restore(); }, side(c, [a, b]) { band(c, a, b, 1, 0); c.fillStyle = b; c.fillRect(0, 14, 512, 7); c.fillRect(0, 38, 512, 7); },
    slab(c, [a, b]) { box(c, 0, 0, 256, 160, 26, '#ffffff'); box(c, 7, 7, 242, 146, 20, a); ring(c, 20, 20, 216, 120, 12, b, 5); c.save(); c.translate(46, 0); skyline(c, 164, 128, b, a); c.restore(); } },
};
const roomLook = id => ROOMS_LOOK[id] || ROOMS_LOOK.today;

// The three things room.js and the picking page ask for.
export function paintFace(c, id, { face: f = 'today', four = false, room = 'today' } = {}) {
  const F = FACES[f], s = id & 3, R = roomLook(room); F.paint(c, ...CARD, RANKS[id >> 2], s, (F.light ? four ? BRIGHT4 : BRIGHT : four ? FOUR : TWO)[s]); R.wear?.(c, ...CARD); if (!F.light) R.edge?.(c, ...CARD);
}
// A black deck is black at the edges on the back too.
export function paintBack(c, { face: f, room = 'today' } = {}) { const R = roomLook(room); R.back(c, ...CARD, ...(FACES[f]?.light ? [NIGHT, P.brass] : [])); R.wear?.(c, ...CARD); }
