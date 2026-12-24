# Straight poker (branch only, 24 December 2026)

Kelbo, 24 December 2026: "just go kinda straight up poker with the tables as the story", "true poker play non gimmicky". Tells can be very minor,
and cheating could become its own mechanic. The shape of the career isn't picked yet. This is the part every version needs: the poker.
**The live game doesn't use any of it yet.** A table only plays this way with `deep: true` on it.

## The poker

- Ordinary no-limit hold'em: blinds of 1 and 2, no ante, everyone on 200 chips (100 big blinds), and no cap on a hand.
- `nolimit.js` is how the people think with deep stacks. They use their position, narrow down what the others could have from their bets,
  weigh the price, and want better cards as more chips go in. Bet every hand and they stop believing you.
- They still get `viewFor()` and nothing else. A test swaps everyone else's cards and checks the decision doesn't change.
- Who they are carries over (`STYLE`): Dot calls, Dominic bluffs, Renata waits, Lorne only bets the river, Marivic fires once.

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
- Not measured: whole nights where stacks grow and shrink, people buying back in, and whether it's fun.

## What sits between hands today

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
