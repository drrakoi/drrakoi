import test from 'node:test';
import assert from 'node:assert/strict';
import { Fling, PULL } from '../assets/js/fling/engine.js';
import { LEVELS, W, H, R } from '../assets/js/fling/levels.js';

/* plays a list of flings, waiting for him to stop in between */
function play(level, shots) {
  const g = new Fling(level);
  for (const [a, p] of shots) {
    g.fling(-Math.cos(a) * p, Math.sin(a) * p);
    for (let i = 0; i < 2000 && g.state === 'fly'; i++) g.step();
    if (g.state === 'home') break;
  }
  return g;
}
const AIMS = [];
for (let a = 8; a <= 172; a += 6)
  for (const p of [60, 50, 40, 30]) AIMS.push([(a * Math.PI) / 180, p]);
/* the fewest flings that get him home: breadth first over places he can stop */
export function solve(level, most) {
  let front = [[]];
  const been = new Set();
  let wins = 0;
  for (let n = 1; n <= most; n++) {
    const next = [];
    for (const shots of front)
      for (const aim of AIMS) {
        const g = play(level, [...shots, aim]);
        if (g.state === 'home') wins++;
        else {
          const key =
            [g.x / 12, g.y / 12, +g.open].map(Math.round).join() +
            g.parts.map(p => +p.gone).join('');
          if (!been.has(key)) {
            been.add(key);
            next.push([...shots, aim]);
          }
        }
      }
    if (wins) return { flings: n, wins };
    front = next;
  }
  return null;
}
for (const [i, l] of LEVELS.entries())
  test(`${l.file} can be finished in ${l.par}`, () => {
    const best = solve(i, l.par);
    assert.ok(best, 'nobody gets home');
    if (process.env.SHOW) console.log(l.file, best);
  });
test('he always stops, inside the page', () => {
  for (let i = 0; i < LEVELS.length; i++)
    for (const aim of AIMS) {
      const g = play(i, [aim]);
      assert.notEqual(g.state, 'fly');
      assert.ok(g.x >= R - 1 && g.x <= W - R + 1 && g.y >= R - 1 && g.y <= H - R + 1);
    }
});
test('a tiny tug does nothing, a huge one is capped', () => {
  const g = new Fling(0);
  assert.equal(g.fling(2, 2), false);
  g.fling(-900, 0);
  const far = g.vx;
  const h = new Fling(0);
  h.fling(-PULL, 0);
  assert.equal(far, h.vx);
});
test('falling in a hole costs the fling and puts him back', () => {
  const g = new Fling(5);
  g.fling(-20, 8);
  for (let i = 0; i < 2000 && g.state === 'fly'; i++) g.step();
  assert.equal(g.flings, 1);
  assert.deepEqual([g.x, g.y], LEVELS[5].start);
});
