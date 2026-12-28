import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.document = { addEventListener() {} };
const saved = new Map();
globalThis.localStorage = {
  getItem: key => saved.get(key),
  setItem: (key, value) => saved.set(key, String(value))
};
const { BugRun } = await import('../assets/js/game/engine.js');
function game(mode = 'normal') {
  const instance = Object.create(BugRun.prototype);
  Object.assign(instance, {
    mode,
    keys: {},
    best: 0,
    W: 360,
    H: 120,
    G: 99,
    o: { onKey() {}, onState() {}, onProgress() {} }
  });
  instance.reset('play');
  return instance;
}
test('jump, flap and landing buffer stay distinct', () => {
  const g = game();
  g.press('jump');
  assert.equal(g.p.air, 1);
  assert.equal(g.p.vy, -168);
  g.release('jump');
  assert.equal(g.p.vy, -70);
  g.press('jump');
  assert.equal(g.p.air, 2);
  assert.equal(g.p.vy, -142);
  g.release('jump');
  g.press('jump');
  assert.equal(g.p.jumpBuffer, 0.12);
  g.p.y = g.G - 0.3;
  g.p.vy = 100;
  g.step(0.02);
  assert.equal(g.p.vy, -168);
  assert.equal(g.p.on, false);
  assert.equal(g.p.air, 1);
});
test('pause freezes simulation and clears held controls', () => {
  const g = game();
  g.press('right');
  g.press('jump');
  g.pause();
  const state = JSON.stringify({ time: g.t, run: g.run, player: g.p, score: g.score });
  g.step(1);
  assert.equal(JSON.stringify({ time: g.t, run: g.run, player: g.p, score: g.score }), state);
  assert.deepEqual(g.keys, {});
  g.go();
  assert.equal(g.state, 'play');
});
test('chill mode has extra lives and its own record', () => {
  const g = game('chill');
  assert.equal(g.lives, 5);
  g.score = 700;
  g.finish('over');
  assert.equal(saved.get('drrakoi-week-chill'), '700');
  assert.equal(saved.has('drrakoi-week'), false);
  g.setMode('normal');
  assert.equal(g.lives, 3);
  assert.equal(g.best, 0);
});
test('fire consumes heat, empty fire is rejected, heat recovers', () => {
  const g = game();
  g.heat = 1;
  g.fire();
  g.fire();
  assert.equal(g.fl.length, 1);
  assert.equal(g.heat, 0);
  g.step(0.02);
  assert.ok(g.heat > 0);
});
test('shield absorbs one hit and invulnerability prevents double damage', () => {
  const g = game();
  g.p.sh = 1;
  g.hurt();
  assert.equal(g.p.sh, 0);
  assert.equal(g.lives, 3);
  g.hurt();
  assert.equal(g.lives, 3);
  g.p.inv = 0;
  g.hurt();
  assert.equal(g.lives, 2);
  assert.equal(g.combo, 0);
});
test('resize preserves distance above ground and pauses active run', () => {
  const g = game();
  g.cv = { clientHeight: 420, clientWidth: 900 };
  g.p.y = g.G - 30;
  g.size();
  assert.equal(g.G - g.p.y, 30);
  assert.equal(g.state, 'pause');
});
test('winning ends the week and restart clears previous run state', () => {
  const g = game();
  g.run = 109.99;
  g.step(0.02);
  assert.equal(g.state, 'win');
  g.go();
  assert.equal(g.state, 'play');
  assert.equal(g.run, 0);
  assert.equal(g.score, 0);
  assert.equal(g.far, 0);
});
test('a jump mashed at the moment of losing does not skip the result', () => {
  const g = game();
  g.finish('over');
  assert.equal(g.tryGo(), false);
  assert.equal(g.state, 'over');
  g.step(0.8);
  assert.equal(g.tryGo(), true);
  assert.equal(g.state, 'play');
});
test('flapping out of a dive restores gliding', () => {
  const g = game();
  g.press('jump');
  g.release('jump');
  g.press('duck');
  assert.equal(g.p.dive, true);
  g.press('jump');
  assert.equal(g.p.dive, false);
});
test('an unchanged size does not interrupt a run', () => {
  const g = game();
  g.cv = { clientHeight: 420, clientWidth: 900 };
  g.size();
  g.go();
  g.size();
  assert.equal(g.state, 'play');
});
test('every character shown in the game can be drawn', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../assets/js/game/renderer.js', import.meta.url), 'utf8');
  const shown = [...source.matchAll(/'([A-Z][A-Z .,?!]+)'/g)].map(m => m[1]);
  assert.ok(shown.includes('READY?'));
  for (const text of [...shown, ...BugRun.LINES, ...BugRun.DAYS])
    for (const ch of text.replaceAll(' ', '')) assert.ok(BugRun.F[ch], `${ch} in ${text}`);
});
test('clouds keep their height as the world scrolls', async () => {
  const { landscape } = await import('../assets/js/shared/landscape.js');
  const clouds = scroll => {
    const found = new Map();
    const ctx = {
      fillRect(x, y, w, h) {
        if (w === 29 && h === 3) found.set(x + Math.floor(scroll * 0.2), y);
      }
    };
    landscape(ctx, 360, 99, scroll);
    return found;
  };
  const before = clouds(379),
    after = clouds(381);
  let shared = 0;
  for (const [x, y] of before)
    if (after.has(x)) {
      shared++;
      assert.equal(after.get(x), y);
    }
  assert.ok(shared >= 3);
});
