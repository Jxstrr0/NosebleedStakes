# People, tables and edges

What's in the game past the first four people. Details are Claude's suggestions, so change them freely.

## People

| Who | How they play | How you beat them |
| --- | --- | --- |
| **Dot**, the coat check | Calls nearly everything, hardly ever bluffs | Never bluff her. Bet your good hands |
| **Marcel**, the cook | Careful, until he loses a pot of five big blinds or more. Then he plays anything for three hands | Win one from him, then wait for a hand |
| **Odette**, all or nothing | After the flop she bets everything or doesn't bet | Fold the small stuff, and call when you have a hand, or have seen how long her bluffs take |
| **Mr. Penny**, the patient one | Backwards: checks his great hands, makes small bets with nothing | Don't bet just because he checked. Call his little bets |
| **Lorne**, the grain farmer | Never bets before the last card, even with a great hand. When he bets that one, he has it | Do the betting yourself, and let go when he finally bets |
| **Tanner**, off the rigs | Quiet if you check. Bet, and he'd sooner raise with nothing than fold | Check your weak hands. Bet your good ones and let him raise |

Six more joined on 23 December 2026 (Kelbo: "keep diversity but some chill euro ballers", "true representation", and "oligarchs with dirty money do exist").

| Who | Where from, and why they're here | How they play | How you beat them |
| --- | --- | --- | --- |
| **Konstantin**, the grain man | Omsk, Russia. A fortune from 1990s privatization, and he changes the subject when asked how | Calls you with nothing, then takes the pot when you check | Bet again, or check a good hand and let him |
| **Marek**, the window maker | Nowy Sącz, Poland. Visiting his daughter at university | Bets with anything once everyone has checked | Check a good hand and wait for him |
| **Ioana**, sold her company | Cluj, Romania. Software. Visiting her sister | Plays nearly every hand and raises first, then gives up if she misses | See the flop, then bet |
| **Marivic**, the night nurse | Iloilo City, the Philippines. Here for ten years | Bluffs the flop and doesn't keep it up on the turn. Checked to, she may try again on the river | Call the flop. Believe a bet on the turn, but not always one on the river after she's checked |
| **Harpreet**, the bridge engineer | Ludhiana, India. Came to study and stayed | The better his hand, the bigger his bet | Call the small ones |
| **Elaine**, the math teacher | Cree, from Prince Albert | Calls small bets, folds to big ones, whoever makes them | Bet small with a good hand, big with nothing |

They're drawn in `newcomers-drawn.js`. Anyone new gets a real home town, an ordinary reason to be there and clothes they'd really wear. Konstantin is
made up, not a real person, and he's the only one with money nobody explains.

A new person needs a new way of playing, tested in `test/players.test.js`. A new look on its own isn't enough.

## Tables

The staff game has three tables and the next two rooms have two. They take turns. The lobby says who's sitting tonight.

**Who sits together changes every night** (Kelbo, 23 December 2026). Each room has its own crowd (`people` in `ROOMS`). A table belongs to
someone, who's always there (`stays` in `TABLES`), and the other chairs go to anyone else from that room. So beating a table still means
beating Dot's late shift or Renata's quiet room, with the same trophy and the same edge, whoever sat in that night. A rival takes a guest's chair,
never the owner's. The very first night, the final tables and the daily table always have the same people.

| Table | Always there |
| --- | --- |
| The regulars | Terry |
| The Prairie boys | Lorne and Tanner |
| The late shift | Dot |
| The loud table | Dominic |
| The short fuses | Marcel |
| The quiet room | Renata |
| The waiting room | Mr. Penny |

`node sim/mixes.js` plays every group that can turn up and marks any that isn't fair.

| Room | First | Second |
| --- | --- | --- |
| The staff game | The regulars | **The late shift:** they pay to see your cards, so don't bluff |
| The main floor | The loud table | **The short fuses:** big bets, short tempers, a lot of it empty |
| The high-limit room | The quiet room | **The waiting room:** a check can be a trap |

Kelbo asked for a couple of white guys and people who feel local, so the staff game also has **The Prairie boys**: Lorne, Tanner
and one guest. It comes up second. They're drawn in `locals-drawn.js`: no real teams, brands or people.

## Rivalries

Clean someone out yourself and they take it personally (Kelbo said yes to this on 23 December 2026). One rival at a time. They're at your
next table, in a guest's chair if they don't already sit there, with $200 in chips instead of $140, and they play you their own way whenever
you're in the hand. You're told how before the first card. What you do in the open sinks in twice as fast with them. They never see hidden cards.

| Rival | What changes |
| --- | --- |
| Dominic | Even bigger bets, and he shows more bluffs |
| Renata | Starts bluffing |
| Terry | Copies you with more nerve |
| Ambrose | Fakes more than half his looks |
| Dot | Starts bluffing, still can't fold |
| Marcel | Bluffs three times as often, before he even loses his temper |
| Odette | Bets small, with a hand or without |
| Mr. Penny | Plays it straight: bets are real, checks are not |
| Lorne | Doesn't wait for the last card |
| Tanner | Raises you far more often once it's down to the two of you, and his own bets are bigger |
| Konstantin | Heads up, calls almost anything. Check after that and he may bet big |
| Marek | Doesn't wait for everyone to check |
| Ioana | Keeps betting after the flop |
| Marivic | Bets again on the next card |
| Harpreet | Every bet is about the same size |
| Elaine | Turned around: calls big, folds small |

- **Clean them out again:** it's settled, and you learn one more true look of theirs for good.
- **They clean you out:** you're even.
- **Neither:** they skip a night, then try again.

After it ends, nobody else starts one for three nights. Never at a final table. Saved as `rival`, `rested` and `settled`.

## Edges

Beat a table for the first time and pick one of a pair. After four pairs you're offered the ones you passed up.

| Clean | Crooked |
| --- | --- |
| Watch again | Marked before opening |
| **Show them one:** they all let go, so you turn your cards over. A good hand makes them believe your next bet. A bluff makes them call | **Trip the breaker:** once a night the lights go out, the hand is off and everyone takes their chips back |
| Years of watching (Kelbo's "out of the trash") | Blind spot |
| **Money in your shoe:** go broke and buy straight back in, once a night | **Ace from the dustpan:** once a night, swap a spare ace of spades for your lower card. No camera sees it, but win a showdown with it while the real one is showing and you're caught |

Reading the backs and tripping the breaker share one count, and each makes the next one that night riskier. The spare ace never changes the deck:
the real ace of spades can still turn up, and folding is how you get out of it.
