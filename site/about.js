// The foot of the settings page: the Longlight Passport, Supporters, the Play counts switch and who made it.
import { VERSION, LIVE_HOST } from '../version.js';
import { playCountsPref, setPlayCounts } from './analytics.js';
import { supporter, SIGN_IN_URL } from './supporter.js';
import { canStamp, openPassport } from './passport.js';

const link = (to, words) => `<a href="${to}" target="_blank" rel="noopener">${words}</a>`, SUPPORT = 'https://longlight.games/support.html';
export function aboutPart(box) {
  const live = location.hostname === LIVE_HOST, yes = supporter.yes();
  box.innerHTML = `${live && canStamp() ? '<button type="button" class="plain" id="passport">Add to Longlight Passport</button>' : ''}
    ${live ? `<label class="switch"><span>Play counts<small>Anonymous numbers, like how many nights people play. Never your career, a name or anything typed.</small></span><input type="checkbox" role="switch" id="set-counts" ${playCountsPref() === 'on' ? 'checked' : ''}></label>` : ''}
    <p class="soft">${yes ? '<b id="supporter">Longlight Supporter. Thank you!</b>' : `Thanks to everyone who supports Longlight. ${link(SUPPORT, 'Support Longlight')}${live ? `, or ${link(SIGN_IN_URL, 'sign in')} if you already do` : ''}.`}</p>
    <p class="soft">Version ${VERSION}. © ${new Date().getFullYear()} Kelbo / ${link('https://longlight.games/', 'Longlight Interactive')}.</p>`;
  const $ = id => box.querySelector(`#${id}`); if ($('passport')) $('passport').onclick = openPassport;
  if ($('set-counts')) $('set-counts').onchange = e => setPlayCounts(e.target.checked);
}
