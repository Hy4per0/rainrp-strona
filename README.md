# RainRP website

Static website for the RainRP FiveM roleplay server (pre-launch): presentation, player help, legal pages. Polish is the source and the binding language; English and French are translations. Theme: a storm over Los Santos where lightning reveals content.

Languages: [Polski](README.pl.md) · [Français](README.fr.md)

## Run locally

Open `index.html` in a browser, or serve the folder (`npx serve`). Module scripts do not load from `file://` in every browser, so use a server for the full storm effect. Without JavaScript all content is still visible.

## Test

```
npm test            # node --test tests/*.test.mjs && node tests/check.mjs
node tests/shots.mjs  # screenshots to .impeccable/review/, needs Brave/Chromium and Playwright
```

`tests/check.mjs` guards the hand-copied parts: shared header/footer per language, hreflang and language switch targets, internal links and anchors, identical `id` sets in PL/EN/FR, colors as `rgb()` only, no external font hosts.

## Structure

- `/` Polish pages, `en/` and `fr/` the same file names; anchors stay Polish slugs.
- `css/site.css` one stylesheet; `js/` ES modules (storm core, canvas, reveal, optional thunder); no build step, no dependencies.
- `docs/projekt.md` design spec (Polish), `docs/prawo.md` legal research with sources.

## Fonts

Saira, self-hosted in `fonts/`, SIL Open Font License (`fonts/OFL.txt`).

## Legal

RainRP is an independent fan project, not affiliated with Rockstar Games, Take-Two Interactive or Cfx.re. Items marked `[do uzupełnienia]` on the legal page must be filled in before publishing.
