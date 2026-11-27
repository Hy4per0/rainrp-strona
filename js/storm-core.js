// Pure storm logic (no DOM): deterministic RNG, lightning geometry, flash rate limiting, rain density.

/** mulberry32: small deterministic PRNG, values in [0, 1). */
export function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Midpoint displacement along y: x is jittered, y stays exact, so y never goes backwards.
// Displacement halves per level, so total deviation from the straight line stays below `spread`.
function jagged(rng, from, to, detail, spread) {
  let pts = [from, to];
  let d = spread / 2;
  for (let i = 0; i < detail; i++) {
    const next = [pts[0]];
    for (let j = 1; j < pts.length; j++) {
      const a = pts[j - 1], b = pts[j];
      next.push({ x: (a.x + b.x) / 2 + (rng() * 2 - 1) * d, y: (a.y + b.y) / 2 }, b);
    }
    pts = next;
    d /= 2;
  }
  return pts;
}

/** Lightning bolt: main path plus 1-3 shorter branches that start on main points. */
export function boltPath(rng, from, to, { detail = 6, spread = 120 } = {}) {
  const main = jagged(rng, from, to, detail, spread);
  const branches = [];
  const count = 1 + Math.floor(rng() * 3);
  for (let i = 0; i < count; i++) {
    const start = main[1 + Math.floor(rng() * (main.length - 2))];
    const side = rng() < 0.5 ? -1 : 1;
    const end = {
      x: start.x + side * (30 + rng() * spread),
      y: start.y + (to.y - start.y) * (0.2 + rng() * 0.3),
    };
    branches.push(jagged(rng, start, end, Math.max(2, detail - 2), spread / 3));
  }
  return { main, branches };
}

/** WCAG 2.3.1 guard: min gap between flashes and at most `maxPerSecond` in any 1 s window. */
export class FlashLimiter {
  constructor({ minGapMs = 4000, maxPerSecond = 3, disabled = false } = {}) {
    this.minGapMs = minGapMs;
    this.maxPerSecond = maxPerSecond;
    this.disabled = disabled;
    this.log = [];
  }

  allow(nowMs) {
    if (this.disabled || !Number.isFinite(nowMs)) return false; // fail closed on bad timestamps
    const last = this.log[this.log.length - 1];
    if (last !== undefined && nowMs - last < this.minGapMs) return false;
    this.log = this.log.filter((t) => nowMs - t < 1000);
    if (this.log.length >= this.maxPerSecond) return false;
    this.log.push(nowMs);
    return true;
  }
}

/** Number of rain drops for a viewport width; far fewer under reduced motion. */
export function rainDensity(widthPx, reducedMotion) {
  const base = Math.min(220, Math.max(30, Math.round(widthPx / 8)));
  return reducedMotion ? Math.round(base / 5) : base;
}
