import { clamp, reducedMotion } from '../shared/dom.js';
import { PAL, COLOURS, FW, drawFace, drawSerpent } from '../pet/sprites.js';
import { SND } from '../sound.js';
/* Eight dragons on a stave. How far each neck is pulled out is the note he sings; 0 is asleep. */
const NOTES = [0, 262, 294, 330, 392, 440, 523, 587, 659],
  NAMES = ['asleep', 'C', 'D', 'E', 'G', 'A', 'high C', 'high D', 'high E'],
  TOP = NOTES.length - 1,
  BEAT = 0.34,
  TUNES = ['13565320', '55608650', '31536580', '86535310', '15151630', '68536810'];
export function mountChoir(root) {
  const q = s => root.querySelector(s),
    stage = q('.stave'),
    cv = q('canvas'),
    c = cv.getContext('2d'),
    calm = reducedMotion(),
    tell = t => (q('[data-choir-status]').textContent = t),
    pals = COLOURS.map(([, own]) => ({ ...PAL, ...own }));
  let u = 3,
    w = 0,
    wide = 0,
    h = 0,
    t = 0,
    seen = false,
    on = false,
    lent = false,
    next = 0,
    step = 0,
    tune = 0;
  const choir = Array.from({ length: 8 }, (_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'slider');
    b.setAttribute('aria-label', `Dragon ${i + 1}`);
    b.setAttribute('aria-orientation', 'vertical');
    b.setAttribute('aria-valuemin', 0);
    b.setAttribute('aria-valuemax', TOP);
    stage.append(b);
    return { b, note: 0, y: 0, sung: -9, x: 0 };
  });
  const ground = () => h - 9,
    height = n => (n ? ground() - 28 - ((n - 1) / (TOP - 1)) * (h - 58) : ground() - 7);
  const set = (d, n, loud) => {
    n = clamp(Math.round(n), 0, TOP);
    if (n === d.note) return;
    d.note = n;
    d.b.setAttribute('aria-valuenow', n);
    d.b.setAttribute('aria-valuetext', NAMES[n]);
    if (loud && n) {
      d.sung = t;
      if (!on) SND.sing(NOTES[n], 0.3);
    }
  };
  const load = song => choir.forEach((d, i) => set(d, +song[i] || 0));
  const song = () => choir.map(d => d.note).join('');
  choir.forEach(d => {
    d.b.setAttribute('aria-valuenow', 0);
    d.b.setAttribute('aria-valuetext', NAMES[0]);
    let held = null;
    d.b.addEventListener('pointerdown', e => {
      d.b.setPointerCapture(e.pointerId);
      held = { y: e.clientY, off: e.clientY - d.y * u, moved: false };
      d.b.classList.add('held');
    });
    d.b.addEventListener('pointermove', e => {
      if (!held) return;
      if (Math.abs(e.clientY - held.y) > 4) held.moved = true;
      if (!held.moved) return;
      const y = (e.clientY - held.off) / u,
        low = height(1);
      set(d, y > low + 12 ? 0 : 1 + ((low - y) / (low - height(TOP))) * (TOP - 1), true);
    });
    const drop = () => {
      if (held && !held.moved) {
        if (!d.note) set(d, 4, true);
        else {
          d.sung = t;
          SND.sing(NOTES[d.note], 0.4);
        }
      }
      held = null;
      d.b.classList.remove('held');
    };
    d.b.addEventListener('pointerup', drop);
    d.b.addEventListener('pointercancel', () => {
      held = null;
      d.b.classList.remove('held');
    });
    d.b.addEventListener('keydown', e => {
      const to = {
        ArrowUp: d.note + 1,
        ArrowRight: d.note + 1,
        ArrowDown: d.note - 1,
        ArrowLeft: d.note - 1,
        Home: 0,
        End: TOP
      }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      set(d, to, true);
    });
  });
  const label = () => (q('[data-sing] .lb').textContent = on ? 'Hush' : 'Sing it');
  const hush = async () => {
    if (!on) return;
    on = false;
    label();
    // Leave the sound switch how it was.
    if (lent && SND.on) await SND.toggle(true);
    lent = false;
  };
  q('[data-sing]').onclick = async () => {
    if (on) return hush();
    if (!SND.on) lent = await SND.toggle(true);
    if (!SND.on) return tell('Your browser would not let them sing.');
    if (!choir.some(d => d.note)) load(TUNES[0]);
    on = true;
    step = 0;
    next = SND.now + 0.08;
    label();
    tell('');
  };
  q('[data-new]').onclick = () => {
    tune = (tune + 1) % TUNES.length;
    load(TUNES[tune]);
    tell('');
    if (!on) SND.power();
  };
  q('[data-share]').onclick = async () => {
    try {
      await navigator.clipboard.writeText(`${location.origin}${location.pathname}#song=${song()}`);
      tell('Copied. Whoever opens the link hears your song.');
    } catch {
      tell('Your browser blocked copying.');
    }
  };
  function sing() {
    // Notes are booked slightly early, so a busy page never makes them stumble.
    while (on && SND.now > next - 0.12) {
      const wait = Math.max(0, next - SND.now),
        d = choir[step % 8];
      SND.tap(wait);
      if (step % 4 === 0) SND.stomp(wait);
      if (d.note) {
        SND.sing(NOTES[d.note], BEAT * 1.15, wait);
        d.sung = t + wait;
      }
      d.turn = t + wait;
      step++;
      next += BEAT;
      if (next < SND.now) next = SND.now + BEAT;
    }
  }
  function draw() {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#1f0d49';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#6b52ad';
    for (let i = 0; i < 26; i++)
      if (calm || Math.floor(t * 1.5 + i) % 7) c.fillRect((i * 67) % w, (i * 41) % (h - 40), 1, 1);
    // the one whose turn it is stands in the light
    if (on)
      choir.forEach((d, i) => {
        const since = t - (d.turn ?? -9);
        if (since < 0 || since > BEAT) return;
        c.fillStyle = '#3a2275';
        for (let y = 0; y < ground(); y++) {
          const r = Math.round(4 + (y / h) * wide * 0.42);
          c.fillRect(Math.round((i + 0.5) * wide) - r, y, r * 2, 1);
        }
      });
    c.fillStyle = '#5a418f';
    for (let i = 0; i < 5; i++) c.fillRect(0, Math.round(height(1.5 + i * 1.5)), w, 1);
    c.fillStyle = '#160638';
    c.fillRect(0, ground(), w, 9);
    c.fillStyle = '#ffd92e';
    for (let x = 3; x < w; x += 12) c.fillRect(x, ground() + 4, 3, 2);
    choir.forEach((d, i) => {
      const P = pals[i % 4],
        x = Math.round((i + 0.5) * wide),
        since = t - d.sung,
        singing = since >= 0 && since < 0.32,
        asleep = !d.note,
        y = Math.round(d.y - (singing && !calm ? 2 : 0)),
        g = ground();
      // haunches and feet
      const lump = (r, top, f) => {
        c.fillStyle = f;
        c.fillRect(x - r, top + 2, r * 2 + 1, g - top - 2);
        c.fillRect(x - r + 2, top, r * 2 - 3, 2);
      };
      lump(9, g - 11, P.k);
      lump(8, g - 10, P.v);
      c.fillStyle = P.d;
      c.fillRect(x + 6, g - 7, 2, 7);
      c.fillStyle = P.h;
      for (const f of [-7, -5, 4, 6]) c.fillRect(x + f, g - 1, 1, 1);
      if (!asleep || y < g - 16)
        drawSerpent(
          c,
          {
            x,
            tail: g - 5,
            head: y + 5,
            r: 3,
            wave: calm ? 0 : singing ? 2.2 : 1.1,
            t: t + i,
            taper: 0,
            belly: true,
            still: 26
          },
          P
        );
      drawFace(
        c,
        { open: singing, blink: asleep || (!calm && (t + i * 0.7) % 4 < 0.12) },
        P,
        x - (FW >> 1),
        y - 7
      );
      if (singing) {
        // the note leaves
        const n = calm ? 0 : Math.round(since * 30);
        c.fillStyle = '#ffd92e';
        c.fillRect(x + 9, y - 12 - n, 1, 6);
        c.fillRect(x + 10, y - 12 - n, 2, 1);
        c.fillRect(x + 7, y - 7 - n, 3, 2);
      }
      if (asleep && !calm && Math.floor(t + i) % 3 === 0) {
        c.fillStyle = '#b9a6ff';
        c.fillRect(x + 9, y - 12, 4, 1);
        c.fillRect(x + 11, y - 11, 1, 1);
        c.fillRect(x + 10, y - 10, 1, 1);
        c.fillRect(x + 9, y - 9, 4, 1);
      }
      d.b.style.transform = `translate(-50%, ${Math.round((d.y - 9) * u)}px)`;
    });
  }
  const size = () => {
    u = clamp(Math.floor(stage.clientWidth / 8 / 21), 2, 5);
    w = cv.width = Math.ceil(stage.clientWidth / u);
    h = cv.height = Math.ceil(stage.clientHeight / u);
    cv.style.width = w * u + 'px';
    stage.style.setProperty('--head', 19 * u + 'px');
    // leave room for the long one down the side
    wide =
      (stage.clientWidth - (document.documentElement.classList.contains('rail') ? 44 : 0)) / u / 8;
    choir.forEach((d, i) => {
      d.y = height(d.note);
      d.b.style.left = (i + 0.5) * wide * u + 'px';
    });
    draw();
  };
  const linked = /^#song=([0-8]{8})$/.exec(location.hash);
  load(linked ? linked[1] : TUNES[0]);
  new ResizeObserver(size).observe(stage);
  size();
  if (linked) {
    tell('Someone sent you a song. Press Sing it.');
    addEventListener('load', () => setTimeout(() => root.scrollIntoView(), 300), { once: true });
  }
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (!seen) hush();
  }).observe(stage);
  document.addEventListener('visibilitychange', () => document.hidden && hush());
  let last = performance.now();
  const frame = now => {
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    requestAnimationFrame(frame);
    if (!seen || document.hidden) return;
    t += dt;
    if (on && !SND.on) {
      lent = false;
      hush();
    }
    sing();
    for (const d of choir) {
      const to = height(d.note);
      d.y = calm ? to : d.y + (to - d.y) * (1 - Math.exp(-dt * 18));
    }
    draw();
  };
  requestAnimationFrame(frame);
}
