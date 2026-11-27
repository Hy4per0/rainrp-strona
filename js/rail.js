// Page progress rail on the right edge: a thin gutter fills with rain-coloured water as you scroll, a drop marks the level.
// It replaces the native scrollbar (hidden in CSS) and works as one: click the gutter or drag the drop. Wheel, keys and touch scroll as usual.
export function initRail() {
  const rail = document.createElement('div');
  rail.className = 'rail';
  rail.setAttribute('aria-hidden', 'true');
  rail.innerHTML = '<i class="rail-fill"></i><i class="rail-drop"></i>';
  document.body.append(rail);
  const max = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
  let raf = 0;
  const paint = () => {
    raf = 0;
    rail.style.setProperty('--p', Math.min(1, Math.max(0, scrollY / max())).toFixed(4));
    rail.hidden = max() < 8;
  };
  const queue = () => { if (!raf) raf = requestAnimationFrame(paint); };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  new ResizeObserver(queue).observe(document.body); // page swaps change the document height
  const to = (e) => { const r = rail.getBoundingClientRect(); scrollTo({ top: max() * Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)), behavior: 'instant' }); };
  rail.addEventListener('pointerdown', (e) => { rail.setPointerCapture(e.pointerId); rail.classList.add('drag'); to(e); });
  rail.addEventListener('pointermove', (e) => { if (rail.hasPointerCapture(e.pointerId)) to(e); });
  rail.addEventListener('pointerup', (e) => { rail.releasePointerCapture(e.pointerId); rail.classList.remove('drag'); });
  paint();
}
