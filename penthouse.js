// Scenery for room.js: the nosebleeds, high above the city, and the camera and guard that show how closely
// you're being watched. `tools` are room.js's own helpers, so it all gets the same light and ink.
import { paintPerson } from './solid.js';
import * as THREE from './vendor/three-0.180.0/three.module.min.js';
import { PAINT as P, LAMP } from './paint.js';

// The city from the top floor: far below, with a lot of sky.
function skyline(c, w, h, sky, city, moon, disc = true) { // disc: false leaves out the moon or sun
  const g = c.createLinearGradient(0, 0, 0, h * .8); sky.forEach((k, i) => g.addColorStop([0, .55, 1][i], k)); c.fillStyle = g; c.fillRect(0, 0, w, h);
  let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  if (moon) { for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,240,220,${.3 + rnd() * .6})`; c.fillRect(rnd() * w, rnd() * h * .6, 3, 3); }
    if (disc) { c.fillStyle = P.moon; c.beginPath(); c.arc(w * .335, h * .555, 26, 0, 7); c.fill(); c.fillStyle = sky[1]; c.beginPath(); c.arc(w * .347, h * .547, 22, 0, 7); c.fill(); } }
  else if (disc) { c.fillStyle = P.sun; c.beginPath(); c.arc(w * .34, h * .66, 60, 0, 7); c.fill(); }
  city.forEach(([col, lit], n) => { for (let x = -10; x < w;) {
    const bw = 26 + rnd() * 44, y = h * (.7 + n * .06) - rnd() * 48; c.fillStyle = col; c.fillRect(x, y, bw, h);
    for (let a = x + 5; a < x + bw - 6; a += 9) for (let b = y + 8; b < h; b += 12) if (rnd() < .34) { c.fillStyle = lit; c.fillRect(a, b, 4, 5); } x += bw + rnd() * 5; } });
}

export function penthouse({ add, toon, flat, picture }) {
  const g = new THREE.Group(), to = { to: g }, back = -7, trim = flat(P.brassDark);
  const pane = (sky, city, moon) => flat('#ffffff', { map: picture(1024, 1024, (c, w, h) => skyline(c, w, h, sky, city, moon)), transparent: true });
  const night = pane(P.sky, P.city, true), dawn = pane(P.dawn, P.dawnCity, false); dawn.opacity = 0;
  add(new THREE.PlaneGeometry(11, 11), night, 0, 2.6, back - .6, to).renderOrder = -40; const morning = add(new THREE.PlaneGeometry(11, 11), dawn, 0, 2.6, back - .5, to); morning.renderOrder = -39; morning.visible = false;
  // More city on both sides, for a wide window. A phone never sees it.
  const more = (sky, city, moon) => flat('#ffffff', { map: picture(512, 512, (c, w, h) => { c.scale(.5, .5); skyline(c, w * 2, h * 2, sky, city, moon, false); }), transparent: true }), nights = more(P.sky, P.city, true), dawns = more(P.dawn, P.dawnCity, false); dawns.opacity = 0; dawns.visible = false;
  for (const x of [-11, 11]) { add(new THREE.PlaneGeometry(11, 11), nights, x, 2.6, back - .6, to).renderOrder = -40; add(new THREE.PlaneGeometry(11, 11), dawns, x, 2.6, back - .5, to).renderOrder = -39; }
  for (const x of [-9.1, -6.5, -3.9, -1.3, 1.3, 3.9, 6.5, 9.1]) add(new THREE.BoxGeometry(.1, 11, .1), trim, x, 3, back, to);       // one wall of glass
  for (const y of [.5, 4.7]) add(new THREE.BoxGeometry(33, .1, .1), trim, 0, y, back, to);
  add(new THREE.PlaneGeometry(33, 14), flat(P.carpet[0]), 0, -1.45, 0, { to: g, rx: -Math.PI / 2 });
  for (const d of [-1, 1]) {                                                                                 // pale drapes, tied back
    const s = new THREE.PlaneGeometry(1.9, 9, 40, 12), p = s.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), tie = 1 - .55 * Math.exp(-((y + 1.2) ** 2) / 1.4), x = p.getX(i); p.setXYZ(i, d * .95 + (x - d * .95) * tie, y, Math.sin(x * 13) * .13); } s.computeVertexNormals();
    add(s, toon(P.drape, { side: THREE.DoubleSide }), d * 2.62, 2.6, -5.6, { to: g, ry: -d * .4 });
  }
  return { group: g, set dawn(k) { dawn.opacity = dawns.opacity = k; dawns.visible = k > 0; morning.visible = k > 0; } };
}

// Hangs from the ceiling over the right shoulder of the table. `turn` 0 looks away, 1 looks at you.
export function watchers({ add, toon, flat, scene }) {
  const cam = new THREE.Group(); cam.position.set(1.12, 2.22, -3.5); scene.add(cam); const to = { to: cam };
  add(new THREE.CylinderGeometry(.025, .025, 3, 6), toon(P.camera), 0, 1.6, 0, to);
  const head = new THREE.Group(); head.rotation.order = 'YXZ'; cam.add(head);
  add(new THREE.BoxGeometry(.24, .2, .44), toon(P.camera), 0, 0, 0, { to: head, ink: .018 }); add(new THREE.CylinderGeometry(.085, .085, .1, 20), flat(P.ink), 0, 0, .26, { to: head, rx: Math.PI / 2 });
  add(new THREE.CircleGeometry(.05, 16), flat(P.lens), 0, 0, .315, { to: head }); const light = add(new THREE.SphereGeometry(.026, 8, 6), flat(P.red), .075, .07, .23, { to: head });

  // The guard is one picture, taken once: he never shows a look, so he can't be mistaken for a player.
  const S = 90, c = document.createElement('canvas'); c.width = S * 5.4; c.height = S * 6.6; const pen = c.getContext('2d'), map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const guard = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7 * 6.6 / 5.4), flat('#ffffff', { map, transparent: true, alphaTest: .02, depthWrite: false })); guard.renderOrder = -15; guard.visible = false; scene.add(guard);
  const SPOTS = { easy: { at: [-1.42, 1.82, -4.6], light: .5, pose: { yaw: -.55, ex: -.8, smile: .5 } }, watching: { at: [-1.32, 1.84, -4.0], light: .62, pose: { yaw: .3, ex: .3, squint: .5, press: .7 } }, close: { at: [-1.13, 1.9, -3.1], light: .85, pose: { yaw: .34, ex: .3, squint: .8, press: 1, browIn: .8 } } };
  let now = '', turn = 0, want = 0, wide = 0;
  const stand = () => { cam.position.set(1.12 + wide * .4, 2.22 - wide * .25, -3.5); const s = SPOTS[now]; if (s) guard.position.set(s.at[0] - wide * .55, s.at[1] - .09 - wide * .22, s.at[2]); };
  return {
    set({ camera, guard: where }) {
      want = camera; if (where === now) return; now = where; const s = SPOTS[where]; guard.visible = !!s; if (!s) return;
      pen.clearRect(0, 0, c.width, c.height); paintPerson(pen, 'cop', c.width / 2, S * 2.1, S, { ...People.REST, ...s.pose }, { turn: s.pose.yaw * .6 });
      const f = pen.createLinearGradient(0, S * 4.4, 0, S * 6.4); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, '#000'); pen.globalCompositeOperation = 'destination-out'; pen.fillStyle = f; pen.fillRect(0, S * 4.4, c.width, S * 2.2); pen.globalCompositeOperation = 'source-over'; // he fades into the dark below
      map.needsUpdate = true; stand(); guard.material.color.setScalar(s.light);
    },
    set wide(k) { wide = k; stand(); }, // further out in a wide window, so nobody at the table hides them
    step(dt, t) { turn += (want - turn) * (1 - Math.exp(-dt * 2.2)); head.rotation.set(.12 + turn * .22, -1.75 + turn * 1.55, 0); light.visible = want < .5 || t % 1 < .6; },
    get moving() { return Math.abs(want - turn) > .01; },
  };
}
