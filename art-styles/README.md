# Art style comparison

**Kelbo picked `lamp`, Under the lamp. It is written up in `docs/art-style.md`.**

Kelbo asked to see close variations on the current look (22 December 2026).

Open `index.html` to swipe through the seven pictures in `shots/`. `scene.html?style=ink` draws one live
(`house`, `ink`, `shapes`, `paint`, `lamp`, `print`, `faces`).

- `styles.js`: everything that differs between styles, one entry each. Ink, light and faces can be mixed.
- `scene.js`: the look test's room with three seats. `VIEW`, `TABLE` and `SEATS` are a layout that fits an upright phone.
- `people.js`: a copy of the faces with style settings, plus arms and hands for all three people.

All drawn in code. The only outside parts are Three.js (MIT, in `vendor/`) and the Barlow Semi Condensed font (SIL OFL, from Google Fonts).
