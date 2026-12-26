# Notes for Claude

Nosebleed Stakes is a poker career game by Kelbo (Longlight Interactive): real hold'em at a
full table, and you win by outplaying the people there. Poker first, people second.
The plan is `docs/handoff.md`, then `docs/design-update-1.md`, then
`docs/design-update-2.md`, `docs/tells.md` for what people give away, and `docs/the-top.md` for the last room and the endings. The later one wins, and update 2 changes a lot. Read them all first. What Kelbo decided is settled;
everything else is a suggestion.

You play the night cleaner, who has watched these tables for years. Three others can be unlocked by meeting
them during a career: the retired dealer, the priest and the banned legend. How a career starts and how each
one plays lives in one table (`STARTERS` in `starters.js`), never hard-coded. The cleaner stays the default.

**The climb (Kelbo, 24 December 2026) comes before everything in `docs/` and below.** The career is plain, non-gimmicky
poker with the tables as the story: pure cash games, and each room has higher stakes, better players and its own feel. Your
bankroll and who you've beaten are the story. Story scenes, nightly goals, edges, cheating, reputation and special nights are
switched off, not deleted (`EXTRAS` in `climb.js`). `?extras` on the end of the address turns them back on, and their tests do the same.
Rivalries, side games, the daily table and harder careers stay. Tells are very minor. Written up in `docs/straight-poker.md`.

**Before that:** the core is built and playable: the full table, the career, the first
night's lesson and the first sounds. On 23 December 2026 Kelbo asked to split the rest
across many threads at once, so **the "stop at the fun check" in `docs/` no longer holds
work back.** Being built side by side now: phone speed, table motion, career balance, the
nosebleeds room and endings, starting characters, side games, and more regulars, tables
and edges.

**The name** is Nosebleed Stakes (Kelbo, 22 December 2026; it was Nosebleeds, and older docs still say so). The repo is
`Jxstrr0/NosebleedStakes` and the game's address is `nbs.longlight.games`. The top room is still "the nosebleeds", and the
save keys (`nosebleeds-...`) keep the old word: renaming a key loses careers.

## Many threads at once

- Keep to your own piece. Small pull requests, merged often, one subject each.
- `game.js` is shared by everyone. Put new things in their own file and hook them in with a
  line or two, so two pieces don't collide.
- Before merging, bring in the latest `main`, then run `node --test` and play a night in a browser.
- Old saved careers must still load. Add to the save with a default; don't rename what's there.
- Every merge goes live on `nbs.longlight.games` by itself, so there's no link to update and nobody to tell.
  An older merge steps aside for a newer one, so a publish with skipped steps is normal.
- The "Build Nosebleeds to the fun check" thread owns `sound.js` and publishing (`check.yml`).

## Always

- **This repo is public.** Use only the name Kelbo anywhere in it: files,
  commits, pull requests. No email, no real name, no keys.
- Commit as `Jxstrr0 <322161611+Jxstrr0@users.noreply.github.com>`.
- Play money only. No buying chips, no gambling ads.
- Canadian spelling. Plain words: Kelbo is mostly on his phone.
- Assets are CC0, CC BY or ElevenLabs. Spending ElevenLabs credits needs
  Kelbo's yes to the amount first. Credit every asset.
- Runs in the browser. Plain HTML, CSS and JavaScript, no build step.
- **Raise `VERSION` in `version.js`** in every pull request players would notice. That makes the release longlight.games reads, and tells a game that's been left open that there's a new one.
- It's in development and listed on longlight.games for Supporters only (Kelbo, 26 December 2026), so `index.html` asks search engines to skip it (`noindex`) until he says it's for everyone.
- The page policy at the top of `index.html` lets the browser load only the game's own files, Longlight's own services (`site/`) and Cloudflare's visit counter (cookieless, Kelbo, 25 December 2026), and no script written inside the page. A new outside address goes in there too, in the same pull request.
- Work on a branch, open a pull request, merge to `main` when the check is green.

## Poker rules we keep

- A full table of four. When two are left, the dealer posts the small blind, acts first before the flop and
  last on every street after.
- No-limit: everyone starts with 100 big blinds, there's no ante and no cap on a hand. (The old 20 big blind cap and the ante are only for `?extras`.)
- Never rig the cards, for or against the player.
- **Computer players never cheat.** They see only what `viewFor()` gives them:
  their own cards, the board, the bets, and what the player has done in the open.
- **The truth comes first, then the face.** A player decides what they're doing,
  and the face is picked from that. Never the other way round.
- **Tells come second** (Kelbo, 23 December 2026; `docs/tells.md`). People are read by how they play, then by the bet, then by the face. Nothing points at a tell: no pause, no words, no light. One sign is never proof.
- What each look means, and what bluffing does to each person's bets, is shuffled for every new career and stays put for that career.
- **Motion never lies and never hides a look.** Hands, glances and fidgets are the same for everyone and picked at random or by what
  they're doing in the open. Slow motion slows the cards and chips (`clock` in `room.js`), never the faces (`real`). Everyone fidgets between turns with the same small looks, with less motion on too.

## Don't break the balance

Outplaying people must clearly beat waiting for good cards, reading bets and faces may add a little, and
leaving after one lucky hand must not be the best plan. Run the
tests and the pretend players after any change to `players.js`.

## Where things live

| File | What it does |
| --- | --- |
| `rules.js` | Cards, betting, showdown, odds, and `viewFor()` |
| `players.js` | The people: how they play, what a bluff does to their bets (`manner`), their looks, what they notice about you |
| `climb.js` | The career as cash games: the blinds, how well each room plays (`LEVEL`), when people go home, whose table it is, the ending, and the switch for everything that's off (`EXTRAS`). After changing it, or a room's opening amount in `career.js`, run `node sim/climb.js 40 60 good,waits` (about a minute) |
| `nolimit.js` | How the people play ordinary no-limit hold'em with deep stacks. Used by every live table. After changing it run `node sim/deep.js 14000 regulars` (a table at a time). Written up in `docs/straight-poker.md` |
| `crowd.js` | One night at a full table, how each table plays (`TABLES`), and who loses their temper. Only the people in `stays` are always at a table; the rest are drawn each night from the room's `people` in `career.js`. After changing either, or adding a person, run `node sim/mixes.js` |
| `career.js` | Bankroll, rooms, topping up between hands (`topUp`), edges, getting caught, reputation, saving |
| `resume.js` | Picking a night up where it stopped. The whole table is saved inside the career after every move, and `sitBack()` in `game.js` puts it back. Closing the game must never pay: what happened stays happened, and what's next is already decided. So anything new at a table goes on the `Crowd` or the `Career` as plain data (never only in `game.js`), uses their `random`, and is followed by `save()` before any waiting. A change that old saved nights can't be played on with raises `V`: people lose the night and keep their chips, never the career |
| `starters.js`, `starters-drawn.js` | Who you can be: how each changes the game, when you meet them, and their pictures |
| `daily.js`, `daily-table.js` | The daily table: 12 hands, one try, the same people and cards for everyone, changing at midnight in Saskatoon. It stands in for the career while you're there and never touches it. **A day's deal must never change once it's live:** new tables start with a new line in `WEEKS`, and a test holds the cards still. Retuning people or a table's mood changes how that day's people act, so merge that late in the day if you can. `game.js` asks it the same things it asks a `Career`; a new thing asked of `career` at the table needs an answer in `Daily` too. `?daily` opens it. `node sim/daily.js` |
| `side.js`, `blackjack.js` | The side games on your way out: baccarat and the blackjack rules, which room has which, and the limits that keep them from beating poker as a way up |
| `side-table.js` | The side games on screen |
| `twists.js`, `careers.js` | Harder careers after an ending: what each twist changes, and the two saves (the one you're playing, and the one waiting). A twist changes a copy of the table in `Career.seated()`. `node sim/career.js 24 60 good+bus` tries one; a new twist must still get a good player to the top |
| `rounds.js` | The story between nights: short scenes on your way home, who trusts you, and how each choice comes back at a table. Add a scene to `SCENES`; its last choice is always to walk past. Clues come from the career, never from the cards. `?scenes` on the end of the address reads through them all without touching your career |
| `goals.js` | A small goal each night, what it pays, and which tables each one suits |
| `nights.js` | Special nights: when they come and how each changes a table's rules. `node sim/nights.js 300 raid` checks one is still good poker (about 2 minutes); written up in `docs/special-nights.md` |
| `finals.js`, `story.js` | The top of the career: the three final tables, what reputation shows, and the words of the short scenes |
| `shelf.js` | The trophy shelf in the lobby: one trophy for every table (a new table needs one, and a test checks), and your three best hands. Trophies are read from `career.beaten`, never saved |
| `penthouse.js` | The nosebleeds scenery, the camera and the guard, for `room.js` |
| `looks.js` | How each look moves the face, small at the table (`sign`) and large in the notebook and scenes (`pose`), and everything people say |
| `people.js` | Everyone's measurements (`CAST`), their clothes and their live faces, drawn flat |
| `solid.js`, `solid-looks.js` | The people in 3D: `solid.js` builds the body, arms and head from `CAST`; `solid-looks.js` has each person's hair, hat and jewellery (`HAIR`) and how they rest their arms (`RESTS`, `HABIT`). A new person needs a line in both. Written up in `docs/art-style.md`. Run `test/seats.test.js` after any change |
| `rivals.js` | Rivalries: who wants revenge, how each one changes, and their words. `node sim/rivals.js` tries everyone at every table (about 10 minutes); run it after changing a grudge or a table |
| `locals-drawn.js` | Draws Lorne and Tanner, the Prairie regulars, and Cal, who's only in town on a special night |
| `newcomers-drawn.js` | Draws the six who joined on 23 December 2026: Konstantin, Marek, Ioana, Marivic, Harpreet and Elaine. Real places and ordinary jobs, never a movie version of anyone (Kelbo) |
| `game.js`, `index.html`, `style.css` | Runs the career on screen: lobby, night, your taps, the first night's lesson, saving on the phone. After you fold, `playOut()` can finish the hand at once: the same moves in the same order, only without the watching. `?seed=5` starts a repeatable career, `?speed=.2` plays faster |
| `title.js` | The title screen, shown before the lobby and from its Title screen button. It only asks; `title()` in `game.js` acts on it. A shared `?daily` link goes to the daily table first, and `?scenes` still reads the scenes first. Starting or swapping careers is done from here, not the lobby |
| `style.css` | How the words, buttons and menus look: "Lit glass", picked by Kelbo on 23 December 2026. One lit button on each screen (`--lit`), the rest dark glass; nothing under 15 pixels, buttons 44 tall or more. Check 390 by 844, 390 by 664 and 360 by 640. Written up in `docs/art-style.md` |
| `bet.js` | How much to bet: the sizes and the slider, always over Fold, Call and Raise |
| `manifest.webmanifest`, `icons/` | The app icon, and opening full screen from a phone's home screen. The icon is drawn by `art-styles/icon.html`: change `PICK` there and save the six files again. There's no offline copy on purpose: every merge publishes, and an old copy left on a phone could break the game |
| `site/`, `version.js` | Everything shared with longlight.games, and only at the live address (`LIVE_HOST`), so tests never touch the real services. `index.js` starts it. `cloud.js`: the opt-in online copy; its code never leaves `nosebleeds-cloud`. `code.js`: backup codes (`NBS1:`). `passport.js`: the Longlight Passport stamp, read through `passport-stamp.html`. `supporter.js`: asks longlight.games yes or no; there's a thank-you and no perk, and a perk needs Kelbo's yes, looks only. `analytics.js`: anonymous play counts, `track('name', { … })` with plain words and numbers, never a career, a code or anything typed; a new one needs the site's `privacy.html` kept true. `update.js`: the new version button. `about.js`: the foot of the settings page. `passport-kit.js` and `passport-stamp.html` are the studio's files: copy them again, don't edit them |
| `saves.js` | The saves page (a file, a code, the cloud) and the help page. `[data-saves]` and `[data-help]` open them over anything. Saves, Settings and Help sit in that order on the title screen of every Longlight game: new title buttons go above that row |
| `settings.js` | The settings page: volumes, always skipping ahead after a fold, topping up by itself, less motion, and the lesson again. `openSettings()` or any button with `data-settings` opens it over anything. It's kept apart from the career and never changes one: a replayed lesson is `prefs.lesson`, not `taught` or `told`. For less motion ask `prefs.calm` (or `.calm` in the CSS), not the phone |
| `ahead.js` | Picking your move while the others decide: check or fold, check, or a call at one price. It must never cost chips you didn't agree to, so a raise calls off a call. The buttons are `offerAhead()` in `game.js`, in the same places as Fold and Call. Tests that press buttons at the table should look in `#moves:not(.ahead)` |
| `backup.js` | Careers in a file, from the saves page: how one moves to another phone, or from Safari to the home screen version. A file is checked and tried out before anything changes, and every word in it must be plain because some end up on a page. Codes and the cloud copy hold the same file and go through the same checks (`unpack`, then `offer`). A new save field needs nothing here; a new save key in `careers.js` goes in `everything()` and `replaceEverything()` |
| `sound.js`, `sounds/` | Cards, chips, big moments, the room and the lounge band, with an on/off switch and a volume each for music, effects and voices. Common sounds have several versions (`SEVERAL`). Credits in `CREDITS.md` |
| `voices.js`, `voices/` | What the regulars say out loud and the dealer's calls, with their own volume. A voice must never be a tell: regulars speak only before the first card or after a hand, and the dealer only says what everyone can see. The words must match `looks.js`, `rivals.js` and the ten story lines in `rounds.js` exactly, so a changed line needs a new recording (a test says which). A new person is simply quiet until they're recorded. Recording costs credits: ask Kelbo first, and let the "Give the regulars voices" thread do it |
| `deck.js`, `flair.js` | How the cards and chips look (faces, and a back and chips for each room), and the showpiece card, chip and win moves. The faces are `glass`, which go with Lit glass; Kelbo picked "After dark" (`dark`) before that and a set of backs and chips for each room, 23 December 2026, and all six moves plus wins that grow with the win. How each person bets is in `HOW` (a new person needs a line, or they cut a neat stack). A place on the felt comes from `SEATS`, `POT`, `BOARD` and `HERE` in `room.js`, never a fixed number, because the table changes shape. See them all in `art-styles/cards.html` |
| `room.js`, `paint.js` | The 3D table and everyone at it, where everything sits, and every colour and light of the look |
| `rooms.js` | The rooms behind the table, one for each step of the climb, and what the glass reflects. Only the one you're in is kept |
| `table.js` | The table itself: one long sheet of lit glass, its long side facing you. `SHEET` is how bright it is in each room. Its size is `TABLE` in `room.js` |
| `sim/` | Pretend players. `node sim/crowd.js` for a full table, `sim/run.js` and `sim/more.js` for one on one; `sim/side.js` for whether side games change a career; `node sim/career.js` for whole careers and `node sim/career.js edges` for what each edge is worth (run it after changing rooms, tables, edges or money; new edges need a line in its `USES`); characters are in it too, as `dealer`, `priest` and `legend`; results in `docs/paper-test/results.md` |
| `art-styles/` | Older looks: "Under the lamp", which Lit glass replaced, and the ones not picked |
| `test/` | `test/browser.test.js` plays the real game in Chrome, through every way a night can end and back to the lobby. `test/title.test.js` presses every button on the title screen, and `test/settings.test.js` the settings page, exact bets and skipping. `test/resume-browser.test.js` closes the game at every kind of moment and opens it again (`test/resume.test.js` checks it's the same night). `test/seats.test.js` puts everybody in every seat and fails if two people touch. `test/arms.test.js` checks their arms and hands, resting and moving: run both after changing `GESTURES`, a seat or a body. They're the only tests that see `game.js`: run them after any change there, and use `openChrome` in `test/chrome.js` for a new one. `test/table-*.test.js` holds each table to the balance rules; a new table needs one. `node --test` runs everything, about half a minute |

To play it here: `python3 -m http.server` in this folder, then open the page. Hold the table with two fingers for a second to see how fast it is running. Seats go you, left, across, right, which is the order people act in. Seat 4 in `room.js` is the dealer (`HOUSE`), who only gives out cards.
