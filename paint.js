// The look Kelbo picked, "Under the lamp": every colour and light in one place. docs/art-style.md says why.
export const PAINT = {
  ink: '#0c0a10', steps: [40, 120, 255],                  // the 3D room is lit in three flat steps
  felt: '#124a38', weave: '#16533f', line: '#d9a441', under: '#0c3222', rail: '#6a2a22', stitch: '#d98a5c', track: '#5a3420', steel: '#8d8a98', wood: '#4a231c',
  wall: '#2c1622', column: '#3a1c26', curtain: '#7a1f2a', slot: '#2a2a50', screen: '#8a7a70', carpet: ['#1c0f1a', '#331a26'],
  brass: '#e0a53c', brassDark: '#4a2c1c', shade: '#2a5a3a', glow: '#fff3c4', beam: '#ffce86',
  sky: ['#070a1a', '#121230', '#3a2038'], city: [['#17152e', '#a8683c'], ['#100f22', '#b07c3c'], ['#0a0918', '#9a6636']],
  dawn: ['#3b3a6a', '#c9717a', '#f6b76a'], dawnCity: [['#7a4a5c', '#ffd9a0'], ['#5c3850', '#f0b070'], ['#3e2840', '#d8905c']], moon: '#fff0d0', sun: '#ffe2a0', drape: '#4a4460', camera: '#5a5468', lens: '#7a1f2a',
  card: '#fffaf0', red: '#c5283d', black: '#1b1524', back: '#9c2743', backLine: '#e2716f',
  chips: [['#c5283d', '#fff3df'], ['#1c1a33', '#ffc857'], ['#2c7fb8', '#fff3df']],
  fill: ['#4a4a72', '#241820', .8], lamp: ['#ffcb80', 118], right: ['#4a7ab0', 7], left: ['#c05a3a', 6],
};
// The same lamp, for the drawn people.
export const LAMP = { key: '#ffd08a', rim: '#ffdf9a', rim2: '#ffdf9a', shade: '#5c4a5e', dark: '#120d18', style: { ink: 1, light: 'top', mid: true, deep: .18, rim: .8,
  face: { shade: '#8a5a4c', deep: .1, edge: .45, socket: .16, lip: .55, lash: .036 } } }; // skin has its own warm shadow. Purple around the eyes looked like makeup
