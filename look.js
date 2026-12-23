// The look test: one corner of the casino in 3D, with a drawn person in the chair. Only for deciding
// the look. No poker is played here.
//
// The room is 3D with flat, stepped light and ink outlines. The person is a live drawing on a flat
// sheet. The same three lights are used for both: a warm lamp above, teal from the right, pink from the left.
import * as THREE from './vendor/three-0.180.0/three.module.min.js';
import { LOOKS } from './looks.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, $ = id => document.getElementById(id);
const INK = '#160b1e', TEAL = '#38e0d2', PINK = '#ff4f7b', WARM = '#ffd9a0', FELT = '#0f6266';

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('room'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('oops').hidden = false; throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.BasicShadowMap; // hard-edged shadows on purpose
const scene = new THREE.Scene(); scene.background = new THREE.Color('#1a0f28');
const camera = new THREE.PerspectiveCamera(50, 1, .1, 60);

// ---------- helpers ----------
const steps = new THREE.DataTexture(new Uint8Array([70, 70, 70, 255, 165, 165, 165, 255, 255, 255, 255, 255]), 3, 1); steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true;
const toon = (color, more = {}) => new THREE.MeshToonMaterial({ color, gradientMap: steps, ...more });
const flat = (color, more = {}) => new THREE.MeshBasicMaterial({ color, ...more });
// Ink: the same shape again, pushed out a little and seen from behind.
const inkFor = {};
function ink(mesh, width = .018) {
  const m = inkFor[width] ??= new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { w: { value: width }, c: { value: new THREE.Color(INK) } },
    vertexShader: 'uniform float w; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * w, 1.); }', fragmentShader: 'uniform vec3 c;\nvoid main(){\ngl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n}' });
  mesh.add(new THREE.Mesh(mesh.geometry, m)); return mesh;
}
function add(geo, mat, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz;
  m.castShadow = !!o.cast; m.receiveShadow = !!o.catch; if (o.ink) ink(m, o.ink); (o.to || scene).add(m); return m;
}
function picture(w, h, paint) { // a texture painted with ordinary 2D drawing
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const lathe = pts => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 48);

// ---------- light ----------
scene.add(new THREE.HemisphereLight('#7a63b8', '#3a1838', 1.5));
const lamp = new THREE.SpotLight(WARM, 95, 14, .43, .03, 1.6); lamp.position.set(-.5, 5.4, -.1); lamp.target.position.set(0, 0, -.35);
lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.camera.near = 1; lamp.shadow.camera.far = 9; lamp.shadow.bias = -.002; lamp.shadow.normalBias = .025; scene.add(lamp, lamp.target);
const teal = new THREE.PointLight(TEAL, 30, 12, 1.6); teal.position.set(4, 2.2, -3.4); scene.add(teal);
const pink = new THREE.PointLight(PINK, 24, 12, 1.6); pink.position.set(-4, 2, -3.2); scene.add(pink);

// ---------- the room ----------
// The far window, painted like a cartoon background: night sky, city, lights.
const city = picture(1024, 1024, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#141a4a'); g.addColorStop(.55, '#4b2a78'); g.addColorStop(1, '#d8577a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffe9c4'; c.beginPath(); c.arc(300, 230, 62, 0, 7); c.fill(); c.fillStyle = '#4a3a80'; c.beginPath(); c.arc(272, 214, 56, 0, 7); c.fill();
  let r = 3; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,240,220,${.3 + rnd() * .6})`; c.fillRect(rnd() * w, rnd() * h * .5, 3, 3); }
  for (const [y0, col, lit] of [[520, '#5a3277', '#ffb27a'], [640, '#33205a', '#ffd27a'], [770, '#1b1238', '#6ff0e4']]) for (let x = -20; x < w;) {
    const bw = 60 + rnd() * 90, y = y0 + rnd() * 150 - 60; c.fillStyle = col; c.fillRect(x, y, bw, h);
    for (let a = x + 10; a < x + bw - 12; a += 20) for (let b = y + 16; b < h; b += 26) if (rnd() < .38) { c.fillStyle = lit; c.fillRect(a, b, 9, 12); } x += bw + rnd() * 8; }
});
const wall = toon('#5c2650'), brass = toon('#e0a53c'), dark = toon('#33173d'), wood = toon('#5b2527');
const back = -7;
{ // a wall with two tall arched windows cut out of it
  const s = new THREE.Shape([new THREE.Vector2(-9, -3), new THREE.Vector2(9, -3), new THREE.Vector2(9, 8), new THREE.Vector2(-9, 8)]);
  for (const x of [-1.75, 1.75]) {
    const p = new THREE.Path(); p.moveTo(x - 1.25, .3); p.lineTo(x + 1.25, .3); p.lineTo(x + 1.25, 3.9); p.absarc(x, 3.9, 1.25, 0, Math.PI); p.lineTo(x - 1.25, .3); s.holes.push(p);
    const rim = new THREE.CurvePath(), a = (i, n) => new THREE.Vector3(x + Math.cos(i / n * Math.PI) * 1.25, 3.9 + Math.sin(i / n * Math.PI) * 1.25, 0);
    const line = [new THREE.Vector3(x + 1.25, .3, 0), ...Array.from({ length: 17 }, (_, i) => a(i, 16)), new THREE.Vector3(x - 1.25, .3, 0)];
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line, false, 'catmullrom', .1), 60, .09, 6), brass, 0, 0, back + .3, { ink: .03 });
    add(new THREE.BoxGeometry(.06, 4.9, .06), brass, x, 2.7, back + .1); for (const y of [1.6, 2.9]) add(new THREE.BoxGeometry(2.5, .05, .05), brass, x, y, back + .1);
  }
  add(new THREE.ShapeGeometry(s, 24), wall, 0, 0, back);
  add(new THREE.PlaneGeometry(9, 9), flat('#ffffff', { map: city }), 0, 2.6, back - 2.5);
  for (const x of [-3.55, 0, 3.55]) { // columns
    add(new THREE.CylinderGeometry(.27, .27, 9, 20), toon('#7b3560'), x, 2, back + .55, { ink: .03 });
    for (const y of [.35, 4.6]) add(new THREE.CylinderGeometry(.35, .35, .2, 20), brass, x, y, back + .55, { ink: .025 });
  }
}
{ // curtain on the left, lit pink
  const g = new THREE.PlaneGeometry(2.6, 8, 60, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 11) * .14); g.computeVertexNormals();
  add(g, toon('#a3223f', { side: THREE.DoubleSide }), -3.5, 2, -5.3, { ry: .5 });
}
const screens = []; // slot machines on the right, lit teal
const reel = k => picture(256, 256, (c, w, h) => { c.fillStyle = '#0c4a58'; c.fillRect(0, 0, w, h); c.fillStyle = '#eafff8'; c.fillRect(16, 60, 224, 130); c.font = 'bold 84px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle';
  ['7', '♦', '♣', '♥'].forEach((_, i, a) => { if (i < 3) { const s = a[(i * k + k) % 4]; c.fillStyle = s === '♣' ? '#1b1238' : '#d2284a'; c.fillText(s, 54 + i * 74, 128); } }); c.strokeStyle = '#0c4a58'; c.lineWidth = 6; c.strokeRect(88, 60, 2, 130); c.strokeRect(164, 60, 2, 130); c.fillStyle = TEAL; c.fillRect(16, 18, 224, 24); c.fillStyle = PINK; c.fillRect(16, 208, 224, 24); });
for (let i = 0; i < 3; i++) {
  const g = new THREE.Group(); g.position.set(2.25 + i * .75, -.75, -4.3 + i * .75); g.rotation.y = -.75; scene.add(g);
  const body = add(new THREE.BoxGeometry(.95, 2.7, .7), toon('#3a2a78'), 0, 1.0, 0, { to: g }); const hull = new THREE.Mesh(body.geometry, flat(INK, { side: THREE.BackSide })); hull.scale.set(1.05, 1.02, 1.07); body.add(hull);
  screens.push(add(new THREE.PlaneGeometry(.78, .78), flat('#fff', { map: reel(i + 1) }), 0, 1.6, .36, { to: g }));
  add(new THREE.CylinderGeometry(.47, .47, .7, 20, 1, false, -Math.PI / 2, Math.PI), brass, 0, 2.35, 0, { to: g, rx: Math.PI / 2, ink: .025 });
  add(new THREE.BoxGeometry(.85, .12, .3), brass, 0, .95, .45, { to: g });
}
{ // the lamp you sit under
  add(new THREE.CylinderGeometry(.02, .02, 4, 6), dark, 0, 5.4, -2.2);
  add(lathe([[.12, .5], [.2, .42], [.62, .1], [.98, -.1], [1, -.16]]), toon('#1f6b63', { side: THREE.DoubleSide }), 0, 3.3, -2.2, { ink: .025 });
  add(new THREE.TorusGeometry(1, .035, 8, 48), brass, 0, 3.14, -2.2, { rx: Math.PI / 2 });
  add(new THREE.CircleGeometry(.93, 40), flat('#fff0c2'), 0, 3.16, -2.2, { rx: Math.PI / 2 });
}

// ---------- the table ----------
const RX = 2.75, RZ = 2.15;
const felt = picture(1024, 1024, (c, w) => {
  c.fillStyle = FELT; c.fillRect(0, 0, w, w); c.strokeStyle = '#d9a441'; c.lineWidth = 5; c.beginPath(); c.arc(512, 512, 395, 0, 7); c.stroke(); c.lineWidth = 2; c.beginPath(); c.arc(512, 512, 382, 0, 7); c.stroke();
});
const top = add(new THREE.CircleGeometry(1, 72), toon('#ffffff', { map: felt }), 0, 0, -.35, { rx: -Math.PI / 2, catch: true }); top.scale.set(RX, RZ, 1);
{ // padded rail, brass strip, skirt
  const g = new THREE.TorusGeometry(1, .085, 14, 90); const rail = add(g, toon('#7c2f30'), 0, .03, -.35, { rx: -Math.PI / 2, cast: true, catch: true }); rail.scale.set(RX + .12, RZ + .12, 1.9);
  const hull = new THREE.Mesh(new THREE.TorusGeometry(1, .095, 10, 90), flat(INK, { side: THREE.BackSide })); rail.add(hull);
  const strip = add(new THREE.TorusGeometry(1, .012, 8, 90), brass, 0, .035, -.35, { rx: -Math.PI / 2 }); strip.scale.set(RX - .1, RZ - .1, 2);
  const skirt = add(new THREE.CylinderGeometry(1, .9, 1.4, 60, 1, true), wood, 0, -.75, -.35); skirt.scale.set(RX + .05, 1, RZ + .05);
}

// ---------- cards ----------
const round = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const cardFace = (r, s) => picture(256, 358, (c, w, h) => {
  c.fillStyle = INK; round(c, 0, 0, w, h, 26); c.fill(); c.fillStyle = '#fffaf0'; round(c, 7, 7, w - 14, h - 14, 20); c.fill(); c.fillStyle = '♥♦'.includes(s) ? '#c5283d' : '#1b1524'; c.textAlign = 'center';
  c.font = "700 150px 'Barlow Semi Condensed', 'Arial Narrow', sans-serif"; c.fillText(r, w / 2, 160); c.font = '140px Georgia'; c.fillText(s, w / 2, 310); });
const cardBack = picture(256, 358, (c, w, h) => { c.fillStyle = INK; round(c, 0, 0, w, h, 26); c.fill(); c.fillStyle = '#fffaf0'; round(c, 7, 7, w - 14, h - 14, 20); c.fill(); c.fillStyle = '#9c2743'; round(c, 22, 22, w - 44, h - 44, 12); c.fill();
  c.save(); c.clip(); c.strokeStyle = '#e2716f'; c.lineWidth = 5; for (let i = -h; i < w + h; i += 26) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.moveTo(i, 0); c.lineTo(i - h, h); c.stroke(); } c.restore(); });
function card(map, x, z, turn, w = .52, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 1.4), new THREE.MeshToonMaterial({ map, gradientMap: steps, transparent: true, alphaTest: .5, side: THREE.DoubleSide }));
  m.position.set(x, o.y ?? .012, z); m.rotation.set(-Math.PI / 2 + (o.up || 0), 0, turn, 'YXZ'); m.castShadow = true; m.receiveShadow = !o.up; scene.add(m); return m;
}

// ---------- chips ----------
const CHIP = { r: .155, h: .052 };
const edge = (a, b) => picture(256, 32, (c, w, h) => { c.fillStyle = a; c.fillRect(0, 0, w, h); c.fillStyle = b; for (let i = 0; i < 6; i++) c.fillRect(i * w / 6, 0, w / 13, h); c.fillStyle = INK; c.fillRect(0, h - 5, w, 5); });
const face = (a, b) => picture(128, 128, (c, w) => { c.fillStyle = INK; c.beginPath(); c.arc(64, 64, 64, 0, 7); c.fill(); c.fillStyle = a; c.beginPath(); c.arc(64, 64, 59, 0, 7); c.fill(); c.fillStyle = b; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(64, 64); c.arc(64, 64, 59, i * 1.0472, i * 1.0472 + .42); c.fill(); } c.fillStyle = a; c.beginPath(); c.arc(64, 64, 40, 0, 7); c.fill(); c.strokeStyle = b; c.lineWidth = 4; c.beginPath(); c.arc(64, 64, 33, 0, 7); c.stroke(); });
const chipGeo = new THREE.CylinderGeometry(CHIP.r, CHIP.r, CHIP.h, 28);
const kinds = [['#c5283d', '#fff3df'], ['#1c1a33', '#ffc857'], ['#2c7fb8', '#fff3df']].map(([a, b]) => { const t = toon('#fff', { map: face(a, b) }); return [toon('#fff', { map: edge(a, b) }), t, t]; });
const chips = [];
function chip(kind, x, y, z) { const m = new THREE.Mesh(chipGeo, kinds[kind]); m.position.set(x, y, z); m.rotation.y = (x * 37 + y * 91) % 6; m.castShadow = m.receiveShadow = true; ink(m, .009); scene.add(m); m.home = m.position.clone(); m.homeTurn = m.rotation.y; chips.push(m); return m; }
const jitter = i => Math.sin(i * 12.9898) * .012;
function stack(kind, n, x, z) { const out = []; for (let i = 0; i < n; i++) out.push(chip(kind, x + jitter(i + x * 7), CHIP.h * (i + .5), z + jitter(i * 3 + z))); return out; }
const his = [stack(0, 9, 1.02, -1.3), stack(1, 6, 1.36, -1.22), stack(2, 7, 1.14, -.98)];
stack(0, 4, -1.12, .92); stack(2, 3, -.8, 1.04); stack(1, 2, -1.1, 1.24);        // yours: the cleaner has less
[[0, -.2, -.02], [2, .12, .1], [1, .02, -.16], [0, .3, -.08]].forEach(([k, x, z], i) => { chip(k, -.8 + x, CHIP.h * .5, -.62 + z); if (i < 2) chip(k, -.8 + x + .02, CHIP.h * 1.5, -.62 + z); });

// ---------- the person ----------
// People.person draws head and shoulders. Arms and hands are drawn here, on a second sheet nearer to you.
const S = 150, sheet = document.createElement('canvas'); sheet.width = S * 6; sheet.height = S * 6.4; // S pixels = half a head
const pen = sheet.getContext('2d'), tex = new THREE.CanvasTexture(sheet); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
const half = .6;                                            // half a head, in the room's size
const him = new THREE.Mesh(new THREE.PlaneGeometry(half * 6, half * 6.4), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .02 }));
him.position.set(0, 1.22, -2.55); scene.add(him);
const LIGHT = { rim: TEAL, rim2: PINK, key: WARM, shade: '#7a5f9e' };

const handsTex = picture(1200, 480, (c, w) => {
  const sleeve = '#c79a62', sleeveSh = People.mix(People.mul(sleeve, '#7a5f9e'), '#151226', .12), skin = People.mix(People.mul('#a0633f', WARM), '#a0633f', .55), skinSh = People.mix(People.mul('#a0633f', '#7a5f9e'), '#a0633f', .3), line = '#25101c';
  c.lineJoin = c.lineCap = 'round';
  const shape = (pts, col, wd = 7) => { c.beginPath(); c.moveTo(...pts[0]); for (let i = 1; i < pts.length; i += 3) c.bezierCurveTo(...pts[i], ...pts[i + 1], ...pts[i + 2]); c.closePath(); c.fillStyle = col; c.fill(); if (wd) { c.strokeStyle = line; c.lineWidth = wd; c.stroke(); } };
  const stroke = (pts, col, wd) => { c.beginPath(); c.moveTo(...pts[0]); c.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]); c.strokeStyle = col; c.lineWidth = wd; c.stroke(); };
  for (const side of [-1, 1]) {
    c.save(); c.translate(w / 2, 0); c.scale(side, 1); const far = side > 0, sl = far ? sleeveSh : sleeve, sk = far ? skinSh : skin; // his far arm is on the shadow side
    // one sleeve: down from the shoulder, round the elbow, along the table to the cuff
    const arm = () => { c.beginPath(); c.moveTo(474, 6); c.lineTo(478, 120); c.bezierCurveTo(476, 200, 440, 268, 330, 290); c.bezierCurveTo(300, 330, 300, 400, 330, 436); c.bezierCurveTo(430, 450, 530, 440, 570, 380); c.bezierCurveTo(604, 320, 598, 200, 586, 110); c.bezierCurveTo(576, 44, 540, 10, 474, 6); };
    arm(); c.fillStyle = sl; c.fill();
    if (!far) { c.save(); arm(); c.clip(); shape([[600, 290], [520, 370], [400, 390], [310, 380], [310, 440], [400, 480], [600, 480], [600, 440], [600, 400], [600, 290]], sleeveSh, 0); c.restore(); }
    stroke([[430, 300], [420, 330], [430, 350], [440, 372]], line, 5); stroke([[500, 236], [512, 270], [520, 300], [512, 330]], line, 5);
    c.strokeStyle = line; c.lineWidth = 7; c.beginPath(); c.moveTo(500, 9); c.bezierCurveTo(548, 14, 577, 50, 586, 110); c.bezierCurveTo(598, 200, 604, 320, 570, 380); c.bezierCurveTo(530, 440, 430, 450, 330, 436); c.stroke(); stroke([[478, 96], [476, 200], [440, 268], [330, 290]], line, 7);
    shape([[352, 288], [318, 300], [312, 420], [340, 438], [322, 446], [296, 442], [286, 428], [276, 390], [280, 320], [300, 296], [318, 284], [340, 282], [352, 288]], far ? '#8d86ad' : '#fff3df', 6); // cuff
    // the hand: back, four fingers, thumb
    shape([[292, 300], [230, 268], [170, 270], [130, 306], [92, 326], [58, 352], [44, 384], [38, 410], [56, 426], [82, 422], [150, 444], [230, 446], [290, 432], [280, 390], [282, 340], [292, 300]], sk);
    for (const [x, y] of [[96, 404], [118, 384], [146, 366]]) stroke([[x, y + 22], [x - 14, y + 6], [x - 8, y - 14], [x + 26, y - 30]], line, 5);
    shape([[214, 330], [176, 330], [132, 356], [112, 384], [106, 398], [118, 408], [134, 402], [160, 388], [196, 380], [228, 376], [244, 356], [236, 334], [214, 330]], sk, 6);
    if (!far) { c.beginPath(); c.moveTo(80, 424); c.quadraticCurveTo(180, 418, 286, 420); c.lineTo(286, 434); c.quadraticCurveTo(180, 448, 80, 424); c.fillStyle = skinSh; c.fill(); }
    if (far) { c.beginPath(); c.arc(150, 330, 17, 0, 7); c.fillStyle = '#ffcf5a'; c.fill(); c.strokeStyle = line; c.lineWidth = 5; c.stroke(); } // a ring
    stroke([[520, 22], [580, 50], [580, 200], [582, 320]], far ? TEAL : PINK, far ? 10 : 5);                 // room light on the sleeves
    c.restore();
  }
});
const hands = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.16), new THREE.MeshBasicMaterial({ map: handsTex, transparent: true, alphaTest: .4 }));
hands.position.set(0, .47, -1.86); hands.rotation.x = -.32; scene.add(hands);
// a hard shadow under his arms, so they sit on the felt
for (const d of [-1, 1]) { const m = add(new THREE.CircleGeometry(.5, 24), flat('#0a3f40'), .74 * d, .006, -1.66, { rx: -Math.PI / 2 }); m.scale.set(1.35, .3, 1); m.renderOrder = -1; }

const hisCards = [card(cardBack, -.17, -1.28, .16, .44), card(cardBack, .17, -1.26, -.1, .44)]; hisCards[1].position.y = .02;
let ready = false;
(document.fonts?.load("700 40px 'Barlow Semi Condensed'") || Promise.resolve()).catch(() => {}).finally(() => {
  [['K', '♠'], ['9', '♥'], ['4', '♣'], ['J', '♦']].forEach(([r, s], i) => card(cardFace(r, s), -.96 + i * .48, -.04, (i % 2 ? -1 : 1) * .02, .43));
  card(cardFace('A', '♥'), -.19, .98, .1, .52, { up: .42, y: .15 }); card(cardFace('9', '♣'), .2, 1.01, -.08, .52, { up: .42, y: .17 });
  lamp.shadow.needsUpdate = true; ready = true;
});

// ---------- acting ----------
const pose = { ...People.REST }; let look = '', lookTo = 0, blink = 2, turn = 0;
const list = ['charm', 'chips', 'still', 'away', 'up'];
const show = (l, s = 2.6) => { look = l; lookTo = clock + s; };
const moves = [];                                            // things moving: { from, to, start, time, lift, m }
const throwChip = (m, x, y, z, delay, time, lift) => moves.push({ m, from: m.position.clone(), to: new THREE.Vector3(x, y, z), start: clock + delay, time, lift, spin: 4 + Math.random() * 3 });
let slow = 1, slowTo = 0, push = 0, pushTo = 0, busy = false;
const lock = on => { busy = on; $('bet').disabled = $('allin').disabled = on; };
const tidy = () => { for (const m of chips) { m.position.copy(m.home); m.rotation.set(0, m.homeTurn, 0); } moves.length = 0; };
let after = [];
const later = (s, fn) => after.push([clock + s, fn]);

$('bet').onclick = () => { if (busy) return; tidy(); lock(true); show(list[turn++ % list.length]);
  his[0].slice(-4).reverse().forEach((m, i) => throwChip(m, .52 + jitter(i) * 3, CHIP.h * (i + .5), -.78 + jitter(i + 5) * 3, .25 + i * .11, .42, .5)); later(3.2, () => { lock(false); }); };
$('face').onclick = () => show(list[turn++ % list.length]);
$('allin').onclick = () => { if (busy) return; tidy(); lock(true); show('still', 5); pushTo = 1; slow = .35; slowTo = clock + 1.5; $('shout').classList.add('on'); flash();
  his.forEach((s, k) => s.forEach((m, i) => { const a = k * 2.1 + i * 1.7, spread = i > 4; throwChip(m, .5 + (k - 1) * .33 + (spread ? Math.cos(a) * .2 : jitter(i) * 2), spread ? CHIP.h * .5 + (i - 4) * .012 : CHIP.h * (i + .5), -.66 + (k === 2 ? .3 : 0) + (spread ? Math.sin(a) * .2 : 0), .15 + i * .035 + k * .06, .55, .35 + i * .05); }));
  later(1.7, () => $('shout').classList.remove('on')); later(4.2, () => { pushTo = 0; }); later(5, () => { tidy(); lock(false); }); };

// Comic lines bursting out from him. Only for all-ins.
function flash() {
  const f = $('flash'), c = f.getContext('2d'), w = f.width = innerWidth, h = f.height = innerHeight, x = w / 2, y = h * .33; c.clearRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + Math.sin(i * 7) * .05, r = Math.min(w, h) * (.44 + Math.abs(Math.sin(i * 3.3)) * .18), wd = .012 + Math.abs(Math.sin(i * 5.1)) * .03; c.fillStyle = i % 4 ? '#fff3df' : '#ffc857'; c.beginPath(); c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.lineTo(x + Math.cos(a - wd) * 2000, y + Math.sin(a - wd) * 2000); c.lineTo(x + Math.cos(a + wd) * 2000, y + Math.sin(a + wd) * 2000); c.fill(); }
  f.style.transition = 'none'; f.style.opacity = calm ? .25 : .9; f.getBoundingClientRect(); f.style.transition = 'opacity .7s ease-in'; f.style.opacity = 0;
}

// ---------- seeing ----------
let lean = 0, leanTo = 0, drag = null;                      // drag a finger to lean in your seat
addEventListener('pointerdown', e => { if (e.target.tagName !== 'BUTTON') drag = e.clientX; });
addEventListener('pointermove', e => { if (drag !== null) leanTo = Math.max(-1, Math.min(1, (drag - e.clientX) / (innerWidth * .4))); });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { drag = null; leanTo = 0; });
function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < .7 ? 55 : 44; camera.updateProjectionMatrix(); }
addEventListener('resize', size); size();

let clock = 0, last = 0, drawn = -1;
function step(dt, real) {
  clock += dt * (clock < slowTo ? slow : 1);
  after = after.filter(([t, fn]) => clock < t || (fn(), false));
  for (const v of moves) { // chips fly, land, and rock a little
    const k = (clock - v.start) / v.time; if (k < 0) continue; const e = Math.min(1, k), s = 1 - (1 - e) ** 2;
    v.m.position.lerpVectors(v.from, v.to, s); v.m.position.y += Math.sin(e * Math.PI) * v.lift; const rock = k < 1 ? Math.sin(e * Math.PI) * .7 : Math.max(0, 1 - (k - 1) * 1.6) * Math.sin((k - 1) * 22) * .1;
    v.m.rotation.set(rock, v.m.homeTurn + s * v.spin, 0);
  }
  const on = clock < lookTo, L = LOOKS[look], target = { ...People.REST, ...(on && L ? L.pose : {}) };
  if (!(on && L?.frozen)) { if (!calm) { target.yaw += Math.sin(real * .7) * .07; target.roll += Math.sin(real * .5) * .02; target.ex += Math.sin(real * .37) * .12; } if (real > blink) { target.lid = 1; if (real > blink + .14) blink = real + 2 + Math.random() * 3; } }
  const q = 1 - Math.exp(-dt * 13); for (const k in target) pose[k] += (target[k] - pose[k]) * q;
  if (real - drawn > .03) { // redraw him about 30 times a second
    drawn = real; pen.clearRect(0, 0, sheet.width, sheet.height); People.person(pen, 'bigshot', S * 3, S * 1.95, S, pose, LIGHT, on && L?.frozen ? 0 : real); tex.needsUpdate = true;
  }
  push += (pushTo - push) * (1 - Math.exp(-dt * 3)); lean += (leanTo - lean) * (1 - Math.exp(-dt * 6));
  const x = lean * .9 + (calm ? 0 : Math.sin(real * .3) * .07);
  camera.position.set(x, 2.75 - push * .4, 4.25 - push * 1.0); camera.lookAt(x * .12, .4 + push * .3, -1.6);
  him.rotation.y = Math.atan2(x, 6.7) * .8; hands.rotation.y = him.rotation.y * .6;
  lamp.intensity = 95 + push * 45; teal.intensity = 30 * (1 - push * .5) * (calm ? 1 : 1 + Math.sin(real * 2.3) * .06);
  screens.forEach((s, i) => s.material.color.setScalar(calm ? 1 : .82 + .18 * Math.sign(Math.sin(real * 1.7 + i * 2))));
}
const manual = new URLSearchParams(location.search).has('manual'); // for taking pictures one frame at a time
window.lookTest = { step(s) { for (let i = 0; i < s * 30; i++) step(1 / 30, clock + 1 / 30); renderer.render(scene, camera); }, get ready() { return ready; }, info: renderer.info, lean(v) { leanTo = v; } };
if (!manual) requestAnimationFrame(function loop(now) { requestAnimationFrame(loop); if (document.hidden) { last = now; return; } const dt = Math.min(.05, (now - last) / 1000); last = now; step(dt, now / 1000); renderer.render(scene, camera); });
