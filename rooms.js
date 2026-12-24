// The rooms behind the table, for room.js. Each is one painted wall, the same wall upside down in a polished floor, and a
// few bars of steel and light. You climb from a loading dock to the top floor (penthouse.js), and it gets brighter.
// `tools` are room.js's own helpers. Only the room you're in is kept, to go easy on a phone.
import * as THREE from './vendor/three-0.180.0/three.module.min.js';
import { PAINT as P } from './paint.js';

const WIDE = 26, HIGH = 11, FLOOR = -1.45, BACK = -7, DOTS = 96; // DOTS: how finely the wall is painted
const rand = (n = 7) => () => (n = (n * 16807) % 2147483647) / 2147483647;
// Out of focus, by painting it small and stretching it. (Safari can't blur a canvas.)
function soft(c, k, w, h, paint, mode = 'source-over') { const s = document.createElement('canvas'); s.width = w / k; s.height = h / k; const p = s.getContext('2d'); p.scale(1 / k, 1 / k); paint(p); c.save(); c.globalCompositeOperation = mode; c.imageSmoothingQuality = 'high'; c.drawImage(s, 0, 0, w, h); c.restore(); }
function towers(c, w, h, base, tall, col, lit, rnd, wide, share) {
  for (let x = -20; x < w;) { const bw = wide * (.7 + rnd()), y = base - tall * (.35 + rnd() * .65); c.fillStyle = col; c.fillRect(x, y, bw, h);
    for (let a = x + 6; a < x + bw - 6; a += 9) for (let b = y + 9; b < h; b += 12) if (rnd() < share) { c.fillStyle = lit[Math.floor(rnd() * lit.length)]; c.globalAlpha = .35 + rnd() * .65; c.fillRect(a, b, 4.5, 4.5); } c.globalAlpha = 1; x += bw + rnd() * 20; }
}
const glowing = (c, w, h, x, y, wide, tall, alpha) => soft(c, 24, w, h, p => { for (let i = 5; i > 0; i--) { p.fillStyle = `rgb(150 235 210 / ${alpha / 5})`; p.fillRect(x - wide * i * .5, y - wide * i * .4, wide * i, tall + wide * i * .8); } }, 'screen');

const WALLS = {
  staff(c, w, h) { // painted block, a steel shutter, and one tube of light
    const rnd = rand(33), mid = w / 2, b = 38; c.fillStyle = '#0b1211'; c.fillRect(0, 0, w, h);
    for (let y = 0, k = 0; y < h; y += b, k++) for (let x = -(k % 2) * b; x < w; x += b * 2) { const v = rnd() * 8; c.fillStyle = `rgb(${15 + v} ${23 + v} ${21 + v})`; c.fillRect(x + 1.5, y + 1.5, b * 2 - 3, b - 3); }
    c.fillStyle = '#080e0d'; c.fillRect(mid - 250, h - 480, 410, 480); for (let y = h - 480; y < h; y += 22) { const g = c.createLinearGradient(0, y, 0, y + 22); g.addColorStop(0, '#2c3d39'); g.addColorStop(.7, '#131d1b'); g.addColorStop(1, '#070c0b'); c.fillStyle = g; c.fillRect(mid - 239, y, 388, 22); }
    glowing(c, w, h, mid + 212, h - 545, 60, 340, .5); c.fillStyle = '#eafff7'; c.fillRect(mid + 207, h - 555, 10, 352); c.fillStyle = '#26322f'; c.fillRect(mid + 202, h - 564, 20, 11); c.fillRect(mid + 202, h - 203, 20, 11);
  },
  floor(c, w, h) { // a long dark hall: fins of smoked glass, each with a thread of light, and other tables alight behind them
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#020504'); g.addColorStop(.7, '#081412'); g.addColorStop(1, '#10231f'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    soft(c, 3, w, h, p => { for (let row = 0; row < 3; row++) for (let i = -4; i <= 4; i++) { const k = .55 + row * .3, x = w / 2 + (i + (row % 2) / 2) * 330 * k, y = h - 190 + row * 62, rx = 105 * k; p.strokeStyle = `rgb(190 245 225 / ${.35 + row * .22})`; p.fillStyle = '#0c2a24'; p.lineWidth = 3 + row; p.beginPath(); p.ellipse(x, y, rx, rx * .2, 0, 0, 7); p.fill(); p.stroke(); } });
    for (let x = w / 2 - 121 * 10.5; x < w; x += 121) { const f = c.createLinearGradient(x, 0, x + 62, 0); f.addColorStop(0, 'rgb(120 190 172 / .3)'); f.addColorStop(.12, 'rgb(40 80 70 / .3)'); f.addColorStop(1, 'rgb(4 10 9 / .55)'); c.fillStyle = f; c.fillRect(x, 0, 62, h); c.fillStyle = 'rgb(205 250 234 / .75)'; c.fillRect(x, 0, 2, h); }
  },
  limit(c, w, h) { // a wall of windows, close to the city
    const rnd = rand(33), g = c.createLinearGradient(0, 0, 0, h); P.sky.forEach((k, i) => g.addColorStop([0, .6, 1][i], k)); c.fillStyle = g; c.fillRect(0, 0, w, h);
    soft(c, 2, w, h, p => towers(p, w, h, h * .98, h * .62, '#050d0d', ['#8fd6c4', '#e8dcc0', '#c9efe4'], rnd, 85, .13)); towers(c, w, h, h * 1.12, h * .5, '#030808', ['#d9fff2', '#f3e2bf', '#7fbfae'], rnd, 105, .16);
  },
};

export function rooms({ add, flat, picture, scene }) {
  let now = '', g = null; const bar = flat(P.brassDark), line = flat('#cffbea');
  const pool = picture(128, 128, c => { const f = c.createRadialGradient(64, 64, 5, 64, 64, 64); f.addColorStop(0, 'rgb(120 190 172 / .3)'); f.addColorStop(1, 'rgb(120 190 172 / 0)'); c.fillStyle = f; c.fillRect(0, 0, 128, 128); });
  function build(room) {
    const to = { to: g = new THREE.Group() }, map = picture(WIDE * DOTS, HIGH * DOTS, WALLS[room]), mid = FLOOR + HIGH / 2, wall = new THREE.PlaneGeometry(WIDE, HIGH);
    add(wall, flat('#ffffff', { map }), 0, mid, BACK, to).renderOrder = -40; add(wall, flat('#ffffff', { map, side: THREE.BackSide }), 0, FLOOR - HIGH / 2, BACK, { ...to, rx: Math.PI }).renderOrder = -40; // and in the floor
    add(new THREE.PlaneGeometry(40, 16), flat(room === 'staff' ? '#0a100f' : P.floor, { transparent: true, opacity: room === 'staff' ? .84 : .6 }), 0, FLOOR, 0, { ...to, rx: -Math.PI / 2 }).renderOrder = -38;
    add(new THREE.PlaneGeometry(13, 9), flat('#ffffff', { map: pool, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: room === 'staff' ? .6 : 1 }), 0, FLOOR + .01, 0, { ...to, rx: -Math.PI / 2 }).renderOrder = -37;
    if (room === 'limit') for (let i = -6; i < 6; i++) add(new THREE.BoxGeometry(.07, HIGH, .2), bar, (i + .5) * 1.9, mid, BACK + .15, to);
    if (room !== 'staff') { add(new THREE.BoxGeometry(WIDE, .035, .03), line, 0, FLOOR + .06, BACK + .3, to); for (const d of [-1, 1]) add(new THREE.BoxGeometry(.03, .03, 9), line, d * 6.6, FLOOR + .05, BACK / 2 + 1, to); }
    scene.add(g);
  }
  return {
    show(room) { if (room === now) return; now = room; if (g) { scene.remove(g); g.traverse(m => { m.geometry?.dispose(); if (m.material?.map && m.material.map !== pool) m.material.map.dispose(); }); g = null; } if (WALLS[room]) build(room); }, // the top floor is in penthouse.js, so nothing is built for it here
    get group() { return g; },
  };
}

// What shiny things reflect: a dark box with a few strips of light in it. It's taken once, when the game opens, and
// small: at the usual 256 it was a quarter of the graphics work of opening the game.
export function reflections(renderer) {
  const s = new THREE.Scene(), g = new THREE.PMREMGenerator(renderer); s.background = new THREE.Color('#0a1413');
  const strip = (c, k, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); s.add(m); };
  for (let i = -4; i <= 4; i++) strip('#bfe9dc', i % 2 ? 2.5 : 1, .16, 7, .1, i * 1.7, 3.5, -9); strip('#ffffff', 5, 9, .1, .12, 0, 6, -2); strip('#dffaf0', 3, 14, .05, .08, 0, 5, 3);
  const { texture } = g.fromScene(s, .02, .1, 100, { size: 64 }); g.dispose(); return texture;
}
