export function bindGameInput(game) {
  const canvas = game.cv;
  canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    canvas.focus({ preventScroll: true });
    if (game.state === 'play') e.pointerType === 'mouse' ? game.fire() : game.press('jump');
    else game.tryGo();
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(event, () => game.release('jump'));
  const map = {
      ' ': 'jump',
      ArrowUp: 'jump',
      w: 'jump',
      ArrowDown: 'duck',
      s: 'duck',
      ArrowLeft: 'left',
      a: 'left',
      ArrowRight: 'right',
      d: 'right',
      f: 'fire',
      x: 'fire',
      Enter: 'fire'
    },
    of = e => map[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  addEventListener('keydown', e => {
    if (
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      e.target.closest?.('input,textarea,select,[contenteditable=true]') ||
      !game.seen
    )
      return;
    const a = of(e),
      mine =
        document.activeElement === canvas ||
        (game.o.full && document.activeElement === document.body);
    if (game.state === 'play' && mine) {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        game.pause();
        return;
      }
      if (!a) return;

      e.preventDefault();
      if (!e.repeat) game.press(a);
    } else if (
      ((a === 'jump' && e.key !== 'ArrowUp') || e.key === 'Enter') &&
      !e.repeat &&
      (mine || (game.played && document.activeElement === document.body))
    ) {
      e.preventDefault();
      game.tryGo();
    }
  });
  addEventListener('keyup', e => {
    const a = of(e);
    if (a) game.release(a);
  });
  addEventListener('blur', () => {
    game.clearKeys();
    game.pause(true);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) game.pause(true);
  });
  canvas.addEventListener('blur', e => {
    if (!e.relatedTarget?.closest('.game')) game.pause(true);
  });
}
