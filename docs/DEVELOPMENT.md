# How the site works

A static portfolio with a very long pixel dragon and a canvas runner. No runtime packages or build framework. Serve the directory over HTTP; the page uses native JavaScript modules.

```sh
python3 -m http.server 8765
npm run check
npm test
npm run build
```

`npm run build` regenerates the standalone `404.html` and `offline.html` from the templates and shared game sources. Run it after changes to game code, sprites, sounds, or styles. Commit those generated pages so GitHub Pages can serve them directly.

- `assets/js/main.js`: page composition and service worker registration.
- `assets/js/config.js`: contact details.
- `assets/js/pet/`: sprite drawing, movement, care actions, and customization.
- `assets/js/game/`: Survive the week, the runner on the main and offline pages.
- `assets/js/fling/`: Fling him home, the slingshot game on the 404 page.
- `assets/js/choir/`: the singing dragons.
- `assets/js/page/`: contact form, page motion, the long scrollbar and the ride back up.
- `assets/js/shared/theme.js`: light and dark. Colours are tokens at the top of `assets/css/base.css`; use `--tint` for text in the dragon's colour and `--fill` under white text, never `--pet`.
- `assets/js/shared/`: DOM helpers and optional local storage.
- `assets/css/`: original design tokens and separate component, section, pet, game and choir styles.
- `templates/`: editable source for standalone fallback pages.
- `scripts/build-logo.mjs`: draws every logo and icon file from one pixel grid. `npm run brand` runs it and the banner script. The header in `index.html` and `templates/` holds a copy of the paths.
- `templates/share.html`: the picture for shared links. Serve the site, open it at 1200 x 630 and save a screenshot as `assets/img/share.png`.
- `scripts/build-banner.mjs`: draws `assets/img/banner.svg`, the animated picture in the README.
- `tests/`: dependency-free tests. They also play every page of the slingshot game to prove it can be finished.

Keep `sw.js`’s asset list and cache version current when changing assets. The game and saved preferences work without storage permission; persistence is optional. Classic and Chill keep separate high scores, and the slingshot game remembers your fewest flings per page. The contact form copies the letter and opens a draft in the visitor's mail app; it does not send anything itself.
