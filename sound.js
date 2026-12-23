// Everything you hear: cards, chips, the room, and the lounge band. Nothing plays until your first tap, because
// phones don't allow it, and nothing here can stop the game: if a sound won't load, you just don't hear it.
const KEY = 'nosebleeds-sound', EFFECTS = ['deal', 'deal2', 'flip', 'fold', 'shuffle', 'chip', 'chips', 'shove', 'rake', 'knock', 'camera'];
const BAND = [1, 2, 3, 4].map(n => `lounge${n}`), QUIET = { band: .3, room: .5 };
let ctx = null, all, on = true, tune = Math.floor(Math.random() * BAND.length), started = false;
const loaded = {};
try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* private window: starts on */ }

const load = async name => ctx.decodeAudioData(await (await fetch(`sounds/${name}.mp3`)).arrayBuffer());
function start() {
  const Audio = window.AudioContext || window.webkitAudioContext; if (!Audio) return;
  ctx = new Audio(); all = ctx.createDynamicsCompressor(); all.threshold.value = -8; all.ratio.value = 12; all.connect(ctx.destination); // stops a pile of chips from crackling
  for (const n of EFFECTS) load(n).then(b => { loaded[n] = b; }, () => {});
}
function source(buffer, volume) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buffer; g.gain.value = volume; s.connect(g).connect(all); return s; }
async function background() {
  if (started) return; started = true;
  load('room').then(b => { const s = source(b, QUIET.room); s.loop = true; s.loopStart = .25; s.loopEnd = 18.75; s.start(0, .25); }, () => {}); // the file repeats every 18.5 seconds
  band();
}
// One tune at a time, with a few quiet seconds between them. Each is unpacked only when it's needed, to spare the phone's memory.
async function band() {
  try { const s = source(await load(BAND[tune++ % BAND.length]), QUIET.band); s.onended = band; s.start(ctx.currentTime + 3); } catch { /* no music tonight */ }
}

// Play one sound. `late` is seconds from now. Each one comes out slightly different, so repeats don't sound like a machine.
export function play(name, late = 0, volume = 1) {
  if (!on || ctx?.state !== 'running' || !loaded[name]) return;
  const s = source(loaded[name], volume * (.85 + Math.random() * .3)); s.playbackRate.value = .94 + Math.random() * .12; s.start(ctx.currentTime + late);
}

// A spoken line, for voices.js. It resolves when the line ends, and an empty name stops whoever is talking.
const spoken = {}; let speaking = null;
export const fetchVoice = file => spoken[file] ??= fetch(file).then(r => { if (!r.ok) throw r; return r.arrayBuffer(); }).catch(() => { delete spoken[file]; });
export async function playVoice(file, still = () => true) {
  try { speaking?.stop(); } catch { /* already done */ } speaking = null; if (!file || !on || ctx?.state !== 'running') return;
  try {
    const buffer = await ctx.decodeAudioData((await fetchVoice(file)).slice(0)); if (!still() || !on) return; // unpacking uses up the file, so it gets a copy
    const s = speaking = source(buffer, 1); await new Promise(done => { s.onended = done; s.start(); });
  } catch { /* a quiet moment instead */ }
}

const settle = () => { if (!ctx) return; if (on && !document.hidden) ctx.resume().then(background, () => {}); else ctx.suspend(); };
export const sound = {
  get on() { return on; },
  set on(yes) { on = yes; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* not remembered */ } if (on && !ctx) start(); settle(); },
  get state() { return { on, context: ctx?.state, loaded: Object.keys(loaded).length, started }; }, // for the tests that play in a browser
};
// Any tap starts it, and starts it again if the phone cut it off for a call.
addEventListener('click', () => { if (!on || ctx?.state === 'running') return; if (!ctx) start(); settle(); }, true);
document.addEventListener('visibilitychange', settle); // silent when you leave
