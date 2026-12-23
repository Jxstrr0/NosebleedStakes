# Harder careers

Kelbo said yes to the idea on 23 December 2026: after an ending, start again with a twist. The four twists and the details are
Claude's suggestions, so change them freely. They're in `twists.js`.

| Twist | What's different | What it asks of you |
| --- | --- | --- |
| **Empty pockets** | No edges, ever, and nobody's small signs are in your notes to start with | Build your notes from nothing |
| **Everyone holds a grudge** | They all play you their revenge way (`rivals.js`). Clean someone out yourself and it's settled, one person a night | Forget what you know about them |
| **They've been practising** | Downstairs, half of all looks are fakes, always held too long | Trust the bets, or watch how long a look lasts |
| **The last bus** | Downstairs, the night ends after 15 hands, and everyone plays for double | Make things happen |

- **Nobody cheats.** No twist changes the cards or lets anyone see more. They only change how people play, how long you have, or what you start with.
- **All four characters can play every twist.** The legend starts Empty pockets without the marked cards.
- **The final tables keep their own ways of lying,** and wait for you, because what they say about themselves has to stay true. Grudges do follow you up, except Ambrose's.
- **What happens between nights comes first.** If somebody owes you a different night (`rounds.js`), they put their grudge aside for that one.
- **With Empty pockets you can hardly cheat,** so the crooked ending is all but out of reach.

## Your old career is safe

A harder career has a save of its own, and the ordinary one waits. Swap between them from Careers in the lobby. Starting a second
harder career replaces the first, after asking. Trophies and best hands go with you both ways, and each twist you take to an ending adds
something to the shelf. Trophies that came along don't count as beaten, so tables still give edges in the new career.

It unlocks for good on a phone once any ending has been reached, including one from before this existed (`endings` in the save).

| Saved under | What |
| --- | --- |
| `nosebleeds-career` | The career you're playing, ordinary or harder. `twist` and `kept` are new |
| `nosebleeds-career-waiting` | The other one |
| `nosebleeds-career-top` | That you've reached an ending, and which twists you've finished |

## The career test (23 December 2026)

`node sim/career.js 24 60 good,good+bus`: 24 careers each, up to 60 nights, the night cleaner. With so few, a gap under about 20 points means little.

| Good player | Nosebleeds by | Reaches an ending in 60 nights | Middle career's ending |
| --- | --- | --- | --- |
| Ordinary career | night 21 | 92% | night 38 |
| Everyone holds a grudge | night 24 | 92% | night 33 |
| Empty pockets | night 25 | 92% | night 43 |
| They've been practising | night 32 | 79% | night 50 |
| The last bus | night 34 | 67% | night 47 |

- **The other characters** (16 careers each) got a good player to an ending in 75% to 100% of careers in every twist.
- **Average players** reached an ending 38% of the time with Empty pockets and 44% with grudges.
- **No shortcut at the last bus.** Waiting for cards never reached the nosebleeds (0 of 16). Shoving every hand got there 31% of the time and won 13%, against 67% for playing well.
- **Grudges and Empty pockets are hardly harder for pretend players.** They don't go in with habits to unlearn, so what those two ask of a person can't be measured here.
- **The first last bus** was 15 hands at the usual stakes. It was slow, not hard: tables were beaten 1% of the time and only 33% reached an ending. Doubling the stakes fixed that.
