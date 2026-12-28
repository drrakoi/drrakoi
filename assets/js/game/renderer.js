import { landscape } from '../shared/landscape.js';
import { drawMini, drawBug } from '../pet/sprites.js';
import { bugLines, isNight } from '../shared/theme.js';
export class GameRenderer {
  static F = {
    A: '25755',
    B: '65656',
    C: '34443',
    D: '65556',
    E: '74647',
    F: '74644',
    G: '34553',
    H: '55755',
    I: '72227',
    J: '11152',
    K: '55655',
    L: '44447',
    M: '57755',
    N: '65555',
    O: '25552',
    P: '65644',
    Q: '25563',
    R: '65655',
    S: '34216',
    T: '72222',
    U: '55557',
    V: '55552',
    W: '55775',
    X: '55255',
    Y: '55222',
    Z: '71247',
    0: '75557',
    1: '26227',
    2: '61247',
    3: '61216',
    4: '55711',
    5: '74616',
    6: '34757',
    7: '71122',
    8: '75757',
    9: '75716',
    '.': '00002',
    ',': '00024',
    '!': '22202',
    '?': '61202',
    '+': '02720',
    '-': '00700',
    '{': '32623',
    '}': '62326'
  };
  text(s, x, y, c, k = 1, center) {
    const X = this.x;
    s = String(s).toUpperCase();
    if (center) x -= ((s.length * 4 - 1) * k) / 2;
    X.fillStyle = c;
    for (const ch of s) {
      const f = this.constructor.F[ch];
      if (f)
        for (let j = 0; j < 5; j++)
          for (let i = 0; i < 3; i++)
            if ((+f[j] >> (2 - i)) & 1)
              X.fillRect(Math.round(x + i * k), Math.round(y + j * k), k, k);
      x += 4 * k;
    }
  }
  draw() {
    if (!this.W) return;
    const X = this.x,
      { W, H, G } = this,
      C = this.o.pal(),
      p = this.p,
      R = Math.round,
      box = (x, y, w, h, c) => {
        X.fillStyle = c;
        X.fillRect(R(x), R(y), w, h);
      },
      S = this.state,
      dark = isNight(),
      sky = dark ? this.constructor.NIGHT : this.constructor.SKY,
      // words and signs that sit on the sky
      ink = dark ? '#f4efff' : C.k,
      tint = dark ? C.B : C.T,
      // lighter than the night sky, so the gaps are easy to see
      earth = dark ? '#4b378c' : C.k,
      faint = dark ? '#ffffff30' : '#16063822',
      red = dark ? '#ff5c78' : '#d6123c';
    X.setTransform(1, 0, 0, 1, 0, 0);
    box(0, 0, W, H, sky[Math.max(0, this.day - (this.wipe < 1 ? 1 : 0))]);
    if (this.wipe < 1)
      for (let y = 0; y < H; y += 6) {
        const w = this.wipe * (W + 60) - ((y * 37) % 60);
        if (w > 0) box(W - w, y, R(w) + 1, 6, sky[this.day]);
      }
    if (this.shake && !this.calm)
      X.translate(R((Math.random() - 0.5) * 4), R((Math.random() - 0.5) * 3));
    landscape(X, W, G, this.far, this.day, true, dark);
    for (const s of this.seg) {
      const y = G - (s.y || 0);
      if (s.up) {
        box(s.x, y, R(s.w), 5, C.k);
        box(s.x + 1, y + 1, R(s.w) - 2, 2, C.l);
      } else {
        box(s.x, y, R(s.w), H - y, earth);
        box(s.x + 2, y - 0, R(s.w) - 4, 1, dark ? C.B : C.v);
        this.text(s.s, s.x + 10, y + 8, '#ffffff');
      }
    }
    for (const o of this.th) {
      const y = o.sy ?? G - o.y - 9,
        x = R(o.x);
      if (o.k === 'bug' || o.k === 'fly') {
        X.save();
        X.translate(x + 13, R(y));
        X.scale(-1, 1);
        drawBug(X, this.t + o.q, 0, 0, C.o === '#ff6a1a' ? C.o : '#ff6a1a', o.k === 'fly', bugLines());
        X.restore();
      } else if (o.k === '404') {
        box(x, y, 15, 13, C.k);
        box(x + 1, y + 1, 13, 11, '#ffffff');
        this.text('404', x + 2, y + 4, '#d6123c');
      } else if (o.k === 'nan') {
        box(x + 1, y, 17, 11, '#d6123c');
        box(x, y + 1, 19, 9, '#d6123c');
        this.text('NAN', x + 4, y + 3, '#ffffff');
        if (((this.t * 6) % 2) | 0) box(x + 19, y + 5, 3, 1, '#d6123c');
      } else {
        const j = R(Math.sin(this.t * 5) * 1.5);
        this.text('{}', x, y + j - 1, tint, 2);
      }
    }
    for (const f of this.fl) {
      const k = f.t / 0.42,
        a = 5 + k * 5;
      box(f.x, f.y - a / 2, 12, R(a), C.o);
      box(f.x - 6, f.y - a / 3, 9, R(a * 0.66), '#ffb01f');
      box(f.x - 11, f.y - 1, 7, 3, '#fff3a8');
    }
    const duck = this.keys.duck && p.on,
      dead = S === 'over';
    if (!(p.inv > 0 && ((this.t * 14) | 0) % 2) || dead) {
      drawMini(
        X,
        {
          t: this.t,
          mood:
            p.mouth > 0
              ? 'eat'
              : duck
                ? 'duck'
                : p.on
                  ? S === 'pause' || dead
                    ? 'stand'
                    : 'run'
                  : 'jump',
          blink: dead || S === 'win'
        },
        C,
        R(p.x),
        R(p.y) - 20
      );
      if (p.sh) {
        this.text('{', p.x - 9, p.y - 17, tint, 3);
        this.text('}', p.x + 25, p.y - 17, tint, 3);
      }
    }
    for (const f of this.fx)
      f.s
        ? this.text(f.s, f.x, f.y, { k: ink, v: tint, o: dark ? C.o : '#b33605' }[f.c])
        : box(f.x, f.y, f.r, f.r, f.c === 'k' ? ink : C[f.c]);
    X.setTransform(1, 0, 0, 1, 0, 0);
    if (S !== 'demo') {
      for (let i = 0; i < this.maxLives; i++) {
        const c = i < this.lives ? red : faint,
          x = 8 + i * 11;
        box(x, 9, 3, 3, c);
        box(x + 4, 9, 3, 3, c);
        box(x, 11, 7, 2, c);
        box(x + 1, 13, 5, 1, c);
        box(x + 2, 14, 3, 1, c);
        box(x + 3, 15, 1, 1, c);
      }
      for (let i = 0; i < 5; i++) {
        const h = Math.max(0, Math.min(1, this.heat - i));
        box(12 + this.maxLives * 11 + i * 7, 9, 5, 7, faint);
        box(
          12 + this.maxLives * 11 + i * 7,
          9 + R((1 - h) * 7),
          5,
          R(h * 7),
          h >= 1 ? C.o : '#ffb01f'
        );
      }
      if (this.combo >= 4)
        this.text('COMBO X' + Math.min(5, 1 + ((this.combo / 4) | 0)), 8, 22, tint);
      const s = String(Math.round(this.score));
      // keep clear of the dragon in the scrollbar
      const edge = document.documentElement?.classList?.contains('rail') ? 8 + 44 / this.u : 8;
      this.text(s, W - edge - s.length * 8 + 2, 8, ink, 2);
      if (W > 280 && !(S === 'play' && this.card > 0))
        this.text(this.constructor.DAYS[this.day], W / 2, 10, ink, 1, 1);
    }
    const touch = matchMedia('(pointer:coarse)').matches;
    const mid = (a, b) => {
      const k = Math.max(1, Math.min(3, Math.floor((W - 12) / (a.length * 4)))),
        y = R(H * 0.24),
        rows = [''];
      this.text(a, W / 2, y, ink, k, 1);
      for (const w of (b || '').split(' ')) {
        const s = (rows[rows.length - 1] + ' ' + w).trim();
        if (s.length * 4 > W - 16) rows.push(w);
        else rows[rows.length - 1] = s;
      }
      rows.forEach((s, i) => {
        if (!s) return;
        const yy = y + 5 * k + 7 + i * 8;
        box(W / 2 - s.length * 2 - 3, yy - 2, s.length * 4 + 5, 9, sky[this.day]);
        this.text(s, W / 2, yy, tint, 1, 1);
      });
    };
    if (S === 'play' && this.card > 0)
      mid(
        this.constructor.DAYS[this.day],
        this.day === 4 ? 'NEVER SHIP ON A FRIDAY' : this.day ? '' : 'MAKE IT TO THE WEEKEND'
      );
    if (S === 'pause') mid('PAUSED', touch ? 'TAP TO GO ON' : 'SPACE TO GO ON');
    if (S === 'demo') mid('READY?', touch ? 'TAP TO START' : 'CLICK TO START');
    if (dead)
      mid(
        this.record
          ? 'NEW BEST ' + this.total
          : this.constructor.DAYS[this.day].split(',')[0] + ' WON',
        this.eaten + ' BUGS EATEN. ' + (touch ? 'TAP' : 'SPACE') + ' TO TRY AGAIN'
      );
    if (S === 'win')
      mid('WEEKEND!', this.eaten + ' BUGS EATEN. SCORE ' + this.total + '. HE CAN SLEEP NOW');
  }
}
