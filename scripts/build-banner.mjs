/* Draws the README banner from the same sprites as the site: node scripts/build-banner.mjs */
import { readFile, writeFile } from 'node:fs/promises';
import { drawPet, drawBug } from '../assets/js/pet/sprites.js';
const W = 300,
  H = 100,
  GROUND = 88,
  FRAMES = 10,
  TIME = 1.25;
/* a canvas that remembers rectangles, grouped by colour */
function recorder(ox, oy) {
  const paths = {};
  return {
    clearRect() {},
    fillRect(x, y, w, h) {
      if (w > 0 && h > 0)
        paths[this.fillStyle] =
          (paths[this.fillStyle] || '') + `M${x + ox} ${y + oy}h${w}v${h}h${-w}z`;
    },
    svg: () =>
      Object.entries(paths)
        .map(([c, d]) => `<path fill="${c}" d="${d}"/>`)
        .join('')
  };
}
const frames = (n, time, draw) =>
  Array.from(
    { length: n },
    (_, i) =>
      `<g class="f${n}" style="animation-delay:${((i * time) / n - time).toFixed(3)}s">${draw(i)}</g>`
  ).join('');
const pet = frames(FRAMES, TIME, i => {
  const c = recorder(232, GROUND - 46);
  drawPet(c, { t: (i * TIME) / FRAMES + 0.01, look: -1, blink: i === 7 });
  return c.svg();
});
const bug = frames(2, 0.3, i => {
  const c = recorder(0, GROUND - 9);
  drawBug(c, i / 9 + 0.01);
  // his dark outline would vanish at night
  return c.svg().replaceAll('#160638', '#cbbcf5');
});
const stars = Array.from(
  { length: 34 },
  (_, i) => `<path class="s${i % 3}" fill="#8d76d8" d="M${(i * 67) % W} ${(i * 37) % 76}h1v1h-1z"/>`
).join('');
const dashes = Array.from({ length: 25 }, (_, i) => `M${i * 12 + 4} ${GROUND + 5}h3v2h-3z`).join(
  ''
);
const font = (await readFile(new URL('../assets/fonts/jersey-10.woff2', import.meta.url))).toString(
  'base64'
);
const show = n =>
  `.f${n}{visibility:hidden;animation:f${n} ${n === 2 ? 0.3 : TIME}s step-end infinite}@keyframes f${n}{0%{visibility:visible}${100 / n}%{visibility:hidden}}`;
await writeFile(
  new URL('../assets/img/banner.svg', import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges" role="img" aria-label="I design it. I build it. He eats bugs. A pixel dragon with a burning tail watches a bug walk by.">
<style>@font-face{font-family:J;src:url(data:font/woff2;base64,${font})}text{font:26px J,monospace;fill:#fff}
${show(FRAMES)}${show(2)}
.b{animation:b 14s linear infinite}@keyframes b{from{transform:translateX(-14px)}to{transform:translateX(232px)}}
.s0{animation:s 3s step-end infinite}.s1{animation:s 4s 1s step-end infinite}@keyframes s{50%{opacity:.2}70%{opacity:1}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}.f${FRAMES}:first-child,.f2:first-child{visibility:visible}.b{transform:translateX(150px)}}</style>
<path fill="#1f0d49" d="M0 0h${W}v${H}H0z"/>${stars}
<path fill="#160638" d="M0 ${GROUND}h${W}v${H - GROUND}H0z"/><path fill="#ffd92e" d="${dashes}"/>
<text x="16" y="30">I design it.</text><text x="16" y="51">I build it.</text><text x="16" y="72" style="fill:#ffe169">He eats bugs.</text>
<g class="b">${bug}</g><g>${pet}</g>
</svg>
`
);
console.log('Drew assets/img/banner.svg');
