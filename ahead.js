// Acting ahead: picking your move while the others are still deciding. No drawing: game.js shows the buttons.
//
// It must never cost you chips you didn't agree to. So a call is for one price, on one street, against one bet. If
// anything about that changes, it's called off and you're asked in the ordinary way. A bet or a raise is never made ahead.
// Nobody at the table knows you've picked: it isn't on the Crowd, and viewFor() has nothing about it.
import { choices, toCall } from './rules.js';

// What you could pick right now, while it's somebody else's turn: one or two of 'pass' (check if it's free, or else fold),
// 'check' (only that, so a bet brings you back to decide) and 'call'. Nothing if you won't be asked again on this street.
export function aheadFor(g) {
  if (!g || g.over || g.turn === 0 || g.folded[0] || g.put[0] >= g.cap[0]) return [];
  const price = toCall(g, 0), at = { price, level: g.level, street: g.street };
  if (price) return [{ kind: 'pass', ...at }, { kind: 'call', ...at }];
  return g.spoke[0] === null ? [{ kind: 'pass', ...at }, { kind: 'check', ...at }] : [];
}
// It's your turn. The move you picked, or null if it no longer stands and it's yours to make again.
export function aheadMove(plan, g) {
  if (!plan || g.over || g.turn !== 0 || plan.street !== g.street) return null; const can = choices(g);
  if (plan.kind === 'pass') return { type: can.check ? 'check' : 'fold' };
  if (plan.kind === 'check') return can.check ? { type: 'check' } : null;
  return can.call && can.call === plan.price && g.level === plan.level ? { type: 'call' } : null;
}
