// In-page navigation: internal links fetch the next page and swap header/main/footer, so the storm canvas, the sound state
// and scroll handling never restart. Pages are prefetched on hover/focus, so a click is instant. A language change plays a shockwave
// that swaps the words as it passes; other pages drop their elements in from above. Falls back to a normal load on any failure.
import { initReveal } from './reveal.js';
import { initThunder } from './thunder.js';
import { initFrakcje } from './frakcje.js';
import { wave } from './lang.js';
import { initGlass } from './glass.js';
import { initPhone } from './phone3d.js';
import { initRail } from './rail.js';

const PARTS = ['.site-header', 'main', '.site-footer'];
const DROP = 'h1, h2, p, li, .f, .flag, .shot, dt, dd, tr, summary, .hero-art';
const EASE = 'cubic-bezier(.16, 1, .3, 1)';

export function initNav(storm) {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lightAll = () => document.querySelectorAll('[data-strike]').forEach((el) => el.classList.add('is-lit'));
  const lightVisible = () => document.querySelectorAll('[data-strike]').forEach((el) => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('is-lit'); });
  const mount = ({ keepLit = false, visibleLit = false, live = false } = {}) => {
    // Sub-pages carry no data-strike in markup: every section and flagship gets struck like the home page.
    if (!document.querySelector('[data-strike]')) document.querySelectorAll('main > .block, .flag').forEach((el) => el.setAttribute('data-strike', ''));
    initFrakcje(document.querySelector('.frakcje'));
    if (!live) { initGlass(); initPhone(); } // live = the running phone and glass were carried over from the previous language
    if (keepLit) lightAll();
    else { if (visibleLit) lightVisible(); initReveal(storm); }
  };
  initThunder(document.querySelector('.sound'));
  initRail();
  mount();
  if (location.protocol === 'file:') return; // fetch() cannot read file:// pages; plain links keep working

  // One wrapper around the swappable parts, so the old page can be masked as a whole while the wave passes.
  const page = document.createElement('div');
  page.className = 'page';
  document.querySelector('.site-header').before(page);
  PARTS.forEach((sel) => page.append(document.querySelector(sel)));

  let here = location.pathname + location.search;
  let busy = false;
  const cache = new Map(); // href -> Promise<Document>; filled on hover/focus and for the other languages at start

  function load(href) {
    const url = new URL(href, location.href).href.split('#')[0];
    if (!cache.has(url)) {
      const p = fetch(url).then((r) => {
        if (!r.ok || !(r.headers.get('content-type') || '').includes('html')) throw new Error(r.status);
        return r.text();
      }).then((t) => {
        const doc = new DOMParser().parseFromString(t, 'text/html');
        if (!doc.querySelector('main')) throw new Error('no main');
        return doc;
      });
      p.catch(() => cache.delete(url)); // a failed prefetch must not poison later clicks
      cache.set(url, p);
    }
    return cache.get(url);
  }

  function swap(doc) {
    document.title = doc.title;
    root.lang = doc.documentElement.lang;
    for (const sel of ['meta[name="description"]', 'meta[property^="og:"]', 'link[rel="alternate"]']) {
      document.head.querySelectorAll(sel).forEach((n) => n.remove());
      doc.head.querySelectorAll(sel).forEach((n) => document.head.append(document.importNode(n, true)));
    }
    const sound = document.querySelector('.sound'); // keeps its listener and audio state; only the label is translated
    for (const sel of PARTS) page.querySelector(sel).replaceWith(document.importNode(doc.querySelector(sel), true));
    const fresh = document.querySelector('.sound');
    sound.textContent = fresh.textContent;
    fresh.replaceWith(sound);
  }

  // Each visible element falls in from slightly above, top to bottom.
  function dropIn() {
    if (reduced) return;
    const els = [...document.querySelectorAll('main')].flatMap((m) => [...m.querySelectorAll(DROP)])
      .filter((el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && !el.parentElement.closest(DROP); });
    els.forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(-1.8rem)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: Math.min(i * 45, 650), easing: EASE, fill: 'backwards' }));
  }

  // Same page in the other language: the ring starts at the click; the new markup is laid over the old one, clipped to the ring,
  // while the old one is masked out inside it. If the page is not cached yet the ring simply runs ahead and the layer joins it.
  async function langWave(href, push, origin, lang) {
    busy = true;
    root.lang = lang; // the switch thumb and active label move at the click, not when the wave ends
    let layer = null;
    root.style.setProperty('--wx', origin.x + 'px');
    root.style.setProperty('--wy', origin.y + scrollY + 'px'); // document coordinates: the wrapper starts at the top of the document
    root.style.setProperty('--wr', '0px');
    // The phone and glass are the same in every language: lift the running ones out of the masked page so the wave passes under them.
    const hero = document.querySelector('.hero');
    const live = hero ? [...hero.querySelectorAll(':scope > .hero-art, :scope > .glass')] : [];
    let box = null;
    if (live.length) {
      const r = hero.getBoundingClientRect();
      box = document.createElement('div');
      box.style.cssText = `position:absolute;left:${r.left + scrollX}px;top:${r.top + scrollY}px;width:${r.width}px;height:${r.height}px;pointer-events:none`;
      box.append(...live);
      page.after(box);
    }
    const ready = load(href).then((doc) => {
      if (push) history.pushState({}, '', href); // before building the layer: relative links and images resolve against the new URL
      here = location.pathname + location.search;
      layer = document.createElement('div');
      layer.className = 'lang-layer';
      layer.setAttribute('aria-hidden', 'true');
      layer.inert = true;
      PARTS.forEach((sel) => layer.append(document.importNode(doc.querySelector(sel), true)));
      layer.querySelectorAll('[data-strike]').forEach((el) => el.classList.add('is-lit'));
      if (box) layer.querySelectorAll('.hero-art').forEach((el) => el.remove());
      page.after(layer);
      page.classList.add('waving');
      return doc;
    });
    ready.catch(() => { location.href = href; });
    await wave(origin, (r) => root.style.setProperty('--wr', r + 'px'));
    let doc;
    try { doc = await ready; } catch { return; }
    swap(doc);
    const newHero = document.querySelector('.hero');
    if (box && newHero) {
      newHero.querySelector(':scope > .hero-art')?.replaceWith(live.find((el) => el.matches('.hero-art')));
      live.filter((el) => el.matches('.glass')).forEach((el) => newHero.append(el));
    }
    box?.remove();
    page.classList.remove('waving');
    layer.remove();
    mount({ keepLit: true, live: !!(box && newHero) });
    // Same page, other words: entrance animations (rise, pop, fade-in) must not replay. Infinite ones keep running.
    document.querySelector('main').getAnimations({ subtree: true })
      .filter((a) => Number.isFinite(a.effect?.getComputedTiming().endTime)).forEach((a) => a.finish());
    busy = false;
  }

  async function go(href, { push = true } = {}) {
    busy = true; // a second click during the fade would start a second swap
    try { await goNow(href, push); } finally { busy = false; }
  }

  async function goNow(href, push) {
    const loading = load(href);
    loading.catch(() => {}); // handled below; avoids an unhandled rejection while the exit animation runs
    if (!reduced) await document.querySelector('main').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: EASE, fill: 'forwards' }).finished;
    let doc;
    try { doc = await loading; } catch { location.href = href; return; }
    if (push) history.pushState({}, '', href); // before the swap: relative links and images in the new markup resolve against the new URL
    here = location.pathname + location.search;
    swap(doc);
    const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) target.scrollIntoView(); else scrollTo(0, 0);
    const main = document.querySelector('main');
    main.tabIndex = -1;
    main.focus({ preventScroll: true });
    mount({ visibleLit: true });
    dropIn();
  }

  const internal = (a) => a && a.hasAttribute('href') && (!a.target || a.target === '_self') && !a.hasAttribute('download') && a.origin === location.origin && /(\.html?|\/)$/.test(a.pathname);

  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!internal(a) || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.pathname + a.search === here && a.hash) return; // same page with an anchor: native hash scrolling
    e.preventDefault();
    if (a.pathname + a.search === here) { if (!busy) scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); return; } // the tab you are on: no reload
    if (busy) return;
    if (a.closest('.lang') && a.dataset.lang !== root.lang && !reduced) {
      const r = a.getBoundingClientRect();
      langWave(a.href, true, { x: r.left + r.width / 2, y: r.top + r.height / 2 }, a.dataset.lang);
    } else go(a.href);
  });

  const warm = (e) => { const a = e.target.closest && e.target.closest('a[href]'); if (internal(a) && a.pathname + a.search !== here) load(a.href).catch(() => {}); };
  document.addEventListener('pointerover', warm);
  document.addEventListener('focusin', warm);
  document.querySelectorAll('.lang a').forEach((a) => { if (a.dataset.lang !== root.lang) load(a.href).catch(() => {}); });

  // Hero mock: the phone follows the pointer on a spring (slight overshoot), the cards drift at other depths; lightning lights the phone.
  if (!reduced) {
    const tilt = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, raf: 0 };
    const step = () => {
      const art = document.querySelector('.hero-art');
      tilt.vx += (tilt.tx - tilt.x) * 0.06; tilt.vy += (tilt.ty - tilt.y) * 0.06;
      tilt.vx *= 0.82; tilt.vy *= 0.82;
      tilt.x += tilt.vx; tilt.y += tilt.vy;
      if (art) { art.style.setProperty('--px', tilt.x.toFixed(3)); art.style.setProperty('--py', tilt.y.toFixed(3)); }
      tilt.raf = Math.abs(tilt.vx) + Math.abs(tilt.vy) + Math.abs(tilt.tx - tilt.x) + Math.abs(tilt.ty - tilt.y) > 0.002 ? requestAnimationFrame(step) : 0;
    };
    addEventListener('pointermove', (e) => {
      tilt.tx = (e.clientX / innerWidth - 0.5) * 2; tilt.ty = (e.clientY / innerHeight - 0.5) * 2;
      if (!tilt.raf) tilt.raf = requestAnimationFrame(step);
    }, { passive: true });
    addEventListener('rainrp:strike', () => {
      const art = document.querySelector('.hero-art');
      if (!art) return;
      art.classList.add('zap');
      setTimeout(() => art.classList.remove('zap'), 420);
    });

    // Lightning follows attention: dwelling on the phone, a system card or the main button calls a strike down on it.
    const AIM = '.flag, .btn-spark';
    let aimed = null, timer = 0;
    document.addEventListener('pointerover', (e) => {
      const el = e.target.closest && e.target.closest(AIM);
      if (el === aimed) return;
      clearTimeout(timer); aimed = el;
      if (!el) return;
      timer = setTimeout(async () => {
        if (!el.isConnected || (await storm.strike(el.getBoundingClientRect())) === false) return;
        el.classList.add('struck');
        setTimeout(() => el.classList.remove('struck'), 700);
      }, 1100);
    });
  }

  addEventListener('popstate', () => { if (location.pathname + location.search !== here) go(location.href, { push: false }); });
}
