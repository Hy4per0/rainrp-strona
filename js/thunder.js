// Opt-in synthesized thunder. AudioContext is created on the first click (autoplay policy).
const KEY = 'rainrp.sound';

export function initThunder(button) {
  let ctx = null;
  let on = false;
  try { on = localStorage.getItem(KEY) === 'on'; } catch { /* storage blocked: stay off */ }
  // Pressed only while audio really runs: a stored 'on' has no context until the first click.
  const sync = () => button.setAttribute('aria-pressed', String(on && !!ctx));
  sync();

  function rumble(full) {
    const t0 = ctx.currentTime + 0.3 + Math.random() * 0.9;
    const len = 2.5 + Math.random() * 1.5;
    const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * (len + 0.5)), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.setValueAtTime(800, t0);
    lp.frequency.exponentialRampToValueAtTime(120, t0 + len);
    const g = ctx.createGain();
    const peak = full ? 0.5 : 0.25;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + len);
    src.connect(lp).connect(g).connect(ctx.destination);
    src.start(t0); src.stop(t0 + len + 0.5);
  }

  // Steady rain bed: looped noise, band-limited to the hiss of drops, quiet under the thunder.
  function rain() {
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 500;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 1.5);
    src.connect(hp).connect(lp).connect(g).connect(ctx.destination);
    src.start();
  }

  // Far thunder without a visible strike, so the storm is heard between flashes.
  const distant = () => setTimeout(() => { if (on && ctx && !document.hidden) rumble(false); distant(); }, 20000 + Math.random() * 25000);

  button.addEventListener('click', () => {
    on = !(on && ctx);
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* ignore */ }
    if (on && !ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); rain(); distant(); }
    if (on) { ctx.resume(); rumble(false); } // instant answer to the click
    else if (ctx) ctx.suspend();
    sync();
  });

  // Stored 'on' stays silent (and unpressed) until a click creates the context.
  window.addEventListener('rainrp:strike', (e) => { if (on && ctx) rumble(e.detail.full); });
}
