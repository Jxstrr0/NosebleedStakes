// The table itself, for room.js: a long casino poker table, with two straight sides and round ends. From the middle
// out: felt with the betting line and five places for the board, a wooden track with cup holders, and a padded rail.
import * as THREE from './vendor/three-0.180.0/three.module.min.js';
import { PAINT as P } from './paint.js';

const TRACK = .15, PAD = .27, ROUND = 40; // how wide the wood and the padding are, and how many steps go around each end

// The outline of the felt: points around it, each with the way out from there. Going `far` along the way out from
// every point draws the same table, that much bigger, so every line on it stays the same distance from the edge.
function outline({ rx, rz }) {
  const r = Math.min(rx, rz), along = Math.max(rx, rz) - r, points = [];
  for (const end of [1, -1]) for (let i = 0; i <= ROUND; i++) {
    const a = (i / ROUND - .5) * Math.PI, out = Math.cos(a) * end, side = Math.sin(a) * end; // from one straight side, around the end, to the other
    points.push(rx > rz ? { x: along * end, z: 0, dx: out, dz: side } : { x: 0, z: along * end, dx: -side, dz: out });
  }
  return { points, r };
}
// Pulls a cross-section around the outline. section: [how far out from the edge of the felt, how high], from the inside out.
function sweep({ points, r }, section) {
  const spots = [], uv = [], faces = [], n = points.length, m = section.length;
  for (const p of points) for (const [far, y] of section) { const x = p.x + p.dx * (r + far), z = p.z + p.dz * (r + far); spots.push(x, y, z); uv.push(x, z); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = ((i + 1) % n) * m + j; faces.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(faces); g.computeVertexNormals(); return g;
}
const band = (from, to, y) => [[from, y], [to, y]];
const PADDING = Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (1 - i / 10); return [TRACK + PAD / 2 + Math.cos(a) * PAD / 2, .02 + Math.sin(a) * .13]; });

export function casinoTable({ add, toon, flat, picture, scene, ink }) {
  const g = new THREE.Group(), to = { to: g }, none = new THREE.BufferGeometry(); scene.add(g);
  // Speed cloth: the felt has small suits woven into it, only just lighter than the rest.
  const cloth = picture(256, 256, (c, w) => { c.fillStyle = P.felt; c.fillRect(0, 0, w, w); c.fillStyle = P.weave; c.font = '46px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; [...'♠♦♣♥'].forEach((s, i) => c.fillText(`${s}\uFE0E`, 64 + (i % 2) * 128, 64 + (i >> 1) * 128)); });
  cloth.wrapS = cloth.wrapT = THREE.RepeatWrapping; cloth.repeat.set(1.7, -1.7);
  const line = flat(P.line), part = (mat, section, o = {}) => ({ m: add(none, mat, 0, 0, 0, { ...to, ...o }), section });
  const parts = [
    part(toon('#ffffff', { map: cloth }), r => [[-r, 0], [-r / 2, 0], [0, 0]], { catch: true }),
    part(line, r => band(-.21 * r, -.21 * r + .022, .003)), part(line, r => band(-.21 * r + .045, -.21 * r + .055, .003)), // the betting line
    part(toon(P.track), () => [[-.012, 0], [0, .03], [TRACK, .03]], { catch: true }),
    part(toon(P.brass), () => [[-.02, .001], [-.01, .036], [.012, .036]]),
    part(toon(P.rail), () => PADDING, { cast: true, catch: true, ink: true }),
    part(flat(P.stitch), () => band(TRACK + PAD * .5 - .006, TRACK + PAD * .5 + .006, .153)),     // the seam along the top of the padding
    part(toon(P.wood), () => [[TRACK + PAD - .03, .02], [TRACK + PAD - .03, -.3], [-.1, -.55], [-.35, -1.45]]),
  ];
  const seam = new THREE.Mesh(none, ink(.02)); parts[5].m.add(seam);
  // Eight cup holders: all the rims are drawn in one go and all the holes in another, which is kinder to a phone.
  const CUPS = 8, cups = [[new THREE.CylinderGeometry(.062, .062, .02, 24), toon(P.steel), .036], [new THREE.CircleGeometry(.046, 24).rotateX(-Math.PI / 2), flat(P.ink), .0475]]
    .map(([shape, mat, y]) => { const m = new THREE.InstancedMesh(shape, mat, CUPS); m.position.y = y; m.frustumCulled = false; g.add(m); return m; });
  // Five places for the board, printed on the felt.
  const box = picture(160, 224, (c, w, h) => { c.strokeStyle = P.line; c.lineWidth = 5; c.beginPath(); c.roundRect(5, 5, w - 10, h - 10, 16); c.stroke(); });
  const places = Array.from({ length: 5 }, () => add(new THREE.PlaneGeometry(1, 1.4), flat('#ffffff', { map: box, transparent: true, opacity: .38, depthWrite: false }), 0, .004, 0, { ...to, rx: -Math.PI / 2 })); places.forEach(m => { m.renderOrder = -21; });
  return {
    fit(table, board) {
      const shape = outline(table), { points, r } = shape; g.position.z = table.z;
      for (const { m, section } of parts) { m.geometry.dispose(); m.geometry = sweep(shape, section(r)); } seam.geometry = parts[5].m.geometry;
      for (let i = 0; i < CUPS; i++) { const p = points[Math.round((i + .5) * points.length / CUPS) % points.length], spot = new THREE.Matrix4().setPosition(p.x + p.dx * (r + TRACK / 2 + .004), 0, p.z + p.dz * (r + TRACK / 2 + .004)); for (const m of cups) m.setMatrixAt(i, spot); }
      for (const m of cups) m.instanceMatrix.needsUpdate = true;
      places.forEach((m, i) => { m.position.set((i - 2) * board.gap, .004, board.z - table.z); m.scale.setScalar(board.size); });
    },
    set printed(on) { for (const m of places) m.visible = on; }, // the side games don't have a board
  };
}
