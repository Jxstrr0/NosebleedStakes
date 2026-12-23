// The table in 3D: the room, the dealer, three players, cards and chips. It only shows things. What happens is
// decided in crowd.js, and game.js tells this file what to draw.
//
// The room is 3D with flat, stepped light and ink outlines. Each person is a live drawing on two flat
// sheets, the body behind and the arms in front, lit by the same lamp.
import * as THREE from './vendor/three-0.180.0/three.module.min.js';
import { PAINT as P, LAMP } from './paint.js';
import { LOOKS, VOICES } from './looks.js';
import { PEOPLE } from './players.js';
import { penthouse, watchers } from './penthouse.js';
import { CARD, ROOMS_LOOK, paintFace, paintBack } from './deck.js';
import { flair } from './flair.js';
import { casinoTable } from './table.js';

let calm = matchMedia('(prefers-reduced-motion: reduce)').matches; // less motion. The settings page can change it (settings.js)
const VIEW = { at: [0, 5.9, 4.5], look: [0, .3, .1], wide: .425, tall: .43, middle: -.04 }; // wide, tall: how much has to fit, whatever the screen's shape
const TABLE = { rx: 1.98, rz: 1.62, z: .1 }; // half the felt's width and depth. The rail goes around it, see table.js
// Seat 0 is you, in the middle of the near side. The dealer (HOUSE) is straight across, and the others sit around: the
// left end, beside the dealer, and the right end. x, z: where they sit, behind the rail with their hands on it. half: half a
// head, in the room's measure. yaw and turn: which way their head and their body face, toward the middle of the table.
// Shoulders are about 2.5 heads wide each way, so leave room: test/seats.test.js puts everybody in every seat.
const SEATS = [
  { stack: [[-.92, 1.06], [-1.18, .96], [-1.24, 1.22], [-.96, 1.32]], cards: [[-.13, 1.12, .1], [.24, 1.14, -.08]], show: [0, .62], button: [.85, .98] },
  { x: -2.3, z: -.4, half: .38, up: 0, yaw: .45, turn: .58, stack: [[-1.52, .5], [-1.71, .42], [-1.7, .66], [-1.5, .74]], cards: [[-1.5, -.72, .5], [-1.36, -.62, .3]], button: [-1.25, .72], show: [-1.6, -.62] },
  { x: 1.58, z: -2.04, half: .335, up: 0, yaw: -.14, turn: -.2, stack: [[.62, -1.08], [.4, -1.12], [.58, -1.3], [.42, -.9]], cards: [[.92, -1.02, .14], [1.12, -1.0, -.1]], button: [1.36, -.98], show: [.76, -.95] },
  { x: 2.34, z: -.3, half: .38, up: 0, yaw: -.45, turn: -.58, stack: [[1.52, .5], [1.71, .42], [1.7, .66], [1.5, .74]], cards: [[1.36, -.62, -.3], [1.5, -.72, -.5]], button: [1.25, .72], show: [1.6, -.62] },
  { x: -.1, z: -2.04, half: .33, up: 0, yaw: 0, turn: 0 },
];
const HOUSE = 4, CHAIR = { x: -1.3, z: -2.25, size: .8 }; // and one empty chair
const POT = [[-.25, -.74], [.03, -.66], [-.05, -.86], [.2, -.78], [-.47, -.66], [-.35, -.89]];
const BOARD = { size: .54, gap: .56, z: -.04 }, HERE = { muck: [-.75, -.92], pour: .8, size: 1.02, up: .3, out: 1.15 }; // the five in the middle, where folded cards and winnings go, and your own cards once you've picked them up: how big, how high, and how much closer to you
const WORDS = { pot: [0, 0, .7], board: [-1, 0, .36], mine: [.92, .1, 1.8], have: [-1.3, .05, 1.8] }; // where game.js hangs its words
// All of that is for an upright phone. A wide window gets a wider table, with people further apart and the camera closer.
// Only what differs is listed. In between, `shape` mixes the two.
const PLACES = { VIEW, TABLE, CHAIR, SEATS, POT, BOARD, HERE, WORDS }, UPRIGHT = structuredClone(PLACES);
const WIDE = {
  VIEW: { at: [0, 3.75, 4.5], look: [0, .5, -.62], wide: .89, tall: .51, middle: 0 },
  TABLE: { rx: 3.75, rz: 1.98, z: -.22 }, CHAIR: { x: -1.85, z: -2.8, size: 1 },
  SEATS: [
    { stack: [[-1.0, 1.12], [-1.27, 1.02], [-1.32, 1.28], [-1.04, 1.38]], cards: [[-.22, 1.12, .1], [.25, 1.15, -.08]], show: [0, .68], button: [.95, .75] },
    { x: -3.98, z: -1.05, half: .47, yaw: .45, turn: .58, stack: [[-2.72, -.03], [-2.94, -.15], [-2.96, .13], [-2.72, .23]], cards: [[-2.22, -.45, .5], [-2.04, -.33, .3]], button: [-2.3, .09], show: [-2.55, -.42] },
{ x: 2.25, z: -2.6, half: .45, yaw: -.14, turn: -.2, stack: [[1.05, -1.3], [.81, -1.34], [1.01, -1.54], [.83, -1.1]], cards: [[1.5, -1.2, .14], [1.74, -1.18, -.1]], button: [2.2, -1.2], show: [1.6, -1.25] },
    { x: 3.98, z: -1.05, half: .47, yaw: -.45, turn: -.58, stack: [[2.72, -.03], [2.94, -.15], [2.96, .13], [2.72, .23]], cards: [[2.04, -.33, -.3], [2.22, -.45, -.5]], button: [2.3, .09], show: [2.55, -.42] },
    { x: 0, z: -2.65, half: .47, turn: 0 },
  ],
  POT: [[-.2, -.62], [.08, -.55], [0, -.78], [.32, -.65], [-.42, -.55], [-.3, -.8]],
  BOARD: { size: .5, gap: .53, z: -.1 }, HERE: { muck: [-.75, -1.1], pour: .8, size: .6, up: .19, out: 0 },
  WORDS: { pot: [-1.15, .36, 1.0], board: [-1, 0, .2], mine: [.62, .1, .9], have: [-1.02, .05, 1.6] },
};
const blend = (to, a, b, k) => { for (const i in b) if (typeof b[i] === 'object') blend(to[i], a[i], b[i], k); else to[i] = a[i] + (b[i] - a[i]) * k; };
const S = 130; // pixels in half a head, on the people's sheets

export function openRoom(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.BasicShadowMap; renderer.shadowMap.autoUpdate = false; // hard edges on purpose
  const scene = new THREE.Scene(); scene.background = new THREE.Color(P.sky[0]);
  const camera = new THREE.PerspectiveCamera(50, 1, .1, 60), eye = new THREE.Vector3(...VIEW.at);

  // ---------- helpers ----------
  const steps = new THREE.DataTexture(new Uint8Array(P.steps.flatMap(v => [v, v, v, 255])), 3, 1); steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true;
  const toon = (color, more = {}) => new THREE.MeshToonMaterial({ color, gradientMap: steps, ...more });
  const flat = (color, more = {}) => new THREE.MeshBasicMaterial({ color, ...more });
  // Ink: the same shape again, pushed out a little and seen from behind.
  const inkFor = {};
  const inkPaint = width => inkFor[width] ??= new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { w: { value: width }, c: { value: new THREE.Color(P.ink) } },
      vertexShader: 'uniform float w; void main(){ vec3 spot = position + normal * w;\n#ifdef USE_INSTANCING\nspot = (instanceMatrix * vec4(spot, 1.)).xyz;\n#endif\ngl_Position = projectionMatrix * modelViewMatrix * vec4(spot, 1.); }', fragmentShader: 'uniform vec3 c;\nvoid main(){\ngl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n}' });
  const ink = (mesh, width) => mesh.add(new THREE.Mesh(mesh.geometry, inkPaint(width)));
  function add(geo, mat, x = 0, y = 0, z = 0, o = {}) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(o.rx || 0, o.ry || 0, 0);
    m.castShadow = !!o.cast; m.receiveShadow = !!o.catch; if (o.ink) ink(m, o.ink); (o.to || scene).add(m); return m;
  }
  function picture(w, h, paint) { // a texture painted with ordinary 2D drawing
    const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  const lathe = pts => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 48);

  // ---------- light ----------
  scene.add(new THREE.HemisphereLight(...P.fill));
  const lamp = new THREE.SpotLight(P.lamp[0], P.lamp[1], 14, .57, .03, 1.6); lamp.position.set(-.5, 5.4, -.1); lamp.target.position.set(-.1, 0, .1);
  lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.camera.near = 1; lamp.shadow.camera.far = 9; lamp.shadow.bias = -.002; lamp.shadow.normalBias = .025; scene.add(lamp, lamp.target);
  for (const [[col, power], x, y, z] of [[P.right, 4, 2.2, -3.4], [P.left, -4, 2, -3.2]]) { const l = new THREE.PointLight(col, power, 12, 1.6); l.position.set(x, y, z); scene.add(l); }

  // ---------- the room ----------
  const city = picture(1024, 1024, (c, w, h) => { // the window, painted like a cartoon background
    const g = c.createLinearGradient(0, 0, 0, h); P.sky.forEach((k, i) => g.addColorStop([0, .55, 1][i], k)); c.fillStyle = g; c.fillRect(0, 0, w, h);
    let r = 3; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,240,220,${.3 + rnd() * .6})`; c.fillRect(rnd() * w, rnd() * h * .5, 3, 3); }
    [470, 600, 740].forEach((y0, n) => { const [col, lit] = P.city[n]; for (let x = -20; x < w;) {
      const bw = 60 + rnd() * 90, y = y0 + rnd() * 150 - 60; c.fillStyle = col; c.fillRect(x, y, bw, h);
      for (let a = x + 10; a < x + bw - 12; a += 20) for (let b = y + 16; b < h; b += 26) if (rnd() < .38) { c.fillStyle = lit; c.fillRect(a, b, 9, 12); } x += bw + rnd() * 8; } });
  });
  const brass = toon(P.brass), trim = flat(P.brassDark), back = -7;
  { // a wall with tall arched windows cut out of it, and columns. A phone only sees the middle two; the rest are for a wide window
    const s = new THREE.Shape([new THREE.Vector2(-16, -3), new THREE.Vector2(16, -3), new THREE.Vector2(16, 8), new THREE.Vector2(-16, 8)]);
    for (const x of [-8.85, -5.3, -1.75, 1.75, 5.3, 8.85]) {
      const p = new THREE.Path(); p.moveTo(x - 1.25, .3); p.lineTo(x + 1.25, .3); p.lineTo(x + 1.25, 3.9); p.absarc(x, 3.9, 1.25, 0, Math.PI); p.lineTo(x - 1.25, .3); s.holes.push(p);
      const line = [new THREE.Vector3(x + 1.25, .3, 0), ...Array.from({ length: 17 }, (_, i) => new THREE.Vector3(x + Math.cos(i / 16 * Math.PI) * 1.25, 3.9 + Math.sin(i / 16 * Math.PI) * 1.25, 0)), new THREE.Vector3(x - 1.25, .3, 0)];
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line, false, 'catmullrom', .1), 60, .09, 6), trim, 0, 0, back + .3).far = Math.abs(x) > 4;
      add(new THREE.BoxGeometry(.06, 4.9, .06), trim, x + Math.sign(x) * .1, 2.7, back + .1); for (const y of [1.6, 2.9]) add(new THREE.BoxGeometry(2.5, .05, .05), trim, x, y, back + .1);
    }
    add(new THREE.ShapeGeometry(s, 24), toon(P.wall), 0, 0, back); add(new THREE.PlaneGeometry(9, 9), flat('#ffffff', { map: city }), 0, 2.6, back - 2.5); for (const d of [-9, 9]) add(new THREE.PlaneGeometry(9, 9), flat('#ffffff', { map: city }), d, 2.6, back - 2.5);
    for (const x of [-7.1, -3.55, 0, 3.55, 7.1]) { add(new THREE.CylinderGeometry(.27, .27, 9, 20), toon(P.column), x, 2, back + .55, { ink: .03 }); for (const y of [.35, 4.6]) add(new THREE.CylinderGeometry(.35, .35, .2, 20), trim, x, y, back + .55); }
  }
  { // curtain
    const g = new THREE.PlaneGeometry(2.6, 8, 60, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 11) * .14); g.computeVertexNormals();
    add(g, toon(P.curtain, { side: THREE.DoubleSide }), -3.3, 2, -5.3, { ry: .5 });
  }
  const reel = k => picture(256, 256, (c, w, h) => { c.fillStyle = '#0c4a58'; c.fillRect(0, 0, w, h); c.fillStyle = '#eafff8'; c.fillRect(16, 60, 224, 130); c.font = 'bold 84px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < 3; i++) { const s = '7♦♣♥'[(i * k + k) % 4]; c.fillStyle = s === '♣' ? '#1b1238' : '#d2284a'; c.fillText(s, 54 + i * 74, 128); } c.fillStyle = '#0c4a58'; c.fillRect(86, 60, 6, 130); c.fillRect(162, 60, 6, 130); c.fillStyle = LAMP.rim; c.fillRect(16, 18, 224, 24); c.fillStyle = P.left[0]; c.fillRect(16, 208, 224, 24); });
  for (let i = 0; i < 3; i++) { // slot machines
    const g = new THREE.Group(); g.position.set(1.8 + i * .75, .1, -4.6 + i * .75); g.rotation.y = -.75; scene.add(g);
    add(new THREE.BoxGeometry(.95, 2.7, .7), toon(P.slot), 0, 1, 0, { to: g }); add(new THREE.PlaneGeometry(.78, .78), flat(P.screen, { map: reel(i + 1) }), 0, 1.6, .36, { to: g });
    add(new THREE.CylinderGeometry(.47, .47, .7, 20, 1, false, -Math.PI / 2, Math.PI), flat(P.brass), 0, 2.35, 0, { to: g, rx: -Math.PI / 2, ink: .025 });
  }
  { // carpet
    const t = picture(256, 256, (c, w) => { c.fillStyle = P.carpet[0]; c.fillRect(0, 0, w, w); c.strokeStyle = P.carpet[1]; c.lineWidth = 7; for (const [x, y] of [[128, 128], [0, 0], [256, 0], [0, 256], [256, 256]]) for (const r of [92, 56]) { c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); c.stroke(); } });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(20, 9); add(new THREE.PlaneGeometry(32, 14), flat('#ffffff', { map: t }), 0, -1.45, -.2, { rx: -Math.PI / 2 });
  }
  // Everything so far is the casino downstairs. The nosebleeds swaps it for the top floor.
  const casino = new THREE.Group(); casino.add(...scene.children.filter(m => !m.isLight && m !== lamp.target)); scene.add(casino);
  const far = casino.children.filter(m => m.far || Math.abs(m.position.x) > 4); // only drawn in a wide window
  const tools = { add, toon, flat, picture, scene }, eyes = watchers(tools); let upstairs = null; // the top floor is only built once you get there
  const hung = new THREE.Group(); hung.position.set(0, 7.4, -3.3); scene.add(hung);
  { // the lamp, and its beam behind the people. It hangs from `hung`, so it can swing
    const y = -4, z = 0, to = hung; add(new THREE.CylinderGeometry(.02, .02, 4, 6), trim, 0, y + 2, z, { to });
    add(lathe([[.12, .5], [.2, .42], [.62, .1], [.98, -.1], [1, -.16]]), toon(P.shade, { side: THREE.DoubleSide }), 0, y, z, { ink: .025, to });
    add(new THREE.TorusGeometry(1, .035, 8, 48), flat(P.brass), 0, y - .16, z, { rx: Math.PI / 2, to }); add(new THREE.CircleGeometry(.93, 40), flat(P.glow), 0, y - .14, z, { rx: Math.PI / 2, to });
    for (const r of [1.9, 1.45]) add(new THREE.CylinderGeometry(.9, r, 3.4, 48, 1, true), flat(P.beam, { transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false }), 0, y - 1.8, z, { to }).renderOrder = -20;
  }
  const table = casinoTable({ add, toon, flat, picture, scene, ink: inkPaint });
  const chair = new THREE.Group(); scene.add(chair);
  for (const [w, h, y, z, col] of [[1.05, 1.25, .1, 0, P.rail], [.8, .98, .12, .06, P.seat]]) { // nobody's in it: a padded back, just over the edge of the table
    const o = new THREE.Shape(), a = w / 2, q = .3; o.moveTo(-a * .9, -h / 2 - .6); o.lineTo(-a, h / 2 - q); o.quadraticCurveTo(-a, h / 2, -a + q, h / 2); o.lineTo(a - q, h / 2); o.quadraticCurveTo(a, h / 2, a, h / 2 - q); o.lineTo(a * .9, -h / 2 - .6);
    add(new THREE.ExtrudeGeometry(o, { depth: .07, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 8 }), toon(col), 0, y, z, { to: chair, ink: z ? 0 : .02 });
  }

  // ---------- moving things ----------
  // `clock` runs the motion and can slow down for a big moment. `real` runs the faces and never does, so a look
  // always takes the same time.
  let clock = 0, real = 0, moves = [], later = [], pace = 1, rate = 1, slowUntil = 0;
  const EASE = { out: t => 1 - (1 - t) ** 3, soft: t => t * t * (3 - 2 * t), in: t => t * t, slide: t => 1 - (1 - t) ** 5 };
  // Slides something to a new place, with a little hop. `to`: { p: [x, y, z], r: [x, y, z], s: size, bend: [far edge, near edge], ease, land }.
  // land: 'toss' for a chip that arcs over and bounces once, 'drop' for one that falls from above.
  function move(m, to, time = .35, wait = 0, hop = 0, then) {
    if (calm) time *= .4;
    moves = moves.filter(v => v.m !== m); const now = [m.rotation.x, m.rotation.y, m.rotation.z], b0 = m.bend && [...m.bend];
    moves.push({ m, p0: m.position.clone(), p1: new THREE.Vector3(...(to.p || m.position.toArray())), r0: now, r1: to.r || now, s0: m.scale.x, s1: to.s ?? m.scale.x, b0, b1: b0 && (to.bend || [0, 0]), start: clock + wait, time, ease: EASE[to.ease || 'out'], hop: calm ? 0 : hop, land: calm ? '' : to.land, then });
  }
  let runs = []; // anything a slide can't do: fn gets 0 to 1 over `time` seconds
  const run = (time, fn, wait = 0, then) => runs.push({ fn, time, start: clock + wait, then });
  const after = (s, fn) => later.push([clock + s, fn]);
  let ears = () => {}; const hear = (what, loud = 1) => ears(what, loud); // each thing that would make a sound says so as it happens

  // ---------- cards ----------
  // `wearing` is the style the cards and chips have on. The painting itself is in deck.js.
  let wearing = {}, faces = {}, cardBack = picture(...CARD, c => paintBack(c)); const pack = new Set();
  const cardFace = id => faces[id] ??= picture(...CARD, c => paintFace(c, id, wearing));
  const cardGeo = new THREE.PlaneGeometry(1, 1.4, 12, 18), halo = new THREE.MeshBasicMaterial({ map: picture(80, 112, c => { c.fillStyle = P.glow; c.beginPath(); c.roundRect(0, 0, 80, 112, 10); c.fill(); }), transparent: true, alphaTest: .5 });
  // Paper that bends: `bend` lifts the bottom or the top edge of a card, the way a thumb does. `curl` rolls an edge up
  // around a pencil: which way (x, y), where the roll starts, and how round it is (below 0 for a card lying face down).
  function paper(map, g, side) {
    const m = toon('#ffffff', { map, transparent: true, alphaTest: .5 });
    m.onBeforeCompile = s => { s.uniforms.bend = { value: g.bend }; s.uniforms.curl = { value: g.curl }; s.uniforms.side = { value: side }; s.vertexShader = 'uniform vec2 bend; uniform vec4 curl; uniform float side;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      if (side > 0. && curl.w != 0. && (dot(position.xy, curl.xy) - curl.z) / abs(curl.w) > .8) objectNormal = vec3(0., 0., sign(curl.w));`) // the side that has rolled into view catches the lamp, so you can read it
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      float lo = clamp((.25 - position.y) / .95, 0., 1.), hi = clamp((position.y + .25) / .95, 0., 1.); transformed.z += side * (bend.x * lo * lo + bend.y * hi * hi); transformed.y += .35 * (abs(bend.x) * lo * lo - abs(bend.y) * hi * hi);
      float past = dot(vec2(side * transformed.x, transformed.y), curl.xy) - curl.z, round = abs(curl.w); if (past > 0. && round > 0.) { float turn = min(past / round, 3.1416), on = round * sin(turn) - max(0., past - 3.1416 * round) - past; transformed.xy += vec2(side * curl.x, curl.y) * on; transformed.z += side * sign(curl.w) * round * (1. - cos(turn)); }`); };
    return m;
  }
  const UP = -Math.PI / 2, DOWN = Math.PI / 2, dealFrom = () => [SEATS[HOUSE].x, .06, SEATS[HOUSE].z + .5]; // out of the dealer's hands
  function card(id) { // id is null while nobody may see it
    const g = new THREE.Group(); g.bend = [0, 0]; g.curl = new THREE.Vector4(0, 1, 9, .2); g.rotation.order = 'YXZ'; g.front = new THREE.Mesh(cardGeo, paper(id == null ? cardBack : cardFace(id), g, 1)); g.rear = new THREE.Mesh(cardGeo, paper(cardBack, g, -1)); g.rear.rotation.y = Math.PI;
    for (const m of [g.front, g.rear]) { m.castShadow = true; m.renderOrder = 1; g.add(m); } g.position.set(...dealFrom()); g.rotation.x = DOWN; g.shows = id; scene.add(g); pack.add(g);
    g.glow = on => { g.halo ??= g.add(new THREE.Mesh(cardGeo, halo)).children.at(-1); g.halo.position.z = -.012; g.halo.scale.setScalar(1.09); g.halo.renderOrder = g.front.renderOrder; g.halo.visible = on; }; return g;
  }
  const order = (g, n) => { g.front.renderOrder = g.rear.renderOrder = n; };
  const tint = (g, k) => { g.front.material.color.setScalar(k); };
  function drop(g) { scene.remove(g); pack.delete(g); g.front.material.dispose(); g.rear.material.dispose(); moves = moves.filter(v => v.m !== g); }
  let hands = [[], [], [], []], board = [], low = false; // low: your cards have slid up to the board
  function clear() { [...hands.flat(), ...board].forEach(drop); hands = [[], [], [], []]; board = []; low = false; tricks.fresh(); }
  // Dealt low and flat, spinning as they slide. Yours stop face down, a corner comes up, and then you turn them over.
  function deal(seats, mine, leave) { // leave: yours stay face down until you lift them
    table.printed = true;
    clear(); sweep(); gesture(HOUSE, 'pitch'); let n = 0;
    for (let k = 0; k < 2; k++) for (const i of seats) {
      const [x, z, turn] = SEATS[i].cards[k], g = card(i ? null : mine[k]); hands[i][k] = g; g.scale.setScalar(i ? .3 : .5); if (!i) order(g, 3 + k); g.rotation.z = turn + (i === 1 ? -4 : 4); g.visible = false;
      const wait = n++ * .07; after(wait, () => { g.visible = true; hear('deal'); });
      move(g, { p: [x, .012 + k * .006, z], r: [DOWN, 0, turn], ease: 'slide' }, .42, wait, .05, i || leave ? null : () => {
        move(g, { p: [x, .03 + k * .02, z], bend: [0, -.42] }, .17, k ? 0 : .06, 0, () => move(g, { p: [x * HERE.size / .6, HERE.up + k * .02, z + HERE.out], r: [UP + .42, 0, turn], s: HERE.size, ease: 'soft' }, .26, 0, .16));
      });
    }
    if (leave && seats.includes(0)) tricks.wait(); return n * .07 + .5;
  }
  function peek(seats) { // everyone else looks at theirs, all the same way: it says nothing about the cards. They go back to their own place, even if a slow phone was still dealing them
    seats.filter(i => i).forEach((i, n) => { const wait = n * .09; gesture(i, 'peek', wait); hands[i].forEach((g, k) => { const [x, z, turn] = SEATS[i].cards[k], at = [x, .012 + k * .006, z]; move(g, { bend: [-.3, 0] }, .2, wait + .14, 0, () => move(g, { p: at, r: [DOWN, 0, turn] }, .2, .34)); }); });
  }
  // Turns over whatever isn't up yet. `slow` is for an all-in: it lands face down, waits, and comes over a corner at a time.
  function showBoard(cards, slow) {
    let n = 0; if (cards.length > board.length) { attend('board'); gesture(HOUSE, 'pitch'); }
    for (let i = board.length; i < cards.length; i++) {
      const g = card(cards[i]), p = [(i - 2) * BOARD.gap, .012, BOARD.z], turn = (i % 2 ? -1 : 1) * .02, wait = n++ * (slow ? .1 : .12); g.scale.setScalar(BOARD.size); g.rotation.z = turn - 2; board.push(g); g.visible = false; after(wait, () => { g.visible = true; hear('deal'); });
      if (!slow) { g.rotation.set(DOWN, 0, turn); move(g, { p, r: [UP, 0, turn], ease: 'soft' }, .36, wait, .3, () => hear('turn')); continue; }
      move(g, { p, r: [DOWN, 0, turn], ease: 'slide' }, .35, wait, .04, () => move(g, { bend: [0, -.5], ease: 'soft' }, .4, .12, 0, () => { hear('turn'); move(g, { p, r: [UP, 0, turn], ease: 'soft' }, .34, 0, .34); }));
    }
    return n ? n * .12 + (slow ? 1.25 : .3) : 0;
  }
  function fold(seat) { // flicked across the felt, spinning, onto the pile in the middle
    if (!seat) holding = false; else sitters[seat].dim = 1; tricks.muck(seat);
  }
  // Your cards under your finger, before you let go. up: how far they've been pushed, 0 to 1. null puts them back.
  let holding = false;
  function overChips(x, y) { const [cx, cz] = SEATS[0].stack[0], [px, py] = place(cx - .15, .15, cz + .05), [qx] = place(cx + .2, .15, cz + .05); return Math.hypot(x - px, y - py) < (qx - px) * 1.4; }
  function hold(up, across = 0) {
    holding = up != null;
    hands[0].forEach((g, k) => { const [x, z, turn] = SEATS[0].cards[k]; if (up == null) return move(g, { p: [x * HERE.size / .6, HERE.up + k * .02, z + HERE.out], r: [UP + .42, 0, turn], s: HERE.size }, .22);
      moves = moves.filter(v => v.m !== g); g.position.set(x * HERE.size / .6 + across * .5, HERE.up + k * .02 + up * .12, z + HERE.out - up * .6); g.rotation.set(UP + .42 - up * .3, 0, turn - across * .3); g.bend[0] = up * .18; }); shadows();
  }
  function overMine(x, y) { // is that spot on your own cards, wherever they are: on the felt or in your hand?
    if (low || !hands[0].length || !hands[0][0].visible) return false; const up = tricks.down ? 0 : 1, k = up ? HERE.size / .6 : 1, z = SEATS[0].cards[0][1] + up * HERE.out, h = up ? HERE.up : .15, [ax, ay] = place(-.55 * k, h, z - .37 * k), [bx, by] = place(.58 * k, h, z + .43 * k); return x > ax && x < bx && y > ay && y < by; }
  // One card at a time, for the side games. A null id lies face down until `reveal`. `n` is its place in the pile.
  function lay(id, x, z, size, n = 0, wait = 0) {
    table.printed = false;
    const g = card(id); g.scale.setScalar(size); order(g, 3 + n); board.push(g); g.home = [x, .012 + n * .004, z]; g.visible = false; after(wait, () => { g.visible = true; hear('deal'); });
    move(g, { p: g.home, r: [id == null ? DOWN : UP, 0, 0] }, .32, wait, .3); return g;
  }
  function reveal(g, id, slow) { // slow: a corner comes up first
    const over = () => { hear('turn'); g.front.material.map = cardFace(id); g.shows = id; move(g, { p: g.home, r: [UP, 0, 0], ease: 'soft' }, .34, 0, .26); };
    if (slow) move(g, { bend: [0, -.5], ease: 'soft' }, .5, 0, 0, over); else over();
  }
  function slideTo(g, x, z, n) { order(g, 3 + n); g.home = [x, .012 + n * .004, z]; move(g, { p: g.home, r: [g.shows == null ? DOWN : UP, 0, 0] }, .3); }
  function turnUp(seat, cards) { // stands their cards up so you can read them. Yours slide up beside the board. The two at the sides are held higher, over their own chips
    hear('turn', .8); const [x, z] = SEATS[seat].show; if (!seat) {
      low = true; tricks.shown(); return hands[0].forEach((g, k) => move(g, { p: [x + (k ? .24 : -.24), .06, z], r: [UP + .15, 0, 0], s: .46 }, .4)); }
    sitters[seat].shown = true; hands[seat].forEach((g, k) => { g.visible = true; g.front.material.map = cardFace(cards[k]); g.shows = cards[k]; order(g, 4 + k); move(g, { p: [x + (k ? .185 : -.185), seat === 2 ? .27 : .25, z], r: [UP + 1.02, 0, k ? -.04 : .04], s: .36 }, .45, k * .1, .25); });
  }
  function swapMine(k, id) { const g = hands[0][k]; g.front.material.map = cardFace(id); g.shows = id; } // a different card in your own hand
  const spotlight = ids => { for (const g of [...hands.flat(), ...board]) if (g.shows != null) { const on = ids.includes(g.shows), v = moves.find(v => v.m === g), at = v?.p1 || g.position; tint(g, on ? 1 : .42); if (on) move(g, { p: [at.x, at.y + .05, at.z], r: v?.r1, s: v?.s1 }, .25); } };

  // ---------- chips ----------
  // A few chips stand for a lot of money: about one for every 18.
  // Each chip is only a place, a turn and a colour. All the chips of one colour are then drawn in one go, because
  // asking a phone to draw a hundred chips one by one is what made it work hardest.
  const CHIP = { r: .125, h: .044 }, geo = new THREE.CylinderGeometry(CHIP.r, CHIP.r, CHIP.h, 28);
  { const [side, top, bottom] = geo.groups; geo.clearGroups(); geo.addGroup(side.start, side.count, 0); geo.addGroup(top.start, top.count + bottom.count, 1); } // top and bottom look the same
  const slab = new THREE.BoxGeometry(CHIP.r * 2.5, CHIP.h, CHIP.r * 1.6); slab.clearGroups(); slab.addGroup(0, 12, 0); slab.addGroup(12, 12, 1); slab.addGroup(24, 12, 0); // a gold plaque, for the top room
  const kinds = P.chips.map(() => [toon('#ffffff'), toon('#ffffff')]), jitter = i => Math.sin(i * 12.9898) * .011;
  function dressChips() { const R = ROOMS_LOOK[wearing.room] || ROOMS_LOOK.today; kinds.forEach(([side, top], i) => { side.map?.dispose(); top.map?.dispose(); const flat = R.plaque === i; side.map = picture(512, 64, c => R.side(c, R.chips[i])); top.map = picture(256, flat ? 160 : 256, c => flat ? R.slab(c, R.chips[i]) : R.top(c, R.chips[i])); }); return R.plaque ?? -1; }
  let plaque = dressChips();
  const MOST = 256, chips = new Set(), batch = (mat, o = {}) => { const m = new THREE.InstancedMesh(geo, mat, MOST); m.count = 0; m.frustumCulled = false; Object.assign(m, o); scene.add(m); return m; };
  const heaps = kinds.map(mat => batch(mat, { castShadow: true, receiveShadow: true, renderOrder: 2 })), rims = kinds.map(() => batch(inkPaint(.008)));
  const chip = kind => { const m = new THREE.Object3D(); m.kind = kind; chips.add(m); return m; }, lift = m => { chips.delete(m); shadows(); };
  const straight = new THREE.Object3D(), square = m => { straight.position.copy(m.position); straight.rotation.set(m.rotation.x, Math.sin(m.rotation.y) * .12, m.rotation.z); straight.updateMatrix(); m.matrix.copy(straight.matrix); }; // plaques lie square to the table, however a round chip would have spun
  function layChips() { // copies every chip's place into what gets drawn
    for (const h of [...heaps, ...rims]) h.count = 0; let n = 0;
    for (const m of chips) if (m.visible && n++ < MOST) { m.updateMatrix(); if (m.kind === plaque) square(m); for (const h of [heaps[m.kind], rims[m.kind]]) h.setMatrixAt(h.count++, m.matrix); }
    for (const h of [...heaps, ...rims]) h.instanceMatrix.needsUpdate = true;
  }
  const piles = Array.from({ length: 5 }, () => []);        // one for each seat, then the pot
  function spot(pile, i) { const pot = pile === 4, high = pot ? 4 : 7, list = pot ? POT : SEATS[pile].stack, n = Math.floor(i / high), [x, z] = list[n % list.length]; return { x: x + jitter(i + x * 7), y: CHIP.h * (i % high + .5), z: z + jitter(i * 3 + z), kind: (n + pile) % 3 }; }
  const count = (pile, money) => money <= 0 ? 0 : Math.min(pile === 4 ? 24 : 28, Math.max(1, Math.round(money / (pile === 4 ? 12 : 18))));
  function setPile(pile, money) {
    const list = piles[pile], want = count(pile, money); while (list.length > want) { lift(list.pop()); }
    while (list.length < want) { const s = spot(pile, list.length), m = chip(s.kind); m.position.set(s.x, s.y, s.z); m.rotation.y = list.length * 1.7; list.push(m); }
    shadows();
  }
  // Chips on their way to a pile keep a place in it, so two bets at once don't land in the same spot. When they've all
  // landed they join it. `worth` says what the pile should then be worth, or null if the hand has moved on.
  const coming = [0, 0, 0, 0, 0], slot = (to, i) => spot(to, Math.min(i, to === 4 ? 23 : 27));
  function join(to, list, worth) {
    coming[to] = Math.max(0, coming[to] - list.length); if (list.some(m => m.swept)) return; const money = worth?.(), want = money == null ? 0 : count(to, money);
    for (const m of list) if (piles[to].length < want) piles[to].push(m); else lift(m);
    if (money != null) setPile(to, money); piles[to].forEach((m, i) => { const s = spot(to, i); if (Math.abs(m.position.x - s.x) + Math.abs(m.position.y - s.y) + Math.abs(m.position.z - s.z) > .02) move(m, { p: [s.x, s.y, s.z] }, .16); }); shadows();
  }
  const clink = (m, i, n, loud) => { m.landed = i > 6 ? null : () => { hear('chip', loud * (.8 - i * .07)); if (i === 2 && n > 4) hear('chips', loud * .8); }; };
  // A bet: a few chips tossed in, each one tumbling, bouncing and lying down.
  function throwChips(from, to, n, worth, loud = 1) {
    n = Math.max(1, Math.min(n, 10)); const list = [], base = piles[to].length + coming[to]; coming[to] += n; let left = n;
    for (let i = 0; i < n; i++) {
      const a = spot(from, Math.max(0, piles[from].length - 1 - i)), b = slot(to, base + i), m = chip(a.kind), wait = i * .05; m.position.set(a.x, a.y, a.z); m.visible = false; list.push(m); clink(m, i, n, loud);
      after(wait, () => { m.visible = true; }); move(m, { p: [b.x, b.y, b.z], r: [(i % 2 ? -1 : 1) * Math.PI * 2, 5 + i, 0], land: 'toss' }, .5, wait, .3 + (i % 3) * .06, () => { m.rotation.x = 0; if (!--left) join(to, list, worth); });
    }
    return n * .05 + .5;
  }
  // A whole pile pushed across the felt, still standing in its stacks, then set down on the other one. All in, or a pot won.
  function pushChips(from, to, worth, share = 1, part = 0) {
    const list = piles[from].filter((_, i) => Math.floor(i / 4) % share === part), base = piles[to].length + coming[to]; if (!list.length) return join(to, [], worth); coming[to] += list.length; let left = list.length;
    const mid = list.reduce((a, m) => a.add(m.position), new THREE.Vector3()).divideScalar(list.length), goal = slot(to, base), dx = goal.x - mid.x, dz = goal.z - mid.z, stop = Math.max(0, 1 - .22 / (Math.hypot(dx, dz) || 1));
    list.forEach((m, i) => { const b = slot(to, base + i), p = m.position; clink(m, i, list.length, 1);
      move(m, { p: [p.x + dx * stop, p.y, p.z + dz * stop], ease: 'soft' }, .46, Math.abs(p.z - mid.z) * .12, 0, () => move(m, { p: [b.x, b.y, b.z], land: 'toss' }, .3, i * .012, .1, () => { if (!--left) join(to, list, worth); })); });
    return list;
  }
  const takeChips = (from, list) => { piles[from] = piles[from].filter(m => !list.includes(m)); };
  function sweep() { // a new hand is starting: anything still in the air is put away
    const down = new Set([...piles.flat(), ...poured]); for (const m of [...chips]) if (!down.has(m)) { m.swept = true; moves = moves.filter(v => v.m !== m); lift(m); } coming.fill(0);
  }
  function shove(seat, worth) { const list = pushChips(seat, 4, worth); if (list) takeChips(seat, list); }                 // all in
  function pushPot(to) { const all = to.map(([seat, worth], k) => pushChips(4, seat, worth, to.length, k) || []); all.forEach(list => takeChips(4, list)); setPile(4, 0); } // the pot to whoever won it: [[seat, worth], ...]
  // The table is yours: chips pour down around you and stay in a heap.
  let poured = [];
  function pour(n = 70) {
    if (calm) return; const heaps = Array.from({ length: 15 }, (_, i) => { const a = i * 2.4, r = .1 + .15 * Math.sqrt(i); return [Math.cos(a) * r * 1.35 + .05, HERE.pour + Math.sin(a) * r * .8, 0]; });
    for (let i = 0; i < n; i++) { const at = heaps[Math.floor(Math.random() ** 1.5 * heaps.length)], m = chip(i % 3), y = CHIP.h * (at[2]++ + .5), x = at[0] + (Math.random() - .5) * .05, z = at[1] + (Math.random() - .5) * .05, wait = .1 + i * .017; poured.push(m);
      m.position.set(x + (Math.random() - .5) * .5, 2.6 + Math.random(), z - .2); m.visible = false; after(wait, () => { m.visible = true; }); clink(m, i % 7, 0, i % 2 ? 0 : .8); move(m, { p: [x, y, z], r: [Math.PI * 2 * (i % 2 ? 1 : -1), i, 0], land: 'drop' }, .75, wait, 0, () => { m.rotation.x = 0; }); }
  }
  function unpour() { poured.forEach(lift); poured = []; }
  const button = add(new THREE.CylinderGeometry(.1, .1, .03, 28), [toon('#e8dcc8'), toon('#ffffff', { map: picture(128, 128, c => { c.fillStyle = P.ink; c.fillRect(0, 0, 128, 128); c.fillStyle = P.card; c.beginPath(); c.arc(64, 64, 57, 0, 7); c.fill(); c.fillStyle = P.black; c.font = '700 84px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.translate(64, 68); c.rotate(-Math.PI / 2); c.fillText('D', 0, 0); }) }), toon('#e8dcc8')], 0, .016, 0, { cast: true });
  button.rotation.y = Math.PI / 2; button.visible = false;
  let dealing = 0;
  const dealer = seat => { button.visible = seat >= 0; if (seat < 0) return; dealing = seat; const [x, z] = SEATS[seat].button; move(button, { p: [x, .016, z] }, .4, 0, .1); };

  // ---------- the people ----------
  const SHEET = 5.5, W = S * SHEET, H = S * 6.2, CY = S * 2.05, ARM = [0, 4.4, 5.6, 4.4, 5.6], ARMTOP = 1.65, // the arms only need the bottom of the picture, and room below it to reach
    sitters = [null], v = new THREE.Vector3();
  function sheet(H, rows = 1) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, rows), flat('#ffffff', { map: t, transparent: true, alphaTest: .02, depthWrite: false })); m.pen = c.getContext('2d', { willReadFrequently: true }); scene.add(m); return m; // kept in ordinary memory: iPhones otherwise copy every new drawing off the graphics chip and back again
  }
  // A hand that reaches forward is drawn below the edge of the table. This leaves it where it is on the screen but
  // gives it the depth of the felt under it, so the table doesn't hide it and chips in front still do.
  const onFelt = m => { m.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    vec3 at = (modelMatrix * vec4(transformed, 1.)).xyz; if (at.y < .03) { vec3 f = cameraPosition + (at - cameraPosition) * (cameraPosition.y - .03) / (cameraPosition.y - at.y); vec4 q = projectionMatrix * viewMatrix * vec4(f, 1.); gl_Position.z = q.z / q.w * gl_Position.w; }`); }; return m; };
  // The two at the ends are seen from the side, so they get a round chair: open toward the table, its near arm in front of them.
  function tub() {
    const g = new THREE.Group(), wall = [[.98, -1.45], [1.06, -.5], [1.1, .02], [1.05, .1], [.95, .1], [.9, .02], [.88, -.5]].map(([x, y]) => new THREE.Vector2(x, y)); scene.add(g);
    add(new THREE.LatheGeometry(wall, 32, -Math.PI * .6, Math.PI * 1.2), toon(P.rail, { side: THREE.DoubleSide }), 0, 0, 0, { to: g }); add(new THREE.CylinderGeometry(.9, .9, .3, 32), toon(P.seat), 0, -.62, 0, { to: g });
    return g;
  }
  [HOUSE, 2, 1, 3].forEach((seat, n) => { // back to front
    const s = SEATS[seat], body = sheet(H), arms = onFelt(sheet(ARM[seat] * S, 24)); body.renderOrder = -10 + n * 3; arms.renderOrder = body.renderOrder + 1;
    const chair = seat === 2 || seat === HOUSE ? null : tub();
    sitters[seat] = { seat: s, body, arms, chair, flush: 0, who: null, pose: { ...People.REST, yaw: s.yaw, turn: s.turn || 0 }, look: '', from: 0, until: 0, sign: null, id: '', quirk: 3 + n * 2, blink: 1 + n, drawn: -1, due: 0, dim: 0, shade: 0, lit: 1, act: null, fidget: 6 + n * 5 };
    for (const m of [body, arms, chair]) if (m) m.visible = false;
  });
  // The window has a new shape: move the table and everybody at it. Waits until nothing is sliding.
  let shaped = -1, shape = 0;
  function reshape() {
    shaped = shape; for (const k in WIDE) blend(PLACES[k], UPRIGHT[k], WIDE[k], shape); table.fit(TABLE, BOARD); chair.position.set(CHAIR.x, 0, CHAIR.z); chair.scale.setScalar(CHAIR.size); chair.rotation.y = .18; lamp.position.y = 5.4 + 1.2 * shape; eye.set(...VIEW.at); eyes.wide = shape; for (const m of far) m.visible = shape > 0;
    for (const p of sitters) if (p) { const s = p.seat, r = s.half * 1.9; p.body.scale.set(SHEET * s.half, 6.2 * s.half, 1); p.body.position.set(s.x, .04 + 2.65 * s.half + s.up, s.z); if (p.chair) { p.chair.position.set(s.x + Math.sign(s.x) * s.half * .35, 0, s.z); p.chair.scale.set(r, 1, r); p.chair.rotation.y = Math.atan2(s.x, s.z); } }
    piles.forEach((list, pile) => list.forEach((m, i) => { const at = spot(pile, i); m.position.set(at.x, at.y, at.z); }));
    hands.forEach((hand, i) => hand.forEach((g, k) => { if (g.thrown) return; const s = SEATS[i], up = i ? sitters[i].shown : low; if (up) { g.position.x = s.show[0] + (k ? 1 : -1) * (i ? .185 : .24); g.position.z = s.show[1]; } else { [g.position.x, g.position.z] = s.cards[k]; if (!i) { g.scale.setScalar(tricks.down ? .5 : HERE.size); if (!tricks.down) { g.position.x *= HERE.size / .6; g.position.y = HERE.up + k * .02; g.position.z += HERE.out; } } } }));
    board.forEach((g, i) => { if (!g.home) { g.position.x = (i - 2) * BOARD.gap; g.position.z = BOARD.z; g.scale.setScalar(BOARD.size); } });
    if (button.visible) [button.position.x, button.position.z] = SEATS[dealing].button; shadows();
  }
  function seat(i, who) { // who: a name from players.js, or null for an empty chair
    const p = sitters[i]; p.who = who && VOICES[who].drawn; p.id = PEOPLE[who] ? who : ''; p.look = ''; p.until = 0; p.flush = 0; p.dim = 0; p.drawn = -1; p.act = null; p.left = 0; p.body.position.z = p.seat.z; p.body.material.opacity = p.arms.material.opacity = 1; for (const m of [p.body, p.arms]) m.visible = !!who; if (p.chair) p.chair.visible = !!who; if (!who) return;
    drawArms(p);
  }
  // Out of money: they push back from the light and are gone. Nobody waits for them.
  function leave(i) { const p = sitters[i]; if (!p.who || p.left) return; if (calm) return seat(i, null); p.left = clock; }
  function going(p, i) { const t = Math.min(1, (clock - p.left) / .9), s = p.seat; for (const m of [p.body, p.arms]) m.material.opacity = 1 - t * t; p.body.position.z = s.z - t * .5; p.dim = 1; if (t === 1) seat(i, null); }
  function drawArms(p, hands, drum) { p.arms.pen.clearRect(0, 0, W, H * 2); People.arms(p.arms.pen, p.who, W / 2, -ARMTOP * S, S, { ...People.REST, turn: p.seat.turn || 0, hands, drum }, LAMP); p.arms.material.map.needsUpdate = true; drawings++; }

  // ---------- hands ----------
  // Each is a list of [seconds, near hand, far hand]. A hand is [out, down] from where it rests; near is the one beside
  // their chips. None of these say anything about the cards, and everyone does them the same way.
  const REST = [0, 0], GESTURES = {
    bet: [[0, REST, REST], [.16, [.42, .42], REST], [.34, [.12, 1.3], REST], [.48, [.1, 1.25], REST], [.85, REST, REST]],
    shove: [[0, REST, REST], [.2, [.45, .35], [.3, .3]], [.5, [.05, 1.4], [.05, 1.4]], [.75, [.05, 1.35], [.05, 1.35]], [1.2, REST, REST]],
    knock: [[0, REST, REST], [.12, [0, -.2], REST], [.19, [0, .12], REST], [.28, [0, -.12], REST], [.35, [0, .12], REST], [.55, REST, REST]],
    fold: [[0, REST, REST], [.12, REST, [-.1, .45]], [.24, REST, [-.35, .95]], [.55, REST, REST]],
    peek: [[0, REST, REST], [.16, [-.12, .5], [-.12, .5]], [.6, [-.12, .5], [-.12, .5]], [.85, REST, REST]],
    rake: [[0, REST, REST], [.25, [.1, 1.1], [.1, 1.1]], [.4, [.05, 1.1], [.05, 1.1]], [.85, REST, REST]],
    pitch: [[0, REST, REST], [.12, [-.12, .5], [-.05, .2]], [.45, [-.1, .55], [-.05, .2]], [.7, REST, REST]], // the dealer, giving out cards
    settle: [[0, REST, REST], [.5, [.12, .1], REST], [1.6, [.12, .1], REST], [2.2, REST, REST]],
    drum: [[0, REST, REST], [1.5, REST, REST]],
  };
  const BIG = { bet: 1, shove: 1, rake: 1 }, IDLE = { settle: 1, drum: 1 };
  function gesture(i, name, wait = 0) { const p = sitters[i]; if (!p?.who || calm) return; if (p.act && name === 'peek') return; p.act = { keys: GESTURES[name], start: clock + wait, name, drawn: -1 }; if (name === 'knock') for (const s of [.19, .35]) after(wait + s, () => hear('knock', .7)); }
  // Hands are redrawn 30 times a second at most, and only one person's in each picture: whoever has waited longest.
  function moveHands() {
    const p = sitters.filter(p => p?.who && p.act && clock >= p.act.start).sort((a, b) => a.act.drawn - b.act.drawn)[0]; if (!p) return; const i = sitters.indexOf(p), a = p.act, t = clock - a.start, end = a.keys.at(-1)[0];
    p.arms.material.depthTest = !(BIG[a.name] && t > .1 && t < end - .12); // a hand on the chips goes over them, not behind
    if (t >= end) { p.act = null; return drawArms(p); } if (real - a.drawn < (IDLE[a.name] ? .06 : .03)) return; a.drawn = real;
    const n = a.keys.findIndex(k => k[0] > t), [t0, a0, b0] = a.keys[n - 1], [t1, a1, b1] = a.keys[n], k = EASE.soft((t - t0) / (t1 - t0)), long = i === 2 || i === HOUSE ? 1.8 : 1, at = (u, v) => u.map((x, j) => (x + (v[j] - x) * k) * (j ? long : 1)), near = at(a0, a1), far = at(b0, b1), left = i === 1;
    const tap = a.name === 'drum' ? t * 15 + .01 : 0; const pose = `${near} ${far} ${tap}`; if (pose === a.pose) return; a.pose = pose; // a hand holding still needs no new drawing
    drawArms(p, left ? [near, far] : [far, near], left ? [tap, 0] : [0, tap]);
  }
  // Eyes follow the hand: to whoever is up, or down to a new card. It's small, it's the same for everyone, and it never
  // happens to the person who's acting, so it can't be mistaken for a look.
  let watching = null, watchUntil = 0;
  function attend(what) { watching = what; watchUntil = real + (what === 'board' ? 1.3 : 2.4); }
  const REACT = { win: { smirk: .9, squint: .3, brow: .3 }, lose: { browIn: .6, smile: -.5, pitch: .25 } };
  // Large, for a scene or the end of a hand.
  function look(i, name) { const p = sitters[i]; p.look = name; p.sign = null; p.from = real; p.until = real + 2.6; p.drawn = -1; }
  // Small, at the table: over in about a second, starting a moment before or after the chips go in. A fake is held longer.
  // `size` is for watching one again. Nothing on the screen points at it.
  function sign(i, name, long, size = 1) {
    const p = sitters[i], L = LOOKS[name]; p.quirk = real + 4 + Math.random() * 5; if (!L) return;
    p.look = name; p.from = real + Math.random() * .3; p.until = p.from + (long ? 2.8 : 1.1) * (L.lasts || 1) * (size > 1 ? 1.6 : 1); p.drawn = -1;
    p.sign = Object.fromEntries(Object.entries(L.sign).map(([k, v]) => [k, k === 'lid' ? v : v * size * frank]));
  }
  // Everyone does the same small things between turns, at random, and then they mean nothing. Never while it's their turn, and
  // the same with less motion on: otherwise the only thing that moved would be the one that counts.
  function quirk(p, i) { if (real < p.quirk || i === HOUSE || !p.id || p.dim) return; if (watching === i && real < watchUntil) { p.quirk = real + 1; return; } const l = PEOPLE[p.id].looks; sign(i, l[Math.floor(Math.random() * l.length)]); }
  let beamOn = -1; const litTo = i => beamOn < 0 || i === beamOn ? 1.12 : .4; // whose face your flashlight is on, see shineOn
  let frank = 1; // how big their signs are, for the player you are
  function act(p, i, dt) {
    if (p.left) { going(p, i); if (!p.who) return; }
    quirk(p, i); const on = real >= p.from && real < p.until, L = LOOKS[p.look], frozen = on && L?.frozen, base = { ...People.REST, turn: p.seat.turn || 0, flush: p.flush, yaw: p.seat.yaw, ex: p.seat.yaw * 1.4 }, target = on && !p.sign ? { ...base, ...(L ? L.pose : REACT[p.look]) } : base;
    if (on && p.sign) for (const k in p.sign) target[k] = (target[k] || 0) + p.sign[k] * (k === 'ex' && p.seat.x < -.1 ? -1 : 1); // eyes go outward, whichever side they're on
    if (on && !p.sign && L?.pose.yaw && p.seat.x < 0) { target.yaw *= -1; target.ex *= -1; } // the left end is a mirror of the right, so a look is as big on both sides
    if (on && !p.sign && p.look === 'stare') target.ex = -p.seat.yaw; // at you, whichever way they sit
    if (!on) { // between looks: a glance at their own cards, at the board, at whoever's turn it is
      const to = real < watchUntil ? watching : null, side = to > 0 && to !== i ? Math.sign(SEATS[to].x - p.seat.x) : 0;
      if (p.act?.name === 'peek') { target.ey += .8; target.pitch += .14; } else if (to === 'board') { target.ey += .55; target.pitch += .07; } else if (side && !p.dim) { target.ex += side * .5 - p.seat.yaw * .9; target.yaw += side * .09; }
      if (real > p.fidget) { p.fidget = real + 7 + Math.random() * 12; if (!p.act && !p.dim && i !== HOUSE) gesture(i, Math.random() < .5 ? 'drum' : 'settle'); } // idle hands, at random: nothing to do with the cards
    }
    if (!frozen) {
      if (!calm) { target.yaw += Math.sin(real * .7 + i * 2) * .06; target.roll += Math.sin(real * .5 + i) * .02; target.ex += Math.sin(real * .37 + i * 3) * .14; }
      if (on) p.blink = real + 1; // never blink during a look, or it could be mistaken for one
      if (real > p.blink) { target.lid = 1; if (real > p.blink + .14) p.blink = real + 2 + Math.random() * 3; }
    }
    const q = 1 - Math.exp(-dt * 13); for (const k in target) p.pose[k] += (target[k] - p.pose[k]) * q;
    // Over 0: time for a new drawing. Often while the face is really changing, 3 times a second for breathing and swaying,
    // which move less than a dot in that time. New drawings are the hottest thing the phone does here.
    const changing = on || real > p.blink - .05 || !p.last || Object.keys(p.pose).some(k => Math.abs(p.pose[k] - p.last[k]) > .03);
    p.due = real - p.drawn - (changing ? .033 : .35); p.frozen = frozen;
    p.shade += (p.dim - p.shade) * (1 - Math.exp(-dt * 6)); p.lit += (litTo(i) - p.lit) * (1 - Math.exp(-dt * 7)); const k = (1 - p.shade * .55) * p.lit * (.3 + .7 * p.bright); p.body.material.color.setScalar(k); p.arms.material.color.setScalar(k);
    // The arms sheet slides along the line of sight, so it still lines up with the body.
    const at = p.body.position, near = 1 - .62 / eye.distanceTo(at); v.copy(at); v.y -= (ARMTOP + ARM[i] / 2 - 1.05) * p.seat.half; v.sub(camera.position).multiplyScalar(near).add(camera.position); v.x -= (p.pose.yaw * .1) * p.seat.half * near;
    p.arms.position.copy(v); p.arms.scale.set(SHEET * p.seat.half * near, ARM[i] * p.seat.half * near, 1);
  }

  // Whoever is showing something is redrawn often, the others less. Only the person who has waited longest is redrawn
  // in one picture (two when pictures come slowly), because three at once makes the phone stumble.
  let drawings = 0;
  function repaint(dt) {
    const waiting = sitters.filter(p => p?.who && p.due > 0).sort((a, b) => b.due - a.due).slice(0, dt > .025 ? 2 : 1);
    for (const p of waiting) {
      const still = p.drawn >= 0 && calm && Object.keys(p.pose).every(k => Math.abs(p.pose[k] - p.last[k]) < .002); p.drawn = real; if (still) continue; // with reduced motion a resting person doesn't change
      const c = p.body.pen; c.clearRect(0, 0, W, H); People.person(c, p.who, W / 2, CY, S, p.pose, LAMP, p.frozen || calm ? 0 : real); p.body.material.map.needsUpdate = true; p.last = { ...p.pose }; drawings++;
    }
  }

  // ---------- seeing ----------
  let sharp = 2; // dots drawn for each point on the screen. More than 2 is work nobody can see
  let wide = 1, high = 1, lobby = true, lean = 0, leanTo = 0, push = 0, pushTo = 0, lampTo = 1;
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; wide = w; high = h;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, sharp)); renderer.setSize(w, h, false);
    shape = Math.max(0, Math.min(1, (w / (h - inset) - .85) / .65)); if (shaped < 0 || shape !== shaped && !moves.length && !runs.length && !later.length) reshape();
    aim(1);
  }
  let inset = 0;                                                          // how much of the bottom of the picture lies under the buttons
  let slide = 0, aiming = false;                                          // how far down the picture we're looking: up at the lamp between nights, lower once the cards are shown
  function aim(k) {
    const clear = high - inset, t = Math.max(VIEW.tall, VIEW.wide * clear / wide), to = lobby ? -.16 : (VIEW.middle + (low ? .03 : 0)) * Math.min(1, VIEW.tall / t); aiming = k < 1 && Math.abs(to - slide) >= .0005; if (!aiming && k < 1) return; slide += (to - slide) * k;
    camera.aspect = wide / high; camera.fov = Math.atan(t * high / clear) * 360 / Math.PI; camera.setViewOffset(wide, high, 0, clear * slide + inset / 2, wide, high); // updates the camera too
  }
  
  new ResizeObserver(size).observe(canvas);
  const place = (x, y, z) => { v.set(x, y, z).project(camera); return [(v.x + 1) / 2 * wide, (1 - v.y) / 2 * high]; };
  // Where on the screen to put someone's name: across their chest. On a phone it moves down once their cards are up, so it doesn't cover them.
  const chest = i => { const p = sitters[i]; return place(p.seat.x, p.body.position.y - (i === 2 ? 1.6 - .48 * shaped : p.shown ? 3 - 1.64 * shaped : 1.72) * p.seat.half, p.seat.z + (i === 2 ? 0 : .05)); };
  const crown = i => { const p = sitters[i]; return place(p.seat.x, p.body.position.y + 1.9 * p.seat.half, p.seat.z); }; // the top of their head
  const shadows = () => { renderer.shadowMap.needsUpdate = true; };
  size();

  // The lamp gets a knock and swings, taking every shadow with it. The table can jump, a little.
  let knocked = -9, hard = 0, jolt = 0;
  const swing = power => { if (!calm) { knocked = clock; hard = power; } }, shake = power => { if (!calm) jolt = power; }, swinging = () => clock - knocked < 3.4;
  function sway(dt) {
    const t = clock - knocked, a = swinging() ? hard * Math.sin(t * 3.4) * Math.exp(-t * .8) * Math.min(1, (3.4 - t) * 2) : 0; if (a || hung.rotation.z) { hung.rotation.z = a; lamp.position.x = -.5 + a * 5; shadows(); }
    jolt *= Math.exp(-dt * 9); if (jolt > .002) camera.position.y += Math.sin(clock * 70) * jolt; else jolt = 0;
  }

  function step(dt, now) {
    real = now; rate += ((real < slowUntil ? .3 : pace) - rate) * (1 - Math.exp(-dt * 14)); clock += dt * rate;
    const due = later.filter(([t]) => clock >= t); later = later.filter(([t]) => clock < t); due.forEach(([, fn]) => fn()); // sorted out first, so one of them can plan something new
    if (moves.length) {
      const done = [];
      for (const a of moves) {
        const k = (clock - a.start) / a.time; if (k < 0) continue; const e = Math.min(1, k), fly = Math.min(1, e / .74), after = Math.max(0, (e - .74) / .26), s = !a.land ? a.ease(e) : fly;
        a.m.position.lerpVectors(a.p0, a.p1, s); a.m.position.y = !a.land ? a.m.position.y + Math.sin(e * Math.PI) * a.hop : (a.land === 'drop' ? a.p0.y + (a.p1.y - a.p0.y) * fly * fly : a.m.position.y + Math.sin(fly * Math.PI) * a.hop) + Math.sin(after * Math.PI) * .05 * (1 - after * .5);
        if (a.land && fly === 1 && !a.hit) { a.hit = true; a.m.landed?.(); } a.m.rotation.set(...a.r0.map((r, i) => r + (a.r1[i] - r) * s)); a.m.scale.setScalar(a.s0 + (a.s1 - a.s0) * s); if (a.b0) for (const i of [0, 1]) a.m.bend[i] = a.b0[i] + (a.b1[i] - a.b0[i]) * s; if (k >= 1) done.push(a);
      }
      moves = moves.filter(a => !done.includes(a)); done.forEach(a => a.then?.()); shadows();
    }
    if (runs.length) { const on = runs.filter(a => clock >= a.start), done = on.filter(a => { const t = Math.min(1, (clock - a.start) / a.time); a.fn(t); return t === 1; }); runs = runs.filter(a => !done.includes(a)); done.forEach(a => a.then?.()); if (on.length) shadows(); }
    if (shape !== shaped && !moves.length && !runs.length && !later.length) { reshape(); aim(1); }
    lamp.intensity += (P.lamp[1] * (1 + .38 * shaped) * lampTo * brightTo - lamp.intensity) * (1 - Math.exp(-dt * 3));
    push += (pushTo - push) * (1 - Math.exp(-dt * 3)); lean += (leanTo - lean) * (1 - Math.exp(-dt * 6)); aim(1 - Math.exp(-dt * 7));
    camera.position.set(eye.x + lean * .5 + (calm ? 0 : Math.sin(real * .3) * .03), eye.y - push * .15, eye.z - push * .35); sway(dt); camera.lookAt(...VIEW.look); camera.updateMatrixWorld();
    glow(dt); eyes.step(dt, real); sitters.forEach((p, i) => { if (p?.who) act(p, i, dt); }); repaint(dt); moveHands();
  }
  // The phone can take the 3D away while the page is in the background. Ask for it back, and catch up when it comes.
  let lost = false;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; size(); shadows(); });
  const draw = () => { if (lost) return; if (renderer.shadowMap.needsUpdate) layChips(); renderer.render(scene, camera); };
  // The room for the night, how closely you're watched, and the light during a scene.
  function scenery(top) { if (top && !upstairs) scene.add((upstairs = penthouse(tools)).group); casino.visible = !top; if (upstairs) upstairs.group.visible = top; }
  // A blackout: the lamp is off, the room is nearly black, and your flashlight is on one person. -1 is an ordinary night.
  const torch = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flat('#ffffff', { map: picture(128, 128, c => { const g = c.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, 'rgba(255,240,200,.75)'); g.addColorStop(.55, 'rgba(255,225,160,.35)'); g.addColorStop(1, 'rgba(255,215,140,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false })); torch.renderOrder = -12; torch.visible = false; scene.add(torch);
  let paints = null;
  function shineOn(i) {
    if ((i >= 0) !== (beamOn >= 0)) { paints ??= [...new Set([casino, hung].flatMap(o => { const all = []; o.traverse(m => m.material?.color && all.push(m.material)); return all; }))].map(m => [m, m.color.clone()]); for (const [m, c] of paints) m.color.copy(c).multiplyScalar(i < 0 ? 1 : .3); }
    beamOn = i; torch.visible = i > 0; if (i > 0) { const s = SEATS[i]; torch.position.set(s.x, s.half * 3.1, s.z - .06); torch.scale.setScalar(s.half * 7); }
  }
  let bright = 1, brightTo = 1, sun = 0, sunTo = 0;
  function mood({ lamp: b = 1, dawn = 0 } = {}, now) { brightTo = b; sunTo = dawn; if (now) { bright = b; sun = dawn; } }
  function glow(dt) { const k = 1 - Math.exp(-dt * 1.6); bright += (brightTo - bright) * k; sun += (sunTo - sun) * k; if (upstairs) upstairs.dawn = sun < .004 ? 0 : sun; sitters.forEach(p => { if (p) p.bright = bright; }); }
  shadows();
  const tricks = flair({ SEATS, POT, HERE, CHIP, UP, DOWN, BOARD, low: () => low, attend, move, run, after, hear, card, order, tint, gesture, shadows, hands: () => hands, board: () => board, piles, coming, spot, slot, chip, join, fresh: drop, calm: () => calm, swing, shake, leave, pour });
  // Puts a style on: { face, four, room }. Cards already on the table change where they lie.
  function dress(style) {
    if (Object.entries(style).every(([k, v]) => wearing[k] === v)) return;
    wearing = { ...wearing, ...style }; const old = [...Object.values(faces), cardBack]; faces = {}; cardBack = picture(...CARD, c => paintBack(c, wearing));
    for (const g of pack) { g.front.material.map = g.shows == null ? cardBack : cardFace(g.shows); g.rear.material.map = cardBack; } old.forEach(t => t.dispose());
    plaque = dressChips(); heaps.forEach((h, i) => { h.geometry = rims[i].geometry = i === plaque ? slab : geo; }); shadows();
  }
  return {
    dress, tricks, HOUSE,
    knock() { hear('knock'); after(.16, () => hear('knock')); }, deal, peek, showBoard, lay, reveal, slideTo, fold, hold, overMine, overChips, gesture, attend, slow(s) { if (!calm) slowUntil = real + s; }, set pace(x) { pace = x; }, set calm(yes) { calm = yes; }, set onhear(fn) { ears = fn; },
    turnUp, swapMine, flush(i, x) { sitters[i].flush = x; }, spotlight, clear, setPile, throwChips, pushPot, shove, pour, unpour, leave, dealer, seat, look, sign, place, chest, crown, words: name => place(...WORDS[name]), step, draw, scenery, mood, watch: eyes.set,
    pile: i => piles[i].length, undim() { sitters.forEach(p => { if (p) { p.dim = 0; p.shown = false; } }); },
    set lean(x) { leanTo = x; }, set frank(x) { frank = x; }, set push(x) { pushTo = x; }, set lamp(x) { lampTo = x; }, set light(i) { shineOn(i); }, set inset(px) { inset = px; size(); }, set lobby(on) { lobby = on; size(); }, // between nights you look up at the lamp
    get moving() { return moves.length > 0 || runs.length > 0 || later.length > 0; },
    // Is anything sliding, or are you leaning or looking up? Then every picture counts.
    get busy() { return moves.length > 0 || swinging() || jolt > 0 || runs.length > 0 || holding || Math.abs(leanTo - lean) > .01 || Math.abs(pushTo - push) > .01 || aiming || sitters.some((p, i) => p?.who && (p.left || Math.abs(litTo(i) - p.lit) > .01)) || eyes.moving || Math.abs(brightTo - bright) > .01 || Math.abs(sunTo - sun) > .01; },
    get acting() { return sitters.some(p => p?.who && (p.act && !IDLE[p.act.name] || real < p.until || real > p.blink - .05)); }, get drawings() { return drawings; },
    sitters, get lost() { return lost; }, get sharp() { return sharp; }, set sharp(x) { sharp = x; size(); }, info: renderer.info,
  };
}

// One person on an ordinary 2D canvas, for notes and introductions.
export function portrait(canvas, who, look, zoom = 1.35) {
  const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio || 1, 2); if (!w) return; canvas.width = w * d; canvas.height = h * d;
  const c = canvas.getContext('2d'), s = Math.min(h / 3.7, w / 3.4) * zoom; c.scale(d, d); People.person(c, VOICES[who]?.drawn || who, w / 2, s * 1.72, s, { ...People.REST, ...(LOOKS[look]?.pose || {}) }, LAMP, .6);
}
