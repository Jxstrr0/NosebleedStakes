# Between nights

Kelbo, 23 December 2026: yes to a story between nights. This wins over "No story per character" in `design-update-2.md`
and "Nobody else gets a story" in `the-top.md`. The poker still comes first.

- **You come across somebody on your way home.** At most every second night, never before the first night is over.
- **Under a minute, and one tap to walk past.** A scene is a few lines and two or three choices. The last one is always to keep walking: free, and nothing changes.
- **A choice comes back at a table.** The next time you sit with that person they believe your bets, stop believing them, play wilder, or stop hiding their looks. You're told before the first card.
- **It counts toward your reputation,** which picks the final table and the ending. Selling someone out costs four, about what getting caught does, and one good turn earns one back. With only the first
  seven scenes, an honest card player who sells everyone out still ends up clean (about 15 at the end, where 5 is clean). It
  should cost them that ending once there are twice as many. Check with `node sim/career.js 60 60 'sells everyone out'`.
- **Clues are true.** They come from this career's own shuffled looks, or from what someone has really noticed about you. Nobody ever tells you what cards anyone holds.
- **Pocket money only.** What a scene costs or pays is small, and never opens a room.
- **Everyone walks a different way home.** The dealer, the priest and the legend get the same scenes, each with their own first line (`PLACES`).
- What someone owes you waits while they're after revenge, and never applies at a final table.

## The test

200 careers each, up to 60 nights. The night the middle career opens the nosebleeds: kind to everyone 23, sells everyone out 22,
walks past everything 23. So the choice is about people and the ending, not about getting rich.

It's all in `rounds.js`. The first seven scenes are written; the rest wait for what Kelbo thinks of these. To read them, open
the game with `?scenes` on the end of the address.
