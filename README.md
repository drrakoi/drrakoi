# Kejdi Balla and Drrakoi

A portfolio with a pixel dragon living in it. Plain HTML, CSS and JavaScript: no build step, no install.

## See it

Open `index.html` in a browser. To try the offline mode and the 404 page, run a local server from this folder:

    npx serve .

Then open the address it prints. Use `localhost`, because offline mode only switches on there or on an https site.

## Change these first

| What | Where |
| --- | --- |
| Your email | `assets/js/config.js` |
| Text on the page | `index.html` |
| Colours, type, buttons, fields | `assets/css/style.css` |
| The dragon and his colours | `assets/js/pet.js` |
| The game: speed, days, lines of advice | `assets/js/game.js` |
| Sounds | `assets/js/sound.js` |
| How he moves around the page | `assets/js/main.js` |

After changing any file on a live site, change `VERSION` in `sw.js`, so returning visitors get the new one.

## Give him somewhere to stand

Any element can be a perch. He flies to whichever one is in view:

    <div class="ln" data-p data-s="3,3" data-x=".6,1" data-say="hello"></div>

- `data-s`: his size on desktop and on phones
- `data-x`: the stretch he may walk, from 0 (left) to 1 (right)
- `data-m`: what he does there: `idle`, `type` or `sleep`
- `data-say`: what he says when he lands

## Put it online

Upload the whole folder to Netlify, Vercel, Cloudflare Pages or GitHub Pages. These hosts show `404.html` for missing pages by themselves. On other hosts, set it as the error page.

`404.html` and `offline.html` carry their own copy of the styles, fonts and game, so they work at any address. If you change the game or the dragon, those two pages keep the old copy until you paste the new code in. Their home links point to `/`; if the site lives in a subfolder (such as `name.github.io/portfolio`), change `href="/"` in both.

For link previews on social sites, change `assets/img/share.png` in `index.html` to its full web address.

## Game keys

Jump: Space, W or Up (again in the air to flap, hold to glide). Move: A and D, or Left and Right. Duck, or dive from the air: S or Down. Fire: F, X or Enter. Pause: P or Esc.

## Licences

Jersey 10 and Host Grotesk: SIL Open Font License (texts in `assets/fonts`). GSAP: GreenSock standard licence, https://gsap.com/licensing. Lenis: MIT.
