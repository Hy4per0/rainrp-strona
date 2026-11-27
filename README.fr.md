# Site RainRP

Site statique du serveur RP FiveM RainRP (avant ouverture) : présentation, aide aux joueurs, pages légales. Le polonais est la source et la version qui fait foi ; l'anglais et le français sont des traductions. Thème : une tempête sur Los Santos où les éclairs révèlent le contenu.

Langues : [English](README.md) · [Polski](README.pl.md)

## Lancer en local

Ouvrez `index.html` dans un navigateur ou servez le dossier (`npx serve`). Les scripts modules ne se chargent pas toujours depuis `file://` ; l'effet d'orage complet demande un serveur. Sans JavaScript, tout le contenu reste visible.

## Tests

```
npm test            # node --test tests/*.test.mjs && node tests/check.mjs
node tests/shots.mjs  # captures dans .impeccable/review/, nécessite Brave/Chromium et Playwright
```

`tests/check.mjs` surveille les parties copiées à la main : en-tête et pied de page par langue, hreflang et sélecteur de langue, liens et ancres, mêmes `id` en PL/EN/FR, couleurs uniquement en `rgb()`, aucun hôte de polices externe.

## Structure

- `/` pages polonaises, `en/` et `fr/` mêmes noms de fichiers ; les ancres restent des slugs polonais.
- `css/site.css` une feuille de style ; `js/` modules ES (noyau de l'orage, canvas, révélation, tonnerre optionnel) ; sans build ni dépendances.
- `docs/projekt.md` spécification, `docs/prawo.md` recherche juridique avec sources.

## Polices

Saira, hébergée localement dans `fonts/`, licence SIL OFL (`fonts/OFL.txt`).

## Mentions légales

RainRP est un projet de fans indépendant, sans lien avec Rockstar Games, Take-Two Interactive ni Cfx.re. Les mentions `[do uzupełnienia]` de la page légale doivent être complétées avant publication.
