<a href="https://drrakoi.github.io/drrakoi/"><img src="assets/img/share.png" alt="Drrakoi, a purple pixel dragon" width="100%"></a>

# Kejdi Balla

Developer and interface designer in Tirana. I design it, build it and keep the bugs out.

**[Visit my portfolio](https://drrakoi.github.io/drrakoi/)** and meet Drrakoi, the pixel dragon who lives there. He walks along the lines, follows your pointer and burns bugs. He likes his head stroked.

## What I do

- **Design:** flows, screens and small moments, drawn until nobody needs them explained.
- **Build:** the person who drew it also writes it, so nothing gets lost in between.
- **Look after:** launch day is the start. I stay for the bugs, the odd requests and version two.

I take on freelance work. [Tell me what you're making](https://drrakoi.github.io/drrakoi/#say).

## Also by me

[**tablefold**](https://github.com/drrakoi/tablefold): a React data table with inline editing, filters, nested tables, bulk actions and virtual rows. TypeScript, no dependencies besides React.

## About this repository

This is the source of the portfolio: plain HTML, CSS and JavaScript, with no build step. It includes a small runner game about surviving the working week, which also works offline and on the 404 page.

To run it locally, serve the folder and open the address it prints:

```sh
npx serve .
```

| Part                     | File                                           |
| ------------------------ | ---------------------------------------------- |
| Page text                | [`index.html`](index.html)                     |
| Contact details          | [`assets/js/config.js`](assets/js/config.js)   |
| Colours, type and layout | [`assets/css/style.css`](assets/css/style.css) |
| The dragon               | [`assets/js/pet.js`](assets/js/pet.js)         |
| How he moves and reacts  | [`assets/js/main.js`](assets/js/main.js)       |
| The game                 | [`assets/js/game.js`](assets/js/game.js)       |
| Sounds                   | [`assets/js/sound.js`](assets/js/sound.js)     |
| Offline support          | [`sw.js`](sw.js)                               |

<details>
<summary>Notes for making changes</summary>

- Change `VERSION` in `sw.js` whenever a file changes, so returning visitors get the new one.
- `404.html` and `offline.html` carry their own copies of the styles, fonts, dragon and game. Changes to those need copying across.
- The home links in both pages point to `/drrakoi/`, and the share image in `index.html` uses the full address. Update them if the site moves.
- Format with `npx prettier@3 --write .`

</details>

## Licence

The code is under the [MIT licence](LICENSE). Bundled work keeps its own terms: Jersey 10 and Host Grotesk use the SIL Open Font License (texts in [`assets/fonts`](assets/fonts)), GSAP uses the [GreenSock standard licence](https://gsap.com/licensing) and Lenis uses MIT.
