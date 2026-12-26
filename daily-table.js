// The daily table on screen: the card before you sit, how you did, and telling a friend. The rules of it are in
// daily.js, and the hands are played by game.js like any other night.
import { TABLES, NIGHT } from './crowd.js';
import { PEOPLE } from './players.js';
import { Daily, HANDS, dayAt, opensAt, dateOf, tableOn, readTry, readCode, shareCode, shareText, upDown, compare } from './daily.js';

export const TRY = 'nosebleeds-daily', FRIEND = 'nosebleeds-daily-friend'; // on this phone only
const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
const today = () => dayAt(Date.now()), cap = s => s[0].toUpperCase() + s.slice(1);
const nextOne = () => { const t = new Date(opensAt(today() + 1)); return t.getHours() ? t.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : 'midnight'; }; // on this phone's own clock

export function dailyTable({ dialog, hello, dollars }) {
  let mine = null, friend = readCode(read(FRIEND)); // mine: kept here too, for a private window that can't save
  const stored = () => { try { return JSON.parse(read(TRY)); } catch { return null; } };
  // `past`: the last few days' tries, so a phone whose clock ran ahead for a while doesn't hand a finished one back.
  const tryToday = () => readTry(read(TRY), today()) || readTry(JSON.stringify(stored()?.past?.[today()] ?? null), today()) || (mine?.day === today() ? mine : null);
  const save = d => {
    mine = d.save(); const { past = {}, ...old } = stored() || {}; if (old.day) past[old.day] = old; delete past[mine.day];
    if (Object.keys(past).length) mine.past = Object.fromEntries(Object.entries(past).slice(-3));
    try { localStorage.setItem(TRY, JSON.stringify(mine)); } catch { /* private window */ } };

  // Came in on a link: a friend's score comes with it. Taken off the address, so a reload is only a reload.
  function fromLink(url) {
    if (!url.searchParams.has('daily')) return false; friend = readCode(url.searchParams.get('daily'));
    try { if (friend) localStorage.setItem(FRIEND, shareCode(friend)); } catch { /* private window */ }
    url.searchParams.delete('daily'); history.replaceState(null, '', url); return true;
  }
  const friendly = f => `${f.chips ? `left ${upDown(f.chips)}` : 'went broke'} in ${f.hands} hand${f.hands === 1 ? '' : 's'}`;

  // One line for the lobby.
  function button() {
    const s = tryToday(), id = tableOn(today());
    const say = !s ? `${TABLES[id].name}. The same cards for everyone, one try` : s.night.end ? `You ${s.chips ? `left ${upDown(s.chips)}` : 'went broke'}. The next one opens at ${nextOne()}` : 'You’re partway through. Your seat is waiting';
    return `<button class="chip daily" value="daily">The daily table<small>${say}</small></button>`;
  }

  // Returns the Daily to play, or null if you'd rather not, or have already.
  async function open(lesson) {
    const s = tryToday(), day = today(); if (s?.night.end) { await result(s); return null; }
    if (s) return new Daily(day, s);
    const d = new Daily(day), t = TABLES[d.table], old = friend && friend.day !== day;
    const dare = !friend ? '' : old ? '<p>Your friend’s score is from another day. This is today’s table.</p>' : `<p><b>Your friend ${friendly(friend)}.</b> These are the same cards.</p>`;
    if (old) { friend = null; try { localStorage.removeItem(FRIEND); } catch { /* private window */ } } // said once
    const go = await dialog(`<div class="in"><h2>The daily table</h2><p class="soft">${cap(dateOf(day))}. ${t.name}: ${t.people.map(w => PEOPLE[w].name).join(', ')}.</p>${dare}<p>Everyone who plays today gets these people and these cards. You have ${HANDS} hands, ${dollars(NIGHT.stack)} of pretend money and one try. Leave with as much as you can.</p>${lesson ? '' : `<p>${t.about}</p>${t.people.map((w, i) => hello(w, `t${i}`, '')).join('')}`}<p class="soft">It’s apart from your career, so nothing you win or lose here follows you. Close the game and your seat is kept until ${nextOne()}.</p><button class="go" value="go">Deal</button><button class="plain" value="">Not now</button></div>`,
      lesson ? [] : t.people.map((w, i) => [`#t${i}`, w, '']), 'low');
    return go && day === today() && !tryToday() ? d : go ? open(lesson) : null; // read the card past midnight, and there's a new one. Or another tab has used the try, and that one goes on
  }

  // How it went, and a button to send it.
  async function result(s) {
    const { won, lost, folded } = s.tally, f = friend?.day === s.day ? friend : null, by = f && compare(s, f);
    const shut = dialog(`<div class="in"><h1>${s.night.end === 'won' ? 'You cleaned them out' : s.chips ? cap(upDown(s.chips)) : 'Broke'}</h1><p>${cap(dateOf(s.day))}. ${s.hands} hand${s.hands === 1 ? '' : 's'}: you won ${won}, lost ${lost} and let ${folded} go.</p>${f ? `<p><b>${by > 0 ? 'You beat your friend' : by < 0 ? 'Your friend beat you' : 'Dead even with your friend'}.</b> They ${friendly(f)}.</p>` : ''}
      <button class="go" type="button" id="send">Send it to a friend</button><p class="soft" id="sent" role="status">They’ll get the same cards. It won’t say which hands you won.</p><button class="plain">Go on</button><p class="soft">${s.day < today() ? 'Today’s table is open now.' : `The next table opens at ${nextOne()}.`}</p></div>`);
    document.getElementById('send').onclick = () => send(s); await shut;
  }
  async function send(s) {
    const url = `${location.origin}${location.pathname}?daily=${shareCode(s)}`, text = shareText(s), said = document.getElementById('sent');
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { return await navigator.share({ text, url }); } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); said.textContent = 'Copied. Paste it to a friend.'; }
    catch { said.innerHTML = 'Copy this:<textarea readonly rows="5"></textarea>'; const box = said.querySelector('textarea'); box.value = `${text}\n${url}`; box.select(); }
  }
  return { fromLink, button, open, result, save };
}
