/* Drrakoi. Drawn from simple shapes on a 44 x 46 pixel grid; his feet touch the bottom edge.
   drawPet(ctx, state, palette)   the full pet
   drawMini(ctx, state, palette)  the small one used in the game and the scrollbar, 24 x 22
   drawBug(ctx, time, x, y)       lunch */
const PW = 44,
  PH = 46,
  FEET = 46,
  MW = 24,
  MH = 22;
const PAL = {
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
  w: '#ffffff'
};
const COLOURS = [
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
  _m = new Grid(MW, MH, 2),
  AX = 21.5;
function drawPet(ctx, s = {}, pal = PAL) {
  const g = _g,
    { t = 0, mood = 'idle', look = 0, lookY = 0, blink = false } = s,
    f = (n, r) => Math.floor(t * r) % n;
  ctx.clearRect(0, 0, PW, PH);
  g.clear();
  if (mood === 'egg' || mood === 'crack') {
    const j = mood === 'crack' ? [0, 1, 0, -1][f(4, 9)] : [1, 0, -1][f(26, 5)] || 0,
      cx = AX + j;
    g.blob(cx, 24, 11, 14.4, (x, y) => ((x - cx) / 11 + (y - 24) / 14 > 0.72 ? 'c' : 'b'), 2.15);
    for (const [x, y, r] of [
      [-4, 17, 2.4],
      [5, 21, 2],
      [-6, 27, 1.6],
      [2, 31, 2.6],
      [8, 29, 1.3],
      [1, 13, 1.2]
    ])
      g.blob(cx + x, y, r, r, 'l', 2, true);
    if (mood === 'crack') {
      let y = 23;
      for (let i = -11; i <= 11; i++) {
        y = 23 + [0, -1, -2, -1, 0, 1][(i + 12) % 6];
        if (g.get(cx + i, y)) {
          g.px(cx + i, y, 'k');
          if (Math.abs(i) < 5) {
            g.px(cx + i, y + 1, 'k');
            g.px(cx + i, y + 2, 'k');
          }
        }
      }
      if (f(5, 2))
        for (const a of [-3, 2]) {
          g.box(cx + a, 23, 2, 2, 'y');
        }
    }
    g.outline('k');
    g.paint(ctx, pal);
    return;
  }
  const is = m => mood === m,
    baby = is('baby'),
    walk = is('walk'),
    fly = is('fly'),
    sleep = is('sleep'),
    happy = is('happy'),
    fire = is('fire'),
    type = is('type'),
    eat = is('eat') && f(2, 8),
    loved = is('pet');
  const turn = walk || fly ? 2 : fire ? 1 : Math.max(-1, Math.min(1, look)),
    hop = happy ? [0, -2, -3, -2][f(4, 9)] : fly ? [-3, -4, -5, -4][f(4, 6)] : 0;
  const br = walk ? f(2, 8) : type ? f(2, 7) : sleep ? f(2, 0.9) : f(2, 1.5),
    hy = hop + br + (sleep ? 9 : 0) + (baby ? 3 : 0),
    by = hop + (baby ? 1 : 0);
  if (!baby) {
    /* tail: a curl that ends in > */
    const w = sleep ? 0 : happy || loved ? f(2, 9) : f(2, walk ? 6 : 1.6),
      P = sleep
        ? [
            [14, 34],
            [9, 36],
            [5, 35],
            [4, 33]
          ]
        : [
            [15, 32],
            [10, 34.5],
            [6, 33],
            [4 - w * 0.6, 29],
            [4.6 - w, 25.5]
          ];
    P.forEach((p, i) => {
      const q = P[Math.min(P.length - 1, i + 1)];
      for (let k = 0; k < 4; k++) {
        const u = k / 4,
          r = 3 - (i + u) * 0.48;
        g.blob(
          p[0] + (q[0] - p[0]) * u,
          by + p[1] + (q[1] - p[1]) * u,
          r,
          r,
          (x, y) => (y > by + p[1] + 1 ? 'd' : 'v'),
          2
        );
      }
    });
    const e = P[P.length - 1],
      ex = Math.round(e[0]),
      ey = Math.round(e[1] + by);
    [
      [0, -5, 1],
      [-1, -4, 3],
      [-2, -3, 5],
      [-3, -2, 7]
    ].forEach(([a, b, n]) => g.box(ex + a, ey + b, n, 1, b > -3 ? 'O' : 'o'));
    g.box(ex - 3, ey - 1, 2, 1, 'O');
    g.box(ex + 2, ey - 1, 2, 1, 'O');
    /* wings */
    if (!sleep)
      for (const m of [0, 1]) {
        const u = fly ? [0, 7, 11, 7][f(4, 10)] : happy ? [0, 2][f(2, 9)] : 0,
          X = x => (m ? 43 - x : x),
          q = [
            [15, 29],
            [14, 23],
            [8, 17 + u],
            [2, 16 + u * 1.5],
            [4, 20 + u],
            [2.5, 23 + u],
            [6.5, 24 + u * 0.8],
            [8, 28 + u * 0.5],
            [12, 27.5]
          ].map(([x, y]) => [X(x) + (m ? 0.5 : 0), y + by]);
        g.poly(q, 'o');
        g.line(X(14), 23 + by, X(8), 17.4 + u + by, 'O');
        g.line(X(8), 17.4 + u + by, X(3), 16.4 + u * 1.5 + by, 'O');
        g.line(X(9), 18.5 + u + by, X(8), 26 + u * 0.6 + by, 'O');
      }
  }
  /* body */
  const bw = baby ? 5.6 : sleep ? 9.4 : 7,
    bh = baby ? 5.6 : sleep ? 5 : 8,
    bcy = 37 - bh + by - (fly ? 1 : 0);
  const step = walk ? f(4, 8) : -1,
    foot = (x, up) => {
      g.blob(x, 36.4 + by - up, 3.6, 2, 'd', 2.4);
      g.px(x + 1 + (turn > 0 ? 1 : 0), 37 + by - up, 'h');
      g.px(x - 1 + (turn > 0 ? 1 : 0), 37 + by - up, 'h');
    };
  g.blob(
    AX,
    bcy,
    bw,
    bh,
    (x, y) => ((x - AX) / bw + ((y - bcy) / bh) * 0.6 > 0.72 ? 'd' : 'v'),
    2.5
  );
  g.blob(
    AX + turn * 0.5,
    bcy + 1.2,
    bw - 2.6,
    bh - 1.4,
    (x, y) => ((y - by) % 3 === 0 && !baby ? 'c' : 'b'),
    2.4,
    true
  );
  foot(
    AX - (sleep ? 7 : baby ? 3.6 : 4.6) + (step === 0 ? 1 : step === 2 ? -1 : 0),
    step === 1 ? 2 : 0
  );
  foot(
    AX + (sleep ? 7 : baby ? 3.6 : 4.6) + (step === 2 ? 1 : step === 0 ? -1 : 0),
    step === 3 ? 2 : 0
  );
  if (!sleep)
    for (const m of [-1, 1]) {
      const up = happy ? -4 : 0,
        ty = type ? (f(2, 9) ^ (m > 0)) * 1.6 : 0;
      g.blob(AX + m * (type ? 4 : bw - 0.4), bcy - 1.4 + up - ty, 1.9, baby ? 1.9 : 2.7, 'd', 2.2);
    }
  /* head */
  const cy = 15 + hy,
    hr = baby ? 9 : 10.6,
    hh = baby ? 8 : 8.7,
    T = turn;
  if (!baby)
    for (const m of [0, 1]) {
      const a = (x, y, w, h, c) =>
        g.box(m ? 43 - x - w + 1 + (T > 1 ? -1 : 0) : x + (T > 1 ? 1 : 0), y + hy, w, h, c);
      a(11, 0, 4, 2, 'h');
      a(10, 1, 2, 3, 'h');
      a(7, 4, 4, 2, 'h');
      a(10, 6, 2, 3, 'h');
      a(11, 8, 3, 2, 'H');
      a(7, 5, 3, 1, 'H');
    }
  else for (const m of [0, 1]) g.box(m ? 27 : 14, 5 + hy, 3, 4, 'h');
  g.blob(
    AX,
    cy,
    hr,
    hh,
    (x, y) => {
      const q = ((x - AX) / hr) * 0.55 + (y - cy) / hh;
      return q > 0.82 ? 'd' : q < -0.78 ? 'l' : 'v';
    },
    2.9
  );
  [
    [1, 2],
    [2, 4],
    [3, 6],
    [4, 8]
  ]
    .slice(baby ? 1 : 0, 4)
    .forEach(([y, n], i) =>
      g.box(22 - n / 2 + (T > 1 ? 1 : 0), y + 2 + hy + (baby ? 2 : 0), n, 1, i > 2 ? 'O' : 'o')
    );
  /* snout, nostrils, mouth */
  const sx = AX + T * 0.8,
    sy = cy + 4.6;
  g.blob(sx, sy, baby ? 5.6 : 7, 3.6, 'l', 2.6);
  const R = Math.round;
  g.box(R(sx - 3.5), R(sy - 2), 2, 1, 'k');
  g.box(R(sx + 2.5), R(sy - 2), 2, 1, 'k');
  if (fire || eat) {
    g.blob(sx, sy + 1.8, 4.6, 2.4, 'm', 2.4);
    g.box(R(sx - 3.5), R(sy), 1, 2, 'w');
    g.box(R(sx + 3.5), R(sy), 1, 2, 'w');
    g.box(R(sx - 1.5), R(sy + 3), 4, 1, 'p');
  } else {
    const n = 4;
    g.box(R(sx - n + 0.5), R(sy + 1), n * 2, 1, 'd');
    g.px(sx - n - 0.5, sy, 'd');
    g.px(sx + n + 0.5, sy, 'd');
    g.px(sx - 2.5, sy + 2, 'w');
    g.px(sx + 2.5, sy + 2, 'w');
  }
  /* eyes: the pupil is a text cursor */
  const shut = sleep || blink,
    ey = R(cy - 5),
    dx = T > 1 ? 1 : 0;
  for (const m of [0, 1]) {
    const x = (m ? 26 : 13) + dx;
    if (happy || loved) {
      g.px(x, ey + 3, 'k');
      g.box(x + 1, ey + 2, 1, 1, 'k');
      g.box(x + 2, ey + 1, 1, 1, 'k');
      g.box(x + 3, ey + 2, 1, 1, 'k');
      g.px(x + 4, ey + 3, 'k');
    } else if (shut) g.box(x, ey + 3, 5, 1, 'k');
    else {
      g.box(x, ey, 5, 6, 'y');
      g.box(x, ey + 5, 5, 1, 'Y');
      for (const c of [
        [0, 0],
        [4, 0],
        [0, 5],
        [4, 5]
      ])
        g.px(x + c[0], ey + c[1], 'v');
      const q = x + 2 + Math.max(-1, Math.min(1, look || (T > 1 ? 1 : 0)));
      g.box(q, ey + (lookY > 0 ? 1 : 0), 1, 5, 'k');
      if (type || eat) g.box(q + (q > x + 1 ? -1 : 1), ey + 1, 1, 3, 'k');
      g.px(x + 1, ey + 1, 'w');
      if (fire) g.box(x, ey, 5, 1, 'd');
    }
  }
  if (!fire) {
    g.box(12 + dx, ey + 7, 2, 1, 'p');
    g.box(30 + dx, ey + 7, 2, 1, 'p');
  }
  g.outline('k');
  g.paint(ctx, pal);
}
function drawMini(ctx, s = {}, pal = PAL, ox = 0, oy = 0) {
  const g = _m,
    { t = 0, mood = 'run', blink = false } = s,
    f = (n, r) => Math.floor(t * r) % n;
  g.clear();
  const duck = mood === 'duck',
    air = mood === 'jump',
    run = mood === 'run',
    y = duck ? 5 : run ? f(2, 9) : 0,
    s4 = run || duck ? f(4, 12) : -1,
    open = mood === 'eat' || mood === 'fire';
  g.box(3, 12 + (duck ? 3 : 0), 4, 2, 'v');
  g.box(1, 10 + (duck ? 4 : 0) - f(2, 6), 3, 2, 'v');
  g.px(1, 8 + (duck ? 5 : 0) - f(2, 6), 'o');
  g.box(0, 9 + (duck ? 5 : 0) - f(2, 6), 3, 1, 'o');
  if (!duck) {
    const u = air ? [-3, 0, 3, 0][f(4, 14)] : 0;
    g.poly(
      [
        [7, 14],
        [6, 10],
        [2, 6 + u],
        [2, 10 + u],
        [4, 12 + u * 0.5]
      ],
      'o'
    );
  }
  g.blob(12, 14.4 + (duck ? 1 : 0), duck ? 7 : 5.2, duck ? 2.6 : 3.8, 'v', 2.6);
  g.blob(13, 15 + (duck ? 1 : 0), 3, 2.6, 'b', 2.4, true);
  g.box(8 + (s4 === 0 ? 1 : 0), 17 - (s4 === 1 || air ? 1 : 0), 4, 2, 'd');
  g.box(13 - (s4 === 2 ? 1 : 0), 17 - (s4 === 3 ? 1 : 0), 4, 2, 'd');
  for (const a of [0, 1]) {
    const x = a ? 18 : 7;
    g.box(x, y, 2, 1, 'h');
    g.box(x + (a ? 1 : 0), y, 1, 4, 'h');
    g.px(x + (a ? 2 : -1), y + 2, 'h');
  }
  g.blob(13.5, 7.5 + y, 7, 5.2, (x, q) => (q > 10 + y ? 'd' : q < 4 + y ? 'l' : 'v'), 3);
  g.box(13, 1 + y, 1, 1, 'o');
  g.box(12, 2 + y, 3, 1, 'o');
  g.box(13, 9 + y, 7, 2, 'l');
  g.px(15, 9 + y, 'k');
  g.px(18, 9 + y, 'k');
  if (open) {
    g.box(14, 11 + y, 5, 2, 'm');
    g.px(14, 11 + y, 'w');
    g.px(18, 11 + y, 'w');
  }
  for (const x of [10, 16])
    blink
      ? g.box(x, 7 + y, 3, 1, 'k')
      : (g.box(x, 5 + y, 3, 3, 'y'), g.box(x + 1, 5 + y, 1, 3, 'k'));
  g.outline('k');
  g.paint(ctx, pal, ox, oy);
}
function drawBug(c, t, x = 0, y = 0, body = '#ff6a1a', wings) {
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
