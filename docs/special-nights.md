# Special nights

Kelbo said yes to special nights on 23 December 2026. The details and numbers are Claude's, so change them freely. They're
in `nights.js`.

Now and then one room plays by its own rules for a night. The lobby says so in red under the room, the card before the first hand
explains it, and there's always an ordinary room or a shift instead.

- **How often:** none in the first four nights, then about one night in seven. At least three ordinary nights come after each one.
  The kinds you've seen least come first. It lands in one of the two best rooms you can sit in, never at a final table.
- **Goals and rivals:** there's no small goal on a special night, and a rival waits for an ordinary one.
- **Beating the table counts,** for the trophy, the edge and everything else.
- **Computer players know no more than you do.** Nobody at the table knows when the police will come.

| Night | What changes | What it does to your poker |
| --- | --- | --- |
| **The police are coming** | They take all the money on the table when they walk in. First a siren, later blue lights, then one safe hand, then a gamble. The ante is three times the usual and everyone's in a hurry. Get caught there after a crooked move and you're banned too | Every pot is worth fighting for, and you have to decide when to go |
| **Tournament** | Everyone brings the same chips. The blinds go up every six hands. First takes 70% of what the four of you paid, second takes 30%, and the rest get nothing | Waiting for cards costs more and more, and you can't take a lead home |
| **Blackout** | The power's out and you have a flashlight. Only the person it's on shows a look, and up close the look is more often a true one (75%, usually 50%). You can see everyone's bets. You can move it once a hand, by tapping a face. Everyone bluffs more. The first three crooked moves go unseen, and tripping the breaker is no use | You choose who to read. Is it the one who bets the most, or the one you know best? |
| **A high roller's in town** | Cal from Calgary takes the last chair with 300 chips. Blinds and the limit are doubled, and the ante is four times the usual. Only on the main floor and in the high-limit room | Bigger swings in fewer hands, and someone who'll pay to see your good ones |

Get up early from a tournament, or have the game close on you, and you take what's in front of you, up to what you paid. Once there are two of you
left, second prize is yours.

In a blackout the room goes nearly black, but the table, the cards and the words stay as easy to read as ever, and you can still see everyone at the table. If
tapping a face is awkward, each page of your notes has a "Shine your light here" button. When the person in your light goes home, it moves to somebody else.

Cal (`cal` in `players.js`) isn't at any ordinary table and never comes back for revenge, so he has no entry in `rivals.js`. He has no recorded voice yet, so he's quiet.

**With a harder career** (`twists.js`), the twist goes on the table first and the special night on top. A raid or a tournament runs past the last bus.

**For other pieces:** a night's rules are a changed copy of the table, so `Crowd` never asks why. `career.book('raid')` makes sure the
next special night is that one, and it waits until you've sat down to it.
