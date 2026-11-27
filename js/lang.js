// Language shockwave: "out" grows a dark disc with an amber ring from the origin (resolves with its canvas), "in" opens a hole from the same point.
// No full-screen flash: the cover is the page's own dark blue, the only bright things are a thin ring and sparks.
const SPARK = '255,176,56';
const BG0 = 'rgb(8,14,26)', BG1 = 'rgb(14,30,52)';
const OUT_MS = 620, IN_MS = 820;
const ease = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)); // expo-out: fast jump, long soft landing

export function burst(origin, mode) {
  const c = document.createElement('canvas');
  c.className = 'lang-fx';
  c.setAttribute('aria-hidden', 'true');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = innerWidth, h = innerHeight;
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  document.body.append(c);
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const { x, y } = origin;
  const R = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 40;
  const ms = mode === 'out' ? OUT_MS : IN_MS;
  const sparks = Array.from({ length: 90 }, () => {
    const a = Math.random() * Math.PI * 2, v = 200 + Math.random() * 1100;
    return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.45 + Math.random() * 0.5, hot: Math.random() < 0.35 };
  });
  const t0 = performance.now();
  let prev = t0;
  return new Promise((done) => {
    (function frame(now) {
      const t = Math.max(0, Math.min((now - t0) / ms, 1)), dt = Math.max(0, Math.min((now - prev) / 1000, 0.05)); // rAF time can precede t0
      prev = now;
      const r = R * ease(t);
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
      const g = ctx.createRadialGradient(x, y, 0, x, y, R);
      g.addColorStop(0, BG1); g.addColorStop(1, BG0);
      ctx.fillStyle = g;
      if (mode === 'out') { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
      const fade = mode === 'out' ? 1 : 1 - t;
      for (const [lw, a] of [[16, 0.12], [6, 0.3], [2, 1]]) {
        ctx.lineWidth = lw;
        ctx.strokeStyle = `rgba(${SPARK},${a * fade})`;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (const s of sparks) {
        s.life -= dt;
        if (s.life <= 0) continue;
        const drag = Math.pow(0.04, dt);
        s.vx *= drag; s.vy = s.vy * drag + 500 * dt; // gravity pulls the embers down
        s.x += s.vx * dt; s.y += s.vy * dt;
        ctx.strokeStyle = s.hot ? `rgba(255,236,200,${Math.min(1, s.life * 2)})` : `rgba(${SPARK},${Math.min(1, s.life * 2)})`;
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03); ctx.stroke();
      }
      if (t < 1 || (mode === 'in' && sparks.some((s) => s.life > 0))) requestAnimationFrame(frame);
      else { if (mode === 'in') c.remove(); done(c); }
    })(t0);
  });
}
