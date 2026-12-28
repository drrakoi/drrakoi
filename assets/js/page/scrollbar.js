import { $, clamp } from '../shared/dom.js';
import { MW, MH, drawMini } from '../pet/sprites.js';
export function mountScrollbar(pet, lenis) {
  const root = document.documentElement;
  const rl = $('#rail'),
    rc = rl.querySelector('canvas'),
    rx = rc.getContext('2d'),
    dots = rl.querySelector('u'),
    fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  let munch = 0,
    ry = scrollY;
  if (fine) root.classList.add('rail');
  const track = () => innerHeight - 24 - 30,
    maxY = () => Math.max(1, root.scrollHeight - innerHeight);
  function rail(dt) {
    if (!fine) return;
    const y = scrollY;
    if (Math.abs(y - ry) > 0.5) munch = 0.22;
    ry = y;
    munch = Math.max(0, munch - dt);
    const k = clamp(y / maxY()),
      top = 12 + k * track();
    rx.clearRect(0, 0, MW, MH);
    drawMini(
      rx,
      {
        t: pet.state.t,
        mood: munch && ((pet.state.t * 9) | 0) % 2 ? 'eat' : munch ? 'run' : 'stand',
        blink: pet.state.blink
      },
      pet.palette
    );
    rc.style.transform = `translateY(${Math.round(top)}px)`;
    dots.style.setProperty('--p', top + 20 + 'px');
  }
  const toRail = e => {
    const y = clamp((e.clientY - 12 - 15) / track()) * maxY();
    lenis ? lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y);
  };
  rl.addEventListener('pointerdown', e => {
    e.preventDefault();
    rl.setPointerCapture(e.pointerId);
    toRail(e);
    rl.onpointermove = toRail;
  });
  for (const t of ['pointerup', 'pointercancel'])
    rl.addEventListener(t, () => (rl.onpointermove = null));

  let last = performance.now();
  function frame(now) {
    if (!document.hidden) rail(Math.min((now - last) / 1000, 0.05));
    last = now;
    requestAnimationFrame(frame);
  }
  if (fine) requestAnimationFrame(frame);
}
