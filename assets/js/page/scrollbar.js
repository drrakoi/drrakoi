import { $, $$, clamp, reducedMotion } from '../shared/dom.js';
import { FW, FH, drawFace, drawSerpent, drawEmber, drawBug } from '../pet/sprites.js';
import { SND } from '../sound.js';
import { bugLines, isNight } from '../shared/theme.js';
/* The scrollbar is him. His tail stays at the top, his head is where you are, and he grows in between.
   A bug waits at every section; he eats it when he gets there. */
const U = 2,
  WIDE = 22,
  TOP = 12;
export function mountScrollbar(pet, lenis) {
  const root = document.documentElement,
    rl = $('#rail'),
    cv = rl.querySelector('canvas'),
    c = cv.getContext('2d'),
    tag = rl.querySelector('b'),
    calm = reducedMotion();
  if (!matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  root.classList.add('rail');
  const NAMES = {
      does: 'What I do',
      grow: 'How it grows',
      run: 'Survive the week',
      choir: 'Choir practice',
      me: 'Adopt a dragon',
      say: 'Write to me'
    },
    stops = $$('main > section')
      .filter(s => NAMES[s.id])
      .map(el => ({ el, name: NAMES[el.id], k: 0, eaten: false, gone: -9 }));
  let h = 0,
    t = 0,
    ry = scrollY,
    speed = 0,
    munch = 0,
    drawn = -1,
    was = '',
    started = false;
  const maxY = () => Math.max(1, root.scrollHeight - innerHeight),
    foot = () => h - FH / 2 - 4,
    place = k => TOP + 8 + k * (foot() - TOP - 8);
  const measure = () => {
    h = cv.height = Math.ceil(innerHeight / U);
    cv.width = WIDE;
    cv.style.height = h * U + 'px';
    for (const s of stops) s.k = clamp((s.el.getBoundingClientRect().top + scrollY) / maxY());
    drawn = -1;
    was = '';
  };
  new ResizeObserver(measure).observe(document.body);
  addEventListener('resize', measure);
  function draw(k) {
    const P = pet.palette,
      head = place(k),
      x = WIDE / 2;
    c.clearRect(0, 0, WIDE, h);
    for (const s of stops) {
      const y = Math.round(place(s.k));
      if (!s.eaten) drawBug(c, calm ? 0 : t, x - 6, y - 4, undefined, false, bugLines());
      else if (t - s.gone < 0.35) {
        c.fillStyle = '#ffb01f';
        for (let i = 0; i < 5; i++)
          c.fillRect((i * 5 + 2) % WIDE, y + 6 + ((i * 3 + Math.floor(t * 30)) % 9), 1, 1);
      }
    }
    if (head - TOP > 10)
      drawSerpent(
        c,
        {
          x,
          tail: TOP,
          head: head - 2,
          r: 3,
          wave: calm ? 2.4 : 2.2 + speed * 2.4,
          t: calm ? 0 : t
        },
        P
      );
    drawEmber(c, x, TOP, t, P);
    drawFace(
      c,
      { open: munch > 0 && Math.floor(t * 10) % 2 === 0, blink: pet.state.blink && !munch },
      P,
      Math.round(x - FW / 2),
      Math.round(head - FH / 2)
    );
  }
  let held = false;
  const ks = e => clamp((e.clientY / U - TOP - 8) / (foot() - TOP - 8));
  const near = e => stops.find(s => Math.abs(place(s.k) * U - e.clientY) < 16);
  const toRail = e => {
    const y = ks(e) * maxY();
    lenis ? lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y);
  };
  rl.addEventListener('pointerdown', e => {
    e.preventDefault();
    const s = near(e);
    // A bug is a shortcut; anywhere else grabs him.
    if (s && Math.abs(place(clamp(scrollY / maxY())) * U - e.clientY) > 22) {
      const y = s.k * maxY();
      lenis ? lenis.scrollTo(y) : scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' });
      return;
    }
    held = true;
    rl.classList.add('held');
    rl.setPointerCapture(e.pointerId);
    toRail(e);
  });
  rl.addEventListener('pointermove', e => {
    if (held) toRail(e);
    const s = near(e);
    rl.classList.toggle('near', !!s);
    if (!s) return;
    tag.textContent = s.name;
    tag.style.transform = `translateY(${clamp(Math.round(place(s.k) * U) - 17, 4, innerHeight - 40)}px)`;
  });
  rl.addEventListener('pointerleave', () => rl.classList.remove('near'));
  for (const e of ['pointerup', 'pointercancel', 'lostpointercapture'])
    rl.addEventListener(e, () => {
      held = false;
      rl.classList.remove('held');
    });
  let last = performance.now();
  function frame(now) {
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    requestAnimationFrame(frame);
    if (document.hidden) return;
    t += dt;
    const y = scrollY,
      k = clamp(y / maxY());
    speed += (clamp(Math.abs(y - ry) / 50) - speed) * Math.min(1, dt * 9);
    ry = y;
    munch = Math.max(0, munch - dt);
    for (const s of stops) {
      const passed = k >= s.k - 0.012;
      if (passed && !s.eaten && started) {
        s.gone = t;
        munch = 0.4;
        SND.tick();
      }
      s.eaten = passed;
    }
    started = true;
    // Thirty pictures a second is plenty, and when nothing moves for a calm visitor, none.
    const look = `${y}|${pet.palette.v}|${munch > 0}|${pet.state.blink}|${isNight()}`;
    if (t - drawn < 0.03 || (calm && look === was && drawn >= 0)) return;
    was = look;
    drawn = t;
    draw(k);
  }
  measure();
  requestAnimationFrame(frame);
}
