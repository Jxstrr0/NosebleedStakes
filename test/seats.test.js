// Everybody in every seat, resting and moving, on a phone and in a wide window: nobody may touch the dealer or the person
// beside them, and the two at the ends may only cover a little of whoever is behind them, never a face.
import test from 'node:test';
import assert from 'node:assert/strict';
import { VOICES } from '../looks.js';
import { openChrome, skip } from './chrome.js';

// Runs inside the page. Lays each person's real shape, seen from the camera, on a grid.
async function trySeats([people, w, h, inset]) {
  while (!window.nosebleeds) await new Promise(ok => setTimeout(ok, 25));
  const { room } = nosebleeds, canvas = document.querySelector('#room'), found = []; let t = 1000;
  room.draw = () => {}; const { step } = room; room.step = () => {}; // the test runs the clock
  Object.assign(canvas.style, { position: 'fixed', width: `${w}px`, height: `${h}px` }); await new Promise(ok => setTimeout(ok, 100)); room.lobby = false; room.inset = inset;
  const go = s => { for (let i = 0; i < s * 20; i++) step(.05, t += .05); };
  // Every corner of their shape that's above the table, on a grid. Squares grow with the window, so a body leaves no gaps in it.
  const size = Math.max(4, h / 130), shape = i => { const { model } = room.sitters[i], mesh = model.all.children.find(o => o.isSkinnedMesh), { skinIndex: bone, info: kind } = mesh.geometry.attributes, v = mesh.position.clone(), on = new Set(), face = new Set(); model.all.updateMatrixWorld(true);
    for (let n = 0; n < bone.count; n++) { mesh.getVertexPosition(n, v).applyMatrix4(mesh.matrixWorld); if (v.y < .1) continue; const at = room.place(v.x, v.y, v.z), key = `${Math.floor(at[0] / size)},${Math.floor(at[1] / size)}`; on.add(key); if (bone.getX(n) === 1) face.add(key); if (kind.getX(n) === 1 && (at[0] < 0 || at[0] > w)) face.out = true; }
    return { on, face }; };
  const both = (a, b) => [...a].filter(k => b.has(k)).length;
  room.seat(room.HOUSE, 'dealer');
  for (const who of people) {
    for (const i of [1, 2, 3]) room.seat(i, who); go(.6);
    for (const act of ['', 'bet', 'shove', 'fold', 'peek', 'rake', 'pitch', 'settle']) {
      if (act) for (const i of [1, 2, 3, 4]) room.gesture(i, act);
      for (let k = 0; k < (act ? 3 : 1); k++) { if (act) go(.2); const [, left, beside, right, dealer] = [0, 1, 2, 3, 4].map(i => i && shape(i));
        if (left.face.out || right.face.out) found.push(`${who} at an end, ${act || 'resting'}: face off the edge of the screen`);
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
