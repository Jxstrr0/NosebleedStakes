// The trophy shelf: something from each table you've beaten, and your three best hands. It opens from the lobby.
// Trophies aren't saved. They come from the tables in career.beaten, so a career from before there was a shelf has them too.
// Everything here makes text: SVG and HTML, drawn once, so an open shelf costs a phone nothing. Its look is in style.css.
import { RANKS, score, handName } from './rules.js';
import { TABLES } from './crowd.js';
import { ROOMS } from './career.js';
import { EXTRAS } from './climb.js';
import { TWISTS } from './twists.js';

// Drawn in a 100 by 100 box, standing on the bottom edge, lit from above like the people: a colour, its shadow, a
// thin warm edge on top. `ink` is the outline, and shapes marked `flat` have none, unless they name their own stroke.
const RIM = '#ffdf9a', rim = d => `<path class="rim" stroke="${RIM}" d="${d}"/>`;

// One for every table in TABLES. `who` it came from, `what` it is, and `line` for when you pick it up.
export const TROPHIES = {
  regulars: { who: 'terry', what: 'Terry’s mug', line: 'Dominic has the same one. Terry bought his the week after.', art: `
    <path fill="none" d="M70 50q21-3 19 15t-22 16" stroke-width="13"/><path class="flat" fill="none" stroke="#2c7fb8" stroke-width="7" d="M70 50q21-3 19 15t-22 16"/>
    <path fill="#2c7fb8" d="M18 38h54l-3 54q0 6-6 6H27q-6 0-6-6z"/><g class="flat"><path fill="#1d4f7a" d="M20 74q25 9 50 0l-1 18q0 4-6 4H27q-5 0-5-4z"/><path fill="#ffc857" d="M45 49l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z"/></g>
    <ellipse cx="45" cy="38" rx="27" ry="7" fill="#fff3df"/><ellipse cx="45" cy="39" rx="21" ry="4.5" fill="#4a231c"/>` },
  prairie: { who: 'tanner', what: 'Tanner’s toque', line: 'He says he has six more. Lorne says he has the one.', art: `
    <circle cx="50" cy="22" r="13" fill="#f0e3c8"/><path class="flat" fill="none" stroke="#c9b48e" stroke-width="2.5" d="M43 27l3-6M50 30v-7M57 27l-3-6"/>
    <path fill="#c9502e" d="M14 78q0-46 36-46t36 46z"/><g class="flat"><path fill="#f0e3c8" d="M18 58q32-13 64 0l2 8q-34-13-68 0z"/><path fill="#8c3424" d="M15 74q35-10 70 0v6H15z"/></g>${rim('M27 45q9-9 23-9t22 8')}
    <path fill="#dd6238" d="M12 74q38-9 76 0 4 1 4 6v11q0 6-5 6-37-7-74 0-5 0-5-6V80q0-5 4-6z"/><path class="flat" fill="none" stroke="#a5402a" stroke-width="3" d="M22 75v18M34 73v18M45 72v18M56 72v18M67 73v18M78 75v18"/>` },
  late: { who: 'dot', what: 'Dot’s coat check tag', line: 'Number 7. There’s no coat. She says come by anyway.', art: `
    <path fill="none" stroke-width="7" d="M50 40Q28 12 50 8t0 32"/><path class="flat" fill="none" stroke="#c5283d" stroke-width="3" d="M50 40Q28 12 50 8t0 32"/>
    <path fill="#e0a53c" d="M36 32h28l16 16v44q0 6-6 6H26q-6 0-6-6V48z"/><path class="flat" fill="#a86f28" d="M22 84h56v8q0 4-4 4H26q-4 0-4-4z"/>${rim('M26 47l12-11h24l12 11')}
    <circle cx="50" cy="43" r="5" fill="#4a2c1c"/><path fill="none" stroke-width="6.5" stroke-linecap="square" d="M39 58h21L47 86"/>` },
  loud: { who: 'dominic', what: 'Dominic’s lighter', line: 'He was quitting anyway. He’s been quitting for years.', art: `
    <path fill="#e0a53c" d="M29 44L73 22l8 15-44 24z"/><path class="flat" fill="#a86f28" d="M35 54l42-22 2 5-42 21z"/>
    <path fill="#cbb5ac" d="M32 40h26v18H32z"/><g class="flat" fill="#4b3340"><circle cx="38" cy="46" r="2"/><circle cx="45" cy="46" r="2"/><circle cx="52" cy="46" r="2"/></g>
    <path fill="#ffc857" d="M45 40q-13-11-2-22 1 5 4 5 2-7-2-14 18 10 11 25-3 6-11 6z"/><path class="flat" fill="#fff3c4" d="M46 38q-6-6 0-13 2 5 5 6 1 5-5 7z"/>
    <path fill="#e0a53c" d="M26 56h38v36q0 6-6 6H32q-6 0-6-6z"/><g class="flat"><path fill="#a86f28" d="M28 84h34v8q0 4-4 4H32q-4 0-4-4z"/><path fill="none" stroke="#7a4a1e" stroke-width="4" d="M39 64v18h4q9 0 9-9t-9-9z"/></g>${rim('M30 60h30')}` },
  fuses: { who: 'marcel', what: 'Marcel’s spoon', line: 'He broke it over the last hand. He says you can keep both halves.', art: `
    <path fill="#c98d48" d="M43 98l2-46 3-9 3 6 3-8 3 11 1 46z" transform="rotate(8 50 98)"/><path class="flat" fill="#8a5a2c" d="M53 60l3-9 1 45h-4z" transform="rotate(8 50 98)"/>
    <g transform="translate(-17 6) rotate(-24 50 92)"><path fill="#d9a05c" d="M46 92l1-40q-15-6-15-24 0-22 18-22t18 22q0 18-15 24l1 40-4-6-2 5z"/><g class="flat"><path fill="#a8703a" d="M50 12q12 0 12 16 0 15-12 18-12-3-12-18 0-16 12-16z"/><path fill="#c5502e" d="M39 33q11 6 22 0-3 11-11 13-8-2-11-13z"/><path fill="#a8703a" d="M50 54h3v34l-3-1z"/></g>${rim('M37 17q4-8 13-8t13 8')}</g>` },
  quiet: { who: 'renata', what: 'Renata’s glasses', line: 'She folded them and left them on the felt. She’d seen enough.', art: `
    <path fill="#7a1f2a" d="M10 78h80v14q0 6-6 6H16q-6 0-6-6z"/><path class="flat" fill="#4e141f" d="M12 88h76v4q0 4-4 4H16q-4 0-4-4z"/>${rim('M15 82h70')}
    <path fill="none" stroke-width="7" d="M12 55l10-15M88 55l-10-15"/><path class="flat" fill="none" stroke="#e0a53c" stroke-width="3" d="M12 55l10-15M88 55l-10-15"/>
    <g fill="#8fb0c4" fill-opacity=".5" stroke-width="8"><circle cx="29" cy="60" r="17"/><circle cx="71" cy="60" r="17"/></g><path fill="none" stroke-width="8" d="M46 57q4-5 8 0"/>
    <g class="flat"><g fill="none" stroke="#e0a53c" stroke-width="4"><circle cx="29" cy="60" r="17"/><circle cx="71" cy="60" r="17"/><path d="M46 57q4-5 8 0"/></g><path fill="none" stroke="#fff3df" stroke-width="3" stroke-linecap="round" d="M20 60q1-7 7-9M62 60q1-7 7-9"/></g>` },
  waiting: { who: 'penny', what: 'Mr. Penny’s watch', line: 'It runs an hour slow. He never mentioned it.', art: `
    <path fill="none" stroke-width="7" d="M50 20Q64 4 78 14t12 30-2 50"/><path class="flat" fill="none" stroke="#e0a53c" stroke-width="3.5" stroke-dasharray="5 2.5" d="M50 20Q64 4 78 14t12 30-2 50"/>
    <path fill="#e0a53c" d="M40 18h16v14H40z"/><circle cx="48" cy="63" r="35" fill="#e0a53c"/><path class="flat" fill="#a86f28" d="M15 70a33 33 0 0 0 66 0q-33 16-66 0z"/>${rim('M22 46q9-15 26-15t26 15')}
    <circle cx="48" cy="63" r="25" fill="#fffaf0"/><g class="flat"><path fill="#d8c6b4" d="M25 70a24 24 0 0 0 46 0q-23 10-46 0z"/><path fill="none" stroke="#1b1524" stroke-width="3" d="M48 42v4M48 80v4M27 63h4M65 63h4"/></g><path fill="none" stroke-width="4.5" d="M48 63V49M48 63l-10-7"/><circle class="flat" cx="48" cy="63" r="3.5" fill="#c5283d"/>` },
  clean: { who: 'ambrose', what: 'The keys', line: 'Every door in the building, and the cupboard with the mop.', art: `
    <path fill="#4a231c" d="M22 92h56v6H22zM46 10h8v84h-8z"/><path fill="#e0a53c" d="M50 14q-6 0-6-6h12q0 6-6 6z"/>
    <circle cx="50" cy="34" r="17" fill="none" stroke-width="9"/><circle class="flat" cx="50" cy="34" r="17" fill="none" stroke="#e0a53c" stroke-width="4.5"/>
    ${[[-30, '#a86f28', 36], [28, '#cbb5ac', 62], [-3, '#ffc857', 50]].map(([a, c, x]) => `<g transform="translate(${x} ${x === 50 ? 50 : 47}) rotate(${-a / 2})"><path fill="${c}" fill-rule="evenodd" d="M0-4a9 9 0 0 1 4 17v24h7v5H4v4h5v4H-4V13a9 9 0 0 1 4-17zM0 1a3 3 0 1 0 .1 0z"/></g>`).join('')}` },
  crooked: { who: 'ambrose', what: 'Ambrose’s cufflinks', line: 'There’s room behind them for a card. He showed you which one.', art: `
    <path fill="#2a5a3a" d="M12 26h76l5 36H7z"/><path class="flat" fill="#123322" d="M20 32h60l3 27H17z"/>${rim('M16 29h68')}
    <g transform="rotate(9 62 40)"><path fill="#fffaf0" d="M52 12h26v40H52z"/><path class="flat" fill="#1b1524" d="M65 20q9 8 9 13 0 6-7 4l2 6h-8l2-6q-7 2-7-4 0-5 9-13z"/></g>
    <path fill="#2a5a3a" d="M7 62h86v30q0 6-6 6H13q-6 0-6-6z"/><path class="flat" fill="#1a3c28" d="M9 86h82v6q0 4-4 4H13q-4 0-4-4z"/>
    ${[30, 70].map(x => `<circle cx="${x}" cy="66" r="13" fill="#e0a53c"/><circle cx="${x}" cy="66" r="7.5" fill="#1b1524"/><path class="flat" fill="none" stroke="${RIM}" stroke-width="2.5" stroke-linecap="round" d="M${x - 8} 59q3-4 8-4"/>`).join('')}` },
  between: { who: 'ambrose', what: 'Ambrose’s mop', line: 'He left without a word. This was in the cupboard behind his chair.', art: `
    <g transform="rotate(7 50 98)"><path fill="#c98d48" d="M46 2h8v50h-8z"/><path class="flat" fill="#8a5a2c" d="M51 4h2v46h-2z"/><path class="flat" fill="#e8c48a" d="M47 14h3v18h-3z"/>
    ${[['#0c0a10', 13], ['#e6e3dc', 8]].map(([c, w]) => `<path class="flat" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" d="M44 56Q14 62 17 90M56 56q30 6 27 34M46 56Q26 68 29 92M54 56q20 12 17 36M48 56q-8 16-6 36M52 56q8 16 6 36"/>`).join('')}<path class="flat" fill="none" stroke="#a89a9c" stroke-width="2.5" d="M36 70q-6 10-6 22M44 74q-3 8-2 18M56 74q3 8 2 18M64 70q6 10 6 22"/><path fill="#7a1f2a" d="M36 47h28v13H36z"/>${rim('M40 50h20')}</g>` },
};
const picture = (art, name = '') => `<svg viewBox="-4 -4 108 104" ${name ? `role="img" aria-label="${name}"` : 'aria-hidden="true"'}>${art}</svg>`;

// The first time you beat a table, on the card that says so.
export const prize = (career, table) => `<div class="prize">${picture(TROPHIES[table].art)}<p><b>${TROPHIES[table].what}</b><br>${TROPHIES[table].line} <span class="soft">${career.self.shelf.goes}</span></p></div>`;
const owned = career => t => career.beaten.includes(t) || career.kept.includes(t); // `kept` came with you from another career
// The other two final tables are only there for careers that already won them (climb.js).
const slots = career => Object.keys(TROPHIES).filter(t => EXTRAS.on || !['crooked', 'between'].includes(t) || owned(career)(t));
// The button in the lobby.
export const shelfButton = career => { const all = slots(career); return `<button class="chip" value="shelf">${career.self.shelf.name} <small>${all.filter(owned(career)).length} of ${all.length}</small></button>`; };

const cards = five => { // pairs and better first, then high to low, the way you'd lay them out. A 5-high straight keeps its ace last
  const many = r => five.filter(c => c >> 2 === r).length, low = [12, 3, 2, 1, 0].every(r => many(r));
  return [...five].sort((a, b) => many(b >> 2) - many(a >> 2) || (low ? (b >> 2) % 12 - (a >> 2) % 12 : (b >> 2) - (a >> 2))).map(c => `<i class="${c & 3 && (c & 3) < 3 ? 'red' : ''}">${RANKS[c >> 2].replace('T', '10')}<br>${'♣♦♥♠'[c & 3]}&#xFE0E;</i>`).join('');
};
const cap = s => s[0].toUpperCase() + s.slice(1);

export async function openShelf(career, { dialog, dollars, pins = {} }) {
  const own = career.self.shelf, has = owned(career), last = [...career.kept, ...career.beaten].findLast(t => TROPHIES[t]), hard = Object.keys(TWISTS).filter(k => pins[k]);
  const say = t => has(t) ? `<b>${TROPHIES[t].what}.</b> ${TROPHIES[t].line} <span class="soft">From ${TABLES[t].name.replace(/^The/, 'the')}.</span>` : `An empty spot. Beat a table and something from ${ROOMS.find(r => r.tables.includes(t)).name.replace(/^The/, 'the')} goes here.`;
  const rows = [['nosebleeds'], ['floor', 'limit'], ['staff']]; // best room on top
  const shut = dialog(`<div class="in"><h2>${own.name}</h2>
    <div class="shelf">${rows.map(ids => `<div>${ROOMS.filter(r => ids.includes(r.id)).flatMap(r => r.tables).filter(t => slots(career).includes(t)).map(t => `<button type="button" data-t="${t}" aria-label="${has(t) ? TROPHIES[t].what : 'An empty spot'}">${has(t) ? picture(TROPHIES[t].art) : ''}</button>`).join('')}</div>`).join('')}</div>
    <p id="about" role="status">${last ? say(last) : own.empty}</p>
    <h2>Your best hands</h2>${career.hands.length ? career.hands.map(h => `<div class="hand"><p class="cards">${cards(h.cards)}</p><p>${cap(handName(score(h.cards)))}<small>Night ${h.night}, ${TABLES[h.table].name.replace(/^The/, 'the')}<br>${h.won === null ? 'In a tournament' : h.won > 0 ? `Won ${dollars(h.won)}` : 'A pot, but no profit'}</small></p></div>`).join('') : '<p class="soft">Win a pot with two pair or better and it goes up here.</p>'}
    ${hard.length ? `<h2>The hard way</h2>${hard.map(k => `<p><b>${TWISTS[k].pin}.</b> ${TWISTS[k].name}, all the way to the top.</p>`).join('')}` : ''}
    <button class="go">Back</button></div>`);
  const box = document.getElementById('card'), all = box.querySelectorAll('[data-t]'), pick = t => all.forEach(b => b.setAttribute('aria-pressed', b.dataset.t === t));
  all.forEach(b => { b.onclick = () => { pick(b.dataset.t); box.querySelector('#about').innerHTML = say(b.dataset.t); }; }); pick(last);
  await shut;
}
