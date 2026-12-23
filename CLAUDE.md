# Notes for Claude

Nosebleeds is a poker career game by Kelbo (Longlight Interactive): real hold'em at a
full table, and you win by outplaying the people there. Poker first, people second.
The plan is `docs/handoff.md`, then `docs/design-update-1.md`, then
`docs/design-update-2.md`. The later one wins, and update 2 changes a lot. Read all three first. What Kelbo decided is settled;
everything else is a suggestion.

You play the night cleaner, who has watched these tables for years. Only the cleaner
gets built before the fun check. Other starting characters may come later, so how a
career starts lives in one object (`START` in `career.js`), never hard-coded.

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

- A full table of four. When two are left, the dealer posts the small blind, acts first before the flop and
  last on every street after.
- The most anyone can put in one hand is 20 big blinds. Everyone antes.
- Never rig the cards, for or against the player.
- **Computer players never cheat.** They see only what `viewFor()` gives them:
  their own cards, the board, the bets, and what the player has done in the open.
- **The truth comes first, then the face.** A player decides what they're doing,
  and the face is picked from that. Never the other way round.
- What each look means is shuffled for every new career and stays put for that career.
- **Motion never lies and never hides a look.** Hands, glances and fidgets are the same for everyone and picked at random or by what
  they're doing in the open. Slow motion slows the cards and chips (`clock` in `room.js`), never the faces (`real`).

## Don't break the balance

Outplaying people must clearly beat waiting for good cards, faces must add to it, and
leaving after one lucky hand must not be the best plan. Run the
tests and the pretend players after any change to `players.js`.

## Where things live

| File | What it does |
| --- | --- |
| `rules.js` | Cards, betting, showdown, odds, and `viewFor()` |
| `players.js` | The people: how they play, their looks, what they notice about you |
| `crowd.js` | One night at a full table, and how each table plays (`TABLES`) |
| `career.js` | Bankroll, rooms, edges, getting caught, reputation, saving |
| `looks.js` | How each look moves the face, and everything people say |
| `people.js` | Draws the people, lit by the lamp |
| `game.js`, `index.html`, `style.css` | Runs the career on screen: lobby, night, your taps, the first night's lesson, saving on the phone. `?seed=5` starts a repeatable career, `?speed=.2` plays faster |
| `room.js`, `paint.js` | The 3D table, and the colours and light of the look Kelbo picked |
| `sim/` | Pretend players. `node sim/crowd.js` for a full table, `sim/run.js` and `sim/more.js` for one on one; results in `docs/paper-test/results.md` |
| `art-styles/` | The look Kelbo picked, "Under the lamp", and the ones not picked. Written up in `docs/art-style.md` |
| `test/` | `node --test` runs everything, about half a minute |

To play it here: `python3 -m http.server` in this folder, then open the page. Seats go you, left, across, right, which is the order people act in.
