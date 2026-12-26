// The settings page: how loud each sound is, skipping ahead after you fold, less motion, and the lesson again.
// It opens over anything, from any button marked data-settings or by calling openSettings(), and the game waits
// behind it. Kept on this phone, apart from your career, so nothing here can change one, except the saves page (saves.js), which has a button at the top.
import { sound, play } from './sound.js';
import { sample } from './voices.js';
import { safe } from './saves.js';
import { aboutPart } from './site/about.js';

const KEY = 'nosebleeds-settings', phone = matchMedia('(prefers-reduced-motion: reduce)');
let kept = {}; try { kept = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* unreadable: start over */ }
const keep = (name, value) => { kept[name] = value; try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* not remembered */ } };
let moved = () => {}; // tells the room when less motion changes
export const prefs = {
  get skip() { return !!kept.skip; },            // go straight to the end of the hand whenever you fold
  get topUp() { return !!kept.topUp; },          // back to a full stack between hands, whenever your bankroll covers all of it
  get calm() { return kept.calm ?? phone.matches; }, // less motion: your phone's own setting, until you choose here
  lesson: null, // the lesson again: which cards you've had this time around. null when it isn't running
  set onmotion(fn) { moved = fn; },
};
const motion = () => { document.documentElement.classList.toggle('calm', prefs.calm); moved(prefs.calm); };
motion(); phone.addEventListener('change', motion);

export const GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none"><circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="6.6"/><path stroke-width="3.4" stroke-linecap="butt" d="M12 1.6v3.6M12 18.8v3.6M1.6 12h3.6M18.8 12h3.6M4.6 4.6l2.6 2.6M16.8 16.8l2.6 2.6M4.6 19.4l2.6-2.6M16.8 7.2l2.6-2.6"/></g></svg>';
const VOLUMES = [['music', 'Music'], ['effects', 'Table and room'], ['voices', 'Voices']];
const toggle = (id, name, small, on) => `<label class="switch"><span>${name}${small ? `<small>${small}</small>` : ''}</span><input type="checkbox" role="switch" id="${id}" ${on ? 'checked' : ''}></label>`;

let open = null;
export function openSettings() {
  if (open) return open; const d = document.createElement('dialog'); d.id = 'settings';
  d.innerHTML = `<div class="in"><h2>Settings</h2>
    <button type="button" class="room" data-saves>Saves<small id="set-safe"></small></button>
    ${toggle('set-sound', 'Sound', '', sound.on)}
    <div class="volumes">${VOLUMES.map(([kind, name]) => `<label>${name}<input type="range" min="0" max="100" step="5" data-kind="${kind}" value="${Math.round(sound.volumes[kind] * 100)}"></label>`).join('')}</div>
    ${toggle('set-skip', 'Always skip ahead when I fold', 'Straight to the end of the hand. You still see who won and what they showed.', prefs.skip)}
    ${toggle('set-topup', 'Top up by itself', 'Between hands, back to a full stack from your bankroll, if it can cover all of it.', prefs.topUp)}
    ${toggle('set-calm', 'Less motion', 'Quicker, calmer cards and a still camera.', prefs.calm)}
    <button type="button" class="plain" id="set-lesson">Show me the lesson again</button><p class="soft" id="set-said" role="status" hidden></p>
    <div class="part" id="set-about"></div>
    <button type="button" class="go" id="set-done">Done</button></div>`;
  document.body.append(d); const $ = id => d.querySelector(`#${id}`);
  const how = () => { $('set-safe').textContent = safe()?.words ?? 'Files, codes and cloud backup'; }; how(); document.addEventListener('sheetclosed', how); aboutPart($('set-about'));
  $('set-sound').onchange = e => { sound.on = e.target.checked; };
  d.querySelectorAll('[data-kind]').forEach(r => {
    const say = () => { r.setAttribute('aria-valuetext', +r.value ? `${r.value}%` : 'Off'); r.style.setProperty('--at', `${r.value}%`); }; say();
    r.oninput = () => { say(); sound.setVolume(r.dataset.kind, r.value / 100); if (!sound.on) { sound.on = true; $('set-sound').checked = true; } };
    r.onchange = () => { if (+r.value) ({ effects: () => play('chips'), voices: sample })[r.dataset.kind]?.(); }; // let go, and hear how loud that is. Music is already playing
  });
  $('set-skip').onchange = e => keep('skip', e.target.checked);
  $('set-topup').onchange = e => keep('topUp', e.target.checked);
  $('set-calm').onchange = e => { keep('calm', e.target.checked); motion(); };
  $('set-lesson').onclick = () => { prefs.lesson = []; $('set-lesson').disabled = true; $('set-said').hidden = false; $('set-said').textContent = 'It comes back a card at a time as you play. Your career stays as it is.'; };
  if (prefs.lesson) $('set-lesson').click();
  open = new Promise(ok => { d.onclose = () => { document.removeEventListener('sheetclosed', how); d.remove(); open = null; ok(); }; }); $('set-done').onclick = () => d.close();
  d.onclick = e => { if (e.target === d) d.close(); }; // tap beside it to shut it
  d.tabIndex = -1; d.showModal(); d.focus(); return open;
}
addEventListener('click', e => { if (e.target.closest?.('[data-settings]')) openSettings(); });
