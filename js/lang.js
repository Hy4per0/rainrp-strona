// Language shockwave: a thin amber ring expands from the clicked button. `onRadius(r)` is called every frame so the caller can
// reveal the new language exactly inside the ring. Nothing is covered: the canvas only draws the ring, a faint trailing band and embers.
let SPARK = '255,70,190'; // overwritten from --spark-rgb in wave()
const MS = 1200;
const ease = (t) => 1 - Math.pow(1 - Math.min(t, 1), 4); // quart-out: fast jump, soft landing, but slow enough to watch the words change

export function wave(origin, onRadius) {
  SPARK = getComputedStyle(document.documentElement).getPropertyValue('--spark-rgb').replace(/\s/g, '') || SPARK;
  const c = document.createElement('canvas');
  c.className = 'lang-fx';
  c.setAttribute('aria-hidden', 'true');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = innerWidth, h = innerHeight;
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  document.body.append(c);
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const { x, y } = origin; // viewport coordinates
  const R = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 60;
  const embers = [];
  const ember = (ax, ay, a, v) => embers.push({ x: ax, y: ay, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.35 + Math.random() * 0.4, hot: Math.random() < 0.35 });
  for (let i = 0; i < 40; i++) ember(x, y, Math.random() * Math.PI * 2, 150 + Math.random() * 700);
  const t0 = performance.now();
  let prev = t0;
  return new Promise((done) => {
    (function frame(now) {
      const t = Math.max(0, Math.min((now - t0) / MS, 1)), dt = Math.max(0, Math.min((now - prev) / 1000, 0.05)); // rAF time can precede t0
      prev = now;
      const r = R * ease(t);
      onRadius(r, t);
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
      if (r > 1) {
        const band = ctx.createRadialGradient(x, y, Math.max(0, r - 90), x, y, r);
        band.addColorStop(0, `rgba(${SPARK},0)`); band.addColorStop(1, `rgba(${SPARK},${0.16 * (1 - t)})`);
        ctx.fillStyle = band;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        for (const [lw, a] of [[10, 0.12], [4, 0.35], [1.6, 1]]) {
          ctx.lineWidth = lw; ctx.strokeStyle = `rgba(${SPARK},${a * (1 - t * t)})`;
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
        }
      }
      if (t < 0.7) for (let i = 0; i < 3; i++) { const a = Math.random() * Math.PI * 2; ember(x + Math.cos(a) * r, y + Math.sin(a) * r, a, 40 + Math.random() * 120); }
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (const s of embers) {
        s.life -= dt;
        if (s.life <= 0) continue;
        const drag = Math.pow(0.04, dt);
        s.vx *= drag; s.vy = s.vy * drag + 400 * dt; // gravity pulls embers down
        s.x += s.vx * dt; s.y += s.vy * dt;
        ctx.strokeStyle = s.hot ? `rgba(255,225,245,${Math.min(1, s.life * 2)})` : `rgba(${SPARK},${Math.min(1, s.life * 2)})`;
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03); ctx.stroke();
      }
      if (t < 1 || embers.some((s) => s.life > 0)) requestAnimationFrame(frame);
      else { c.remove(); done(); }
    })(t0);
  });
}
