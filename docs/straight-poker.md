# Straight poker: the climb (24 December 2026)

Kelbo, 24 December 2026: "just go kinda straight up poker with the tables as the story", "true poker play non gimmicky". Tells very minor.
Then, by card, Kelbo picked **The climb**: pure cash games, each room with higher stakes, better players and its own feel. Your bankroll and
who you've beaten are the story. This is how the live game plays now, and it comes before the older docs.

## The career (`climb.js`)

| Room | Blinds | Sit down with | Opens at |
| --- | --- | --- | --- |
| The staff game | $1/$2 | $200 | always |
| The main floor | $3/$6 | $600 | $800 |
| The high-limit room | $8/$16 | $1,600 | $1,800 |
| The nosebleeds | $25/$50 | $5,000 | $5,000 |

- People go home once they're down to a quarter of what they brought. If you won that pot, you've beaten them, and they're on your list for good.
- Beat the person whose table it is and you've beaten the table. Ambrose gets up after losing a third, and beating him is the ending.
  Only if you send him home yourself: if somebody else does and you clear the rest, it's an ordinary good night and he's there next time (Kelbo, 26 December 2026).
- Off, not deleted: scenes, goals, edges and cheating, reputation, bans, special nights. `?extras` brings them back with the old betting.
- Still on: rivalries, the regulars remembering you, side games, the daily table, harder careers, all four starting characters.
- The dealer starts out knowing how everyone bluffs, and the legend starts with money, instead of cheating. Empty pockets starts you with $200.
- The daily table keeps the old rules to 24 December 2026 and is a plain cash game from the 25th, because a live day can't change.
- Old careers keep their money, rooms, edges (unused) and beaten tables. A night saved halfway is finished under the rules it began with.
- Everything on that list except the climb itself is Claude's choice, not Kelbo's.

## How long it takes

`node sim/climb.js`: pretend careers, about 55 hands a night, up to 60 nights. The night half of them had got there, and how many ever did.
The first three are 60 careers each and the rest are 20, so those are rough.

| Player | Main floor | High-limit | Nosebleeds | Ending |
| --- | --- | --- | --- | --- |
| Plays the people, careful with money | 6 | 20 | 47 (63%) | 20% did |
| Plays the people, moves up at once | 6 | 16 | 31 (72%) | 47% did |
| Waits for cards | 16 | 50% did | 2% did | none |
| The dealer | 7 | 30 | 53 (55%) | 5% did |
| The legend (starts higher up) | - | - | 14 (85%) | 40% did |
| Shoves everything | 8 | 58 (55%) | none | none |
| Shoves good cards | 58 (55%) | 10% did | none | none |

- Playing well wins about 35 big blinds a night at the staff game, 18 on the main floor, 14 in high-limit and 7 (give or take 12) at the top.
- This is slower than the old career, which ended around night 34 to 43. `LEVEL` and the opening amounts are the knobs.
- Shoving loses money everywhere. It only gets anywhere because the night crew's shifts keep handing you a fresh start.

## Topping up

Between hands you can go back to a full 200 chips out of your bankroll, by tap or by itself (settings page). It counts as paid in, so a
night's profit stays true. Going broke still ends the night. By itself it only happens when your bankroll covers all of it. The daily table has none.

`TOPUP=1 node sim/climb.js 20 60 good,waits` tops up after every hand. Only 20 careers a player, so these are rough:

| Player | High-limit, half by night | Nosebleeds | Ending | Broke at the staff game |
| --- | --- | --- | --- | --- |
| Plays the people | 30 | 55% did | 5% did | 15% of nights |
| Plays the people, tops up | 20 | 75% did | 30% did | 7% |
| Waits for cards | 52 | none | none | 5% |
| Waits for cards, tops up | 39 | 5% did | none | 3% |

Playing well gains the most from it, so it doesn't make waiting a better plan.

## The poker (`nolimit.js`)

- Ordinary no-limit hold'em: blinds of 1 and 2, no ante, everyone on 200 chips (100 big blinds), and no cap on a hand.
- `nolimit.js` is how the people think with deep stacks. They use their position, narrow down what the others could have from their bets,
  weigh the price, and want better cards as more chips go in. Bet every hand and they stop believing you.
- They still get `viewFor()` and nothing else. A test swaps everyone else's cards and checks the decision doesn't change.
- Who they are carries over (`STYLE`): Dot calls, Dominic bluffs, Renata waits, Lorne only bets the river, Marivic bluffs the flop, doesn't keep it up on the turn, and may
  try again on the river if you check.

## Does playing well pay?

`node sim/deep.js` starts every hand with 100 big blinds each. Big blinds won per 100 hands, by a pretend player in your seat.
The first three tables are 24,000 hands a line and the rest 14,000, so each number could be off by the amount in brackets.

| Table | Plays the people | Waits for cards | Shoves every hand | Shoves good cards |
| --- | --- | --- | --- | --- |
| The regulars | +8 (13) | -8 (7) | about -1,000 | -36 (18), early version |
| The loud table | +10 (16) | -16 (8) | about -1,000 | -22 (17), early version |
| The quiet room | +5 (9) | -7 (6) | not run | not run |
| The late shift | +22 (17) | -2 (11) | about -1,200 | -36 (16) |
| The short fuses | +33 (20) | -2 (10) | about -1,100 | -33 (13) |
| The waiting room | +15 (14) | -9 (8) | about -1,100 | -28 (13) |
| The Prairie boys | +24 (17) | -8 (10) | about -1,000 | -24 (14) |

- An average pot is 5 to 15 big blinds, and 1 to 4 in 100 go over 100 big blinds.
- With the old brains and deep stacks, waiting for cards won 29 to 41 at three of the four tables tried, as much as playing well at two of them.
- Not settled: at the regulars, the loud table and the quiet room the good player's edge over zero is smaller than the margin of error.
- That table is from before each room had its own level. Whether it's fun is for a person to say.

## What sat between hands before

Read from the code, not timed on a phone. In order, after a night: how it ended, rival news, picking an edge, a side game, a story scene,
meeting a new character, the lobby (which also shows the goal, the special night, reputation, edges, the daily table and the shelf), then the card
before the first hand (who's here, reputation, goal, rival, story turns, special rules).

| Switching off | What leans on it |
| --- | --- |
| Reputation | Picks the final table and the ending (`standing` in `career.js`, `finals.js`), the guard, staff lines. Without it, choose one final table |
| Edges and cheating | The prize for beating a table, bans, the camera, half of reputation, two starting characters' strengths |
| Story scenes | Reputation, tonight's moods (`turnsFor`), free reads, friend and foe lines at the endings, ten recorded lines |
| Goals | Pays 20 to 80 dollars a night, so careers slow down a little |
| Special nights | Stand alone. Their tests and Cal go quiet with them |
| Room prices | `ROOMS` was balanced for 20 big blinds a hand, so every price and opening amount needs testing again |

Old careers keep loading if the save fields stay and are only ignored. A night saved halfway still carries its own blinds and limit.
The daily table must keep the old rules until a new line in `WEEKS`, because a live day's deal can't change.
