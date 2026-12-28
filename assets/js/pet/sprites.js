/* Drrakoi. Drawn from simple shapes on a 44 x 46 pixel grid; his feet touch the bottom edge.
   drawPet(ctx, state, palette)   the full pet
   drawMini(ctx, state, palette)  the small one used in the game and the scrollbar, 24 x 22
   drawFace, drawHead             just the head, small and big
   drawSerpent, drawEmber         his long body, and the fire at the end of it
   drawBug(ctx, time, x, y)       lunch */
export const PW = 44,
  PH = 46,
  FEET = 46,
  MW = 24,
  MH = 22;
export const PAL = {
  k: '#160638',
  v: '#6a35f2',
  d: '#4417b8',
  l: '#9068ff',
  b: '#fff0c4',
  c: '#ffcf5e',
  h: '#ffe9b0',
  H: '#e0a93a',
  o: '#ff6a1a',
  O: '#cf3f06',
  y: '#ffd92e',
  Y: '#ffa800',
  p: '#ff8ab5',
  m: '#8c1038',
  w: '#ffffff',
  s: '#eef1ff',
  S: '#b3bdf0'
};
export const COLOURS = [
  ['Violet', {}],
  ['Leaf', { v: '#1f9d5b', d: '#0d6a3b', l: '#5fcf8f', o: '#ffb01f', O: '#d97d00' }],
  ['Ember', { v: '#ee3f22', d: '#a81f0a', l: '#ff7a5c', o: '#ffb01f', O: '#e07a00', p: '#ffc09c' }],
  ['Sea', { v: '#1b84e8', d: '#0c559f', l: '#63b3ff', o: '#ff5f8f', O: '#c92f60' }]
];
/* a tiny canvas made of letters: each cell holds the name of a colour */
class Grid {
  constructor(w, h, top = 0) {
    this.w = w;
    this.h = h;
    this.top = top;
    this.a = new Array(w * h).fill('');
  }
  clear() {
    this.a.fill('');
  }
  px(x, y, c) {
    x = Math.round(x);
    y = Math.round(y) + this.top;
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.a[y * this.w + x] = c;
  }
  get(x, y) {
    x = Math.round(x);
    y = Math.round(y) + this.top;
    return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.a[y * this.w + x] : '';
  }
  box(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c);
  }
  /* superellipse: n = 2 is round, higher is squarer */
  blob(cx, cy, rx, ry, c, n = 2.6, on) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (
          Math.abs((x - cx) / rx) ** n + Math.abs((y - cy) / ry) ** n <= 1 &&
          (!on || this.get(x, y))
        )
          this.px(x, y, typeof c === 'function' ? c(x, y) : c);
  }
  poly(p, c) {
    const ys = p.map(q => q[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++)
      for (let x = 0; x < this.w; x++) {
        let on = false;
        for (let i = 0, j = p.length - 1; i < p.length; j = i++)
          if (
            p[i][1] > y + 0.01 !== p[j][1] > y + 0.01 &&
            x < ((p[j][0] - p[i][0]) * (y + 0.01 - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]
          )
            on = !on;
        if (on) this.px(x, y, c);
      }
  }
  line(x0, y0, x1, y1, c) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.px(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
  }
  outline(c) {
    const o = this.a.slice();
    for (let y = -this.top; y < this.h - this.top; y++)
      for (let x = 0; x < this.w; x++)
        if (
          !this.get(x, y) &&
          (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1))
        )
          o[(y + this.top) * this.w + x] = c;
    this.a = o;
  }
  paint(ctx, pal, ox = 0, oy = 0) {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w;) {
        const c = this.a[y * this.w + x];
        let n = 1;
        while (x + n < this.w && this.a[y * this.w + x + n] === c) n++;
        if (c) {
          ctx.fillStyle = pal[c];
          ctx.fillRect(ox + x, oy + y, n, 1);
        }
        x += n;
      }
  }
}
const _g = new Grid(PW, PH, 6),
  _m = new Grid(MW, MH, 2);
/* His face is the logo, {|..|}: brace horns, bar eyes, dot nostrils. Left half only, the right one mirrors it. */
const HEAD = [
  '....hhhhhh.....',
  '...hhhhhhh.....',
  '...hhhHHH.....o',
  '...hhhH.......o',
  '...hhhH.....ooo',
  '...hhhH.....oOO',
  '...HHHvvvvvvvvv',
  '...vvlllllvvvdv',
  '...vvvvvvvvvvvd',
  '.vvvvvvvvvvvvvv',
  'vvvvvvvvvvvvvvv',
  'vllvvvvvvvvvvvv',
  'dvvvvvvvvvvvvvv',
  '.dddvvvvvvvvvvv',
  '...vvvvvvvvvvvv',
  '...vvvvllllllll',
  '...vvvlllllllll',
  '...dvvlllllllll',
  '...dvvlllllllll',
  '...dddbbbbbbbbb',
  '....ddbbbbbbbbb',
  '......ddbbbbbbb'
];
const HX = 11; // left edge of the head
const stamp = (g, rows, x, y) =>
  rows.forEach((row, j) =>
    [...row].forEach((c, i) => {
      if (c === '.') return;
      g.px(x + i, y + j, c);
      g.px(x + row.length * 2 - 1 - i, y + j, c);
    })
  );
/* a tapering body part that follows a path */
const tube = (g, path, r0, r1, c) => {
  const n = path.length - 1;
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 5; k++) {
      const u = k / 5,
        r = r0 + ((r1 - r0) * (i + u)) / n;
      g.blob(
        path[i][0] + (path[i + 1][0] - path[i][0]) * u,
        path[i][1] + (path[i + 1][1] - path[i][1]) * u,
        r,
        r,
        c,
        2
      );
    }
};
/* The fire on his tail: three licks that sway, a hot core, and a spark that gets away. */
const FLAMES = [
  [
    '...o...',
    '..oo...',
    '..ooo..',
    '.ooYoo.',
    '.oYYYo.',
    'ooYyYoo',
    'oYyyyYo',
    '.oYbYo.',
    '..oyo..'
  ],
  [
    '..o....',
    '..oo.o.',
    '.ooooo.',
    '.oYYoo.',
    'ooYYYo.',
    'oYYyYoo',
    'oYyyyYo',
    '.oYbYo.',
    '..oyo..'
  ],
  [
    '....o..',
    '.o.oo..',
    '.ooooo.',
    '.ooYYo.',
    '.oYYYoo',
    'ooYyYYo',
    'oYyyyYo',
    '.oYbYo.',
    '..oyo..'
  ]
];
function drawFlame(g, x, y, t, big) {
  const n = [0, 1, 0, 2][Math.floor(t * 8) % 4],
    rows = FLAMES[n];
  rows.forEach((row, j) =>
    [...row].forEach((c, i) => c !== '.' && g.px(x - 3 + i, y - rows.length + 1 + j, c))
  );
  if (big) g.box(x, y - 10, 1, 2, 'o');
  const rise = Math.floor(t * 6) % 9;
  if (rise < 5) g.px(x + (n === 2 ? 2 : -1), y - 11 - rise, rise < 3 ? 'Y' : 'o');
}
function drawEgg(g, mood, f) {
  const cx = 21.5 + (mood === 'crack' ? [0, 1, 0, -1][f(4, 9)] : [1, 0, -1][f(26, 5)] || 0);
  g.blob(cx, 24, 11, 14.4, (x, y) => ((x - cx) / 11 + (y - 24) / 14 > 0.72 ? 'c' : 'b'), 2.15);
  // scales instead of spots
  for (const [x, y] of [
    [-5, 16],
    [3, 13],
    [6, 21],
    [-2, 22],
    [-7, 28],
    [3, 30],
    [8, 29]
  ]) {
    g.box(Math.round(cx + x) - 1, y, 3, 1, 'l');
    g.box(Math.round(cx + x) - 1, y + 1, 3, 1, 'v');
    g.px(Math.round(cx + x), y + 2, 'v');
  }
  if (mood !== 'crack') return;
  for (let i = -11; i <= 11; i++) {
    const y = 23 + [0, -1, -2, -1, 0, 1][(i + 12) % 6];
    if (!g.get(cx + i, y)) continue;
    g.px(cx + i, y, 'k');
    if (Math.abs(i) < 6) g.box(cx + i, y + 1, 1, 4, 'k');
  }
  // two bars look out
  if (f(5, 2)) for (const a of [-3, 2]) g.box(cx + a, 23, 2, 3, 's');
}
export function drawPet(ctx, s = {}, pal = PAL) {
  const g = _g,
    { t = 0, mood = 'idle', look = 0, lookY = 0, blink = false } = s,
    f = (n, r) => Math.floor(t * r) % n,
    is = m => mood === m;
  ctx.clearRect(0, 0, PW, PH);
  g.clear();
  if (is('egg') || is('crack')) {
    drawEgg(g, mood, f);
    g.outline('k');
    g.paint(ctx, pal);
    return;
  }
  const baby = is('baby'),
    walk = is('walk'),
    fly = is('fly'),
    sleep = is('sleep'),
    happy = is('happy'),
    fire = is('fire'),
    type = is('type'),
    loved = is('pet'),
    landing = is('land'),
    open = fire || (is('eat') && f(2, 8)),
    step = walk ? f(4, 8) : -1;
  const hop = happy ? [0, -2, -3, -2][f(4, 9)] : fly ? [-3, -4, -5, -4][f(4, 6)] : 0,
    nod = walk ? f(2, 8) : type ? f(2, 7) : sleep ? f(2, 0.9) : f(2, 1.5),
    hy = hop + nod + (sleep ? 14 : landing ? 4 : baby ? 6 : 0) - 1,
    turn = walk || fly || fire ? 1 : Math.max(-1, Math.min(1, look)),
    cx = HX + 14.5;
  if (baby) {
    /* still wearing the shell */
    g.blob(cx, 32, 10, 7.4, (x, y) => (x - cx + (y - 32) > 6 ? 'c' : 'b'), 2.4);
    for (const x of [-4, 3]) g.box(Math.round(cx) + x + (f(2, 4) ? 0 : 1), 34, 2, 2, 'l');
  } else if (sleep) {
    /* curled round himself */
    tube(g, [[34, 35], [24, 35.4], [14, 35.4], [7, 34], [4.4, 29], [7, 25]], 3.6, 1.5, 'v'); // prettier-ignore
    g.box(6, 21, 3, 3, 'o');
    g.box(7, 20, 1, 3, 'y');
  } else {
    /* a serpent's tail, ending in an ember */
    const w = happy || loved ? f(2, 9) : f(2, walk ? 6 : 1.6),
      b = hop,
      tail = fly
        ? [[22, 33], [14, 36], [7, 35.6], [4, 32], [6 - w, 27.6]] // prettier-ignore
        : [[22, 35.6], [15, 36.6], [8, 35.8], [3.6, 32], [5.4, 28], [7, 25], [5.4 - w, 22]]; // prettier-ignore
    tube(
      g,
      tail.map(([x, y]) => [x, y + b]),
      3.3,
      1.1,
      (x, y) => (y > 37 + b ? 'd' : 'v')
    );
    const [ex, ey] = tail[tail.length - 1].map(Math.round);
    drawFlame(g, ex, ey + b, t, happy || fire);
    /* wings far too small for him; they only open up in the air */
    if (fly) {
      const u = [-7, -1, 6, -1][f(4, 10)];
      for (const m of [-1, 1]) {
        const X = x => cx + m * x;
        g.poly(
          [
            [X(4), 25 + b],
            [X(11), 21 + u + b],
            [X(17.5), 20 + u * 1.4 + b],
            [X(16), 26 + u + b],
            [X(12), 26 + u * 0.7 + b],
            [X(9), 30 + u * 0.4 + b],
            [X(4), 31 + b]
          ],
          'o'
        );
        g.line(X(4), 25 + b, X(11), 21 + u + b, 'O');
        g.line(X(11), 21 + u + b, X(17), 20 + u * 1.4 + b, 'O');
      }
    } else {
      const u = happy ? f(2, 9) * 2 : f(2, 2);
      g.poly(
        [
          [21, 26 + hop],
          [15, 22 - u + hop],
          [10, 22 - u + hop],
          [12, 26 - u + hop],
          [12, 29 + hop],
          [16, 29 + hop],
          [20, 32 + hop]
        ],
        'o'
      );
      g.line(20, 26 + hop, 11, 22 - u + hop, 'O');
    }
    /* upright front with a plated belly */
    const top = 18 + (landing ? 4 : 0);
    g.blob(
      cx,
      (top + 38) / 2 + hop,
      landing ? 8.6 : 7,
      (38 - top) / 2,
      (x, y) => (x - cx + (y - 29) * 0.3 > 5 ? 'd' : 'v'),
      2.8
    );
    g.blob(cx + 1, 29 + hop, 4, 8, (x, y) => ((y - hop) % 3 === 0 ? 'c' : 'b'), 3, true);
    for (const m of [0, 1]) {
      const lift = step === (m ? 3 : 1) ? 2 : 0,
        x = 18 + m * 9 + (step === (m ? 2 : 0) ? 1 : 0) + (landing ? (m ? 1 : -1) : 0);
      g.box(x, 36 + hop - lift, 6, 3, 'v');
      g.box(x, 38 + hop - lift, 6, 1, 'd');
      for (const c of [1, 3, 5]) g.px(x + c, 38 + hop - lift, 'h');
    }
    /* little arms */
    for (const m of [-1, 1]) {
      const y = 27 + hop - (happy ? 3 : 0) - (type ? (f(2, 9) ^ (m > 0 ? 1 : 0)) * 2 : 0),
        x = Math.round(cx + m * (type ? 5 : 6.5)) - 1;
      g.box(x, y, 3, 3, 'd');
      g.px(x + 1 + (m > 0 ? 0 : 1), y + 3, 'h');
    }
  }
  /* head */
  stamp(g, baby ? HEAD.map((r, i) => (i < 3 ? r.replace(/[hH]/g, '.') : r)) : HEAD, HX, hy + 1);
  const y0 = hy + 1,
    face = HX + turn;
  for (const x of [11, 18]) g.box(face + x, y0 + 16, 1, 2, 'k');
  if (open) {
    g.box(face + 10, y0 + 19, 10, 4, 'm');
    g.box(face + 11, y0 + 19, 1, 2, 'w');
    g.box(face + 18, y0 + 19, 1, 2, 'w');
    g.box(face + 13, y0 + 22, 4, 1, 'p');
  } else {
    g.box(face + 8, y0 + 19, 14, 1, 'k');
    g.px(face + 7, y0 + 18, 'k');
    g.px(face + 22, y0 + 18, 'k');
    for (const x of [9, 19]) g.box(face + x, y0 + 20, 2, 1, 'w');
  }
  /* silver eyes, with a bar for a pupil */
  for (const m of [0, 1]) {
    const x = face + (m ? 19 : 6),
      y = y0 + 8;
    if (happy || loved) {
      g.box(x, y + 4, 1, 2, 'k');
      g.box(x + 1, y + 3, 3, 1, 'k');
      g.box(x + 4, y + 4, 1, 2, 'k');
    } else if (sleep || blink) g.box(x, y + 4, 5, 1, 'k');
    else {
      g.box(x, y, 5, 7, 's');
      g.box(x, y + 5, 5, 2, 'S');
      g.px(x, y, 'v');
      g.px(x + 4, y + 6, 'v');
      const px = x + 1 + (look > 0 || walk || fly ? 1 : look < 0 ? -1 : 0);
      g.box(px, y + (lookY ? 1 : 0), 3, 6, 'k');
      g.box(px, y + (lookY ? 2 : 1), 1, 2, 'w');
      if (fire) g.line(x - 1, y - (m ? 0 : 1) + 0, x + 5, y - (m ? 1 : 0), 'k');
    }
  }
  g.outline('k');
  g.paint(ctx, pal);
}
const MINI = ['..hhh..', '..hh...o', '..hH..oo', '..vvvvvv', '..vvvvvv', 'vvvvvvvv', 'dvvvvvvv', '..vvvvvl', '..vvvvll', '..dvvvll', '...dddbb']; // prettier-ignore
/* the logo, one pixel for each of its squares */
function miniFace(g, x0, y, { blink, open, happy }) {
  MINI.forEach((row, j) =>
    [...row].forEach((c, i) => {
      if (c === '.') return;
      g.px(x0 + i, j + y, c);
      g.px(x0 + 14 - i, j + y, c);
    })
  );
  for (const x of [x0 + 4, x0 + 10])
    if (blink) g.box(x - 1, 6 + y, 2, 1, 'k');
    else if (happy) {
      g.box(x - 1, 5 + y, 2, 1, 'k');
      g.px(x - 2, 6 + y, 'k');
      g.px(x + 1, 6 + y, 'k');
    } else {
      g.box(x - 1, 4 + y, 2, 3, 's');
      g.box(x, 4 + y, 1, 3, 'k');
    }
  g.px(x0 + 6, 8 + y, 'k');
  g.px(x0 + 9, 8 + y, 'k');
  if (open) {
    g.box(x0 + 5, 10 + y, 5, 2, 'm');
    g.px(x0 + 5, 10 + y, 'w');
    g.px(x0 + 9, 10 + y, 'w');
  }
}
export function drawMini(ctx, s = {}, pal = PAL, ox = 0, oy = 0) {
  const g = _m,
    { t = 0, mood = 'run', blink = false } = s,
    f = (n, r) => Math.floor(t * r) % n;
  g.clear();
  const duck = mood === 'duck',
    air = mood === 'jump',
    run = mood === 'run',
    y = duck ? 6 : run ? f(2, 9) : 0,
    s4 = run || duck ? f(4, 12) : -1,
    open = mood === 'eat' || mood === 'fire',
    wag = f(2, 6);
  /* tail and ember */
  const ty = duck ? 15 : 13;
  g.box(4, ty + 1, 7, 3, 'v');
  g.box(2, ty - 1 - wag, 3, 4, 'v');
  [
    ['..o..', '.oo..', '.oYo.', 'oYyYo', '.oyo.'],
    ['.o...', '.oo..', '.oYoo', 'oYyYo', '.oyo.']
  ][Math.floor(t * 8) % 2].forEach((row, j) =>
    [...row].forEach((c, i) => c !== '.' && g.px(i, ty - 6 - wag + j, c))
  );
  /* body, belly, feet */
  g.box(9, duck ? 14 : 10, 9, duck ? 5 : 8, 'v');
  g.box(13, 12, 4, 6, 'b');
  g.box(13, 14, 4, 1, 'c');
  g.box(9 + (s4 === 0 ? 1 : 0), 17 - (s4 === 1 || air ? 1 : 0), 4, 2, 'd');
  g.box(14 - (s4 === 2 ? 1 : 0), 17 - (s4 === 3 ? 1 : 0), 4, 2, 'd');
  if (!duck) {
    const u = air ? [-4, 0, 3, 0][f(4, 14)] : 0;
    g.poly(
      [
        [10, 12],
        [4, 9 + u],
        [5, 12 + u * 0.5],
        [10, 15]
      ],
      'o'
    );
  }
  miniFace(g, 7, y, { blink, open });
  g.outline('k');
  g.paint(ctx, pal, ox, oy);
}
/* Only his head. FACE is the small one, HEAD the big one for stamps and portraits. */
export const FW = 17,
  FH = 14;
const _f = new Grid(FW, FH);
export function drawFace(ctx, s = {}, pal = PAL, ox = 0, oy = 0) {
  _f.clear();
  miniFace(_f, 1, 1, s);
  _f.outline('k');
  _f.paint(ctx, pal, ox, oy);
}
export const BW = 32,
  BH = 25;
const _b = new Grid(BW, BH);
export function drawHead(ctx, pal = PAL, ox = 0, oy = 0) {
  const g = _b;
  g.clear();
  stamp(g, HEAD, 1, 1);
  for (const x of [12, 19]) g.box(x, 17, 1, 2, 'k');
  g.box(9, 20, 14, 1, 'k');
  g.px(8, 19, 'k');
  g.px(23, 19, 'k');
  for (const x of [10, 20]) g.box(x, 21, 2, 1, 'w');
  for (const x of [7, 20]) {
    g.box(x, 9, 5, 7, 's');
    g.box(x, 14, 5, 2, 'S');
    g.px(x, 9, 'v');
    g.px(x + 4, 15, 'v');
    g.box(x + 1, 9, 3, 6, 'k');
    g.box(x + 1, 10, 1, 2, 'w');
  }
  g.outline('k');
  g.paint(ctx, pal, ox, oy);
}
/* the fire on the end of a tail; up is -1 for a tail that hangs down */
export function drawEmber(ctx, x, y, t, pal = PAL, up = 1) {
  const rows = FLAMES[[0, 1, 0, 2][Math.floor(t * 8) % 4]];
  rows.forEach((row, j) =>
    [...row].forEach((c, i) => {
      if (c === '.') return;
      ctx.fillStyle = pal[c];
      ctx.fillRect(Math.round(x) - 3 + i, Math.round(y) - (rows.length - 1 - j) * up, 1, 1);
    })
  );
}
/* All the dragon between a tail and a head: a long body that sways, drawn row by row.
   tail and head are y positions, so he can hang, climb or stand. */
export function drawSerpent(ctx, o, pal = PAL) {
  const { x, tail, head, r = 3, wave = 3, t = 0, belly = false, taper = 1, still = 14 } = o,
    n = Math.abs(Math.round(head) - Math.round(tail)),
    way = head > tail ? 1 : -1,
    rows = [];
  for (let d = 0; d <= n; d++) {
    const y = Math.round(tail) + d * way,
      rad = taper ? Math.round(1 + (r - 1) * Math.min(1, d / (r * 9))) : r,
      sway = wave * Math.min(1, (n - d) / still) * Math.sin(d * 0.14 - t * 3.2);
    rows.push([Math.round(x + sway), y, rad, d]);
  }
  ctx.fillStyle = pal.k;
  for (const [cx, y, w] of rows) ctx.fillRect(cx - w - 1, y, w * 2 + 3, 1);
  for (const [cx, y, w, d] of rows) {
    // fins down his back
    if (!belly && w > 1 && d % 11 < 4) {
      ctx.fillStyle = pal.k;
      ctx.fillRect(cx - w - 3, y, 3, 1);
      if (d % 11 > 0 && d % 11 < 3) {
        ctx.fillStyle = pal.o;
        ctx.fillRect(cx - w - 2, y, 2, 1);
      }
    }
    ctx.fillStyle = pal.v;
    ctx.fillRect(cx - w, y, w * 2 + 1, 1);
    ctx.fillStyle = pal.d;
    ctx.fillRect(cx + w, y, 1, 1);
    if (belly) {
      ctx.fillStyle = d % 3 ? pal.b : pal.c;
      ctx.fillRect(cx - 1, y, 3, 1);
    } else if (w > 1) {
      ctx.fillStyle = pal.l;
      ctx.fillRect(cx - w, y, 1, 1);
    }
  }
}
export function drawBug(c, t, x = 0, y = 0, body = '#ff6a1a', wings) {
  const q = (a, d, w, h, f) => {
      c.fillStyle = f;
      c.fillRect(x + a, y + d, w, h);
    },
    f = Math.floor(t * 9) % 2,
    k = '#160638';
  if (wings) q(3, Math.floor(t * 16) % 2 ? -3 : -1, 5, 2, '#b9a6ff');
  q(2, 1, 7, 6, k);
  q(1, 2, 9, 4, k);
  q(2, 2, 7, 4, body);
  q(5, 2, 1, 4, k);
  q(9, 3, 3, 3, k);
  q(10, 4, 1, 1, '#fff');
  q(11, 1, 1, 2, k);
  q(12, 0, 1, 1, k);
  q(2 + f, 7, 1, 2, k);
  q(5 - f, 7, 1, 2, k);
  q(8 + f, 7, 1, 2, k);
}
