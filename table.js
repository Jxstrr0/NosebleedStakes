// The table itself, for room.js: one long sheet of thick glass with two straight sides and round ends, lit from inside.
// The better the room, the brighter the glass. The staff game's is dim, scratched and cracked.
import * as THREE from './vendor/three-0.180.0/three.module.min.js';
import { PAINT as P } from './paint.js';

const PAD = .36, ROUND = 40; // how far the glass goes past the playing part, and how many steps go around each end

// The outline of the playing part: points around it, each with the way out from there. Going `far` along the way out from
// every point draws the same table, that much bigger, so every line on it stays the same distance from the edge.
function outline({ rx, rz }) {
  const r = Math.min(rx, rz), along = Math.max(rx, rz) - r, points = [];
  for (const end of [1, -1]) for (let i = 0; i <= ROUND; i++) {
    const a = (i / ROUND - .5) * Math.PI, out = Math.cos(a) * end, side = Math.sin(a) * end; // from one straight side, around the end, to the other
    points.push(rx > rz ? { x: along * end, z: 0, dx: out, dz: side } : { x: 0, z: along * end, dx: -side, dz: out });
  }
  return { points, r };
}
// Pulls a cross-section around the outline. section: [how far out, how high, colour, strength], from the inside out.
// With colours, each blends into the next.
function sweep({ points, r }, section) {
  const spots = [], tint = [], faces = [], n = points.length, m = section.length, col = new THREE.Color();
  for (const p of points) for (const [far, y, c, k = 1] of section) { spots.push(p.x + p.dx * (r + far), y, p.z + p.dz * (r + far)); if (c) { col.set(c); tint.push(col.r, col.g, col.b, k); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = ((i + 1) % n) * m + j; faces.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3)); if (tint.length) g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 4)); g.setIndex(faces); g.computeVertexNormals(); return g;
}

// The light inside the glass, from the middle out, the betting line, and the glowing edge. One line for each room.
const SHEET = {
  staff: { inside: [['#1c5a48', .4], ['#0d3a2e', .35], ['#072019', .3], ['#0b2620', .4], ['#123a30', .5], ['#2f6a5a', .6]], line: '#5d9484', edge: ['#86b5a5', '#3f7566', '#1f4a3f'], halo: .12 },
  floor: { inside: [['#0c2320', .5], ['#081a18', .5], ['#0a211e', .55], ['#13362f', .6], ['#357566', .7], ['#a9d6c8', .9]], line: '#b9e8d9', edge: ['#c4ecdf', '#9ccdbd', '#3d7567'], halo: .16 },
  limit: { inside: [['#0c2320', .5], ['#081a18', .5], ['#0a211e', .6], ['#17413a', .7], ['#4c8f80', .8], ['#cfeee4', 1]], line: '#e9fff7', edge: ['#d8fff0', '#c4e9dd', '#4f8f80'], halo: .22 },
  nosebleeds: { inside: [['#17332e', .6], ['#0f2723', .55], ['#12332d', .65], ['#2a5a50', .8], ['#7fc0b0', .9], ['#ffffff', 1]], line: '#ffffff', edge: ['#ffffff', '#e6fff6', '#7fbfae'], halo: .34 },
};
export const roomFor = id => SHEET[id] ? id : 'limit';

export function glassTable({ add, flat, glass, picture, scene }) {
  const g = new THREE.Group(), to = { to: g }, none = new THREE.BufferGeometry(); scene.add(g); let look = SHEET.limit, shape = null;
  const lit = (order, blending = THREE.AdditiveBlending) => { const m = add(none, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending, depthWrite: false }), 0, 0, 0, to); m.renderOrder = order; return m; };
  const parts = [ // [what to draw, its cross-section]
    [add(none, glass(P.glass, { roughness: .11, envMapIntensity: 1.4 }), 0, 0, 0, { ...to, catch: true }), r => [[-r, 0], [-r / 2, 0], [PAD, 0]]],
    [lit(-23), r => [-r, -r * .5, -.02, .2, .31, PAD - .005].map((far, i) => [far, .003, ...look.inside[i]])],
    [lit(-22), () => [[-.275, .004, look.line, 0], [-.244, .004, look.line, look.halo], [-.243, .004, look.line, 1], [-.229, .004, look.line, 1], [-.228, .004, look.line, look.halo], [-.197, .004, look.line, 0]]], // the betting line, with its own small glow
    [lit(0, THREE.NormalBlending), () => [[PAD - .008, .004, look.edge[0]], [PAD + .01, -.005, look.edge[0]], [PAD + .011, -.006, look.edge[1]], [PAD + .014, -.05, look.edge[1]], [PAD + .012, -.15, look.edge[2]], [PAD + .011, -.151, look.edge[0]], [PAD - .01, -.165, look.edge[0]]]], // the thick edge, where the light comes out
    [add(none, glass('#0b0f0e', { roughness: .4, metalness: .9 }), 0, 0, 0, to), () => [[PAD - .01, -.166], [-.2, -.17], [-.5, -.35], [-.6, -1.45]]], // the steel it stands on
  ];
  // Five places for the board: only their corners, etched into the glass.
  const box = picture(160, 224, (c, w, h) => { c.strokeStyle = P.line; c.lineWidth = 3; for (const [x, y, a, b] of [[4, 4, 1, 1], [w - 4, 4, -1, 1], [4, h - 4, 1, -1], [w - 4, h - 4, -1, -1]]) { c.beginPath(); c.moveTo(x + a * 26, y); c.lineTo(x, y); c.lineTo(x, y + b * 26); c.stroke(); } });
  const places = Array.from({ length: 5 }, () => add(new THREE.PlaneGeometry(1, 1.4), flat('#ffffff', { map: box, transparent: true, opacity: .6, depthWrite: false }), 0, .008, 0, { ...to, rx: -Math.PI / 2 })); places.forEach(m => { m.renderOrder = -21; });
  // What years of the staff game did to it: scratches, two rings from mugs, and a crack at one end.
  let scuffs = null; const scuff = () => add(new THREE.PlaneGeometry(1, 1), flat('#ffffff', { transparent: true, depthWrite: false, map: picture(1024, 1024, (c, w) => {
    let n = 21; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647; c.lineCap = 'round';
    for (let i = 0; i < 46; i++) { const x = rnd() * w, y = rnd() * w, a = rnd() * 6, long = 90 * rnd(); c.strokeStyle = `rgb(235 245 240 / ${.05 + rnd() * .13})`; c.lineWidth = .8 + rnd() * 1.6; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * 40, y + Math.sin(a) * 30, x + Math.cos(a) * long, y + Math.sin(a) * long); c.stroke(); }
    c.strokeStyle = 'rgb(190 225 212 / .16)'; c.lineWidth = 7; for (const [x, y] of [[760, 230], [250, 640]]) { c.beginPath(); c.arc(x, y, 38, .4, 5.6); c.stroke(); }
    c.strokeStyle = 'rgb(225 255 244 / .9)'; c.lineWidth = 3.4; for (const line of [[[1000, 560], [930, 600], [905, 660], [840, 700], [800, 770]], [[930, 600], [860, 596], [815, 560]], [[905, 660], [925, 730], [905, 790]]]) { c.beginPath(); line.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }
  }) }), 0, .006, 0, { ...to, rx: -Math.PI / 2 });
  function build() { if (!shape) return; for (const [m, section] of parts) { m.geometry.dispose(); m.geometry = sweep(shape, section(shape.r)); } }
  function size(table) { scuffs?.scale.set(table.rx * 1.75, table.rz * 1.7, 1); }
  let last = null;
  return {
    // The nearest place to x, z that's on the glass, at least `by` in from its edge.
    inside(x, z, by) { const { rx, rz } = last, r = Math.min(rx, rz) + PAD - by, X = Math.max(rz - rx, Math.min(rx - rz, x)), dx = x - X, dz = z - last.z, d = Math.hypot(dx, dz); return d <= r ? [x, z] : [X + dx / d * r, last.z + dz / d * r]; },
    fit(table, board) { last = table; shape = outline(table); g.position.z = table.z; build(); size(table); places.forEach((m, i) => { m.position.set((i - 2) * board.gap, .008, board.z - table.z); m.scale.setScalar(board.size); }); },
    wear(room) { look = SHEET[room]; if (room === 'staff' && !scuffs) { scuffs = scuff(); scuffs.renderOrder = -20; if (last) size(last); } if (scuffs) scuffs.visible = room === 'staff'; build(); },
    set printed(on) { for (const m of places) m.visible = on; }, // the side games don't have a board
  };
}
