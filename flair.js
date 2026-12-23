// Showpiece moves for the cards and chips, for room.js. They only show what has already happened.
//
// How somebody bets is who they are: the same person moves their chips the same way every single time, whatever they
// hold. It must never depend on their cards, or it would be a tell nobody agreed to.
import * as THREE from './vendor/three-0.180.0/three.module.min.js';

const ease = t => t * t * (3 - 2 * t), clamp = t => Math.max(0, Math.min(1, t)), UPWARD = new THREE.Vector3(0, 1, 0);

// Who bets how. Anyone not named here cuts a neat stack.
const HOW = { renata: 'neat', penny: 'neat', lorne: 'neat', ambrose: 'neat', dominic: 'splash', odette: 'splash', marcel: 'splash', tanner: 'splash', terry: 'roll', dot: 'roll', konstantin: 'roll', marek: 'neat', ioana: 'splash', marivic: 'splash', harpreet: 'neat', elaine: 'neat' };
// The winning five in the order they should land, and which entrance they get: three of a kind before the pair, a
// straight from the bottom up. ids is any five cards; kind is what rules.js calls it.
export const ENTRANCE = { 'a straight': 'straight', 'a flush': 'flush', 'a full house': 'house', 'four of a kind': 'quads', 'a straight flush': 'royal' };
export function inOrder(ids) {
  const many = r => ids.filter(id => id >> 2 === r).length, by = [...ids].sort((a, b) => many(b >> 2) - many(a >> 2) || b - a), r = by.map(id => id >> 2);
  const run = new Set(r).size === 5 && (r[0] - r[4] === 4 || r[0] === 12 && r[1] === 3); if (!run) return by; const up = by.reverse(); return r[0] === 12 && r[1] === 3 ? [up[4], ...up.slice(0, 4)] : up; // an ace can be the bottom of a straight
}

export function flair({ SEATS, POT, HERE, CHIP, UP, DOWN, BOARD, low, attend, move, run, after, hear, card, order, tint, gesture, shadows, hands, board, piles, coming, spot, slot, chip, join, fresh, calm, swing, shake, leave, pour }) {
  // Rolls the edge of a card up off the table. much: 0 flat, 1 nearly all of it. dx: which corner leads.
  const curl = (g, much, dx = 0, round = .2, up = 1) => { const n = Math.hypot(dx, 1), x = dx / n, y = 1 / n; g.curl.set(x, y, much > .001 ? .5 * Math.abs(x) + .7 * y - much * 1.15 : 9, round * up); };

  // ---------- your own cards ----------
  let peeled = 0, down = false; // down: your cards are still face down, waiting for you to look
  function lieDown() { peeled = 0; down = true; hands()[0].forEach((g, k) => { const [x, z, turn] = SEATS[0].cards[k]; order(g, 3 + k); move(g, { p: [x, .012 + k * .006, z], r: [DOWN, 0, turn], s: .5 }, .25); }); }
  function peel(much, across = 0) { peeled = clamp(much) * .62; hands()[0].forEach(g => curl(g, peeled, Math.max(-.6, Math.min(.6, -.35 + across)), .12, -1)); shadows(); }
  function peelTo(to, time = .4, then) { const from = peeled / .62; run(time, t => peel(from + (to - from) * ease(t)), 0, then); }
  function pickUp() { down = false; const from = peeled; run(.2, t => { peeled = from * (1 - t); hands()[0].forEach(g => curl(g, peeled, -.35, .12, -1)); }); hear('turn');
    hands()[0].forEach((g, k) => { const [x, z, turn] = SEATS[0].cards[k]; move(g, { p: [x * HERE.size / .6, HERE.up + k * .02, z + HERE.out], r: [UP + .42, 0, turn], s: HERE.size, ease: 'soft' }, .32, k * .06, .2); }); }

  // ---------- the last card, in a pot that matters ----------
  // Face down and close to you, an edge rolls up, stops, rolls a little more, then it snaps over.
  function squeeze(id, i = 4) {
    const g = card(id), home = [(i - 2) * BOARD.gap, .012, BOARD.z], turn = .02; board().push(g); order(g, 9); attend('board'); g.scale.setScalar(BOARD.size); g.rotation.z = -2; hear('deal');
    const at = low() ? [0, .34, SEATS[0].show[1] + .75] : [.22, .34, HERE.pour * .6]; // once your own cards are up beside the board, there's room in front of you
    move(g, { p: at, r: [DOWN - .35, 0, 0], s: 1.05, ease: 'soft' }, .5, 0, .1);
    const stops = [[0, 0], [.2, .3], [.36, .32], [.6, .46], [.84, .48], [1, .56]];
    for (const t of calm() ? [.55] : [.55, 1.27, 2.23]) after(t, () => hear('peel')); // each time the edge moves
    if (!calm()) after(.35, () => hear('tension'));
    run(calm() ? .5 : 2, t => { const n = Math.max(1, stops.findIndex(s => s[0] >= t)), [a, x] = stops[n - 1], [b, y] = stops[n]; curl(g, x + (y - x) * ease((t - a) / (b - a)), .3, .12, -1); }, .55, () => {
      hear('turn'); run(.16, t => curl(g, .56 * (1 - t), .3, .12, -1)); move(g, { p: [at[0], .55, at[2]], r: [UP + .35, 0, 0], ease: 'soft' }, .26, 0, .2, () => move(g, { p: home, r: [UP, 0, turn], s: BOARD.size, ease: 'soft' }, .36, .45, .05, () => { order(g, 1); hear('deal'); })); });
    return calm() ? 1.2 : 4;
  }

  // ---------- folded cards ----------
  const heap = []; // where each one came to rest, so the pile looks thrown, not stacked
  function muck(seat) {
    if (seat) gesture(seat, 'fold'); else down = false; hear('fold', seat ? .7 : 1);
    hands()[seat].forEach((g, k) => { const n = heap.length; heap.push(g); g.thrown = true; order(g, 1); const [x, z] = HERE.muck, a = n * 2.4, far = .05 + .035 * n; move(g, { p: [x + Math.cos(a) * far, .014 + n * .005, z + Math.sin(a) * far * .5], r: [DOWN, 0, g.rotation.z + (seat === 1 ? -4.2 : 4.2) + n * 1.3], s: .27, ease: 'slide' }, .7, (seat ? .12 : 0) + k * .07, seat ? .03 : .2); });
  }

  // ---------- betting, each their own way ----------
  const START = (from, i) => spot(from, Math.max(0, piles[from].length - 1 - i));
  function some(from, to, n, worth) { const base = piles[to].length + coming[to], list = Array.from({ length: n }, (_, i) => { const m = chip(START(from, i).kind); m.visible = false; return m; }); coming[to] += n; let left = n; return { list, at: i => slot(to, base + i), done: m => { m.rotation.set(0, m.rotation.y, 0); if (!--left) join(to, list, worth); } }; }
  const front = seat => { const [x, z] = SEATS[seat].stack[0]; return seat ? [x * .55, Math.min((z + POT[0][1]) / 2, BOARD.z - .5)] : [x * .55, HERE.pour]; }; // the bare felt between them and the pot, clear of the board
  const STYLE = {
    // A straight stack, cut from the pile, slid out and left standing for a moment.
    neat(from, to, n, worth) {
      const { list, at, done } = some(from, to, n, worth), a = START(from, 0), [x, z] = front(from), foot = i => CHIP.h * (n - 1 - i + .5);
      list.forEach((m, i) => { m.kind = a.kind; m.position.set(a.x, a.y - CHIP.h * i, a.z); m.visible = true; const b = at(i); m.landed = i ? null : () => hear('chips', .6);
        move(m, { p: [x, foot(i), z], ease: 'soft' }, .55, .12, .06, () => { if (!i) hear('chip', .8); move(m, { p: [b.x, b.y, b.z], ease: 'soft' }, .4, .38 + (n - i) * .025, .05, () => { if (!i) m.landed(); done(m); }); }); });
      after(.14, () => hear('slide')); return 1.6;
    },
    // Thrown high and wide. They land all over the pot and get tidied afterwards.
    splash(from, to, n, worth) {
      const { list, at, done } = some(from, to, n, worth);
      list.forEach((m, i) => { const a = START(from, i), b = at(i), turn = i * 2.4 + 1, far = .16 + .3 * Math.sqrt(i / n), wait = i * .022; m.position.set(a.x, a.y, a.z); after(wait, () => { m.visible = true; }); m.landed = i > 6 ? null : () => { hear('chip', 1 - i * .08); if (i === 1) hear('chips'); };
        move(m, { p: [.02 + Math.cos(turn) * far * 1.5, CHIP.h * (.5 + (i % 3 === 2 ? 1 : 0)), POT[0][1] - .05 + Math.sin(turn) * far * .7], r: [(i % 2 ? -1 : 1) * Math.PI * (i % 3 ? 2 : 4), 6 + i, 0], land: 'toss' }, .62 + (i % 4) * .05, wait, .75 + (i % 3) * .16, () => { m.rotation.set(0, m.rotation.y, 0); move(m, { p: [b.x, b.y, b.z], ease: 'soft' }, .28, .55 + i * .02, .06, () => done(m)); }); });
      return 1.9;
    },
    // A lazy toss, and the last one gets away: it rolls in on its edge, circles, and rattles flat.
    roll(from, to, n, worth) {
      const { list, at, done } = some(from, to, n, worth);
      list.forEach((m, i) => { const a = START(from, i), b = at(i), wait = i * .13; m.position.set(a.x, a.y, a.z); after(wait, () => { m.visible = true; }); m.landed = () => hear('chip', .8);
        if (i < n - 1) return move(m, { p: [b.x, b.y, b.z], r: [Math.PI * 2, 4 + i, 0], land: 'toss' }, .55, wait, .34, () => done(m));
        const side = Math.sign(a.x) || 1, mid = BOARD.z - .5, end = new THREE.Vector3(.1 * side, 0, mid), path = new THREE.CatmullRomCurve3([[a.x * .82, 0, a.z + .1], [a.x * .5, 0, mid + .28], [-.02 * side, 0, mid + .34], [-.22 * side, 0, mid + .12], [end.x, 0, end.z]].map(p => new THREE.Vector3(...p))), long = path.getLength(), dir = new THREE.Vector3(), axle = new THREE.Vector3(), q = new THREE.Quaternion(); let facing = 0;
        run(.85, t => { const u = 1 - (1 - t) ** 1.7; path.getPointAt(u, m.position); path.getTangentAt(u, dir); axle.set(dir.z, .16 * t, -dir.x).normalize(); facing = Math.atan2(axle.z, axle.x); m.position.y = CHIP.r + .02 * Math.abs(Math.sin(t * 20)) * (1 - t); m.quaternion.setFromUnitVectors(UPWARD, axle).premultiply(q.setFromAxisAngle(axle, u * long / CHIP.r)); }, wait, () => {
          run(.75, t => { const lean = Math.PI / 2 * (1 - t) ** 1.4 * .97, a = facing + t * t * 34 + t * 5; axle.set(Math.sin(lean) * Math.cos(a), Math.cos(lean), Math.sin(lean) * Math.sin(a)); m.quaternion.setFromUnitVectors(UPWARD, axle); m.position.set(end.x, CHIP.r * Math.sin(lean) + CHIP.h / 2 * Math.cos(lean), end.z); }, 0, () => { m.rotation.set(0, 0, 0); move(m, { p: [b.x, b.y, b.z], ease: 'soft' }, .3, .2, .05, () => done(m)); }); }); });
      after((n - 1) * .13, () => hear('wobble', .8)); // 1.6 seconds, the same as the roll and the rattle
      return 2.4;
    },
  };
  const bet = (who, from, to, n, worth) => STYLE[HOW[who] || 'neat'](from, to, Math.max(2, Math.min(n, 12)), worth);

  // ---------- winning ----------
  // The pot slumps in front of whoever won it, then climbs into their stacks one chip at a time.
  function restack(to, worth) {
    const list = piles[4], base = piles[to].length + coming[to]; piles[4] = []; coming[to] += list.length; let left = list.length; if (!left) return 0; const [x, z] = front(to);
    list.forEach((m, i) => { const a = i * 2.4, far = .33 * Math.sqrt((i + .5) / list.length), b = slot(to, base + i), low = CHIP.h * (.5 + (i % 4 === 3 ? 1 : 0));
      move(m, { p: [x + Math.cos(a) * far, low, z + Math.sin(a) * far * .8], ease: 'soft' }, .6, (i % 5) * .02, 0, () => { m.landed = () => hear('chip', .45 + .4 * i / list.length); move(m, { p: [b.x, b.y, b.z], land: 'toss' }, .3, .15 + i * .055, .2, () => { if (!--left) { hear('chips', .7); join(to, list, worth); } }); }); });
    return 1.3 + list.length * .055;
  }
  // The five cards that won it come up off the felt together, and everything else falls into the dark. Each kind of
  // hand has its own entrance: a straight runs, a flush ripples, a full house lands three then two, four of a kind hits
  // four times, and a straight flush brings the whole deck up with it.
  function crown(ids, how = 'plain') {
    const all = [...hands().flat(), ...board()].filter(g => g.shows != null), five = ids.map(id => all.find(g => g.shows === id)).filter(Boolean); for (const g of all) if (!ids.includes(g.shows)) tint(g, .3);
    const near = SEATS[0].show[1] - .18, at = i => [(i - 2) * .47, .34 + (2 - Math.abs(i - 2)) * .045, near], tilt = (i, over = 0) => [UP + .72 + over, 0, (2 - i) * .035];
    const rise = (i, wait, over = 0, hop = .3, then) => { const g = five[i]; order(g, 12 + i); g.glow(true); after(wait, () => hear('deal', 1.2)); g.rotation.x -= over; move(g, { p: at(i), r: tilt(i), s: .47, ease: 'soft' }, .42, wait, hop, then); };
    const slam = (i, wait, hard) => { const g = five[i], [x, y, z] = at(i); order(g, 12 + i); move(g, { p: [x, 1.25, z - .1], r: tilt(i, .5), s: .62, ease: 'out' }, .3, wait, 0, () => { g.glow(true); move(g, { p: [x, y, z], r: tilt(i), s: .47, ease: 'in' }, .13, .03, 0, () => { shake(hard); hear('knock'); hear('chip', .8); }); }); };
    if (how === 'straight') { five.forEach((_, i) => rise(i, i * .16, Math.PI * 2, .5)); after(1.05, () => shake(.02)); return 1.8; }
    if (how === 'flush' || how === 'royal') {
      for (const again of [.7, 1.25]) after(again, () => hear('fan', .7));
      five.forEach((g, i) => { rise(i, .05); for (const again of [.7, 1.25]) after(again + i * .07, () => { const [x, y, z] = at(i); move(g, { p: [x, y + .16, z - .06], ease: 'soft' }, .13, 0, 0, () => move(g, { p: [x, y, z], ease: 'soft' }, .2)); }); });
      if (how === 'royal') after(.5, () => { swing(.16); spring(); }); return how === 'royal' ? 3 : 2.1; }
    if (how === 'house') { [0, 1, 2].forEach(i => slam(i, i * .03, i === 2 ? .035 : 0)); [3, 4].forEach(i => slam(i, .62 + i * .03, i === 4 ? .035 : 0)); return 1.7; }
    if (how === 'quads') { [0, 1, 2, 3].forEach(i => slam(i, i * .3, .025 + i * .012)); rise(4, 1.5, 0, .1); after(1.35, () => swing(.12)); return 2.4; }
    five.forEach((_, i) => rise(i, i * .13)); after(1.1, () => hear('knock', .6)); return 1.6;
  }

  // ---------- how big was it? ----------
  // A small pot is quick, and there are three ways it can go so it doesn't wear out: never the same one twice running.
  let went = 0;
  function small(worth) {
    const way = went++ % 3, list = piles[4], n = list.length; if (!n) return 0;
    if (way === 0) return restack(0, worth);                                                       // it climbs into your stacks
    const base = piles[0].length + coming[0]; piles[4] = []; coming[0] += n; let left = n; const done = () => { if (!--left) { hear('chips', .7); join(0, list, worth); } }, home = i => { const b = slot(0, base + i); return [b.x, b.y, b.z]; };
    if (way === 1) { list.forEach((m, i) => { m.landed = i % 3 ? null : () => hear('chip', .6); move(m, { p: home(i), r: [Math.PI * 2, 5 + i, 0], land: 'toss' }, .6, i * .02, .9, () => { m.rotation.x = 0; done(); }); }); return 1.1; } // the whole pot leaps over to you
    list.forEach((m, i) => { const flip = i === n - 1; move(m, { p: [-.25 + (flip ? .32 : 0), CHIP.h * (.5 + (flip ? 0 : i % 6)), HERE.pour - .05 + (i % 3) * .1], ease: 'soft' }, .4, 0, 0, () => { // you pull it in, and flip the last one like a coin
      if (!flip) return move(m, { p: home(i), ease: 'soft' }, .3, .05 + i * .02, .06, done); hear('chip'); move(m, { p: home(i), r: [Math.PI * 8, 0, 0], land: 'toss' }, .95, .1, 1.5, () => { m.rotation.x = 0; done(); }); }); }); return 1.6;
  }
  // A big one: the lamp takes a knock as the pot comes over.
  function big(worth) { swing(.13); shake(.03); hear('bigwin'); return restack(0, worth); }
  // Somebody's out. Their very last chip rolls across the table to you, and only then do they get up.
  function knockout(seat, worth) {
    const s = SEATS[seat], m = chip(1), side = Math.sign(s.x), path = new THREE.CatmullRomCurve3([[s.stack[0][0], 0, s.stack[0][1]], [s.x * .45, 0, -.1], [-side * .22, 0, HERE.pour * .46], [.1, 0, HERE.pour * .87], [-.12, 0, HERE.pour * 1.08]].map(p => new THREE.Vector3(...p))), long = path.getLength(), dir = new THREE.Vector3(), axle = new THREE.Vector3(), q = new THREE.Quaternion(); let facing = 0;
    order(hands()[0][0] || { front: {}, rear: {} }, 3); hear('spin'); coming[0]++;
    run(1.5, t => { const u = 1 - (1 - t) ** 1.6; path.getPointAt(u, m.position); path.getTangentAt(u, dir); axle.set(dir.z, .12 * t, -dir.x).normalize(); facing = Math.atan2(axle.z, axle.x); m.position.y = CHIP.r; m.quaternion.setFromUnitVectors(UPWARD, axle).premultiply(q.setFromAxisAngle(axle, u * long / CHIP.r)); }, 0, () =>
      run(1, t => { const lean = Math.PI / 2 * (1 - t) ** 1.4 * .97, a = facing + t * t * 36 + t * 5; axle.set(Math.sin(lean) * Math.cos(a), Math.cos(lean), Math.sin(lean) * Math.sin(a)); m.quaternion.setFromUnitVectors(UPWARD, axle); m.position.y = CHIP.r * Math.sin(lean) + CHIP.h / 2 * Math.cos(lean); }, 0, () => { m.rotation.set(0, 0, 0); const b = slot(0, piles[0].length); move(m, { p: [b.x, b.y, b.z], ease: 'soft' }, .35, .25, .1, () => { hear('chip'); join(0, [m], worth); }); }));
    after(2.5, () => { shake(.02); hear('knock'); leave(seat); }); return 3.6;
  }
  // The deck goes up like a fountain and comes down all over the table.
  function spring() {
    if (calm()) return; hear('fan', 1.3); for (let i = 0; i < 18; i++) { const g = card(null), a = i * 2.4, far = .5 + (i % 6) * .17; g.scale.setScalar(.3); g.visible = false; order(g, 1); g.position.set(0, .1, -.3);
      after(i * .035, () => { g.visible = true; }); move(g, { p: [Math.cos(a) * far * 1.1, .015 + i * .003, -.5 + Math.sin(a) * far * 1.2], r: [DOWN + Math.PI * 2 * (i % 2 ? 1 : -1), a, i], ease: 'out' }, 1.5 + (i % 4) * .1, i * .035, 1.7 + (i % 5) * .15, () => after(.7, () => move(g, { s: .001 }, .2, 0, 0, () => fresh(g)))); }
  }
  // The table is yours.
  function cleaned() { swing(.2); shake(.04); hear('beaten'); spring(); after(.5, () => pour()); return 3; }

  // ---------- between hands ----------
  function shuffle() {
    const n = 14, deck = Array.from({ length: n }, (_, i) => { const g = card(null); g.scale.setScalar(.6); order(g, 1); return g; }), z = BOARD.z - .07, high = i => .014 + i * .011; hear('shuffle');
    deck.forEach((g, i) => { const left = i % 2, d = left ? -1 : 1, k = i >> 1; g.position.set(0, high(i), z); g.rotation.set(DOWN, 0, 0);
      move(g, { p: [d * .43, high(k), z], r: [DOWN, 0, d * .06], ease: 'soft' }, .2);
      run(.22, t => { g.curl.set(-d * .97, .24, .62 - .42 * ease(t), -.42); }, .16);                               // thumbs lift the inside edges
      const drop = .42 + i * .034; run(.12, t => { g.curl.z = .2 + .42 * t; if (t === 1) g.curl.z = 9; }, drop); // and let them go, left, right, left
      after(drop, () => move(g, { p: [d * .26, high(i), z], r: [DOWN, 0, d * .05], ease: 'in' }, .11));
      after(1.05, () => move(g, { p: [0, high(i), z], r: [DOWN, 0, 0], ease: 'out' }, .16)); });
    after(1.24, () => hear('knock', .5)); after(1.34, () => deck.forEach((g, i) => move(g, { p: [0, .02 + i * .006, POT[0][1] - .1], s: .4, ease: 'soft' }, .22, 0, 0, () => fresh(g)))); return 1.6;
  }
  // Something for your hands to do while they think: two stacks run together, then cut again.
  let busy = false;
  function riffle() {
    const mine = piles[0], n = Math.min(14, mine.length - mine.length % 2); if (busy || n < 6) return 0; busy = true; const list = mine.slice(0, n), half = n / 2, [cx, cz] = [SEATS[0].stack[0][0] - .04, SEATS[0].stack[0][1] - .25], y = i => CHIP.h * (i + .5);
    list.forEach((m, i) => { const left = i < half, k = left ? i : i - half, d = left ? -1 : 1, home = spot(0, i), sort = k * 2 + (left ? 0 : 1);
      move(m, { p: [cx + d * .15, y(k), cz], ease: 'soft' }, .26, 0, .04);
      after(.3, () => { move(m, { p: [cx + d * .145, y(k) + .05 + k * .012, cz], r: [0, m.rotation.y, -d * .3], ease: 'soft' }, .12); });
      after(.46 + sort * .034, () => { move(m, { p: [cx, y(sort), cz], r: [0, m.rotation.y, 0], ease: 'in' }, .09, 0, 0, () => hear('chip', .3 + .02 * sort)); });
      after(1.12 + (k === half - 1 ? .03 : 0), () => move(m, { p: [home.x, home.y, home.z], ease: 'soft' }, .32, 0, sort >= half ? .22 : .04, i ? null : () => { hear('chips', .6); busy = false; })); });
    return 1.6;
  }
  return { lieDown, peel, peelTo, pickUp, squeeze, muck, bet, restack, crown, small, big, knockout, cleaned, shuffle, riffle, wait() { down = true; peeled = 0; }, shown() { down = false; if (peeled) peelTo(0, .15); }, get down() { return down; }, fresh() { heap.length = 0; busy = down = false; } };
}
