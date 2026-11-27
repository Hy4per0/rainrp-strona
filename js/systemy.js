// Systems page: category filter + preview panel. Without JS the grouped list stays fully visible.
export function initSystemy(root) {
  const cats = [...root.querySelectorAll('.cat')];
  const items = [...root.querySelectorAll('.cat li')];
  if (!cats.length || !items.length) return;

  const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls, ...(text ? { textContent: text } : {}) });

  const tabs = el('div', 'sys-tabs');
  tabs.setAttribute('role', 'group');
  tabs.setAttribute('aria-label', root.dataset.filter);
  const show = (id) => {
    cats.forEach((c) => { c.hidden = id !== 'all' && c.id !== id; });
    tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
  };
  [['all', root.dataset.all, items.length], ...cats.map((c) => [c.id, c.querySelector('h2').textContent, c.querySelectorAll('li').length])].forEach(([id, label, n]) => {
    const b = el('button', '', label);
    b.type = 'button';
    b.dataset.id = id;
    b.append(el('span', 'n', n));
    b.addEventListener('click', () => show(id));
    tabs.append(b);
  });

  const shot = el('div', 'sys-shot');
  const title = el('h3');
  const desc = el('p');
  const meta = el('p', 'meta');
  const panel = el('aside', 'sys-preview');
  panel.setAttribute('aria-live', 'polite');
  panel.append(shot, title, desc, meta);

  let current = null;
  const pick = (li) => {
    if (li === current) return;
    current = li;
    items.forEach((i) => {
      i.classList.toggle('is-active', i === li);
      i.querySelector('button').setAttribute('aria-pressed', String(i === li));
    });
    title.textContent = li.querySelector('button').textContent;
    const [d, m] = li.querySelectorAll('p');
    desc.textContent = d.textContent;
    meta.textContent = m ? m.textContent : '';
    panel.classList.remove('swap'); void panel.offsetWidth; panel.classList.add('swap');
    // Screenshot lives at img/systemy/<key>.webp; until it exists the slot says so.
    shot.replaceChildren(el('span', '', root.dataset.soon));
    const img = new Image();
    img.alt = '';
    img.onload = () => { if (current === li) shot.replaceChildren(img); };
    img.src = new URL(`../img/systemy/${li.dataset.k}.webp`, import.meta.url).href;
  };

  items.forEach((li) => {
    const h = li.querySelector('h3');
    const b = el('button', '', h.textContent);
    b.type = 'button';
    h.replaceChildren(b);
    li.addEventListener('pointerenter', () => pick(li));
    b.addEventListener('focus', () => pick(li));
    b.addEventListener('click', () => pick(li));
  });

  const layout = el('div', 'sys-layout');
  const list = el('div', 'sys-list');
  list.append(...cats);
  layout.append(list, panel);
  root.append(tabs, layout);
  show(cats.some((c) => '#' + c.id === location.hash) ? location.hash.slice(1) : 'all');
  pick(items[0]);
}
