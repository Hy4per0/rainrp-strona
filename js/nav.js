// In-page navigation: internal links fetch the next page and swap header/main/footer, so the storm canvas, the sound state
// and scroll handling never restart. A language change plays the shockwave from lang.js. Falls back to a normal load on any failure.
import { initReveal } from './reveal.js';
import { initThunder } from './thunder.js';
import { initFrakcje } from './frakcje.js';
import { burst } from './lang.js';

export function initNav(storm) {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mount = () => { initFrakcje(document.querySelector('.frakcje')); initReveal(storm); };
  initThunder(document.querySelector('.sound'));
  mount();
  if (location.protocol === 'file:') return; // fetch() cannot read file:// pages; plain links keep working

  let token = 0;
  let here = location.pathname + location.search;

  function swap(doc) {
    document.title = doc.title;
    root.lang = doc.documentElement.lang;
    for (const sel of ['meta[name="description"]', 'meta[property^="og:"]', 'link[rel="alternate"]']) {
      document.head.querySelectorAll(sel).forEach((n) => n.remove());
      doc.head.querySelectorAll(sel).forEach((n) => document.head.append(document.importNode(n, true)));
    }
    const sound = document.querySelector('.sound'); // keeps its listener and audio state; only the label is translated
    for (const sel of ['.site-header', 'main', '.site-footer']) document.querySelector(sel).replaceWith(document.importNode(doc.querySelector(sel), true));
    const fresh = document.querySelector('.sound');
    sound.textContent = fresh.textContent;
    fresh.replaceWith(sound);
  }

  async function go(href, { push = true, origin = null } = {}) {
    const mine = ++token;
    const page = fetch(href).then((r) => {
      if (!r.ok || !(r.headers.get('content-type') || '').includes('html')) throw new Error(r.status);
      return r.text();
    }).then((t) => new DOMParser().parseFromString(t, 'text/html'));
    page.catch(() => {}); // handled below; avoids an unhandled rejection while the exit animation runs
    let cover = null;
    if (!reduced) {
      if (origin) cover = await burst(origin, 'out');
      else await document.querySelector('main').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'forwards' }).finished;
    }
    let doc;
    try { doc = await page; if (!doc.querySelector('main')) throw new Error('no main'); } catch { location.href = href; return; }
    if (mine !== token) { cover && cover.remove(); return; }
    if (push) history.pushState({}, '', href); // before the swap: relative links and images in the new markup resolve against the new URL
    here = location.pathname + location.search;
    swap(doc);
    const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) target.scrollIntoView(); else scrollTo(0, 0);
    const main = document.querySelector('main');
    main.tabIndex = -1;
    main.focus({ preventScroll: true });
    mount();
    if (origin && !reduced) { burst(origin, 'in'); cover && cover.remove(); } // the opening canvas paints its first (dark) frame synchronously
    else if (!reduced) main.animate([{ opacity: 0, transform: 'translateY(.6rem)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.16, 1, .3, 1)' });
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if ((a.target && a.target !== '_self') || a.hasAttribute('download') || a.origin !== location.origin) return;
    if (!/(\.html?|\/)$/.test(a.pathname)) return;
    if (a.pathname + a.search === here) return; // same page: native hash scrolling or reload
    e.preventDefault();
    let origin = null;
    if (a.closest('.lang') && a.dataset.lang !== root.lang) {
      const r = a.getBoundingClientRect();
      origin = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }
    go(a.href, { origin });
  });

  addEventListener('popstate', () => { if (location.pathname + location.search !== here) go(location.href, { push: false }); });
}
