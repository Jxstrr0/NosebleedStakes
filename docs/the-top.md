# The top of the career

Kelbo's answers, 22 December 2026 (evening, Saskatchewan time).

## Decided

| Question | Kelbo's answer |
| --- | --- |
| How does a career end? | Your reputation picks the final table and the ending: clean, crooked or in between. You can keep playing after. |
| Who's in the penthouse, and why sit down tonight? | Ambrose, who used to be the cleaner. You want to know if it can be done again. |
| How does the story move on when you lose upstairs? | Ambrose tells you a bit more about his own first nights up there. |
| What happens to Ambrose when you win? | It depends on your reputation. Clean: he hands you the keys and leaves at sunrise. Crooked: he stays the name on the door while you run it. In between: he leaves without a word. |

After an ending where he leaves, he comes back as a regular, with one line the next time he sits down (Kelbo, 22 December 2026).

Nobody else gets a story.

## How it's built (Claude's choices, change freely)

- **Three final tables,** in `finals.js`. Clean plays straight and nobody fakes a look. At the crooked one everybody fakes
  about half their looks, and a fake is always held too long. In between is the hardest: they bring as many
  chips as you, and anyone might fake a look.
- **Nobody sees your cards at the crooked table.** They lie with their faces instead, because computer players never cheat.
- **Which table you get is settled when you sit down.** Your reputation can still change later, so you can go for the other endings.
- **Ambrose says what he's noticed,** at any table he sits at. He only says what he's really playing by.
- **The room shows your reputation.** The guard is how people see you: easy by the window, watching, or close. The camera is
  tonight's risk, and turns as you make crooked moves. The staff also say or do one small thing when you sit down.
- **Scenes** are in `story.js`: two or three lines each on the real table, and every one can be skipped.

## The paper test

`node sim/crowd.js 200 clean "  patient,habits,reads faces" "to the end"`, and the same for `crooked` and `between`.
How often each pretend player cleans the table out, 200 nights each, give or take 7 points:

| Table | Waits for good cards | Outplays people, ignores faces | Also reads faces |
| --- | --- | --- | --- |
| Clean | 13% | 55% | 55% |
| Crooked | 24% | 43% | 60% |
| In between | 5% | 31% | 39% |
