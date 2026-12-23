# Nosebleeds: design update 2, the career

From Kelbo, 22 December 2026 (evening, Saskatchewan time), after playing the one-on-one table. This wins over
`handoff.md` and `design-update-1.md` where they differ.

## Decided

- **Poker first, people second.** One on one felt too cagey and boxed in. You sit at a full table with three others and
  outplay them. Tells matter, but as an extra nudge, like real poker. How that works: `tells.md`.
- **The tables are the bosses.** Each has its own way of playing and its own way to be beaten.
- **A career, not a roguelike.** One table a night, about ten minutes. Your bankroll carries over. Earnings open bigger
  rooms, from the staff game to the nosebleeds. Beating a table for the first time earns an edge. Going broke drops you
  down a room and never wipes the career. Tells are shuffled for each new career.
- **No story per character.** People keep their playing styles and tells.
- **Clean or crooked edges stay.** For example: *Watch again* (clean) or *Marked before opening* (crooked).
- **No plain trial version of the full table.** Build the real one.

| Question | Kelbo's answer |
| --- | --- |
| What happens when you're caught cheating? | You lose what's on that table. A second time in the same room, you're banned from it for a while. |
| How do opponents read you? | Your betting, remembered from night to night. Not how long you take. |
| When does a night end? | When you clean out the table, go broke or cash out. You can cash out any time. |
| How does a career end? | Your reputation picks the ending: clean, crooked or in between. You can keep playing after. |
| How do we teach someone new? | The first night is the lesson: a gentle staff game after closing, one thing at a time, and you can skip it. |
| Which sounds go in first? | Cards, chips, room noise and late-night lounge music. No voices for now. The music can be made with ElevenLabs: quote the credits and wait for a yes. |
| Which side games go in, and where? | Blackjack on the main floor and baccarat in the high-limit room. No roulette. The staff game is poker only. |

Reputation is counted and saved from the first night. The endings and final tables come after the fun check.
The art style is being compared in a separate thread.

## Placeholders (Claude's numbers, change freely)

Rooms, buy-ins, what opens when, the chance of being caught, and how long a ban lasts are at the top of `career.js`.
How each table plays is at the top of `crowd.js`.

## Starting characters

Kelbo picked all three, met at their own moment (22 December 2026). They stay unlocked on that phone. The details and
numbers are Claude's and sit in `starters.js`.

| Who | How they play | When you meet them |
| --- | --- | --- |
| Night cleaner | As the game was built | The default |
| Retired dealer | Reads the backs of one hand a night, free and unseen. Any other cheating starts with security watching, and the first catch in a room is a ban | You beat your first table |
| Priest | Small signs are plainer and more often true. Only offered clean edges | You go broke for the first time |
| Banned legend | $2,000 and marked cards. Faces give less away, nobody believes your bets, and one catch keeps you out of that room for six nights | You've had $4,000, which opens the high-limit room |
