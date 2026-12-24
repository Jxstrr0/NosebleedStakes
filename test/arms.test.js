// Everybody's arms, in every seat: hands rest on the glass and out of their own chips, elbows never go through the table,
// an arm never comes apart, and nothing jumps, even when one move cuts into another.
import test from 'node:test';
import assert from 'node:assert/strict';
import { VOICES } from '../looks.js';
import { openChrome, skip } from './chrome.js';

async function tryArms([people, w, h, inset]) {
  while (!window.nosebleeds) await new Promise(ok => setTimeout(ok, 25));
  const { room } = nosebleeds, canvas = document.querySelector('#room'), found = new Set(); let t = 1000, last = {};
  room.draw = () => {}; const { step } = room; room.step = () => {}; // the test runs the clock
  Object.assign(canvas.style, { position: 'fixed', width: `${w}px`, height: `${h}px` }); await new Promise(ok => setTimeout(ok, 100)); room.lobby = false; room.inset = inset; room.seat(room.HOUSE, 'dealer');
  const at = (all, b) => { all.updateMatrixWorld(true); return b.getWorldPosition(b.position.clone()); };
  for (const who of people) {
    for (const i of [1, 2, 3]) room.seat(i, who); last = {}; for (let n = 0; n < 6; n++) step(.05, t += .05);
    const look = (act, still) => { for (const i of [1, 2, 3]) { const { model, seat } = room.sitters[i], { all } = model, bones = all.children.filter(b => b.isBone), size = all.scale.x;
      [2, 12].forEach((b, side) => { const shoulder = at(all, bones[b]), elbow = at(all, bones[b + 4]), wrist = at(all, bones[b + 5]), what = `${who}, seat ${i}, ${act}`;
        if (elbow.y < .1 * size || wrist.y < .1 * size) found.add(`${what}: an arm goes through the glass`);
        if (Math.abs(shoulder.distanceTo(elbow) / size - 1.85) > .02 || Math.abs(elbow.distanceTo(wrist) / size - 1.75) > .02) found.add(`${what}: an arm comes apart`);
        if (still && seat.stack.some(([x, z]) => Math.hypot(wrist.x - x, wrist.z - z) < .15)) found.add(`${what}: a hand rests in the chips`);
        const was = last[`${i}${side}`]; if (was && wrist.distanceTo(was) / size > .42) found.add(`${what}: a hand jumps`); last[`${i}${side}`] = wrist; }); } };
    look('resting', true);
    for (const act of ['bet', 'shove', 'knock', 'fold', 'peek', 'rake', 'settle', 'drum']) { for (const i of [1, 2, 3]) room.gesture(i, act); for (let n = 0; n < 40; n++) { step(1 / 60, t += 1 / 60); look(act); } } // the next one starts before some have finished
  }
  return [...found];
}

test('arms bend, rest and reach like arms', { skip, timeout: 300000 }, async t => {
  const visit = await openChrome(t), people = Object.keys(VOICES).filter(w => w !== 'dealer');
  await Promise.all([[390, 844, 90], [1400, 800, 0]].map(async size => assert.deepEqual(await visit(`${size}`, null, '', tryArms, [people, ...size]), [], `in a window ${size[0]} by ${size[1]}`)));
});
