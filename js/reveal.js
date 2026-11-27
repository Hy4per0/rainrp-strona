// Lights each [data-strike] element on first intersection, after a lightning strike on its rect.
export function initReveal(storm) {
  const els = [...document.querySelectorAll('[data-strike]')];
  const lightAll = () => els.forEach((el) => el.classList.add('is-lit'));
  try {
    if (!('IntersectionObserver' in window)) return lightAll();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        const el = e.target;
        // The hero (data-strike="hero") gets the full-screen strike, sections a local one.
        storm.strike(el.dataset.strike === 'hero' ? undefined : el.getBoundingClientRect())
          .catch(() => false)
          .then(() => el.classList.add('is-lit'));
      }
    }, { threshold: 0.35 });
    els.forEach((el) => io.observe(el));
  } catch {
    lightAll();
  }
}
