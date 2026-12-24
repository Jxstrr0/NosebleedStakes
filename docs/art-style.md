# The look: Lit glass

Kelbo asked for "something modern luxury", then "tech, glassy, almost industrial luxury + modern", and picked this on
23 December 2026 from three drawn on the same hand. Then: "make the UI/UX better and easier to use and read and polish it".
It replaces "Under the lamp" (22 December 2026) and "The cleaner's pockets". `art-styles/` still shows the old looks.

## The idea

A dark room and a table made of one thick sheet of glass, lit from inside. The table is most of the light. Every colour is a cold
near-black, a pale mint white, or somewhere between them; the only others are red cards and the people. Nothing is lit unless you look at it or press it.

**One look, four rooms, brighter as you climb.** `SHEET` in `table.js` and `rooms.js`:

| Room | Table | Behind it |
| --- | --- | --- |
| Staff game | Dim, scratched, cracked at one end | A loading dock: painted block, a steel shutter, one tube of light |
| Main floor | Half lit | A dark hall of smoked glass, other tables alight behind it |
| High-limit room | Bright edge | Windows, close to the city |
| Nosebleeds | Brightest | The top floor (`penthouse.js`), over the whole city, and the dawn at the end |

Each room also has its own card backs and chips (`deck.js`). The staff game's are worn, all the same way.

## Light and colour

All of it is in `paint.js`. One lamp over the table, white and a little cool, with a soft green fill, and no coloured lights at the sides:
two bright spots on the glass drew the eye away from the cards. People have a warm face and a thin cool edge from the glass.

## Easy on a phone

Nothing is blurred live and nothing is a real mirror. The room is one painted picture, and the shine in the floor is the same picture
upside down. Only the room you're in is kept. The glass reflects a small picture taken once, when the game opens. In the lobby the 3D table isn't drawn at all.
Safari can't blur a canvas, so soft things are painted small and stretched (`soft` in `rooms.js`).

## People

How the drawings were painted, which the 3D people follow. `People.person` in `people.js` still draws the court cards, the icon and the clothes
that `solid.js` wraps around each body (`art-styles/people.js` keeps the first version), with `light: 'top'`:

- **Three tones** on clothes and hair, never a smooth fade: lit, a middle step, then shadow. Shadow is the colour times `#5c4a5e`, pushed a little toward `#120d18`.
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
"wide sideways", with a photo). `table.js` draws it: two straight sides and round ends, with a betting line. It was felt with a padded rail and is now one sheet of
glass. Five places for the board are etched into it, and hidden for the side games.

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

- **Arms** (Kelbo, 23 December 2026: "close but not perfect"). The elbow has its own bone and only folds one way, the shoulder swings, and the
  twist is spread along the upper arm. Elbows never go through the glass, and the two at the ends lean in, so their chests stay behind the edge.
  Resting hands lie on the glass, clear of the chips and the board (`restAt` in `room.js`). `test/arms.test.js` checks everybody.
- **Hands do what the chips and cards do.** A move in `GESTURES` (`room.js`) is a list of times and places, like "their chips" or "their cards", and
  a hand goes through them in one smooth line. The chips or cards wait for the hand (`LEAD` in `flair.js`). Change one and check the other.
- **Motion is short, calm and never in the way.** Cards slide out face down and then turn. Words and buttons rise in under a fifth of a second and
  work straight away. A tap skips the rest of somebody's thinking, and it can never check for you by accident. Less motion turns it all off.
- **People are real 3D** (Kelbo, 23 December 2026: "full 3D"). `solid.js` builds each one in code from their measurements in `CAST`, so
  there's nothing to download. A person is one mesh with 22 bones, drawn twice (the ink is the same mesh, a little bigger, inside out).
  The face is a small live drawing (`People.features`) wrapped around the head, so every look works as it did. The clothes are the old
  drawing with its shadows off, wrapped around the body once. The light has four tones that melt into each other.
- **Hair, hats, collars and jewellery** are in `solid-looks.js`: `HAIR` has a line for each person, and locks are laid on the head like
  brush strokes. A new person needs a line there, or they get the dealer's hair.
- **Arms** have a shoulder, elbow, wrist and fingers, and the wrists rest on the rail. `RESTS` holds four ways to sit and `HABIT` says who
  likes which. Two people at a table never sit the same way, and it never has anything to do with their cards.
- **Portraits** on cards, in the notebook and on the title screen are the same 3D person (`paintPerson`), and so is the guard.
- Draw back to front: the dealer, the person beside them, then the two ends.

## Words, buttons and menus

- **One lit button on each screen**, `--lit` with dark words: what most people press next. Everything else is dark glass with a thin edge.
- **Whose turn it is:** whoever is thinking has a lit name, and on your turn it's your money that lights up. It says nothing about anybody's cards.
- **Your move** is one block at the bottom, under your thumb. Fold, Call and Raise are always in the same place, with the price in them.
  How much to bet is always there above them (`bet.js`): shares of the pot, a slider, and one big blind at a time. A raise is one tap.
  All in is two: pick it, then press.
- **The lobby** is four glass tables, one above another, with the top room at the top. The one you've picked is alight, with tonight's people under it.
- **Reading:** Geist, never under 15 pixels, and 16 or more for sentences. Buttons are at least 44 tall. Everything fits 360 wide and a phone's browser with its bars showing (390 by 664).
- Your two cards are the biggest thing on the table, and their suits show above the buttons on a short phone.
- Hearts and diamonds are the one warm red. Red is also for warnings, always with words.

## Not tested yet

These are still pictures from a phone-sized browser. Speed on a real iPhone, moving faces and leaning the camera are
unchecked. 
