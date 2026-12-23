// The side games on screen: the offer on your way out, the cards on the felt, and your taps.
// The rules and the money are in side.js and blackjack.js. game.js hands over what it uses to show things.
import { visit, hand, deal, move, bet, leave, points, GAMES } from './side.js';
import { count } from './blackjack.js';

const HOW = {
  blackjack: ['The blackjack table', 'Get closer to 21 than the dealer without going over. Tens and faces are 10, and an ace is 1 or 11. A blackjack, which is an ace and a ten, pays one and a half times your bet.', 'Played well, the house keeps about 50 cents of every $100 bet.'],
  baccarat: ['The baccarat table', 'Two hands get dealt, called the player and the banker. Bet on which one ends closer to nine. Tens and faces are 0, aces are 1, and only the last digit counts, so 15 is 5. Then you just watch.', 'The house keeps about $1 of every $100 bet on the player or the banker, and $14 on a tie.'],
};
const FAR = -1.05, NEAR = .3, SIZE = { far: .37, near: .43 }; // where the dealer's cards and yours lie, and how big
const BET = 3;                                             // your bet sits where the person on the right keeps their chips
const WORDS = { player: 'Player', banker: 'Banker', tie: 'Tie' }, cap = s => s[0].toUpperCase() + s.slice(1);

export function sideTable({ room, buttons, dialog, story, wait, save, dollars, play, clink }) {
  let sums = {};                                           // the totals beside the hands: { el, x, z }
  const pin = () => { for (const s of Object.values(sums)) { const [x, y] = room.place(s.x, .02, s.z); s.el.style.left = `${x}px`; s.el.style.top = `${y}px`; } };
  function sum(i, x, z, text, kind = '') {
    if (!sums[i]) { const el = document.createElement('div'); document.getElementById('tags').append(el); sums[i] = { el }; }
    Object.assign(sums[i], { x, z }); sums[i].el.className = `sum ${kind}`; sums[i].el.textContent = text; sums[i].el.hidden = !text; pin();
  }
  function wipe() { room.clear(); room.setPile(BET, 0); Object.values(sums).forEach(s => s.el.remove()); sums = {}; }
  function stake() { clink(4); room.throwChips(0, BET, 4, () => room.setPile(BET, chips += 72)); }
  function settle(won, back) { if (back) { play('rake'); room.setPile(BET, 0); room.throwChips(BET, 0, won > 0 ? 8 : 4); } else { room.setPile(BET, 0); room.throwChips(BET, 2, 4, () => room.setPile(2, 0)); } chips = 0; }
  const result = won => won > 0 ? `<b>You win ${dollars(won)}.</b>` : won ? `You lose ${dollars(-won)}.` : 'You get your bet back.';

  // How much, or 0 to change your mind.
  async function amount(can, back) {
    const half = Math.floor(can.max / 40) * 20, sizes = [...new Set([can.min, half, can.max])].filter(n => n >= can.min);
    return buttons([{ text: back, kind: 'quiet', value: 0 }, ...sizes.map(n => ({ text: dollars(n), kind: n === can.max ? 'bet' : '', value: n }))]);
  }
  let chips = 0;                                           // how big your bet looks
  let last = '';                                           // how the last hand came out, kept up while you choose the next bet
  const ask = (career, can, text) => story(`${last || text}<br>${can.left === 1 ? 'Last hand' : `${can.left} hands left`}. You have ${dollars(career.bank)}.`);

  // ---------- blackjack ----------
  async function blackjack(career) {
    let h = hand(career);
    if (h) stake(); else {
      const can = visit(career); ask(career, can, 'How much do you want to bet?');
      const n = await amount(can, 'Go home'); if (!n) return false;
      wipe(); story(''); h = deal(career, n); save(); stake();
    }
    const dealer = [], mine = [[], []];
    const spot = (i, k) => { const two = h.hands.length > 1, at = two ? (i ? .5 : -.5) : 0, cards = h.hands[i].cards.length, gap = two ? .07 : Math.min(.3, 1.3 / cards); return [at + (k - (cards - 1) / 2) * gap, two ? NEAR - .12 + k * step(cards) : NEAR]; };
    const step = cards => Math.min(.21, .6 / (cards - 1));  // split hands step toward you, so every card still shows
    // Puts down whatever isn't on the table yet, and moves over what is.
    function show() {
      let late = 0;
      h.hands.forEach((x, i) => x.cards.forEach((id, k) => { if (mine[i][k]) room.slideTo(mine[i][k], ...spot(i, k), k); else { mine[i][k] = room.lay(id, ...spot(i, k), SIZE.near, k, late); late += .16; } }));
      return late;
    }
    const say = c => { const { total, soft } = count(c); return soft && total < 21 ? `${total - 10} or ${total}` : `${total}`; };
    const totals = () => h.hands.forEach((x, i) => sum(i + 1, h.hands.length > 1 ? (i ? .5 : -.5) : 0, h.hands.length > 1 ? NEAR - .54 : NEAR + .48, count(x.cards).total > 21 ? `${say(x.cards)}, over` : say(x.cards), !h.over && h.turn === i && h.hands.length > 1 ? 'on' : ''));
    const late = show(), dx = k => (k - .5) * .42; dealer[0] = room.lay(h.dealer[0], dx(0), FAR, SIZE.far, 0, late); dealer[1] = room.lay(null, dx(1), FAR, SIZE.far, 1, late + .16);
    await wait((late + .5) * 1000); totals(); sum(0, 0, FAR + .44, say(h.dealer.slice(0, 1)));
    while (!h.over) {
      story(h.hands.length > 1 ? `Your ${h.turn ? 'right' : 'left'} hand.` : '');
      const m = await buttons([{ text: 'Stand', value: 'stand' }, { text: 'Hit', kind: 'bet', value: 'hit' }, ...(h.can.double ? [{ text: 'Double', small: `${dollars(h.amount)} more`, value: 'double' }] : []), ...(h.can.split ? [{ text: 'Split', small: `${dollars(h.amount)} more`, value: 'split' }] : [])]);
      h = move(career, m); save(); if (m === 'double' || m === 'split') stake();
      if (m === 'split') mine[1] = [mine[0].pop()];
      const s = show(); if (s) await wait(s * 1000 + 250); totals();
    }
    // The dealer turns over the hidden card, then draws.
    story(''); await wait(350); room.reveal(dealer[1], h.dealer[1]); await wait(550); sum(0, 0, FAR + .44, say(h.dealer.slice(0, 2)));
    for (let k = 2; k < h.dealer.length; k++) {
      const gap = Math.min(.42, 1.5 / h.dealer.length), at = i => (i - k / 2) * gap; dealer.forEach((g, i) => room.slideTo(g, at(i), FAR, i)); dealer.push(room.lay(h.dealer[k], at(k), FAR, SIZE.far, k)); await wait(700); sum(0, 0, FAR + .44, say(h.dealer.slice(0, k + 1)));
    }
    const d = count(h.dealer).total, natural = h.back === 2.5 && h.bets === 1, theirs = d === 21 && h.dealer.length === 2, over = h.hands.every(x => count(x.cards).total > 21);
    h.hands.forEach((x, i) => { const el = sums[i + 1]?.el; if (el && x.back > x.bets) el.classList.add('won'); });
    sum(0, 0, FAR + .44, `${d}`); settle(h.won, h.back);
    story(last = `${natural ? 'Blackjack!' : over ? 'Over 21.' : theirs ? 'The dealer has blackjack.' : d > 21 ? `The dealer goes over with ${d}.` : `The dealer has ${d}.`} ${result(h.won)}`);
    return true;
  }

  // ---------- baccarat ----------
  async function baccarat(career) {
    let on, n = 0;
    while (!n) {
      const can = visit(career); ask(career, can, 'Who ends closer to nine?');
      on = await buttons([{ text: 'Go home', kind: 'quiet', value: '' }, { text: 'Player', small: 'Pays even', value: 'player' }, { text: 'Banker', small: 'Less 5%', value: 'banker' }, { text: 'Tie', small: 'Pays 8 to 1', value: 'tie' }]); if (!on) return false;
      story(`${WORDS[on]}. How much?`); n = await amount(can, 'Back');
    }
    wipe(); const h = bet(career, on, n); save(); stake(); story(`${dollars(n)} on ${on === 'tie' ? 'a tie' : `the ${on}`}.`);
    const rows = [[h.player, NEAR, SIZE.near, 'Player'], [h.banker, FAR, SIZE.far, 'Banker']], down = [[], []];
    const total = (r, k) => rows[r][0].slice(0, k).reduce((a, c) => a + points(c), 0) % 10;
    const label = (r, k, kind = '') => sum(r, 0, rows[r][1] + (r ? .44 : .48), `${rows[r][3]}${k ? ` ${total(r, k)}` : ''}`, kind || (on === rows[r][3].toLowerCase() ? 'on' : ''));
    label(0, 0); label(1, 0);
    for (let k = 0; k < 2; k++) for (const r of [0, 1]) down[r].push(room.lay(null, (k - .5) * .46, rows[r][1], rows[r][2], k, (k * 2 + r) * .16));
    await wait(1100);
    for (const r of [0, 1]) for (let k = 0; k < 2; k++) { room.reveal(down[r][k], rows[r][0][k]); label(r, k + 1); await wait(k ? 700 : 600); }
    for (const r of [0, 1]) if (rows[r][0].length > 2) { // the third card, slowly
      story(`${rows[r][3]} takes a third card.`); down[r].forEach((g, k) => room.slideTo(g, (k - 1) * .46, rows[r][1], k)); const g = room.lay(null, .46, rows[r][1], rows[r][2], 2); await wait(800); room.reveal(g, rows[r][0][2], true); await wait(900); label(r, 3); await wait(700);
    }
    for (const r of [0, 1]) if (h.winner === rows[r][3].toLowerCase()) label(r, rows[r][0].length, 'won');
    settle(h.won, h.won >= 0);
    story(last = `${h.winner === 'tie' ? `A tie at ${h.totals.player}.` : `${cap(h.winner)} wins, ${Math.max(h.totals.player, h.totals.banker)} to ${Math.min(h.totals.player, h.totals.banker)}.`} ${result(h.won)}`);
    return true;
  }

  // The offer after a night of poker. Nothing here is ever needed to get anywhere, and it says so.
  async function visitTable(career) {
    const half = hand(career), can = visit(career); if (!half && !can) return;
    const game = GAMES[career.side.room], [title, how, odds] = HOW[game];
    if (!half && await dialog(`<div class="in"><h2>${title}</h2><p>There’s a seat free on your way out. ${how}</p><p class="soft">${odds} Up to ${can.left} hand${can.left > 1 ? 's' : ''}, ${dollars(can.max)} each at most. Money you win here is yours, but only poker opens new rooms.</p><button class="go" value="play">Sit down</button><button class="plain" value="">Go home</button></div>`, [], 'low') !== 'play') { leave(career); save(); return; }
    last = ''; room.lobby = false; wipe(); room.undim(); room.seat(2, 'dealer'); room.setPile(0, 180); room.setPile(2, 0);
    const one = game === 'blackjack' ? blackjack : baccarat;
    while (hand(career) || visit(career)) {
      if (!await one(career)) break;
      if (!visit(career)) await buttons([{ text: 'Go home', kind: 'next', value: 1 }]); else await wait(600);
    }
    leave(career); save(); wipe(); room.setPile(0, 0); room.seat(2, null); document.getElementById('moves').innerHTML = ''; story(''); room.lobby = true;
  }
  return { visit: visitTable, pin };
}
