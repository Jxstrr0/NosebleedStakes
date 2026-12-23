// People, drawn live. Every face is a set of points in 3D (x right, y down, z toward you,
// 1 = half a head wide), so a head can turn and act, then filled flat with one hard shadow, like a grown-up cartoon.
// `light.style` sets the ink, the shadows and where the light comes from. The game uses LAMP in paint.js.
(function (root) {
'use strict';
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------- small colour helpers ----------
function hex(c) { return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); }
function mix(a, b, t) { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join(''); }
function mul(a, b) { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v * B[i] / 255).toString(16).padStart(2, '0')).join(''); }

// ---------- the pen ----------
class Pen {
  constructor(ctx, cx, cy, scale, pose) {
    this.c = ctx; this.st = pose.st || STYLE; this.k6 = this.st.tension || 6; this.cx = cx; this.cy = cy; this.s = scale;
    this.set(pose.yaw || 0, pose.pitch || 0, pose.roll || 0);
  }
  set(yaw, pitch, roll) { this.sy = Math.sin(yaw); this.cyw = Math.cos(yaw); this.sp = Math.sin(pitch); this.cp = Math.cos(pitch); this.sr = Math.sin(roll); this.cr = Math.cos(roll); }
  p(x, y, z = 0) {
    if (this.warp) [x, y] = this.warp(x, y);
    const X = x * this.cyw + z * this.sy, Z = z * this.cyw - x * this.sy;
    const Y = y * this.cp + Z * this.sp, f = 1 + Z * .04;
    const a = X * f, b = Y * f + 1.1;                       // heads roll around the neck
    return [this.cx + (a * this.cr - (b) * this.sr) * this.s, this.cy + (a * this.sr + b * this.cr - 1.1) * this.s];
  }
  // smooth line through points; repeat a point to make a corner
  trace(pts, closed) {
    const q = pts.map(k => this.p(k[0], k[1], k[2])), n = q.length, c = this.c;
    const at = i => closed ? q[(i + n) % n] : q[clamp(i, 0, n - 1)];
    c.moveTo(q[0][0], q[0][1]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = at(i - 1), b = at(i), d = at(i + 1), e = at(i + 2);
      if (b[0] === d[0] && b[1] === d[1]) continue;             // a corner, not a line
      c.bezierCurveTo(b[0] + (d[0] - a[0]) / this.k6, b[1] + (d[1] - a[1]) / this.k6, d[0] - (e[0] - b[0]) / this.k6, d[1] - (e[1] - b[1]) / this.k6, d[0], d[1]);
    }
    if (closed) c.closePath();
  }
  fill(pts, col) { const c = this.c; c.beginPath(); this.trace(pts, true); c.fillStyle = this.st.dots && this.st.dots.get(col) || col; c.fill(); }
  line(pts, col, w, closed) { if (!w) return; const c = this.c; if (this.st.swell && closed) return this.swell(pts, col, w); c.beginPath(); this.trace(pts, closed); c.strokeStyle = col; c.lineWidth = w * this.s; c.stroke(); }
  // an outline drawn with a brush: thin on the lamp side, fat on the far side and underneath
  swell(pts, col, w) {
    const q = pts.map(k => this.p(k[0], k[1], k[2])), n = q.length, out = []; let area = 0;
    for (let i = 0; i < n; i++) {
      const a = q[(i + n - 1) % n], b = q[i], d = q[(i + 1) % n], e = q[(i + 2) % n], k = this.k6; area += b[0] * d[1] - d[0] * b[1];
      if (b[0] === d[0] && b[1] === d[1]) continue;
      const B = [b[0] + (d[0] - a[0]) / k, b[1] + (d[1] - a[1]) / k], C = [d[0] - (e[0] - b[0]) / k, d[1] - (e[1] - b[1]) / k];
      for (let j = 0; j < 14; j++) { const t = j / 14, u = 1 - t; out.push([0, 1].map(m => u * u * u * b[m] + 3 * u * u * t * B[m] + 3 * u * t * t * C[m] + t * t * t * d[m])); }
    }
    const c = this.c, m = out.length, sg = Math.sign(area) || 1, W = out.map((p, i) => { const a = out[(i + m - 1) % m], b = out[(i + 1) % m], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = sg * (b[1] - a[1]) / L, ny = -sg * (b[0] - a[0]) / L; return .55 + 1.5 * Math.max(0, nx * .75 + ny * .6); });
    c.strokeStyle = col; for (let i = 0; i < m; i++) { let v = 0; for (let j = -4; j < 5; j++) v += W[(i + j + m) % m] / 9; const b = out[(i + 1) % m]; c.lineWidth = v * w * this.s; c.beginPath(); c.moveTo(...out[i]); c.lineTo(...b); c.stroke(); }
  }
  // a shadow shape, with a softer step beside it when the style has three tones
  shade(pts, lit, sh, dx = -.13, dy = 0) { if (this.st.mid) this.fill(pts.map(([x, y, z]) => [x + dx, y + dy, z]), mix(lit, sh, .45)); this.fill(pts, sh); }
  both(pts, col, ink, w) { this.fill(pts, col); if (ink) this.line(pts, ink, w, true); }
  clip(pts, fn) { const c = this.c; c.save(); c.beginPath(); this.trace(pts, true); c.clip(); fn(); c.restore(); }
  // a stroke that swells in the middle and tapers at both ends
  brush(pts, col, w, w0 = .15, w1 = .15) {
    w *= this.st.brush || 1;
    const n = pts.length, up = [], dn = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], t = i / (n - 1);
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
      const k = w / 2 * (t < .5 ? lerp(w0, 1, Math.sin(t * Math.PI)) : lerp(w1, 1, Math.sin(t * Math.PI)));
      up.push([pts[i][0] + nx * k, pts[i][1] + ny * k, pts[i][2]]); dn.unshift([pts[i][0] - nx * k, pts[i][1] - ny * k, pts[i][2]]);
    }
    this.fill([...up, up[n - 1], dn[0], ...dn], col);
  }
}
const STYLE = { ink: 1 };
const flip = pts => pts.map(([x, y, z]) => [-x, y, z]).reverse();
const sym = right => [...right, ...flip(right).filter(([x]) => Math.abs(x) > 1e-6)];

// ---------- the cast ----------
const CAST = {
  drunk: {
    name: 'Terry', skin: '#f2b797', blush: '#e8705f', hair: '#c98f3f', eye: '#5a87a0', lidRest: .3, eyeW: .205, browW: .085, noseW: 1.12, jaw: .8, chin: .4, len: 1.3, neck: .52, lip: '#c96f62',
    hairBack: [[-.98, -.1, -.3], [-1.06, -.7, -.3], [-.7, -1.32, -.2], [0, -1.5, -.1], [.7, -1.34, -.2], [1.06, -.7, -.3], [.98, -.1, -.3], [.7, .2, -.5], [-.7, .2, -.5]],
    hairFront: [[-.95, -.12, .05], [-.95, -.12, .05], [-1.03, -.72, .05], [-.72, -1.32, .1], [-.2, -1.55, .15], [.12, -1.5, .15], [.5, -1.56, .1], [.86, -1.2, .1], [1.05, -.66, .05], [.95, -.12, .05], [.95, -.12, .05], [.84, -.5, .2], [.62, -.84, .35], [.62, -.84, .35], [.3, -.72, .45], [.22, -.98, .45], [.22, -.98, .45], [-.1, -.66, .5], [-.28, -.96, .45], [-.28, -.96, .45], [-.5, -.7, .4], [-.68, -.8, .3], [-.84, -.46, .2]],
    strands: [[[-.3, -1.45, .2], [-.5, -1.15, .3], [-.52, -.85, .35]], [[.15, -1.42, .2], [.05, -1.1, .4], [-.06, -.82, .5]], [[.55, -1.4, .2], [.5, -1.1, .3], [.4, -.86, .42]]],
  },
  bigshot: {
    name: 'Dominic', skin: '#a0633f', blush: '#8c4436', hair: '#1d1a22', eye: '#5b3417', lidRest: .16, eyeW: .2, browW: .1, noseW: 1.22, jaw: .88, chin: .52, len: 1.32, neck: .66, lip: '#7f4436', beard: true,
    hairBack: [[-.94, -.2, -.2], [-.98, -.8, -.2], [-.6, -1.3, -.1], [0, -1.42, 0], [.6, -1.3, -.1], [.98, -.8, -.2], [.94, -.2, -.2], [.6, 0, -.5], [-.6, 0, -.5]],
    hairFront: [[-.93, -.18, .02], [-.93, -.18, .02], [-.98, -.7, .05], [-.76, -1.16, .1], [-.3, -1.4, .15], [.3, -1.42, .15], [.78, -1.18, .1], [.98, -.7, .05], [.93, -.18, .02], [.93, -.18, .02], [.86, -.52, .15], [.76, -.86, .25], [.76, -.86, .25], [.4, -.94, .4], [0, -.9, .45], [-.4, -.94, .4], [-.76, -.86, .25], [-.76, -.86, .25], [-.86, -.52, .15]],
    strands: [],
  },
  careful: {
    name: 'Renata', skin: '#dda27b', blush: '#c9705c', hair: '#2b2540', eye: '#4c6b43', lidRest: .08, eyeW: .225, browW: .058, noseW: .86, jaw: .7, chin: .27, len: 1.26, neck: .4, lip: '#b8434f', lashes: true, glasses: '#c9a25b', earrings: true,
    hairBack: [[-1.0, -.4, -.2], [-1.1, -.9, -.2], [-.66, -1.42, -.1], [0, -1.54, 0], [.66, -1.42, -.1], [1.1, -.9, -.2], [1.08, -.2, -.3], [1.14, .5, -.3], [.98, .98, -.3], [.98, .98, -.3], [.4, .8, -.6], [-.4, .8, -.6], [-.98, .98, -.3], [-.98, .98, -.3], [-1.14, .5, -.3], [-1.08, -.2, -.3]],
    hairFront: [[-.9, .72, .02], [-.9, .72, .02], [-1.12, .3, .05], [-1.12, -.5, .1], [-.8, -1.2, .12], [-.2, -1.52, .15], [.5, -1.45, .15], [1.0, -1.0, .12], [1.13, -.3, .1], [1.1, .4, .05], [.88, .8, .02], [.88, .8, .02], [.8, .2, .15], [.86, -.3, .2], [.7, -.78, .35], [.3, -1.05, .45], [-.1, -1.16, .45], [-.1, -1.16, .45], [-.42, -.88, .45], [-.72, -.5, .32], [-.84, -.05, .2], [-.82, .4, .12]],
    strands: [[[.05, -1.44, .2], [.5, -1.2, .3], [.85, -.6, .25], [.93, .1, .15]], [[-.25, -1.42, .2], [-.7, -.95, .3], [-.94, -.3, .2], [-.98, .3, .1]]], streak: [[-.12, -1.5, .2], [-.12, -1.17, .46], [-.4, -.9, .46], [-.7, -.5, .33], [-.8, -.1, .22], [-.92, -.3, .2], [-.82, -.82, .28], [-.5, -1.24, .25]],
  },
  mentor: {
    name: 'Ambrose', skin: '#c98d68', blush: '#a65a48', hair: '#dfe3ea', eye: '#6b5a8e', lidRest: .22, eyeW: .19, browW: .1, noseW: 1.05, jaw: .74, chin: .32, len: 1.38, neck: .44, lip: '#9d5a4c', goatee: true, old: true, shades: '#a24bd0',
    hairBack: [[-.94, -.1, -.3], [-1.04, -.8, -.2], [-.62, -1.4, -.1], [0, -1.54, 0], [.62, -1.4, -.1], [1.04, -.8, -.2], [.94, -.1, -.3], [.86, .4, -.5], [-.86, .4, -.5]],
    hairFront: [[-.92, -.05, .02], [-.92, -.05, .02], [-1.04, -.6, .05], [-.86, -1.16, .1], [-.36, -1.52, .15], [.3, -1.54, .15], [.86, -1.2, .1], [1.04, -.6, .05], [.92, -.05, .02], [.92, -.05, .02], [.88, -.5, .15], [.72, -.9, .3], [.34, -1.06, .4], [.12, -.94, .45], [.12, -.94, .45], [-.1, -1.08, .45], [-.5, -1.02, .38], [-.78, -.78, .25], [-.86, -.45, .15]],
    strands: [[[.12, -1.0, .45], [.2, -1.25, .35], [.1, -1.48, .2]], [[.4, -1.08, .4], [.55, -1.26, .28], [.5, -1.44, .18]], [[-.4, -1.04, .4], [-.5, -1.25, .28], [-.4, -1.46, .18]]],
  },
  coats: {
    name: 'Dot', skin: '#eec0a4', blush: '#e27c72', hair: '#b9a3c4', eye: '#4f7d8c', lidRest: .12, eyeW: .22, browW: .05, noseW: 1.02, jaw: .84, chin: .4, len: 1.2, neck: .46, lip: '#d2476a', sw: 1.72, lashes: true, old: true, earrings: true, glasses: '#e0567a',
    hairBack: [[-1.0, .1, -.3], [-1.26, -.3, -.2], [-1.24, -.9, -.2], [-.86, -1.4, -.1], [.86, -1.4, -.1], [1.24, -.9, -.2], [1.26, -.3, -.2], [1.0, .1, -.3], [.6, .3, -.5], [-.6, .3, -.5]],
    hairFront: [[-.92, .06, .05], [-.92, .06, .05], [-1.2, -.14, .05], [-1.28, -.56, .05], [-1.1, -.98, .1], [-.7, -1.4, .12], [0, -1.56, .15], [.7, -1.4, .12], [1.1, -.98, .1], [1.28, -.56, .05], [1.2, -.14, .05], [.92, .06, .05], [.92, .06, .05], [.86, -.36, .2], [.66, -.66, .34], [.4, -.72, .42], [.2, -.92, .45], [0, -.8, .47], [-.24, -.92, .45], [-.44, -.72, .42], [-.68, -.66, .34], [-.86, -.36, .2]],
    bun: [[-.4, -1.45, -.1], [-.56, -1.72, -.1], [-.4, -2.04, -.1], [0, -2.18, -.1], [.4, -2.04, -.1], [.56, -1.72, -.1], [.4, -1.45, -.1]],
    strands: [[[-.36, -1.46, .15], [-.1, -1.62, .1], [.36, -1.46, .15]], [[-.9, -.98, .2], [-.72, -.8, .3], [-.86, -.6, .25]], [[.9, -.98, .2], [.72, -.8, .3], [.86, -.6, .25]], [[-.2, -1.9, 0], [.05, -1.75, 0], [.25, -1.92, 0]]],
  },
  cook: {
    name: 'Marcel', skin: '#e3a582', blush: '#d6503c', hair: '#8c3a22', eye: '#54713f', lidRest: .1, eyeW: .185, browW: .135, noseW: 1.3, jaw: .95, chin: .56, len: 1.24, neck: .72, lip: '#a9584a', sw: 2.2, bigMoustache: true, scarf: '#c5283d',
    hairBack: [[-.92, .16, -.2], [-1.04, -.2, -.2], [-1.0, -.56, -.2], [-.8, -.7, -.2], [.8, -.7, -.2], [1.0, -.56, -.2], [1.04, -.2, -.2], [.92, .16, -.2]],
    hairFront: [[-.9, .1, .04], [-.9, .1, .04], [-.99, -.26, .05], [-.94, -.62, .08], [-.94, -.62, .08], [-.84, -.5, .16], [-.83, -.2, .14], [-.83, -.2, .14]],
    strands: [], twoSided: true,
  },
  allin: {
    name: 'Odette', skin: '#7d4a34', blush: '#8f3b3b', hair: '#efe3c6', eye: '#a8782c', lidRest: .2, eyeW: .225, browW: .062, noseW: 1, jaw: .72, chin: .28, len: 1.3, neck: .38, lip: '#c22f4a', sw: 1.6, lashes: true, hoops: true,
    hairBack: [[-.9, -.2, -.2], [-.98, -.7, -.2], [-.66, -1.26, -.1], [0, -1.42, 0], [.66, -1.3, -.1], [.98, -.7, -.2], [.9, -.2, -.2], [.5, 0, -.5], [-.5, 0, -.5]],
    hairFront: [[-.9, -.3, .04], [-.9, -.3, .04], [-.97, -.7, .06], [-.8, -1.14, .1], [-.4, -1.4, .15], [.2, -1.62, .18], [.72, -1.52, .15], [1.04, -1.1, .1], [.98, -.66, .06], [.9, -.3, .04], [.9, -.3, .04], [.84, -.66, .2], [.56, -.86, .36], [.1, -.9, .46], [-.4, -1.04, .4], [-.72, -.86, .26], [-.85, -.6, .16]],
    strands: [[[-.5, -1.1, .3], [.1, -1.3, .3], [.7, -1.2, .2]], [[-.2, -1.0, .42], [.3, -1.08, .4], [.86, -.92, .2]]],
  },
  dealer: { // the house dealer at the side games
    name: 'The dealer', skin: '#8a5638', blush: '#7c3c34', hair: '#241c26', eye: '#4a3222', lidRest: .1, eyeW: .215, browW: .07, noseW: 1, jaw: .76, chin: .34, len: 1.28, neck: .46, lip: '#8a4a42', lashes: true,
    hairBack: [[-.93, -.1, -.3], [-1.02, -.7, -.2], [-.66, -1.3, -.1], [0, -1.46, 0], [.66, -1.3, -.1], [1.02, -.7, -.2], [.93, -.1, -.3], [.6, .2, -.5], [-.6, .2, -.5]],
    hairFront: [[-.92, -.1, .02], [-.92, -.1, .02], [-1.0, -.62, .05], [-.78, -1.18, .1], [-.3, -1.44, .15], [.3, -1.46, .15], [.8, -1.2, .1], [1.0, -.62, .05], [.92, -.1, .02], [.92, -.1, .02], [.85, -.52, .15], [.6, -.92, .32], [.1, -1.02, .44], [-.44, -.9, .4], [-.84, -.5, .15]],
    strands: [[[.1, -1.04, .44], [.24, -1.24, .34], [.2, -1.42, .2]]],
  },
  collector: {
    name: 'Mr. Penny', skin: '#e6c4ac', blush: '#c98a78', hair: '#3a2f33', eye: '#8b9aa3', lidRest: .24, eyeW: .185, browW: .05, noseW: .92, jaw: .66, chin: .27, len: 1.46, neck: .38, lip: '#a9675d', moustache: true, gaunt: true, hat: true,
    hairBack: [[-.92, -.1, -.3], [-.98, -.7, -.2], [-.6, -1.2, -.1], [0, -1.3, 0], [.6, -1.2, -.1], [.98, -.7, -.2], [.92, -.1, -.3], [.6, .2, -.5], [-.6, .2, -.5]],
    hairFront: [[-.9, .05, .02], [-.9, .05, .02], [-.98, -.5, .05], [-.9, -.86, .1], [0, -1.0, .3], [.9, -.86, .1], [.98, -.5, .05], [.9, .05, .02], [.9, .05, .02], [.83, -.4, .15], [.78, -.76, .25], [0, -.86, .45], [-.78, -.76, .25], [-.83, -.4, .15]],
    strands: [],
  },
  cop: {
    name: 'Officer', skin: '#d7a27f', blush: '#b86a56', hair: '#4a3326', eye: '#4d4a45', lidRest: .2, eyeW: .185, browW: .1, noseW: 1.15, jaw: .92, chin: .56, len: 1.28, neck: .64, lip: '#a8675a', capHat: true,
    hairBack: [[-.92, -.1, -.3], [-.98, -.7, -.2], [0, -1.3, 0], [.98, -.7, -.2], [.92, -.1, -.3], [0, .1, -.5]],
    hairFront: [[-.9, 0, .02], [-.9, 0, .02], [-.97, -.6, .05], [0, -1.0, .3], [.97, -.6, .05], [.9, 0, .02], [.9, 0, .02], [.84, -.5, .15], [0, -.8, .4], [-.84, -.5, .15]], strands: [],
  },
};

// A face at rest. Anything here can be pushed around by an expression.
const REST = { yaw: 0, pitch: .12, roll: 0, ex: 0, ey: .2, lid: 0, squint: 0, brow: 0, browIn: 0, browOut: 0, smile: 0, smirk: 0, open: 0, teeth: 0, press: 0, flush: 0, sweat: 0, wide: 0 };
const NIGHT = { shade: '#7a5f9e', rim: '#38e0d2', rim2: '#ff4f7b', key: '#ffd9a0', dark: '#151226' };

function person(ctx, who, cx, cy, s, pose, light, t = 0) {
  const k = { ...CAST[who] }, L = Object.assign({}, NIGHT, light), P = Object.assign({}, REST, pose);
  const st = L.style || STYLE, topLit = st.light === 'top'; P.st = st; if (st.cast && st.cast[who]) Object.assign(k, st.cast[who]);
  const g = new Pen(ctx, cx, cy, s, P), c = ctx; if (k.warp) g.warp = k.warp; if (k.tension) g.k6 = k.tension;
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  const F = st.face || {}, skin = mix(mul(k.skin, L.key), k.skin, .55), sh = mix(mul(k.skin, F.shade || L.shade), L.dark, F.deep ?? (st.deep || 0)), ink = mix(sh, L.dark, st.inkMix ?? .72), W = .024 * st.ink;
  const soft = v => mix(skin, sh, v); if (F.lip) k.lip = mix(k.lip, soft(.45), F.lip);
  const hair = k.hair, hairSh = mix(mul(k.hair, L.shade), L.dark, .35), hairInk = mix(hairSh, st.hairInk || '#0b0916', .55);
  if (st.dots) { st.dots.set(sh, st.dot(ctx, skin, sh)); if (hair !== '#1d1a22' && hair !== '#2b2540') st.dots.set(hairSh, st.dot(ctx, hair, hairSh)); }
  const len = k.len;

  // silhouettes
  const face = [[0, -1.24, .3], [.6, -1.06, .2], [.86, -.6, .1], [.89, -.1, .05], [.86, .3, .05], [k.jaw, .74, .1], [k.chin, len - .1, .22], [0, len, .28],
    [-k.chin, len - .1, .22], [-k.jaw, .74, .1], [-.86, .3, .05], [-.89, -.1, .05], [-.86, -.6, .1], [-.6, -1.06, .2]];
  g.fill(k.hairBack, hairSh); g.line(k.hairBack, hairInk, W, true);
  if (k.bun) { g.fill(k.bun, hair); g.clip(k.bun, () => g.shade([[-1, -1.72, 0], [0, -1.8, 0], [1, -1.72, 0], [1, -1, 0], [-1, -1, 0]], hair, hairSh, 0, -.12)); g.line(k.bun, hairInk, W, true); }
  if (k.hat) hatBack(g, L, W);
  body(g, who, k, L, { skin, sh, ink, W }, P, t);

  // ears
  for (const d of [-1, 1]) {
    const ear = [[.84, -.14, -.08], [1.02, -.24, -.14], [1.08, -.02, -.14], [.98, .3, -.1], [.86, .36, -.05]].map(([x, y, z]) => [x * d, y, z]);
    if (who !== 'careful') { g.both(ear, d > 0 && !F.shade ? sh : F.shade ? soft(.35) : skin, ink, W); g.line([[.92 * d, -.08, -.08], [.99 * d, -.04, -.1], [.93 * d, .18, -.08]], ink, W * .7); }
    if (k.earrings) { g.fill([[1.0, .44, .06], [1.05, .56, .06], [1.0, .68, .06], [.95, .56, .06]].map(([x, y, z]) => [x * d * .93, y + .1, z]), d > 0 ? '#c98a2e' : '#ffd76a'); }
  }

  if (k.hoops) for (const d of [-1, 1]) g.line([[1.0, .34, .04], [1.14, .5, .04], [1.0, .68, .04], [.88, .5, .04]].map(([x, y, z]) => [x * d, y, z]), d > 0 ? '#c98a2e' : '#ffcf5a', .05, true);
  // the head: one flat colour, one hard shadow
  g.fill(face, skin);
  g.clip(face, () => {
    const f = P.flush + (who === 'drunk' ? F.shade ? .22 : .55 : F.shade ? 0 : .12);
    c.globalAlpha = clamp(f, 0, .8) * .6; if (!F.shade || P.flush > 0) for (const d of [-1, 1]) g.fill([[.72 * d, .2, .2], [.5 * d, .12, .36], [.3 * d, .28, .45], [.44 * d, .5, .4], [.7 * d, .44, .25]], k.blush);
    if (who === 'drunk') g.fill([[-.72, .16, .2], [-.4, .14, .4], [0, .1, .7], [.4, .14, .4], [.72, .16, .2], [.6, .36, .3], [.2, .33, .55], [0, .4, .7], [-.2, .33, .55], [-.6, .36, .3]], k.blush), F.shade || g.fill([[-.16, .24, .6], [0, .16, .75], [.16, .24, .6], [.14, .42, .6], [-.14, .42, .6]], k.blush);
    c.globalAlpha = 1;
    // the side away from the lamp
    if (topLit) underLamp(g, len, skin, sh, F); else g.shade([[.3, -1.4, .3], [.42, -.95, .35], [.36, -.6, .42], [.5, -.42, .38], [.66, -.18, .28], [.62, .08, .3], [.5, .28, .38], [.4, .56, .4], [.46, .82, .32], [.26, 1.02, .32], [.12, len + .1, .28], [1.4, len + .1, 0], [1.4, -1.4, 0]], skin, sh);
    // shadow the hair throws on the forehead
    c.save(); c.translate(-.02 * s, (topLit ? .17 : .1) * s); g.fill(k.hairFront, sh); c.restore();
    if (k.hat || k.capHat || k.brim) g.fill([[-1, -.9, .3], [1, -.9, .3], [1, -.42, .3], [.5, -.36, .5], [0, -.33, .5], [-.5, -.4, .5], [-1, -.5, .3]], sh);
    // eye sockets
    for (const d of [-1, 1]) g.fill([[.13 * d, -.3, .48], [.36 * d, -.34, .45], [.62 * d, -.26, .36], [.6 * d, -.12, .34], [.36 * d, -.2, .42], [.17 * d, -.02, .46]], F.shade ? soft(F.socket) : sh);
    if (k.gaunt) for (const d of [-1, 1]) g.fill([[.88 * d, .18, .05], [.7 * d, .3, .25], [.46 * d, .5, .38], [.4 * d, .74, .4], [.52 * d, .7, .3], [.9 * d, .8, .1]], F.shade ? soft(.4) : sh);
    if (k.beard) beard(g, k, len, hair, hairSh);
    if (k.goatee) { g.fill([[-.27, .82, .5], [0, .9, .54], [.27, .82, .5], [.24, 1.1, .45], [0, len + .02, .36], [-.24, 1.1, .45]], '#cfd4de'); if (!F.shade) g.fill([[.05, .9, .54], [.27, .82, .5], [.24, 1.1, .45], [0, len + .02, .36]], mul('#cfd4de', L.shade)); }
  });
  g.line(face, ink, W * 1.15, true);

  // nose: just its shadow, its underside and one line
  const nw = k.noseW;
  if (topLit) g.fill([[-.17 * nw, .39, .55], [-.17 * nw, .39, .55], [0, .43, .7], [.17 * nw, .39, .55], [.17 * nw, .39, .55], [.1, .5, .52], [0, .53, .54], [-.1, .5, .52]], mix(skin, sh, .6));
  else g.fill([[.09, -.14, .5], [.09, -.14, .5], [.1, .1, .62], [.07, .3, .74], [.2 * nw, .36, .55], [.2 * nw, .36, .55], [.13, .44, .58], [0, .46, .68], [-.1 * nw, .42, .62], [0, .39, .74], [.03, .28, .78], [.03, .05, .62]], sh);
  g.brush([[-.17 * nw, .34, .55], [-.19 * nw, .4, .55], [-.12 * nw, .44, .58]], ink, .035);
  g.brush([[-.09, .43, .64], [0, .47, .68], [.09, .43, .64]], ink, .035);
  g.brush([[.17 * nw, .3, .55], [.21 * nw, .39, .55], [.13 * nw, .44, .58]], ink, .04);
  if (k.old && !F.plain) { for (const d of [-1, 1]) { g.brush([[.24 * d, .4, .55], [.36 * d, .56, .48], [.37 * d, .72, .44]], mix(ink, sh, .4), .025); g.brush([[.62 * d, -.02, .34], [.72 * d, .02, .26], [.76 * d, .1, .22]], mix(ink, sh, .5), .02); } g.brush([[-.36, -.62, .46], [0, -.66, .5], [.34, -.62, .46]], mix(ink, sh, .5), .02); }
  if (P.smile > .3 || P.smirk > .4) for (const d of [-1, 1]) if (P.smile > .3 || d < 0) g.brush([[.25 * d, .42, .55], [.41 * d, .56, .46], [.42 * d, .72, .43]], mix(ink, sh, .35), .026);
  if (P.browIn > .5) g.brush([[-.045, -.4, .55], [-.06, -.3, .56], [-.045, -.22, .56]], ink, .025), g.brush([[.05, -.4, .55], [.07, -.3, .56], [.05, -.22, .56]], ink, .025);

  if (F.lived) livedIn(g, who, k, soft, len);
  mouth(g, k, P, { skin, sh, ink, hairSh });
  eyes(g, k, P, { skin, sh, ink, hair, hairSh, L, W, s, who });

  // hair over the top
  if (k.twoSided) { const o = flip(k.hairFront); g.fill(o, hair); g.line(o, hairInk, W, true); } // short at the sides, bare on top
  g.fill(k.hairFront, hair);
  g.clip(k.hairFront, () => {
    if (k.brim) ; // both sides alike, so grey or fair hair still shows under a hat
    else if (topLit) g.shade([[-1.4, -.72, 0], [-.8, -.9, .2], [0, -.98, .4], [.8, -.9, .2], [1.4, -.72, 0], [1.4, 1.2, 0], [-1.4, 1.2, 0]], hair, hairSh, 0, -.14);
    else g.shade([[.2, -1.7, .2], [.42, -1.2, .3], [.5, -.8, .4], [.72, -.4, .3], [.7, .3, .1], [.7, 1, 0], [1.5, 1, 0], [1.5, -1.7, 0]], hair, hairSh);
    if (k.streak) g.fill(k.streak, '#c9cfe4');
    c.globalAlpha = .5; g.brush([[-.86, -.75, .15], [-.55, -1.2, .2], [-.1, -1.38, .22]], mix(hair, '#ffe2b0', .55), .07); c.globalAlpha = 1;
  });
  g.line(k.hairFront, hairInk, W, true);
  for (const st of k.strands) g.brush(st, hairInk, .026);
  if (k.top) k.top(g, L, W); if (k.hat) hatFront(g, L, W); if (k.capHat) capFront(g, L, W);

  // light from the big screens catches the edges, inside the outline
  const rk = st.rim ?? 1;
  const rim = (shape, pts) => rk && pts.length && g.clip(shape, () => {
    c.globalCompositeOperation = 'lighter'; c.strokeStyle = L.rim; c.beginPath(); g.trace(pts);
    c.globalAlpha = .13 * Math.min(1, rk); c.lineWidth = .3 * s; c.stroke(); c.globalAlpha = .7; c.lineWidth = .07 * s * rk; c.stroke();
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  });
  const lid = k.hat || k.capHat || k.brim;
  if (topLit && lid) ; // the brim keeps the lamp off
  else if (topLit && k.twoSided) rim(face, [[-.6, -1.06, .2], [0, -1.24, .3], [.6, -1.06, .2]]); // a bare head catches the lamp
  else if (topLit) rim(k.hairFront, k.hairFront.filter(p => p[1] < -1.0 && p[2] < .3));
  else if (who === 'careful') rim(k.hairFront, [[.4, -1.5, .15], [1.0, -1.0, .12], [1.13, -.3, .1], [1.1, .4, .05], [.88, .8, .02]]);
  else {
    if (!lid) rim(k.hairFront, [[.4, -1.56, .1], [.86, -1.2, .1], [1.05, -.66, .05], [.95, -.12, .05]]);
    rim(face, [[.87, -.5, .1], [.89, -.1, .05], [.86, .3, .05], [k.jaw, .74, .1], [k.chin + .06, len - .16, .2]]);
    rim([[.84, -.14, -.08], [1.02, -.24, -.14], [1.08, -.02, -.14], [.98, .3, -.1], [.86, .36, -.05]], [[.9, -.2, -.1], [1.02, -.24, -.14], [1.08, -.02, -.14], [.98, .3, -.1]]);
  }
  if (P.sweat > 0) sweat(g, P.sweat, t);
  c.restore();
}

// what a long night and a few decades leave on a face. lines: how many; bags: under the eyes; stubble: how dark
const LIVED = { drunk: { bags: .5, stubble: .34, lines: 1 }, bigshot: { bags: .35, lines: 2 }, careful: { bags: .22, lines: 1, mole: [.46, .5, .42] }, mentor: { bags: .5, lines: 3 }, coats: { bags: .4, lines: 3 }, cook: { bags: .45, lines: 2, stubble: .3 }, allin: { bags: .22, lines: 1, mole: [-.4, .44, .44] }, collector: { bags: .5, lines: 2 }, farmer: { bags: .4, lines: 2, stubble: .22 }, rigger: { bags: .25, freckles: true }, dealer: { bags: .2 }, cop: { bags: .4, lines: 1, stubble: .3 }, cleaner: { bags: .3, lines: 1 }, retired: { bags: .5, lines: 3 }, priest: { bags: .35, lines: 2 }, legend: { bags: .5, lines: 2 } };
function livedIn(g, who, k, soft, len) {
  const m = LIVED[who] || {}, c = g.c, line = soft(m.lines > 1 ? .75 : .5);
  // two thin layers, the lower one smaller, so it fades in down the cheek
  if (m.stubble) { c.globalAlpha = m.stubble * .55; for (const y of [0, .17]) g.fill([[-.84, .34 + y, .2], [-.5, .62 + y, .4], [-.3, .56 + y * .4, .5], [0, .5 + y * .4, .56], [.3, .56 + y * .4, .5], [.5, .62 + y, .4], [.84, .34 + y, .2], [k.jaw - .03, .78, .14], [k.chin, len - .1, .24], [0, len - .02, .3], [-k.chin, len - .1, .24], [-k.jaw + .03, .78, .14]], mix(k.hair, '#3a3436', .6)); c.globalAlpha = 1; }
  for (const d of [-1, 1]) {
    g.fill([[.2 * d, .06, .48], [.4 * d, .1, .44], [.58 * d, .03, .36], [.5 * d, .17, .4], [.32 * d, .19, .45]], soft(m.bags || 0));
    g.brush([[.2 * d, .1, .48], [.34 * d, .18, .45], [.52 * d, .14, .4]], line, .02);
    if (m.lines) g.brush([[.25 * d, .44, .54], [.38 * d, .56, .47], [.41 * d, .68, .44]], line, .022);
    if (m.lines > 1) for (const [y, e] of [[-.1, -.17], [-.04, -.03], [.02, .1]]) g.brush([[.66 * d, y, .31], [.73 * d, (y + e) / 2, .26], [.79 * d, e, .2]], line, .018);
    if (m.freckles) for (const [x, y] of [[.3, .22], [.38, .3], [.47, .23], [.52, .34], [.22, .3]]) g.fill([[x - .016, y], [x, y - .016], [x + .016, y], [x, y + .016]].map(([x, y]) => [x * d, y, .46]), soft(.45));
  }
  if (m.lines > 1) for (const [y, w] of [[-.6, .4], [-.73, .3]]) g.brush([[-w, y + .03, .44], [-w * .4, y, .5], [w * .1, y + .02, .5], [w, y + .015, .44]], soft(.6), .02);
  if (m.mole) { const [x, y, z] = m.mole; g.fill([[x - .022, y, z], [x, y - .022, z], [x + .022, y, z], [x, y + .022, z]], soft(1)); }
}
function beard(g, k, len, hair, hairSh) {
  const b = [[.92, .1, .05], [.8, .28, .2], [.66, .52, .33], [.4, .56, .46], [.2, .545, .52], [0, .575, .54], [-.2, .545, .52], [-.4, .56, .46], [-.66, .52, .33], [-.8, .28, .2], [-.92, .1, .05], [-1.05, .6, 0], [-.7, 1.4, .1], [0, 1.6, .2], [.7, 1.4, .1], [1.05, .6, 0]];
  g.fill(b, hair);
  g.clip(b, () => g.fill([[-.9, .3, .1], [-.62, .62, .33], [-.4, .7, .45], [-.38, 1.0, .4], [0, 1.12, .4], [-.3, 1.2, .3], [-.7, .9, .15]], mix(hair, '#ffcf9a', .16)));
  g.fill([[-.33, .7, .5], [0, .635, .54], [.33, .7, .5], [.27, .86, .5], [0, .9, .53], [-.27, .86, .5]], mix(k.skin, hair, .12));
}
function mouth(g, k, P, o) {
  const y = .73, cs = P.smile, w = .27 + cs * .1 - P.press * .03, up = cs * .1, sm = P.smirk * .13, op = P.open;
  const l = [-w - (P.smirk > 0 ? .04 : 0), y - up - sm + P.press * .015, .45], r = [w, y - up + P.press * .015, .45];
  const top = [0, y + cs * .035 - op * .05, .54], bot = [0, y + cs * .07 + op * .3, .52];
  if (op > .04 || P.teeth > .1) {
    const o2 = Math.max(op, .12 * P.teeth);
    const shape = [l, l, [-w * .5, lerp(l[1], top[1], .8) - op * .04, .52], top, [w * .5, lerp(r[1], top[1], .8) - op * .04, .52], r, r, [w * .55, y + o2 * .24 + cs * .05, .5], [0, y + o2 * .34 + cs * .09, .52], [-w * .55, y + o2 * .24 + cs * .05, .5]];
    g.fill(shape, '#3a1420');
    g.clip(shape, () => {
      const th = .07 + P.teeth * .05;
      g.fill([[-w, y - up - .2, .5], [w, y - up - .2, .5], [w * .92, y - up + th * .6, .5], [0, y + cs * .035 + th - op * .05, .54], [-w * .92, y - up - sm + th * .6, .5]], '#f4ead9');
      if (op > .3) g.fill([[-.16, y + op * .3, .5], [0, y + op * .2, .52], [.16, y + op * .3, .5], [0, y + op * .5, .5]], '#c2505a');
    });
    g.line(shape, o.ink, .022, true);
  } else {
    g.brush([l, [-w * .5, lerp(l[1], top[1], .75), .51], top, [w * .5, lerp(r[1], top[1], .75), .51], r], o.ink, .042, .35, .35);
    if (P.press > .4) { g.brush([[-w - .05, y - .03, .44], [-w - .07, y + .03, .44], [-w - .04, y + .08, .44]], o.ink, .024); g.brush([[w + .05, y - .03, .44], [w + .07, y + .03, .44], [w + .04, y + .08, .44]], o.ink, .024); }
    if (k.lashes && P.st.face?.bare) g.brush([[-.14, bot[1] + .1, .52], [0, bot[1] + .125, .52], [.14, bot[1] + .1, .52]], k.lip, .07, .2, .2);
    else if (k.lashes) { // painted lips
      g.fill([l, l, [-.12, top[1] - .075, .53], [0, top[1] - .05, .55], [.12, top[1] - .075, .53], r, r, [w * .5, top[1] + .01, .52], [0, top[1] + .01, .54], [-w * .5, top[1] + .01, .52]], k.lip);
      g.fill([l, l, top, r, r, [w * .5, y + .1 + cs * .03, .52], [0, y + .13 + cs * .04, .54], [-w * .5, y + .1 + cs * .03, .52]], mix(k.lip, '#ffffff', .1));
      g.brush([l, top, r], mix(k.lip, '#1a0a14', .65), .03, .3, .3);
    }
  }
  if (!k.lashes) g.brush([[-.12, bot[1] + .11, .52], [0, bot[1] + .135, .52], [.13, bot[1] + .11, .52]], o.sh, .05, .1, .1);
  if (k.bigMoustache) for (const d of [-1, 1]) { const f = [[0, .5, .62], [.18 * d, .5, .58], [.42 * d, .58 - up, .48], [.6 * d, .8 - up, .38], [.6 * d, .8 - up, .38], [.4 * d, .8 - up * .8, .48], [.16 * d, .7, .56], [0, .64, .62]]; g.both(f, d > 0 && !P.st.face ? o.hairSh || '#5e2a20' : k.hair, o.ink, .02); }
  if (k.moustache) for (const d of [-1, 1]) g.fill([[0, .53, .6], [.14 * d, .54, .57], [.33 * d, .64 - up, .48], [.46 * d, .57 - up - .05, .42], [.46 * d, .57 - up - .05, .42], [.32 * d, .72 - up * .7, .48], [.12 * d, .66, .56], [0, .62, .6]], d > 0 && !P.st.face ? '#251d24' : '#4b3b3f');
  if (k.goatee) for (const d of [-1, 1]) g.fill([[0, .53, .6], [.16 * d, .55, .56], [.32 * d, .7 - up, .48], [.33 * d, .85 - up, .46], [.26 * d, .78 - up * .7, .5], [.12 * d, .65, .57], [0, .62, .6]], d > 0 && !P.st.face ? '#9d9bb8' : '#e6e9ef');
}

function eyes(g, k, P, o) {
  const c = g.c, F = P.st.face || {}, bare = !!F.shade, w = k.eyeW * 1.14 * (F.eye || 1), z = .42, ey = -.1;
  for (const d of [-1, 1]) {
    const x = .37 * d;
    const lid = clamp(k.lidRest + P.lid + Math.max(0, P.ey) * .2 - P.wide * .5, -.25, 1), low = clamp(P.squint + P.smile * .25, 0, 1);
    const h = .142 + P.wide * .03, uy = ey - h + lid * h * 1.75, ly = ey + h * .72 - low * h * .6;
    const inn = [x - w * d * .98, ey + .035, z + .05], out = [x + w * d, ey - .015, z - .06];
    const upMid = Math.min(uy, ly), a = v => lerp(v, upMid, .85);
    const top = [[x - w * d * .5, a(uy + .012), z + .04], [x + w * d * .05, upMid, z + .02], [x + w * d * .6, a(uy + .01), z - .02]];
    const bot = [[x + w * d * .5, ly - .012, z - .02], [x - w * d * .1, ly, z + .02], [x - w * d * .6, ly - .014, z + .04]];
    const shut = uy >= ly - .012;
    if (!shut) {
      const shape = [inn, inn, ...top, out, out, ...bot];
      g.fill(shape, bare ? '#e9dfd0' : d > 0 ? '#c9c3d6' : '#f6f0e6');
      g.clip(shape, () => {
        const ix = x + P.ex * w * .58, iy = ey - .005 + P.ey * .075, r = .12 * (F.iris || 1) * (1 - P.wide * .12);
        const ring = (R, col, dx = 0, dy = 0) => { const n = []; for (let i = 0; i < 8; i++) n.push([ix + dx + Math.cos(i / 8 * 6.283) * R, iy + dy + Math.sin(i / 8 * 6.283) * R, z + .05]); g.fill(n, col); };
        if (F.plain) ring(r * .8, '#1a1210'); else { ring(r, mix(k.eye, '#0a0814', .55)); ring(r * .82, bare ? mix(k.eye, '#2a1c16', .3) : k.eye); ring(r * .5, '#0c0912'); }
        g.fill([[x - w - .05, ey - .3, z], [x + w + .05, ey - .3, z], [x + w + .02, a(uy + .045), z], [x, upMid + .04, z], [x - w - .02, a(uy + .045), z]], bare ? 'rgba(50,24,14,.3)' : 'rgba(30,14,48,.42)');
        if (!F.plain) ring(r * (bare ? .17 : .24), '#ffffff', -r * .38, -r * .36);
      });
    }
    // lids and lashes
    const lash = [inn, ...top, [out[0] + .035 * d, out[1] - (shut ? -.02 : .022), out[2]]];
    if (F.plain && !shut) ; else if (lid > .22 || shut) { const cr = [[x - w * d * .9, ey - .09, z + .05], [x, ey - h * 1.12, z + .02], [x + w * d * .95, ey - .09, z - .05]]; g.fill([inn, inn, cr[0], cr[1], cr[2], out, out, ...top.slice().reverse()], bare ? mix(o.skin, o.sh, .3) : d > 0 ? o.sh : mix(o.skin, o.sh, .55)); g.brush(cr, bare ? mix(o.ink, o.sh, .5) : o.ink, .022); }
    else g.brush([[x - w * d * .7, a(uy) - .055, z + .05], [x + w * d * .1, upMid - .062, z + .02], [x + w * d * .9, a(uy) - .03, z - .05]], mix(o.ink, o.sh, .3), .018);
    if (bare) g.brush(lash, o.ink, shut ? .05 : F.lash, .5, .3); else g.brush(lash, mix(o.ink, '#07050d', .6), k.lashes ? .068 : .052, .3, k.lashes ? .8 : .4);
    if (k.lashes && !bare) g.brush([[out[0] - .02 * d, out[1] - .01, z - .05], [out[0] + .05 * d, out[1] - .05, z - .08], [out[0] + .1 * d, out[1] - .1, z - .1]], mix(o.ink, '#07050d', .6), .035, .9, .1);
    if (!F.plain || low > .3) g.brush([[x + w * d * .85, ly - .03, z - .04], [x + w * d * .2, ly + .006, z + .01], [x - w * d * .4, ly + .002, z + .03]], bare ? mix(o.ink, o.sh, .55) : o.ink, .02 + low * .012);
    if (!F.plain && (low > .3 || k.old || k.gaunt || o.who === 'drunk')) g.brush([[x + w * d * .5, ly + .075, z - .02], [x - w * d * .1, ly + .09, z + .02], [x - w * d * .7, ly + .06, z + .05]], mix(o.ink, o.sh, .45), .02);
    // brow
    const by = -.36 - P.brow * .1 + Math.max(0, lid - .3) * .03, bi = -P.browIn * .1, bo = P.browOut * .1;
    const one = d < 0 ? P.smirk * .07 : 0;
    g.brush([[.15 * d, by - bi + .012, .52], [.3 * d, by - .035 - bi * .4 - bo * .3 - one, .5], [.48 * d, by - .055 - bo - one, .42], [.66 * d, by + .012 - bo * .6 - one, .3]], k.hair === '#dfe3ea' ? (d > 0 && !bare ? '#a9a8c4' : '#eef0f5') : d > 0 && !bare ? o.hairSh : mix(k.hair, o.ink, .35), k.browW * (F.lived ? 1.12 : 1), .75, .12);
  }
  if (k.glasses) {
    if (P.st.face) k.glasses = mix(k.glasses, '#3a2014', .4); // dark enough to show on bare skin
    for (const d of [-1, 1]) {
      const f = [[.13, -.22, .56], [.37, -.27, .52], [.63, -.21, .42], [.62, .02, .42], [.4, .12, .5], [.17, .05, .55]].map(([x, y, q]) => [x * d, y + .015, q]);
      c.globalAlpha = .1; g.fill(f, '#bff'); c.globalAlpha = .28; g.fill([[.2 * d, -.2, .55], [.3 * d, -.23, .55], [.22 * d, .06, .55], [.17 * d, .02, .55]], '#fff'); c.globalAlpha = 1;
      g.line(f, d > 0 && !bare ? mul(k.glasses, '#b98f8f') : k.glasses, .03, true); g.line([[.63 * d, -.14, .42], [.86 * d, -.12, .05]], k.glasses, .026);
    }
    g.line([[-.13, -.14, .56], [0, -.18, .6], [.13, -.14, .56]], k.glasses, .03);
  }
  if (k.shades) {
    for (const d of [-1, 1]) {
      const f = []; for (let i = 0; i < 9; i++) f.push([.37 * d + Math.cos(i / 9 * 6.283) * .25, -.07 + Math.sin(i / 9 * 6.283) * .24, .5 - Math.abs(Math.cos(i / 9 * 6.283)) * .04]);
      c.globalAlpha = .42; g.fill(f, k.shades); c.globalAlpha = .4; g.fill([[.24 * d, -.24, .52], [.36 * d, -.27, .52], [.26 * d, .1, .52], [.18 * d, .04, .52]], '#fff'); c.globalAlpha = 1;
      g.line(f, '#e8c36a', .026, true); g.line([[.62 * d, -.1, .42], [.88 * d, -.1, .05]], '#e8c36a', .024);
    }
    g.line([[-.12, -.1, .56], [0, -.15, .6], [.12, -.1, .56]], '#e8c36a', .026);
  }
}
function sweat(g, a, t) {
  for (const [x, y, z, o] of [[-.62, -.5, .3, 0], [.5, -.72, .35, .5], [-.7, .1, .2, .8]]) {
    const q = (t * .35 + o) % 1, yy = y + q * .4; g.c.globalAlpha = a * Math.sin(q * Math.PI);
    g.fill([[x, yy - .07, z], [x, yy - .07, z], [x + .035, yy + .02, z], [x, yy + .055, z], [x - .035, yy + .02, z]], '#d8f4ff');
  }
  g.c.globalAlpha = 1;
}

// ---------- shoulders and clothes (these don't turn with the head) ----------
function body(head, who, k, L, o, P, t) {
  const g = new Pen(head.c, head.cx - P.yaw * .1 * head.s, head.cy, head.s, { yaw: P.yaw * .25, st: P.st }), c = g.c, st = g.st, topLit = st.light === 'top', W = o.W, n = k.neck, len = k.len;
  const br = Math.sin(t * 1.6) * .015;
  const two = (pts, col, terminator) => { const sh = clothSh(col, L, st, c); g.fill(pts, col); g.clip(pts, () => { if (topLit) { g.shade([[-6, 2.95, 0], [-1.6, 2.7, 0], [-.6, 3.0, 0], [0, 2.85, 0], [.6, 3.0, 0], [1.6, 2.7, 0], [6, 2.95, 0], [6, 5, 0], [-6, 5, 0]], col, sh, 0, -.22); g.fill([[-.74, 1.2, 0], [.74, 1.2, 0], [.78, 1.8, 0], [.3, 2.2, 0], [0, 2.28, 0], [-.3, 2.2, 0], [-.78, 1.8, 0]], sh); } else g.shade(terminator, col, sh); }); g.line(pts, mix(sh, L.dark, st.inkMix ?? .75), W, true); };
  const R = [[.35, .9, 0], [.3, 1.7, 0], [.55, 2.2, 0], [.5, 4.4, 0], [4, 4.4, 0], [4, .9, 0]];
  if (k.neckLen) g.warp = (x, y) => [x, y + k.neckLen];
  const neck = [[-n, .7, -.1], [-n, 1.45, -.1], [-n - .25, 1.75, -.1], [0, 2.4, 0], [n + .25, 1.75, -.1], [n, 1.45, -.1], [n, .7, -.1]];
  g.fill(neck, o.skin); g.clip(neck, () => { g.fill([[-1, .6, 0], [-n, 1.32, 0], [-.1, len + .28, 0], [.1, 1.95, 0], [.25, 2.5, 0], [1.4, 2.4, 0], [1.2, .6, 0]], o.sh); if (topLit) g.fill([[-1.4, .6, 0], [1.4, .6, 0], [1.4, 2.4, 0], [-1.4, 2.4, 0]], o.sh); }); g.line(neck, o.ink, W, true);
  g.brush([[-.16, len + .3, .1], [-.12, 1.75, .1], [-.05, 1.9, .1]], o.ink, .025);
  const sw = shoulders(who, k);
  const torso = (y0, drop) => [[-n - .06, y0, 0], [-n - .5, y0 + .22 + br, 0], [-sw + .2, y0 + drop + br, 0], [-sw - .08, y0 + drop + .55, 0], [-sw - .25, 4.6, 0], [-sw - .25, 4.6, 0], [sw + .25, 4.6, 0], [sw + .25, 4.6, 0], [sw + .08, y0 + drop + .55, 0], [sw - .2, y0 + drop + br, 0], [n + .5, y0 + .22 + br, 0], [n + .06, y0, 0], [0, y0 + .5, 0]];
  const lapel = (d, col) => { const s = topLit ? col : clothSh(col, L, st, c), f = [[(n + .02) * d, 1.42, .1], [(n + .02) * d, 1.42, .1], [(n + .42) * d, 1.72, .1], [(n + .42) * d, 1.72, .1], [(n + .5) * d, 2.35, .1], [(n + .5) * d, 2.35, .1], [(n + .24) * d, 2.4, .1], [.1 * d, 3.5, .1], [.1 * d, 3.5, .1], [.2 * d, 2.5, .1]]; g.both(f, d > 0 ? s : col, mix(s, L.dark, st.inkMix ?? .7), W); };
  if (who === 'drunk') {
    two(torso(1.5, .42), '#3f5c8a', R);
    const shirt = [[-n - .02, 1.42, .05], [-.3, 1.75, .05], [0, 2.15, .05], [.3, 1.75, .05], [n + .02, 1.42, .05], [.56, 2.2, .05], [.3, 4.6, .05], [-.3, 4.6, .05], [-.56, 2.2, .05]];
    two(shirt, '#f0e9dc', [[.16, 1.4, 0], [.1, 2.2, 0], [.18, 4.6, 0], [2, 4.6, 0], [2, 1.4, 0]]);
    lapel(-1, '#4a6a9c'); lapel(1, '#4a6a9c');
    g.both([[-.06, 2.18, .1], [.16, 2.1, .1], [.24, 2.34, .1], [.06, 2.44, .1]], '#e0503f', '#4a1020', W); g.both([[.02, 2.42, .1], [.2, 2.36, .1], [.46, 3.3, .1], [.34, 4.4, .1], [.02, 3.4, .1]], '#c93f3a', '#4a1020', W);
    for (let i = 0; i < 4; i++) g.line([[.06 + i * .05, 2.7 + i * .32, .1], [.3 + i * .045, 2.58 + i * .32, .1]], '#ffb35c', .035);
  } else if (who === 'bigshot') {
    two(torso(1.36, .4), '#c79a62', R);
    const tn = [[-n - .05, 1.2, .08], [0, 1.44, .1], [n + .05, 1.2, .08], [n + .1, 1.66, .08], [.5, 2.3, .05], [.24, 4.6, .05], [-.24, 4.6, .05], [-.5, 2.3, .05], [-n - .1, 1.66, .08]];
    two(tn, '#28242f', [[.2, 1, 0], [.16, 4.6, 0], [2, 4.6, 0], [2, 1, 0]]);
    lapel(-1, '#d6ab74'); lapel(1, '#d6ab74');
    g.line([[-.46, 1.75, .12], [-.26, 2.2, .14], [0, 2.38, .14], [.26, 2.2, .14], [.46, 1.75, .12]], '#7b5312', .085); g.line([[-.46, 1.74, .12], [-.26, 2.19, .14], [0, 2.37, .14], [.26, 2.19, .14], [.46, 1.74, .12]], '#ffcf5a', .05);
  } else if (who === 'careful') {
    two(torso(1.52, .4), '#5d6e67', R);
    const sc = [[-n - .16, 1.24, .1], [0, 1.52, .16], [n + .16, 1.24, .1], [n + .4, 1.72, .1], [0, 2.2, .16], [-n - .4, 1.72, .1]];
    lapel(-1, '#6f8279'); lapel(1, '#6f8279'); two(sc, '#d94f4a', [[.1, 1.1, 0], [.06, 2.4, 0], [2, 2.4, 0], [2, 1.1, 0]]);
    g.brush([[-.4, 1.62, .15], [-.1, 1.82, .16], [.3, 1.72, .15]], '#7d1f2c', .03); g.brush([[-.3, 1.86, .15], [.05, 2.0, .16], [.4, 1.84, .15]], '#7d1f2c', .025);
  } else if (who === 'mentor') {
    two(torso(1.5, .44), '#3a2b55', R);
    two([[-n, 1.5, .05], [0, 2.3, .05], [n, 1.5, .05], [.5, 2.4, .05], [.22, 4.6, .05], [-.22, 4.6, .05], [-.5, 2.4, .05]], '#f1ecf4', [[.12, 1.4, 0], [.1, 4.6, 0], [2, 4.6, 0], [2, 1.4, 0]]);
    lapel(-1, '#54407a'); lapel(1, '#54407a'); g.both([[0, 2.2, .14], [-.34, 2.02, .14], [-.34, 2.42, .14]], '#e84a5f', '#4a1020', W); g.both([[0, 2.2, .14], [.34, 2.02, .14], [.34, 2.42, .14]], '#a92f4b', '#4a1020', W);
  } else if (who === 'dealer') { // white shirt, dark red waistcoat, bow tie
    two(torso(1.46, .42), '#ece6da', R);
    for (const d of [-1, 1]) two([[(n + .2) * d, 1.6, .06], [(n + .2) * d, 1.6, .06], [(n + .85) * d, 1.8, .06], [(n + .85) * d, 1.8, .06], [(n + .8) * d, 3, .06], [(n + .95) * d, 4.6, .06], [0, 4.6, .06], [0, 4.6, .06], [0, 2.95, .06], [0, 2.95, .06]], '#7a2434', R);
    for (const y of [3.2, 3.6]) g.fill([[-.05, y, .12], [0, y - .05, .12], [.05, y, .12], [0, y + .05, .12]], '#e0a53c');
    g.both([[0, 1.98, .14], [-.32, 1.82, .14], [-.32, 2.18, .14]], '#2a2230', '#0c0a10', W); g.both([[0, 1.98, .14], [.32, 1.82, .14], [.32, 2.18, .14]], '#2a2230', '#0c0a10', W);
  } else if (who === 'collector') {
    two(torso(1.46, .44), '#26313a', R);
    two([[-n, 1.44, .05], [0, 2.0, .05], [n, 1.44, .05], [.46, 2.3, .05], [.2, 4.6, .05], [-.2, 4.6, .05], [-.46, 2.3, .05]], '#e9e6df', [[.1, 1.3, 0], [.08, 4.6, 0], [2, 4.6, 0], [2, 1.3, 0]]);
    lapel(-1, '#33424d'); lapel(1, '#33424d'); g.both([[-.12, 1.88, .12], [.12, 1.88, .12], [.08, 2.06, .12], [.18, 3.4, .12], [0, 3.7, .12], [-.18, 3.4, .12], [-.08, 2.06, .12]], '#2f8f7f', '#0c2b2b', W);
  } else if (who === 'coats') { // a pink cardigan, a cream blouse and a name badge
    two(torso(1.5, .42), '#b8586f', R);
    two([[-n, 1.44, .05], [0, 1.9, .05], [n, 1.44, .05], [.52, 2.3, .05], [.3, 4.6, .05], [-.3, 4.6, .05], [-.52, 2.3, .05]], '#f3e7d2', R); lapel(-1, '#cc6c82'); lapel(1, '#cc6c82');
    for (let i = 0; i < 6; i++) { const a = i / 5 * Math.PI; g.both([[-.05, -.05], [.05, -.05], [.05, .05], [-.05, .05]].map(([x, y]) => [Math.cos(a) * .5 + x, 1.62 + Math.sin(a) * .4 + y, .14]), '#fff6e2', '#6b4a3a', W * .7); }
    g.both([[-1.16, 2.36, .1], [-1.16, 2.36, .1], [-.66, 2.4, .1], [-.66, 2.4, .1], [-.67, 2.62, .1], [-.67, 2.62, .1], [-1.17, 2.58, .1], [-1.17, 2.58, .1]], '#e0a53c', '#4a2c1c', W);
  } else if (who === 'cook') { // kitchen whites and a red neckerchief
    two(torso(1.36, .4), '#e9e2d4', R); g.line([[.36, 1.9, .1], [.42, 2.6, .1], [.4, 4.6, .1]], '#5a4a48', W);
    for (const y of [2.3, 2.75, 3.2]) for (const x of [-.36, .2]) g.both([[-.06, 0], [0, -.06], [.06, 0], [0, .06]].map(([a, b]) => [x + a, y + b, .12]), '#4a3a40', '#1b1524', W * .5);
    two([[-n - .1, 1.2, .1], [0, 1.5, .16], [n + .1, 1.2, .1], [n + .26, 1.6, .1], [0, 2.04, .16], [-n - .26, 1.6, .1]], k.scarf, R); g.both([[-.1, 1.86, .16], [.12, 1.84, .16], [.3, 2.36, .16], [.04, 2.2, .16], [-.22, 2.4, .16]], k.scarf, '#4a1020', W);
  } else if (who === 'allin') { // a high-collared black jacket with gold edges
    two(torso(1.44, .42), '#2a2436', R);
    for (const d of [-1, 1]) g.both([[.06, 2.1, .12], [.06, 2.1, .12], [n + .04, 1.16, .1], [n + .04, 1.16, .1], [n + .34, 1.3, .1], [n + .34, 1.3, .1], [n + .3, 1.9, .1], [.1, 2.5, .12]].map(([x, y, z]) => [x * d, y, z]), '#3b3350', '#0c0a10', W);
    for (const d of [-1, 1]) g.line([[.06 * d, 2.12, .13], [(n + .04) * d, 1.18, .11]], '#ffcf5a', .04); g.line([[0, 2.2, .13], [0, 4.6, .13]], '#e0a53c', .045);
  } else if (k.wear) k.wear({ g, two, torso, lapel, R, W, n });
  else {
    two(torso(1.4, .38), '#2c3f66', R); lapel(-1, '#38507f'); lapel(1, '#38507f');
    g.both([[-1.05, 2.5, .1], [-.85, 2.6, .1], [-.66, 2.5, .1], [-.7, 2.85, .1], [-.85, 3.0, .1], [-1.02, 2.85, .1]], '#ffd15c', '#5a3d08', W);
  }
  // screens catching the shoulders
  if (!(st.rim ?? 1)) return;
  c.save(); c.globalCompositeOperation = 'lighter'; c.beginPath(); g.trace([[n + .5, 1.72 + br, 0], [sw - .2, 1.92 + br, 0], [sw + .08, 2.46, 0], [sw + .22, 4.2, 0]]); c.strokeStyle = L.rim; c.globalAlpha = .18; c.lineWidth = .16 * g.s; c.stroke(); c.globalAlpha = .7; c.lineWidth = .04 * g.s; c.stroke();
  c.beginPath(); g.trace([[-n - .5, 1.72 + br, 0], [-sw + .2, 1.92 + br, 0], [-sw - .08, 2.46, 0], [-sw - .22, 4.2, 0]]); c.strokeStyle = L.rim2; c.globalAlpha = .4; c.lineWidth = .035 * g.s; c.stroke(); c.restore();
}
function hatBack() {}
function hatFront(g, L, W) { // a neat flat-brimmed hat
  const crown = [[-.86, -.86, .1], [-.86, -.86, .1], [-.82, -1.5, 0], [-.6, -1.78, 0], [0, -1.7, 0], [.6, -1.78, 0], [.82, -1.5, 0], [.86, -.86, .1], [.86, -.86, .1], [0, -.74, .5]], under = g.st.light === 'top', col = under ? '#4a5f6b' : '#33424d', s = mul(col, L.shade), i = mix(s, L.dark, .7);
  g.fill(crown, col); g.clip(crown, () => { g.fill(under ? [[-1, -1.38, 0], [0, -1.3, 0], [1, -1.38, 0], [1, -.5, 0], [-1, -.5, 0]] : [[.25, -2, 0], [.36, -.6, 0], [2, -.6, 0], [2, -2, 0]], s); g.fill([[-1, -1.08, .2], [0, -.96, .5], [1, -1.08, .2], [1, -.7, .2], [0, -.6, .5], [-1, -.7, .2]], '#2f8f7f'); }); g.line(crown, i, W, true);
  const brim = [[-1.42, -.8, .1], [-.7, -.98, .3], [0, -.92, .5], [.7, -.98, .3], [1.42, -.8, .1], [.8, -.66, .5], [0, -.58, .72], [-.8, -.66, .5]]; g.fill(brim, col); if (!under) g.clip(brim, () => g.fill([[.2, -1.2, .4], [.3, -.4, .4], [2, -.4, 0], [2, -1.2, 0]], s)); g.line(brim, i, W, true);
}
function capFront(g, L, W) {
  const col = '#22335a', s = mul(col, L.shade), i = mix(s, L.dark, .7);
  const crown = [[-.94, -.66, .1], [-.94, -.66, .1], [-1.2, -1.2, 0], [-.8, -1.52, 0], [0, -1.62, .1], [.8, -1.52, 0], [1.2, -1.2, 0], [.94, -.66, .1], [.94, -.66, .1], [0, -.72, .5]];
  g.fill(crown, col); g.clip(crown, () => { g.fill([[.3, -2, 0], [.4, -.5, 0], [2, -.5, 0], [2, -2, 0]], s); g.fill([[-1, -.92, .2], [0, -.94, .5], [1, -.92, .2], [1, -.5, .2], [0, -.55, .5], [-1, -.5, .2]], '#141d36'); }); g.line(crown, i, W, true);
  g.both([[-.86, -.66, .2], [0, -.72, .6], [.86, -.66, .2], [.6, -.42, .6], [0, -.36, .8], [-.6, -.42, .6]], '#10162a', i, W);
  g.both([[0, -1.34, .4], [.14, -1.22, .4], [.1, -1.04, .4], [0, -.98, .4], [-.1, -1.04, .4], [-.14, -1.22, .4]], '#ffd15c', '#5a3d08', W);
}

const shoulders = (who, k) => k.sw || { bigshot: 2.25, cop: 2.2, careful: 1.62, collector: 1.7 }[who] || 1.9;
function clothSh(col, L, st, ctx) { const sh = mix(mul(col, L.shade), L.dark, st.deep || .12); if (st.dots && !st.dots.has(sh)) st.dots.set(sh, st.dot(ctx, col, sh)); return sh; }
// a face lit from straight above: dark sockets, cheeks and jaw
function underLamp(g, len, skin, sh, F) {
  const mid = mix(skin, sh, .5);
  for (const d of [-1, 1]) {
    const side = [[1.2, -.6, 0], [.87, -.3, .1], [.83, .1, .15], [.76, .36, .22], [.66, .6, .3], [.52, .84, .34], [.34, 1.06, .36], [0, 1.2, .4], [0, len + .2, .2], [1.2, len + .2, 0]].map(([x, y, z]) => [x * d, y, z]);
    if (F.shade) { // a narrow edge at the temple, and the real shadow under the jaw
      const edge = [[1.2, -.7, 0], [.9, -.4, .05], [.86, 0, .1], [.83, .3, .12], [.74, .62, .2], [.58, .92, .28], [.3, 1.12, .34], [0, 1.22, .4], [0, len + .2, .2], [1.2, len + .2, 0]].map(([x, y, z]) => [x * d, y, z]);
      g.fill(edge, mix(skin, sh, F.edge)); continue;
    }
    g.shade(side, skin, sh, -.1 * d, -.05);
    g.fill([[.06, -.3, .5], [.36, -.4, .45], [.74, -.3, .3], [.7, -.1, .3], [.5, -.02, .4], [.26, -.02, .46], [.1, -.1, .5]].map(([x, y, z]) => [x * d, y, z]), mid);
  }

}
// ---------- arms and hands, on the table in front ----------
// Drawn in the same measurements as the body, so the two sheets line up.
// pose.hands moves them: [[out, down], [out, down]], left hand on the screen first, and the forearm follows.
// pose.drum lifts the fingertips one after another.
const SLEEVE = { bigshot: ['#c79a62', '#fff3df'], careful: ['#5d6e67', '#e8dcc8'], drunk: ['#3f5c8a', '#fff3df'], mentor: ['#3a2b55', '#fff3df'], dealer: ['#ece6da', '#fff3df'], collector: ['#26313a', '#e9e6df'], coats: ['#b8586f', '#f3e7d2'], cook: ['#e9e2d4', '#cfc4b2'], allin: ['#2a2436', '#e0a53c'] };
function arms(ctx, who, cx, cy, s, pose, light) {
  const L = Object.assign({}, NIGHT, light), st = L.style || STYLE, k = { ...CAST[who], ...(st.cast && st.cast[who]) }, P = { ...REST, ...pose }, topLit = st.light === 'top';
  const g = new Pen(ctx, cx - P.yaw * .1 * s, cy, s, { yaw: P.yaw * .25, st }), W = .024 * st.ink, sw = shoulders(who, k), big = k.hand || 1, c = ctx;
  if (k.tension) g.k6 = k.tension;
  const [col, cuff] = k.sleeve || SLEEVE[who], sleeveSh = clothSh(col, L, st, ctx), skin = mix(mul(k.skin, L.key), k.skin, .55), F = st.face || {}, skSh = mix(mul(k.skin, F.shade || L.shade), L.dark, F.deep ?? (st.deep || 0)), ink = mix(skSh, L.dark, st.inkMix ?? .72), clothInk = mix(sleeveSh, L.dark, st.inkMix ?? .75);
  c.save(); c.lineJoin = c.lineCap = 'round';
  for (const d of [-1, 1]) {
    const [hx, hy] = P.hands?.[d < 0 ? 0 : 1] || [0, 0], lift = i => (P.drum?.[d < 0 ? 0 : 1] || 0) && Math.max(0, Math.sin(P.drum[d < 0 ? 0 : 1] + i * .9)) * .09;
    g.warp = hx || hy ? (x, y) => { const w = clamp((sw + .1 - x * d) / (sw - .9), 0, 1) * clamp((y - 2.4) / .8, 0, 1); return [x + hx * w * d, y + hy * w]; } : null; // the shoulder stays put
    const far = d > 0 && !topLit, m = pts => pts.map(([x, y]) => [x * d, y, .1]);
    const sleeve = m([[sw - .42, 1.98], [sw - .1, 1.99], [sw + .13, 2.28], [sw + .3, 2.9], [sw + .34, 3.45], [sw + .14, 3.82], [sw - .4, 3.97], [1.1, 3.95], [.94, 3.9], [.94, 3.9], [.98, 3.42], [.98, 3.42], [sw - .6, 3.34], [sw - .34, 3.02], [sw - .3, 2.5]]);
    g.fill(sleeve, far ? sleeveSh : col);
    if (!far) g.clip(sleeve, () => g.shade(m([[sw + .6, 3.05], [sw + .05, 3.45], [sw - .4, 3.68], [1.2, 3.72], [.8, 3.7], [.8, 4.3], [sw + .6, 4.3]]), col, sleeveSh, 0, -.1));
    g.brush(m([[sw - .2, 3.1], [sw - .05, 3.3], [sw - .02, 3.5]]), clothInk, .035); g.brush(m([[sw - .34, 3.3], [sw - .2, 3.42], [sw - .16, 3.58]]), clothInk, .03);
    if (W) { const edge = m([[sw - .26, 1.96], [sw - .1, 1.99], [sw + .13, 2.28], [sw + .3, 2.9], [sw + .34, 3.45], [sw + .14, 3.82], [sw - .4, 3.97], [1.1, 3.95], [.94, 3.9]]), t = st.swell ? 1.5 : 1.1; g.line(edge, clothInk, W * t); g.line(m([[.98, 3.42], [sw - .6, 3.34], [sw - .34, 3.02], [sw - .3, 2.55]]), clothInk, W); }
    else g.brush(m([[sw - .6, 3.34], [sw - .36, 3.04], [sw - .3, 2.5]]), sleeveSh, .06);
    const h = pts => pts.map(([x, y]) => [((x - .9) * big + .9) * d, (y - 3.66) * big + 3.66, .1]);
    g.both(h([[1.0, 3.38], [.84, 3.41], [.81, 3.66], [.83, 3.92], [1.0, 3.96], [1.03, 3.66]]), far ? clothSh(cuff, L, st, ctx) : cuff, clothInk, W);
    // fingers first, the far one to the near one, then the back of the hand over them
    const sk = far ? skSh : skin, dark = mix(skSh, L.dark, .25), finger = (a, b, e, w) => { const up = [], dn = []; for (const [t, q] of [[0, 1], [.45, 1.04], [.8, .92], [1, .55]]) { const u = 1 - t, x = u * u * a[0] + 2 * u * t * b[0] + t * t * e[0], y = u * u * a[1] + 2 * u * t * b[1] + t * t * e[1]; up.push([x, y - w * q / 2]); dn.unshift([x, y + w * q / 2]); } g.both(h([...up, ...dn]), sk, ink, W * .85); };
    finger([.66, 3.5], [.44, 3.4], [.27, 3.49 - lift(0)], .15);
    finger([.62, 3.56], [.34, 3.46], [.13, 3.64 - lift(1)], .15); finger([.6, 3.65], [.3, 3.55], [.05, 3.75 - lift(2)], .155); finger([.6, 3.74], [.32, 3.67], [.09, 3.85 - lift(3)], .15); finger([.62, 3.82], [.42, 3.8], [.24, 3.92 - lift(4)], .13);
    const back = h([[.86, 3.45], [.7, 3.4], [.54, 3.45], [.47, 3.56], [.46, 3.7], [.5, 3.84], [.62, 3.91], [.86, 3.9]]);
    g.fill(back, sk); if (!far) g.clip(back, () => g.shade(h([[1, 3.78], [.7, 3.78], [.4, 3.84], [.4, 4.1], [1, 4.1]]), skin, skSh, 0, -.07));
    if (W) { g.line(h([[.84, 3.44], [.7, 3.4], [.56, 3.44]]), ink, W); g.line(h([[.53, 3.88], [.64, 3.915], [.84, 3.9]]), ink, W * 1.3); }
    for (const y of [3.56, 3.66, 3.76]) g.brush(h([[.52, y - .02], [.47, y + .02], [.51, y + .05]]), W ? ink : dark, .022);
    if (who === 'bigshot' && d > 0) { g.both(h([[.36, 3.54], [.43, 3.54], [.44, 3.68], [.37, 3.69]]), '#ffcf5a', '#5a3d08', W * .7); }
    if (who === 'careful') for (const [x, y] of [[.16, 3.62], [.09, 3.74], [.13, 3.84], [.27, 3.915]]) g.fill(h([[x + .04, y - .035], [x - .04, y - .005], [x - .045, y + .03], [x + .03, y + .035]]), '#b8434f');
    if (st.rim ?? 1) { c.save(); c.globalCompositeOperation = 'lighter'; c.beginPath(); g.trace(topLit ? m([[sw - .6, 3.36], [1.3, 3.41], [1.02, 3.43]]) : m([[sw + .06, 2.26], [sw + .23, 2.9], [sw + .27, 3.4]])); c.strokeStyle = topLit || d > 0 ? L.rim : L.rim2; c.globalAlpha = .7; c.lineWidth = (d > 0 ? .055 : .035) * s * (st.rim ?? 1); c.stroke(); c.restore(); }
  }
  c.restore();
}
root.People = { person, arms, shoulders, Pen, CAST, REST, NIGHT, mix, mul, lerp, clamp, sym };
})(self);
