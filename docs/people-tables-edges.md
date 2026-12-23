# People, tables and edges

What's in the game past the first four people. Details are Claude's suggestions, so change them freely.

## People

| Who | How they play | How you beat them |
| --- | --- | --- |
| **Dot**, the coat check | Calls nearly everything, hardly ever bluffs | Never bluff her. Bet your good hands |
| **Marcel**, the cook | Careful, until he loses a pot of five big blinds or more. Then he plays anything for three hands | Win one from him, then wait for a hand |
| **Odette**, all or nothing | After the flop she bets everything or doesn't bet | Fold the small stuff, and call when her face says she has nothing |
| **Mr. Penny**, the patient one | Backwards: checks his great hands, makes small bets with nothing | Don't bet just because he checked. Call his little bets |

A new person needs a new way of playing, tested in `test/players.test.js`. A new look on its own isn't enough.

## Tables

Each room has two tables that take turns. The lobby says who's sitting tonight.

| Room | First | Second |
| --- | --- | --- |
| The staff game | The regulars | **The late shift:** they pay to see your cards, so don't bluff |
| The main floor | The loud table | **The short fuses:** big bets, short tempers, a lot of it empty |
| The high-limit room | The quiet room | **The waiting room:** a check can be a trap |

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
