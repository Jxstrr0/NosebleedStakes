# The look: Under the lamp

Kelbo picked this on 22 December 2026 from seven close variations (style E). It settles the look test.
The faces are the ones we had, not the exaggerated ones from style G. The game's faces have since been cleaned up (see People), so they no longer match the picture.

**Match this picture:** `art-styles/shots/lamp.jpg`. To see it drawn live, run `python3 -m http.server` and open
`art-styles/scene.html?style=lamp`. If this page and the code disagree, the code made the picture.

## The idea

One warm lamp hangs over the table and lights everything. The people, cards and chips are bright; the room
behind them is nearly dark. Everyone is lit from the same place as the table, so drawn people belong in a 3D room.

## Light

The settings are the `lamp` entry in `art-styles/styles.js`. Anything not listed there comes from `house`.

| What | Setting |
| --- | --- |
| Lamp (spot) | `#ffcb80`, strength 118, from (-.5, 5.4, -.1) down to the felt, hard-edged shadows |
| Fill from the room (hemisphere) | `#4a4a72` above, `#241820` below, strength .8 |
| Right side light | `#4a7ab0`, strength 7 (the teal was 30) |
| Left side light | `#c05a3a`, strength 6 (the pink was 24) |
| Light steps in the 3D room | three: 40, 120, 255 |
| Beam | two faint see-through cones under the shade, `#ffce86`, drawn behind the people |

The neon teal and pink edges are gone. Don't bring them back as edge light.

## Colours

| Part | Colour |
| --- | --- |
| Felt | `#124a38`, shadow under arms `#0c3222` |
| Table rail, wood | `#7a3324`, `#4a231c` |
| Wall, columns, curtain | `#2c1622`, `#3a1c26`, `#7a1f2a` |
| Slot machines | `#2a2a50`, screens dimmed with `#8a7a70` |
| Brass, and brass out of the light | `#e0a53c`, `#4a2c1c` |
| Lampshade, bulb | `#2a5a3a`, `#fff3c4` |
| Night sky, top to bottom | `#070a1a`, `#121230`, `#3a2038` |
| Lit windows | `#a8683c`, `#b07c3c`, `#9a6636`: dull on purpose, so faces stay brightest |

## Ink

Colour `#0c0a10` in the room, at the look test's thickness (`ink: 1`). On people the line is a dark version of each
part's own shadow colour, at the same thickness as before. No swelling, no dots, no texture.

## People

How the drawings were painted, which the 3D people follow. `People.person` in `people.js` still draws the court cards, the icon and the clothes
that `solid.js` wraps around each body (`art-styles/people.js` keeps the first version), with `light: 'top'`:

- **Three flat tones** on clothes and hair, never a smooth fade: lit, a middle step, then shadow. Shadow is the colour times `#5c4a5e`, pushed a little toward `#120d18`.
- **Clean faces** (Kelbo, 23 December 2026: the "almost makeup look" was "kinda off putting"; picked from three). Skin has its own warm shadow, `#8a5a4c`, never purple. The hair still shades the forehead, the brow only just shades the eyes, and there's a narrow edge at the temples and under the jaw. Lash lines are thin and brown, lips are close to the skin, and nobody has blush except Terry across the nose. Both sides match. The numbers are `face` in `LAMP` (`paint.js`). A new person follows this too: no dark eye sockets, no lash flicks, no shaded cheeks.
- **Hair and shoulders:** bright on top, dark below, with a thin warm edge (`#ffdf9a`) along the top.
- **Neck:** always in shadow. The chin's shadow falls on the collar.
- **Chest and arms:** lit across the shoulders, dark across the lower chest, lit again on the tops of the forearms and hands.

A look has to survive this light. Don't darken the eyes.

## Seats that fit an upright phone

The game's own numbers are `VIEW`, `TABLE`, `SEATS`, `MINE` and `BOARD` at the top of `room.js`. (`art-styles/scene.js` keeps the first, closer version.)

Kelbo, 23 December 2026, after playing on a phone: people sat "too close together" and "too compact"; it should look "like a
true poker table", and a look can be read "from a bit of a distance too". So:

- You see the whole table from your own seat, with open felt in the middle for the board and the pot.
- No head covers another, and none is cut off by the edge of the screen, down to 360 wide.
- Everybody's cards and chips lie in front of them. Your own cards and the board are drawn bigger to make up for the distance.
- Heads are about four fifths of their old size. All eight looks were checked in all three seats. Since then Kelbo has made looks secondary: poker first, so at the table they're small on purpose (`tells.md`).

**Two shapes, one table** (Kelbo, 23 December 2026: "can we expand the 3D table and play area?"). The picture fills the whole
screen and the buttons lie over the front of it, so more buttons never shrink the table. The numbers at the top of `room.js`
are for an upright phone; `WIDE` lists what changes in a wide window: a wider table, people further apart, the camera closer.
`shape` (0 upright, 1 wide) mixes the two by the window's shape, and `reshape()` moves everything when the window changes,
once nothing is sliding. So never write a seat or table position as a fixed number: read it from `SEATS`, `BOARD`, `POT`,
`HERE` or `WORDS`. In a wide window the buttons sit in the bottom right corner, with what's happening above them.

**A long table, sideways** (Kelbo, 23 December 2026: "more real casino oval / oblong table", then "dealer across, other beside us",
"wide sideways", with a photo). `table.js` draws it: two straight sides and round ends, speed-cloth felt with a double betting line,
and a thick black padded rail with cup holders set into it. Five places for the board are printed on the felt, and hidden for the side games.

- The long side faces you on every screen, an upright phone too. You're in the middle of the near side and the dealer (`HOUSE`, seat 4)
  is straight across. The players sit at the left end, beside the dealer, and at the right end. One chair is empty (`CHAIR`).
- The dealer gives out the cards and never plays, so they never show a look. The same dealer runs the side games.
- On an upright phone the names are smaller, and your own cards come up big in front of the table once you lift them (`HERE.size`, `up`, `out`).
- Everybody sits behind the rail with their hands on it, and faces the middle of the table (Kelbo, 23 December 2026: "facing the
  direction they should", "zoomed out a bit to feel more natural"). The two at the ends are turned: `yaw` is the head, `turn` the body.
  They get a round chair (`tub`).
- Nobody may run into the dealer or the person beside them, resting or moving. `test/seats.test.js` tries everybody in every seat, on
  phones and in wide windows. Run it after changing a seat, a size, the camera, a gesture or a person's drawing.
- The table follows `TABLE` and `BOARD`, so change its shape there. Keep stacks on the felt, not on the rail.

- **People are real 3D** (Kelbo, 23 December 2026: "full 3D"). `solid.js` builds each one in code from their measurements in `CAST`, so
  there's nothing to download. A person is one mesh with 16 bones, drawn twice (the ink is the same mesh, a little bigger, inside out).
  The face is a small live drawing (`People.features`) wrapped around the head, so every look works as it did. The clothes are the old
  drawing with its shadows off, wrapped around the body once. The light has the same few flat tones.
- **Hair, hats, collars and jewellery** are in `solid-looks.js`: `HAIR` has a line for each person, and locks are laid on the head like
  brush strokes. A new person needs a line there, or they get the dealer's hair.
- **Arms** have a shoulder, elbow, wrist and fingers, and the wrists rest on the rail. `RESTS` holds four ways to sit and `HABIT` says who
  likes which. Two people at a table never sit the same way, and it never has anything to do with their cards.
- **Portraits** on cards, in the notebook and on the title screen are the same 3D person (`paintPerson`), and so is the guard.
- Draw back to front: the dealer, the person beside them, then the two ends.

## Words, buttons and menus: "The cleaner's pockets"

Kelbo picked this on 23 December 2026, from three. You're the night cleaner, so everything you read or press is something you'd carry:

- **Tape** for people's names and money, your own money, and edges. Tap someone, or their tape, for your notes on them.
- **Order slips** for your move, torn along the top and running off the bottom of the screen: grey folds, green checks or calls, yellow bets. How much to bet is one slip with the sizes side by side, so your cards still show above it. Exact swaps the sizes for a slider in the same space, so the slip never grows.
- **A notebook** with a page for each person, **a clipboard** for the rooms, and **a taped-up page** for anything else you read.
- **The title screen** is the empty table: the game's name in the lamp's light, and order slips off the same pad at the bottom, bottom right in a wide window. Yellow is the one to press. Nothing new moves there, so the phone stays cool.
- **Chalk** on the felt for the pot and what you have.
- **Handwriting** (Covered By Your Grace) is for short things: names, money, a word or two. Whole sentences stay in Barlow Semi Condensed. Limelight is only for the game's name.
- Paper is a dim `--sheet`, not white, so it doesn't glare in a dark room. On paper the colour variables turn to ink, so `--gold` is a red pen.

## Not tested yet

These are still pictures from a phone-sized browser. Speed on a real iPhone, moving faces and leaning the camera are
unchecked. The pictures used a 4096 shadow map; the look test's 1024 is the safer start on a phone.
