# Nosebleeds: handoff

For Kelbo. 23 December 2026. Everything a fresh project needs to start. Nothing has been built yet.

**Labels:** "Kelbo decided" means Kelbo said it. Everything else is a suggestion from Claude and can change.

## The game in one line

One night in a gorgeous casino with a small stack: real poker, one opponent at a time, and you win by reading the person across the table.

"Nosebleeds" is poker slang for the highest-stakes tables. That's where the night is headed.

## What Kelbo decided

- The name, Nosebleeds, and a fresh repo.
- Real poker with real rules and real odds, poker first. Not deckbuilding like Balatro.
- A roguelike in a 3D casino.
- Other casino games are part of it.
- Between floors you choose a **clean or crooked edge**. Honest is safe and small. Crooked is strong and risky.
- The same style as the last game idea: a grown-up animated-show look. The game Dispatch is the bar for quality, not something to copy.

**Carried over from earlier today, and still likely true:** runs in the browser, no Godot, short scenes only, a fun check partway. Outside assets are CC0, CC BY or ElevenLabs, and spending ElevenLabs credits needs Kelbo's yes to the amount first. Kelbo worries about games that get too complicated, after a big multi-system one landed below hopes.

**Always:** play money only. No buying chips, no ads for gambling. Use only the name Kelbo in anything that may be shared. Canadian spelling.

## The two big risks, and what we found

A small script, `poker-sim.js`, plays real hold'em with rough computer players. It compares someone who just plays good cards against someone who also reads faces. A "floor" is 30 hands starting with 60 chips, and passing means finishing with 80 or more.

| Rules | Good cards only | Reads faces |
| --- | --- | --- |
| Four people at the table | 51% pass | 47% pass |
| **One on one** | 42% pass | **58% pass** |
| One on one, 60 hands | 51% pass | 69% pass |
| One on one, faces hard to read | 42% pass | 53% pass |

*800 floors each, so treat gaps under about 5 points as noise.*

### Risk 1: reading people has to matter

**Finding: with four at the table, watching faces didn't help at all.** Too many hands are in play and somebody usually has something. One on one, it helped a lot.

So:

1. **Play one on one.** This changes the earlier pitch of three opponents at once. Keep the table full to look at: the others sit there, watch and comment, and take their turn in the chair. Heads-up is real poker, and it's how the boss was going to work anyway.
2. **Computer players never cheat.** They know only their own cards. Each decides what it is really doing (strong, bluffing, weak), and the face comes from that truth. Never pick the face first.
3. **They must fold.** If they call everything, bluffing is dead and only cards matter.
4. **They notice you.** If you only bet good hands, they start folding to you. If you bluff all the time, they start calling.
5. **Everyone fidgets.** Each person has normal habits that mean nothing, so you have to learn what's different. Show the tell at the moment of the bet, big enough to see on a phone.
6. **Tells change between runs.** What Dominic's smirk means is picked at the start of each run and stays put for that run. Otherwise a guide on the internet solves the game.
7. **Clear beats subtle.** Faces that show the truth about 85% of the time worked well. At 50% the benefit mostly faded.

**Not solved yet:** the bluffer. Against that one, good cards passed 53% and reading faces 51%. When someone bluffs that much, just waiting for a good hand works. Try higher blinds, bigger bluffs that cost you if you fold too much, or a bluffer whose tell is the only way to tell a huge bet apart. Fix it in the script first.

### Risk 2: one hand can't decide the night

**Finding: a limit on how much can go in per hand did the most.** One on one with no limit, the face reader went broke on 37% of floors, and the biggest hand moved about 56 chips. With a limit of 20 big blinds per hand, that fell to 14% and about 16 chips. The good-cards player fell from 29% to 7%.

So:

1. **A house limit of 20 big blinds a hand.** It's a real casino format, called cap poker. An all-in still feels big, but it's a hit and not the end. The penthouse can raise it for drama.
2. **More hands, played fast.** Going from 30 to 60 hands took reading from 58% to 69%. Folding should jump straight to the next hand.
3. **An ante every hand,** so sitting and waiting costs you.
4. **One marker a night.** The first time you go broke, the house lends you a small stack and wants it back by the end of the floor. The second time, you're out. (Not tested.)
5. **Show the odds after a big hand.** "You were 78% when the money went in." Losing a good bet should feel unlucky, not unfair.
6. **Never rig the cards,** for or against the player, and say so in the game.

Going all-in every hand passed 30% of floors. Over four floors in a row that's under 1 in 100, so it's fine as a joke strategy. Check it again after every change.

**What this test can't tell us:** whether it's fun. The players in it are crude, and real people read faces worse than a script does.

## A full run

About 30 minutes when finished. Numbers are placeholders.

1. **The lobby.** You walk in with a small stack.
2. **Floor 1.** Beat two or three people one at a time. Reach the floor's target before the hands run out.
3. **The elevator.** Take one edge, clean or crooked.
4. **Floors 2 and 3.** Bigger bets, fancier rooms, harder faces. Each ends with a boss.
5. **Side tables.** One quick visit a floor if you want it, for when you're short and brave.
6. **The nosebleeds.** The penthouse, one opponent, everything on the table.
7. **You're out, or you own the place.** Either way someone reacts, and you're going again in ten seconds.

**The side tables:** baccarat and roulette are pure luck, and with real odds the house wins over time. Use them as a gamble you choose, never as something you must win. Blackjack has some skill.

## Clean or crooked

Kelbo picked this. One pair is offered after each floor and you take one. Every edge is a new thing you can do, never "+5%".

| Clean | Crooked |
| --- | --- |
| **Watch his hands.** Once a match, replay their last bet and look again | **Pay the waiter.** Once a match, he signals whether they're bluffing |
| **Steady nerves.** They can't read you for one hand | **Marked ace.** You can always see where one ace is |
| **A backer.** One extra chance, for a cut of your winnings | **A loan shark.** A big stack now, and he turns up later |

- Every time you **use** a crooked edge, security gets more curious. Show it in the room, with cameras turning and a man in a suit moving closer, not with a bar.
- Get caught and that table is over and you lose what's on it. Do it again and the run ends.
- Stay clean all night and the penthouse treats you differently.
- Keep it to about three edges a run, and six in the whole game to start.

**Watch out:** crooked can't always be the right answer. Test clean runs and crooked runs against each other with pretend players.

## The people

Names and looks are suggestions. The first four are already drawn (see "What's in the zip").

| Who | How they play | What gives them away | How you beat them |
| --- | --- | --- | --- |
| **Dominic**, the big shot | Bets big and often with nothing | Gets charming when he's bluffing, goes quiet when he isn't | Call him when he's charming, fold when he's quiet |
| **Renata**, the careful one | Only plays good hands | Looks at her chips when she's strong, looks away when she's giving up | Take the small pots she lets go. When she bets, leave |
| **Terry**, the copycat | Does what you've been doing | Watches you instead of his cards when he has nothing | Play quiet for a while, then change |
| **Ambrose**, the boss | Learns your habits and sometimes fakes a tell | His fakes last a little too long | Break your own pattern before he uses it |

In the script the rock was the clearest win for reading: 71% against 24% for good cards alone. The copycat was 54 to 60%, against 42%.

**The boss has to be fair.** He can only learn from what he's seen you do this run, and he should say it out loud: "You only bet when you have it." That tells the player what to change.

## The first version

About 10 minutes, and enough to answer "is it fun?".

- One beautiful 3D table in one room
- Three short matches, one on one: Dominic, Renata, Terry. About ten hands each
- After the second match, one choice: **Watch his hands** or **Pay the waiter**
- Ambrose as the boss, about fifteen hands
- Going broke, winning, and starting again fast
- One short scene: being walked out by security, 5 to 10 seconds, skippable

**Leave out until it passes:** baccarat, roulette, blackjack, more floors, saves and unlocks. Baccarat was in the earlier pitch for the first version. I'd cut it, because it can't help answer the question.

**On a phone:** held upright, one thumb. Face on top, table below. Peek at your cards by pulling up their corners. Push chips forward to bet, tap the table to check, flick your cards away to fold. Always have plain buttons too.

## How we'll judge "fun"

Written now, before building.

1. **You look at the face** before you look at the odds.
2. **You win at least one hand with bad cards** because you read them, and it feels great.
3. **When you bust, you know why.** "He got lucky" is fine sometimes. It can't be most of the time.
4. **Each person needs different play.** What beats Renata should lose to Dominic.
5. **The edge is a real choice.** You hesitate.
6. **You say "one more run" without being asked.**

**If someone who has never played poker can't follow it within two minutes, that's a fail too.** A small "what beats what" card should always be one tap away.

Then Kelbo decides: go, fix one thing and try again, or drop it.

## Build order

1. **Poker rules, no drawing.** `rules.js`: cards, betting, showdown. Test it hard, because one wrong pot ruins trust.
2. **Computer players, no drawing.** `players.js`. Start from the ideas in `poker-sim.js` and fix the bluffer. Don't go on until reading clearly beats good cards for all of them.
3. **A plain playable table.** Flat cards and a face, so Kelbo can feel the reading on a real phone.
4. **The look test.** One corner of the casino with one person at the table, on a real iPhone. Kelbo says yes or no to the look.
5. **The first version,** as listed above. Then stop for the fun check.
6. **If it passes:** floors, the rest of the edges, side tables, story reactions, sound, saves, then the usual Longlight setup.

**Rules to get right, one on one:** the dealer posts the small blind and acts first before the flop, then last on every street after. A raise must be at least as big as the last one. Any bet that can't be matched comes back. Aces count low in A-2-3-4-5. Split pots split evenly.

## The look

- A grown-up animated show: flat colour, one hard shadow, thin dark ink, and coloured light on the edges from the room.
- **Drawn people in a 3D room is my pick.** You sit in one seat and never walk around anyone, so drawn faces can stay flat and expressive while the table, cards, chips and lights are really 3D. The realistic 3D people we tried for another game looked stiff up close.
- That mix is the biggest look risk. It may read as cut-outs. Matching the light on the people to the lights in the room is what should tie it together. Test it early, in step 4.
- Three.js is the likely library. Keep it to one table and one light setup on a phone.
- Put the effort where the eyes are: faces, hands on cards, chips that fall and stack properly, felt, gold and glass.
- Big all-ins slow right down. Comic-style flashes are for those moments only.

## What's in the zip

| File | What it is |
| --- | --- |
| `nosebleeds-handoff.md` | This file |
| `poker-sim.js` | The paper test. `node poker-sim.js` runs everything in a minute or two |
| `old-faces/people.js` | Faces drawn live from points, with expressions as numbers. Six people are in it |
| `old-faces/faces.html` | Open it in a browser to see them. Add `?acts=1&s=60&cols=9` for every expression |
| `old-faces/faces.jpg` | A picture of the same thing |

**Use the faces if they help.** They already show clear expressions on a small screen, and they match the style. They only have heads and shoulders, so arms and hands need drawing. The rest of the old game (the street, the card trick) isn't needed and isn't included.

## What else is out there

Looked up on Steam, 22 December 2026. I read the store pages, and haven't played any of them.

- **[River Devil](https://store.steampowered.com/app/4942900)** (August 2026): a hold'em roguelike where you bluff demons in a cursed casino, with boss tables and a wheel that changes the rules. **Closest to this idea.**
- **[Tilting](https://store.steampowered.com/app/4710140)** (May 2026): a noir hold'em roguelite, from a dive bar to a championship.
- **[Poker Night at the Inventory](https://comicbook.com/gaming/review/poker-night-at-the-inventory-remaster-review)** (remastered in 2026): poker against famous game characters. Reviewers liked the characters and said the computer players were the weak spot.

So "hold'em roguelike" isn't new by itself. What could set Nosebleeds apart is **faces you truly read, one on one, and the choice to cheat.** If those two aren't great, there's no reason to pick it over the others. Play River Devil's free demo before building.

## Open questions for Kelbo

1. **One on one instead of three at once?** I'd say yes, because of the test.
2. **Is baccarat fine to leave until after the fun check?** I'd say yes.
3. **How crooked is crooked?** Can you get thrown out for good, or just lose the table?
4. **Do you keep anything between runs?** I'd keep only new edges to find and new people to meet.

**Also owed before release:** a proper name check (two quick searches found no poker game called Nosebleeds), and a look at age ratings and store rules for games with pretend gambling.

## First message to paste

> This is Nosebleeds, a poker roguelike. The handoff is in the zip I attached. Read nosebleeds-handoff.md first and work from it.
>
> The repo is empty and it's called nosebleeds. Start by saving the handoff in the repo and writing a short CLAUDE.md from it.
>
> Then ask me the open questions as tap cards, one at a time, with your pick marked. While I answer, do steps 1 and 2 of the build order: the poker rules, then the computer players. Show me the test numbers in plain words before you draw anything.
>
> After that, get me a plain table I can play on my phone. Stop at the fun check.
