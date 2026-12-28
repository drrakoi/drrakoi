import { $, $$, clamp, mix, rand, any, reducedMotion } from '../shared/dom.js';
import { PW, PH, FEET, PAL, drawPet, drawBug } from './sprites.js';
import { SND } from '../sound.js';
import { bugLines } from '../shared/theme.js';
export function mountPet() {
  const calm = reducedMotion(),
    phone = () => innerWidth <= 760;
  let pal = { ...PAL };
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
    drawn = -1,
    away = false,
    game = null,
    trick = null;
  const spot = p => {
    const r = p.el.getBoundingClientRect(),
      s = Math.min(
        p.s[phone() ? 1 : 0],
        (innerHeight * 0.42) / 42,
        (innerWidth * (phone() ? 0.6 : 0.36)) / PW
      ),
      w = PW * s,
      // Full width, even while the line is still drawing itself in.
      full = p.el.offsetWidth || r.width;
    if (p.game) {
      const u = game?.u || 3;
      return { s: u * 0.52, y: r.bottom - 3 - 21 * u, a: r.left + 42 * u, b: r.left + 42 * u };
    }
    const a = r.left + full * p.x[0],
      one = p.x[0] === p.x[1],
      b = r.left + full * p.x[1] - w,
      lo = one ? a - w / 2 : Math.min(a, innerWidth - w - 4);
    if (p.grow) {
      // Once he can fly he hovers, so flights in and out aim for the air, not the ground.
      const k = clamp((growP - 0.74) / 0.26),
        e = k * k * (3 - 2 * k),
        x = lo + Math.sin(T * 0.8) * e * Math.min(260, innerWidth * 0.2);
      return { s, y: r.top - e * innerHeight * 0.2 - Math.sin(T * 2.2) * 10 * e, a: x, b: x };
    }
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
    fireT = 0,
    hunting = false;
  const killBug = () => {
    if (!bug || bug.dead || fireT) return;
    pet.aim = bug.x + 6 * pet.s > pet.x + (PW / 2) * pet.s ? 1 : -1;
    fireT = 0.55;
    hunting = true;
    feel('fire', 0.6);
    SND.fire();
  };
  bc.addEventListener('pointerdown', killBug);
  const greet = () => {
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
  };
  cv.addEventListener('pointerdown', greet);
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
    if (!calm && !p.grow && !p.bed) feel('land', 0.16);
    // On phones his bubble would cover the text above the line.
    if (p.say && !phone()) say(p.say, 1.5);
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
      pet.fly = { p, k: 0, x: pet.x, y: clamp(pet.y, -80, innerHeight + PH * pet.s), s: pet.s };
      bug = null;
      fireT = 0;
      fc.style.visibility = 'hidden';
      SND.hop();
      bub.style.opacity = 0;
    }
    let m = 'idle';
    const flew = !!pet.fly;
    if (pet.fly) {
      const f = pet.fly;
      if (p && p !== f.p) Object.assign(f, { x: pet.x, y: pet.y, s: pet.s, p, k: 0 });
      f.k += calm ? 1 : dt / 0.85;
      const s = spot(f.p),
        k = clamp(f.k),
        e = k * k * (3 - 2 * k),
        tx = clamp(f.x, s.a, s.b);
      if (Math.abs(tx - f.x) > 8) pet.dir = tx > f.x ? 1 : -1;
      pet.x = mix(f.x, tx, e);
      // He is small for the trip: he shrinks as he leaves and only grows once he is nearly there.
      const small = Math.min(f.s, s.s, 3),
        size = u => u * u * (3 - 2 * u);
      pet.s =
        k < 0.5
          ? mix(f.s, small, size(clamp(k / 0.22)))
          : mix(small, s.s, size(clamp((k - 0.72) / 0.28)));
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
        if (m === 'fly') pet.dir = Math.cos(T * 0.8) >= 0 ? 1 : -1;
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
          bx.fillStyle = bugLines();
          for (let i = 0; i < 6; i++)
            bx.fillRect(
              (i * 5 + Math.floor(bug.dead * 20)) % 13,
              8 - Math.floor(bug.dead * 14) - (i % 3),
              1,
              1
            );
        } else drawBug(bx, T, 0, 0, undefined, false, bugLines());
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
      fc.style.transform = `translate(${pet.x + (pet.dir > 0 ? 30 : 14) * s}px,${pet.y - 25 * s}px) rotate(${pet.dir * 24}deg) scale(${s * 1.1 * pet.dir},${s * 1.1})`;
      if (hunting && fireT < 0.2 && bug && !bug.dead) {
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
      // He keeps facing the way he came, so touching down never mirrors him.
      flip = A?.grow && m !== 'fly' ? 1 : pet.dir,
      look =
        m === 'walk' || m === 'type'
          ? m === 'type'
            ? 0
            : 1
          : clamp(Math.round((mx - mid) / (innerWidth * 0.12)), -1, 1) * flip,
      hidden = away || (A?.game && !pet.fly);
    // Only the Fly button lifts him off his line. The last frame of a normal flight must not.
    if (m === 'fly' && trick && !pet.fly && !flew && !A?.grow && !calm) {
      const progress = clamp((T - trick.start) / 2.4);
      pet.y -= Math.sin(progress * Math.PI) * (80 + Math.sin(T * 7) * 12);
    }
    cv.style.visibility = hidden ? 'hidden' : 'visible';
    // In the air he never gets in the way of a click.
    cv.style.pointerEvents = pet.fly ? 'none' : '';
    // Position follows the page every frame; the drawing itself is fine at 30 a second.
    if (!hidden && T - drawn > 0.03 && pet.y > -10 && pet.y - PH * pet.s < innerHeight + 10) {
      drawn = T;
      drawPet(
        cx,
        { t: T, mood: m, look, lookY: my > pet.y || m === 'type' ? 1 : 0, blink: pet.blink > 0 },
        pal
      );
    }
    cv.style.transform = `translate(${Math.round(flip < 0 ? pet.x + PW * pet.s : pet.x)}px,${Math.round(pet.y - FEET * pet.s)}px) scale(${pet.s * flip},${pet.s})`;
    // no talking from off the screen
    if (away || T > sayT || pet.y < 40 || pet.y - PH * pet.s > innerHeight) bub.style.opacity = 0;
    const bw = bub.offsetWidth;
    bub.style.transform = `translate(${Math.round(clamp(mid - bw / 2, 8, innerWidth - bw - 8))}px,${Math.round(Math.max(8, pet.y - (m === 'sleep' ? 34 : 43) * pet.s - 46))}px)`;
  }
  let last = performance.now();
  const loop = t => {
    const dt = clamp((t - last) / 1000, 0.001, 0.05);
    last = t;
    if (!document.hidden) live(dt);
    requestAnimationFrame(loop);
  };

  /* ---------- calling him over ---------- */
  $$('[data-row]').forEach(r => {
    const p = perches.find(q => q.el === r.nextElementSibling);
    r.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'touch') forced = p;
    });
    r.addEventListener('pointerleave', () => (forced = null));
  });
  addEventListener('scroll', () => (forced = null), { passive: true });

  requestAnimationFrame(loop);
  return {
    say,
    feel,
    perform(mood, message) {
      awake = 8;
      trick = mood === 'fly' ? { start: T } : null;
      if (mood === 'fire') {
        fireT = 0.8;
        hunting = false;
        pet.aim = pet.dir;
      }
      feel(mood, 2.4);
      say(message, 2.4);
    },
    get palette() {
      return pal;
    },
    set palette(value) {
      pal = value;
    },
    get state() {
      return { t: T, blink: pet.blink > 0 };
    },
    set game(value) {
      game = value;
    },
    /* while the long version of him is on screen */
    set away(value) {
      away = value;
      if (value) bub.style.opacity = 0;
    },
    set progress(value) {
      growP = value;
    },
    focusField(element) {
      field = fields.get(element) || null;
    },
    type() {
      typing = 1.1;
    },
    wake() {
      awake = 8;
    }
  };
}
