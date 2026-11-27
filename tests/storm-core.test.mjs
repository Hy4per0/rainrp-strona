import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng, boltPath, FlashLimiter, rainDensity } from '../js/storm-core.js';

const from = { x: 200, y: 0 };
const to = { x: 260, y: 800 };
const spread = 120;
const lineX = (y) => from.x + ((to.x - from.x) * (y - from.y)) / (to.y - from.y);

test('createRng is deterministic and within [0,1)', () => {
  const a = createRng(7), b = createRng(7), c = createRng(8);
  const sa = Array.from({ length: 20 }, a);
  assert.deepEqual(sa, Array.from({ length: 20 }, b));
  assert.notDeepEqual(sa, Array.from({ length: 20 }, c));
  assert.ok(sa.every((v) => v >= 0 && v < 1));
});

test('boltPath: same seed gives identical output', () => {
  assert.deepEqual(boltPath(createRng(3), from, to, { spread }), boltPath(createRng(3), from, to, { spread }));
});

test('boltPath: main path endpoints, monotonic y, bounded by spread', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const { main } = boltPath(createRng(seed), from, to, { spread });
    assert.deepEqual(main[0], from);
    assert.deepEqual(main[main.length - 1], to);
    for (let i = 1; i < main.length; i++) assert.ok(main[i].y >= main[i - 1].y, `seed ${seed} y not monotonic at ${i}`);
    for (const p of main) assert.ok(Math.abs(p.x - lineX(p.y)) <= spread, `seed ${seed} point off the line`);
  }
});

test('boltPath: 1-3 branches, each starting on a main point', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const { main, branches } = boltPath(createRng(seed), from, to, { spread });
    assert.ok(branches.length >= 1 && branches.length <= 3, `seed ${seed}: ${branches.length} branches`);
    for (const b of branches) {
      assert.ok(main.some((p) => p.x === b[0].x && p.y === b[0].y), `seed ${seed} branch not on main`);
      assert.ok(b.length >= 2);
    }
  }
});

test('FlashLimiter default spacing', () => {
  const l = new FlashLimiter();
  assert.equal(l.allow(0), true);
  assert.equal(l.allow(1000), false);
  assert.equal(l.allow(4000), true);
});

test('FlashLimiter burst never exceeds 3 per second', () => {
  const l = new FlashLimiter({ minGapMs: 0 });
  const granted = [];
  for (let t = 0; t < 3000; t += 100) if (l.allow(t)) granted.push(t);
  assert.ok(granted.length > 0);
  for (const t of granted) assert.ok(granted.filter((g) => g >= t && g < t + 1000).length <= 3, `window at ${t}`);
});

test('FlashLimiter disabled never allows', () => {
  const l = new FlashLimiter({ disabled: true });
  for (const t of [0, 5000, 1e9]) assert.equal(l.allow(t), false);
});

test('rainDensity scales with width and shrinks for reduced motion', () => {
  assert.ok(rainDensity(390, false) < rainDensity(1440, false));
  assert.ok(rainDensity(1440, true) <= rainDensity(1440, false) / 4);
  assert.ok(rainDensity(390, false) > 0);
});

test('FlashLimiter fails closed on bad timestamps', () => {
  const l = new FlashLimiter();
  assert.equal(l.allow(0), true);
  for (const t of [NaN, undefined, 1]) assert.equal(l.allow(t), false);
});
