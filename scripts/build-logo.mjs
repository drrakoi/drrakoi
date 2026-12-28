/* Draws every logo file from the small pictures below: node scripts/build-logo.mjs
   The mark is his face typed out, {|..|}: brace horns, bar eyes, dot nostrils, and an ember for a crest. */
import { writeFile } from 'node:fs/promises';
import { crc32, deflateSync } from 'node:zlib';
import { PAL } from '../assets/js/pet/sprites.js';
const PET = PAL.v,
  INK = PAL.k,
  EMBER = PAL.o;
const MARK = [
  '...XXX...XXX...',
  '..XXX.....XXX..',
  '..XX...o...XX..',
  '..XX..ooo..XX..',
  '..XXXXXXXXXXX..',
  '.XXX.XXXXX.XXX.',
  'XXXX.XXXXX.XXXX',
  '.XXX.XXXXX.XXX.',
  '..XXXXXXXXXXX..',
  '..XXXX.X.XXXX..',
  '...XXXXXXXXX...'
];
// drrakoi, with the same pixels
const WORD = [
  '.....XX.......................XX.................XX',
  '.....XX.......................XX.................XX',
  '.....XX.......................XX...................',
  '.XXXXXX..XXXXX.XXXXX..XXXXXX..XX...XX...XXXXXX...XX',
  'XXXXXXX..XXXXX.XXXXX.XXXXXXX..XX..XXX..XXXXXXXX..XX',
  'XX...XX..XX....XX....XX...XX..XX.XXX...XX....XX..XX',
  'XX...XX..XX....XX....XX...XX..XXXXX....XX.XX.XX..XX',
  'XX...XX..XX....XX....XX...XX..XXXXX....XX.XX.XX..XX',
  'XX...XX..XX....XX....XX...XX..XX.XXX...XX....XX..XX',
  'XXXXXXX..XX....XX....XXXXXXX..XX..XXX..XXXXXXXX..XX',
  '.XXXXXX..XX....XX.....XXXXXX..XX...XX...XXXXXX...XX'
];
/* one closed outline per shape, so nothing shows a seam when it is scaled */
function trace(rows, letters, k = 1, ox = 0, oy = 0) {
  const on = (x, y) => letters.includes(rows[y]?.[x] ?? '.'),
    next = new Map(),
    add = (a, b) => next.set(`${a}`, [...(next.get(`${a}`) || []), b]);
  rows.forEach((row, y) =>
    [...row].forEach((_, x) => {
      if (!on(x, y)) return;
      if (!on(x, y - 1)) add([x, y], [x + 1, y]);
      if (!on(x + 1, y)) add([x + 1, y], [x + 1, y + 1]);
      if (!on(x, y + 1)) add([x + 1, y + 1], [x, y + 1]);
      if (!on(x - 1, y)) add([x, y + 1], [x, y]);
    })
  );
  let d = '';
  while (next.size) {
    const start = next.keys().next().value.split(',').map(Number);
    let at = start,
      way = '';
    d += `M${at[0] * k + ox} ${at[1] * k + oy}`;
    do {
      const list = next.get(`${at}`),
        to = list.pop();
      if (!list.length) next.delete(`${at}`);
      const flat = to[1] === at[1] ? 'H' : 'V',
        value = flat === 'H' ? to[0] * k + ox : to[1] * k + oy;
      // carry on along a straight edge instead of adding a point
      if (flat === way) d = d.replace(/-?\d+$/, value);
      else d += flat + value;
      way = flat;
      at = to;
    } while (`${at}` !== `${start}`);
    d += 'Z';
  }
  return d;
}
const path = (fill, d) => `<path fill="${fill}" d="${d}"/>`;
const svg = (box, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" shape-rendering="crispEdges">${body}</svg>\n`;
/* a small PNG writer: layers are [rows, letter, colour, x, y] in cells, scaled by k */
function png(w, h, k, layers, back) {
  const W = w * k,
    H = h * k,
    rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)),
    raw = Buffer.alloc(H * (W * 4 + 1)),
    fill = (x, y, cw, ch, c) => {
      const px = Buffer.from([...rgb(c), 255]);
      for (let j = y * k; j < (y + ch) * k; j++)
        for (let i = x * k; i < (x + cw) * k; i++) px.copy(raw, j * (W * 4 + 1) + 1 + i * 4);
    };
  if (back) fill(0, 0, w, h, back);
  for (const [rows, letter, colour, ox, oy] of layers)
    rows.forEach((row, y) =>
      [...row].forEach((c, x) => letter.includes(c) && fill(x + ox, y + oy, 1, 1, colour))
    );
  const chunk = (type, data) => {
      const body = Buffer.concat([Buffer.from(type), data]),
        size = Buffer.alloc(4),
        sum = Buffer.alloc(4);
      size.writeUInt32BE(data.length);
      sum.writeUInt32BE(crc32(body));
      return Buffer.concat([size, body, sum]);
    },
    head = Buffer.alloc(13);
  head.writeUInt32BE(W, 0);
  head.writeUInt32BE(H, 4);
  head.set([8, 6], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}
const save = (name, data) => writeFile(new URL(`../assets/img/${name}`, import.meta.url), data);
const two = (face, crest, k, x = 0, y = 0) =>
  path(face, trace(MARK, 'X', k, x, y)) + path(crest, trace(MARK, 'o', k, x, y));
// each cell becomes n by n
const grow = (rows, n) =>
  rows.flatMap(row => Array(n).fill([...row].map(c => c.repeat(n)).join('')));
const word = (ink, x = 190, y = 0) => path(ink, trace(WORD, 'X', 10, x, y));
const icon = (n, x, y) => [
  [grow(MARK, n), 'X', PET, x, y],
  [grow(MARK, n), 'o', EMBER, x, y]
];
await Promise.all([
  save('mark.svg', svg('0 0 150 110', two(PET, EMBER, 10))),
  save('mark-ink.svg', svg('0 0 150 110', two(INK, INK, 10))),
  save('mark-white.svg', svg('0 0 150 110', two('#ffffff', '#ffffff', 10))),
  save('logo.svg', svg('0 0 700 110', two(PET, EMBER, 10) + word(INK))),
  save(
    'logo-on-dark.svg',
    svg(
      '-40 -40 780 190',
      path(INK, 'M-40 -40H740V150H-40Z') + two('#ffffff', EMBER, 10) + word('#ffffff')
    )
  ),
  // the icons are the header mark: two pixels a square, in the middle of 32 by 32
  save('icon.svg', svg('0 0 32 32', two(PET, EMBER, 2, 1, 5))),
  save(
    'icon-512.svg',
    svg('0 0 512 512', path('#ffffff', 'M0 0H512V512H0Z') + two(PET, EMBER, 24, 76, 124))
  ),
  save('mark.png', png(15, 11, 100, [[MARK, 'X', PET, 0, 0], [MARK, 'o', EMBER, 0, 0]])),
  save('mark-ink.png', png(15, 11, 100, [[MARK, 'Xo', INK, 0, 0]])),
  save('mark-white.png', png(15, 11, 100, [[MARK, 'Xo', '#ffffff', 0, 0]])),
  save(
    'logo.png',
    png(
      70,
      11,
      50,
      [
        [MARK, 'X', PET, 0, 0],
        [MARK, 'o', EMBER, 0, 0],
        [WORD, 'X', INK, 19, 0]
      ]
    )
  ),
  save(
    'logo-on-dark.png',
    png(
      78,
      19,
      50,
      [
        [MARK, 'X', '#ffffff', 4, 4],
        [MARK, 'o', EMBER, 4, 4],
        [WORD, 'X', '#ffffff', 23, 4]
      ],
      INK
    )
  ),
  save('icon.png', png(32, 32, 32, icon(2, 1, 5))),
  // a home screen needs a background, and room around him for rounded corners
  save('icon-512.png', png(128, 128, 4, icon(6, 19, 31), '#ffffff'))
]);
// favicon.ico holds whole multiples of the drawing, so no pixel is ever stretched
const sizes = [1, 2].map(k => [32 * k, png(32, 32, k, icon(2, 1, 5))]),
  dir = Buffer.alloc(6 + 16 * sizes.length);
dir.writeUInt16LE(1, 2);
dir.writeUInt16LE(sizes.length, 4);
let at = dir.length;
sizes.forEach(([size, data], i) => {
  const o = 6 + 16 * i;
  dir[o] = dir[o + 1] = size;
  dir.writeUInt16LE(1, o + 4);
  dir.writeUInt16LE(32, o + 6);
  dir.writeUInt32LE(data.length, o + 8);
  dir.writeUInt32LE(at, o + 12);
  at += data.length;
});
await save('../../favicon.ico', Buffer.concat([dir, ...sizes.map(([, data]) => data)]));
await save('icon-64.png', sizes[1][1]);
console.log('Drew the logo files in assets/img.');
