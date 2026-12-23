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
