/* The page: he lives on its lines ([data-p]), and everything else reacts to him. */
{
  const $ = s => document.querySelector(s),
    $$ = s => [...document.querySelectorAll(s)],
    clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
    mix = (a, b, t) => a + (b - a) * t,
    rand = (a, b) => a + Math.random() * (b - a),
    any = a => a[(Math.random() * a.length) | 0],
    esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const root = document.documentElement,
    calm = matchMedia('(prefers-reduced-motion:reduce)').matches,
    LIVE = !!(window.gsap && window.ScrollTrigger) && !calm,
    phone = () => innerWidth <= 760;
  let lenis = null,
    pal = { ...PAL };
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
    const t = h.textContent;
    h.setAttribute('aria-label', t);
    h.innerHTML = t
      .split(' ')
      .map(
        w =>
          `<span class="w" aria-hidden="true">${[...w].map(c => `<i>${esc(c)}</i>`).join('')}</span>`
      )
      .join(' ');
  }
  const hop = e => {
    const i = e.target.closest?.('.w i');
    if (i && !i.classList.contains('hop')) {
      i.classList.add('hop');
      SND.tick();
      setTimeout(() => i.classList.remove('hop'), 420);
    }
  };
  addEventListener('pointerover', hop, { passive: true });
  addEventListener(
    'pointerover',
    e => {
      if (
        e.pointerType === 'mouse' &&
        e.target.closest?.('.btn,.chip,.link') &&
        !e.target.closest('.btn,.chip,.link').contains(e.relatedTarget)
      )
        SND.tick();
    },
    { passive: true }
  );
  addEventListener('pointerdown', e => e.target.closest?.('.btn,.chip') && SND.press(), {
    passive: true
  });

  /* ---------- where he can stand ---------- */
  const cv = $('#pet'),
    cx = cv.getContext('2d'),
    fc = $('#fire'),
    fx = fc.getContext('2d'),
    bc = $('#bug'),
    bx = bc.getContext('2d'),
    bub = $('#bub');
  const perch = el => ({
    el,
    s: (el.dataset.s || '3,3').split(',').map(Number),
    x: (el.dataset.x || '0,0').split(',').map(Number),
    m: el.dataset.m,
    say: el.dataset.say,
    still: 'still' in el.dataset,
    grow: 'grow' in el.dataset,
    game: 'game' in el.dataset,
    bed: 'bed' in el.dataset,
    field: 'field' in el.dataset
  });
  const perches = $$('[data-p]').map(perch),
    fields = new Map($$('[data-field]').map(el => [el, perch(el)]));
  const pet = {
    x: 0,
    y: 0,
    s: 1,
    dir: 1,
    at: null,
    go: 0,
    fly: null,
    mood: 'idle',
    until: 0,
    wait: 0,
    love: 0,
    blink: 0,
    nb: 2,
    aim: 1
  };
  let T = 0,
    mx = innerWidth * 0.3,
    my = innerHeight * 0.4,
    moved = -9,
    growP = 0,
    forced = null,
    field = null,
    awake = 0,
    sayT = 0,
    typing = 0,
    lastStep = 0,
    game = null;
  const spot = p => {
    const r = p.el.getBoundingClientRect(),
      s = Math.min(p.s[phone() ? 1 : 0], (innerHeight * 0.42) / 42),
      w = PW * s;
    if (p.game) {
      const u = game?.u || 3;
      return { s: u * 0.52, y: r.bottom - 3 - 21 * u, a: r.left + 42 * u, b: r.left + 42 * u };
    }
    const a = r.left + r.width * p.x[0],
      one = p.x[0] === p.x[1],
      b = r.left + r.width * p.x[1] - w,
      lo = one ? a - w / 2 : Math.min(a, innerWidth - w - 4);
    return { s, y: r.top, a: lo, b: one ? lo : Math.max(lo, Math.min(b, innerWidth - w - 2)) };
  };
  const say = (t, d = 1.9) => {
      bub.textContent = t;
      bub.style.opacity = 1;
      sayT = T + d;
    },
    feel = (m, d) => {
      pet.mood = m;
      pet.until = T + d;
    };
  const choose = () => {
    if (field) return field;
    if (forced) return forced;
    const vh = innerHeight;
    let best = null,
      bd = 1e9;
    for (const p of perches) {
      const r = p.el.getBoundingClientRect(),
        y = p.game ? r.bottom : r.top;
      if (y < vh * 0.24 || y > vh * 1.02) continue;
      const d = Math.abs(y - vh * (p.grow ? 0.8 : 0.74)) - (p === pet.at ? vh * 0.16 : 0);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    return best;
  };
  function flame() {
    const f = Math.floor(T * 16) % 3;
    fx.clearRect(0, 0, 30, 13);
    const q = (x, y, w, h, k) => {
      fx.fillStyle = k;
      fx.fillRect(x, y, w, h);
    };
    q(0, 5, 5, 3, '#fff3a8');
    q(3, 4, 7, 5, '#ffe14a');
    q(8, 3 - (f === 1), 7, 7 + (f === 1), '#ffb01f');
    q(13, 2 - (f === 2), 7, 9 + (f === 2), '#ff7a1a');
    q(19, 3 + (f === 0), 5, 7 - (f === 0) * 2, '#ee3f22');
    q(6, 5, 9, 2, '#fff3a8');
    q(24, ((f * 4) % 9) + 1, 2, 2, '#ee3f22');
    q(27, (f * 5 + 3) % 10, 2, 2, '#ffb01f');
  }
  let bug = null,
    nextBug = 4,
    fireT = 0;
  const killBug = () => {
    if (!bug || bug.dead || fireT) return;
    pet.aim = bug.x + 6 * pet.s > pet.x + (PW / 2) * pet.s ? 1 : -1;
    fireT = 0.55;
    feel('fire', 0.6);
    SND.fire();
  };
  bc.addEventListener('pointerdown', killBug);
  cv.addEventListener('pointerdown', () => {
    if (pet.at?.grow) return;
    if (pet.at?.bed && !awake) {
      say('five more minutes');
      awake = 2.5;
      SND.purr();
      return;
    }
    feel('happy', 0.9);
    SND.hi();
    say(any(['hey!', 'again!', 'rawr', '{|..|}', 'hi hi hi']), 1.1);
  });
  addEventListener(
    'pointermove',
    e => {
      const d = Math.hypot(e.clientX - mx, e.clientY - my);
      mx = e.clientX;
      my = e.clientY;
      moved = T;
      if (e.target === cv && !pet.fly && !pet.at?.grow) {
        pet.love += d * 0.006;
        if (pet.love > 0.8 && !(pet.at?.bed && !awake)) {
          if (pet.mood !== 'pet' || T > pet.until) {
            SND.purr();
            const h = document.createElement('span');
            h.className = 'hrt';
            h.textContent = '<3';
            h.style.cssText = `left:${mx + rand(-20, 20)}px;top:${my - 40}px`;
            document.body.append(h);
            setTimeout(() => h.remove(), 1000);
          }
          feel('pet', 0.7);
        }
      }
    },
    { passive: true }
  );
  const land = p => {
    const s = spot(p);
    pet.at = p;
    pet.x = clamp(pet.x, s.a, s.b);
    pet.go = pet.x;
    pet.wait = T + rand(0.8, 2);
    pet.fly = null;
    pet.until = 0;
    if (p.say) say(p.say, 1.5);
  };
  function live(dt) {
    T += dt;
    const p = choose();
    pet.love = Math.max(0, pet.love - dt * 0.9);
    awake = Math.max(0, awake - dt);
    typing = Math.max(0, typing - dt);
    if (!pet.at && p) {
      const s = spot(p);
      pet.s = s.s;
      pet.x = mix(s.a, s.b, 0.6);
      pet.y = s.y;
      land(p);
    }
    if (p && p !== pet.at && !pet.fly) {
      pet.fly = { p, k: 0, x: pet.x, y: clamp(pet.y, -80, innerHeight + 160), s: pet.s };
      bug = null;
      fireT = 0;
      fc.style.visibility = 'hidden';
      SND.hop();
      bub.style.opacity = 0;
    }
    let m = 'idle';
    if (pet.fly) {
      const f = pet.fly;
      if (p && p !== f.p) Object.assign(f, { x: pet.x, y: pet.y, s: pet.s, p, k: 0 });
      f.k += calm ? 1 : dt / 0.85;
      const s = spot(f.p),
        k = clamp(f.k),
        e = k * k * (3 - 2 * k),
        tx = clamp(f.x, s.a, s.b);
      pet.dir = tx >= f.x ? 1 : -1;
      pet.x = mix(f.x, tx, e);
      pet.s = mix(f.s, s.s, e);
      pet.y = mix(f.y, s.y, e) - Math.sin(k * Math.PI) * 70;
      m = 'fly';
      if (k >= 1) {
        pet.x = tx;
        pet.y = s.y;
        pet.s = s.s;
        land(f.p);
      }
    } else if (pet.at) {
      const a = pet.at,
        s = spot(a);
      pet.s = s.s;
      pet.y = s.y;
      pet.x = clamp(pet.x, s.a, s.b);
      if (a.grow) {
        m = growP < 0.24 ? 'egg' : growP < 0.48 ? 'crack' : growP < 0.74 ? 'baby' : 'fly';
        if (m === 'fly') {
          const k = (growP - 0.74) / 0.26,
            e = k * k * (3 - 2 * k);
          pet.y -= e * innerHeight * 0.2 + Math.sin(T * 2.2) * 10 * e;
          pet.x += Math.sin(T * 0.8) * e * Math.min(260, innerWidth * 0.2);
          pet.dir = Math.cos(T * 0.8) >= 0 ? 1 : -1;
        }
      } else if (T < pet.until) m = pet.mood;
      else if (a.field) m = typing ? 'type' : 'idle';
      else if (a.bed) {
        m = awake ? 'idle' : 'sleep';
        if (m === 'sleep' && T - sayT > 1.4 && pet.y < innerHeight + 20) say('z z z', 1.8);
      } else if (!a.game && !calm) {
        const mid = pet.x + (PW / 2) * pet.s;
        if (bug && !bug.dead) {
          const right = bug.x > mid;
          pet.go = clamp(right ? bug.x - 48 * pet.s : bug.x + 12 * pet.s, s.a, s.b);
          if (
            (right && bug.x - mid < 42 * pet.s && bug.age > 1.4) ||
            (!right && mid - bug.x < 46 * pet.s && bug.age > 1.4)
          )
            killBug();
        } else if (T - moved < 2 && my > pet.y - innerHeight * 0.55 && s.b - s.a > 60) {
          pet.go = clamp(mx - (PW / 2) * pet.s, s.a, s.b);
          pet.wait = T + 1.5;
        } else if (T > pet.wait) {
          pet.go = rand(s.a, s.b);
          pet.wait = T + rand(3, 6);
        }
        if (T >= pet.until) {
          const d = pet.go - pet.x,
            v = (30 + pet.s * 22) * dt;
          if (Math.abs(d) > Math.max(6, v)) {
            pet.x += Math.sign(d) * v;
            pet.dir = Math.sign(d);
            m = 'walk';
            if (T - lastStep > 0.25) {
              lastStep = T;
              SND.step();
            }
          } else m = a.m || 'idle';
        } else m = pet.mood;
      } else m = a.m || 'idle';
    }
    const A = pet.at;
    if (!bug && A && !pet.fly && !A.still && !A.game && !calm && T > nextBug) {
      const r = A.el.getBoundingClientRect(),
        d = Math.random() < 0.5 ? 1 : -1;
      bug = { x: d > 0 ? r.left - 20 : Math.min(r.right, innerWidth) + 10, d, age: 0, dead: 0 };
    }
    if (bug) {
      bug.age += dt;
      const u = Math.max(2, Math.round(pet.s * 0.62));
      if (bug.dead) {
        bug.dead += dt;
        if (bug.dead > 0.5) {
          bug = null;
          nextBug = T + rand(5, 10);
        }
      } else bug.x += bug.d * dt * (40 + pet.s * 5);
      if (bug) {
        const y = A ? A.el.getBoundingClientRect().top : pet.y;
        bx.clearRect(0, 0, 13, 9);
        if (bug.dead) {
          bx.fillStyle = '#160638';
          for (let i = 0; i < 6; i++)
            bx.fillRect(
              (i * 5 + Math.floor(bug.dead * 20)) % 13,
              8 - Math.floor(bug.dead * 14) - (i % 3),
              1,
              1
            );
        } else drawBug(bx, T);
        bc.style.transform = `translate(${bug.d > 0 ? bug.x : bug.x + 13 * u}px,${y - 9 * u}px) scale(${u * bug.d},${u})`;
        if (bug.x < -60 || bug.x > innerWidth + 60) {
          bug = null;
          nextBug = T + 4;
        }
      }
    }
    bc.style.visibility = bug ? 'visible' : 'hidden';
    if (fireT) {
      pet.dir = pet.aim;
      fireT = Math.max(0, fireT - dt);
      flame();
      const s = pet.s;
      fc.style.visibility = 'visible';
      fc.style.transform = `translate(${pet.x + (pet.dir > 0 ? 25 : 19) * s}px,${pet.y - 22 * s}px) rotate(${pet.dir * 24}deg) scale(${s * 1.1 * pet.dir},${s * 1.1})`;
      if (fireT < 0.2 && bug && !bug.dead) {
        bug.dead = 0.01;
        SND.eat();
        say(any(['nom', 'crunch', 'fixed!', 'mm, spicy']), 1);
      }
      if (!fireT) fc.style.visibility = 'hidden';
    }
    pet.nb -= dt;
    if (pet.nb < 0) {
      pet.blink = 0.13;
      pet.nb = rand(1.8, 5);
    }
    pet.blink = Math.max(0, pet.blink - dt);
    const mid = pet.x + (PW / 2) * pet.s,
      flip = m === 'walk' || m === 'fly' || fireT ? pet.dir : 1,
      look =
        m === 'walk' || m === 'type'
          ? m === 'type'
            ? 0
            : 1
          : clamp(Math.round((mx - mid) / (innerWidth * 0.12)), -1, 1) * flip,
      hidden = A?.game && !pet.fly;
    cv.style.visibility = hidden ? 'hidden' : 'visible';
    if (!hidden && pet.y > -10 && pet.y - PH * pet.s < innerHeight + 10)
      drawPet(
        cx,
        { t: T, mood: m, look, lookY: my > pet.y || m === 'type' ? 1 : 0, blink: pet.blink > 0 },
        pal
      );
    cv.style.transform = `translate(${Math.round(flip < 0 ? pet.x + PW * pet.s : pet.x)}px,${Math.round(pet.y - FEET * pet.s)}px) scale(${pet.s * flip},${pet.s})`;
    if (T > sayT) bub.style.opacity = 0;
    const bw = bub.offsetWidth;
    bub.style.transform = `translate(${Math.round(clamp(mid - bw / 2, 8, innerWidth - bw - 8))}px,${Math.round(Math.max(8, pet.y - (m === 'sleep' ? 34 : 43) * pet.s - 46))}px)`;
  }
  let last = performance.now();
  const loop = t => {
    const dt = clamp((t - last) / 1000, 0.001, 0.05);
    last = t;
    if (!document.hidden) {
      live(dt);
      rail(dt);
    }
    requestAnimationFrame(loop);
  };

  /* ---------- the scrollbar ---------- */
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
        t: T,
        mood: munch && ((T * 9) | 0) % 2 ? 'eat' : munch ? 'run' : 'stand',
        blink: pet.blink > 0
      },
      pal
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

  /* ---------- calling him over ---------- */
  $$('[data-row]').forEach(r => {
    const p = perches.find(q => q.el === r.nextElementSibling);
    r.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'touch') forced = p;
    });
    r.addEventListener('pointerleave', () => (forced = null));
  });
  addEventListener('scroll', () => (forced = null), { passive: true });
  game = mountGame($('.game'), { pal: () => pal });

  /* ---------- take him along ---------- */
  const told = t => ($('#told').textContent = t),
    copy = async () => {
      try {
        await navigator.clipboard.writeText('{|..|}');
        told('Copied. Paste him somewhere useful.');
        feel('happy', 1);
        SND.hi();
      } catch {
        told('Your browser blocked copying. He is easy to type, though.');
      }
    };
  $('#copy').onclick = $('#typed').onclick = copy;
  $('#cols').innerHTML =
    '<legend class="sr">Change his colour</legend>' +
    COLOURS.map(
      ([n], i) =>
        `<label title="${n}"><input type="radio" name="col" id="col${i}" value="${i}" ${i ? '' : 'checked'} aria-label="${n}"><canvas></canvas></label>`
    ).join('');
  const eggs = () =>
    $$('#cols label').forEach((l, i) => {
      const c = l.querySelector('canvas'),
        P = { ...PAL, ...COLOURS[i][1] },
        on = l.querySelector('input').checked;
      if (on) {
        c.width = MW;
        c.height = MH;
        drawMini(c.getContext('2d'), { mood: 'stand' }, P);
      } else {
        c.width = 26;
        c.height = 32;
        const o = document.createElement('canvas');
        o.width = PW;
        o.height = PH;
        drawPet(o.getContext('2d'), { mood: 'egg', t: 1.1 }, P);
        c.getContext('2d').drawImage(o, -9, -14);
      }
      c.style.width = on ? '58px' : '34px';
    });
  eggs();
  $('#cols').onchange = e => {
    pal = { ...PAL, ...COLOURS[+e.target.value][1] };
    root.style.setProperty('--pet', pal.v);
    eggs();
    feel('happy', 1);
    SND.power();
  };
  $('#keep').onclick = async () => {
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 1200;
      const x = c.getContext('2d'),
        o = document.createElement('canvas');
      o.width = PW;
      o.height = PH;
      drawPet(o.getContext('2d'), {}, pal);
      x.imageSmoothingEnabled = false;
      x.drawImage(o, 50, 25, PW * 25, PH * 25);
      const b = await new Promise(r => c.toBlob(r, 'image/png')),
        n = 'drrakoi.png';
      if (window.claude?.use) {
        const d = await window.claude.use('downloads');
        if (!d) return told('Saving is not available here. A screenshot works too.');
        await d.save({ filename: n, data: b });
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(b);
        a.download = n;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }
      told('Saved. Be nice to him.');
    } catch {
      told('The picture was not saved. Press the button to try again.');
    }
  };

  /* ---------- contact ---------- */
  const C = window.CONFIG || {};
  $('#reach').innerHTML = C.email
    ? `<a class="link" href="mailto:${esc(C.email)}">${esc(C.email)}</a>`
    : `<a class="link" href="https://github.com/${esc(C.github)}">Find me on GitHub</a>`;
  const ta = $('#ms'),
    meter = $('#meter');
  meter.innerHTML = '<i></i>'.repeat(12) + '<span></span>';
  const cells = [...meter.querySelectorAll('i')],
    fit = () => {
      ta.style.height = 'auto';
      ta.style.height = Math.min(320, ta.scrollHeight) + 'px';
      const n = ta.value.trim().length,
        k = Math.min(12, Math.ceil(n / 12));
      cells.forEach((c, i) => c.classList.toggle('on', i < k));
      meter.querySelector('span').textContent = !n
        ? 'He reads everything.'
        : k < 5
          ? 'Go on...'
          : k < 12
            ? "That's a good start."
            : 'He likes this one.';
    };
  fit();
  $('#form').addEventListener('input', e => {
    typing = 1.1;
    if (e.target.matches('input:not([type=checkbox]),textarea')) SND.key();
    e.target.closest('.field')?.classList.remove('bad');
    fit();
  });
  $('#form').addEventListener('focusin', e => {
    const f = e.target.closest('[data-field]');
    if (f) field = fields.get(f);
  });
  $('#form').addEventListener('focusout', () =>
    setTimeout(() => {
      if (!document.activeElement?.closest('[data-field]')) {
        field = null;
        awake = 4;
      }
    }, 60)
  );
  $('#form').onsubmit = async e => {
    e.preventDefault();
    const n = $('#nm').value.trim(),
      m = ta.value.trim(),
      s = $('#sent'),
      need = $$('#needs :checked').map(i => i.value);
    if (!m) {
      s.textContent = 'Write a line about it first.';
      const f = ta.closest('.field');
      f.classList.remove('bad');
      void f.offsetWidth;
      f.classList.add('bad');
      SND.hit();
      ta.focus();
      return;
    }
    try {
      await navigator.clipboard.writeText(
        `Hi Kejdi,\n\n${m}${need.length ? `\n\nI need: ${need.join(', ')}` : ''}${n ? `\n\n${n}` : ''}`
      );
      s.textContent = 'Copied, and Drrakoi approves. Now send it to me.';
      awake = 8;
      say('good one');
      feel('happy', 1.2);
      SND.win();
    } catch {
      s.textContent = 'Your browser blocked copying. Select your text and copy it by hand.';
    }
  };

  /* ---------- no internet? ---------- */
  addEventListener('offline', () => say('no internet. still hungry.', 4));
  addEventListener('online', () => say("we're back!", 2.5));
  if (
    'serviceWorker' in navigator &&
    (location.protocol === 'https:' || location.hostname === 'localhost') &&
    !window.claude
  )
    navigator.serviceWorker.register('sw.js').catch(() => {});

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
  $$('header a').forEach(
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
    gsap.from(set($('h1')), from);
    for (const h of $$('h2'))
      if (!h.closest('#gs'))
        gsap.from(set(h), { ...from, scrollTrigger: { trigger: h, start: 'top 88%' } });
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
            growP = s.progress;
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
      tl.set(a, { visibility: 'visible' }, cut[i]);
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
  requestAnimationFrame(loop);
}
