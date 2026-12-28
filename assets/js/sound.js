import { readSetting, saveSetting } from './shared/storage.js';
/* An 8-bit voice. Silent until someone turns it on; after that it remembers. */
export const SND = (() => {
  let ac = null,
    out;
  const tone = (f, d = 0.07, w = 0, v = 0.12, type = 'square', to) => {
    if (!ac) return;
    const t = ac.currentTime + w,
      o = ac.createOscillator(),
      g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.linearRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(v, t);
    g.gain.setValueAtTime(v, t + d * 0.6);
    g.gain.linearRampToValueAtTime(0, t + d);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + d + 0.01);
  };
  const noise = (d = 0.3, v = 0.14, hold = 14) => {
    if (!ac) return;
    const n = (ac.sampleRate * d) | 0,
      b = ac.createBuffer(1, n, ac.sampleRate),
      x = b.getChannelData(0);
    let h = 0;
    for (let i = 0; i < n; i++) {
      if (i % hold === 0) h = Math.random() * 2 - 1;
      x[i] = h * (1 - i / n);
    }
    const s = ac.createBufferSource(),
      g = ac.createGain();
    g.gain.value = v;
    s.buffer = b;
    s.connect(g).connect(out);
    s.start();
  };
  /* a sung "ah": a buzzy tone pushed through the two resonances of an open mouth */
  const sing = (f, d = 0.4, w = 0) => {
    if (!ac) return;
    const t = ac.currentTime + w,
      o = ac.createOscillator(),
      wob = ac.createOscillator(),
      depth = ac.createGain(),
      g = ac.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f * 0.97, t);
    o.frequency.linearRampToValueAtTime(f, t + 0.05);
    wob.frequency.value = 5.6;
    depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(f * 0.012, t + d);
    wob.connect(depth).connect(o.frequency);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.5, t + 0.03);
    g.gain.setValueAtTime(0.5, t + d * 0.6);
    g.gain.linearRampToValueAtTime(0, t + d);
    for (const [at, q, v] of [
      [760, 5, 0.9],
      [1180, 7, 0.55],
      [f, 1.2, 0.5]
    ]) {
      const b = ac.createBiquadFilter(),
        a = ac.createGain();
      b.type = 'bandpass';
      b.frequency.value = at;
      b.Q.value = q;
      a.gain.value = v;
      o.connect(b).connect(a).connect(g);
    }
    g.connect(out);
    for (const n of [o, wob]) {
      n.start(t);
      n.stop(t + d + 0.02);
    }
  };
  const run = (a, d, v) => a.forEach((f, i) => tone(f, d, i * d, v));
  const api = {
    get on() {
      return !!ac;
    },
    get now() {
      return ac ? ac.currentTime : 0;
    },
    sing,
    stomp: (w = 0) => tone(150, 0.13, w, 0.3, 'triangle', 42),
    tap: (w = 0) => tone(2400, 0.02, w, 0.03),
    async toggle(quiet) {
      if (ac) {
        ac.close();
        ac = null;
        return false;
      }
      try {
        ac = new (window.AudioContext || webkitAudioContext)();
        out = ac.createBiquadFilter();
        out.type = 'lowpass';
        out.frequency.value = 5200;
        const g = ac.createGain();
        g.gain.value = 0.55;
        out.connect(g).connect(ac.destination);
        await ac.resume();
        if (!quiet) api.hi();
      } catch {
        ac = null;
      }
      return !!ac;
    },
    hi: () => run([523, 659, 784], 0.07),
    hop: () => tone(330, 0.11, 0, 0.09, 'square', 660),
    flap: () => tone(440, 0.08, 0, 0.08, 'square', 780),
    eat: (n = 0) => {
      const k = 2 ** (Math.min(n, 12) / 12);
      tone(660 * k, 0.045);
      tone(990 * k, 0.08, 0.045);
    },
    stretch: k => tone(120 + k * 260, 0.03, 0, 0.05, 'triangle'),
    fling: () => tone(300, 0.2, 0, 0.12, 'square', 900),
    bonk: v => tone(90 + v * 140, 0.06, 0, 0.05 + v * 0.08, 'triangle', 60),
    step: () => tone(110, 0.02, 0, 0.045),
    hit: () => {
      tone(220, 0.28, 0, 0.14, 'sawtooth', 55);
      noise(0.2, 0.1);
    },
    fire: () => noise(0.3, 0.15),
    // two voices a little apart rub into a growl, with breath on top
    roar: () => {
      tone(150, 0.6, 0, 0.13, 'sawtooth', 58);
      tone(157, 0.6, 0, 0.1, 'sawtooth', 55);
      tone(75, 0.5, 0.05, 0.14, 'square', 40);
      noise(0.6, 0.1, 40);
    },
    smash: () => {
      noise(0.18, 0.16, 30);
      tone(140, 0.1, 0, 0.12, 'square', 60);
    },
    power: () => run([392, 523, 659, 1047], 0.055),
    day: () => run([523, 523, 784], 0.09),
    win: () => run([523, 659, 784, 1047, 784, 1047], 0.11),
    purr: () => {
      for (let i = 0; i < 8; i++) tone(70, 0.02, i * 0.045, 0.14, 'triangle');
    },
    key: () => tone(500 + Math.random() * 400, 0.025, 0, 0.05),
    tick: () => tone(880, 0.018, 0, 0.035),
    press: () => tone(196, 0.05, 0, 0.09, 'square', 130)
  };
  const press = api.toggle;
  api.toggle = async quiet => {
    const on = await press(quiet);
    for (const b of document.querySelectorAll('[data-sound]')) b.setAttribute('aria-pressed', on);
    return on;
  };
  return api;
})();
/* any <button data-sound> on the page becomes the switch */
document.addEventListener('click', async e => {
  if (e.target.closest?.('[data-sound]')) saveSetting('drrakoi-sound', await SND.toggle());
});
/* Browsers only allow sound after a click or a key, so last time's choice comes back with the first one. */
if (readSetting('drrakoi-sound', false) === true) {
  const again = e => {
    for (const type of ['pointerup', 'keydown']) removeEventListener(type, again, true);
    // the switch itself already does it, and a song may have started the sound
    if (!SND.on && !e.target.closest?.('[data-sound]')) SND.toggle(true);
  };
  for (const type of ['pointerup', 'keydown']) addEventListener(type, again, true);
}
