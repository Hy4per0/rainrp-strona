// Help page (main[data-tabs]): sections become tabs, and the key table is drawn as a keyboard with the used keys lit.
// The table stays the single source of keys and the fallback on narrow screens and without scripts.

// 15 units per row, like a real 60% board plus an F-row; numbers are key widths, '_' entries are gaps.
const ROWS = [
  ['ESC', ['_', 1], 'F1', 'F2', 'F3', 'F4', ['_', 0.5], 'F5', 'F6', 'F7', 'F8', ['_', 0.5], 'F9', 'F10', 'F11', 'F12'],
  ['~', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', ['BACK', 2]],
  [['TAB', 1.5], 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', ['\\', 1.5]],
  [['CAPS', 1.75], 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", ['ENTER', 2.25]],
  [['SHIFT', 2.25], 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', ['R SHIFT', 2.75]],
  [['CTRL', 1.25], ['WIN', 1.25], ['L ALT', 1.25], ['SPACE', 6.25], ['R ALT', 1.25], ['FN', 1.25], ['MENU', 1.25], ['R CTRL', 1.25]],
];

let offHash = null;

export function initPomoc() {
  if (offHash) { offHash(); offHash = null; }
  const main = document.querySelector('main[data-tabs]');
  if (!main) return;
  keyboard(main.querySelector('.tabela[data-hint]'));
  tabs(main);
}

// "1-5" -> 1..5, "SHIFT + E" -> SHIFT, E; "/czat" is a chat command, not a key.
const keysOf = (text) => text.split('+').map((s) => s.trim()).flatMap((s) => {
  const r = /^(\d)-(\d)$/.exec(s);
  return r ? Array.from({ length: r[2] - r[1] + 1 }, (_, i) => String(+r[1] + i)) : [s.toUpperCase()];
});

function keyboard(table) {
  if (!table) return;
  const byKey = new Map(), commands = [];
  for (const tr of table.tBodies[0].rows) {
    const text = tr.cells[0].textContent.trim(), action = tr.cells[1].textContent.trim(), note = tr.cells[2]?.textContent.trim();
    const entry = { text, label: `${action}${note ? ` (${note})` : ''}`, keys: keysOf(text) };
    if (text.startsWith('/')) { commands.push(entry); continue; }
    for (const k of entry.keys) byKey.set(k, [...(byKey.get(k) || []), entry]);
  }

  const kb = document.createElement('div');
  kb.className = 'kb';
  kb.setAttribute('role', 'group');
  kb.setAttribute('aria-label', table.closest('section').querySelector('h2').textContent);
  const keyEls = new Map();
  for (const row of ROWS) {
    const r = document.createElement('div');
    r.className = 'kb-row';
    for (const item of row) {
      const [name, w] = Array.isArray(item) ? item : [item, 1];
      const entries = byKey.get(name);
      const el = document.createElement(entries ? 'button' : 'span');
      el.style.setProperty('--w', w);
      if (name === '_') { el.className = 'kb-gap'; r.append(el); continue; }
      el.className = 'kb-k';
      el.textContent = name === 'SPACE' ? '' : name;
      if (entries) {
        el.type = 'button';
        el.classList.add('on');
        el.setAttribute('aria-label', entries.map((e) => `${e.text}: ${e.label}`).join('; '));
        el.entries = entries;
      } else el.setAttribute('aria-hidden', 'true');
      keyEls.set(name, el);
      r.append(el);
    }
    kb.append(r);
  }

  const out = document.createElement('p');
  out.className = 'kb-out';
  out.setAttribute('aria-hidden', 'true'); // the buttons already carry the text for screen readers
  const hint = () => { out.textContent = table.dataset.hint; out.classList.remove('live'); };
  hint();
  const show = (el) => {
    kb.querySelectorAll('.hit').forEach((k) => k.classList.remove('hit'));
    if (!el?.entries) return hint();
    el.entries.forEach((e) => e.keys.forEach((k) => keyEls.get(k)?.classList.add('hit'))); // a combo lights its partner key too
    out.replaceChildren(...el.entries.flatMap((e, i) => {
      const k = document.createElement('kbd');
      k.textContent = e.text;
      return [...(i ? [' · '] : []), k, ` ${e.label}`];
    }));
    out.classList.add('live');
  };
  kb.addEventListener('pointerover', (e) => show(e.target.closest('.kb-k.on')));
  kb.addEventListener('pointerleave', () => show(null));
  kb.addEventListener('focusin', (e) => show(e.target.closest('.kb-k.on')));
  kb.addEventListener('focusout', () => show(null));

  const cmd = document.createElement('p');
  cmd.className = 'kb-cmd';
  commands.forEach((c) => { const k = document.createElement('kbd'); k.textContent = c.text; cmd.append(k, ` ${c.label} `); });

  table.before(kb, out, ...(commands.length ? [cmd] : []));
}

function tabs(main) {
  const panels = [...main.querySelectorAll(':scope > .block[id]')];
  if (panels.length < 2) return;
  const bar = document.createElement('div');
  bar.className = 'tabs';
  bar.setAttribute('role', 'tablist');
  const btns = panels.map((p) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.id = `tab-${p.id}`;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-controls', p.id);
    b.textContent = p.querySelector('h2').textContent;
    p.setAttribute('role', 'tabpanel');
    p.setAttribute('aria-labelledby', b.id);
    bar.append(b);
    return b;
  });
  panels[0].before(bar);

  const select = (i, focus) => {
    panels.forEach((p, k) => {
      p.hidden = k !== i;
      btns[k].setAttribute('aria-selected', String(k === i));
      btns[k].tabIndex = k === i ? 0 : -1;
    });
    bar.style.setProperty('--x', `${btns[i].offsetLeft}px`);
    bar.style.setProperty('--tw', `${btns[i].offsetWidth}px`);
    if (focus) btns[i].focus();
  };
  const fromHash = () => Math.max(0, panels.findIndex((p) => `#${p.id}` === decodeURIComponent(location.hash)));
  bar.addEventListener('click', (e) => {
    const i = btns.indexOf(e.target.closest('[role="tab"]'));
    if (i < 0) return;
    select(i);
    history.replaceState(history.state, '', `#${panels[i].id}`); // links like pomoc.html#klawisze open that tab
  });
  bar.addEventListener('keydown', (e) => {
    const i = btns.indexOf(document.activeElement), n = btns.length;
    const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined || i < 0) return;
    e.preventDefault();
    select(to, true);
    history.replaceState(history.state, '', `#${panels[to].id}`);
  });
  const onHash = () => select(fromHash());
  addEventListener('hashchange', onHash);
  offHash = () => removeEventListener('hashchange', onHash);
  select(fromHash());
}
