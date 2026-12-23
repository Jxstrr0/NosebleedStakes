// The styles being compared. Everything a style changes is in its entry here; the seats, camera,
// people and cards are the same for all of them. Colours are the room's paint, `people` goes to people.js.
const W = self.People;

// Printed dots for shadows on people. The pitch matches the dots the room uses.
const dotTile = pitch => (ctx, lit, sh) => {
  const n = Math.round(pitch * 1.414), c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d');
  x.fillStyle = sh; x.fillRect(0, 0, n, n); x.fillStyle = W.mix(sh, lit, .62);
  for (const [a, b] of [[0, 0], [n, 0], [0, n], [n, n], [n / 2, n / 2]]) { x.beginPath(); x.arc(a, b, n * .2, 0, 7); x.fill(); }
  return ctx.createPattern(c, 'repeat');
};

const house = {
  name: 'House look', ink: 1, inkCol: '#160b1e', steps: [70, 165, 255],
  felt: '#0f6266', wall: '#5c2650', column: '#7b3560', rail: '#7c2f30', curtain: '#a3223f', wood: '#5b2527', slot: '#3a2a78', shade3d: '#1f6b63', brass: '#e0a53c', brassDark: '#8a4f2e',
  sky: ['#141a4a', '#4b2a78', '#d8577a'], city: [['#5a3277', '#ffb27a'], ['#33205a', '#ffd27a'], ['#1b1238', '#6ff0e4']], glow: '#fff0c2', card: '#fffaf0', red: '#c5283d', black: '#1b1524',
  under: '#0a3f40', hemi: ['#7a63b8', '#3a1838', 1.5], lamp: ['#ffd9a0', 95], teal: ['#38e0d2', 30], pink: ['#ff4f7b', 24],
  people: { rim: '#38e0d2', rim2: '#ff4f7b', key: '#ffd9a0', shade: '#7a5f9e', dark: '#151226', style: { ink: 1 } },
};

const make = o => ({ ...house, ...o, people: { ...house.people, ...o.people, style: { ...house.people.style, ...o.people?.style } } });

export const STYLES = {
  house,

  ink: make({
    name: 'Bold ink', ink: 2.3, inkCol: '#0b0714', brushy: true, steps: [40, 150, 255],
    felt: '#0d6f6d', wall: '#6d1f4a', column: '#8d2f58', rail: '#a3302f', slot: '#33249a', curtain: '#c4203f',
    sky: ['#0d1038', '#3a1d6c', '#e2476f'], city: [['#46246a', '#ffb27a'], ['#1c1140', '#ffd27a'], ['#0b0714', '#6ff0e4']],
    under: '#0b0714',
    people: { shade: '#4a3560', dark: '#0b0714', style: { ink: 2.1, swell: true, brush: 1.35, deep: .5, inkMix: 1, hairInk: '#07040d', rim: 1.25 } },
    // shadows in the room drop to ink
    finish: 'if (lv < .42) o = mix(vec3(.004, .002, .008), base * .16, .45);',
  }),

  shapes: make({
    name: 'No lines', ink: 0, steps: [105, 175, 255],
    felt: '#1a7f78', wall: '#6e3160', column: '#93456f', rail: '#a8453f', curtain: '#c23a55', slot: '#4a3a96', wood: '#6e3038', shade3d: '#2a8478', brass: '#f0b851', brassDark: '#b8733a',
    sky: ['#2a2468', '#7a3c86', '#f58a7a'], city: [['#7b4590', '#ffc48e'], ['#523074', '#ffdc92'], ['#35205a', '#8af2e4']],
    under: '#11605f', cardEdge: '#b7a3b4', card: '#f1e8dc', hemi: ['#9a80d0', '#5a2850', 1.7],
    people: { shade: '#8f6fae', dark: '#2a1c44', style: { ink: 0, mid: true, brush: .95, rim: .8, inkMix: .5, hairInk: '#2a1c44' } },
  }),

  paint: make({
    name: 'Painted', ink: .8, inkCol: '#4a1f33', steps: [90, 170, 255],
    felt: '#1c6a5c', wall: '#6a2c44', column: '#8a4150', rail: '#8c3b2c', curtain: '#a8323c', slot: '#3d3a78', wood: '#64302a', brass: '#e2a94a', brassDark: '#9a5a30',
    sky: ['#1c2550', '#5d3a72', '#e8825f'], city: [['#6a4074', '#ffc07e'], ['#432c5c', '#ffd58a'], ['#2a2044', '#9fe0cc']],
    under: '#124a40', card: '#fbf0da', red: '#b93a35', black: '#33222e', hemi: ['#8a72a8', '#4a2434', 1.6], lamp: ['#ffd090', 98], teal: ['#5fd0b8', 24], pink: ['#ff7a6a', 22],
    people: { key: '#ffd090', rim: '#7fe0c8', rim2: '#ff8a70', shade: '#8a6488', dark: '#3a1a2c', style: { ink: .85, mid: true, inkMix: .55, hairInk: '#2a1420', rim: .9 } },
    post: `
      vec2 q = px / dpr;
      vec2 s = vec2(q.x * .8 + q.y * .6, -q.x * .6 + q.y * .8);
      // edges drag a little along slanted strokes
      vec2 off = (vec2(.8, -.6) * (fbm(vec2(s.x * .05, s.y * .16)) - .5) * 2.3 + vec2(.6, .8) * (fbm(vec2(s.x * .14 + 40., s.y * .4)) - .5) * 1.3) * dpr;
      // then each spot takes the calmest patch of colour beside it, which is what a flat brush does
      vec3 best = vec3(0.); float low = 1e3;
      for (int k = 0; k < 4; k++) { vec2 d = vec2(k < 2 ? 1. : -1., k == 0 || k == 2 ? 1. : -1.); vec3 m = vec3(0.), m2 = vec3(0.);
        for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) { vec3 v = tex(px + off + d * vec2(i, j) * .5 * dpr); m += v; m2 += v * v; }
        m /= 16.; float e = dot(m2 / 16. - m * m, vec3(1.)); if (e < low) { low = e; best = m; } }
      vec3 c = best;
      // uneven paint and a bit of paper
      float st = fbm(vec2(s.x * .025 + 9., s.y * .3)), wash = fbm(q * .018 + 3.), gr = noise(q * 1.7) * .6 + noise(q * 3.1) * .4;
      c *= .82 + .2 * st + .18 * wash; c += (gr - .5) * .05; c *= vec3(1.06, 1.01, .94);
      return c;`,
  }),

  lamp: make({
    name: 'Under the lamp', steps: [40, 120, 255], inkCol: '#0c0a10',
    felt: '#124a38', wall: '#2c1622', column: '#3a1c26', rail: '#7a3324', curtain: '#7a1f2a', slot: '#2a2a50', wood: '#4a231c', shade3d: '#2a5a3a', brass: '#e0a53c', brassDark: '#4a2c1c',
    sky: ['#070a1a', '#121230', '#3a2038'], city: [['#17152e', '#a8683c'], ['#100f22', '#b07c3c'], ['#0a0918', '#9a6636']],
    under: '#0c3222', glow: '#fff3c4', cone: true, hemi: ['#4a4a72', '#241820', .8], lamp: ['#ffcb80', 118], teal: ['#4a7ab0', 7], pink: ['#c05a3a', 6],
    people: { key: '#ffd08a', rim: '#ffdf9a', rim2: '#ffdf9a', shade: '#5c4a5e', dark: '#120d18', style: { light: 'top', mid: true, deep: .18, rim: .8 } },
  }),

  print: make({
    name: 'Old print', ink: 1.35, inkCol: '#1c1230', steps: [70, 165, 255],
    felt: '#1f8a80', wall: '#7a2f62', column: '#a0456e', rail: '#c2453c', curtain: '#cf3a4c', slot: '#4a3a9a', wood: '#7a3440', shade3d: '#1f8a80', brass: '#f2b43c', brassDark: '#c07a30',
    sky: ['#2b2a72', '#7a3c86', '#ef7d6c'], city: [['#7a4088', '#ffd08a'], ['#4c2c74', '#ffd98a'], ['#2b1c52', '#8fe8d4']],
    under: '#12484a', card: '#fff3d8', hemi: ['#8a72c8', '#4a2048', 1.6],
    people: { rim: '#8af0dc', shade: '#7a4f90', dark: '#1c1230', style: { ink: 1.35, inkMix: .9, hairInk: '#1c1230', deep: .1, rim: .7, dotted: dotTile } },
    finish: `{ // flat colour, with dots that grow where the light drops
      float k = clamp((1.15 - lv) / .95, 0., 1.); vec2 g = mat2(.7071, -.7071, .7071, .7071) * gl_FragCoord.xy / pitch;
      vec2 f = fract(g) - .5; float d = length(f), r = mix(0., .62, k);
      vec3 hi = base * 1.12, lo = base * vec3(.26, .2, .42); o = mix(hi, lo, k < .06 ? 0. : 1. - smoothstep(r - .05, r + .05, d)); }`,
    post: `
      vec2 q = px / dpr;
      // the red and the blue plates are a hair out of line, on cream paper
      vec3 a = tex(px), c = vec3(tex(px + vec2(1.1, .5) * dpr).r, a.g, tex(px - vec2(.9, .6) * dpr).b);
      float gr = noise(q * 2.3) * .6 + noise(q * .9 + 7.) * .4;
      c = c * vec3(.96, .925, .83) + vec3(.05, .035, .055); c += (gr - .5) * .06; return c;`,
  }),

  faces: make({
    name: 'Bigger characters', ink: 1.25,
    people: { style: { ink: 1.3, brush: 1.1, cast: {
      // Dominic is a block, Renata a blade, Terry a balloon
      bigshot: { jaw: 1.08, chin: .82, neck: 1.0, len: 1.34, browW: .16, eyeW: .17, noseW: 1.5, sw: 2.6, hand: 1.18, tension: 10, warp: (x, y) => [x * (1 + .17 * Math.max(0, Math.min(1, (y + .5) / 1.2))), y < -.5 ? -.5 + (y + .5) * .86 : y] },
      careful: { jaw: .62, chin: .2, neck: .3, neckLen: 0, len: 1.4, browW: .075, eyeW: .25, noseW: .72, sw: 1.42, hand: .92, tension: 9, warp: (x, y) => [x * (y > 0 ? 1 - .1 * Math.min(1, y) : 1), y < 0 ? y * 1.1 : y] },
      drunk: { jaw: .92, chin: .56, neck: .5, len: 1.18, browW: .07, eyeW: .225, noseW: 1.62, sw: 1.98, tension: 5, warp: (x, y) => [x * (1 + .11 * Math.exp(-((y - .35) ** 2) / .3)), y < -.6 ? -.6 + (y + .6) * 1.1 : y] },
    } } },
  }),
};
