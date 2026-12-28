/* An 8-bit voice. Silent until someone turns it on. */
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
  const run = (a, d, v) => a.forEach((f, i) => tone(f, d, i * d, v));
  const api = {
    get on() {
      return !!ac;
    },
    async toggle() {
      if (ac) {
        ac.close();
        ac = null;
        return false;
      }
      try {
        ac = new (window.AudioContext || webkitAudioContext)();
        await ac.resume();
        out = ac.createBiquadFilter();
        out.type = 'lowpass';
        out.frequency.value = 5200;
        const g = ac.createGain();
        g.gain.value = 0.55;
        out.connect(g).connect(ac.destination);
        api.hi();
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
    step: () => tone(110, 0.02, 0, 0.045),
    hit: () => {
      tone(220, 0.28, 0, 0.14, 'sawtooth', 55);
      noise(0.2, 0.1);
    },
    fire: () => noise(0.3, 0.15),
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
  return api;
})();
/* any <button data-sound> on the page becomes the switch */
document.addEventListener('click', async e => {
  const b = e.target.closest?.('[data-sound]');
  if (b) {
    const on = await SND.toggle();
    b.setAttribute('aria-pressed', on);
  }
});
