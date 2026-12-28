import { PAL } from '../pet/sprites.js';
import { SND } from '../sound.js';
import { GameRenderer } from './renderer.js';
import { bindGameInput } from './input.js';
/* Survive the week. A small runner that needs nothing but a canvas, so it also works on the 404 page and offline.
   Jump: Space, W or Up (again in the air to flap, hold to glide). Move: A D or Left Right.
   Duck, or dive from the air: S or Down. Fire: F, X or Enter. Pause: P or Esc. */
export class BugRun extends GameRenderer {
  constructor(canvas, o = {}) {
    super();
    this.cv = canvas;
    this.x = canvas.getContext('2d');
    this.o = {
      pal: () => PAL,
      onKey() {},
      onState() {},
      onProgress() {},
      mode: 'normal',
      full: false,
      ...o
    };
    this.keys = {};
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.mode = this.o.mode;
    this.best = 0;
    try {
      this.best = Math.max(0, Number(localStorage.getItem(this.bestKey)) || 0);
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
    bindGameInput(this);
    let last = performance.now();
    const loop = n => {
      const dt = Math.max(0, Math.min(0.04, (n - last) / 1000));
      last = n;
      if (!document.hidden && this.seen) {
        if (!(this.calm && this.state === 'demo')) this.step(dt);
        this.draw();
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  get bestKey() {
    return this.mode === 'chill' ? 'drrakoi-week-chill' : 'drrakoi-week';
  }
  setMode(mode) {
    if (this.state === 'play' || this.state === 'pause') return;
    this.mode = mode === 'chill' ? 'chill' : 'normal';
    try {
      this.best = Math.max(0, Number(localStorage.getItem(this.bestKey)) || 0);
    } catch {
      this.best = 0;
    }
    this.reset('demo');
  }
  clearKeys() {
    for (const key of Object.keys(this.keys)) this.release(key);
    this.keys = {};
  }
  size() {
    const h = this.cv.clientHeight,
      w = this.cv.clientWidth;
    if (!w || !h) return;
    this.u = Math.max(2, Math.min(Math.floor(w / 148), Math.round(h / 118)));
    const W = Math.ceil(w / this.u),
      H = Math.ceil(h / this.u);
    if (W === this.W && H === this.H && this.G !== undefined) return;
    this.W = W;
    this.H = H;
    this.cv.width = this.W;
    this.cv.height = this.H;
    const previousGround = this.G;
    this.G = this.H - 21;
    this.p.y = previousGround === undefined ? this.G : this.p.y + this.G - previousGround;
    this.p.x = Math.min(this.p.x, this.W * 0.6);
    if (this.state === 'play') this.pause(true);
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
  /* taps and keys: a jump mashed at the moment of losing must not skip the result */
  tryGo() {
    if ((this.state === 'over' || this.state === 'win') && this.t - this.endT < 0.7) return false;
    this.go();
    return true;
  }
  pause(auto) {
    if (this.state === 'play') {
      this.clearKeys();
      this.set('pause');
    } else if (this.state === 'pause' && !auto) this.set('play');
  }
  reset(state) {
    this.clearKeys();
    Object.assign(this, {
      t: 0,
      run: 0,
      p: { x: 42, y: this.G ?? 0, vy: 0, on: true, air: 0, inv: 0, sh: 0, mouth: 0, jumpBuffer: 0 },
      lives: this.mode === 'chill' ? 5 : 3,
      maxLives: this.mode === 'chill' ? 5 : 3,
      far: 0,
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
    this.o.onProgress(this);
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
        p.dive = false;
        SND.flap();
        this.puff(p.x + 4, p.y - 6, 'o');
      } else p.jumpBuffer = 0.12;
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
  static SKY = ['#f9f7ff', '#fff4cf', '#dff2ff', '#ece4ff', '#ffdfd0'];
  static NIGHT = ['#1b0f3b', '#321830', '#0c2340', '#24144a', '#381732'];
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
      localStorage.setItem(this.bestKey, this.best);
    } catch {}
    this.clearKeys();
    this.set(s);
    if (s === 'win') {
      this.th = [];
      SND.win();
    }
  }
  step(dt) {
    if (this.state === 'pause') return;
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
    p.jumpBuffer = Math.max(0, (p.jumpBuffer || 0) - dt);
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
      this.heat = Math.min(5, this.heat + dt * 0.12);
      this.o.onProgress(this);
    }
    this.card = Math.max(0, this.card - dt);
    this.wipe = Math.min(1, this.wipe + dt * 0.8);
    this.shake = Math.max(0, this.shake - dt);
    this.comboT -= dt;
    if (this.comboT < 0) this.combo = 0;
    const v = demo
        ? 62
        : ([74, 84, 95, 107, 120][this.day] + (this.run % 22) * 0.3) *
          (this.mode === 'chill' ? 0.78 : 1),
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
    if (on && p.jumpBuffer > 0) {
      p.vy = -168;
      p.on = false;
      p.air = 1;
      p.jumpBuffer = 0;
      SND.hop();
    }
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
}
