// Single-select for the faction buttons: click selects, click again clears. Hover/focus dimming is pure CSS.
export function initFrakcje(group) {
  if (!group) return;
  const buttons = [...group.querySelectorAll('button[aria-pressed]')];
  for (const b of buttons) {
    b.addEventListener('click', () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      buttons.forEach((x) => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', String(on));
    });
  }
}
