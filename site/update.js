// "A new version is ready", for a game that's been left open for days. There's no offline copy to go stale (see CLAUDE.md), so
// a fresh visit always has the newest and never sees this. It's offered on the title screen and in the lobby, never at a table.
import { VERSION } from '../version.js';

const EVERY = 4 * 3600 * 1000, PLACES = '.title .slips, .lobby .climb, .lobby .desk > .in';
let ready = false;
function show() {
  const card = document.getElementById('card'), place = card.querySelector(PLACES); if (!card.open || !place || card.querySelector('[data-newer]')) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'newer'; b.dataset.newer = ''; b.textContent = 'A new version is ready. Load it'; b.onclick = () => { b.disabled = true; b.textContent = 'Loading…'; reload(); }; place.prepend(b);
}
// Browsers keep files for a few minutes, so ask for new ones first. Your career is already saved.
async function reload() {
  const files = performance.getEntriesByType('resource').map(r => r.name).filter(n => n.startsWith(location.origin) && /\.(js|css)$/.test(n));
  await Promise.race([Promise.allSettled([...new Set(files)].map(f => fetch(f, { cache: 'reload' }))), new Promise(ok => setTimeout(ok, 8000))]); location.reload();
}
export async function check() {
  if (ready || document.hidden) return;
  try { const newest = (await (await fetch('version.js', { cache: 'no-store' })).text()).match(/VERSION = '([\d.]+)'/)?.[1]; if (!newest || newest === VERSION || ready) return; } catch { return; } // no signal
  ready = true; show(); new MutationObserver(show).observe(document.getElementById('card'), { childList: true, attributes: true, attributeFilter: ['open', 'class'] });
}
export function keepFresh() { document.addEventListener('visibilitychange', check); setInterval(check, EVERY); }
