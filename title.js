// The title screen: the empty table under the lamp, and what you can do from there. It only asks. What each answer
// leads to is in game.js (`title`).
import { STARTERS } from './starters.js';
import { VERSION } from './version.js';

// Is there anything to continue? Not for someone who has never sat down. Somebody who has met other people, or reached an
// ending, gets both buttons even on a first night, because they have a choice of who to be.
export const begun = (c, known) => !!(c.nights || c.sitting || c.twist || c.who !== 'cleaner' || known);

// One line under Continue, so you know which career it is, and which table if you closed the game during a night (resume.js).
const seat = (c, dollars) => c.night && `Night ${c.nights}. ${c.room.name}${c.night.hand ? `, hand&nbsp;${c.night.hand}` : ''}${c.night.end ? '' : `, with ${dollars(c.dollars(c.night.worth))} in front of you`}`;
export const whichCareer = (c, dollars) => [c.who === 'cleaner' ? '' : STARTERS[c.who].name, c.twist ? c.hard.name : '', seat(c, dollars) || `Night ${c.nights + 1} with ${dollars(c.bank)}`].filter(Boolean).join('. ');

// Returns 'go', 'new' or 'daily'. Saves, Settings and Help are the same three buttons in every Longlight game, and open over the top by themselves (saves.js, settings.js). `dot`: how safe your career is. `known`: you've met someone or reached an ending. `careers`: you've reached one, so there can be two.
export function openTitle(c, { dialog, dollars, daily, known, careers, dot }) {
  const old = begun(c, known);
  return dialog(`<h1>Nosebleed <span>Stakes</span></h1><div class="slips">
    <button class="first" value="go">${old ? 'Continue' : 'New career'}<small>${old ? whichCareer(c, dollars) : 'You’re the night cleaner. Tonight you sit down'}</small></button>
    ${daily}
    ${old ? `<button value="new">${careers ? 'Careers' : 'New career'}</button>` : ''}
    <div class="shared"><button type="button" data-saves>Saves${dot}</button><button type="button" data-settings>Settings</button><button type="button" data-help>Help</button></div><p class="credit">A <a href="https://longlight.games/" target="_blank" rel="noopener">Longlight Interactive</a> game. Version ${VERSION}</p></div>`, [], 'title');
}
