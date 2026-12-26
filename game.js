// Runs the career on screen: the lobby, the night, your taps. The rules live in rules.js, the people in
// players.js, a night in crowd.js, the career in career.js, and the 3D table in room.js.
import { RANKS, score, handName, handKind, choices, chance, live, toCall, bestFive } from './rules.js';
import { pot, NIGHT, TABLES, betMind } from './crowd.js';
import { Career, ROOMS, EDGES, SPARE_ACE } from './career.js';
import { PEOPLE, leanOf } from './players.js';
import { STARTERS } from './starters.js';
import { LOOKS, VOICES } from './looks.js';
import { openRoom, portrait } from './room.js';
import { ENTRANCE, inOrder } from './flair.js';
import { sideTable } from './side-table.js';
import { dailyTable } from './daily-table.js';
import { betBar } from './bet.js';
import { aheadFor, aheadMove } from './ahead.js';
import { openTitle } from './title.js';
import { sound, play, hush } from './sound.js';
import { prefs, GEAR } from './settings.js';
import { dot } from './saves.js';
import { joinSite, track } from './site/index.js';
import { speak, storyLine, newNight, silence } from './voices.js';
import { openShelf, shelfButton, prize } from './shelf.js';
import { careers, store, remember, unlocked, pins, KEY, MET, CAUGHT_UP, unsaved } from './careers.js';
import { FINALS, habit, watching } from './finals.js';
import { GRUDGES, REVENGE, rivalNews } from './rivals.js';
import { GOALS, goalText } from './goals.js';
import { NIGHTS } from './nights.js';
import { EXTRAS, stakes, ending as climbed } from './climb.js';
import { choose, price, place, afford, turnWords, trustWords, whoCame, SCENES } from './rounds.js';
import { ARRIVE, WHO, lostLine, ENDINGS, FRIENDS, FOES, staffLine, BACK } from './story.js';

const $ = id => document.getElementById(id), query = new URLSearchParams(location.search);
const pick = list => list[Math.floor(Math.random() * list.length)], cap = s => s[0].toUpperCase() + s.slice(1), dollars = n => '$' + Math.round(n).toLocaleString('en-CA');
const name = seat => PEOPLE[night.people[seat]].name, voice = seat => VOICES[night.people[seat]];
let home = null; // your career, while the daily table stands in for it
let room, career, night = null, hurry = false, leaving = false, lastLook = 0;
const money = chips => night?.table.prizes ? Math.round(chips).toLocaleString('en-CA') : dollars(career.dollars(chips)); // in a tournament the chips are only chips
const inHand = () => dollars(career.dollars(night.worth)); // what you'd take home if you got up now

// ---------- saving: this phone only ----------
const save = () => career.day ? daily.save(career) : store(career);
let walked = ''; // a night that couldn't be picked up again: said once in the lobby, so a missing table isn't a mystery
// A kept career, or null if this version of the game can't open it. It's tried out on a copy first.
function opens(text) {
  try {
    const old = JSON.parse(text); if (old?.v !== 1) return null;
    const c = new Career(old.seed, structuredClone(old)); c.self.name; c.save(); c.walkedOut(c.endings.at(-1)); for (const r of ROOMS) { c.shut(r); c.peopleFor(r); }
    return old;
  } catch (e) { console.warn(e); return null; }
}
function load() {
  let text = null; try { text = localStorage.getItem(KEY); } catch { /* private window */ }
  let old = text && opens(text);
  if (text && !old) { // put aside, never written over, and said so
    try { localStorage.setItem(`${KEY}-unread`, text); } catch { /* no room */ }
    walked = 'Your saved career couldn’t be opened, so it’s been put aside on this phone and this is a new one.';
  }
  if (query.has('seed')) old = null;
  career = new Career(old?.seed ?? (+query.get('seed') || Math.floor(Math.random() * 2 ** 31)), old);
  if (old?.sitting && !career.night) { const r = ROOMS.find(r => r.id === old.sitting.room); walked = `Your last night couldn’t be picked up again, so you took the ${dollars(old.sitting.chips * r.buyIn / NIGHT.stack)} in front of you and went home.`; save(); }
  try { if (sessionStorage.getItem(CAUGHT_UP)) { sessionStorage.removeItem(CAUGHT_UP); walked ||= 'Your career had moved on in another tab, so this one has caught up with it.'; } } catch { /* nothing to say */ }
  remember(career);
}

// ---------- waiting ----------
// Tap the table to hurry things along once you've folded.
let wake = null;
let skipping = false; // you've folded and asked for the end of the hand: nothing waits until playOut has got there
const wait = ms => new Promise(ok => { const t = setTimeout(ok, skipping ? 0 : hurry ? ms * .25 : ms * (+query.get('speed') || 1)); wake = () => { clearTimeout(t); ok(); }; });
const tableClear = async () => { while (document.querySelector('dialog[open]')) await wait(150); }; // nothing happens while you're reading

const still = async () => { for (let i = 0; i < 40 && room.moving; i++) await wait(50); }; // a slow phone finishes turning a card before we say what it was

// ---------- words over the table ----------
const tags = [null, 1, 2, 3].map(i => { if (!i) return null; const el = document.createElement('button'); el.type = 'button'; el.className = 'tag'; el.hidden = true; el.onclick = () => openNotes(i); $('tags').append(el); return el; }), did = ['', '', '', ''], backs = ['', '', '', ''];
const put = (el, [x, y]) => { if (Math.abs(el.x - x) < .4 && Math.abs(el.y - y) < .4) return; el.x = x; el.y = y; el.style.left = `${x}px`; el.style.top = `${y}px`; }; // a shift too small to see isn't worth laying the page out again
const wide = new Map(), measure = new ResizeObserver(list => list.forEach(e => wide.set(e.target, e.target.offsetWidth))); [...tags.slice(1), $('pot'), $('have')].forEach(el => measure.observe(el)); // measured only when they change: asking every picture is slow
const inside = (el, [x, y]) => { const half = (wide.get(el) || 0) / 2 + 4; return [Math.max(half, Math.min($('table').clientWidth - half, x)), y]; }; // never off the side of the screen
const have = () => room.words('have'); // your money, just in front of your chips
function pin() { // keep the words where the people are
  tags.forEach((el, i) => { if (el && !el.hidden) put(el, inside(el, room.chest(i))); });
  const el = $('pot'), low = room.words('board')[1], tall = upright.matches && innerHeight > 700; // chalked between the board and your cards where there's room, or else to the left, under the board
  put(el, inside(el, tall ? room.words('pot') : [room.words('pot')[0], Math.max(room.words('pot')[1], low + 38)])); put($('mine'), room.words('mine')); put($('have'), inside($('have'), have()));
}
function tell(seat, text, bet) { did[seat] = text ? `<em class="${bet ? 'bet' : ''}">${text}</em>` : ''; }
const write = (el, html) => { if (el.said === html && el.innerHTML) return; el.said = html; el.innerHTML = html; }; // only when it changes, so nothing that's already up arrives twice
let settled = true; // false while a finished hand is still being shown, so the money doesn't give it away
function words() {
  const g = night.g, over = g?.over && settled;
  tags.forEach((el, i) => { if (!el) return; const here = g ? night.before[i] > 0 : night.stacks[i] > 0; el.hidden = !here; if (!here) { el.said = ''; return; }
    const has = !g ? night.stacks[i] : over ? night.stacks[i] : night.before[i] - g.put[i];
    el.className = `tag${g && !g.over && g.turn === i ? ' turn' : ''}${g?.folded[i] ? ' out' : ''}`; write(el, g?.folded[i] && did[i] ? `<span class="tape">${name(i)} folds</span>` : `<span class="tape">${name(i)} <b>${has ? money(has) : over ? 'out' : 'all in'}</b></span>${backs[i]}${night.angry[i] ? '<small>Steaming</small>' : night.after(night.people[i]) ? '<small>Rival</small>' : ''}${i === night.light ? '<small>Your light</small>' : ''}${did[i]}`); });
  const mine = !g ? night.stacks[0] : over ? night.stacks[0] : night.before[0] - g.put[0];
  write($('pot'), g && !over ? `<small>Pot</small> ${money(pot(g))}` : ''); write($('have'), `You have <b>${money(mine)}</b>`); $('have').classList.toggle('turn', !!g && !g.over && g.turn === 0);
  const up = room.up, c = g?.cards[0]; $('mine').innerHTML = !c?.length || g.folded[0] || over ? '' : room.tricks.down ? `<small>${seen().includes('lift') ? 'Lift your cards' : 'Tap your cards to look'}</small>` : (up ? cap(handName(score([...c, ...g.board.slice(0, up)]))) : c[0] >> 2 === c[1] >> 2 ? 'A pair' : '') + (hint ? `<small>${hint}</small>` : '');
}
// Tonight's goal, on one line at the top of the table. On a special night, what everyone's watching for instead.
function goalLine() {
  if (career.day) { $('goal').hidden = false; $('goal').classList.remove('done'); $('goal').textContent = career.line; return; } // the daily table counts hands instead
  const goal = career.goal, news = nightLine(); if (news) { const el = $('goal'); el.hidden = false; el.textContent = news[0]; el.classList.toggle('done', !!news[1]); return; }
  if (!goal && night.table.deep) { const el = $('goal'); el.hidden = false; el.classList.remove('done'); el.textContent = `No limit, ${stakes(career.room, night.stakes.big / 2)}`; return; } // a cash game: what the blinds are
  const need = goal && GOALS[goal.id].need, el = $('goal'); el.hidden = !goal; if (!goal) return;
  el.classList.toggle('done', goal.done); el.textContent = `${goal.done ? '✓ ' : ''}${goalText(goal, money)}${need && !goal.done ? `, ${goal.count} so far` : ''}`;
}
function nightLine() { // [words, true if it's urgent], or null on an ordinary night
  const { levels, raid, dark } = night.table, { small, big } = night.stakes; if (dark) return night.light ? [`Your light is on ${name(night.light)}`, false] : null; if (raid) return night.end === 'raid' ? ['The police are here', true] : [['No sign of the police', 'A siren, far off', 'Blue lights outside'][night.heat], night.heat === 2];
  if (!levels) return null; const more = levels.every - (Math.max(1, night.hand) - 1) % levels.every - (night.g?.over ? 1 : 0); return [`Blinds ${small} and ${big}. ${more ? `Up in ${more} hand${more === 1 ? '' : 's'}` : 'Up next hand'}`, false];
}
let told = 0; // which words are up
const rise = (el, from = '0 5px') => { if (!prefs.calm) el.animate([{ opacity: 0, translate: from }, { opacity: 1, translate: '0 0' }], { duration: 180, easing: 'cubic-bezier(.2, .8, .3, 1)' }); }; // words arrive, they don't blink on
const story = html => { told++; const el = $('story'), same = el.innerHTML === html; el.innerHTML = html; if (html && !same) rise(el); };
const aside = html => { story(html); const mine = told; setTimeout(() => { if (told === mine) story(''); }, 4000); }; // on your turn it lies over your cards, so it doesn't stay
// Speech sits above the head, or beside it when the head is right under the top row of buttons.
function says(seat, text, ms = 2800) { speak(night.people[seat], text); const el = $('says'); el.textContent = text; el.hidden = false; rise(el); const w = $('table').clientWidth, top = document.querySelector('header').offsetHeight + el.offsetHeight + 2; let [x, y] = room.crown(seat);
  if (y < top) x += el.offsetWidth / 2 + (room.chest(seat)[1] - y) * .4; // no room above the head: beside it, never over the face
  put(el, [Math.max(100, Math.min(w - 100, x)), Math.max(top, y)]); clearTimeout(says.t); says.t = setTimeout(() => { el.hidden = true; }, ms); }

// ---------- buttons ----------
let quick = null; // the same choice made with your hands: flick the cards away to fold, knock twice to check
const running = () => { if (career.sitting?.tries) { career.sitting.tries = 0; save(); } }; // a night you came back to is running again
function buttons(list, kind = '') {
  running();
  return new Promise(ok => { quick = v => { const b = list.find(b => b.value === v && !b.off); if (!b) return false; quick = null; $('moves').innerHTML = ''; ok(v); return true; }; const box = $('moves'); box.innerHTML = ''; box.className = kind;
    for (const b of list) { const el = document.createElement('button'); el.type = 'button'; el.className = b.kind || ''; el.disabled = !!b.off; el.innerHTML = b.text + (b.small ? `<small>${b.small}</small>` : ''); el.onclick = () => { quick = null; box.innerHTML = ''; ok(b.value); }; box.append(el); } });
}

// A button whose words have just changed under your thumb (Check became Call) doesn't answer for a moment.
const holdIfNew = (el, was) => { if (!el || !was || el.textContent === was) return; const since = performance.now(), go = el.onclick; el.onclick = e => { if (performance.now() - since > 400) go(e); }; };
const middle = () => offered ? $('moves').querySelector('.check, .call')?.textContent : ''; // what the middle button says while picking ahead

// While somebody else decides, you can pick your move ahead (ahead.js). Tap it again to change your mind. The two sit where
// Fold and Check or Call will be, so a tap that comes a moment late still means the same thing. The row goes the moment the price
// changes and comes back with the new one, so the words never change under your thumb.
let plan = null, offered = ''; // what you've picked, and what's on the buttons
const AHEAD = { pass: p => p.price ? 'Fold' : 'Check or fold', check: () => 'Check', call: p => `Call<small>${money(p.price)}</small>` };
function offerAhead() {
  const list = learning() || night.again || skipping ? [] : aheadFor(night.g), now = JSON.stringify(list); if (now === offered) return; const keep = plan?.kind === 'pass' && list.find(p => p.kind === 'pass'), was = middle(); noAhead(); if (!list.length) return; plan = keep || null; // “check or fold” still means what it said
  offered = now; const box = $('moves'); box.className = 'ahead'; box.innerHTML = list.map(p => `<button type="button" class="${p.kind}" aria-pressed="${p === keep}">${AHEAD[p.kind](p)}</button>`).join('');
  const all = [...box.children]; all.forEach((b, i) => { b.onclick = () => { running(); plan = plan === list[i] ? null : list[i]; all.forEach((b, k) => b.setAttribute('aria-pressed', plan === list[k])); }; });
  holdIfNew(all[1], was);
}
function noAhead() { plan = null; if (offered) { offered = ''; $('moves').innerHTML = ''; } }

// ---------- the first night teaches ----------
// One thing at a time, the first time it comes up. Skippable. `hint` says how good your cards are.
let hint = '';
const learning = () => !career.taught || !!prefs.lesson, seen = () => prefs.lesson ?? career.told; // prefs.lesson: having it again, from the settings page. That's never written on your career
// The card sits up over the faces, so your cards and the buttons it's talking about stay in view. Unless it's about a face.
async function teach(id, title, text, portraits = [], kind = 'high') {
  if (!learning() || seen().includes(id)) return; seen().push(id); save();
  if (await dialog(`<div class="in"><h2>${title}</h2><p>${text}</p><button class="go" value="ok">Got it</button><button class="plain" value="skip">Skip the lesson</button></div>`, portraits, kind) === 'skip') { career.taught = true; prefs.lesson = null; hint = ''; save(); if (home) { home.taught = true; store(home); } } // at the daily table, your own career remembers too
}
// Reading somebody starts with how they play. What their face does is the last sentence, on purpose.
async function betLesson(i) {
  const who = night.people[i]; if (!learning() || seen().includes('faces')) return;
  await teach('faces', `What is ${name(i)} telling you?`, `${GIST[who]}</p><p><b>A bet is a story. Ask if it fits the person telling it.</b> Your notes say how everyone plays, and they count every bet you see turned over. People give small things away too, but everybody fidgets, so don’t trust it until you’ve seen it a few times.`);
}
const hello = (who, id, say, plays = GIST[who]) => `<div class="note"><canvas id="${id}"></canvas><p>${say ?? VOICES[who].know.replace(/^He holds.*/, 'You’ve cleaned around him for years.')} <b>${plays}</b></p></div>`;
function rate() { // honest odds against everyone still in, the same sum the others do in their heads
  const g = night.g; if (!learning() || g.over) { hint = ''; return; }
  const foes = live(g).length - 1, even = 1 / (foes + 1), c = chance(g.cards[0], g.board, Math.random, 300, foes) / even;
  hint = c > 1.7 ? 'Strong. Worth a bet.' : c > 1.2 ? 'Good.' : c > .85 ? 'So-so. Fine if it’s cheap.' : toCall(g, 0) ? 'Weak. Folding is fine.' : 'Weak. Check if you can.';
}

// ---------- your move ----------
const showBacks = r => r.forEach((h, i) => { if (h) backs[i] = `<small class="backs">${h.map(r => RANKS[r].replace('T', '10')).join(' ')}</small>`; });
async function yourMove() {
  if (night.again) { hurry = true; return night.again; } hurry = false; // the daily table, opened again: the moves you'd made this hand play themselves
  const g = night.g, picked = plan, m = aheadMove(plan, g); let was = middle(); noAhead(); if (m) return m; if (picked) aside(picked.kind === 'call' ? 'The price went up, so it’s your choice again.' : 'Somebody bet, so it’s your choice again.');
  if (learning() && !seen().includes('lift')) await Promise.race([new Promise(ok => { lifted = ok; }), wait(9000).then(() => { if (night?.g === g) lift(); })]); // the first time, everything waits until you've looked
  const can = choices(g), bet = g.lastBettor < 0 && g.street > 0 ? 'Bet' : 'Raise'; rate(); words();
  if (!g.street) await teach('cards', 'Your two cards', `${g.house.ante ? 'Everyone puts a little in' : 'Two people put in the blinds'} before the cards come${g.house.ante ? '' : ', and it moves around the table'}. Only you can see your two. Five more get turned up in the middle for everyone, and the best five cards win. ${can.call ? `It costs ${money(can.call)} to stay in. <b>Folding most weak hands is good poker,</b> and you can just flick the cards away.` : ''} The words beside your cards say how good they are, just for tonight.`);
  else if (can.check) await teach('check', 'Nobody has bet', '<b>Check</b> to pass for free, or <b>bet</b> to make the others pay to stay. If they all let go, you win without showing a thing. Two taps on the felt is a check too.');
  else await teach('call', `${name(g.lastBettor)} bet`, `<b>Fold</b> and lose only what’s already in. <b>Call</b> to match it and see more. <b>Raise</b> to ask how sure ${voice(g.lastBettor).they} really is.`);
  for (;;) {
    const extra = [], over = career.watched >= EDGES.watch.each;
    // How closely you're being watched. Every crooked move makes it worse.
    const eyes = career.danger < 0 ? 'The cameras can’t see this seat yet' : ['The cameras are on the slots', 'One camera is turning this way', 'A camera is on your table', 'Someone upstairs is watching you', 'Don’t'][career.danger];
    if (career.has('watch') && !over && lastLook && night.faces[lastLook]) extra.push({ text: `Go over ${name(lastLook)}’s last move`, kind: 'edge', value: 'watch' });
    if (!backs.some(Boolean) && career.canRead) extra.push({ text: 'Read the backs', small: career.reads ? 'Nobody will know' : eyes, kind: 'edge', value: 'backs' });
    if (career.can('ace')) extra.push({ text: 'Swap in the spare ace', small: 'Under the table. No camera can see it', kind: 'edge', value: 'ace' });
    if (career.can('breaker')) extra.push({ text: 'Trip the breaker', small: eyes, kind: 'edge', value: 'dark' });
    // One edge gets its own button. More than one go behind a single button, so your cards stay the main thing.
    const row = extra.length > 1 ? [{ text: 'Your edges', kind: 'edge', value: 'edges' }] : extra;
    const asked = buttons([...row,
      { text: 'Fold', kind: 'fold', value: 'fold', off: !can.fold }, can.check ? { text: 'Check', kind: 'call', value: 'check' } : { text: 'Call', small: money(can.call), kind: 'call', value: 'call' },
      { text: bet, kind: 'bet', value: 'raise', off: !can.raise }]), amount = can.raise && betBar($('moves'), betSizes(g, can, bet)); holdIfNew($('moves').querySelector('button.call'), was); was = ''; let m = await asked;
    if (m === 'edges') m = await buttons([...extra, { text: 'Back', kind: 'edge', value: '' }], 'list');
    if (!m) continue;
    if (m === 'watch') { const f = career.watchAgain(lastLook); save(); room.sign(lastLook, f.look, f.long, 1.7); aside(`${name(lastLook)}, once more.${f.type === 'raise' ? ` ${[MANNER[f.size], MANNER[f.pace]].filter(Boolean).join(' and ').replace(/^./, x => x.toUpperCase()) || 'A normal bet for them'}.` : ''}`); continue; }
    if (m === 'backs') {
      const r = career.readBacks(); save(); play('camera'); room.watch(watching(career)); if (r === 'caught') return null;
      showBacks(r); aside('The marks don’t show suits.'); words(); continue;
    }
    if (m === 'ace') {
      const k = career.swapAce(); save();
      lift(); room.swapMine(k, SPARE_ACE); rate(); words(); aside('The spare ace of spades is in your hand. Don’t win with it if the real one is showing.'); continue;
    }
    if (m === 'dark') { const r = career.tripBreaker(); play('camera'); room.watch(watching(career)); if (r !== 'caught') career.sitting.chips = night.worth; save(); return null; }
    return m === 'raise' ? { type: m, to: amount() } : { type: m };
  }
}

// The sizes for bet.js: shares of the pot, and everything. A pot-sized raise is marked before the flop, and two thirds after it.
function betSizes(g, can, bet) {
  const { min, max } = can.raise, size = pot(g) + can.call, all = max >= g.stacks[0] + g.put[0], sizes = [];
  for (const [text, share] of [['Half pot', .5], ['⅔ pot', 2 / 3], ['Pot', 1]]) { const value = Math.max(min, Math.round(g.level + size * share)); if (value < max && !sizes.some(s => s.value === value)) sizes.push({ text, value }); }
  const at = Math.max(0, sizes.length - (g.street ? 2 : 1)); sizes.push({ text: all ? 'All in' : 'The most', value: max });
  return { sizes, at, min, max, step: g.house.big, cost: to => money(to - g.put[0]), name: to => all && to === max ? 'All in' : bet };
}

// ---------- your cards, before you've looked ----------
let lifted = null;
function lift() { if (!room.tricks.down) return; room.tricks.pickUp(); if (!seen().includes('lift')) { seen().push('lift'); save(); } lifted?.(); lifted = null; if (night?.g) words(); }

// ---------- big moments ----------
// Something worth watching. A tap runs the rest of it at four times the speed.
async function moment(seconds) { runout = true; room.pace = hurry ? 2 : 1; await wait(seconds * 1000); await still(); runout = false; room.pace = hurry ? 2 : 1; }
let counting; // big gold words, and money that counts up
function shout(text, small = '') { clearInterval(counting); const el = $('shout'); el.innerHTML = ''; void el.offsetWidth; el.innerHTML = text + (small ? `<small>${small}</small>` : ''); }
function countUp(chips) { shout(''); const began = performance.now(), el = $('shout'); el.innerHTML = '<span></span>'; counting = setInterval(() => { const t = Math.min(1, (performance.now() - began) / 1600); el.firstChild.textContent = `+${money(chips * t ** 1.4)}`; if (t === 1) clearInterval(counting); }, 40); }
function burst(at) { const el = $('flash'); el.className = ''; put(el, at); void el.offsetWidth; el.className = 'go'; }
const clearFelt = () => { $('pot').textContent = ''; }; // the pot is written where these cards go. `words` writes it again
const BIG = 80; // chips won in one hand that count as a big one: 20 big blinds, the most one person can put in
// All in: the room goes dark around the lamp and time slows while the chips go out. Faces never slow down.
function bigBet(seat) {
  room.slow(.9); room.push = 1; $('table').classList.add('hush'); burst(seat ? room.chest(seat) : room.place(0, 0, .6));
}
function breathe() { room.push = 0; $('table').classList.remove('hush'); }
// The table is yours, or you're out of chips. A moment before the words. A tap skips it.
async function lastLight(end) {
  if (end !== 'won' && end !== 'broke') return; runout = true; const won = end === 'won'; $('table').classList.add(won ? 'gold' : 'broke'); room.push = won ? .7 : -1; room.lamp = won ? 1.25 : .5;
  if (won) { story(''); room.clear(); for (const i of [1, 2, 3]) room.leave(i); room.tricks.cleaned(); } else play('broke', .4); await wait(won ? 2600 : 1700); runout = false;
}
function lightsUp() { shout(''); $('table').classList.remove('gold', 'broke'); room.lamp = 1; room.unpour(); breathe(); }
let runout = false; // all in and called: a tap turns the next card now

// ---------- one hand ----------
let landed = 0, dealtTonight = 0; // chips that have reached the pot, and hands dealt since you sat down
const chipsFor = n => Math.ceil(n / 10);
let given = false; // has this hand's pot gone to whoever won it?
function paid(seat, chips, ante, all) {
  if (chips <= 0) return; const hand = night.g, worth = () => night?.g === hand && !given ? landed = Math.min(landed + chips, pot(hand)) : null;
  if (all) { play('allin'); play('shove', .1); return room.shove(seat, worth); } // the whole stack goes in
  room.setPile(seat, night.before[seat] - night.g.put[seat]); if (seat && !ante && !hurry) room.tricks.bet(night.people[seat], seat, 4, chipsFor(chips), worth); else room.throwChips(seat, 4, chipsFor(chips), worth, ante ? .3 : 1);
}
// You've folded: a slip that goes straight to the end of the hand. Watching is how you learn their faces, so it's only an offer,
// unless you've asked for it every time on the settings page.
let skipped = false; // the hand on the table ended that way
function offerSkip() { const now = () => { skipping = true; hurry = true; room.pace = 2; wake?.(); }; if (prefs.skip) return now(); buttons([{ text: 'Skip to the end', kind: 'quiet', value: 'skip' }]).then(now); }
// Everyone still in plays the rest at once, the same way they would have. Then the table catches up, and `ending` shows who won.
async function playOut() {
  const g = night.g, out = [...g.folded]; while (!g.over) night.theirs(); save(); skipping = false; skipped = true;
  g.folded.forEach((f, i) => { if (f && !out[i]) room.fold(i); tell(i, f && i ? 'Folds' : ''); if (night.before[i]) room.setPile(i, night.before[i] - g.put[i]); });
  breathe(); landed = pot(g); room.setPile(4, landed); const s = room.showBoard(g.board); room.up = g.board.length; words(); await wait(s * 1000);
}
async function hand() {
  noAhead(); const g = night.startHand(); save(); goalLine(); const dealt = night.before.map((s, i) => i).filter(i => night.before[i]);
  hurry = !!night.moves?.length; skipping = skipped = false; settled = false; lastLook = 0; room.up = 0; did.fill(''); backs.fill(''); hint = ''; $('moves').innerHTML = ''; story(''); room.undim(); room.spotlight([]); room.setPile(4, 0); room.dealer(night.dealer);
  const riffled = dealtTonight++ % 4 === 0; landed = 0; given = false; if (dealtTonight === 1) greet(); if (riffled) { room.clear(); words(); await moment(room.tricks.shuffle()); }
  const from = dealt.findIndex(i => i > night.dealer), order = from < 0 ? dealt : [...dealt.slice(from), ...dealt.slice(0, from)], time = room.deal(order, g.cards[0], true); breathe(); runout = given = false; room.pace = 1;
  setTimeout(() => { if (night?.g === g && !g.over) room.peek(order); }, time * 1000 - 150);
  for (const i of dealt) paid(i, g.put[i], true); if (!riffled) play('shuffle', 0, .5); words(); await wait(time * 1000 + 250);
  await playHand(g);
}
const THINK = { quick: 80, '': 500, slow: 1700 }; // how long somebody takes, which now and then says something (manner in players.js). In your notes too, so nothing is lost if you hurry
// Everyone's turn, until the hand is over. A night you've come back to starts here, in the middle of one.
async function playHand(g) {
  let street = g.street;
  const next = async () => { if (g.over || g.street === street) return; const had = room.up ? g.board.slice(0, room.up).includes(SPARE_ACE) : false; await wait(750); if (skipping) return; street = g.street; did.forEach((_, i) => { if (!g.folded[i]) did[i] = ''; }); const close = g.board.length === 5 && !g.folded[0] && !hurry && pot(g) >= BIG * 2; if (close) { story(''); clearFelt(); room.push = .5; await moment(room.tricks.squeeze(g.board[4])); room.push = 0; } const s = close ? 0 : room.showBoard(g.board); room.up = g.board.length; rate(); words(); if (!hurry && !g.folded[0] && pot(g) >= BIG) speak('dealer', ['The flop.', 'The turn.', 'The river.'][g.board.length - 3]); if (!hurry) story(!had && night.sleeve !== null && !g.folded[0] && g.board.includes(SPARE_ACE) ? 'The real ace of spades. <b>Win a showdown now and they’ll see two.</b>' : ''); await wait(s * 1000 + 200); };
  while (!g.over) {
    if (skipping) { await playOut(); break; }
    if (g.turn === 0) {
      room.attend(0); const had = g.put[0], m = await yourMove(); if (!m) return night.outcome?.off ? lightsOut() : undefined; // the lights went out, or you were caught
      night.yours(m); career.sitting.chips = night.worth; save(); story('');
      if (m.type === 'fold') { hurry = false; room.fold(0); hint = ''; if (!g.over) { story('You fold. Tap the table to hurry them along.'); offerSkip(); } } else if (m.type === 'check') room.knock(); else { if (m.type === 'raise' && g.put[0] >= night.before[0]) { bigBet(0); speak('dealer', 'All in.'); setTimeout(breathe, 1500); } paid(0, g.put[0] - had, false, g.put[0] >= night.before[0]); }
    } else {
      room.attend(g.turn); words(); offerAhead(); await wait(g.folded[0] ? 170 : 300); await tableClear(); if (skipping) continue;
      const had = [...g.put], a = night.theirs(); save(); await wait(THINK[a.pace] * (g.folded[0] ? .5 : 1) + (g.folded[0] ? 0 : Math.random() * 300)); await tableClear(); // it's decided and saved before they've finished thinking, so closing the game doesn't change it
      if (offered && g.turn !== 0 && JSON.stringify(aheadFor(g)) !== offered) { if (g.over) noAhead(); else offerAhead(); }
      const i = a.seat, cost = g.put[i] - had[i], owed = Math.max(...had) - had[i];
      if (a.type === 'fold') { room.fold(i); tell(i, 'Folds'); } else {
        const all = night.before[i] - g.put[i] <= 0, big = all && a.type === 'raise';
        room.sign(i, a.face.look, a.face.long); if (a.face.look || a.type === 'raise') lastLook = i; if (big) { bigBet(i); if (!g.folded[0]) speak('dealer', 'All in.'); } room.gesture(i, a.type === 'check' ? 'knock' : big ? 'shove' : 'bet'); paid(i, cost, false, all && cost > 0); tell(i, a.type === 'check' ? 'Checks' : all ? `All in ${money(cost)}` : a.type === 'call' ? `Calls ${money(cost)}` : `${owed ? 'Raises' : 'Bets'} ${money(cost)}`, a.type === 'raise');
        if (big) { if (!g.folded[0]) await wait(900); setTimeout(breathe, 700); }
      }
      words(); if (a.type === 'raise' && !g.folded[0]) await wait(500);
      if (a.type === 'raise' && g.street > 0 && !g.folded[0]) await betLesson(i);
    }
    words(); await next();
  }
  await ending();
}

// The hand never happened. Everyone gets their chips back in the dark.
async function lightsOut() {
  given = true; // anything still in the air has nowhere to land
  $('room').classList.add('dark'); $('tags').hidden = true; story(''); await wait(900);
  room.clear(); room.setPile(4, 0); night.stacks.forEach((s, i) => room.setPile(i, s)); did.fill(''); backs.fill(''); hint = ''; settled = true; room.up = 0; words();
  await wait(500); $('room').classList.remove('dark'); $('tags').hidden = false; story('The lights are back. Nobody can agree on the hand, so everyone takes their chips back.');
  career.afterHand(); goalLine(); police(); save(); await wait(2400); const news = raidNews(); if (news) { story(news); await wait(2600); }
}

// How it ended, and what there was to learn.
const MANNER = { big: 'bet more than usual', small: 'bet less than usual', slow: 'took a while', quick: 'didn’t stop to think' };
const DID = { bluff: 'was bluffing', strong: 'had it', weak: 'let it go', medium: 'had a so-so hand' };
async function ending() {
  const g = night.g, r = night.outcome, inIt = !g.folded[0]; skipping = false; quick = null; $('moves').innerHTML = ''; await tableClear(); await wait(400);
  if (r.shown) {
    if (inIt) hurry = false;
    const show = () => { did.fill(''); words(); for (const i of live(g)) room.turnUp(i, g.cards[i]); }; // the words go first, or they'd cover the cards
    const early = g.turnedUp !== undefined; if (early) { runout = true; show(); if (inIt) speak('dealer', 'Cards up, please.'); room.push = .6; if (inIt) $('table').classList.add('hush'); await wait(1000); } // all in: hands go face up before the last cards
    for (let b = Math.max(3, room.up); b <= g.board.length; b++) if (b > room.up) { room.up = b; const slow = early && inIt && !hurry; room.pace = hurry ? 2 : 1; if (slow && b === 5) clearFelt(); const s = slow && b === 5 ? room.tricks.squeeze(g.board[4]) : room.showBoard(g.board.slice(0, b), slow); if (!s) continue; await wait(early ? s * 1000 : 500); if (early) await still(); words(); await wait(early ? 350 : 0); }
    runout = false;
    if (!early) { show(); await wait(700); }
    if (r.winner >= 0) { clearFelt(); // the winning five come up together. A rare hand of yours gets its own entrance
      const mine = r.winner === 0, what = handName(r.scores[r.winner]), how = mine && ENTRANCE[what], five = inOrder(bestFive([...g.cards[r.winner], ...g.board])); if (how) { burst(room.place(0, .3, .62)); room.push = .5; room.lamp = 1.2; }
      const s = room.tricks.crown(five, how || 'plain'); if (how) { const word = setTimeout(() => { if (night?.g === g) shout(how === 'royal' && five[0] >> 2 === 8 ? 'Royal flush' : cap(what.replace(/^a /, ''))); }, 750); await moment(s + .7); clearTimeout(word); shout(''); room.lamp = 1; } else await moment(hurry ? .4 : 1.1);
    }
  } else if (r.bluffShown > 0) room.turnUp(r.bluffShown, g.cards[r.bluffShown]);
  if (!hurry) await still(); breathe(); const winners = r.winners, n = night, alone = winners.length === 1 && !winners[0], big = alone && r.change >= BIG; play('rake', 0, alone ? .4 : .6);
  winners.forEach(w => { if (w) room.gesture(w, 'rake'); }); given = true; const worth = w => () => night === n && n.g === g ? n.stacks[w] : null;
  if (!alone) { room.pushPot(winners.map(w => [w, worth(w)])); await wait(450); }
  else if (big) { $('table').classList.add('gold'); room.lamp = 1.25; countUp(r.change); await moment(Math.max(2.2, room.tricks.big(worth(0)))); setTimeout(() => shout(''), 700); $('table').classList.remove('gold'); room.lamp = 1; }
  else await moment(room.tricks.small(worth(0)));
  settled = true; hint = ''; for (let i = 0; i < 4; i++) if (!winners.includes(i)) room.setPile(i, night.stacks[i]);
  // Two people can each win a pot without splitting one: a short stack takes the main pot, and someone else the side pot.
  const shared = r.pots.find(p => p.take.length > 1), sides = !shared && winners.length > 1, main = r.pots[0]?.take[0];
  const lines = [], won = winners.includes(0), first = main || (winners.find(w => w) ?? 0); // the main pot's winner, if that isn't you
  if (r.shown) {
    const what = handName(r.scores[shared ? shared.take[0] : winners[0]]), took = w => `${w ? `<b>${name(w)} wins</b>` : '<b>You win</b>'} ${w === main ? money(r.won[w]) : `the ${money(r.won[w])} side pot`} with ${handName(r.scores[w])}.`;
    if (sides) lines.push(...[main, ...winners.filter(w => w !== main)].map(took), ...inIt && !won ? [`You had ${handName(r.scores[0])}.`] : []);
    else lines.push(shared ? `Split pot, ${what}.` : won ? `<b>You win ${money(r.change)}</b> with ${what}.` : `<b>${name(first)} wins</b> with ${what}.${inIt ? ` You had ${handName(r.scores[0])}.` : ''}`);
    if (r.odds !== null) lines.push(`You were ${Math.round(r.odds * 100)}% to win when it went in.`);
  } else lines.push(won ? `Everyone lets go. <b>You win ${money(r.change)}.</b>` : `${name(first)} takes it.`);
  if (r.bluffShown > 0) { lines.push(`${cap(voice(r.bluffShown).they)} shows you: a bluff.`); says(r.bluffShown, voice(r.bluffShown).show); }
  const l = r.lessons.findLast(l => r.shown && !g.folded[l.seat]) ?? r.lessons.at(-1); // someone who showed their cards, before someone who let go
  const kind = cards => handKind(score(cards)), some = l?.mind === 'bluff' && r.shown && !g.folded[l.seat] && kind([...g.cards[l.seat], ...g.board]) > kind(g.board), meant = some ? 'was betting more than that hand was worth' : l && DID[betMind(l)]; // “bluffing” reads wrong beside a pair of kings
  if (l?.type === 'raise' && (l.size || l.pace || l.seat !== r.bluffShown)) lines.push(`${name(l.seat)} ${l.size || l.pace ? `${[MANNER[l.size], MANNER[l.pace]].filter(Boolean).join(' and ')}${l.seat === r.bluffShown ? '' : ` and ${meant}`}` : meant}.`); // what the bet was. A face is never mentioned, it only goes in your notes
  if (r.busted.length) lines.push(`${r.busted.map(name).join(' and ')} ${r.busted.length > 1 ? 'are' : 'is'} out.`);
  if (inIt && Math.abs(r.change) >= BIG / 2) speak('dealer', shared ? 'Split pot.' : won && (!sides || !main) ? 'Your pot.' : `${name(first)} takes it.`);
  if (r.shown) { if (first) { room.look(first, 'win'); if (inIt && Math.abs(r.change) > 24) says(first, pick(voice(first).win)); } else { const loser = live(g).find(i => i); if (loser) { room.look(loser, 'lose'); if (r.change > 24) says(loser, pick(voice(loser).lose)); } } }
  const foe = night.people.indexOf(night.table.rival); if (foe > 0) { if (r.busted.includes(foe) && night.cleaned.includes(foe)) says(foe, GRUDGES[night.table.rival].settled); else if (!night.stacks[0] && winners.includes(foe)) says(foe, GRUDGES[night.table.rival].even); }
  if (r.twin) lines.push('<b>Two aces of spades.</b> Everybody can count.');
  for (const i of r.angry) { lines.push(`${name(i)} is losing ${voice(i).their} temper.`); says(i, voice(i).hot); }
  for (let i = 1; i < 4; i++) room.flush(i, night.angry[i] ? .95 : 0);
  for (const i of r.busted) if (alone && !night.end && !night.took[i]) room.tricks.knockout(i, worth(0)); // truly out, not just calling it a night: their last chip rolls over to you
  const had = career.goal?.done; if (career.afterHand()) lines.push('<b>Your best hand yet.</b>');
  const reached = !had && career.goal?.done; if (reached) { lines.push(`<b>That’s tonight’s goal.</b> The night crew owes you ${dollars(career.room.tip)}.`); play('goal', .5); } goalLine();
  const left = night.table.hands - night.hand; if (career.twist === 'bus' && left > 0 && left <= 3 && !night.end) lines.push(`<b>${['One more hand', 'Two more hands', 'Three more hands'][left - 1]} until the last bus.</b>`);
  const news = raidNews(); if (news) lines.push(news); police();
  did.fill(''); words(); story(lines.join(' ')); save(); remark();
  if (r.shown && inIt) await teach('show', won ? 'You had the best five' : 'Someone had better', `The best five cards take the pot. <b>Hand ranks</b>, at the top of the screen, shows what beats what.${r.lessons.some(l => l.type === 'raise') ? ' And now you know what that bet was. It’s in your notes.' : ''}`);
  if (career.canBuyBack) {
    if (await buttons([{ text: 'Go home', kind: 'quiet', value: '' }, { text: 'Buy back in', small: money(NIGHT.stack), kind: 'next', value: 'in' }])) { career.buyBack(); save(); room.setPile(0, night.stacks[0]); words(); story('You take off a shoe. The dealer counts it twice.'); await wait(1600); for (const i of r.busted) room.leave(i); return; }
    return;
  }
  if (night.end) { await buttons([{ text: 'Go on', kind: 'next', value: 1 }]); return; }
  if (leaving) return;
  const canShow = career.canShow && !leaving;
  if (canShow || inIt && (r.shown || Math.abs(r.change) > 12) || r.bluffShown > 0 || r.busted.length || reached || news || learning() && l) { hurry = false; const go = () => [career.day ? { text: 'Take a break', kind: 'quiet', value: 'out' } : { text: night.table.prizes ? 'Get up' : 'Cash out', small: inHand(), kind: 'quiet', value: 'out' }, ...career.refill && !itself() ? [{ text: 'Top up', small: money(career.refill), value: 'top' }] : [], { text: 'Next hand', kind: 'next', value: 'on' }];
    let m = await buttons(canShow ? [{ text: 'Show them your cards', kind: 'edge', value: 'show' }, ...go()] : go());
    if (m === 'show') { room.turnUp(0, g.cards[0]); story(career.showOne() === 'good' ? 'You had it. <b>They’ll believe your next bet.</b>' : 'You had nothing. <b>They’ll start calling you.</b>'); save(); m = await buttons(go()); }
    if (m === 'top') { topUp(); m = await buttons(go()); }
    if (m === 'out') leaving = true; }
  else if (skipped) { hurry = false; await Promise.race([buttons([{ text: 'Next hand', kind: 'next', value: 'on' }]), wait(r.shown ? 4000 : 1800)]); } // it went by fast, so there's time to read it
  else { if (r.shown) hurry = false; await wait(l ? 2200 : 1100); } // hurried or not, there's time to read who won
  if (!leaving && itself()) topUp();
  for (const i of r.busted) room.leave(i); if (night.light) light();
}

// Back to a full stack from your bankroll (career.js), by tap or by itself. By itself it never puts in the last of your money for part of a stack.
const itself = () => prefs.topUp && career.short > 0 && career.refill === career.short;
function topUp() { const chips = career.topUp(); if (!chips) return; save(); play('chips'); room.setPile(0, night.stacks[0]); words(); }

// What just changed about the police, said once, after the hand it happened in.
let heard = 0;
function raidNews() {
  if (night.end === 'raid') return '<b>The doors open. Hands flat on the table, everybody.</b>'; const was = heard; heard = night.heat; if (heard === 2 && night.late) return '<b>They could walk in after any hand now.</b>';
  return heard === was ? '' : heard === 1 ? '<b>A siren, far off.</b> Nobody looks up.' : '<b>Blue lights outside.</b> One more hand is safe.';
}
const police = () => { $('table').classList.toggle('police', night?.heat === 2 || night?.end === 'raid'); if (night?.end === 'raid') { room.watch({ camera: 0, guard: 'close' }); play('knock', 0, 1.6); play('knock', .3, 1.6); } };

// One hello before the first card: from whoever wants revenge, or else from anyone, picked at random.
function greet() {
  if (!career.taught) return; const foe = night.people.indexOf(night.table.rival); if (foe > 0) return says(foe, GRUDGES[night.table.rival].want);
  const seats = [1, 2, 3].filter(i => night.stacks[i] && voice(i).hello && (career.who === 'cleaner' || !/cleaner|mop/.test(voice(i).hello))); if (seats.length) { const i = pick(seats); says(i, voice(i).hello); }
}

// Ambrose says what he's noticed about you, once each time it changes. It's what he's really playing by.
let said = '';
function remark() {
  const seat = night.people.indexOf('ambrose'); if (seat < 1 || night.end || !night.stacks[seat] || !$('says').hidden) return;
  const h = habit(career.you.ambrose); if (h && h !== said) { said = h; says(seat, VOICES.ambrose.habits[h], 3600); }
}

// ---------- short scenes ----------
// Plays on the real table with only Ambrose sitting there. Tap Go on to hurry it, or skip the lot.
async function scene(beats) {
  room.clear(); room.undim(); room.dealer(-1); room.watch({ camera: 0, guard: '' }); for (let i = 0; i < 5; i++) room.setPile(i, 0); for (let i = 1; i < 4; i++) { room.seat(i, null); tags[i].hidden = true; } room.seat(room.HOUSE, 'ambrose');
  $('pot').innerHTML = $('have').innerHTML = $('mine').innerHTML = ''; $('says').hidden = true; document.querySelector('header').hidden = true;
  for (const b of beats) {
    room.mood(b); if (b.empty) room.seat(room.HOUSE, null); if (b.look) room.look(room.HOUSE, b.look); story(b.text);
    const last = b === beats.at(-1), tap = buttons([...last ? [] : [{ text: 'Skip', kind: 'quiet', value: 'skip' }], { text: 'Go on', kind: 'next', value: 'on' }]);
    if (await (last ? tap : Promise.race([tap, wait(2600 + b.text.length * 22)])) === 'skip') break;
  }
  $('moves').innerHTML = ''; story('');
}

// ---------- cards you read ----------
function dialog(html, portraits = [], kind = '') {
  const d = $('card'); d.innerHTML = html; d.className = kind; d.tabIndex = -1; if (!d.open) d.showModal(); d.focus(); d.scrollTop = 0; for (const [sel, who, look] of portraits) portrait(d.querySelector(sel), who, look);
  return new Promise(ok => {
    let answered = false;
    d.oncancel = e => { if (d.querySelector('[data-close]')) ok(null); else e.preventDefault(); }; // Escape only shuts the ones you can leave
    d.onclose = () => { if (!answered && !d.open && !d.querySelector('[data-close]')) { d.showModal(); d.focus(); } }; // a phone's Back pressed twice shuts it anyway, so it comes straight back
    d.querySelectorAll('button:not([type=button])').forEach(b => { b.onclick = () => { answered = true; d.close(); ok(b.value); }; });
  });
}
const RANKING = [['Straight flush', 'five in a row, one suit', '5 6 7 8 9♠'], ['Four of a kind', '', '9 9 9 9'], ['Full house', 'three and a pair', 'Q Q Q 4 4'], ['Flush', 'five of one suit', '2 5 8 J K♥'], ['Straight', 'five in a row', '5 6 7 8 9'], ['Three of a kind', '', '7 7 7'], ['Two pair', '', 'K K 3 3'], ['A pair', '', '10 10'], ['High card', 'nothing else', 'A']];
$('ranks').onclick = () => { if (!$('card').open) dialog(`<div class="in"><h2>What beats what</h2><p>Best at the top. You make the best five from your two and the five in the middle.</p><table>${RANKING.map(([a, b, c]) => `<tr><td>${a}${b ? `<small>${b}</small>` : ''}</td><td>${c}</td></tr>`).join('')}</table><button class="go" data-close>Back to the table</button></div>`); };
const KNOW = { bluff: 'a lot when bluffing', strong: 'a lot when holding something', weak: 'a lot when ready to give up' };
const LEAN = { big: 'Bets more than usual', small: 'Bets less than usual', slow: 'Takes a while', quick: 'Doesn’t stop to think' };
// Your notebook: a page for each person at the table. Opens from the Notes button, or by tapping someone or the tape with their name.
let page = 0;
function openNotes(seat) {
  if (!night || $('card').open) return; const here = [1, 2, 3].filter(i => night.people[i]); page = here.includes(seat) ? seat : here.includes(page) ? page : here[0];
  const who = night.people[page], faces = [], known = career.tips[who] || [], tells = career.tells[who], seen = night.notes[page], keys = [...new Set([...known.map(k => tells[k]), ...Object.keys(seen).filter(k => LOOKS[k])])], lean = career.has('trash') || career.knows ? leanOf(who, tells) : '';
  const count = k => Object.entries(DID).filter(([m]) => seen[k]?.[m]).map(([m, w]) => `${w} ${seen[k][m]}×`).join(', '), bets = seen.bet ? `<p><b>Bets you’ve seen turned over:</b> ${count('bet')}.</p>` : '', ways = Object.keys(LEAN).filter(k => seen[k] || k === lean).map(k => `<tr><td>${LEAN[k]}${k === lean ? '<small>More often when bluffing</small>' : ''}</td><td>${count(k)}</td></tr>`).join('');
  const rows = keys.map((k, n) => { const was = count(k), tip = known.find(m => tells[m] === k); faces.push([`#f${n}`, who, k]); return `<div class="note"><canvas id="f${n}"></canvas><p>${LOOKS[k].name}${tip ? `<br><b>${KNOW[tip].replace(/^a/, 'A')}</b>` : ''}${was ? `<small>Seen: ${was}</small>` : ''}</p></div>`; }).join('');
  dialog(`<div class="in"><h2>${PEOPLE[who].name}</h2>${night.canShine(page) ? '<button type="button" class="go" id="shine">Shine your light here</button>' : ''}<p>${ABOUT[who]}${night.after(who) ? ` <b>Tonight: ${GRUDGES[who].plays}</b>` : night.table.turns?.[who] ? ` <b>Tonight: ${turnWords(who, night.table.turns[who])[1].replace(/^./, c => c.toLowerCase())}</b>` : ''} ${EXTRAS.on ? trustWords(career, who) : career.beat?.includes(who) ? 'You’ve sent ' + voice(page).them + ' home before.' : ''}</p>${bets || '<p class="soft">You haven’t seen one of these bets turned over yet.</p>'}${ways ? `<table>${ways}</table>` : ''}${rows ? `<p class="soft">Small signs. Everybody fidgets, so only what they do as they bet or check is written down.</p>${rows}` : ''}<div class="pages">${here.map(i => `<button type="button" data-page="${i}" aria-pressed="${i === page}">${name(i)}</button>`).join('')}<button data-close>Close</button></div></div>`, faces, 'notes');
  const d = $('card'); if ($('shine')) $('shine').onclick = () => { d.close(); shine(page); }; d.querySelectorAll('[data-page]').forEach(b => { b.onclick = () => { d.close(); openNotes(+b.dataset.page); $('card').querySelector(`[data-page="${page}"]`).focus({ focusVisible: false }); }; });
}
// A blackout: point your flashlight at somebody else. Once a hand.
function shine(seat) { if (!night.shine(seat)) return false; save(); light(); return true; }
const light = () => { room.light = night?.table.dark ? night.light : -1; $('table').classList.toggle('blackout', !!night?.table.dark); if (night) { goalLine(); words(); } };
$('notes').onclick = () => openNotes(0);
$('card').addEventListener('click', e => { if (e.target === $('card') && e.target.className === 'notes') e.target.querySelector('[data-close]').click(); }); // tap beside the notebook to shut it
$('leave').onclick = () => {
  leaving = !leaving; $('leave').textContent = leaving ? 'Leaving' : 'Get up'; const g = night?.g;
  if (leaving && g?.over && (quick?.('out') || quick?.('on'))) return; // between hands there's nothing to wait for
  (g && !g.over && g.turn === 0 ? aside : story)(!leaving ? 'You stay.' : career.day ? 'You’ll take a break after this hand. Your seat is kept until the next table opens.' : 'You’ll cash out after this hand. Tap again to stay.'); // on your turn it lies over your cards, so it doesn't stay
};
let knocked = 0, hurried = -999;
$('room').addEventListener('click', e => {
  if (runout) { room.pace = 4; return wake?.(); }
  const b = $('room').getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
  if (night) { const seat = [1, 2, 3].find(i => { if (tags[i].hidden) return false; const [cx, top] = room.crown(i), [, low] = room.chest(i); return y > top && y < low && Math.abs(x - cx) < (low - top) * .42; }); if (seat) return shine(seat) || openNotes(seat); } // tapped a face
  if (room.overChips(x, y) && room.tricks.riffle()) return;
  if (room.tricks.down) return lift();
  if (night?.g && !night.g.over && night.g.folded[0]) { hurry = true; room.pace = 2; wake?.(); return; }
  if (night?.g && !night.g.over && night.g.turn > 0) { hurried = e.timeStamp; knocked = 0; return wake?.(); } // they've decided already: a tap skips the rest of their thinking
  if (e.timeStamp - hurried < 800) { hurried = e.timeStamp; return; } // still tapping to hurry them. That must never check for you
  if (e.timeStamp - knocked < 350) { knocked = 0; quick?.('check'); } else knocked = e.timeStamp;
});

// The same in a sentence, for when you first sit down with somebody.
const GIST = {
  renata: 'Hardly ever bets without a hand.', dominic: 'Bets big, often with nothing.', terry: 'Plays the way you’ve been playing.', ambrose: 'Watches how you play, and uses it.',
  dot: 'Calls nearly everything.', marcel: 'Careful, until he loses a big pot.', odette: 'Bets more than the pot, or not at all.', penny: 'Checks his great hands and bets his bad ones.',
  lorne: 'Waits for the last card, whatever he has.', tanner: 'Can’t let a bet go. He’ll raise with nothing.', cal: 'Plays nearly everything and bets big.', konstantin: 'Calls with nothing, then takes the pot when you check.',
  marek: 'When everyone checks, he bets with anything.', ioana: 'Raises first, and gives up if she misses.', marivic: 'Bets the flop with nothing, skips the next card, and may try again on the last.', harpreet: 'The better the hand, the bigger the bet.', elaine: 'Calls small bets and folds to big ones.',
};
// How each person plays, in the open: the poker comes first.
const ABOUT = {
  renata: 'Plays few hands. When she bets, she nearly always has it. Folds to pressure.',
  dominic: 'Bets big, often with nothing. The more you fold, the more he does it.',
  terry: 'Copies you. Play calm and he’s calm. Bet a lot and so does he.',
  ambrose: 'Uses your habits. Fold too much and he bluffs you. Sometimes fakes a sign, and holds it a little too long.',
  dot: 'Calls nearly everything, so don’t bluff her. Bet your good hands instead. When she raises, she means it.',
  marcel: 'Careful, until he loses a big pot. Then he plays anything for a few hands.',
  odette: 'After the flop she makes huge bets or none. Don’t call without a hand, or a good reason.',
  penny: 'Backwards. He checks his great hands and makes small bets with nothing.',
  lorne: 'Checks and calls until the last card, even with a great hand. If he bets that one, he has it.',
  tanner: 'Check and he leaves you alone. Bet, and he’ll often raise with nothing.',
  cal: 'Plays nearly every hand, bets big and hates to fold. Don’t bluff him. Make him pay for your good hands.',
  konstantin: 'From Omsk. He made a fortune in grain in the nineties and changes the subject when you ask how. Calls you with nothing, then takes the pot when you check. Bet again, or check a good hand and let him.',
  marek: 'From Nowy Sącz, in Poland, where he makes windows. In town to see his daughter at university. When everyone checks, he bets with anything. Check a good hand and wait for him.',
  ioana: 'From Cluj, in Romania. Sold her software company and came to see her sister. Plays nearly every hand and raises first. If she misses the flop, one bet and she’s gone.',
  marivic: 'From Iloilo City, in the Philippines. A nurse here for ten years, always on nights. She’ll bet the flop with nothing, but she won’t keep it up on the next card. If she bets that one too, believe it. If you both check it, she may try again on the last card.',
  harpreet: 'From Ludhiana. Came here to study and stayed to design bridges. The better his hand, the bigger his bet, so call the little ones.',
  elaine: 'Cree, from Prince Albert. Thirty years of teaching high school math. She calls small bets and folds to big ones. Bet small with a good hand and big with nothing.',
};

// ---------- a night ----------
function takeSeats(n) {
  newNight(n.people.slice(1));
  room.frank = career.self.faces?.size ?? 1; const g = n.g && !n.outcome?.off ? n.g : null, has = g ? n.before : n.stacks;
  n.people.forEach((w, i) => { if (i) { room.seat(i, has[i] ? w : null); room.flush(i, n.angry[i] ? .95 : 0); } room.setPile(i, has[i] - (g?.put[i] ?? 0)); }); room.seat(room.HOUSE, 'dealer'); room.setPile(4, g ? pot(g) : 0); breathe(); light(); $('where').textContent = career.room.name; goalLine(); document.querySelector('header').hidden = false; words();
}
function clearTable() {
  silence(); $('says').hidden = true; night = null; police(); light(); lightsUp(); room.lobby = true; room.scenery(false); room.mood({}); room.watch({ camera: 0, guard: '' }); room.clear(); for (let i = 0; i < 5; i++) room.setPile(i, 0); for (let i = 1; i < 4; i++) { room.seat(i, null); tags[i].hidden = true; } room.seat(room.HOUSE, null); $('pot').innerHTML = $('have').innerHTML = $('mine').innerHTML = $('moves').innerHTML = ''; story(''); document.querySelector('header').hidden = true;
}
async function sitDown(id) {
  const { night: n } = career.sit(id), final = career.final; night = n; dealtTonight = 0; said = ''; heard = 0; save(); setTable();
  if (final && !career.told.includes('up')) { career.told.push('up'); save(); await scene([...ARRIVE[final], WHO(career.who === 'cleaner')]); room.mood({}); }
  room.watch(watching(career));
  takeSeats(n); await welcome(); await playNight();
}
// The bare room, before anyone's in a chair. Each room has its own card backs and chips.
function setTable() {
  leaving = false; $('leave').textContent = 'Get up'; settled = true; room.clear(); room.up = 0; did.fill(''); backs.fill('');
  room.dress({ room: career.room.id }); room.scenery(!!career.final); room.mood({}, true); room.lobby = false;
}
async function playNight() { while (!night.end) { await hand(); if (leaving) night.cashOut(); } await endOfNight(); }

// The game was closed during a night, and career.js has brought it back (resume.js). Puts the table back on screen as it was
// and plays on. The title screen has already said where you were.
async function sitBack() {
  const n = career.night, g = n.g, off = n.outcome?.off, raid = n.raid;
  career.sitting.tries = (career.sitting.tries || 0) + 1; save(); // if it stops the game again before you can do anything, a few times over, it's let go
  night = n; dealtTonight = n.hand; said = n.people.includes('ambrose') ? habit(career.you.ambrose) : ''; lastLook = n.looked; setTable();
  heard = g?.over && raid ? (n.hand > raid.siren) + (n.hand > raid.lights) : n.heat; // what you'd heard before this hand ended
  room.watch(watching(career)); takeSeats(n); police();
  if (!g) await welcome(); // closed on the card before the first hand
  else if (off) await lightsOut();
  else if (g.over || !n.end) await rejoin(g);
  if (leaving) n.cashOut();
  await playNight();
}
// The cards go straight back to where they were, and it's whoever's turn it was. A hand that was over is shown ending again, so you don't miss who won.
async function rejoin(g) {
  settled = false; given = false; landed = pot(g); hurry = skipping = skipped = false; hint = ''; const inIt = live(g); room.dealer(night.dealer);
  const time = room.deal(inIt, g.cards[0], true); room.up = g.over && g.turnedUp !== undefined ? [0, 3, 4, 5][g.turnedUp] : g.board.length; if (room.up) room.showBoard(g.board.slice(0, room.up)); // the last cards of an all in come up one at a time
  const SAID = { fold: 'Folds', check: 'Checks', call: 'Calls', bet: 'Bets', raise: 'Raises' };
  g.folded.forEach((out, i) => { if (out && i && night.before[i]) { room.fold(i); tell(i, 'Folds'); } }); for (const m of g.log) if (m.seat && m.street === g.street && !g.folded[m.seat]) tell(m.seat, `${SAID[m.type]}${m.chips ? ` ${money(m.chips)}` : ''}`, m.type === 'bet' || m.type === 'raise');
  if (night.backs) showBacks(night.backs); words(); await wait(time * 1000 + 250); if (g.folded[0] && !g.over) offerSkip(); await playHand(g);
}
// The card before the first hand: who's here, what's different tonight, and what they've got with them.
async function welcome() {
  const n = night, final = career.final, id = career.room.id, fresh = career.sitting.fresh || [];
  const t = n.table, goal = career.goal, staff = staffLine(career.standing, id), tips = career.taught ? fresh.map((w, i) => [w, i]) : []; // the first night, that can wait until somebody bets
  const theirs = tips.find(([w]) => w === t.rival); // a rival you've never sat with: one card for both
  const turns = Object.entries(t.turns || {}).map(([w, turn]) => { const [recall, does] = turnWords(w, turn); return `<p>${recall} <b>${does}</b></p>`; }).join('');
  const back = n.people.includes('ambrose') ? BACK[career.left] : ''; if (back) { career.left = ''; save(); }
  const odd = NIGHTS[t.night], card = dialog(`<div class="in"><h2>${odd ? odd.title : t.name}</h2>${odd ? `<p>${odd.about}</p>${t.prizes ? `<p><b>First place takes ${prize$(t, 0)}, second takes ${prize$(t, 1)}</b>, and the other two get nothing. Get up early and you take what’s in front of you, up to the ${dollars(career.room.buyIn)} you paid.</p>` : ''}` : ''}${back ? `<p>${back}</p>` : ''}${staff ? `<p class="soft">${staff}</p>` : ''}<p>${odd ? `<b>${t.name}.</b> ` : ''}${t.about}</p>${turns}${career.twist && !(final && career.hard.downstairs) && (t.hands || !career.hard.hands) ? `<p><b>${career.hard.name}.</b> ${career.hard.play}</p>` : ''}${t.rival ? `<div class="note"><canvas id="rival"></canvas><p>“${GRUDGES[t.rival].want}” <b>${PEOPLE[t.rival].name} wants revenge.</b> ${GRUDGES[t.rival].plays}</p></div>` : ''}${tips.filter(x => x !== theirs).map(([w, i]) => t.grudges?.includes(w) ? hello(w, `t${i}`, '', GRUDGES[w].plays) : hello(w, `t${i}`, career.self.know ? (i ? '' : career.self.know) : undefined)).join('')}<p class="soft">${t.prizes ? `Everyone has ${NIGHT.stack} chips.` : `You sat down with ${money(NIGHT.stack)}. ${t.rival ? `${PEOPLE[t.rival].name} brought ${money(t.deep ? REVENGE.deep : REVENGE.brings)} to win it back, and the others` : t.purse ? `${Object.keys(t.purse).map(w => `${PEOPLE[w].name} brought ${money(t.purse[w])}`).join(', ')}, and the others` : 'They each'} brought ${money(t.brings ?? NIGHT.theirs)}. ${t.deep ? 'Get up any time and keep what you have.' : 'Take it all to beat the table, or get up any time and keep what you have.'}`} ${t.deep ? `Blinds are ${stakes(career.room, n.stakes.big / 2).replace('/', ' and ')}, and you can bet everything in front of you at any time. ${t.boss ? '' : `Anyone down to ${money(t.leaves - 1)} goes home. Win that pot and you’ve beaten them.`}` : `The most anyone can put in one hand is ${t.levels ? '20 big blinds' : money(n.stakes.limit)}.`}</p>${goal ? `<p><b>Tonight’s goal: ${goalText(goal, money)}.</b> ${GOALS[goal.id].how} The night crew pays ${dollars(career.room.tip)} if you do. If you don’t, you’ve lost nothing.</p>` : ''}<button class="go">Deal</button></div>`,
    [...t.rival ? [['#rival', t.rival, '']] : [], ...tips.filter(x => x !== theirs).map(([w, i]) => [`#t${i}`, w, ''])], 'low');
  if (!n.g) running(); // the card came up, so closing the game on it, however often, never costs the night
  await card;
}
const prize$ = (t, place) => dollars(career.dollars(t.prizes?.[place] ?? 0)); // what a place in a tournament pays. Asked on every night, so it has to answer on an ordinary one
const CAUGHT_BY = { marked: 'They saw you read the backs.', breaker: 'They saw your hand on the breaker.', twin: 'There’s only one ace of spades in a deck.' };
async function endOfNight() {
  const where = career.room.id, top = career.final, cash = night.table.deep, bus = career.twist === 'bus' && !!night.table.hands && night.table.hands <= night.hand, out = career.finish(), up = out.won >= 0, end = cash ? climbed(career) : ENDINGS[top]; if (career.nights >= 1) career.taught = true; prefs.lesson = null; save(); remember(career); hint = '';
  track('night_finished', { room: where, end: out.end, won: up, night: career.nights, hands: night.hand, ending: !!out.ending });
  const change = `${up ? 'up' : 'down'} ${dollars(Math.abs(out.won))}`, prizes = night.table.prizes, empty = cash && top && !night.stacks.some((s, i) => i && s); // empty: at the top, and everyone has gone home
  const [title, text] = { won: prizes ? ['First place', `Everyone else is out. You win ${prize$(night.table, 0)} and leave ${change}.`] : cash && top ? ['You beat Ambrose', `You leave ${change}.`] : ['You cleaned them out', `The whole table. You leave ${change}.`],
    second: ['Second place', `One more and it was yours. You take ${prize$(night.table, 1)}${out.won ? ` and leave ${change}` : ''}.`],
    raid: ['Everybody out', `They’re taking all the money on the table, and yours was ${dollars(career.dollars(night.stacks[0]))} of it.${out.ban ? ` They also know what you were doing with the cards. You’re not welcome here for ${out.ban} nights.` : ''}`], broke: prizes ? ['Out of the tournament', `You went out ${night.stacks.filter(Boolean).length > 2 ? 'fourth' : 'third'}, so there’s no prize tonight.${career.bank ? '' : ` There’s nothing at home either. ${career.self.broke}`}`] : ['Broke', career.bank ? 'That was all of it. The rest of your money is still at home.' : `That was all of it, and there’s nothing at home either. ${career.self.broke}`], left: [bus ? 'The last bus' : empty ? 'Nobody left to play' : 'You cash out', empty ? `Somebody else sent Ambrose home tonight, so he’ll be back. You leave ${change}.` : out.won ? `You leave ${change}.` : 'You leave with what you brought.'],
    caught: ['A hand on your shoulder', `${CAUGHT_BY[out.how] || CAUGHT_BY.marked} The money on the table is gone${out.ban ? `, and you’re not welcome here for ${out.ban} nights` : '. Do it here again and they’ll keep you out'}.`] }[out.end];
  await lastLight(out.end); $('table').classList.remove('police'); if (out.ending) { lightsUp(); await lastScene(end, cash); }
  const lost = top && !out.ending && out.won < 0 && out.end !== 'caught' ? `<p>${lostLine(career.losses)}</p>` : '';
  const again = await dialog(`<div class="in"><h1>${out.ending ? end.title : title}</h1>${out.ending ? `<p>${end.after}</p>` : ''}${lost}<p>${text}${out.tip ? ` The night crew pays you ${dollars(out.tip)} for tonight’s goal.` : ''}${out.added ? ` That counts the ${dollars(out.added)} you topped up with.` : ''} You have ${dollars(career.bank)}.</p>${out.beat.length ? `<p><b>You beat ${new Intl.ListFormat('en-CA').format(out.beat.map(w => PEOPLE[w].name)).replace(', and', ' and')} for the first time.</b> ${ROOMS.find(r => r.id === where).name}: ${beaten(ROOMS.find(r => r.id === where)).toLowerCase()}.</p>` : ''}${out.first ? prize(career, out.table) : ''}${out.opened.map(r => `<p><b>${r.name}</b> will have you now.</p>`).join('')}${out.ending ? endingChoices() : '<button class="go">Go on</button>'}</div>`); if (out.ending) { career.owed = ''; save(); }
  if (out.rival) { const { who, learned } = out.rival, [title, text] = rivalNews(out.rival, PEOPLE[who].name, VOICES[who], KNOW); await dialog(`<div class="in"><h2>${title}</h2><div class="note"><canvas id="rival"></canvas><p>${text}</p></div><button class="go">Go on</button></div>`, [['#rival', who, learned ? career.tells[who][learned] : '']], 'low'); }
  if (out.offer) await pickEdge();
  clearTable();
  if (again) await changeCareer(true);
}
const lastScene = (end, cash) => scene([...end.beats.slice(0, -1), ...cash ? [] : whoCame(career, FRIENDS, FOES), end.beats.at(-1)]);
const endingChoices = () => `${career.twist ? `<p><b>You did it the hard way.</b> ${career.hard.pin} goes up with your trophies.</p>` : ''}<p>You can keep playing this career, or start a harder one with a twist. ${career.twist ? 'If you do, it takes this one’s place. Your ordinary career still waits for you.' : 'If you do, this one waits for you.'}</p><button class="go">Keep playing</button><button class="plain" value="harder">Start a harder career</button>`;
// The game was closed during the last scene: it's played again, so the ending isn't lost.
async function payEnding() {
  const cash = !EXTRAS.on, end = cash ? climbed(career) : ENDINGS[career.owed];
  room.dress({ room: 'nosebleeds' }); room.scenery(true); room.lobby = false; await lastScene(end, cash);
  const again = await dialog(`<div class="in"><h1>${end.title}</h1><p>${end.after}</p><p>You have ${dollars(career.bank)}.</p>${endingChoices()}</div>`); career.owed = ''; save(); clearTable();
  if (again) await changeCareer(true);
}
// You beat a table: one thing to keep. It's waiting in the save until you've picked.
async function pickEdge() {
  const e = await dialog(`<div class="in"><h2>You beat this table</h2><p>${career.offer.length > 1 ? 'Pick one thing to keep. Clean or crooked, people will remember.' : 'Something to keep.'}</p>${career.offer.map(k => `<button class="room" value="${k}">${EDGES[k].name}<span>${EDGES[k].kind === 'clean' ? 'Clean' : 'Crooked'}</span><small>${career.self[k] || EDGES[k].does}</small></button>`).join('')}</div>`); career.take(e); save();
}
// The daily table (daily.js). It stands in for your career while you're there, and your career is put back untouched
// afterwards. All they share is the first night's lesson, so nobody is taught the same thing twice.
async function sitDaily() {
  const own = career, d = await daily.open(!career.taught); if (!d) return; began('daily');
  home = own; career = d; d.taught = own.taught; d.told = own.told; night = d.night; dealtTonight = 0; leaving = false; said = ''; hint = ''; save();
  $('leave').textContent = 'Get up'; settled = true; room.clear(); room.up = 0; did.fill(''); backs.fill(''); room.dress({ room: d.room.id }); room.scenery(false); room.mood({}, true); room.lobby = false; room.watch(watching(d)); takeSeats(night);
  while (!night.end && !leaving) await hand();
  const end = night.end; if (end) await lastLight(end); hint = ''; clearTable(); own.taught = d.taught; prefs.lesson = null; career = own; home = null; save(); if (end) { track('daily_finished', { hands: d.night.hand, broke: end === 'broke' }); await daily.result(d.save()); }
}

// ---------- between nights ----------
const STANDING = { clean: 'The dealers nod when you walk in.', crooked: 'The dealers stop talking when you walk in.', between: '' };
const SHUT = { closed: r => career.bank >= r.opens ? `Opens at ${dollars(r.opens)} from poker. Counting only that, you’re at ${dollars(career.bank - career.luck)}` : !EXTRAS.on ? `Opens at ${dollars(r.opens)}. ${dollars(r.opens - career.bank + Math.max(0, career.luck))} to go` : `Opens when you’ve had ${dollars(r.opens)}`, banned: r => `Not welcome for ${career.banned[r.id] - career.nights} more night${career.banned[r.id] - career.nights === 1 ? '' : 's'}`, short: r => `You need ${dollars(r.buyIn)} to sit` };
// How many of a room's people you've sent home.
const beaten = r => { const all = r.people || FINALS.clean.people, n = all.filter(w => career.beat.includes(w)).length; return n === all.length ? 'Everyone here beaten' : `${n} of ${all.length} beaten`; };
// Who's sitting in a room tonight, and whether it's a special night.
function tonight(r) { const id = career.tableFor(r), t = career.seated(r); return t ? `${t.name}: ${career.peopleFor(r).map(w => PEOPLE[w].name).join(', ')}${career.beaten.includes(id) ? '. Beaten' : ''}${t.rival ? `. <b>${PEOPLE[career.rival.who].name} wants revenge</b>` : ''}${t.night ? `<em class="goal">${NIGHTS[t.night].lobby}</em>` : ''}` : ''; }
// The small goal waiting there. A chip is worth more in a bigger room, so the sums are done for this one.
function goalFor(r) { const goal = career.goalFor(r); return goal ? `<em class="goal">Goal: ${goalText(goal, chips => dollars(chips * r.buyIn / NIGHT.stack)).replace(/^./, c => c.toLowerCase())} <b>+${dollars(r.tip)}</b></em>` : ''; }
// People who could sit in your chair next time. Meet them once and they're yours to play, on this phone.
const met = (() => { try { return JSON.parse(localStorage.getItem(MET)) || []; } catch { return []; } })();
async function meetSomeone() {
  const id = Object.keys(STARTERS).find(k => STARTERS[k].meet && k !== career.who && !met.includes(k) && STARTERS[k].meet(career)); if (!id) return;
  const s = STARTERS[id]; met.push(id); try { localStorage.setItem(MET, JSON.stringify(met)); } catch { /* private window */ }
  await dialog(`<div class="in"><h2>${s.name}</h2><div class="note"><canvas id="them"></canvas><p>“${s.hello}”</p></div><p class="soft">You can start a career as ${s.name.replace('The', 'the')} now. This one carries on.</p><button class="go">Go on</button></div>`, [['#them', s.drawn, '']], 'low');
}
// Another career, or back to the one that's waiting (careers.js).
async function changeCareer(harder) { const next = await careers(career, { dialog, dollars, met }, harder); if (next !== career) { career = next; chosen = ''; } }
// Somebody you come across on your way home (rounds.js). The last choice is always to keep walking, and shuts it in one tap.
async function round(c = career, scene = c.scene) {
  if (!scene) return; const face = scene.who ? [['#them', scene.who, scene.look]] : []; storyLine(scene.title);
  const i = +await dialog(`<div class="in"><h2>${scene.title}</h2><div class="note">${scene.who ? '<canvas id="them"></canvas>' : ''}<p>${place(c, scene)} ${scene.text}</p></div>${scene.note ? `<p class="scrap">${scene.note}</p>` : ''}
    ${scene.choices.map((p, i) => { const cost = price(c, p), can = afford(c, p); return i === scene.choices.length - 1 ? `<button class="plain" value="${i}">${p.say}</button>` : `<button class="room" value="${i}" ${can ? '' : 'disabled'}>${p.say}<span>${cost ? (cost < 0 ? '+' : '') + dollars(Math.abs(cost)) : ''}</span>${can ? '' : '<small>You can’t spare it tonight</small>'}</button>`; }).join('')}</div>`, face, 'low');
  const out = choose(c, scene, i); if (c === career) save(); storyLine(out.text[0] || ''); if (!out.text.length && !out.clue) return;
  await dialog(`<div class="in">${out.text.map(t => `<p>${t}</p>`).join('')}${out.clue ? `<div class="note"><canvas id="told"></canvas><p>${out.clue.text}</p></div>` : ''}<button class="go">Go on</button></div>`, out.clue ? [['#told', out.clue.who, c.tells[out.clue.who][out.clue.kind]]] : [], 'low');
  silence();
}
let chosen = ''; // the room marked on the clipboard
let warned = false; // said once a visit that nothing is being saved
async function lobby() {
  await meetSomeone();
  const c = career, me = c.self, fresh = !c.nights, simple = fresh && c.who === 'cleaner' && !c.twist, stuck = c.stuck;
  const edges = !EXTRAS.on ? '' : c.edges.map(e => EDGES[e].name).join(', ');
  // The room you sat in last is marked. If it's shut, the best one you can afford twice over, so one bad night isn't the end of you.
  const open = ROOMS.filter(r => !c.shut(r)), at = open.find(r => r.id === chosen) || open.findLast(r => c.bank >= r.buyIn * 2) || open[0]; chosen = at?.id;
  const list = ROOMS.map(r => { const why = c.shut(r); return `<button class="slab" type="button" data-room="${r.id}" ${why ? 'disabled' : ''}>${r.name}<small>${why ? SHUT[why](r) : EXTRAS.on ? dollars(r.buyIn) : `${stakes(r)} blinds`}</small></button>`; }).reverse().join(''); // the top room at the top
  if (unsaved && !warned) { warned = true; walked ||= 'This browser won’t let the game save, so your career only lasts until you close it. Saves can keep a copy as a file or a code.'; }
  const answer = dialog(`<div class="desk"><h1>Nosebleed Stakes</h1>${simple ? '' : `<p class="bank">Night ${c.nights + 1}<strong>${dollars(c.bank)}</strong></p>`}<div class="${simple ? 'in' : 'climb'}">${fresh ? `<p>${c.hard.bank && me.skint ? me.intro.replace(/ You’re back, with money\./, ' You’re back.') : me.intro}</p>` : ''}
    ${walked ? `<p>${walked}</p>` : ''}${c.twist ? `<p><b>${c.hard.name}.</b>${fresh ? ` ${c.hard.does}` : ''}</p>` : ''}${c.endings.length ? `<p>${(EXTRAS.on ? ENDINGS[c.endings.at(-1)] : climbed(c)).after}</p>` : ''}${STANDING[c.standing] ? `<p class="soft">${STANDING[c.standing]}</p>` : ''}${c.who === 'cleaner' ? '' : `<p class="soft">${me.name}.${fresh ? ` ${c.hard.bank && me.skint || !EXTRAS.on && me.cash || c.hard.bare && me.bare || me.does}` : ''}</p>`}${edges ? `<p class="soft">You have: ${edges}.</p>` : ''}
    ${simple ? `<p class="soft">You have ${dollars(c.bank)} saved up. It’s all pretend money.</p><button class="go" value="staff">Sit down with ${dollars(ROOMS[0].buyIn)}</button>` : `<div class="rooms">${list}</div>${at ? '<div id="who"></div><button class="go" id="sit"></button>' : ''}`}
    ${stuck ? `<p class="soft">${me.shift[1]}</p><button class="go" value="shift">${me.shift[0]}</button>` : ''}</div>
    <div class="chips">${daily.button()}${simple ? '' : shelfButton(c)}<button class="chip" value="title">Title screen</button><button class="chip icon" type="button" data-settings aria-label="Settings">${GEAR}</button></div></div>`, [], 'lobby');
  const rows = $('card').querySelectorAll('[data-room]'), mark = id => { chosen = id; rows.forEach(b => b.setAttribute('aria-pressed', b.dataset.room === id)); const r = ROOMS.find(r => r.id === id), people = c.peopleFor(r); $('sit').value = id; $('sit').textContent = `Sit down with ${dollars(r.buyIn)}`;
    $('who').innerHTML = `<div>${people.map(w => `<figure><canvas></canvas><figcaption>${PEOPLE[w].name}${!EXTRAS.on && c.beat.includes(w) ? '<small>Beaten</small>' : ''}</figcaption></figure>`).join('')}</div><p>${EXTRAS.on ? tonight(r) + goalFor(r) : `${c.seated(r).name}. ${beaten(r)}`}</p>`; [...$('who').querySelectorAll('canvas')].forEach((el, i) => setTimeout(() => portrait(el, people[i], ''), 30 + i * 20)); }; // one at a time, after the words, so a tap never waits for a face. Gone already? Then it isn't drawn.
  rows.forEach(b => { b.onclick = () => mark(b.dataset.room); }); if ($('sit')) mark(chosen);
  const choice = await answer;
  walked = ''; if (choice === 'shift') { c.shift(); save(); } else if (choice === 'daily') await sitDaily(); else if (choice === 'shelf') await openShelf(c, { dialog, dollars, pins: pins() }); else if (choice === 'title') await title(); else if (choice) await sitDown(choice);
}

// ---------- the title screen ----------
// Comes up when the game opens, and from the lobby. It ends once there's a career to play: yours, or a new one.
let playing = false, first = false; const began = how => { if (!playing) track('game_started', { how, first }); playing = true; }; // once a visit, for the play counts (site/analytics.js)
async function title() {
  for (;;) {
    const choice = await openTitle(career, { dialog, dollars, daily: daily.button(), known: met.length > 0 || unlocked(), careers: unlocked(), dot: dot() }), was = career;
    if (choice === 'go') { began(career.nights ? 'continue' : 'new'); return; } if (choice === 'daily') await sitDaily(); else { await changeCareer(); if (career !== was) { began('new'); return; } }
  }
}

// ---------- start ----------
try { room = openRoom($('room')); } catch (e) { story('This phone couldn’t start the 3D table.'); throw e; }
// The picture fills the whole screen. Upright, the table keeps clear of the bottom row of buttons; in a wide window the buttons sit in the corner.
const upright = matchMedia('(max-aspect-ratio: 11/10)'), fit = () => { room.inset = upright.matches ? 66 + parseFloat(getComputedStyle($('moves')).paddingBottom) : 0; };
fit(); addEventListener('resize', fit); new ResizeObserver(() => document.documentElement.style.setProperty('--moves', `${$('moves').offsetHeight}px`)).observe($('moves'));
room.calm = prefs.calm; prefs.onmotion = yes => { room.calm = yes; };
room.dress({ face: 'glass' }); // the deck that goes with the look Kelbo picked, Lit glass
// Drag to lean in your seat. Start on your cards instead and you've picked them up: push them away and let go to fold.
room.onhear = (what, loud) => { if (what === 'turn') hush('tension'); play(what === 'turn' ? 'flip' : what, 0, loud); }; // cards and knuckles are heard when they land, even in slow motion
let drag = null, held = null, peeling = null; // peeling: rolling back the edge of your own cards to see them. Let go and you pick them up
const el = $('table');
const pushed = e => Math.max(0, Math.min(1, (held.y - e.clientY) / 130));
const letGo = () => { if (held) { held = null; room.hold(null); } drag = null; room.lean = 0; }; // a second finger isn't leaning: two would pull the view back and forth
el.addEventListener('pointerdown', e => { if (!e.isPrimary) return letGo(); const b = $('room').getBoundingClientRect(); if (room.tricks.down && room.overMine(e.clientX - b.left, e.clientY - b.top)) { peeling = { x: e.clientX, y: e.clientY }; return; } if (night?.g?.turn === 0 && !night.g.over && quick && !room.tricks.down && room.overMine(e.clientX - b.left, e.clientY - b.top)) held = { x: e.clientX, y: e.clientY }; else drag = e.clientX; });
addEventListener('pointermove', e => { if (!e.isPrimary) return; if (peeling) return room.tricks.peel((peeling.y - e.clientY) / 110, (e.clientX - peeling.x) / 160); if (held) return room.hold(pushed(e), (e.clientX - held.x) / 200); if (drag !== null) room.lean = Math.max(-1, Math.min(1, (drag - e.clientX) / (innerWidth * .4))); });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (peeling) { peeling = null; return lift(); } if (held) { const far = n === 'pointerup' && pushed(e) > .5; held = null; if (!far || !quick?.('fold')) room.hold(null); } drag = null; room.lean = 0; });
// How often to draw: 60 pictures a second while something moves, 30 while a face or hand does something, 15 while people
// sit and you think, and 10 behind a card you're reading. Newer iPhones offer 120, which is only heat in a card game.
// The numbers are thousandths of a second between pictures, a little under so a picture is never missed.
let last = 0;
const pace = () => room.busy ? 15 : room.acting ? 31 : $('card').open ? 98 : 64;
function frame(now) {
  requestAnimationFrame(frame); const gap = now - last; if (document.hidden || room.lost || gap < pace()) return;
  last = now; const moving = room.busy, t = performance.now(); room.step(Math.min(.1, gap / 1000), now / 1000); if (!($('card').open && $('card').className === 'lobby')) room.draw(); if (night) pin(); else side.pin(); if (moving) keepUp(gap); if (speed) speed(now, gap, t);
}
// Hold the table (or the lamp) with two fingers for a second to see how fast it's running. Again to hide it.
let speed = null, hold = 0;
function showSpeed() {
  if (speed) { speed.box.remove(); speed = null; return; }
  const box = document.createElement('p'), shown = []; box.id = 'speed'; $('table').append(box); let next = 0;
  speed = (now, gap, began) => { // looks back over the last two seconds
    shown.push({ now, gap, work: performance.now() - began, drawings: room.drawings }); while (now - shown[0].now > 2000) shown.shift();
    if (now < next || shown.length < 3) return; next = now + 500; const time = (now - shown[0].now) / 1000, work = shown.slice(1).reduce((sum, f) => sum + f.work, 0);
    box.textContent = `${room.busy ? 'Moving' : 'Resting'}: ${Math.round((shown.length - 1) / time)} pictures a second, longest wait ${Math.round(Math.max(...shown.map(f => f.gap)))} ms. Busy ${Math.round(work / time / 10)}% of the time. People redrawn ${Math.round((room.drawings - shown[0].drawings) / time)} times a second. Sharpness ${room.sharp}. Screen ${innerWidth} × ${innerHeight}.`;
  };
  speed.box = box;
}
$('table').addEventListener('touchstart', e => { clearTimeout(hold); if (e.touches.length === 2) hold = setTimeout(showSpeed, 1000); }, { passive: true });
for (const n of ['touchend', 'touchcancel']) $('table').addEventListener(n, () => clearTimeout(hold));
// If a phone can't keep up while things move, draw a little less sharply. If that doesn't help (Low Power Mode holds
// every page to 30 pictures a second), put it back and leave it.
const pictures = { gaps: [], before: 0, done: false };
function keepUp(gap) {
  const p = pictures; if (p.done || gap > 250) return; if (p.gaps.push(gap) < 90) return;
  const usual = p.gaps.sort((a, b) => a - b)[45]; p.gaps = [];
  if (p.before && usual > p.before * .85) { room.sharp = 2; p.done = true; } else if (usual > 21 && !p.before) { p.before = usual; room.sharp = 1.5; } else if (p.before) p.done = true;
}
load(); joinSite(); first = !career.nights && !unlocked(); const side = sideTable({ room, buttons, dialog, story, wait, save, dollars, play }), daily = dailyTable({ dialog, hello, dollars }); document.querySelector('header [data-settings]').innerHTML = GEAR; requestAnimationFrame(frame);
window.nosebleeds = { get night() { return night; }, get career() { return career; }, room, sound }; // for the tests that play in a browser
await Promise.race([document.fonts?.load("600 40px Geist").catch(() => {}), new Promise(ok => setTimeout(ok, 3000))]); // the cards are painted with it, but don't wait forever
if (query.has('scenes')) for (const s of SCENES) { const c = new Career(7, null, s.as); c.nights = 9; for (const w in PEOPLE) c.tips[w] = [PEOPLE[w].tip ?? 'bluff']; await round(c, s); } // ?scenes reads through them all on a pretend career. Yours isn't touched
track('game_ready', { load_s: Math.round(performance.now() / 100) / 10 });
if (daily.fromLink(new URL(location))) await sitDaily(); // a friend sent you
await title();
for (;;) { if (career.night) await sitBack(); if (career.owed) await payEnding(); if (EXTRAS.on && career.offer) await pickEdge(); await side.visit(career); await round(); await lobby(); } // a side game on your way out, if there's one to play
