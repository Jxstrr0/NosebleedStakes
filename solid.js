// People as solid shapes, built in code from the same measurements as their drawings (CAST in people.js), so nothing is
// downloaded. A person is one mesh with a few bones, plus the same mesh again for the ink around it: two things to draw.
// The face is a small live drawing wrapped around the front of the head. The clothes are the drawing's, wrapped once.
import * as THREE from './vendor/three-0.180.0/three.module.min.js';
import { LAMP } from './paint.js';
import { HAIR, RESTS } from './solid-looks.js';
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), V = (x, y, z) => new THREE.Vector3(x, y, z), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const T = LAMP.solid;
const FLAT = { ...LAMP, key: '#ffffff', shade: '#ffffff', style: { ...LAMP.style, deep: .0001, rim: 0, mid: false } }; // the same drawing with no shadows, because the shape makes its own
const at = (list, y) => { for (let i = 1; i < list.length; i++) if (y <= list[i][0]) { const [a, u] = list[i - 1], [b, v] = list[i]; return lerp(u, v, clamp((y - a) / (b - a), 0, 1)); } return list.at(-1)[1]; };
const UP = 1.95, LOW = 1.75, NECK = 1.25, SHRINK = .9; // upper arm, forearm, where the head turns, and how big the head is beside the body
export const TABLE_AT = 4.02;                      // how far below the middle of the face the table is

// ---------- shapes ----------
// Pulls a ring along a path. fn(t, a) gives [x, y, z, u, v]: t from start to end, a around. y goes down, like the drawings.
function loft(rows, cols, fn) {
  const p = [], uv = [], f = [], w = cols + 1; for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const [x, y, z, u = 0, v = 0] = fn(i / rows, j / cols * Math.PI * 2 - Math.PI); p.push(x, -y, z); uv.push(u, v); }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * w + j; f.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(f); g.computeVertexNormals();
  const n = g.attributes.normal; for (let i = 0; i <= rows; i++) { const a = i * w, b = a + cols, s = V().fromBufferAttribute(n, a).add(V().fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, s.x, s.y, s.z); n.setXYZ(b, s.x, s.y, s.z); } return g; // no seam
}
// A rounded, tapering tube through points [x, y, z], y down. flat squashes it along `out`, the way out from the head.
function tube(points, width, flat = 1, out = null, rows = 14, cols = 10) {
  const c = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => V(x, -y, z))), P = [], T = []; for (let i = 0; i <= rows; i++) { P.push(c.getPoint(i / rows)); T.push(c.getTangent(i / rows)); }
  return loft(rows, cols, (t, a) => { const i = Math.round(t * rows), p = P[i], n = (out ? out(p) : V(0, 1, .01)).clone(); n.addScaledVector(T[i], -n.dot(T[i])).normalize(); const s = V().crossVectors(T[i], n), w = width(t); const q = p.clone().addScaledVector(s, -Math.sin(a) * w).addScaledVector(n, Math.cos(a) * w * flat); return [q.x, -q.y, q.z]; });
}
const dome = t => Math.sqrt(Math.max(0, 1 - (1 - clamp(t, 0, 1)) ** 2));

// ---------- heads ----------
const FRONT = [[-1.24, 0], [-1.2, .32], [-1.08, .58], [-.88, .74], [-.5, .83], [-.1, .8], [.3, .83], [.7, .86], [1.0, .82], [1.2, .72], [1.5, .3]], BACK = [[-1.24, 0], [-1.2, .34], [-1.08, .66], [-.7, .95], [-.2, 1.02], [.3, .84], [.7, .42], [1.1, .12], [1.5, 0]];
function skullOf(k) {
  const L = k.len, W = [[-1.24, 0], [-1.2, .32], [-1.08, .58], [-.88, .77], [-.55, .87], [-.1, .89], [.3, .86], [.74, k.jaw], [L - .1, k.chin], [L, 0]];
  return (y, a, big = 1, more = 0) => { const c = Math.cos(a), w = at(W, y) * big + more, deep = (c > 0 ? at(FRONT, y) * (y > L - .12 ? clamp((L - y) / .12, .35, 1) : 1) : at(BACK, y)) * big + more; return [Math.sin(a) * w, y, Math.sign(c) * Math.abs(c) ** (c > 0 ? .82 : 1) * deep]; };
}

const built = {}, FS = 140; // FS: dots of face drawing for each half head
export function solidPeople() {
  // Four tones that melt into each other, and a cool edge on both sides from the lit glass. The numbers are `solid` in paint.js.
  const SKIN = '\n#include <skinbase_vertex>\nvec3 objectNormal = normal;\n#include <skinnormal_vertex>\nvec3 transformed = position;\n#include <skinning_vertex>\n';
  const paintOf = u => new THREE.ShaderMaterial({ transparent: true, uniforms: u, vertexShader: `attribute vec3 info; attribute vec3 tint; varying vec3 n, c, what; varying vec2 st;\n#include <common>\n#include <skinning_pars_vertex>\nvoid main(){ ${SKIN} st = uv; c = tint; what = info; n = mat3(modelMatrix) * objectNormal; gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.); }`,
    fragmentShader: `uniform sampler2D face, wear; uniform float k, o; varying vec3 n, c, what; varying vec2 st;
      void main(){ vec3 b = what.x > 1.5 ? texture2D(wear, st).rgb : what.x > .5 ? texture2D(face, st).rgb : c; vec3 m = normalize(n); float d = dot(m, normalize(vec3(${T.from}))) - what.z;
      float w = fwidth(d) * .75 + ${T.soft}; vec3 t = mix(mix(mix(vec3(${T.tones[0]}), vec3(${T.tones[1]}), smoothstep(-.5 - w, -.5 + w, d)), vec3(${T.tones[2]}), smoothstep(-w, w, d)), vec3(${T.tones[3]}), smoothstep(.45 - w, .45 + w, d));
      t += vec3(${T.edge}) * smoothstep(.55, 1., abs(m.x) * (1. - max(0., m.z))); gl_FragColor = vec4(b * t * k, o);\n#include <colorspace_fragment>\n}` });
  const inkOf = u => new THREE.ShaderMaterial({ transparent: true, side: THREE.BackSide, uniforms: u, vertexShader: `attribute vec3 info;\n#include <common>\n#include <skinning_pars_vertex>\nvoid main(){ ${SKIN} gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed + normalize(objectNormal) * info.y * ${T.ink}, 1.); }`, fragmentShader: 'uniform float o; void main(){ gl_FragColor = vec4(.004, .010, .010, o); }' });
  const picture = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; };
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return { t: picture(c), pen: c.getContext('2d', { willReadFrequently: true }) }; }

  // Building somebody takes a moment, so it's done once. Their table self and their portrait share the shape.
  function build(who) {
    const k = People.CAST[who], h = HAIR[who] || HAIR.dealer, sw = People.shoulders(who, k), skull = skullOf(k), [cloth, cuff] = k.sleeve || People.SLEEVE[who] || h.sleeve, big = k.hand || 1;
    // ---- one mesh, put together from parts. Every point knows its colour, its ink and which bones it follows
    const P = [], N = [], UV = [], INFO = [], TINT = [], BI = [], BW = [], F = [], col = new THREE.Color();
    const HEAD = 1, ARM = d => d < 0 ? 2 : 9, UPPER = 0, FORE = 1, HAND = 2, FINGER = 3; // bones: body, head, then seven for each arm
    function part(geo, colour, bone, o = {}) { // bone: a number, or a function of the point (y down) giving [bone, bone, share of the second]
      if (o.move) geo.applyMatrix4(o.move); const own = o.paint; const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv, base = P.length / 3; if (!own) col.set(colour);
      for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); UV.push(uv?.getX(i) ?? 0, uv?.getY(i) ?? 0); INFO.push(o.kind || 0, o.ink ?? .026, o.skin ? .12 : o.edge ?? .5); if (own) col.set(own[i]); TINT.push(col.r, col.g, col.b);
        const b = typeof bone === 'number' ? [bone, 0, 0] : bone(p.getX(i), -p.getY(i), p.getZ(i)); BI.push(b[0], b[1], 0, 0); BW.push(1 - b[2], b[2], 0, 0); }
      const ix = geo.index; for (let i = 0; i < ix.count; i++) F.push(ix.getX(i) + base); geo.dispose();
    }
    const place = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(V(x, -y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1));
    // The head is made full size, then shrunk around the neck.
    const small = new THREE.Matrix4().makeTranslation(0, -NECK, 0).multiply(new THREE.Matrix4().makeScale(SHRINK, SHRINK, SHRINK)).multiply(new THREE.Matrix4().makeTranslation(0, NECK, 0));
    const onHead = (geo, colour, o = {}) => { if (typeof colour === 'function') { const p = geo.attributes.position; o = { ...o, paint: Array.from({ length: p.count }, (_, i) => colour(p.getX(i), -p.getY(i), p.getZ(i))) }; } part(geo, colour, HEAD, { ...o, move: small.clone().multiply(o.move || new THREE.Matrix4()) }); };
    const skin = { skin: true };

    // ---- face
    onHead(loft(26, 40, (t, a) => { const y = lerp(-1.24, k.len, .5 - Math.cos(t * Math.PI) / 2), p = skull(y, a); return [...p, Math.abs(a) > 1.75 ? .005 : .5 + p[0] * FS / 320, 1 - (y * FS + 185) / 384]; }), k.skin, { kind: 1, skin: true });
    onHead(loft(10, 14, (t, a) => { const y = lerp(-.12, .47, t), tip = t > .82 ? Math.sqrt(Math.max(0, 1 - ((t - .82) / .18) ** 2)) : 1, w = lerp(.055, .165 * k.noseW, t ** 1.8) * tip * (t ? 1 : 0); return [Math.sin(a) * w, y, .77 + Math.max(-.1, Math.cos(a)) * lerp(0, .27, t ** 1.2) * tip]; }), k.skin, { ink: .011, skin: true });
    if (!h.ears) for (const d of [-1, 1]) onHead(new THREE.SphereGeometry(1, 14, 10).scale(.09, .24, .16), k.skin, { skin: true, ink: .02, move: place(.91 * d, .06, -.08, 0, -.35 * d) });
    // ---- hair: a cap over the skull down to the hairline, then locks laid on it like brush strokes
    const H = { colour: k.hair, top: -1.42, line: -.8, side: -.15, back: .3, puff: 1.08, open: .95, ...h };
    const limit = a => { const b = Math.abs(a); return b < H.open ? H.line : b < H.open + .25 ? lerp(H.line, H.side, smooth((b - H.open) / .25)) : lerp(H.side, H.back, smooth((b - H.open - .25) / 1.1)); };
    const shell = (y, a, more = .03) => { const e = dome((y - H.top) / .95), p = skull(clamp(y, -.45, .45), a, H.puff, more); return [p[0] * e, y, p[2] * e]; };
    if (!H.bald) onHead(loft(18, 48, (t, a) => { const u = 1 - Math.cos(Math.min(1, t * 1.05) * Math.PI / 2), y = lerp(H.top, Math.max(H.top + .02, limit(a)), u), p = shell(y, a), roll = t > .94 ? .9 : 1; return [p[0] * roll, y, p[2] * roll]; }), H.colour, { edge: .42 });
    for (const [from, to, w, o = {}] of H.locks || []) { // from, to: [how far around, how far down]. w: how wide
      const mids = o.by ? [from, o.by, to] : [from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2], to], end = o.end ?? .12, n = 7, path = Array.from({ length: n }, (_, i) => { const t = i / (n - 1), u = 1 - t, [a, y] = [0, 1].map(j => u * u * mids[0][j] + 2 * u * t * (o.by ? mids[1][j] * 1.0 : mids[1][j]) + t * t * mids[2][j]); const p = shell(Math.max(y, H.top + .03), a, .03 + (o.lift ?? .05) * Math.sin(Math.min(1, t * 1.15) * Math.PI * .85) - (o.start ? .07 * (1 - smooth(t * 4)) : 0) + (o.out || 0) * t * t); return p; });
      onHead(tube(path, t => w * Math.min(o.start ? lerp(o.start, 1, smooth(t * 2.6)) : dome(t * 5 + .1), lerp(1, end, smooth((t - .35) / .65))), o.thick ?? .5, p => V(p.x, p.y * .4 + .35, p.z).normalize()), o.colour || H.colour, { edge: o.edge ?? .42, ink: o.ink ?? .02 }); }
    for (const extra of H.extras || []) extra({ onHead, part, loft, tube, place, V, skull, shell, k, THREE });
    const frames = k.glasses || (k.shades && '#ffcf5a'); if (frames) { const tone = People.mix(frames, '#3a2014', .3); for (const d of [-1, 1]) { onHead(new THREE.TorusGeometry(.24, .022, 6, 28).scale(1, .82, 1), tone, { ink: 0, move: place(.37 * d, -.08, .93, 0, .22 * d) }); onHead(new THREE.CylinderGeometry(.018, .018, .85, 6), tone, { ink: 0, move: place(.75 * d, -.12, .48, Math.PI / 2, 0, -.3 * d) }); } onHead(new THREE.CylinderGeometry(.018, .018, .2, 6), tone, { ink: 0, move: place(0, -.1, .97, 0, 0, Math.PI / 2) }); }
    if (k.earrings) for (const d of [-1, 1]) onHead(new THREE.SphereGeometry(.06, 10, 8), '#ffcf5a', { ink: .012, move: place(.95 * d, .5, .02) });

    // ---- neck and body
    const n = k.neck, both = (x, y) => [0, HEAD, 1 - smooth((y - .9) / .8)];
    part(loft(8, 24, (t, a) => { const y = lerp(.6, 2.0, t), w = n * lerp(.88, 1.2, t * t); return [Math.sin(a) * w, y, Math.cos(a) * w * .95 - .1 - (1 - t) * .04]; }), h.neck || k.skin, both, { skin: !h.neck, edge: h.neck ? .5 : .3 });
    const wear = canvas(560, 440), S = 100; { const c = wear.pen, clear = (x, y, w, hh) => c.fillRect(x, y, w, hh); c.fillStyle = cloth; clear(0, 0, 560, 440); People.person(c, who, 280, -130, S, { ...People.REST, pitch: 0 }, FLAT, 0);
      c.fillStyle = cloth; const wide = (n + (h.wide || .62)) * S, top = (n + .46) * S; clear(0, 0, 280 - wide, 440); clear(280 + wide, 0, 280, 440); clear(0, 0, 280 - top, 78); clear(280 + top, 0, 280, 78); c.globalAlpha = 1; }
    const WIDE = [[1.42, n], [1.58, n + .3], [1.78, sw * .66], [1.95, sw * .85], [2.2, sw * .93], [2.6, sw * .9], [3.2, sw * .8], [4.2, sw * .74], [6.4, sw * .84]], DEEP = [[1.42, n * .8], [1.7, .56], [2.1, .72], [2.8, .84], [3.8, .82], [6.4, .86]];
    part(loft(26, 44, (t, a) => { const y = lerp(1.42, 6.4, t ** 1.3), c = Math.cos(a), s = Math.sin(a), x = Math.sign(s) * Math.abs(s) ** .85 * at(WIDE, y); return [x, y, c * at(DEEP, y) - .12, .5 + (c > 0 ? x : Math.sign(s) * Math.max(Math.abs(x), n + (h.wide || .62) + .06)) * S / 560, 1 - (clamp(y + .2 * (1 - smooth((y - 1.5) / .9)) * smooth((Math.abs(x) - n) / .3), 1.45, 4.2) * S - 130) / 440]; }), cloth, 0, { kind: 2 });

    // ---- arms, made hanging straight down. A sleeve is one tube, so the elbow bends and the shoulder has no joint
    const SX = sw * .82, SY = 2.2, joints = [], finger = [];
    for (const d of [-1, 1]) {
      const b = ARM(d), E = SY + UP, W = E + LOW, x = SX * d, R = [[-.26, 0], [-.2, .17], [-.08, .28], [.15, .37], [.45, .36], [UP * .6, .31], [UP - .15, .285], [UP + .1, .285], [UP + .5, .27], [UP + LOW - .22, .205], [UP + LOW - .08, .2]];
      joints.push([x, SY], [x, E], [x, W]);
      part(loft(30, 16, (t, a) => { const y = t < .2 ? lerp(-.26, .15, t / .2) : lerp(.15, UP + LOW - .08, (t - .2) / .8), r = at(R, y) * (h.slim || 1); return [x + Math.sin(a) * r, SY + y, Math.cos(a) * r - .06]; }), cloth, (px, y) => y < SY + .5 ? [0, b + UPPER, smooth((y - SY + .26) / .75)] : [b + UPPER, b + FORE, smooth((y - E + .28) / .56)]);
      part(new THREE.CylinderGeometry(.212, .222, .15, 18), cuff, b + FORE, { ink: .018, move: place(x, W - .1, -.06) });
      // The hand points down from the wrist, its back to the front (+z). Four fingers and a thumb, long enough to be hands
      const s = big * (h.hand || 1), knuckle = i => x + (i - 1.5) * .118 * s * -d; // 0 is the first finger, on the thumb's side
      part(loft(10, 18, (t, a) => { const y = lerp(-.06, .5, t) * s, w = at([[0, .14], [.25, .19], [.65, .25], [.9, .24], [1, .12]], t) * s, dp = at([[0, .11], [.4, .1], [.85, .085], [1, .04]], t) * s; return [x + Math.sin(a) * w, W + y, Math.cos(a) * dp - .06]; }), k.skin, b + HAND, { skin: true, ink: .018 });
      [.36, .42, .39, .3].forEach((len, i) => { const fx = knuckle(i), L = len * s, r = [.062, .065, .061, .053][i] * s, y0 = W + (.43 - Math.abs(i - 1.2) * .025) * s; finger.push([fx, y0]);
        part(tube([[fx, y0 - .06, -.05], [fx, y0 + L * .4, -.02], [fx, y0 + L * .75, -.07], [fx, y0 + L, -.16]], t => r * lerp(1, .8, t) * Math.min(1, dome((1 - t) * 6 + .02)), .92, () => V(0, 0, 1), 10, 9), k.skin, b + FINGER + i, { skin: true, ink: .015 }); });
      part(tube([[x - .1 * d * s, W + .08 * s, -.08], [x - .24 * d * s, W + .22 * s, -.1], [x - .28 * d * s, W + .4 * s, -.12], [x - .25 * d * s, W + .55 * s, -.15]], t => .068 * s * lerp(1.1, .8, t) * Math.min(1, dome((1 - t) * 6 + .02)), .9, () => V(0, 0, 1), 10, 9), k.skin, b + HAND, { skin: true, ink: .015 });
    }

    // ---- put together
    const g = new THREE.BufferGeometry(); for (const [name, list, size] of [['position', P, 3], ['normal', N, 3], ['uv', UV, 2], ['info', INFO, 3], ['tint', TINT, 3], ['skinWeight', BW, 4]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(BI, 4)); g.setIndex(F);
    return { g, wear: wear.pen.canvas, joints, finger, SX, SY, paint: h.paint, triangles: F.length / 3 };
  }
  const cloths = {};
  return function solid(who) {
    const { g, wear, joints, finger, SX, SY, paint, triangles } = built[who] ??= build(who), HEAD = 1, ARM = d => d < 0 ? 2 : 9, UPPER = 0, FORE = 1, HAND = 2, FINGER = 3, face = canvas(320, 384), cloth = cloths[who] ??= picture(wear);
   
    const u = { face: { value: face.t }, wear: { value: cloth }, k: { value: 1 }, o: { value: 1 } }, all = new THREE.Group(), bones = Array.from({ length: 16 }, () => new THREE.Bone()), mesh = new THREE.SkinnedMesh(g, paintOf(u)), ink = new THREE.SkinnedMesh(g, inkOf(u));
    bones[HEAD].position.set(0, -NECK, 0); [-1, 1].forEach((d, i) => { const b = ARM(d); for (let j = 0; j < 3; j++) bones[b + j].position.set(joints[i * 3 + j][0], -joints[i * 3 + j][1], -.06); for (let j = 0; j < 4; j++) bones[b + FINGER + j].position.set(finger[i * 4 + j][0], -finger[i * 4 + j][1], -.06); });
    const start = bones.map(b => b.position.clone()); all.add(...bones, mesh, ink); all.updateMatrixWorld(true); const skeleton = new THREE.Skeleton(bones); mesh.bind(skeleton); ink.bind(skeleton); mesh.frustumCulled = ink.frustumCulled = false;

    // ---- moving
    const hip = V(0, -5.6, 0), q = new THREE.Quaternion(), down = V(0, -1, 0), tilt = p => p.sub(hip).applyQuaternion(q).add(hip); let rest = RESTS.flat, hands = null, drum = null, far = 1.05, headQ = new THREE.Quaternion();
    const basis = (dir, back) => { const y = dir.clone().negate(), z = back.clone().addScaledVector(dir, -back.dot(dir)).normalize(), x = V().crossVectors(y, z); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); }; // points a limb along dir, the back of it toward `back`
    function settle(breath = 0) {
      const forward = Math.max(0, ...[0, 1].map(i => hands?.[i]?.[1] || 0)); q.setFromEuler(new THREE.Euler(forward * .07 + (rest.lean || 0), 0, rest.tip || 0));
      bones[0].position.copy(tilt(start[0].clone())); bones[0].quaternion.copy(q); bones[0].position.y += breath; bones[HEAD].position.copy(tilt(start[HEAD].clone())); bones[HEAD].position.y += breath; bones[HEAD].quaternion.copy(headQ);
      [-1, 1].forEach((d, i) => {
        const r = rest[i ? 'right' : 'left'], [o, f] = hands?.[i] || [0, 0], b = ARM(d), away = clamp((Math.abs(o) + Math.abs(f)) * 1.6, 0, 1); // the further it goes, the flatter the hand
        const A = tilt(V(SX * d, -SY + breath, -.06)), T = V(r.at[0] + o * d, -(TABLE_AT - lerp(r.up ?? .2, .22, away) - Math.max(0, -f) * .5), r.at[1] + Math.max(-.2, f) * far);
        const v = V().subVectors(T, A), L = Math.min(v.length(), UP + LOW - .03), dir = v.normalize(); T.copy(A).addScaledVector(dir, L); const along = (UP * UP - LOW * LOW + L * L) / (2 * L), off = Math.sqrt(Math.max(0, UP * UP - along * along)), pole = V((r.elbow ?? .5) * d, -.62, -.5); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
        const E = A.clone().addScaledVector(dir, along).addScaledVector(pole, off), fore = V().subVectors(T, E).normalize(), upper = V().subVectors(E, A).normalize();
        bones[b].position.copy(A); bones[b].quaternion.copy(basis(upper, V(0, .3, 1))); bones[b + 1].position.copy(E); bones[b + 1].quaternion.copy(basis(fore, V(0, 1, .2)));
        // the hand: flat on the rail, turned the way this pose turns it
        const turn = lerp(r.turn ?? 0, Math.atan2(fore.x, fore.z) * .6, away), dip = lerp(r.dip ?? .12, .1, away), point = V(Math.sin(turn), -dip, Math.cos(turn)).normalize(), back = V(Math.cos(turn) * Math.sin((r.roll || 0) * (1 - away)) * d, Math.cos((r.roll || 0) * (1 - away)), 0), hq = basis(point, back); bones[b + 2].position.copy(T); bones[b + 2].quaternion.copy(hq);
        for (let j = 0; j < 4; j++) { const s = start[b + 3 + j].clone().sub(start[b + 2]).applyQuaternion(hq).add(T), raise = drum?.[i] ? Math.max(0, Math.sin(drum[i] + j * .9)) * .45 : 0, curl = lerp(r.curl ?? .15, .12, away) * (1 + j * .12) - raise; bones[b + 3 + j].position.copy(s); bones[b + 3 + j].quaternion.copy(hq).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(curl, 0, (j - 1.5) * (r.spread ?? .06) * -d))); }
      });
    }
    settle();
    return { all, who, triangles, draw(pose) { People.features(face.pen, who, 160, 185, FS, pose, LAMP, paint); face.t.needsUpdate = true; },
      set far(x) { far = x; }, set rest(name) { rest = RESTS[name]; this.resting = name; }, pose(h2, d2) { hands = h2 || null; drum = d2 || null; }, settle,
      turn(P, yaw) { headQ.setFromEuler(new THREE.Euler(P.pitch * .8 - .22, yaw, -P.roll, 'YXZ')); }, light(x, fade = 1) { u.k.value = x; u.o.value = fade; }, order(i) { mesh.renderOrder = i; ink.renderOrder = i + 1; } };
  };
}

// A portrait, for cards and the notebook: the same person as at the table, painted onto an ordinary canvas with the middle
// of their face at cx, cy and s dots to a half head. Every portrait shares one small renderer, and looks a little to one side.
let studio = null;
export function paintPerson(pen, who, cx, cy, s, pose, { turn = -.22, light = 1.12 } = {}) {
  s *= 1.08; const w = pen.canvas.width, h = pen.canvas.height; studio ??= { gl: new THREE.WebGLRenderer({ antialias: true, alpha: true }), scene: new THREE.Scene(), solid: solidPeople(), cast: {} };
  const { gl, scene, solid, cast } = studio, m = cast[who] ??= solid(who), cam = new THREE.OrthographicCamera(-cx / s, (w - cx) / s, cy / s, (cy - h) / s, .1, 40); cam.position.set(0, 1.2, 14); cam.rotation.x = -.06; cam.position.y = 14 * Math.tan(.06);
  gl.setSize(w, h, false); m.rest = 'down'; m.draw(pose); m.all.rotation.y = turn; m.turn(pose, pose.yaw - turn * .6); m.settle(); m.light(light); scene.add(m.all); gl.render(scene, cam); pen.save(); pen.setTransform(1, 0, 0, 1, 0, 0); pen.drawImage(gl.domElement, 0, 0); pen.restore(); scene.remove(m.all);
}
