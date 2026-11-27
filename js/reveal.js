// Lights each [data-strike] element on first intersection, after a lightning strike on its rect.
export function initReveal(storm) {
  const els = [...document.querySelectorAll('[data-strike]')].filter((el) => !el.classList.contains('is-lit')); // already-lit ones (in-page navigation) must not strike again
  const lightAll = () => els.forEach((el) => el.classList.add('is-lit'));
  try {
    if (!('IntersectionObserver' in window)) return lightAll();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        // Tall sections can never reach 35% of a short viewport (400% zoom): accept 35% of the viewport height instead.
        const seen = e.intersectionRatio >= 0.35 || (e.rootBounds && e.intersectionRect.height >= 0.35 * e.rootBounds.height);
        if (!e.isIntersecting || !seen) continue;
        io.unobserve(e.target);
        const el = e.target;
        // The hero (data-strike="hero") gets the full-screen strike, sections a local one.
        storm.strike(el.dataset.strike === 'hero' ? undefined : el.getBoundingClientRect())
          .catch(() => false)
          .then(() => el.classList.add('is-lit'));
      }
    }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) });
    els.forEach((el) => io.observe(el));
  } catch {
    lightAll();
  }
}
