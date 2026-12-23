# Notes for Claude

Nosebleeds is a poker roguelike by Kelbo (Longlight Interactive): real hold'em,
one opponent at a time, and you win by reading the person across the table.
The plan is `docs/handoff.md`, then `docs/design-update-1.md`, which wins where they
differ and keeps Kelbo's answers. Read both first. What Kelbo decided is settled;
everything else is a suggestion.

You play the night cleaner, who has watched these tables for years. Only the cleaner
gets built before the fun check. Other starting characters may come later, so how a
night starts lives in one object (`SETUP` in `night.js`), never hard-coded.

**Where we are:** building up to the fun check (build order steps 1 to 5). Stop
there. Kelbo then says go, fix one thing, or drop it. Floors, side tables,
saves, sound and the usual Longlight setup all wait until after it.

## Always

- **This repo is public.** Use only the name Kelbo anywhere in it: files,
  commits, pull requests. No email, no real name, no keys.
- Commit as `Jxstrr0 <322161611+Jxstrr0@users.noreply.github.com>`.
- Play money only. No buying chips, no gambling ads.
- Canadian spelling. Plain words: Kelbo is mostly on his phone.
- Assets are CC0, CC BY or ElevenLabs. Spending ElevenLabs credits needs
  Kelbo's yes to the amount first. Credit every asset.
- Runs in the browser. Plain HTML, CSS and JavaScript, no build step.
- Work on a branch, open a pull request, merge to `main` when the check is green.

## Poker rules we keep

- One on one. The dealer posts the small blind, acts first before the flop and
  last on every street after.
- The most anyone can put in one hand is 20 big blinds. Everyone antes.
- Never rig the cards, for or against the player.
- **Computer players never cheat.** They see only what `viewFor()` gives them:
  their own cards, the board, the bets, and what the player has done in the open.
- **The truth comes first, then the face.** A player decides what they're doing,
  and the face is picked from that. Never the other way round.
- What each look means is shuffled every run and stays put for that run.

## Don't break the balance

Reading faces must clearly beat playing good cards, for every opponent. Run the
tests and the pretend players after any change to `players.js`.

## Where things live

| File | What it does |
| --- | --- |
| `rules.js` | Cards, betting, showdown, odds, and `viewFor()` |
| `players.js` | The people: how they play, their looks, what they notice about you |
| `night.js` | One night: matches, chips, the loan, notes. `SETUP` is how a night starts |
| `looks.js` | How each look moves the face, and everything people say |
| `people.js` | Draws the faces (from the old game) |
| `art-styles/` | The look Kelbo picked, "Under the lamp", and the ones not picked. Written up in `docs/art-style.md` |
| `table.js`, `index.html`, `style.css` | The plain table you play on. Add `?seed=5` for a repeatable night |
| `sim/` | Pretend players. `node sim/run.js` and `node sim/more.js`; results in `docs/paper-test/results.md` |
| `test/` | `node --test` runs everything, about half a minute |

To play it here: `python3 -m http.server` in this folder, then open the page.
