// The Longlight Passport (https://longlight.games/passport) collects a small stamp from every Longlight game. This makes ours:
// headline numbers only, never the career itself. It's kept in this browser, where the Passport reads it through
// passport-stamp.html. passport-kit.js is the studio's own file, copied in unchanged.
import './passport-kit.js';
import { everything, unlocked } from '../careers.js';
import { VERSION } from '../version.js';

const KEY = 'nosebleeds-passport', kit = globalThis.LonglightPassport;
const number = v => +String(v ?? '').replace(/\D/g, '') || 0, dollars = n => `$${Math.round(n).toLocaleString('en-CA')}`;

// What goes on the stamp, or null before a first night. `save` is a saved career, `had` the stamp from before: starting over
// never makes the best of anything smaller. `done`: an ending has been reached, in any career.
export function stampFields(save, had, done) {
  if (!save?.nights) return null; const was = id => number(had?.stats?.find(s => s.id === id)?.value), most = (id, now) => Math.max(was(id), now);
  const over = done || save.endings?.length > 0 || !!had?.flags?.includes('career_complete');
  const stats = [
    { id: 'best_money', label: 'Most money at once', value: dollars(most('best_money', save.best)) },
    { id: 'nights', label: 'Nights played', value: most('nights', save.nights) },
    { id: 'people_beaten', label: 'People sent home', value: most('people_beaten', save.beat?.length ?? 0) },
    { id: 'tables_beaten', label: 'Tables beaten', value: most('tables_beaten', new Set([...save.beaten ?? [], ...save.kept ?? []]).size) },
  ];
  return { game: 'nbs', ver: VERSION, headline: over ? 'Beat the nosebleeds' : 'Climbing to the nosebleeds', stats: stats.filter(s => s.value), flags: over ? ['career_complete'] : [] };
}
function makeStamp(save) {
  let had = null; try { had = JSON.parse(localStorage.getItem(KEY)); } catch { /* none yet */ }
  const fields = stampFields(save, had, unlocked()); return fields && kit.make(fields);
}
export const keepStamp = save => kit.save(KEY, makeStamp(save));
export const canStamp = () => kit.supported() && everything().career?.nights > 0;
export function openPassport() { const stamp = makeStamp(everything().career); if (!stamp) return; kit.save(KEY, stamp); kit.open(stamp).catch(() => {}); } // straight from a tap, or the browser won't open the new tab
