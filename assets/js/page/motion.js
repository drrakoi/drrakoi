import { $, $$, clamp, esc, reducedMotion } from '../shared/dom.js';
import { SND } from '../sound.js';
export function mountMotion(pet) {
  const root = document.documentElement,
    calm = reducedMotion();
  const LIVE = !!(window.gsap && window.ScrollTrigger) && !calm;
  let lenis = null;
  if (LIVE) {
    gsap.registerPlugin(ScrollTrigger);
    root.classList.add('live');
    if (window.Lenis) {
      lenis = new Lenis({ lerp: 0.11 });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
  }
  /* ---------- headlines made of letters that hop ---------- */
  for (const h of $$('h1,h2')) {
    const lines = h.innerHTML.split(/<br\s*\/?>/i).map(line => {
      const span = document.createElement('span');
      span.innerHTML = line;
      return span.textContent;
    });
    h.setAttribute('aria-label', lines.join(' '));
    h.innerHTML = lines
      .map(line =>
        line
          .split(' ')
          .map(
            word =>
              `<span class="w" aria-hidden="true">${[...word].map(c => `<i>${esc(c)}</i>`).join('')}</span>`
          )
          .join(' ')
      )
      .join('<br>');
  }

  const hop = e => {
    const i = e.target.closest?.('.w i');
    if (i && !i.classList.contains('hop')) {
      i.classList.add('hop');
      setTimeout(() => i.classList.remove('hop'), 420);
    }
  };
  addEventListener('pointerover', hop, { passive: true });
  addEventListener('pointerdown', e => e.target.closest?.('.btn,.chip') && SND.press(), {
    passive: true
  });

  /* ---------- where you are ---------- */
  const places = $$('header nav [data-for]');
  if (places.length) {
    const spy = new IntersectionObserver(
      entries => {
        for (const e of entries)
          if (e.isIntersecting)
            for (const a of places)
              a.dataset.for.split(' ').includes(e.target.id)
                ? a.setAttribute('aria-current', 'true')
                : a.removeAttribute('aria-current');
      },
      { rootMargin: '-45% 0px -54% 0px' }
    );
    for (const s of $$('main > section')) spy.observe(s);
  }

  /* ---------- scroll ---------- */
  let ly = scrollY;
  addEventListener(
    'scroll',
    () => {
      const y = scrollY;
      if (Math.abs(y - ly) > 6) {
        $('header').classList.toggle('up', y > ly && y > 80);
        ly = y;
      }
    },
    { passive: true }
  );
  $$('a[href^="#"]:not(.skip-link)').forEach(
    a =>
      (a.onclick = e => {
        e.preventDefault();
        const h = a.getAttribute('href'),
          y = h === '#top' ? 0 : $(h).getBoundingClientRect().top + scrollY;
        lenis
          ? lenis.scrollTo(y, { duration: 1.5 })
          : scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' });
      })
  );
  if (LIVE) {
    const set = h => h.querySelectorAll('.w i'),
      from = {
        yPercent: 60,
        opacity: 0,
        duration: 0.32,
        stagger: { each: 0.018, from: 'start' },
        ease: 'steps(4)',
        clearProps: 'transform,opacity'
      };
    // Only the first headline arrives letter by letter; the rest come in word by word.
    gsap.from(set($('h1')), from);
    for (const h of $$('h2'))
      if (!h.closest('#gs'))
        gsap.from(h.querySelectorAll('.w'), {
          ...from,
          yPercent: 30,
          duration: 0.2,
          stagger: 0.03,
          scrollTrigger: { trigger: h, start: 'top 92%' }
        });
    for (const l of $$('.ln'))
      if (!l.closest('#gs'))
        gsap.from(l, {
          scaleX: 0,
          duration: 0.9,
          ease: 'steps(16)',
          scrollTrigger: { trigger: l, start: 'top 99%' }
        });
    const arts = $$('#gs article'),
      ticks = $$('#ticks li'),
      cut = [0, 0.24, 0.48, 0.74, 1],
      tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: '#grow',
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.35,
          onUpdate: s => {
            pet.progress = s.progress;
            const growP = s.progress;
            ticks.forEach((t, j) => {
              const k = clamp((growP - cut[j]) / (cut[j + 1] - cut[j]));
              t.classList.toggle('on', growP >= cut[j] && (growP < cut[j + 1] || j === 3));
              t.style.setProperty('--f', (Math.round(k * 12) / 12) * 100 + '%');
            });
          }
        }
      });
    ticks[0].classList.add('on');
    arts.forEach((a, i) => {
      const w = set(a.querySelector('h2')),
        p = a.querySelector('p');
      // The first one is visible from the start: a set() at time zero never plays on arrival.
      if (i) tl.set(a, { visibility: 'visible' }, cut[i]);
      else gsap.set(a, { visibility: 'visible' });
      if (i)
        tl.fromTo(
          w,
          { opacity: 0, yPercent: 40 },
          { opacity: 1, yPercent: 0, duration: 0.02, stagger: 0.0022, ease: 'steps(3)' },
          cut[i]
        ).fromTo(
          p,
          { opacity: 0 },
          { opacity: 1, duration: 0.03, ease: 'steps(4)' },
          cut[i] + 0.03
        );
      if (i < 3)
        tl.to(
          w,
          { opacity: 0, duration: 0.01, stagger: 0.0014, ease: 'steps(2)' },
          cut[i + 1] - 0.05
        )
          .to(p, { opacity: 0, duration: 0.02, ease: 'steps(3)' }, cut[i + 1] - 0.04)
          .set(a, { visibility: 'hidden' }, cut[i + 1]);
    });
    tl.set({}, {}, 1);
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
  }
  return lenis;
}

import { landscape } from '../shared/landscape.js';
import { isNight } from '../shared/theme.js';
export function mountScenery(pet, lenis) {
  const hero = $('#hero'),
    strip = $('.trio');
  function paint() {
    hero.style.setProperty('--strip', strip.offsetHeight + 3 + 'px');
    for (const canvas of $$('.horizon')) {
      canvas.width = Math.round(canvas.clientWidth / Math.max(3, canvas.clientHeight / 68));
      canvas.height = 68;
      landscape(canvas.getContext('2d'), canvas.width, 68, 0, 0, false, isNight());
    }
  }
  const observer = new ResizeObserver(paint);
  observer.observe(strip);
  observer.observe(hero);
  addEventListener('drrakoi:theme', paint);
  paint();
  $$('#ticks button').forEach(
    (button, index) =>
      (button.onclick = () => {
        const grow = $('#grow');
        const target = rootLive()
          ? grow.getBoundingClientRect().top +
            scrollY +
            (grow.offsetHeight - innerHeight) * [0.1, 0.34, 0.6, 0.93][index]
          : $$('#gs article')[index].getBoundingClientRect().top + scrollY - 80;
        if (lenis) lenis.scrollTo(target);
        else {
          pet.progress = index / 4;
          scrollTo(0, target);
        }
      })
  );
}
function rootLive() {
  return document.documentElement.classList.contains('live');
}
