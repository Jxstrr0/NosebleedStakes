// The look Kelbo picked, "Lit glass": every colour and light in one place. docs/art-style.md says why.
export const PAINT = {
  ink: '#020504', dark: '#030605', steps: [40, 120, 255], // shapes that aren't glass go smoothly between these three
  glass: '#04110e', edge: '#d8fff0', line: '#c9f5e6', rail: '#0c1110', seat: '#18211f', brass: '#9fd6c5', brassDark: '#010303',
  sky: ['#020606', '#071614', '#123029'], city: [['#0a1a18', '#8fd6c4'], ['#071311', '#e8dcc0'], ['#040b0a', '#c9efe4']],
  dawn: ['#28404a', '#8fa9a4', '#f0d9b8'], dawnCity: [['#4c6563', '#f3e9d2'], ['#33494a', '#ffe9c4'], ['#1c2c2d', '#d9efe6']], moon: '#eafff6', sun: '#fff2d6', drape: '#1b2a27', floor: '#030706', camera: '#26322f', lens: '#d3203a',
  glow: '#eafff6', card: '#f4f8f6', red: '#ff5468', black: '#0b1412', back: '#0b1f1a', backLine: '#96f0d2',
  chips: [['#eafff6', '#16624f'], ['#0f5a48', '#c9ffee'], ['#1b2624', '#8fe3c8']],
  fill: ['#9fc4bd', '#1c3a34', .75], lamp: ['#eef6f2', 78],
};
// The same light, for the people. `key` to `style` are for the drawing each one's clothes come from (people.js); `solid`
// is how light falls on their shapes (solid.js): where it comes from, four tones from dark to lit, and the cool edge from the glass.
export const LAMP = { key: '#eef6f2', rim: '#dff9ef', rim2: '#dff9ef', shade: '#4c5c5a', dark: '#0b1413', style: { ink: 1, light: 'top', mid: true, deep: .18, rim: .8,
  face: { shade: '#8a5a4c', deep: .1, edge: .45, socket: .16, lip: .55, lash: .036 } }, // skin has its own warm shadow. Purple around the eyes looked like makeup
  solid: { from: '0., .62, .78', soft: '.2', tones: ['.055, .085, .085', '.23, .28, .28', '.66, .70, .68', '1., 1., .97'], edge: '.13, .22, .20', ink: '.45' } };
