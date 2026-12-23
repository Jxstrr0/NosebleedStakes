# What the paper test says

23 December 2026. Pretend players, no drawing. `node sim/run.js` makes the first table and
`node sim/more.js` the rest. Run them again after changing `players.js`.

Share of 30-hand matches that turned 60 big blinds into 80 or more (1,200 each, give or take 3 points):

| Against | Best "good cards" player | Knows habits, no face | Reads faces | Learns faces as it goes |
| --- | --- | --- | --- | --- |
| Dominic | 44% | 43% | 68% | 65% |
| Renata | 26% | 39% | 55% | 52% |
| Terry | 35% | 37% | 69% | 59% |
| Ambrose | 34% | 38% | 70% | 50% |

- "Good cards" is the best of four versions, from loose to patient, so it's a tough comparison.
- "Knows habits" has the same brain as the face reader and is told how often each person really
  bluffs. The gap between those two is what the face alone is worth.
- A reader who falls for Ambrose's fakes gets 48% against him.
- Going all in every hand: 28 to 33%.

Finishing a ten-hand match ahead (500 each, give or take 4 points): good cards 41 to 52%, reads faces
67 to 71%, learns as it goes 57 to 63%. Short matches leave little time to learn, so the
player gets one true tip about each person.

A whole night (three matches of ten, then 80 big blinds to sit with Ambrose for fifteen): good cards
win 18%, reads faces 48%, learns as it goes 29%.

**How the bluffer got fixed.** In the first script he bluffed so often that waiting for a hand was
enough. Now his bets are bigger and about 43% are bluffs, close to the point where calling and
folding come out about even. Only the face tells them apart.

**What this can't say:** whether it's fun, or how well a real person reads a face.

## The full table (23 December 2026, after design update 2)

You and three others. `node sim/crowd.js 200 regulars "  patient,habits,reads faces" "to the end"` plays until someone's
cleaned out. 200 nights each, give or take about 10 big blinds a night and 7 points.

| Table | Waits for good cards | Outplays people, ignores faces | Also reads faces |
| --- | --- | --- | --- |
| The regulars | −23 a night, cleans them out 7% | +23, 47% | +28, 50% |
| The loud table | +4, 26% | +20, 46% | +30, 53% |
| The quiet room | −31, 3% | +39, 52% | +51, 64% |

Reading faces came out ahead at all three, but at any one table the gap is close to the noise.

**Leaving after one lucky hand** (1,000 nights each at the regulars, before the others' stacks were made smaller): someone
who outplays people made about 10 big blinds a night by staying up to 40 hands, 4 by leaving once ten up, 1 by leaving after any win, and 1
by leaving before the blinds reached them. Someone who only waits for cards loses either way.

## Side games in a career (22 December 2026)

`node sim/side.js`: 240 real nights at each table, then 4,000 careers a line. Baccarat after every night of poker,
three hands at the limit (a fifth of the room's buy-in).

| Good poker player who... | High-limit room by | Nosebleeds by | Gets there in 150 nights |
| --- | --- | --- | --- |
| never gambles | night 37 | night 48 | 97% |
| bets the most on the banker | night 39 | night 51 | 97% |
| bets the most on a tie | night 53 | night 72 | 86% |
| bets the least on the player | night 37 | night 48 | 97% |

Gambling never speeds a career up, and betting big on ties slows it down a lot. Someone who only waits for good
cards almost never gets to the nosebleeds, and gambling doesn't change that (0.1% or less every way).

## Starting characters

`node sim/starters.js 1000`, big blinds a night, give or take 3 (the legend: 1,500 nights). The same pretend player sits down as each.

| | Regulars: cards / habits / faces | Loud table | Quiet room |
| --- | --- | --- | --- |
| Cleaner | -9 / 11 / 16 | 2 / 10 / 12 | -13 / 25 / 32 |
| Dealer | -9 / 11 / 16 | 2 / 10 / 16 | -13 / 27 / 32 |
| Priest | -9 / 13 / 19 | 4 / 13 / 16 | -12 / 28 / 35 |
| Legend | -8 / 5 / 6 | 2 / 2 / 10 | -16 / 19 / 21 |

Reading people beats waiting for cards as all four. The legend wins less a night and goes broke more, which is what the
$2,000 start is for. The dealer's one read is worth little to a pretend player, who doesn't pick the hand well.
