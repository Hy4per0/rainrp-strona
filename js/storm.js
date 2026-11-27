// Browser storm layer: cloud bank, three-depth rain with ground splashes, mist, lightning bolt and flash overlay.
// All flashes go through one FlashLimiter.
import { createRng, boltPath, FlashLimiter, rainDensity } from './storm-core.js';

const MAX_WIND_DEG = 8;
const BASE_WIND_DEG = 5; // rain never falls dead straight
const FLASH_PEAK = 0.5; // <= 0.55 (WCAG 2.3.1 plan limit), colour is never pure white
const FLASH_MS = 380; // <= 400
const BOLT_MS = 260;
const LIGHT = '167,234,255';
let SPARK = '255,70,190'; // overwritten from --spark-rgb in initStorm
const MAX_SPLASHES = 70;
// far -> near: share of drops, length, speed, width, alpha, where on screen they land (fraction of height range)
const LAYERS = [
  { share: 0.5, len: 8, v: 380, w: 0.6, a: 0.16, ground: [0.74, 0.88] },
  { share: 0.3, len: 16, v: 620, w: 0.9, a: 0.28, ground: [0.84, 0.96] },
  { share: 0.2, len: 28, v: 960, w: 1.3, a: 0.42, ground: [0.94, 1.02] },
];

// Tileable-in-x value noise, summed over octaves, rendered once into a small canvas that is stretched over the sky.
function cloudTexture(rng) {
  const W = 192, H = 96;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const cx = c.getContext('2d');
  const img = cx.createImageData(W, H);
  const octaves = [2, 4, 8, 16].map((gx) => {
    const gy = gx / 2 + 1;
    return { gx, gy, g: Array.from({ length: gx * gy }, rng) };
  });
  const smooth = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let n = 0, amp = 0.5;
      for (const { gx, gy, g } of octaves) {
        const fx = (x / W) * gx, fy = (y / H) * (gy - 1);
        const x0 = Math.floor(fx), y0 = Math.floor(fy);
        const tx = smooth(fx - x0), ty = smooth(fy - y0);
        const a = g[y0 * gx + (x0 % gx)], b = g[y0 * gx + ((x0 + 1) % gx)];
        const cc = g[(y0 + 1) * gx + (x0 % gx)], d = g[(y0 + 1) * gx + ((x0 + 1) % gx)];
        n += amp * ((a + (b - a) * tx) * (1 - ty) + (cc + (d - cc) * tx) * ty);
        amp /= 2;
      }
      const sky = Math.max(0, 1 - (y / H) * 1.25); // clouds thin out downwards
      const a = Math.min(1, Math.max(0, (n - 0.38) * 2.4)) * sky;
      const i = (y * W + x) * 4;
      img.data[i] = 52; img.data[i + 1] = 84; img.data[i + 2] = 124; img.data[i + 3] = Math.round(a * 150);
    }
  }
  cx.putImageData(img, 0, 0);
  return c;
}

export function initStorm(canvas) {
  SPARK = getComputedStyle(document.documentElement).getPropertyValue('--spark-rgb').replace(/\s/g, '') || SPARK;
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const limiter = new FlashLimiter({ disabled: reduced });
  const rng = createRng(Date.now());
  const clouds = cloudTexture(rng);
  const flash = document.createElement('div');
  flash.className = 'storm-flash';
  flash.setAttribute('aria-hidden', 'true');
  document.body.append(flash);

  let w = 0, h = 0, layers = [[], [], []], splashes = [], wind = 0, windTarget = 0, raf = 0, last = 0, bolt = null, destroyed = false, drift = 0, mx = -1e3, my = -1e3;
  let t = 0, gust = 0, gustT = -1e9, sheet = 0, lastScroll = scrollY; // gust: 0..1 strength; sheet: travel of the rain curtains

  const newDrop = (li, anywhere) => {
    const L = LAYERS[li];
    return { li, x: rng() * (w + 240) - 120, y: anywhere ? rng() * h : -30, len: L.len * (0.8 + rng() * 0.4), v: L.v * (0.9 + rng() * 0.2), gy: h * (L.ground[0] + rng() * (L.ground[1] - L.ground[0])) };
  };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(rainDensity(w, reduced) * 1.6);
    layers = LAYERS.map((L, li) => Array.from({ length: Math.round(n * L.share) }, () => newDrop(li, true)));
    splashes = [];
    draw();
  }

  function drawClouds(alpha, composite) {
    const cw = w * 1.3, ch = h * 0.6, off = ((drift % cw) + cw) % cw;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = composite;
    ctx.drawImage(clouds, -off, 0, cw, ch);
    ctx.drawImage(clouds, cw - off, 0, cw, ch);
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const age = bolt ? (performance.now() - bolt.t0) / BOLT_MS : 1;
    drawClouds(1, 'source-over');
    if (age < 1) drawClouds(0.9 * (1 - age), 'lighter'); // the strike lights the cloud bank from inside

    const slant = Math.tan(((BASE_WIND_DEG + wind) * Math.PI) / 180);
    // Gust curtains: wide slanted veils of denser rain that sweep across while a gust blows.
    if (gust > 0.02) {
      ctx.save();
      ctx.setTransform(ctx.getTransform().multiply(new DOMMatrix([1, 0, slant, 1, 0, 0])));
      for (let i = 0; i < 3; i++) {
        const span = w * 1.8, cx = ((sheet + i * span / 3) % span) - w * 0.4 - h * slant, bw = w * (0.18 + i * 0.07);
        const g = ctx.createLinearGradient(cx - bw, 0, cx + bw, 0);
        g.addColorStop(0, `rgba(${LIGHT},0)`); g.addColorStop(0.5, `rgba(${LIGHT},${0.12 * gust})`); g.addColorStop(1, `rgba(${LIGHT},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(cx - bw, 0, bw * 2, h);
      }
      ctx.restore();
    }
    const lit = age < 1 ? 1 + 2.4 * (1 - age) : 1; // drops catch the lightning
    ctx.lineCap = 'round';
    layers.forEach((drops, li) => {
      const L = LAYERS[li];
      ctx.lineWidth = L.w;
      // Streak = faint full length + brighter head, which reads as a tapering tail without a gradient per drop.
      for (const [from, alpha] of [[0, L.a * 0.55], [0.55, L.a]]) {
        ctx.strokeStyle = `rgba(${LIGHT},${Math.min(1, alpha * lit)})`;
        ctx.beginPath();
        for (const d of drops) {
          ctx.moveTo(d.x + d.len * slant * from, d.y + d.len * from);
          ctx.lineTo(d.x + d.len * slant, d.y + d.len);
        }
        ctx.stroke();
      }
    });

    ctx.lineWidth = 1;
    for (const s of splashes) {
      const t = s.age;
      ctx.strokeStyle = `rgba(${LIGHT},${0.4 * (1 - t) * s.a})`;
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, 1 + s.r * t, (1 + s.r * t) * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const mist = ctx.createLinearGradient(0, h * 0.55, 0, h);
    mist.addColorStop(0, `rgba(${LIGHT},0)`);
    mist.addColorStop(1, `rgba(${LIGHT},0.07)`);
    ctx.fillStyle = mist;
    ctx.fillRect(0, h * 0.55, w, h * 0.45);

    if (age >= 1) { bolt = null; return; }
    ctx.lineJoin = 'round';
    for (const [width, alpha, rgb] of [[16, 0.05, SPARK], [9, 0.08, LIGHT], [5, 0.25, LIGHT], [2, 0.9, LIGHT]]) { // warm haze, then glow: wide+faint -> thin+bright
      ctx.lineWidth = width;
      ctx.strokeStyle = `rgba(${rgb},${alpha * (1 - age)})`;
      ctx.beginPath();
      for (const path of [bolt.main, ...bolt.branches]) path.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();
    }
  }

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    t += dt;
    // Wind lives on its own: a slow sway, plus a gust every ~15 s that rises fast and dies over ~3 s.
    if (now - gustT > 6000 && rng() < dt / 15) gustT = now;
    const ga = (now - gustT) / 1000;
    gust = ga < 0.6 ? ga / 0.6 : Math.max(0, 1 - (ga - 0.6) / 2.6);
    const sway = Math.sin(t * 0.13) * 2 + Math.sin(t * 0.37 + 1) * 1.1;
    wind += (windTarget + sway + gust * 12 - wind) * Math.min(1, dt * 3);
    sheet += (260 + 900 * gust) * dt;
    drift += (5 + 25 * gust) * dt;
    const slant = Math.tan(((BASE_WIND_DEG + wind) * Math.PI) / 180);
    const scrolled = scrollY - lastScroll; // rain lives in the page's air: near drops travel with the scroll more than far ones
    lastScroll = scrollY;
    const speed = 1 + 0.35 * gust;
    for (const drops of layers) {
      for (const d of drops) {
        const py = d.y;
        d.y += d.v * speed * dt - scrolled * (0.15 + d.li * 0.25); d.x += d.v * speed * slant * dt;
        if (d.y < -60) d.y += h * 0.8; // pushed out above by a fast scroll: re-enter lower down instead of leaving the sky empty
        if (d.li > 0 && my >= py && my < d.y && Math.abs(d.x - mx) < 14 && splashes.length < MAX_SPLASHES) { // the pointer is an umbrella: drops burst on it
          splashes.push({ x: d.x, y: my, r: 5 + d.li * 4, a: 1, age: 0 });
          Object.assign(d, newDrop(d.li, false));
        } else if (d.y >= d.gy) {
          if (d.li > 0 && splashes.length < MAX_SPLASHES && rng() < 0.6) splashes.push({ x: d.x, y: d.gy, r: 4 + d.li * 5, a: 0.5 + d.li * 0.25, age: 0 });
          Object.assign(d, newDrop(d.li, false));
        }
      }
    }
    for (const s of splashes) s.age += dt / 0.45;
    splashes = splashes.filter((s) => s.age < 1);
    draw();
    raf = requestAnimationFrame(frame);
  }

  function start() { if (!reduced && !raf && !destroyed) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  const onVisibility = () => (document.hidden ? stop() : start());
  const onPointer = (e) => { mx = e.clientX; my = e.clientY; windTarget = (e.clientX / w - 0.5) * 2 * MAX_WIND_DEG; };

  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', onVisibility);
  if (!reduced) addEventListener('pointermove', onPointer);
  resize();
  start();

  return {
    async strike(target) {
      if (destroyed || document.hidden || !limiter.allow(performance.now())) return false;
      const full = !target;
      const cx = full ? w * (0.35 + rng() * 0.3) : target.left + target.width / 2;
      const end = { x: cx, y: full ? h * 0.45 : Math.max(60, target.top) };
      bolt = { ...boltPath(rng, { x: cx + (rng() - 0.5) * 120, y: 0 }, end), t0: performance.now() };
      flash.style.background = full
        ? `rgb(${LIGHT})`
        : `radial-gradient(ellipse ${Math.max(target.width, 200)}px ${Math.max(target.height, 200)}px at ${cx}px ${target.top + target.height / 2}px, rgba(${LIGHT},1), rgba(${LIGHT},0))`;
      flash.animate([{ opacity: 0 }, { opacity: FLASH_PEAK, offset: 0.12 }, { opacity: FLASH_PEAK * 0.3, offset: 0.4 }, { opacity: 0 }], { duration: FLASH_MS });
      window.dispatchEvent(new CustomEvent('rainrp:strike', { detail: { full } }));
      await new Promise((r) => setTimeout(r, 60)); // content appears at the flash peak
      return true;
    },
    destroy() {
      destroyed = true; stop();
      removeEventListener('resize', resize);
      removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', onVisibility);
      flash.remove();
    },
  };
}
