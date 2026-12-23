// The plain table: draws the night and takes your taps. The rules live in rules.js, the people in
// players.js, and the night in night.js.
import { RANKS, score, handName } from './rules.js';
import { Night, SETUP, PEOPLE, choices, pot } from './night.js';
import { LOOKS, VOICES } from './looks.js';

const $ = id => document.getElementById(id);
const money = chips => '$' + (chips * 5).toLocaleString('en-CA');
const wait = ms => new Promise(r => setTimeout(r, ms));
// Nothing happens at the table while you're reading a card, so you never miss a look.
const tableClear = async () => { while ($('card').open) await wait(150); };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pick = list => list[Math.floor(Math.random() * list.length)];
const cap = s => s[0].toUpperCase() + s.slice(1);
const SUIT = ['♣', '♦', '♥', '♠'], WORDS = { T: '10' };
const query = new URLSearchParams(location.search);

let night = null, playing = 0; // `playing` goes up on every restart, so an old hand stops itself

// ---------- the face ----------
const face = { pose: { ...People.REST }, look: '', until: 0, who: null, blink: 2 };
const REACT = { win: { smirk: .9, squint: .3 }, lose: { browIn: .6, smile: -.5 } };

// Shows a look big, then lets it go. A fake is held longer than a real one.
function show(look, long) { face.look = look; face.until = performance.now() + (long ? 5200 : 2600); }

function draw(canvas, who, pose, t, zoom = 1) {
  const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
  if (!w) return;
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
  const c = canvas.getContext('2d'), s = Math.min(h / 3.7, w / 3.4) * zoom;
  c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
  People.person(c, VOICES[who].drawn, w / 2, s * 1.72, s, pose, {}, t);
}
let before = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (!face.who || document.hidden || now - before < 30) return; // about 30 frames a second is plenty
  const dt = Math.min(.1, (now - before) / 1000), t = now / 1000; before = now;
  const on = now < face.until, look = LOOKS[face.look], target = { ...People.REST, ...(on ? look?.pose || REACT[face.look] : {}) };
  const frozen = on && look?.frozen;
  if (!frozen) { // breathing, small sways, a blink now and then
    if (!calm) { target.yaw += Math.sin(t * .7) * .07; target.roll += Math.sin(t * .5) * .02; target.ex += Math.sin(t * .37) * .12; }
    if (t > face.blink) { target.lid = 1; if (t > face.blink + .14) face.blink = t + 2 + Math.random() * 3; }
  }
  const quick = 1 - Math.exp(-dt * 13);
  for (const k in target) face.pose[k] += (target[k] - face.pose[k]) * (k === 'lid' && !on ? .8 : quick);
  draw($('face'), face.who, face.pose, frozen ? 0 : t);
}
const still = (canvas, who, look) => draw(canvas, who, { ...People.REST, ...(LOOKS[look]?.pose || {}) }, .6, canvas.classList.contains('big') ? 1 : 1.35);

// ---------- drawing the table ----------
function cardHtml(c, extra = '') {
  if (c == null) return `<div class="c ${extra}"></div>`;
  const r = RANKS[c >> 2], s = c & 3;
  return `<div class="c ${s === 1 || s === 2 ? 'red' : ''} ${extra}">${WORDS[r] || r}<span>${SUIT[s]}</span></div>`;
}
// Which of these cards make the winning five.
function bestFive(cards) {
  let best = -1, five = [];
  for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) { const f = cards.filter((_, k) => k !== i && k !== j), s = score(f); if (s > best) { best = s; five = f; } }
  return five;
}
let shownBoard = 0;
function render(board = night.g.board.length, reveal = false) {
  const g = night.g, over = g.over && reveal, who = night.who;
  const table = night.setup.matches.at(-1).buyIn, goal = night.last ? `beat ${money(night.sat)}` : `goal ${money(table)}`;
  $('where').textContent = `Hand ${night.hand} of ${night.match.hands} · ${goal}`;
  $('theirName').textContent = PEOPLE[who].name;
  const paid = g.over && !reveal; // don't give the result away while cards are still turning
  $('theirChips').textContent = paid ? '' : money(night.their);
  $('yourChips').textContent = paid ? '' : money(night.chips);
  const winners = over && g.result.shown && g.result.winner >= 0 ? bestFive([...g.cards[g.result.winner], ...g.board]) : [];
  const mark = c => winners.includes(c) ? 'won' : '';
  const cards = g.board.slice(0, board);
  $('board').innerHTML = [0, 1, 2, 3, 4].map(i => i < cards.length ? cardHtml(cards[i], `${mark(cards[i])} ${i >= shownBoard ? 'new' : ''}`) : cardHtml(null, 'gap')).join('');
  shownBoard = cards.length;
  $('yourCards').innerHTML = g.cards[0].map(c => cardHtml(c, mark(c))).join('');
  const seen = over && (g.result.shown || night.outcome.bluffShown) || night.faceUp;
  $('theirCards').innerHTML = g.cards[1].map(c => seen ? cardHtml(c, mark(c)) : cardHtml(null, 'back')).join('');
  $('pot').textContent = over ? '' : `Pot ${money(pot(g))}`;
  $('yourHand').textContent = cards.length ? cap(handName(score([...g.cards[0], ...cards]))) : g.cards[0][0] >> 2 === g.cards[0][1] >> 2 ? 'A pair' : '';
  $('yourIn').textContent = night.owed ? `You owe the house ${money(night.owed)}` : '';
}
const story = html => { $('story').innerHTML = html; };
function says(text, ms = 3200) { const el = $('says'); el.textContent = text; el.hidden = !text; clearTimeout(says.t); if (text) says.t = setTimeout(() => { el.hidden = true; }, ms); }
function theirMove(text, quiet) { const el = $('theirMove'); el.textContent = text; el.hidden = !text; el.classList.toggle('quiet', !!quiet); }

// ---------- your move ----------
function buttons(list) {
  return new Promise(ok => {
    const box = $('moves'); box.innerHTML = '';
    for (const b of list) {
      const el = document.createElement('button'); el.type = 'button'; el.className = b.kind || ''; el.disabled = !!b.off;
      el.innerHTML = b.text + (b.small ? `<small>${b.small}</small>` : '');
      el.onclick = () => ok(b.value); box.append(el);
    }
  });
}
const nobody = () => { $('moves').innerHTML = '<p class="wait"></p>'; };

async function yourMove() {
  const g = night.g, can = choices(g), first = !can.raise ? null : g.lastBettor < 0 && g.street > 0 ? 'Bet' : 'Raise';
  for (;;) {
    const m = await buttons([
      { text: 'Fold', kind: 'fold', value: 'fold', off: !can.fold },
      can.check ? { text: 'Check', value: 'check' } : { text: 'Call', small: money(can.call), value: 'call' },
      { text: first || 'All in', kind: 'bet', value: 'raise', off: !can.raise },
    ]);
    if (m !== 'raise') return { type: m };
    const level = g.put[1], size = pot(g) + can.call, { min, max } = can.raise, sizes = [];
    for (const [text, share] of [['Small', .5], ['Pot', 1]]) {
      const to = Math.max(min, Math.min(max, Math.round(level + size * share)));
      if (to < max && !sizes.some(s => s.value === to)) sizes.push({ text, value: to });
    }
    sizes.push({ text: 'All in', value: max, kind: 'bet' });
    const to = await buttons([{ text: 'Back', value: null }, ...sizes.map(s => ({ ...s, small: money(s.value - g.put[0]) }))]);
    if (to !== null) return { type: 'raise', to };
  }
}

// ---------- one hand ----------
async function hand(run) {
  const n = night, who = n.who, v = VOICES[who], stale = () => run !== playing;
  n.faceUp = false; shownBoard = 0; n.startHand(); face.until = 0; theirMove(''); nobody();
  render(0);
  story(n.rebought ? `${PEOPLE[who].name} buys back in. ` : n.dealer === 0 ? 'You deal, so you go first.' : `${PEOPLE[who].name} deals and goes first.`);
  if (who === 'ambrose' && n.hand % 3 === 1 && n.hand > 1 && n.habit()) says(v.habits[n.habit()], 4500);
  let street = 0;
  while (!n.g.over) {
    if (n.g.street !== street) { // new cards, after a beat to look at the face
      await wait(900); if (stale()) return; street = n.g.street; theirMove(''); render(); story('');
    }
    if (n.g.turn === 0) {
      const m = await yourMove(); if (stale()) return;
      n.yours(m); nobody(); theirMove('');
      if (m.type === 'fold') break;                 // folding goes straight on
      story(m.type === 'check' ? 'You check.' : m.type === 'call' ? 'You call.' : `You ${m.to >= n.g.most ? 'go all in' : `bet, ${money(m.to)} in`}.`);
      if (!n.g.over) render(n.g.street === street ? undefined : shownBoard);
    } else {
      await wait(650 + Math.random() * 700); await tableClear(); if (stale()) return;
      const callFor = Math.max(0, n.g.put[0] - n.g.put[1]), had = n.g.put[1], a = n.theirs();
      if (a.type !== 'fold') show(a.face.look, a.face.long);
      const text = { fold: 'Folds', check: 'Checks', call: `Calls ${money(callFor)}`, raise: a.to >= n.g.most ? `All in, ${money(a.to - had)}` : callFor ? `Raises, ${money(a.to - had)}` : `Bets ${money(a.to - had)}` }[a.type];
      theirMove(text, a.type === 'check' || a.type === 'fold');
      if (!n.g.over) render(n.g.street === street ? undefined : shownBoard);
      story('');
    }
  }
  await ending(run, stale);
}

// Shows how it ended, and what there was to learn.
async function ending(run, stale) {
  await tableClear();
  const n = night, g = n.g, r = n.outcome, who = n.who, v = VOICES[who], name = PEOPLE[who].name;
  if (r.shown) {
    n.faceUp = g.turnedUp !== undefined;            // all in: both hands go face up before the last cards
    if (n.faceUp) { await wait(1100); if (stale()) return; }
    for (let b = shownBoard; b <= g.board.length; b = b ? b + 1 : 3) { render(b); await wait(n.faceUp && b < 5 ? 1000 : 350); if (stale()) return; }
    await wait(500); if (stale()) return;
  }
  render(g.board.length, true);
  const lines = [];
  if (r.shown) {
    const [mine, theirs] = r.scores.map(handName);
    lines.push(r.winner < 0 ? `You both have ${mine}. Split pot.` : r.winner === 0 ? `<b>You win ${money(r.change)}</b> with ${mine}.` : `<b>${name} wins ${money(-r.change)}</b> with ${theirs}.`);
    if (r.odds !== null && r.winner >= 0) lines.push(`You were ${Math.round(r.odds * 100)}% when the money went in.`);
  } else if (r.winner === 0) lines.push(`${name} folds. <b>You win ${money(r.change)}.</b>`);
  else if (r.bluffShown) lines.push(`${cap(v.they)} shows you: a bluff.`);
  else lines.push('You fold.');
  if (r.lesson) lines.push(`${cap(v.they)} ${LOOKS[r.lesson.look].does} and ${{ bluff: 'had nothing', strong: 'had it', weak: 'let it go' }[r.lesson.mind]}.`);
  story(lines.join(' '));
  if (r.winner >= 0 && (r.shown || r.bluffShown)) show(r.winner === 1 ? 'win' : 'lose');
  if (r.bluffShown) says(v.show); else if (r.shown && Math.abs(r.change) >= 16) says(pick(r.winner === 1 ? v.win : v.lose));
  const quick = !r.shown && r.winner === 1 && !r.bluffShown;
  if (quick) await wait(450); else await buttons([{ text: n.hand < n.match.hands && n.chips > 0 ? 'Next hand' : 'Go on', kind: 'next', value: 1 }]);
}

// ---------- cards you read ----------
function dialog(html, faces = []) {
  const d = $('card'); d.innerHTML = html; if (d.open) d.close(); d.showModal(); d.scrollTop = 0;
  for (const [sel, who, look] of faces) for (const c of d.querySelectorAll(sel)) still(c, who, look);
  return new Promise(ok => {
    d.oncancel = e => { if (d.querySelector('[data-close]')) ok(null); else e.preventDefault(); }; // Escape only shuts the ones you can leave
    d.querySelectorAll('button').forEach(b => { b.onclick = () => { d.close(); ok(b.value); }; });
  });
}

const RANKING = [['Straight flush', 'five in a row, one suit', '5 6 7 8 9♠'], ['Four of a kind', '', '9 9 9 9'], ['Full house', 'three and a pair', 'Q Q Q 4 4'], ['Flush', 'five of one suit', '2 5 8 J K♥'], ['Straight', 'five in a row', '5 6 7 8 9'], ['Three of a kind', '', '7 7 7'], ['Two pair', '', 'K K 3 3'], ['A pair', '', '10 10'], ['High card', 'nothing else', 'A']];
$('handsBtn').onclick = () => dialog(`<div class="in"><h2>What beats what</h2><p>Best at the top. You make the best five cards from your two and the five on the table.</p><table>${RANKING.map(([a, b, c]) => `<tr><td>${a}${b ? `<small>${b}</small>` : ''}</td><td>${c}</td></tr>`).join('')}</table><button class="go" data-close>Back to the table</button></div>`);

$('notesBtn').onclick = () => {
  if (!night?.match) return;
  const who = night.who, v = VOICES[who], seen = night.notes[who], tip = night.tip(), keys = [...new Set([tip.look, ...Object.keys(seen)])];
  const say = n => [['strong', 'had it'], ['bluff', 'had nothing'], ['weak', 'gave up']].filter(([k]) => n?.[k]).map(([k, w]) => `${w} ${n[k]}×`).join(', ');
  dialog(`<div class="in"><h2>${PEOPLE[who].name}</h2><p class="soft">What you’ve seen tonight. Two of ${v.their} looks mean nothing.</p>${keys.map((k, i) => `<div class="note"><canvas id="n${i}"></canvas><p><b>${LOOKS[k].name}</b><br>${[k === tip.look ? tipText(v, tip, true) : '', say(seen[k])].filter(Boolean).join('<br>')}</p></div>`).join('')}<button class="go" data-close>Back to the table</button></div>`,
    keys.map((k, i) => [`#n${i}`, who, k]));
};
const tipText = (v, tip, short) => short ? (tip.mind === 'bluff' ? 'You know: bluffing' : 'You know: ready to give up') : tip.mind === 'bluff' ? `When ${v.they}’s bluffing, ${v.they} does this.` : `When ${v.they}’s ready to give up, ${v.they} does this.`;

function sitDown() {
  const n = night, who = n.who, v = VOICES[who], tip = n.tip(), boss = !!n.match.buyIn;
  return dialog(`<canvas class="big"></canvas><div class="in"><h2>${PEOPLE[who].name}, ${PEOPLE[who].title}</h2><p>“${v.hello}”</p>
    <div class="tip"><canvas id="tipFace"></canvas><p>${v.know} <b>${tipText(v, tip)}</b></p></div>
    <p class="soft">${n.match.hands} hands. You have ${money(n.chips)}.${boss ? ' Finish with more than that and the night is yours.' : n.last ? '' : ` You need ${money(n.setup.matches.at(-1).buyIn ?? 0)} by the end of three people to sit with Ambrose.`}</p>
    <button class="go">Sit down</button></div>`, [['.big', who, ''], ['#tipFace', who, tip.look]]);
}

const ENDS = {
  won: () => ['The night is yours', `You beat Ambrose and leave with ${money(night.chips - night.owed)}. The mop can wait.`],
  lost: () => ['So close', `You finish with ${money(night.chips - night.owed)}. You sat down with ${money(night.sat)}, and Ambrose keeps the difference.`],
  short: () => ['Not enough', `Ambrose’s table costs ${money(night.setup.matches.at(-1).buyIn)} to sit at. You have ${money(Math.max(0, night.chips))}${night.paid ? ' after paying the house back' : ''}. Back to the mop.`],
  broke: () => ['Broke', 'The house only lends once. Back to the mop.'],
  done: () => ['That’s the match', `You sat down with ${money(night.sat)} and you’re leaving with ${money(night.chips - night.owed)}.`],
};
async function theEnd() {
  const [title, text] = ENDS[night.single && night.end !== 'broke' ? 'done' : night.end]();
  return dialog(`<div class="in"><h1>${title}</h1><p>${text}</p><button class="go" value="${night.single || 'night'}">Go again</button><button class="plain" value="">Back to the start</button></div>`);
}
const start = () => dialog(`<div class="in"><h1>Nosebleeds</h1>
  <p>You’ve mopped around these tables for years. Tonight you sit down.</p>
  <ul><li><b>Watch the face when they bet.</b> One look means they’re bluffing, one means they have it, one means they’re about to give up. The other two mean nothing.</li>
  <li>What each look means changes every night.</li>
  <li>Turn ${money(SETUP.chips)} into ${money(SETUP.matches.at(-1).buyIn)} against three people, then beat Ambrose.</li>
  <li>The cards are never rigged, and nobody can see yours.</li></ul>
  <button class="go" value="night">Start the night</button>
  <p class="soft">Or play one person:</p>
  <div class="pick">${Object.keys(PEOPLE).map(w => `<button class="plain" value="${w}">${PEOPLE[w].name}</button>`).join('')}</div>
  <p class="soft">Pretend money only.</p></div>`);

// ---------- a night ----------
async function main(choice) {
  for (;;) {
    choice ||= await start();
    if (!choice) continue;
    const run = ++playing, one = PEOPLE[choice] ? choice : '';
    const seed = +query.get('seed') || Math.floor(Math.random() * 2 ** 31);
    night = new Night(seed, one ? { ...SETUP, matches: [{ who: one, hands: SETUP.matches.find(m => m.who === one).hands }] } : SETUP);
    night.single = one;
    while (!night.end && night.nextMatch()) {
      face.who = night.who; face.pose = { ...People.REST }; face.until = 0; says('');
      await sitDown();
      for (;;) {
        await hand(run);
        const next = night.after(); await tableClear();
        if (next === 'marker') await dialog(`<div class="in"><h2>You’re broke</h2><p>The house lends you ${money(night.setup.marker)}. It wants it back before Ambrose’s table, and it only lends once.</p><button class="go">Take it</button></div>`);
        if (next === 'match' || next === 'over') break;
      }
    }
    choice = await theEnd();
  }
}
requestAnimationFrame(frame);
main();
