// Everybody in every seat, resting and moving, on a phone and in a wide window: nobody may touch the dealer or the person
// beside them, and the two at the ends may only cover a little of whoever is behind them, never a face.
import test from 'node:test';
import assert from 'node:assert/strict';
import { VOICES } from '../looks.js';
import { openChrome, skip } from './chrome.js';

// Runs inside the page. Lays each person's real drawing, seen from the camera, on a grid of 4-dot squares.
async function trySeats([people, w, h, inset]) {
  while (!window.nosebleeds) await new Promise(ok => setTimeout(ok, 25));
  const { room } = nosebleeds, canvas = document.querySelector('#room'), found = []; let t = 1000;
  room.draw = () => {}; const { step } = room; room.step = () => {}; // the test runs the clock
  Object.assign(canvas.style, { position: 'fixed', width: `${w}px`, height: `${h}px` }); await new Promise(ok => setTimeout(ok, 100)); room.lobby = false; room.inset = inset;
  const go = s => { for (let i = 0; i < s * 20; i++) step(.05, t += .05); };
  const shape = i => { const p = room.sitters[i], on = new Set(), face = new Set();
    for (const m of [p.body, p.arms]) { const c = m.pen.canvas, all = m.pen.getImageData(0, 0, c.width, c.height).data, unit = c.width / 5.5;
      for (let y = 0; y < c.height; y += 6) for (let x = 0; x < c.width; x += 6) if (all[(y * c.width + x) * 4 + 3] > 120) {
        const at = room.place(m.position.x + (x / c.width - .5) * m.scale.x, m.position.y + (.5 - y / c.height) * m.scale.y, m.position.z), key = `${at[0] >> 2},${at[1] >> 2}`; on.add(key); if (m === p.body && y < unit * 3.2) face.add(key); } }
    return { on, face }; };
  const both = (a, b) => [...a].filter(k => b.has(k)).length;
  room.seat(room.HOUSE, 'dealer');
  for (const who of people) {
    for (const i of [1, 2, 3]) room.seat(i, who); go(.6);
    for (const act of ['', 'bet', 'shove', 'fold', 'peek', 'rake', 'pitch', 'settle']) {
      if (act) for (const i of [1, 2, 3, 4]) room.gesture(i, act);
      for (let k = 0; k < (act ? 3 : 1); k++) { if (act) go(.2); const [, left, beside, right, dealer] = [0, 1, 2, 3, 4].map(i => i && shape(i));
        if (both(beside.on, dealer.on)) found.push(`${who} beside the dealer, ${act || 'resting'}: they touch`);
        if (both(left.on, dealer.on)) found.push(`${who} at the left end, ${act || 'resting'}: covers the dealer`);
        if (both(right.on, beside.face)) found.push(`${who} at the right end, ${act || 'resting'}: covers a face`);
        if (both(right.on, beside.on) > beside.on.size * .08) found.push(`${who} at the right end, ${act || 'resting'}: covers ${Math.round(both(right.on, beside.on) / beside.on.size * 100)}% of who's beside them`); }
      go(1.4);
    }
  }
  return found;
}

test('nobody runs into anybody, whoever sits where', { skip, timeout: 300000 }, async t => {
  const visit = await openChrome(t), people = Object.keys(VOICES).filter(w => w !== 'dealer');
  const jobs = [[390, 844, 90], [440, 956, 90], [1400, 800, 0], [1920, 1000, 0], [1024, 768, 0]].flatMap(size => [people.slice(0, 8), people.slice(8)].map(some => [some, ...size]));
  await Promise.all([1, 2, 3].map(async () => { for (let job; job = jobs.shift();) assert.deepEqual(await visit(`${job.slice(1)}`, null, '', trySeats, job), [], `in a window ${job[1]} by ${job[2]}`); }));
});
