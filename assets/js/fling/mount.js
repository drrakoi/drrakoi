import { clamp, reducedMotion } from '../shared/dom.js';
import { readSetting, saveSetting } from '../shared/storage.js';
import { PAL, FW, FH, drawFace, drawEmber, drawBug } from '../pet/sprites.js';
import { SND } from '../sound.js';
import { bugLines, isNight } from '../shared/theme.js';
import { LEVELS, W, H, R } from './levels.js';
import { Fling, STEP, PULL } from './engine.js';
/* Fling him home. Builds its own little browser inside root, so any page can have one. */
const LINKS = 13, // pieces of tail
  VIEW = H + 26; // the page and the ground under it, where a pulled tail goes
export function mountFling(root, palette = () => PAL) {
  root.innerHTML = `<div class="browser">
      <div class="browser-bar">
        <button type="button" data-again aria-label="Reload this page">
          <svg viewBox="0 0 12 12" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" d="M3 2h5v2H3zM1 4h2v5H1zM3 9h6v2H3zM9 7h2v2H9zM8 0h2v2h2v2h-2v2H8z"/></svg>
        </button>
        <span class="address">drrakoi/<b data-file></b></span>
        <span data-count></span>
      </div>
      <canvas tabindex="0" role="application" aria-label="Fling him home. Left and right arrows aim, up and down set the power, Space lets go, R starts the page again."></canvas>
    </div>
    <div class="history">
      <h3>History</h3>
      <ol></ol>
      <p data-tell role="status"></p>
    </div>`;
  const q = s => root.querySelector(s),
    cv = q('canvas'),
    c = cv.getContext('2d'),
    list = q('ol'),
    calm = reducedMotion(),
    tell = t => (q('[data-tell]').textContent = t),
    saved = readSetting('drrakoi-fling', []),
    best = LEVELS.map((_, i) => (Number.isInteger(saved?.[i]) ? saved[i] : 0));
  let k = 3,
    pull = null, // where his tail is held, from his middle
    keys = null, // [angle, power] while aiming with the keyboard
    from = null,
    seen = false,
    t = 0,
    wait = 0,
    mouth = 0,
    shake = 0,
    bits = [],
    creak = 0,
    tail = [];
  const g = new Fling(0, (what, v) => {
    if (what === 'fling') SND.fling();
    else if (what === 'btn') SND.hop();
    else if (what === 'bonk') SND.bonk(v);
    else if (what === 'pop') {
      SND.smash();
      burst(v.x + v.w / 2, v.y + v.h / 2, '#6a35f2', 16, v.w / 2);
      tell('Cookies declined.');
    } else if (what === 'link') SND.power();
    else if (what === 'toggle') {
      SND.day();
      tell('Dark mode. The gate likes it.');
    } else if (what === 'bug') {
      SND.eat(3);
      mouth = 0.5;
      burst(g.x, g.y, '#ff6a1a', 8, 3);
    } else if (what === 'hole') {
      SND.hit();
      shake = calm ? 0 : 0.3;
      tell('404. Back where he was.');
      reel();
    } else if (what === 'home') arrive();
    if (what === 'fling' || what === 'home') hud();
  });
  const burst = (x, y, colour, n, spread) => {
    if (!calm)
      for (let i = 0; i < n; i++)
        bits.push({
          x: x + (Math.random() - 0.5) * spread * 2,
          y,
          vx: (Math.random() - 0.5) * 120,
          vy: -Math.random() * 120,
          age: 0,
          colour
        });
  };
  const reel = () => (tail = Array.from({ length: LINKS }, () => [g.x, g.y]));
  const hud = () => {
    q('[data-file]').textContent = g.data.file;
    q('[data-count]').textContent = g.flings === 1 ? '1 fling' : `${g.flings} flings`;
    [...list.children].forEach((li, i) => {
      li.firstChild.setAttribute('aria-current', i === g.level ? 'page' : 'false');
      li.querySelector('span').textContent = best[i]
        ? best[i] <= LEVELS[i].par
          ? `${best[i]} ★`
          : best[i]
        : '';
    });
  };
  const open = n => {
    g.load(n);
    wait = 0;
    bits = [];
    pull = keys = from = null;
    reel();
    hud();
  };
  const arrive = () => {
    const n = g.level,
      ate = g.bugs.every(b => b.eaten);
    best[n] = best[n] ? Math.min(best[n], g.flings) : g.flings;
    saveSetting('drrakoi-fling', best);
    SND.win();
    burst(g.data.home[0], g.data.home[1] - 14, '#ffd92e', 18, 8);
    const last = n === LEVELS.length - 1;
    tell(
      `${g.flings <= g.data.par ? 'Home, and quickly.' : 'Home.'}${ate ? ' He had a snack on the way.' : ''}${last && best.every(Boolean) ? ` All eight pages in ${best.reduce((a, b) => a + b)} flings.` : ''}`
    );
    wait = 1.5;
  };
  LEVELS.forEach((l, i) => {
    const li = document.createElement('li'),
      b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `${l.file}<span></span>`;
    b.onclick = () => {
      open(i);
      tell('');
      cv.focus({ preventScroll: true });
    };
    li.append(b);
    list.append(li);
  });
  q('[data-again]').onclick = () => open(g.level);

  /* ---------- pulling ---------- */
  const at = e => {
    const r = cv.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * VIEW];
  };
  const near = e => {
    const [x, y] = at(e);
    return Math.hypot(x - g.x, y - g.y) < 46;
  };
  const limit = (x, y) => {
    const d = Math.hypot(x, y) || 1,
      m = Math.min(d, PULL) / d;
    return [x * m, y * m];
  };
  // A finger away from him still scrolls the page.
  cv.addEventListener(
    'touchstart',
    e => g.state === 'rest' && near(e.touches[0]) && e.preventDefault(),
    { passive: false }
  );
  cv.addEventListener('pointerdown', e => {
    if (g.state !== 'rest' || (e.pointerType !== 'mouse' && !near(e))) return;
    e.preventDefault();
    cv.focus({ preventScroll: true });
    cv.setPointerCapture(e.pointerId);
    from = at(e);
    pull = [0, 0];
    keys = null;
  });
  cv.addEventListener('pointermove', e => {
    if (!from) return;
    const [x, y] = at(e);
    pull = limit(x - from[0], y - from[1]);
    const size = Math.hypot(...pull);
    if (Math.abs(size - creak) > 5) {
      creak = size;
      SND.stretch(size / PULL);
    }
  });
  const release = go => {
    if (go && pull) g.fling(...pull);
    pull = from = keys = null;
  };
  cv.addEventListener('pointerup', () => from && release(true));
  cv.addEventListener('pointercancel', () => release(false));
  cv.addEventListener('blur', () => release(false));
  cv.addEventListener('keydown', e => {
    const key = e.key;
    if (key === 'r' || key === 'R') return open(g.level);
    if (key === 'Escape') return release(false);
    if (![' ', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) return;
    e.preventDefault();
    if (g.state !== 'rest' || from) return;
    if (key === ' ' || key === 'Enter') {
      if (keys && !e.repeat) release(true);
      else if (!keys) keys = [Math.PI / 3, 44];
    } else {
      keys ||= [Math.PI / 3, 44];
      if (key === 'ArrowLeft') keys[0] += 0.05;
      if (key === 'ArrowRight') keys[0] -= 0.05;
      if (key === 'ArrowUp') keys[1] = Math.min(PULL, keys[1] + 2);
      if (key === 'ArrowDown') keys[1] = Math.max(10, keys[1] - 2);
    }
    if (keys) pull = [-Math.cos(keys[0]) * keys[1], Math.sin(keys[0]) * keys[1]];
  });

  /* ---------- drawing ---------- */
  const box = (x, y, w, h, f) => {
    c.fillStyle = f;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const cut = (x, y, w, h, f) => {
    box(x + 2, y, w - 4, h, f);
    box(x, y + 2, w, h - 4, f);
    box(x + 1, y + 1, w - 2, h - 2, f);
  };
  const word = (s, x, y, size, f, align = 'center') => {
    c.fillStyle = f;
    c.font = `${size}px 'Jersey 10', monospace`;
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillText(s, x, y);
  };
  function part(p, dark, P) {
    const ink = dark ? '#8d76d8' : '#160638',
      mid = [p.x + p.w / 2, p.y + p.h / 2];
    if (p.k === 'wall') {
      box(p.x, p.y, p.w, p.h, ink);
      box(p.x + 2, p.y + 2, p.w - 4, 1, dark ? '#b3a1f0' : '#4a3480');
      if (p.label) word(p.label, ...mid, Math.min(18, p.h + 2), dark ? '#160638' : '#fff');
    } else if (p.k === 'btn') {
      const d = p.hit > 0.4 ? 4 : 0;
      cut(p.x, p.y + 4, p.w, p.h - 4, '#cf3f06');
      cut(p.x, p.y + d, p.w, p.h - 4, '#ffd92e');
      word(p.label, mid[0], mid[1] - 2 + d, 13, '#160638');
    } else if (p.k === 'pop') {
      cut(p.x, p.y, p.w, p.h, ink);
      cut(p.x + 2, p.y + 2, p.w - 4, p.h - 4, '#ddd2ff');
      if (p.w < 30) for (let y = p.y + 8; y < p.y + p.h - 6; y += 8) box(mid[0] - 2, y, 4, 4, P.v);
      else {
        word(p.label, mid[0], p.y + 20, 18, '#160638');
        cut(p.x + 12, p.y + 36, p.w - 24, 14, P.T);
        word('Accept all', mid[0], p.y + 43, 12, '#fff');
        word('or hit it very hard', mid[0], p.y + 61, 10, '#665b7d');
      }
    } else if (p.k === 'link') {
      if (p.hit) box(p.x - 3, p.y - 3, p.w + 6, p.h + 6, '#ffe169');
      box(p.x, p.y, p.w, p.h, dark ? '#39255e' : '#d9ecff');
      word(p.label, mid[0], mid[1] - 1, 13, dark ? '#9fd2ff' : '#0b5fc2');
      box(p.x + 4, p.y + p.h - 3, p.w - 8, 1, dark ? '#9fd2ff' : '#0b5fc2');
    } else if (p.k === 'toggle') {
      cut(p.x, p.y, p.w, p.h, g.open ? '#1f9d5b' : '#8173a0');
      cut(p.x + (g.open ? p.w - 14 : 2), p.y + 2, 12, p.h - 4, '#fff');
      word(p.label, mid[0], p.y + p.h + 8, 11, dark ? '#fff' : '#160638');
    } else if (p.k === 'gate') {
      if (g.open) box(p.x, p.y, p.w, 3, ink);
      else
        for (let y = 0; y < p.h; y += 4) box(p.x, p.y + y, p.w, 4, y % 8 ? '#ff6a1a' : '#ffd92e');
    } else if (p.k === 'move') {
      box(p.x0, p.y + 4, p.w + p.dx, 2, dark ? '#4a3480' : '#ddd2ff');
      cut(p.x, p.y, p.w, p.h, P.v);
      for (const x of [-4, 0, 4]) box(mid[0] + x, p.y + 3, 1, p.h - 6, '#fff');
    } else if (p.k === 'hole') {
      box(p.x, p.y - 2, p.w, VIEW - p.y + 2, '#160638');
      for (let x = 0; x < p.w; x += 8)
        box(p.x + x, p.y - 2 - ((x / 8 + Math.floor(t * 4)) % 2), 4, 2, '#d6123c');
      word('404', mid[0], H + 9, 18, '#ff7a8f');
    }
  }
  function house(x, y, dark, P) {
    const ink = dark ? '#d8ccff' : '#160638',
      lit = g.state === 'home';
    for (let i = 0; i < 9; i++) box(x - 3 - i * 1.5, y - 25 + i, 6 + i * 3, 1, P.v);
    box(x + 7, y - 25, 3, 6, ink);
    box(x - 11, y - 16, 22, 16, ink);
    box(x - 9, y - 16, 18, 16, dark ? '#39255e' : '#fff0c4');
    box(x - 5, y - 11, 10, 11, lit ? '#ffd92e' : '#160638');
    if (!lit && !calm && Math.floor(t * 2) % 2) {
      box(x - 1, y - 38, 2, 5, P.o);
      box(x - 3, y - 35, 6, 1, P.o);
      box(x - 2, y - 34, 4, 1, P.o);
    }
  }
  function follow(dt) {
    // The tail trails behind him, piece after piece, and sags a little.
    if (!tail.length) reel();
    tail[0] = [g.x, g.y];
    for (let i = 1; i < LINKS; i++) {
      const [ax, ay] = tail[i - 1],
        p = tail[i];
      if (pull) {
        const k = i / (LINKS - 1),
          d = Math.hypot(...pull) || 1,
          s = Math.sin(k * 9 + t * 14) * 2 * (d / PULL) * (1 - k);
        p[0] = g.x + pull[0] * k - (pull[1] / d) * s;
        p[1] = g.y + pull[1] * k + (pull[0] / d) * s;
        continue;
      }
      p[1] = Math.min(p[1] + 60 * dt, g.y + R - 1);
      if (g.state === 'rest') p[0] += (g.x - i * 2.1 - p[0]) * Math.min(1, dt * 5);
      if (g.state === 'rest' && i > 7)
        p[1] += (g.y + R - 1 - (i - 7) * 2.4 - p[1]) * Math.min(1, dt * 9);
      const dx = p[0] - ax,
        dy = p[1] - ay,
        d = Math.hypot(dx, dy),
        reach = g.state === 'fly' ? 3.6 : 2.6;
      if (d > reach) {
        p[0] = ax + (dx / d) * reach;
        p[1] = ay + (dy / d) * reach;
      }
    }
  }
  function draw() {
    const P = palette(),
      dark = g.open || isNight(),
      home = g.state === 'home';
    c.setTransform(k, 0, 0, k, shake ? Math.round(Math.sin(t * 70) * 3 * shake) * k : 0, 0);
    box(-9, 0, W + 18, H, dark ? '#160638' : '#fff');
    box(-9, H, W + 18, VIEW - H, dark ? '#2a1657' : '#f1ecff');
    box(-9, H, W + 18, 2, dark ? '#8d76d8' : '#160638');
    for (let y = 9; y < H; y += 14)
      for (let x = 9; x < W; x += 14) box(x, y, 1, 1, dark ? '#4a3480' : '#ddd2ff');
    g.parts.forEach(p => !p.gone && part(p, dark, P));
    house(...g.data.home, dark, P);
    for (const b of g.bugs)
      if (!b.eaten) drawBug(c, t, Math.round(b.x) - 6, Math.round(b.y) - 4, '#ff6a1a', true, dark ? '#cbbcf5' : bugLines());
    if (pull && Math.hypot(...pull) >= 6)
      g.path(...pull).forEach(([x, y], i) => {
        const s = i < 4 ? 3 : 2;
        box(x - s / 2 - 1, y - s / 2 - 1, s + 2, s + 2, dark ? '#160638' : '#fff');
        box(x - s / 2, y - s / 2, s, s, P.v);
      });
    if (!home) {
      const size = i => (i > LINKS - 4 ? 1 : i > 5 ? 2 : 3);
      tail.forEach(([x, y], i) => {
        const s = size(i) + 1;
        box(x - s, y - s, s * 2, s * 2, P.k);
      });
      tail.forEach(([x, y], i) => {
        const s = size(i);
        box(x - s, y - s, s * 2, s * 2, P.v);
      });
      drawEmber(c, tail[LINKS - 1][0], tail[LINKS - 1][1] - 1, t, P);
      const pulled = pull && Math.hypot(...pull) > 40;
      drawFace(
        c,
        { blink: !calm && t % 3.3 < 0.12, open: mouth > 0 || g.state === 'fly' || pulled },
        P,
        Math.round(g.x - FW / 2),
        Math.round(g.y + R - FH + 1)
      );
      if (!g.flings && !pull && g.level === 0) {
        // show, once, what to do
        const u = calm ? 0.6 : (t * 0.6) % 1;
        box(g.x - 14 - u * 14, g.y - 26 + u * 10, 4, 4, P.o);
        word('pull his tail', g.x - 26, g.y - 42, 15, dark ? P.B : P.T, 'left');
      }
    } else drawFace(c, { happy: true }, P, g.data.home[0] - 8, g.data.home[1] - 14);
    for (const b of bits) box(b.x, b.y, 2, 2, b.colour);
  }
  new ResizeObserver(() => {
    k = Math.max(2, Math.ceil((cv.clientWidth * Math.min(2, devicePixelRatio || 1)) / W));
    cv.width = W * k;
    cv.height = VIEW * k;
    draw();
  }).observe(cv);
  new IntersectionObserver(([e]) => (seen = e.isIntersecting)).observe(cv);
  let last = performance.now(),
    owed = 0;
  const frame = now => {
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    requestAnimationFrame(frame);
    if (!seen || document.hidden) return;
    t += dt;
    owed += dt;
    while (owed >= STEP) {
      owed -= STEP;
      g.step();
    }
    mouth = Math.max(0, mouth - dt);
    shake = Math.max(0, shake - dt);
    for (const b of bits) {
      b.age += dt;
      b.vy += 300 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    bits = bits.filter(b => b.age < 0.7);
    if (wait && (wait -= dt) <= 0) {
      const next = (g.level + 1) % LEVELS.length;
      open(next);
      if (next) tell('');
    }
    follow(dt);
    draw();
  };
  open(0);
  requestAnimationFrame(frame);
  return g;
}
