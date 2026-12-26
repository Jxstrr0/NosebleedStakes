// The saves page: your careers in a file (backup.js), as a code you can paste (site/code.js), and a copy online (site/cloud.js).
// It opens over anything, from any button marked data-saves. The help page is here too, from any button marked data-help.
import { backupPart, offer, mine, pack, unpack } from './backup.js';
import { toCode, fromCode } from './site/code.js';
import { unsaved } from './careers.js';
import { cloud, canGoOnline, setCloud, showCode, findCloud, carryOn, keepThis } from './site/cloud.js';

// A page over whatever's up. Tap beside it, or Done, to shut it.
function sheet(id, html) {
  if (document.getElementById(id)) return null; const d = document.createElement('dialog'); d.id = id; d.innerHTML = `<div class="in">${html}<button type="button" class="go" data-done>Done</button></div>`; document.body.append(d);
  d.onclose = () => { d.remove(); document.dispatchEvent(new Event('sheetclosed')); }; d.onclick = e => { if (e.target === d || e.target.closest('[data-done]')) d.close(); }; d.tabIndex = -1; d.showModal(); d.focus(); return d;
}
const when = t => new Date(t).toLocaleString('en-CA', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
async function copyText(text, box) { try { await navigator.clipboard.writeText(text); return true; } catch { box?.select(); return !!box && document.execCommand('copy'); } }

// How safe your career is, in a few words, for the settings page and the dot on the title screen. Nothing to say before there's a career.
export const safe = () => !mine() ? null : unsaved ? { good: false, words: 'Not being saved on this phone' } : cloud.on && cloud.last && !cloud.failed && !cloud.other && !cloud.behind ? { good: true, words: 'On this phone and in the cloud' } : { good: false, words: cloud.other ? 'Another phone has a newer copy' : 'Only on this phone' };

// The dot beside Saves on the title screen. It's drawn again whenever a page shuts, because switching the cloud on changes it.
export const dot = (s = safe()) => s ? `<i class="dot${s.good ? ' good' : ''}" role="img" aria-label="${s.words}"></i>` : '';
document.addEventListener('sheetclosed', () => { const old = document.querySelector('.title .dot'); if (old) old.outerHTML = dot(); });

export function openSaves() {
  const d = sheet('saves', `<h2>Saves</h2><p>${unsaved ? '<b>This browser won’t let the game save here</b>, so your career only lasts until you close it. A private window does that. Keep a copy as a file or a code.' : 'Your career saves itself on this phone after every move. Phones can clear that, so keep a copy somewhere else too.'}</p>
    <div class="part" id="set-file"></div>
    <div class="part"><p><b>As a code</b></p><p class="soft">The same thing as text, to keep in a note or send to yourself.</p>
      <div class="two"><button type="button" class="plain" id="code-copy" ${mine() ? '' : 'disabled'}>Copy my code</button><button type="button" class="plain" id="code-use">Use a code</button></div>
      <div class="ask" id="code-in" hidden><textarea id="code-text" rows="3" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Backup code${canGoOnline ? ' or cloud code' : ''}"></textarea><button type="button" class="plain" id="code-find">Find my career</button></div>
      <div class="ask" id="code-ask" hidden></div><p class="soft" id="code-said" role="status" hidden></p></div>
    ${canGoOnline ? '<div class="part" id="set-cloud"></div>' : ''}`); if (!d) return;
  const $ = id => d.querySelector(`#${id}`), say = words => { $('code-said').hidden = !words; $('code-said').textContent = words; if (words) $('code-said').scrollIntoView({ block: 'nearest' }); }, box = $('code-text');
  backupPart($('set-file'));
  $('code-copy').onclick = async () => { const now = mine(); if (!now) return; const code = await toCode(pack(now)); if (await copyText(code)) return say('Copied. Paste it somewhere safe, and keep all of it.'); $('code-in').hidden = false; box.value = code; box.select(); say('Select all of it and copy it.'); };
  $('code-use').onclick = () => { $('code-in').hidden = false; box.value = ''; box.focus(); say(canGoOnline ? 'Paste a backup code, or type a cloud code.' : 'Paste a backup code.'); $('code-in').scrollIntoView({ block: 'nearest' }); }; // clear of Done on a short phone
  $('code-find').onclick = async e => {
    e.target.disabled = true; const typed = box.value, online = canGoOnline && typed.trim() && !typed.includes(':'); // backup codes have a colon in them, and cloud codes don't
    say('Looking…'); $('code-ask').hidden = true; const found = online ? await findCloud(typed) : await fromCode(typed); e.target.disabled = false; say('');
    bring(found, $('code-ask'), say);
  };
  if (canGoOnline) cloudPart($('set-cloud'));
}
const bring = (found, ask, say) => offer(found.problem ? found : unpack(found.text), ask, say, () => { if (found.code) carryOn(found.code, found.savedAt); });

function cloudPart(box) {
  const state = !cloud.on ? '' : cloud.failed ? 'The last copy didn’t go. It’ll try again by itself.' : cloud.last ? `Last copy: ${when(cloud.last)}` : '';
  box.innerHTML = `<label class="switch"><span>Cloud backup<small>${cloud.on ? 'This code is the only way back to your copy, so keep it somewhere safe and don’t share it.' : 'Keeps a copy online under a private code, about once a minute while you play. Nothing about you goes with it.'}</small></span><input type="checkbox" role="switch" id="cloud-on" ${cloud.on ? 'checked' : ''}></label>
    ${cloud.on ? `<p class="scrap" id="cloud-code">${showCode(cloud.code)}</p><button type="button" class="plain" id="cloud-copy">Copy the cloud code</button>` : ''}
    ${cloud.on && cloud.other ? `<p><b>Another phone sent a newer copy</b>${cloud.other > 1 ? ` (${when(cloud.other)})` : ''}. Nothing more goes from here until you pick one.</p><button type="button" class="plain" id="cloud-get">Bring that one here</button><button type="button" class="plain" id="cloud-keep">Keep this one</button>` : ''}
    <div class="ask" id="cloud-ask" hidden></div><p class="soft" id="cloud-said" role="status" ${state && !cloud.other ? '' : 'hidden'}>${state}</p>`;
  const $ = id => box.querySelector(`#${id}`), say = words => { $('cloud-said').hidden = !words; $('cloud-said').textContent = words; };
  const run = async fn => { say('Sending a copy…'); await fn(); if (box.isConnected) cloudPart(box); };
  $('cloud-on').onchange = e => run(() => setCloud(e.target.checked));
  if ($('cloud-copy')) $('cloud-copy').onclick = async e => { e.target.textContent = await copyText(showCode(cloud.code)) ? 'Copied' : 'Write it down instead'; };
  if ($('cloud-keep')) $('cloud-keep').onclick = () => run(keepThis);
  if ($('cloud-get')) $('cloud-get').onclick = async () => { say('Looking…'); const found = await findCloud(cloud.code); say(''); bring(found, $('cloud-ask'), say); };
}

export function openHelp() {
  sheet('help', `<h2>How it works</h2>
    <p><b>The cards.</b> You get two that only you can see, and up to five more are turned up for everyone. The best five win.</p>
    <p><b>Your move.</b> Fold and you lose only what’s already in. Call to match a bet. Raise to ask how sure they really are. If everyone lets go, you win without showing a thing.</p>
    <p><b>The people.</b> Everyone has their own way of playing, and it stays the same all career. Tap someone, or Notes, for what you’ve worked out so far.</p>
    <p><b>The climb.</b> Win enough and a bigger room will have you. Get up whenever you like and keep what’s in front of you. Go broke and you work a shift, then sit down again.</p>
    <p class="soft">Hand ranks, at the top of the table, shows what beats what. Settings can run the first night’s lesson again. It’s all pretend money.</p>`);
}
addEventListener('click', e => { if (e.target.closest?.('[data-saves]')) openSaves(); if (e.target.closest?.('[data-help]')) openHelp(); });
