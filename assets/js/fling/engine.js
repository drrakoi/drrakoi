import { LEVELS, W, H, R } from './levels.js';
/* The physics, without a screen, so the tests can play it too. One step is always 1/120 of a second. */
export const STEP = 1 / 120,
  PULL = 60;
const GRAVITY = 250,
  POWER = 4.5;
export class Fling {
  constructor(level = 0, on = () => {}) {
    this.on = on;
    this.load(level);
  }
  load(n) {
    const l = LEVELS[n];
    this.level = n;
    this.data = l;
    this.parts = l.parts.map(p => ({ ...p, x0: p.x, y0: p.y, gone: false, hit: 0 }));
    this.bugs = l.bugs.map(([x, y]) => ({ x, y, eaten: false }));
    this.x = l.start[0];
    this.y = l.start[1];
    this.safe = [...l.start];
    this.vx = this.vy = 0;
    this.t = 0;
    this.flings = 0;
    this.open = false;
    this.state = 'rest';
    this.calm = 0;
    this.air = 0;
    this.linked = null;
    this.ride = null;
  }
  /* pull is how far his tail was dragged; he goes the other way */
  fling(px, py) {
    if (this.state !== 'rest') return false;
    const d = Math.hypot(px, py);
    if (d < 6) return false;
    const k = (Math.min(d, PULL) / d) * POWER;
    this.vx = -px * k;
    this.vy = -py * k;
    this.state = 'fly';
    this.safe = this.ride ? this.safe : [this.x, this.y];
    this.ride = null;
    this.flings++;
    this.calm = this.air = 0;
    for (const p of this.parts) p.used = false;
    this.on('fling');
    return true;
  }
  step() {
    this.t += STEP;
    for (const p of this.parts) {
      p.hit = Math.max(0, p.hit - STEP * 4);
      if (p.k !== 'move') continue;
      const was = p.x;
      p.x = p.x0 + p.dx * (0.5 - 0.5 * Math.cos((this.t / p.period) * Math.PI * 2));
      p.vx = (p.x - was) / STEP;
    }
    if (this.state === 'rest' && this.ride) this.x += this.ride.vx * STEP;
    if (this.state !== 'fly') return;
    this.air += STEP;
    this.vy += GRAVITY * STEP;
    this.x += this.vx * STEP;
    this.y += this.vy * STEP;
    let floor = null;
    const touch = (nx, ny, depth, part) => {
      this.x += nx * depth;
      this.y += ny * depth;
      const into = this.vx * nx + this.vy * ny;
      if (into < 0) {
        const speed = -into;
        let bounce = speed < 20 ? 0 : 0.42;
        if (part?.k === 'btn' && !part.used && ny < -0.7) {
          bounce = Math.min(1.5, 270 / speed);
          part.used = true;
          part.hit = 1;
          this.on('btn');
        } else if (part?.k === 'pop' && speed > 45) {
          part.gone = true;
          bounce = 0.3;
          this.on('pop', part);
        } else if (speed > 30) this.on('bonk', Math.min(1, speed / 260));
        this.vx -= (1 + bounce) * into * nx;
        this.vy -= (1 + bounce) * into * ny;
      }
      if (ny < -0.7) floor = part || true;
    };
    if (this.x < R) touch(1, 0, R - this.x);
    if (this.x > W - R) touch(-1, 0, this.x - W + R);
    if (this.y < R) touch(0, 1, R - this.y);
    for (const p of this.parts) {
      if (p.gone || (p.k === 'gate' && this.open)) continue;
      const cx = Math.max(p.x, Math.min(this.x, p.x + p.w)),
        cy = Math.max(p.y, Math.min(this.y, p.y + p.h)),
        dx = this.x - cx,
        dy = this.y - cy,
        d = Math.hypot(dx, dy);
      if (d >= R) {
        if (this.linked === p) this.linked = null;
        continue;
      }
      if (p.k === 'hole') {
        if (this.y < p.y - 1) continue;
        [this.x, this.y] = this.safe;
        this.vx = this.vy = 0;
        this.state = 'rest';
        this.on('hole');
        return;
      }
      if (p.k === 'toggle') {
        if (!this.open) {
          this.open = true;
          p.hit = 1;
          this.on('toggle');
        }
        continue;
      }
      if (p.k === 'link') {
        if (this.linked) continue;
        const to = this.parts.find(q => q.k === 'link' && q !== p);
        this.linked = to;
        p.hit = to.hit = 1;
        this.x = to.x + to.w / 2;
        this.y = to.y + to.h / 2;
        this.on('link');
        break;
      }
      if (d > 0) touch(dx / d, dy / d, R - d, p);
      else {
        // his middle got inside: leave by the nearest side
        const out = [
          [-1, 0, this.x - p.x],
          [1, 0, p.x + p.w - this.x],
          [0, -1, this.y - p.y],
          [0, 1, p.y + p.h - this.y]
        ].sort((a, b) => a[2] - b[2])[0];
        touch(out[0], out[1], out[2] + R, p);
      }
    }
    if (this.y > H - R) touch(0, -1, this.y - H + R);
    for (const b of this.bugs)
      if (!b.eaten && Math.hypot(b.x - this.x, b.y - this.y) < R + 7) {
        b.eaten = true;
        this.on('bug');
      }
    const [hx, hy] = this.data.home;
    if (Math.abs(this.x - hx) < 13 && this.y > hy - 22 && this.y < hy + 2) {
      this.state = 'home';
      this.on('home');
      return;
    }
    if (floor) this.vx *= 1 - 2.6 * STEP;
    const slow = Math.hypot(this.vx - (floor?.vx || 0), this.vy) < 14;
    this.calm = floor && slow ? this.calm + STEP : 0;
    if (this.calm > 0.12 || this.air > 14) {
      if (!floor) [this.x, this.y] = this.safe;
      this.ride = floor?.k === 'move' ? floor : null;
      this.vx = this.vy = 0;
      this.state = 'rest';
      this.on('rest');
    } else if (floor?.k === 'move') this.vx += (floor.vx - this.vx) * 6 * STEP;
  }
  /* where he would go, for the dotted line */
  path(px, py, dots = 9) {
    const d = Math.hypot(px, py) || 1,
      k = (Math.min(d, PULL) / d) * POWER,
      out = [];
    for (let i = 1; i <= dots; i++) {
      const t = i * 0.075;
      out.push([this.x - px * k * t, this.y - py * k * t + 0.5 * GRAVITY * t * t]);
    }
    return out;
  }
}
