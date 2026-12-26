// Everything you hear: cards, chips, the room, and the lounge band. Nothing plays until your first tap, because
// phones don't allow it, and nothing here can stop the game: if a sound won't load, you just don't hear it.
const KEY = 'nosebleeds-sound', EFFECTS = ['fold', 'shuffle', 'shove', 'rake', 'knock', 'camera', 'slide', 'peel', 'fan',
  'allin', 'tension', 'spin', 'wobble', 'bigwin', 'beaten', 'broke', 'goal']; // the big moments
// The sounds you hear most have a few versions each (chip.mp3, chip2.mp3, ...), and the same one never plays twice in a row.
const SEVERAL = { deal: 4, flip: 3, chip: 4, chips: 3 }, last = {};
for (const [name, n] of Object.entries(SEVERAL)) for (let i = 1; i <= n; i++) EFFECTS.push(i > 1 ? name + i : name);
function version(name) {
  const n = SEVERAL[name]; if (!n) return name; const i = last[name] === undefined ? Math.floor(Math.random() * n) : (last[name] + 1 + Math.floor(Math.random() * (n - 1))) % n;
  last[name] = i; return i ? name + (i + 1) : name;
}
const BAND = [1, 2, 3, 4].map(n => `lounge${n}`), QUIET = { band: .3, room: .5 };
let ctx = null, all, on = true, tune = Math.floor(Math.random() * BAND.length), started = false;
const loaded = {}, playing = {};
// How loud each kind is, 0 to 1. Voices used to have only a switch of their own, so if you'd turned them off they start silent.
const VOLUME = 'nosebleeds-volume', volumes = { music: 1, effects: 1, voices: 1 }, buses = {}, loud = v => v * v; // ears hear the bottom half of a plain slider as nearly full
try { on = localStorage.getItem(KEY) !== 'off'; if (localStorage.getItem('nosebleeds-voices') === 'off') volumes.voices = 0; const kept = JSON.parse(localStorage.getItem(VOLUME)); for (const k in volumes) if (kept?.[k] >= 0 && kept[k] <= 1) volumes[k] = kept[k]; } catch { /* private window: starts on */ }

const load = async name => ctx.decodeAudioData(await (await fetch(`sounds/${name}.mp3`)).arrayBuffer());
function start() {
  const Audio = window.AudioContext || window.webkitAudioContext; if (!Audio) return;
  ctx = new Audio(); all = ctx.createDynamicsCompressor(); all.threshold.value = -8; all.ratio.value = 12; all.connect(ctx.destination); // stops a pile of chips from crackling
  for (const k in volumes) { buses[k] = ctx.createGain(); buses[k].gain.value = loud(volumes[k]); buses[k].connect(all); }
  for (const n of EFFECTS) load(n).then(b => { loaded[n] = b; }, () => {});
}
function source(buffer, volume, kind = 'effects') { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buffer; g.gain.value = volume; s.connect(g).connect(buses[kind]); return s; }
async function background() {
  if (started) return; started = true;
  load('room').then(b => { const s = source(b, QUIET.room); s.loop = true; s.loopStart = .25; s.loopEnd = 18.75; s.start(0, .25); }, () => {}); // the file repeats every 18.5 seconds
  band();
}
// One tune at a time, with a few quiet seconds between them. Each is unpacked only when it's needed, to spare the phone's memory.
let resting = false; // the music is turned right down, so nothing is fetched until it comes back up
async function band() {
  if (!volumes.music) { resting = true; return; }
  try { const s = source(await load(BAND[tune++ % BAND.length]), QUIET.band, 'music'); s.onended = band; s.start(ctx.currentTime + 3); } catch { /* no music tonight */ }
}

// Play one sound. `late` is seconds from now. Each one comes out slightly different, so repeats don't sound like a machine.
export function play(name, late = 0, volume = 1) {
  if (!on || ctx?.state !== 'running') return; name = version(name); if (!loaded[name]) return;
  const s = source(loaded[name], volume * (.85 + Math.random() * .3)); s.playbackRate.value = .94 + Math.random() * .12; s.start(ctx.currentTime + late); playing[name] = s;
}
// Cut a long one short, for when a tap has skipped past what it was for.
export function hush(name) { try { playing[name]?.stop(); } catch { /* already over */ } delete playing[name]; }

// A spoken line, for voices.js. It resolves when the line ends, and an empty name stops whoever is talking.
const spoken = {}; let speaking = null;
export const fetchVoice = file => spoken[file] ??= fetch(file).then(r => { if (!r.ok) throw r; return r.arrayBuffer(); }).catch(() => { delete spoken[file]; });
export async function playVoice(file, still = () => true) {
  try { speaking?.stop(); } catch { /* already done */ } speaking = null; if (!file || !on || ctx?.state !== 'running') return;
  try {
    const buffer = await ctx.decodeAudioData((await fetchVoice(file)).slice(0)); if (!still() || !on) return; // unpacking uses up the file, so it gets a copy
    const s = speaking = source(buffer, 1, 'voices'); await new Promise(done => { s.onended = done; s.start(); });
  } catch { /* a quiet moment instead */ }
}

const settle = () => { if (!ctx) return; if (on && !document.hidden) ctx.resume().then(background, () => {}); else ctx.suspend(); };
export const sound = {
  get on() { return on; },
  set on(yes) { on = yes; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* not remembered */ } if (on && !ctx) start(); settle(); },
  get volumes() { return { ...volumes }; },
  setVolume(kind, v) { volumes[kind] = v; if (resting && volumes.music) { resting = false; band(); } if (buses[kind]) buses[kind].gain.setTargetAtTime(loud(v), ctx.currentTime, .03); try { localStorage.setItem(VOLUME, JSON.stringify(volumes)); } catch { /* not remembered */ } },
  get state() { return { on, context: ctx?.state, loaded: Object.keys(loaded).length, started }; }, // for the tests that play in a browser
};
// Any tap starts it, and starts it again if the phone cut it off for a call.
addEventListener('click', () => { if (!on || ctx?.state === 'running') return; if (!ctx) start(); settle(); }, true);
document.addEventListener('visibilitychange', settle); // silent when you leave
