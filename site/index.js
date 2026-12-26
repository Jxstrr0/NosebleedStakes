// Everything the game shares with longlight.games, started in one place. Each part is off anywhere but the live address, so
// tests and a copy on your own computer never talk to anything.
import { LIVE_HOST } from '../version.js';
import { onStore } from '../careers.js';
import { startAnalytics, track } from './analytics.js';
import { touch, watchCloud } from './cloud.js';
import { keepStamp } from './passport.js';
import { supporter } from './supporter.js';
import { keepFresh } from './update.js';

let asked = false; // once a visit, once there's something to lose: ask the browser not to clear what's kept here
const persist = save => { if (asked || !save.nights) return; asked = true; navigator.storage?.persist?.().catch(() => {}); };
export function joinSite() {
  if (location.hostname !== LIVE_HOST) return;
  onStore(touch); onStore(keepStamp); onStore(persist); watchCloud(); supporter.check(); startAnalytics(); keepFresh();
}
export { track };
