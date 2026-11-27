// Browser storm layer: rain canvas, lightning bolt and flash overlay. All flashes go through one FlashLimiter.
import { createRng, boltPath, FlashLimiter, rainDensity } from './storm-core.js';

const MAX_WIND_DEG = 8;
const FLASH_PEAK = 0.5; // <= 0.55 (WCAG 2.3.1 plan limit), colour is never pure white
const FLASH_MS = 380; // <= 400
const BOLT_MS = 260;
const LIGHT = '167,234,255';

export function initStorm(canvas) {
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const limiter = new FlashLimiter({ disabled: reduced });
  const rng = createRng(Date.now());
  const flash = document.createElement('div');
  flash.className = 'storm-flash';
  flash.setAttribute('aria-hidden', 'true');
  document.body.append(flash);

  let w = 0, h = 0, drops = [], wind = 0, windTarget = 0, raf = 0, last = 0, bolt = null, destroyed = false;

  const newDrop = (anywhere) => ({ x: rng() * (w + 200) - 100, y: anywhere ? rng() * h : -20, len: 10 + rng() * 14, v: 500 + rng() * 400 });

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = rainDensity(w, reduced);
    while (drops.length < n) drops.push(newDrop(true));
    drops.length = n;
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const slant = Math.tan((wind * Math.PI) / 180);
    ctx.strokeStyle = `rgba(${LIGHT},0.35)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const d of drops) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + d.len * slant, d.y + d.len); }
    ctx.stroke();
    if (!bolt) return;
    const age = (performance.now() - bolt.t0) / BOLT_MS;
    if (age >= 1) { bolt = null; return; }
    ctx.lineJoin = 'round';
    for (const [width, alpha] of [[9, 0.08], [5, 0.25], [2, 0.9]]) { // glow: wide+faint -> thin+bright
      ctx.lineWidth = width;
      ctx.strokeStyle = `rgba(${LIGHT},${alpha * (1 - age)})`;
      ctx.beginPath();
      for (const path of [bolt.main, ...bolt.branches]) path.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();
    }
  }

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    wind += (windTarget - wind) * Math.min(1, dt * 3);
    const slant = Math.tan((wind * Math.PI) / 180);
    for (const d of drops) {
      d.y += d.v * dt; d.x += d.v * slant * dt;
      if (d.y > h) Object.assign(d, newDrop(false));
    }
    draw();
    raf = requestAnimationFrame(frame);
  }

  function start() { if (!reduced && !raf && !destroyed) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  const onVisibility = () => (document.hidden ? stop() : start());
  const onPointer = (e) => { windTarget = (e.clientX / w - 0.5) * 2 * MAX_WIND_DEG; };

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
