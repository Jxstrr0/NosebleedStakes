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

## Three more tables (22 December 2026)

200 nights each, played until someone's cleaned out (400 for the short fuses). Big blinds a night, and how often they clean the table out.

| Table | Waits for good cards | Outplays people, ignores faces | Also reads faces |
| --- | --- | --- | --- |
| The late shift | +9, 29% | +35, 56% | +35, 56% |
| The short fuses | +2, 26% | +24, 46% | +45, 62% |
| The waiting room | −2, 14% | +39, 51% | +51, 62% |

Each asks for something different. At the late shift faces are worth nothing, because Dot and company hardly bluff and
hardly fold: you win by betting good hands. At the short fuses the face is worth the most, because so many big bets are
empty. The first try at the short fuses failed: they called so much that waiting for a hand beat outplaying them, so now
they bet wilder and let go more.

## What the new edges are worth (23 December 2026)

`node sim/career.js edges 600`: big blinds a night for a good player who also reads faces, 600 nights each, give or take about 4.
The spare ace is from 1,200 nights each, give or take about 3.

| Edge | Staff game | Main floor | High-limit |
| --- | --- | --- | --- |
| None | +20 | +21 | +31 |
| Show them one (only good hands) | +18 | +19 | +30 |
| Money in your shoe | +20 | +22 | +31 |
| Trip the breaker | +25, caught 2% | +25, caught 3% | +31, caught 2% |
| Ace from the dustpan | +20, caught 11% | +22, caught 9% | +27, caught 6% (none: +28) |

None of them is a shortcut, and none is a trap. Every gap is within the noise, so the breaker is the only one that even
hints at being worth money. The pretend players don't change how they play after showing a hand, so this can't say what
Show them one is worth to a person who does.

**The spare ace got changed because of this.** At first the cameras could catch the swap, and you were caught whenever two
aces were shown, even in a hand you lost. It cost about 3 big blinds a night. Now no camera sees it, and the real ace only
matters if you win the showdown.

## Side games in a career (22 December 2026)

`node sim/side.js`: 240 real nights at each table, then 4,000 careers a line. Three hands after every night of poker
in a room that has a side game: blackjack on the main floor, baccarat in the high-limit room. "The most" is a fifth of
the room's buy-in, and blackjack is always played well.

| Good poker player who... | High-limit room by | Nosebleeds by | Gets there in 150 nights |
| --- | --- | --- | --- |
| never gambles | night 37 | night 48 | 97% |
| bets the most, on the banker | night 39 | night 51 | 97% |
| bets the most, on a tie | night 39 | night 57 | 94% |
| bets the least, on the player | night 37 | night 48 | 97% |

Gambling never speeds a career up, and betting big on ties slows it down. Someone who only waits for good cards
almost never gets to the nosebleeds, and gambling doesn't change that (0.1% every way).

The house keeps 1.06% of a bet on the banker, 1.24% on the player and 14.36% on a tie, worked out from every possible
hand. At blackjack it keeps 0.49% from someone who plays well (4 million hands, give or take 0.11).
`node sim/blackjack.js` runs that one.

## Starting characters (22 December 2026)

`node sim/career.js 40 80 "good,dealer,priest,legend,patient legend"`: 40 careers each, up to 80
nights, the same good player as each character. With 40 careers, a gap under about 15 points means little.

| | High-limit room by | Nosebleeds by | Gets there in 80 nights | A night: staff / floor / limit |
| --- | --- | --- | --- | --- |
| Cleaner | night 22 | night 31 | 98% | +19 / +25 / +32 |
| Dealer | night 26 | night 36 | 90% | +15 / +21 / +28 |
| Priest | night 24 | night 36 | 100% | +19 / +24 / +29 |
| Legend | night 16 | night 45 | 78% | +11 / +13 / +19 |
| Legend, only waits for cards | night 15 | 80+ | 5% | +3 / +7 / −4 |

The legend gets a fast start and a hard finish, caught about five times in a career. Money doesn't replace playing well:
waiting for cards still gets nowhere. The dealer and the priest come out close to the cleaner.

## Whole careers (22 December 2026, `node sim/career.js`)

60 careers of up to 100 nights for each pretend player. The middle career's night for opening each room, and how many ever got to the top:

| Player | Main floor | High-limit | Nosebleeds | Reached the nosebleeds |
| --- | --- | --- | --- | --- |
| Good, reads faces | 7 | 19 | 27 | 100% |
| Good, looks twice a night at marked cards | 6 | 16 | 23 | 100% |
| Average | 11 | 27 | 47 | 88% |
| Beginner who never improves | 18 | 69 | not in 100 | 5% |
| Only waits for good cards | 16 | 90 | not in 100 | 8% |
| All in every hand | 18 | 88 | not in 100 | 37% |

Up to 80 nights, before the final tables went in: good without faces 36 (97%), leaving after one lucky hand 70 (60%), only
ever playing the staff game 23% got there, cheating up to six times a night 10%.

**The spread.** The luckiest tenth of good players reach the top by night 16, the unluckiest tenth by night 53. For average
players it's 19, and past 100. The longest run without a new high is 8 nights for the middle good player, 31 for the middle average one
(that includes trying to beat the final table).

**What changed to get here**

| | Before | After |
| --- | --- | --- |
| High-limit and nosebleeds open at | $4,000 and $12,000 | $3,000 and $8,000 |
| A shift gets you back to | $200 | $400, two tries at the staff game |
| The regulars | gave a lot of respect to bets | call more, so the staff game is gentler |
| The loud table | bluffed so much that waiting nearly kept up | bluffs less, still the most |
| Marked before opening | high or low | the ranks, never the suits |
| Caught on the 1st to 5th crooked move | 4, 10, 20, 35, 50% | 1, 2, 6, 15, 40% |
| Watch again | once a night | three times a night |

Before, cheating twice a night made a good player slower (night 66 against 38), because knowing high from low was worth almost nothing.
One look at the ranks is worth about two big blinds, measured by playing the same hands with and without it.

**Not solved:** someone who shoves every hand opens the main floor as fast as a beginner who plays properly. It stops working
higher up, and an average player leaves both behind.

## The Prairie boys (Lorne, Tanner, Terry)

1,500 nights each, big blinds a night, give or take 2.5: waiting for cards -0.5, outplaying them +20.4, reading faces too +31.5.

Whole careers with this table added to the staff game (60 careers, 40 nights): a good player opens the main floor on night 6 instead of 7
and the nosebleeds on night 22 instead of 28, most of which is within the noise. Someone who only waits for cards gets there later than before.

## Rivalries

All ten people as the rival at all seven tables, 300 nights each (Marcel and Odette 600, after a change): outplaying people beat waiting
for cards by at least 6 big blinds a night everywhere. The closest were the loud table with Odette (+1.7 waiting, +8.1 outplaying) and
the regulars with Odette and Marcel. Marcel angry all night and Odette all in before the flop both made waiting too good, so neither does that.

Whole careers (60 each, 40 nights) move at the same speed as before: a good player still opens the nosebleeds around night 22.

## Nightly goals (23 December 2026)

A small goal each night in every room but the last, paying $20, $60 and $80. `node sim/career.js 120 80 ...`, 120 careers each, before and
after. The pretend players don't try for the goals, so "done" is how often good or bad poker gets there by itself.

| Player | Nosebleeds, middle career | Gets there in 80 nights | Longest run without a new high | Goal done, staff / floor / limit |
| --- | --- | --- | --- | --- |
| Good, reads faces | 23 to 23 | 99% to 100% | 8 to 6 nights | 42 / 50 / 58% |
| Average | 45 to 38 | 84% to 91% | 24 to 20 | 39 / 49 / 53% |
| Beginner who never improves | not in 80 | 7% to 11% | 45 to 40 | 36 / 44 / 25% |
| Only waits for good cards | not in 80 | 8% to 11% | 38 to 37 | 27 / 37 / 13% |
| Good, gets up as soon as the goal is done | night 29 | 99% | 9 | 44 / 51 / 56% |

Getting up once the goal is done is slower than staying, so the goal is never the best plan by itself. At $160 in the high-limit room, an
average player reached the top by night 35 (94%), so it pays $80. One idea was dropped, "beat two people at once": bad players did it
more often than good ones.

## The daily table (23 December 2026)

12 hands, 400 days of each of the seven tables, everyone playing the same cards (`node sim/daily.js`). A good player who learns the
faces leaves with more than someone waiting for cards on 54 to 67% of days, more than a loose player on 54 to 72%, and more than
someone shoving every hand on 62 to 67%. On average the good player is up $14 to $42, waiting is between $8 down and $12 up, and
shoving loses at every table and goes broke on 19 to 46% of days. So playing well wins most days, and luck still gets its say.

## Special nights (23 December 2026)

`node sim/nights.js 300`: big blinds a night, 300 nights each, give or take 5.7. The middle of the seven ordinary tables, with the lowest and highest.

| Night | Waiting for cards | Outplaying people | Reading faces too | All in every hand |
| --- | --- | --- | --- | --- |
| Ordinary | -3.2 (-8.6 to +1.7) | +18.7 (+12.8 to +26.5) | +24.3 (+13.2 to +31.7) | -8.4 |
| The police are coming | +0.2 (-7.0 to +3.7) | +9.3 (+4.8 to +14.0) | +14.6 (+11.3 to +19.7) | -5.4 |
| Tournament | -3.8 (-11.8 to +9.5) | +17.7 (+5.0 to +31.9) | +26.3 (+8.0 to +39.9) | -16.4 |
| Blackout | +3.2 (-7.5 to +4.0) | +19.0 (+7.5 to +30.8) | +26.3 (+12.3 to +31.9) | -7.1 |
| A high roller's in town | -0.4 (-13.2 to +0.5) | +10.3 (+4.8 to +18.4) | +24.6 (+16.7 to +28.9) | -1.7 |

A raid lasts about 17 hands instead of 34, so hand for hand it pays about the same or better. With the usual ante it paid only half as much and
nobody would have picked it. In a tournament, someone who outplays people comes first 29 to 51% of the time.

The blackout numbers are rougher: 200 nights each at four tables and 100 at the other three. The pretend players point the light at random, so someone who
picks well should do better. The high roller is only at the four tables upstairs of the staff game. With the usual ante doubled, waiting for cards beat outplaying people
at the loud table, so the ante is four times the usual and Cal folds a little more. It's the wildest of the four: most people go broke or clean the table out within 20 hands.

Whole careers are somewhat slower with all four nights in. `node sim/career.js 40 60 good`, with special nights off and then on: the nosebleeds at night 23,
then 30, and an ending at night 34, then 43. With 40 careers the spread is wide, so take the direction from this and not the exact size. The pretend player sits
down to every special night it comes across, and there's no goal money on those. To speed careers up, lower `chance` in `RARE` (`nights.js`).

## Mixed tables, 23 December 2026

`node sim/mixes.js 300`: all 75 groups that could turn up, 300 nights each (give or take 5.7). Outplaying people beat waiting for cards everywhere.
Seven groups were close, so they were played again for 1,500 nights (give or take 2.5). Big blinds a night:

| Group | Waiting | Outplaying | Reading faces |
| --- | --- | --- | --- |
| late: dominic, lorne | +12.5 | +23.8 | +21.6 |
| loud: odette, marcel | +0.5 | +11.3 | +16.3 |
| loud: terry, odette | +2.1 | +10.3 | +19.0 |
| regulars: dominic, marcel | -3.3 | +11.2 | +14.5 |
| loud: ambrose, odette | +4.9 | +10.6 | +19.2 |
| loud: ambrose, marcel | -0.5 | +9.2 | +17.3 |
| loud: terry, marcel | -2.3 | +6.3 | +17.7 |

Tanner made waiting pay too well with Dot (+14 to +20) and on the main floor (+7 to +10), so he doesn't sit there. Whole careers (60 of 40 nights)
seem to go at about the same speed: a good player opened the nosebleeds around night 26 (22 to 24 before), an average one around night 37 (33 to 38
before), and with 60 careers the middle can move that much by luck.

## Six new people, 23 December 2026

All 108 groups with at least one of the six in them, 300 nights each (give or take 5.7): outplaying people beat waiting for cards in every one.
The closest and one odd one again, for 1,500 nights (give or take 2.5). Big blinds a night:

| Group | Waiting | Outplaying | Reading faces |
| --- | --- | --- | --- |
| late: marivic, elaine | +1.1 | +16.8 | +11.8 |
| loud: marcel, harpreet | -2.0 | +7.8 | +16.1 |
| loud: marcel, marek | -2.2 | +6.0 | +12.2 |
| loud: odette, marek | -0.6 | +8.6 | +16.9 |

The pretend players don't know that Harpreet's bet size means something, or that Elaine goes by the price. A person who works that out does better than this.

As rivals, at all seven tables (300 nights each), outplaying them beats waiting everywhere. The closest is Ioana at the loud table: +8.1 against +2.8
over 1,500 nights, about where Odette is. Careers (60 of 40 nights) move at the same speed as before for an average player: the nosebleeds around night 32.

## Tells come second, 23 December 2026

After `docs/tells.md`: small signs that are true half the time, and bluffs that sometimes change the size or pace of a bet. The pretend players now use
the game's own odds, and "good" catches half the small signs instead of 80%. `node sim/career.js 40 60 "good,good no faces,average"`, middle career:

| Player | High-limit | Nosebleeds | Reached the nosebleeds | An ending |
| --- | --- | --- | --- | --- |
| Good | night 21 | night 30 | 88% | night 39 |
| Good, never looks at a face | night 26 | night 38 | 80% | night 48 |
| Average | night 26 | night 42 | 73% | not in 60 nights |

A good player goes at the same speed as before (night 30). An average one seems slower (about night 32 to 38 before), though 40 careers can move that much
by luck. How often a real person catches a small sign is a guess, so someone who never does is the one to watch: they still get there.

At every table, outplaying people without reading a face or the size of a bet clearly beats waiting for cards. The late shift got closest (over 1,000 nights
+19 against +8, where it had been +22 against +4), so people there now play a few more hands: +23 against +8 over 900 nights.

Mixed groups, all 170 for 100 nights each: 20 came out close. Eight of those were run again for 800, and outplaying people beats waiting in all eight, by 5
(loud: ambrose, marcel) to 13. The other 12 haven't been run again.
Rivals, the same way: the loud table is the close one, +16 against +11 with Dot, +9 against +6 with Marcel. With Marivic there was nothing in it (+5 against
+4.5 over 1,400 nights), so she bets the first try with nothing less often when she wants revenge: +6 against +3, and +13 for someone who reads bets and faces.
