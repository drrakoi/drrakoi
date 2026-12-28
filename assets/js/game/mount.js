import { BugRun } from './engine.js';
/* wires a .game block: canvas, start button, key caps and touch buttons */
export function mountGame(root, o = {}) {
  const q = s => root.querySelector(s),
    start = q('[data-start]'),
    modes = root.querySelectorAll('[data-mode]'),
    progress = q('[data-progress]'),
    day = q('[data-day]'),
    out = q('[data-score]'),
    caps = [...root.querySelectorAll('[data-act]')];
  const g = new BugRun(q('canvas'), {
    ...o,
    onProgress: game => {
      if (progress) progress.value = Math.min(110, game.run);
      const name = ['MON', 'TUE', 'WED', 'THU', 'FRI'][game.day];
      if (day && day.textContent !== name) day.textContent = name;
    },
    onKey: (a, on) => caps.forEach(c => c.dataset.act === a && c.classList.toggle('down', on)),
    onState: (s, g) => {
      root.dataset.state = s;
      for (const mode of modes) mode.disabled = s === 'play' || s === 'pause';
      if (start)
        start.querySelector('.lb').textContent = {
          demo: 'Start Monday',
          play: 'Pause',
          pause: 'Carry on',
          over: 'Try again',
          win: 'One more week'
        }[s];
      if (out)
        out.textContent =
          (s === 'over' || s === 'win' ? `Score: ${g.total} · ${g.eaten} bugs · ` : '') +
          (g.best ? `Best: ${g.best}` : '');
    }
  });
  for (const mode of modes)
    mode.addEventListener('change', () => {
      g.setMode(mode.value);
      q('[data-hint]').textContent =
        mode.value === 'chill' ? '5 hearts · Slower pace' : '3 hearts · Full speed';
    });
  start?.addEventListener('click', () => {
    g.state === 'play' ? g.pause() : g.go();
    g.cv.focus({ preventScroll: true });
  });
  for (const c of caps) {
    const a = c.dataset.act;
    c.addEventListener('pointerdown', e => {
      e.preventDefault();
      c.setPointerCapture(e.pointerId);
      g.cv.focus({ preventScroll: true });
      if (g.state !== 'play' && !g.tryGo()) return;
      g.press(a);
    });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'])
      c.addEventListener(t, () => g.release(a));
    c.addEventListener('click', e => {
      if (e.detail !== 0) return;
      g.cv.focus({ preventScroll: true });
      if (g.state !== 'play' && !g.tryGo()) return;
      g.press(a);
      g.release(a);
    });
    c.addEventListener('contextmenu', e => e.preventDefault());
  }
  return g;
}
