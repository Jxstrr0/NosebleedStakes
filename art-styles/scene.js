// One table, three people, one camera: drawn in whichever style ?style= names. This is the look
// test's room (look.js) with two more seats and its paint moved into styles.js.
import * as THREE from '../vendor/three-0.180.0/three.module.min.js';
import { STYLES } from './styles.js';

const q = new URLSearchParams(location.search), T = STYLES[q.get('style')] || STYLES.house;
const DPR = +q.get('dpr') || Math.min(devicePixelRatio || 1, 2), PITCH = 3.4 * DPR;
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('room'), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(DPR); renderer.setSize(innerWidth, innerHeight, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.BasicShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color(T.sky[0]);

// ---------- the seats: the part worth keeping whatever the style ----------
export const VIEW = { fov: 50, at: [0, 3.5, 4.75], look: [0, .72, -1.5] };
export const TABLE = { rx: 1.95, rz: 2.35, z: -.35 };
export const SEATS = [ // drawn back to front. x, z: where their hands meet the table
  { who: 'bigshot', x: 0, z: -2.5, half: .47, up: .13, pose: { yaw: -.12, smirk: .7, brow: .3, ex: -.1, ey: .1 } },
  { who: 'careful', x: -.86, z: -1.42, half: .415, up: 0, pose: { yaw: .26, pitch: .2, ex: .5, ey: .35, lid: .1, browIn: .2 } },
  { who: 'drunk', x: .88, z: -1.42, half: .415, up: 0, pose: { yaw: -.3, ex: -.75, ey: .1, brow: .5, smile: .5, roll: .06 } },
];
const camera = new THREE.PerspectiveCamera(VIEW.fov, innerWidth / innerHeight, .1, 60); camera.position.set(...VIEW.at); camera.lookAt(...VIEW.look);

// ---------- helpers ----------
const steps = new THREE.DataTexture(new Uint8Array(T.steps.flatMap(v => [v, v, v, 255])), 3, 1); steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true;
const toon = (color, more = {}) => {
  const m = new THREE.MeshToonMaterial({ color, gradientMap: steps, ...more });
  if (T.finish) m.onBeforeCompile = s => { s.uniforms.pitch = { value: PITCH }; s.fragmentShader = 'uniform float pitch;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 base = diffuseColor.rgb, o = outgoingLight; float lv = dot(o, vec3(.34)) / max(.01, dot(base, vec3(.34))); ${T.finish} outgoingLight = o; }\n#include <opaque_fragment>`); };
  return m;
};
const flat = (color, more = {}) => new THREE.MeshBasicMaterial({ color, ...more });
const inkFor = {};
function ink(mesh, width = .018) {
  if (!T.ink) return mesh; width *= T.ink;
  const m = inkFor[width] ??= new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { w: { value: width }, c: { value: new THREE.Color(T.inkCol) } },
    // a brushed line is thin toward the lamp and fat away from it
    vertexShader: `uniform float w; void main(){ vec3 n = normalize(mat3(modelMatrix) * normal); float k = ${T.brushy ? '.55 + .9 * clamp(.4 + n.x * .5 - n.y * .5, 0., 1.)' : '1.'}; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * w * k, 1.); }`,
    fragmentShader: 'uniform vec3 c;\nvoid main(){\ngl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n}' });
  mesh.add(new THREE.Mesh(mesh.geometry, m)); return mesh;
}
function add(geo, mat, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  m.castShadow = !!o.cast; m.receiveShadow = !!o.catch; if (o.ink) ink(m, o.ink); (o.to || scene).add(m); return m;
}
function picture(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const lathe = pts => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 48);

// ---------- light ----------
scene.add(new THREE.HemisphereLight(...T.hemi));
const lamp = new THREE.SpotLight(T.lamp[0], T.lamp[1], 14, .43, .03, 1.6); lamp.position.set(-.5, 5.4, -.1); lamp.target.position.set(0, 0, -.35);
lamp.castShadow = true; lamp.shadow.mapSize.set(4096, 4096); lamp.shadow.camera.near = 1; lamp.shadow.camera.far = 9; lamp.shadow.bias = -.002; lamp.shadow.normalBias = .025; scene.add(lamp, lamp.target);
const teal = new THREE.PointLight(T.teal[0], T.teal[1], 12, 1.6); teal.position.set(4, 2.2, -3.4); scene.add(teal);
const pink = new THREE.PointLight(T.pink[0], T.pink[1], 12, 1.6); pink.position.set(-4, 2, -3.2); scene.add(pink);

// ---------- the room ----------
const city = picture(2048, 2048, (c, w, h) => {
  c.scale(2, 2); w /= 2; h /= 2;
  const g = c.createLinearGradient(0, 0, 0, h); T.sky.forEach((k, i) => g.addColorStop([0, .55, 1][i], k)); c.fillStyle = g; c.fillRect(0, 0, w, h);
  let r = 3; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,240,220,${.3 + rnd() * .6})`; c.fillRect(rnd() * w, rnd() * h * .5, 3, 3); }
  [470, 600, 740].forEach((y0, n) => { const [col, lit] = T.city[n]; for (let x = -20; x < w;) {
    const bw = 60 + rnd() * 90, y = y0 + rnd() * 150 - 60; c.fillStyle = col; c.fillRect(x, y, bw, h);
    if (T.brushy) { c.strokeStyle = T.inkCol; c.lineWidth = 5; c.strokeRect(x, y, bw, h); }
    for (let a = x + 10; a < x + bw - 12; a += 20) for (let b = y + 16; b < h; b += 26) if (rnd() < .38) { c.fillStyle = lit; c.fillRect(a, b, 9, 12); } x += bw + rnd() * 8; } });
});
const wall = toon(T.wall), brass = toon(T.brass), trim = flat(T.brassDark), dark = toon('#33173d'), wood = toon(T.wood), back = -7;
{
  const s = new THREE.Shape([new THREE.Vector2(-9, -3), new THREE.Vector2(9, -3), new THREE.Vector2(9, 8), new THREE.Vector2(-9, 8)]);
  for (const x of [-1.75, 1.75]) {
    const p = new THREE.Path(); p.moveTo(x - 1.25, .3); p.lineTo(x + 1.25, .3); p.lineTo(x + 1.25, 3.9); p.absarc(x, 3.9, 1.25, 0, Math.PI); p.lineTo(x - 1.25, .3); s.holes.push(p);
    const line = [new THREE.Vector3(x + 1.25, .3, 0), ...Array.from({ length: 17 }, (_, i) => new THREE.Vector3(x + Math.cos(i / 16 * Math.PI) * 1.25, 3.9 + Math.sin(i / 16 * Math.PI) * 1.25, 0)), new THREE.Vector3(x - 1.25, .3, 0)];
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line, false, 'catmullrom', .1), 60, .09, 6), trim, 0, 0, back + .3, { ink: .03 });
    add(new THREE.BoxGeometry(.06, 4.9, .06), trim, x + Math.sign(x) * .1, 2.7, back + .1); for (const y of [1.6, 2.9]) add(new THREE.BoxGeometry(2.5, .05, .05), trim, x, y, back + .1);
  }
  add(new THREE.ShapeGeometry(s, 24), wall, 0, 0, back);
  add(new THREE.PlaneGeometry(9, 9), flat('#ffffff', { map: city }), 0, 2.6, back - 2.5);
  for (const x of [-3.55, 0, 3.55]) {
    add(new THREE.CylinderGeometry(.27, .27, 9, 20), toon(T.column), x, 2, back + .55, { ink: .03 });
    for (const y of [.35, 4.6]) add(new THREE.CylinderGeometry(.35, .35, .2, 20), trim, x, y, back + .55, { ink: .025 });
  }
}
{
  const g = new THREE.PlaneGeometry(2.6, 8, 60, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 11) * .14); g.computeVertexNormals();
  add(g, toon(T.curtain, { side: THREE.DoubleSide }), -3.3, 2, -5.3, { ry: .5 });
}
const reel = k => picture(256, 256, (c, w, h) => { c.fillStyle = '#0c4a58'; c.fillRect(0, 0, w, h); c.fillStyle = '#eafff8'; c.fillRect(16, 60, 224, 130); c.font = 'bold 84px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let i = 0; i < 3; i++) { const s = '7♦♣♥'[(i * k + k) % 4]; c.fillStyle = s === '♣' ? '#1b1238' : '#d2284a'; c.fillText(s, 54 + i * 74, 128); } c.fillStyle = '#0c4a58'; c.fillRect(86, 60, 6, 130); c.fillRect(162, 60, 6, 130); c.fillStyle = T.people.rim; c.fillRect(16, 18, 224, 24); c.fillStyle = T.pink[0]; c.fillRect(16, 208, 224, 24); });
for (let i = 0; i < 3; i++) {
  const g = new THREE.Group(); g.position.set(1.8 + i * .75, .1, -4.6 + i * .75); g.rotation.y = -.75; scene.add(g);
  const body = add(new THREE.BoxGeometry(.95, 2.7, .7), toon(T.slot), 0, 1.0, 0, { to: g }); if (T.ink) { const hull = new THREE.Mesh(body.geometry, flat(T.inkCol, { side: THREE.BackSide })); hull.scale.set(1 + .05 * T.ink, 1 + .02 * T.ink, 1 + .07 * T.ink); body.add(hull); }
  add(new THREE.PlaneGeometry(.78, .78), flat(q.get('style') === 'lamp' ? '#8a7a70' : '#fff', { map: reel(i + 1) }), 0, 1.6, .36, { to: g });
  add(new THREE.CylinderGeometry(.47, .47, .7, 20, 1, false, -Math.PI / 2, Math.PI), flat(T.brass), 0, 2.35, 0, { to: g, rx: -Math.PI / 2, ink: .025 });
}
{
  const y = 3.4, z = -3.3;
  add(new THREE.CylinderGeometry(.02, .02, 4, 6), dark, 0, y + 2, z);
  add(lathe([[.12, .5], [.2, .42], [.62, .1], [.98, -.1], [1, -.16]]), toon(T.shade3d, { side: THREE.DoubleSide }), 0, y, z, { ink: .025 });
  add(new THREE.TorusGeometry(1, .035, 8, 48), flat(T.brass), 0, y - .16, z, { rx: Math.PI / 2 });
  add(new THREE.CircleGeometry(.93, 40), flat(T.glow), 0, y - .14, z, { rx: Math.PI / 2 });
  if (T.cone) for (const [r, a] of [[1.9, .1], [1.45, .1]]) { const m = add(new THREE.CylinderGeometry(.9, r, y, 48, 1, true), flat('#ffce86', { transparent: true, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide }), 0, y / 2 - .1, z); m.renderOrder = -20; }
}

// ---------- the table ----------
const felt = picture(2048, 2048, (c, w) => {
  c.fillStyle = T.felt; c.fillRect(0, 0, w, w); c.strokeStyle = '#d9a441'; for (const [r, l] of [[790, 9], [766, 4]]) { c.lineWidth = l; c.beginPath(); c.arc(1024, 1024, r, 0, 7); c.stroke(); }
});
{
  const { rx, rz, z } = TABLE;
  add(new THREE.CircleGeometry(1, 96), toon('#ffffff', { map: felt }), 0, 0, z, { rx: -Math.PI / 2, catch: true }).scale.set(rx, rz, 1);
  const rail = add(new THREE.TorusGeometry(1, .07, 14, 120), toon(T.rail), 0, .03, z, { rx: -Math.PI / 2, cast: true, catch: true }); rail.scale.set(rx + .1, rz + .1, 1.9);
  if (T.ink) rail.add(new THREE.Mesh(new THREE.TorusGeometry(1, .07 + .009 * T.ink, 10, 120), flat(T.inkCol, { side: THREE.BackSide })));
  add(new THREE.TorusGeometry(1, .012, 8, 120), brass, 0, .035, z, { rx: -Math.PI / 2 }).scale.set(rx - .06, rz - .06, 2);
  add(new THREE.CylinderGeometry(1, .9, 1.4, 60, 1, true), wood, 0, -.75, z).scale.set(rx + .05, 1, rz + .05);
}

// ---------- cards and chips ----------
const plate = (c, w, h) => { const n = Math.max(4, 7 * T.ink), r = (x, y, a, b, k) => { c.beginPath(); c.roundRect(x, y, a, b, k); c.fill(); }; c.fillStyle = T.ink ? T.inkCol : T.cardEdge; r(0, 0, w, h, 26); c.fillStyle = T.card; T.ink ? r(n, n, w - 2 * n, h - 2 * n, 20) : r(5, 3, w - 9, h - 12, 24); };
const cardFace = (r, s) => picture(256, 358, (c, w, h) => { plate(c, w, h); c.fillStyle = '♥♦'.includes(s) ? (T.finish ? '#d92f48' : T.red) : T.black; c.textAlign = 'center'; c.font = "700 150px 'Barlow Semi Condensed', 'Arial Narrow', sans-serif"; c.fillText(r, w / 2, 160); c.font = '140px Georgia'; c.fillText(s, w / 2, 310); });
const cardBack = picture(256, 358, (c, w, h) => { plate(c, w, h); c.fillStyle = T.finish ? '#b93a52' : '#9c2743'; c.beginPath(); c.roundRect(24, 24, w - 48, h - 48, 12); c.fill(); c.clip(); c.strokeStyle = T.finish ? '#f08a80' : '#e2716f'; c.lineWidth = 7; for (let i = -h; i < w + h; i += 36) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.moveTo(i, 0); c.lineTo(i - h, h); c.stroke(); } });
function card(map, x, z, turn, w, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 1.4), T.finish ? flat('#ffffff', { map, transparent: true, alphaTest: .5, side: THREE.DoubleSide }) : toon('#ffffff', { map, transparent: true, alphaTest: .5, side: THREE.DoubleSide }));
  m.position.set(x, o.y ?? .012, z); m.rotation.set(-Math.PI / 2 + (o.up || 0), 0, turn, 'YXZ'); m.castShadow = true; m.renderOrder = o.order || 1; scene.add(m); return m;
}
const CHIP = { r: .125, h: .044 }, lines = T.ink ? T.inkCol : null;
const edge = (a, b) => picture(512, 64, (c, w, h) => { c.fillStyle = a; c.fillRect(0, 0, w, h); c.fillStyle = b; for (let i = 0; i < 6; i++) c.fillRect(i * w / 6, 0, w / 13, h); c.fillStyle = lines || W0(a); c.fillRect(0, h - 11, w, 11); });
const W0 = a => People.mix(a, '#1c1030', .45);
const face = (a, b) => picture(256, 256, c => { const disc = (r, k) => { c.fillStyle = k; c.beginPath(); c.arc(128, 128, r, 0, 7); c.fill(); }; disc(128, lines || a); disc(118, a); c.fillStyle = b; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(128, 128); c.arc(128, 128, 118, i * 1.0472, i * 1.0472 + .42); c.fill(); } disc(80, a); c.strokeStyle = b; c.lineWidth = 8; c.beginPath(); c.arc(128, 128, 64, 0, 7); c.stroke(); });
const chipGeo = new THREE.CylinderGeometry(CHIP.r, CHIP.r, CHIP.h, 32);
const kinds = [[T.red, '#fff3df'], ['#1c1a33', '#ffc857'], ['#2c7fb8', '#fff3df']].map(([a, b]) => { const t = toon('#fff', { map: face(a, b) }); return [toon('#fff', { map: edge(a, b) }), t, t]; });
const jitter = i => Math.sin(i * 12.9898) * .011;
function stack(kind, n, x, z) { for (let i = 0; i < n; i++) { const m = add(chipGeo, kinds[kind], x + jitter(i + x * 7), CHIP.h * (i + .5), z + jitter(i * 3 + z), { ry: (x * 37 + i * 1.7) % 6, cast: true, catch: true, ink: .008 }); m.renderOrder = 2; } }
stack(0, 5, .16, -1.12); stack(1, 3, .4, -1.08);        // Dominic
stack(2, 6, -1.2, -.72); stack(0, 4, -.98, -.52);                           // Renata
stack(0, 3, 1.0, -.5); stack(2, 5, 1.22, -.7);                             // Terry
stack(0, 3, -.98, 1.12); stack(2, 2, -.72, 1.24);                             // you, the cleaner
[[0, -.16, 0], [2, .1, .09], [1, .02, -.14], [0, .3, -.03], [2, -.34, .1]].forEach(([k, x, z], i) => stack(k, i % 2 ? 1 : 2, x, -.55 + z));
for (const [x, z, t] of [[-.32, -1.2, .14], [-.1, -1.18, -.1], [-.7, -.84, .4], [-.54, -.74, .2], [.54, -.74, -.2], [.72, -.84, -.4]]) card(cardBack, x, z, t, .3).position.y += x * .004 + .006;

// ---------- the people ----------
const S = 190, SW = S * 6.6, SH = S * 6.2, CY = S * 2.05, toCam = new THREE.Vector3();
function sheet(paint) { const c = document.createElement('canvas'); c.width = SW; c.height = SH; paint(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flat('#ffffff', { map: t, transparent: true, alphaTest: .02, depthWrite: false })); }
function sit(seat, n) {
  const { who, x, z, half, up, pose } = seat, light = { ...T.people, style: { ...T.people.style } }, y0 = .04 + 2.65 * half + up;
  const at = new THREE.Vector3(x, y0, z), dist = camera.position.distanceTo(at), px = 2 * Math.tan(VIEW.fov * Math.PI / 360) * dist / (innerHeight * DPR); // room units per screen pixel here
  if (light.style.dotted) { light.style.dot = light.style.dotted(PITCH * px * S / half); light.style.dots = new Map(); }
  const body = sheet(c => People.person(c, who, SW / 2, CY, S, { ...pose, st: light.style }, light, 0)), arms = sheet(c => People.arms(c, who, SW / 2, CY, S, pose, light));
  body.scale.set(6.6 * half, 6.2 * half, 1); body.position.copy(at); body.renderOrder = -10 + n * 3; body.material.depthTest = true; scene.add(body);
  if (n) for (const d of [-1, 1]) { const m = add(new THREE.CircleGeometry(.5, 40), flat(T.under), x + .56 * d, .008, z + .16, { rx: -Math.PI / 2 }); m.scale.set(1.15, .34, 1); m.renderOrder = body.renderOrder - 1; }
  // the arms sheet slides along the line of sight, so it still lines up with the body
  const k = 1 - .62 / dist; arms.position.copy(toCam.subVectors(at, camera.position).multiplyScalar(k).add(camera.position)); arms.scale.copy(body.scale).multiplyScalar(k); arms.renderOrder = body.renderOrder + 1; scene.add(arms);
}

let done = false; const ready = () => done;
(document.fonts?.load("700 40px 'Barlow Semi Condensed'") || Promise.resolve()).catch(() => {}).finally(() => {
  SEATS.forEach(sit);
  [['K', '♠'], ['9', '♥'], ['4', '♣'], ['J', '♦']].forEach(([r, s], i) => card(cardFace(r, s), -.66 + i * .44, -.02, (i % 2 ? -1 : 1) * .02, .39));
  card(cardFace('A', '♥'), -.17, 1.12, .1, .5, { up: .42, y: .15, order: 3 }); card(cardFace('9', '♣'), .2, 1.15, -.08, .5, { up: .42, y: .17, order: 4 });
  draw(); done = true;
});

// ---------- drawing, with an optional last pass over the whole picture ----------
function draw() {
  if (!T.post) return renderer.render(scene, camera);
  const w = innerWidth * DPR, h = innerHeight * DPR, rt = new THREE.WebGLRenderTarget(w, h, { samples: 4, type: THREE.HalfFloatType });
  renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, uniforms: { t: { value: rt.texture }, size: { value: new THREE.Vector2(w, h) }, dpr: { value: DPR } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D t; uniform vec2 size; uniform float dpr;
      float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ return noise(p) * .55 + noise(p * 2.1 + 3.) * .3 + noise(p * 4.3 + 9.) * .15; }
      vec3 tex(vec2 px){ return pow(clamp(texture2D(t, px / size).rgb, 0., 1.), vec3(1. / 2.2)); }
      vec3 post(vec2 px){ ${T.post} }
      void main(){ gl_FragColor = vec4(clamp(post(gl_FragCoord.xy), 0., 1.), 1.); }` }));
  const s2 = new THREE.Scene(); s2.add(quad); renderer.render(s2, camera);
}
window.artStyles = { get ready() { return done; }, draw };
