import { $, clamp, reducedMotion } from '../shared/dom.js';
import { FW, FH, drawFace, drawSerpent, drawEmber } from '../pet/sprites.js';
import { SND } from '../sound.js';
/* Back to the top: his tail hangs into the footer. Pull it, and all of him goes up past you, page and all. */
const TIME = 2.3,
  WIDE = 34;
export function mountRide(pet, lenis) {
  const button = $('#tail'),
    tv = button.querySelector('canvas'),
    tc = tv.getContext('2d'),
    rv = $('#ride'),
    rc = rv.getContext('2d'),
    calm = reducedMotion();
  let t = 0,
    from = null,
    pull = 0,
    snap = 0,
    seen = false,
    ride = null;
  const top = () => (lenis ? lenis.scrollTo(0, { immediate: true, force: true }) : scrollTo(0, 0));
  function go() {
    if (ride) return;
    snap = 1;
    if (calm) {
      top();
      $('#logo').focus({ preventScroll: true });
      return;
    }
    pet.say('YOW!', 0.6);
    SND.fling();
    SND.fire();
    const u = clamp(Math.round(innerWidth / 190), 4, 9);
    rv.width = WIDE;
    rv.height = Math.ceil(innerHeight / u);
    rv.style.width = WIDE * u + 'px';
    rv.style.height = rv.height * u + 'px';
    ride = { k: 0, y: scrollY };
    lenis?.stop();
  }
  function end() {
    ride = null;
    rv.style.visibility = 'hidden';
    pet.away = false;
    lenis?.start();
    // The button is far below now, so carry on from the top.
    if (document.activeElement === button) $('#logo').focus({ preventScroll: true });
  }
  // Scrolling by hand always wins.
  for (const e of ['wheel', 'touchstart'])
    addEventListener(e, () => ride && ride.k > 0.25 && end(), { passive: true });
  button.addEventListener('pointerdown', e => {
    from = e.clientY;
    button.setPointerCapture(e.pointerId);
  });
  button.addEventListener('pointermove', e => {
    if (from === null) return;
    const was = pull;
    pull = clamp((e.clientY - from) / 3, 0, 22);
    if (Math.floor(was / 4) !== Math.floor(pull / 4)) SND.stretch(pull / 22);
  });
  const drop = () => {
    from = null;
    pull = 0;
  };
  // A finger that pulled far enough does not always count as a click.
  let pulled = false;
  button.addEventListener('pointerup', () => {
    pulled = pull > 5;
    drop();
    if (pulled) go();
  });
  button.addEventListener('pointercancel', drop);
  button.addEventListener('click', () => {
    if (!pulled) go();
    pulled = false;
  });
  new IntersectionObserver(([e]) => (seen = e.isIntersecting)).observe(button);
  function hang() {
    const P = pet.palette,
      long = 25 + pull - snap * 14,
      wag = calm ? 0 : button.matches(':hover,:focus-visible') ? 2.6 : 1.4;
    tc.clearRect(0, 0, 40, 90);
    drawSerpent(
      tc,
      {
        x: 20,
        tail: long,
        head: -2,
        r: 4,
        wave: pull ? 0.5 : wag,
        t: calm ? 0 : t * 0.8,
        still: 16
      },
      P
    );
    drawEmber(tc, 20 + (pull ? 0 : wag * Math.sin(-t * 2.56) * (calm ? 0 : 1)), long, t, P, -1);
  }
  function fly(dt) {
    ride.k += dt / TIME;
    const k = clamp(ride.k),
      h = rv.height,
      long = h * 0.95,
      e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2,
      head = h + 12 - k * (h + long + 44),
      P = pet.palette;
    if (ride.k > 0.12) pet.away = true;
    const y = Math.round(ride.y * (1 - e));
    lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y);
    rv.style.visibility = 'visible';
    rc.clearRect(0, 0, WIDE, h);
    drawSerpent(rc, { x: WIDE / 2, tail: head + long, head: head + 6, r: 6, wave: 6, t: t * 3 }, P);
    drawEmber(rc, WIDE / 2 + 6 * Math.sin(-t * 9.6), head + long, t * 2, P, -1);
    drawFace(rc, { open: true }, P, Math.round((WIDE - FW) / 2), Math.round(head - FH / 2));
    if (k >= 1) {
      top();
      end();
    }
  }
  let last = performance.now();
  const frame = now => {
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    requestAnimationFrame(frame);
    if (document.hidden) return;
    t += dt;
    snap = Math.max(0, snap - dt * 4);
    if (seen) hang();
    if (ride) fly(dt);
  };
  requestAnimationFrame(frame);
}
