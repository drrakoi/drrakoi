# Drrakoi

A static portfolio with a pixel dragon and a canvas runner. No runtime packages or build framework. Serve the directory over HTTP; the page uses native JavaScript modules.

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
- `assets/js/game/`: simulation, rendering, input, and page controls.
- `assets/js/page/`: contact form, page motion, and interactive scrollbar.
- `assets/js/shared/`: DOM helpers and optional local storage.
- `assets/css/`: original design tokens and separate component, section, pet, and game styles.
- `templates/`: editable source for standalone fallback pages.
- `tests/`: dependency-free game behavior tests.

Keep `sw.js`’s asset list and cache version current when changing assets. The game and saved preferences work without storage permission; persistence is optional. Classic and Chill maintain separate local high scores. The contact form copies a message; it does not send it.
