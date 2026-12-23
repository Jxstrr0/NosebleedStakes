# Between nights

Kelbo, 23 December 2026: yes to a story between nights. This wins over "No story per character" in `design-update-2.md`
and "Nobody else gets a story" in `the-top.md`. The poker still comes first.

- **You come across somebody on your way home.** At most every second night, never before the first night is over.
- **Under a minute, and one tap to walk past.** A scene is a few lines and two or three choices. The last one is always to keep walking: free, and nothing changes.
- **A choice comes back at a table.** The next time you sit with that person they believe your bets, stop believing them, play wilder, or stop hiding their looks. You're told before the first card.
- **It counts toward your reputation,** which picks the final table and the ending. Selling someone out costs four, about what getting caught does, and one good turn earns one back.
- **Clues are true.** They come from this career's own shuffled looks, or from what someone has really noticed about you. Nobody ever tells you what cards anyone holds.
- **Pocket money only.** What a scene costs or pays is small, and never opens a room.
- **Everyone walks a different way home.** The dealer, the priest and the legend get the same scenes, each with their own first line (`PLACES`).
- **What you did comes back.** Some scenes only follow a choice you made earlier (`after`), and the dealer, priest and legend each have one of
  their own (`as`). At an ending, your best friend in the building and whoever you wronged most each get a line (`FRIENDS`, `FOES` in `story.js`).
- What someone owes you waits while they're after revenge, and never applies at a final table.

## The test

160 careers each, up to 45 nights (`node sim/career.js 160 45 'sells everyone out,kind to everyone,walks on by'`):

| Between nights | Opens the nosebleeds, middle career | An ending within 45 nights | Known as at the end |
| --- | --- | --- | --- |
| Sells everyone out | Night 22 | 74% | Crooked 93%, in between 6%, clean 1% |
| Kind to everyone | Night 24 | 69% | Clean 100% |
| Walks on by | Night 22 | 74% | Clean 100% |

All three play the same honest poker. So the scenes decide who you become, not how rich you get.

It's all in `rounds.js`. Kelbo read the first seven and picked "Keep it like these seven"
(23 December 2026), so new ones match them: short, dry, and a choice you might regret. There are 31 in all: the last six, one for each of the regulars who joined that day, are about
the person and never where they're from, and nobody finds out where Konstantin's money came from. A long career sees about 14. To read them, open
the game with `?scenes` on the end of the address.
