/* Survive the week. A small runner that needs nothing but a canvas, so it also works on the 404 page and offline.
   Jump: Space, W or Up (again in the air to flap, hold to glide). Move: A D or Left Right.
   Duck, or dive from the air: S or Down. Fire: F, X or Enter. Pause: P or Esc. */
class BugRun {
  constructor(canvas, o = {}) {
    this.cv = canvas;
    this.x = canvas.getContext('2d');
    this.o = { pal: () => PAL, onKey() {}, onState() {}, full: false, ...o };
    this.keys = {};
    this.best = 0;
    try {
      this.best = +localStorage.getItem('drrakoi-week') || 0;
    } catch {}
    this.reset('demo');
    new ResizeObserver(() => this.size()).observe(canvas);
    this.size();
    this.seen = true;
    new IntersectionObserver(
      ([e]) => {
        this.seen = e.intersectionRatio > 0.35;
        if (!this.seen) this.pause(true);
      },
      { threshold: [0, 0.35, 0.7] }
    ).observe(canvas);
    canvas.addEventListener('pointerdown', e => {
      e.preventDefault();
      canvas.focus({ preventScroll: true });
      if (this.state === 'play') e.pointerType === 'mouse' ? this.fire() : this.press('jump');
      else this.go();
    });
    canvas.addEventListener('pointerup', () => this.release('jump'));
    const map = {
        ' ': 'jump',
        ArrowUp: 'jump',
        w: 'jump',
        ArrowDown: 'duck',
        s: 'duck',
        ArrowLeft: 'left',
        a: 'left',
        ArrowRight: 'right',
        d: 'right',
        f: 'fire',
        x: 'fire',
        Enter: 'fire'
      },
      of = e => map[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input,textarea') || !this.seen)
        return;
      const a = of(e),
        mine =
          document.activeElement === canvas ||
          (this.o.full && document.activeElement === document.body);
      if (this.state === 'play') {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
          this.pause();
          return;
        }
        if (!a) return;
        if (e.target.closest?.('a') && e.key === 'Enter') return;
        e.preventDefault();
        if (!e.repeat) this.press(a);
      } else if (
        ((a === 'jump' && e.key !== 'ArrowUp') || e.key === 'Enter') &&
        !e.repeat &&
        (mine || (this.played && document.activeElement === document.body))
      ) {
        e.preventDefault();
        if (this.t - this.endT > 0.7 || this.state !== 'over') this.go();
      }
    });
    addEventListener('keyup', e => {
      const a = of(e);
      if (a) this.release(a);
    });
    addEventListener('blur', () => {
      this.keys = {};
      this.pause(true);
    });
    let last = performance.now();
    const loop = n => {
      const dt = Math.min(0.04, (n - last) / 1000);
      last = n;
      if (!document.hidden && this.seen) {
        this.step(dt);
        this.draw();
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  size() {
    const h = this.cv.clientHeight,
      w = this.cv.clientWidth;
    if (!w || !h) return;
    this.u = Math.max(2, Math.round(h / 118));
    this.W = Math.ceil(w / this.u);
    this.H = Math.ceil(h / this.u);
    this.cv.width = this.W;
    this.cv.height = this.H;
    this.G = this.H - 21;
  }
  set(s) {
    this.state = s;
    this.o.onState(s, this);
  }
  go() {
    if (this.state === 'pause') {
      this.set('play');
      return;
    }
    this.played = true;
    this.reset('play');
    SND.hi();
  }
  pause(auto) {
    if (this.state === 'play') {
      this.keys = {};
      this.set('pause');
    } else if (this.state === 'pause' && !auto) this.set('play');
  }
  reset(state) {
    Object.assign(this, {
      t: 0,
      run: 0,
      p: { x: 42, y: 0, vy: 0, on: true, air: 0, inv: 0, sh: 0, mouth: 0 },
      lives: 3,
      heat: 3,
      score: 0,
      eaten: 0,
      combo: 0,
      comboT: 0,
      day: 0,
      card: state === 'play' ? 2 : 0,
      wipe: 1,
      seg: [],
      th: [],
      fl: [],
      fx: [],
      shake: 0,
      endT: 0,
      end: -20
    });
    this.seg.push({ x: -20, w: 260, s: 'HERE WE GO' });
    this.end = 240;
    this.n = 0;
    this.set(state);
  }
  press(a) {
    if (this.keys[a]) return;
    this.keys[a] = true;
    this.o.onKey(a, true);
    if (this.state !== 'play') return;
    const p = this.p;
    if (a === 'jump') {
      if (p.on || p.cy > 0) {
        p.vy = -168;
        p.on = false;
        p.cy = 0;
        p.air = 1;
        this.dust(p.x + 8, p.y);
        SND.hop();
      } else if (p.air < 2) {
        p.vy = -142;
        p.air = 2;
        SND.flap();
        this.puff(p.x + 4, p.y - 6, 'o');
      }
    }
    if (a === 'duck' && !p.on) {
      p.vy = 290;
      p.dive = true;
    }
    if (a === 'fire') this.fire();
  }
  release(a) {
    if (!this.keys[a]) return;
    this.keys[a] = false;
    this.o.onKey(a, false);
    if (a === 'jump' && this.p.vy < -70) this.p.vy = -70;
  }
  fire() {
    if (this.state !== 'play') return;
    if (this.heat < 1) {
      this.say('NO HEAT', 'k');
      SND.tick();
      return;
    }
    this.heat--;
    this.fl.push({ x: this.p.x + 20, y: this.p.y - (this.keys.duck && this.p.on ? 6 : 10), t: 0 });
    this.p.mouth = 0.3;
    SND.fire();
  }
  say(s, c = 'v') {
    this.fx.push({ s, x: this.p.x + 2, y: this.p.y - 26, t: 0, c });
  }
  puff(x, y, c, n = 5) {
    for (let i = 0; i < n; i++)
      this.fx.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 90,
        vy: -Math.random() * 80,
        t: 0,
        c,
        r: 1 + ((Math.random() * 2) | 0)
      });
  }
  dust(x, y) {
    this.puff(x, y - 1, 'l', 3);
  }
  static LINES = [
    'ASK WHY FIRST',
    'DRAW IT TWICE',
    'MAKE IT SIMPLE',
    'SAY NO KINDLY',
    'NAME THINGS WELL',
    'TEST IT TIRED',
    'SHIP IT SMALL',
    'LISTEN MORE',
    'DELETE MORE',
    'SLEEP ON IT',
    'FIX IT PROPERLY',
    'KEEP IT WARM',
    'TRY IT ON A PHONE'
  ];
  static DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY, 5 PM'];
  static SKY = ['#ffffff', '#fff4cf', '#dff2ff', '#ece4ff', '#ffdfd0'];
  /* the road ahead: each stretch is one line of advice, with a pattern on it */
  build() {
    const d = this.day,
      r = Math.random,
      x = this.end + (this.n ? 20 + r() * (14 + d * 6) : 0),
      s = BugRun.LINES[this.n % BugRun.LINES.length],
      k = this.n++ % 7 === 6 ? 6 : (r() * (d < 1 ? 4 : 6)) | 0,
      w = 150 + r() * 70,
      add = (k, dx, y = 0, o = {}) => this.th.push({ k, x: x + dx, y, q: r() * 6, ...o });
    if (x - this.end > 12)
      for (let i = 0; i < 3; i++)
        this.th.push({
          k: 'fly',
          x: this.end + ((x - this.end) * (i + 0.5)) / 3 - 6 + (i - 1) * 9,
          y: 34 - Math.abs(i - 1) * 7,
          q: i
        });
    this.seg.push({ x, w, s });
    if (k === 0) for (let i = 0; i < 4; i++) add('bug', 50 + i * 24);
    else if (k === 1) {
      add('404', 80);
      add('fly', 80, 40);
      add('bug', 122);
    } else if (k === 2) {
      add('nan', 84, 14);
      add('bug', 80);
      add('bug', 108);
    } else if (k === 3) {
      this.seg.push({ x: x + 46, w: 78, y: 36, up: 1 });
      for (let i = 0; i < 3; i++) add('bug', 54 + i * 22, 36);
      add('404', 90);
    } else if (k === 4) {
      add('404', 56);
      add('404', 56, 14);
      add('bug', 112);
      add('fly', 58, 48);
    } else if (k === 5) {
      add('404', 48);
      add('nan', 118, 14);
      add('bug', 86);
    } else {
      this.seg.push({ x: x + 40, w: 60, y: 34, up: 1 });
      add('gift', 62, 36);
      add('bug', 100);
      add('bug', 122);
    }
    this.end = x + w;
  }
  hurt(fell) {
    const p = this.p;
    if (this.state === 'demo') return;
    if (!fell && p.inv > 0) return;
    if (p.sh && !fell) {
      p.sh = 0;
      p.inv = 1.2;
      SND.smash();
      this.say('PHEW');
      return;
    }
    this.lives--;
    this.combo = 0;
    this.shake = 0.3;
    p.inv = 1.8;
    SND.hit();
    this.puff(p.x + 10, p.y - 10, 'k', 8);
    if (this.lives <= 0) {
      this.finish('over');
      return;
    }
  }
  finish(s) {
    this.endT = this.t;
    this.total = Math.round(this.score);
    this.record = this.total > this.best;
    this.best = Math.max(this.best, this.total);
    try {
      localStorage.setItem('drrakoi-week', this.best);
    } catch {}
    this.set(s);
    if (s === 'win') {
      this.th = [];
      SND.win();
    }
  }
  step(dt) {
    this.t += dt;
    const S = this.state,
      p = this.p;
    this.fx = this.fx.filter(f => (f.t += dt) < (f.s ? 0.9 : 0.5));
    for (const f of this.fx) {
      if (f.s) f.y -= 22 * dt;
      else {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.vy += 260 * dt;
      }
    }
    if (S === 'pause' || S === 'over' || S === 'win') return;
    const demo = S === 'demo',
      K = this.keys;
    this.run += dt;
    if (!demo) {
      const d = Math.min(4, (this.run / 22) | 0);
      if (d !== this.day) {
        this.day = d;
        this.card = 2;
        this.wipe = 0;
        this.heat = Math.min(5, this.heat + 1);
        SND.day();
      }
      if (this.run > 110) {
        this.finish('win');
        return;
      }
      this.score += dt * 5;
    }
    this.card = Math.max(0, this.card - dt);
    this.wipe = Math.min(1, this.wipe + dt * 0.8);
    this.shake = Math.max(0, this.shake - dt);
    this.comboT -= dt;
    if (this.comboT < 0) this.combo = 0;
    const v = demo ? 62 : [74, 84, 95, 107, 120][this.day] + (this.run % 22) * 0.3,
      dx = v * dt;
    for (const l of [this.seg, this.th, this.fl]) for (const o of l) o.x -= dx;
    this.end -= dx;
    this.far = (this.far || 0) + dx * 0.22;
    while (this.end < this.W + 60) this.build();
    this.seg = this.seg.filter(s => s.x + s.w > -30);
    this.th = this.th.filter(o => o.x > -30 && !o.gone);
    /* on its own, he plays himself */
    if (demo) {
      const floor = this.seg.find(s => !s.up && s.x <= p.x + 30 && s.x + s.w > p.x + 30),
        o = this.th.find(o => (o.k === '404' || o.k === 'nan') && o.x > p.x + 4 && o.x < p.x + 40);
      K.duck = !!(o && o.k === 'nan');
      if (p.on && (!floor || (o && o.k === '404'))) {
        p.vy = -168;
        p.on = false;
      } else if (
        !p.on &&
        p.vy > 0 &&
        !this.seg.some(s => !s.up && s.x < p.x + 12 && s.x + s.w > p.x + 8) &&
        p.air !== 2
      ) {
        p.vy = -142;
        p.air = 2;
      }
    } else
      p.x = Math.max(
        8,
        Math.min(this.W * 0.6, p.x + ((K.right ? 1 : 0) - (K.left ? 1.15 : 0)) * 96 * dt)
      );
    /* gravity, gliding, landing */
    const y0 = p.y;
    p.vy += (p.vy < 0 ? 430 : 520) * dt;
    if (K.jump && p.vy > 34 && !p.dive) p.vy = 34;
    p.y += p.vy * dt;
    p.cy = p.on ? 0.09 : Math.max(0, (p.cy || 0) - dt);
    let on = false;
    if (p.vy >= 0)
      for (const s of this.seg) {
        const top = this.G - (s.y || 0);
        if (
          p.x + 17 > s.x &&
          p.x + 7 < s.x + s.w &&
          y0 <= top + 2 &&
          p.y >= top &&
          !(s.up && K.duck && !p.dive)
        ) {
          on = true;
          p.y = top;
        }
      }
    if (on) {
      if (!p.on && p.vy > 120) {
        this.dust(p.x + 10, p.y);
        if (p.dive) this.shake = 0.12;
      }
      p.vy = 0;
      p.air = 0;
      p.dive = false;
    } else if (p.on && !p.air) p.air = 1;
    p.on = on;
    p.inv = Math.max(0, p.inv - dt);
    p.mouth = Math.max(0, p.mouth - dt);
    if (p.y > this.H + 26) {
      if (demo) {
        p.y = this.G - 50;
        p.vy = 0;
      } else {
        this.hurt(true);
        if (this.state !== 'play') return;
      }
      const s = this.seg.find(s => !s.up && s.x + s.w > p.x + 50);
      if (s && s.x > p.x) {
        const m = s.x - p.x + 4;
        for (const l of [this.seg, this.th]) for (const o of l) o.x -= m;
        this.end -= m;
      }
      p.y = this.G - 60;
      p.vy = 0;
      p.air = 0;
      p.dive = false;
    }
    /* flames */
    for (const f of this.fl) {
      f.t += dt;
      f.x += (190 + v) * dt;
      for (const o of this.th)
        if (
          !o.gone &&
          o.x < f.x + 14 &&
          o.x + 15 > f.x - 4 &&
          Math.abs(this.G - o.y - 6 - f.y) < 14
        ) {
          if (o.k === 'gift') continue;
          o.gone = 1;
          this.puff(o.x + 7, this.G - o.y - 6, 'o', 9);
          if (o.k === 'bug' || o.k === 'fly') this.eat(o, true);
          else {
            this.score += 25;
            this.say('+25', 'o');
            SND.smash();
          }
        }
    }
    this.fl = this.fl.filter(f => f.t < 0.42);
    /* meals and trouble */
    const duck = K.duck && p.on,
      hx = p.x + 6,
      hw = 14,
      hy = p.y - (duck ? 12 : 18),
      hh = duck ? 12 : 18;
    for (const o of this.th) {
      if (o.gone) continue;
      const fy = o.k === 'fly' || o.k === 'nan' ? Math.sin(this.t * 4 + o.q) * 2 : 0,
        w = { bug: 13, fly: 13, 404: 15, nan: 19, gift: 12 }[o.k],
        h = { bug: 9, fly: 9, 404: 13, nan: 11, gift: 12 }[o.k],
        oy = this.G - o.y - h - fy;
      o.sy = oy;
      if (o.k === 'bug') o.x -= 8 * dt;
      const g = o.k === 'bug' || o.k === 'fly' || o.k === 'gift' ? 4 : -2;
      if (hx + hw + g < o.x || hx - g > o.x + w || hy + hh + g < oy || hy - g > oy + h) continue;
      if (o.k === 'gift') {
        o.gone = 1;
        p.sh = 1;
        this.heat = 5;
        this.say('SHIELD');
        SND.power();
      } else if (o.k !== '404' && o.k !== 'nan') {
        o.gone = 1;
        this.eat(o);
      } else if (o.k === '404' && !demo && p.vy > 20 && y0 <= oy + 7) {
        if (p.dive) {
          o.gone = 1;
          this.puff(o.x + 7, oy + 6, 'k', 10);
          this.score += 50;
          this.say('SMASH +50', 'o');
          SND.smash();
        }
        p.vy = -150;
        p.air = 1;
        p.dive = false;
        p.y = oy;
      } else this.hurt();
      if (this.state !== S) return;
    }
  }
  eat(o, burnt) {
    this.eaten++;
    this.combo++;
    this.comboT = 2.2;
    const pt = 10 * Math.min(5, 1 + ((this.combo / 4) | 0));
    this.score += pt;
    this.heat = Math.min(5, this.heat + 0.34);
    this.p.mouth = 0.16;
    if (this.state === 'play') {
      SND.eat(this.combo);
      if (this.combo % 4 === 0) this.say('X' + Math.min(5, 1 + ((this.combo / 4) | 0)), 'v');
    }
    this.puff(o.x + 6, (o.sy ?? this.G) + 4, burnt ? 'o' : 'y', 4);
  }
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
      const f = BugRun.F[ch];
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
      S = this.state;
    X.setTransform(1, 0, 0, 1, 0, 0);
    box(0, 0, W, H, BugRun.SKY[Math.max(0, this.day - (this.wipe < 1 ? 1 : 0))]);
    if (this.wipe < 1)
      for (let y = 0; y < H; y += 6) {
        const w = this.wipe * (W + 60) - ((y * 37) % 60);
        if (w > 0) box(W - w, y, R(w) + 1, 6, BugRun.SKY[this.day]);
      }
    if (this.shake) X.translate(R((Math.random() - 0.5) * 4), R((Math.random() - 0.5) * 3));
    /* far away, somebody else's code scrolls by */
    for (let r = 0; r < 7; r++) {
      const y = 24 + r * 9;
      for (let i = 0; i < W / 46 + 2; i++) {
        const w = [20, 34, 12, 28, 16][(i * 3 + r * 2) % 5],
          span = (Math.ceil(W / 46) + 2) * 46,
          x =
            ((((i * 46 + r * 17 - (this.far || 0) * (0.6 + r * 0.08)) % span) + span) % span) - 46;
        if ((i + r) % 4) box(x, y, w, 2, '#1606380f');
      }
    }
    for (const s of this.seg) {
      const y = G - (s.y || 0);
      if (s.up) {
        box(s.x, y, R(s.w), 5, C.k);
        box(s.x + 1, y + 1, R(s.w) - 2, 2, C.l);
      } else {
        box(s.x, y, R(s.w), H - y, C.k);
        box(s.x + 2, y - 0, R(s.w) - 4, 1, C.v);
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
        drawBug(X, this.t + o.q, 0, 0, C.o === '#ff6a1a' ? C.o : '#ff6a1a', o.k === 'fly');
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
        this.text('{}', x, y + j - 1, C.v, 2);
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
        this.text('{', p.x - 9, p.y - 17, C.v, 3);
        this.text('}', p.x + 25, p.y - 17, C.v, 3);
      }
    }
    for (const f of this.fx)
      f.s ? this.text(f.s, f.x, f.y, C[f.c]) : box(f.x, f.y, f.r, f.r, C[f.c]);
    X.setTransform(1, 0, 0, 1, 0, 0);
    if (S !== 'demo') {
      for (let i = 0; i < 3; i++) {
        const c = i < this.lives ? '#d6123c' : '#16063822',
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
        box(46 + i * 7, 9, 5, 7, '#16063818');
        box(46 + i * 7, 9 + R((1 - h) * 7), 5, R(h * 7), h >= 1 ? C.o : '#ffb01f');
      }
      const s = String(Math.round(this.score));
      this.text(s, W - 8 - s.length * 8 + 2, 8, C.k, 2);
      if (W > 200) this.text(BugRun.DAYS[this.day], W / 2, 10, C.k, 1, 1);
    }
    const mid = (a, b) => {
      const k = Math.max(1, Math.min(3, Math.floor((W - 12) / (a.length * 4)))),
        y = R(H * 0.3),
        rows = [''];
      this.text(a, W / 2, y, C.k, k, 1);
      for (const w of (b || '').split(' ')) {
        const s = (rows[rows.length - 1] + ' ' + w).trim();
        if (s.length * 4 > W - 16) rows.push(w);
        else rows[rows.length - 1] = s;
      }
      rows.forEach((s, i) => {
        if (!s) return;
        const yy = y + 5 * k + 7 + i * 8;
        box(W / 2 - s.length * 2 - 3, yy - 2, s.length * 4 + 5, 9, BugRun.SKY[this.day]);
        this.text(s, W / 2, yy, C.v, 1, 1);
      });
    };
    if (S === 'play' && this.card > 0)
      mid(
        BugRun.DAYS[this.day],
        this.day === 4 ? 'NEVER SHIP ON A FRIDAY' : this.day ? '' : 'MAKE IT TO THE WEEKEND'
      );
    if (S === 'pause') mid('PAUSED', 'SPACE TO GO ON');
    if (S === 'demo' && ((this.t * 1.6) | 0) % 3)
      mid(
        'SURVIVE THE WEEK',
        matchMedia('(pointer:coarse)').matches ? 'TAP TO START' : 'CLICK TO START'
      );
    if (dead)
      mid(
        this.record ? 'NEW BEST ' + this.total : BugRun.DAYS[this.day].split(',')[0] + ' WON',
        this.eaten + ' BUGS EATEN. SPACE OR TAP TO TRY AGAIN'
      );
    if (S === 'win')
      mid('WEEKEND!', this.eaten + ' BUGS EATEN. SCORE ' + this.total + '. HE CAN SLEEP NOW');
  }
}
/* wires a .game block: canvas, start button, key caps and touch buttons */
function mountGame(root, o = {}) {
  const q = s => root.querySelector(s),
    start = q('[data-start]'),
    out = q('[data-score]'),
    caps = [...root.querySelectorAll('[data-act]')];
  const g = new BugRun(q('canvas'), {
    ...o,
    onKey: (a, on) => caps.forEach(c => c.dataset.act === a && c.classList.toggle('down', on)),
    onState: (s, g) => {
      root.dataset.state = s;
      if (start)
        start.querySelector('.lb').textContent = {
          demo: 'Start Monday',
          play: 'Pause',
          pause: 'Carry on',
          over: 'Try again',
          win: 'One more week'
        }[s];
      if (out) out.textContent = g.best ? `Best week: ${g.best}` : '';
    }
  });
  start?.addEventListener('click', () => {
    g.state === 'play' ? g.pause() : g.go();
    g.cv.focus({ preventScroll: true });
  });
  for (const c of caps) {
    const a = c.dataset.act;
    c.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (g.state !== 'play') {
        g.go();
        return;
      }
      g.press(a);
    });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave'])
      c.addEventListener(t, () => g.release(a));
    c.addEventListener('contextmenu', e => e.preventDefault());
  }
  return g;
}
