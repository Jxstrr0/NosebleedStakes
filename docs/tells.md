# Tells: poker first

Kelbo, 23 December 2026: "less about the direct tell and more about the pure poker, the tell is a secondary thing that can be noticed
through actions, bet sizing, weird blinks, but not as obvious." Kelbo then picked **small signs, bets say more** from three choices. This wins over
anything older that says to make looks big or to teach them first.

## The rule

1. **You read people in this order:** how they play, then the bet in front of you, then their face. Lessons, notes and hints follow it.
2. **Nothing ever points at a tell.** No pause, sound, light, zoom or words when one happens, and nothing about a face after the hand. What
   the game says after a hand is about the bet.
3. **One sign is never proof.** A test holds this. It takes a few hands with someone before a sign is worth money.
4. **Good poker has to be enough.** Someone who never looks at a face must clearly beat someone who waits for cards, and still get to the top.
   Faces add a little on top.
5. **The truth comes first.** `decide()` picks the move from their own cards and what's in the open. Only then do `manner()` and `showFace()` let a
   little of it out. Neither ever changes whether they bet.

## What there is to notice

| | What it is | How often |
| --- | --- | --- |
| How they play | Each person's habits (`PEOPLE`), in your notes from the start | Always true |
| The bet | Bluffing makes each person bet bigger, bet smaller, take a while, or not stop to think. One of the four, shuffled for each career | Half of their bluffs. Everyone also does each one about 12% of the time for no reason |
| The face | One of someone's five looks, small and over in about a second, as they act | Half the time it's the true one. The rest is mostly one of the five at random |

Odette and Harpreet already have their own rule for how big they bet, so theirs is always in the timing. Between turns everyone does the same small
things at random, and those mean nothing: only what someone does as they act counts, and only that goes in your notes.

## So it can't be missed, or given away, by a setting

- Timing is part of the game, so it's in your notes too. Skip and tapping to hurry never lose you anything.
- Less motion keeps the small signs and the fidgets both. If the fidgets went, whatever still moved would be the tell.
- Hand and body gestures are the same whatever the cards are.
- In a blackout you can't see faces, but you can always see bets.
- The daily table deals the same cards as before. People there bet this way from day 2 on, so day 1 stayed fair.

## Where it lives

`CLEAR`, `STRAY`, `LEANS` and `CHANCE` in `players.js` are how often. `sign` in `looks.js` is how each one moves, and `sign()` in `room.js` plays it.
`lookOdds()` and `betOdds()` tell the pretend players the real odds, and a test checks they match. How often a real person catches a small
sign is a guess (`eyes` in `sim/career.js`), which is why "good no faces" has to do well too.
