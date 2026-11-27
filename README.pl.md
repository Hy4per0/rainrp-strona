# Strona RainRP

Statyczna strona serwera RP RainRP (FiveM) przed startem: prezentacja, pomoc dla graczy, strony prawne. Źródłem i wersją wiążącą jest polski; angielski i francuski to tłumaczenia. Motyw: burza nad Los Santos, w której błyskawice odsłaniają treść.

Języki: [English](README.md) · [Français](README.fr.md)

## Uruchomienie lokalne

Otwórz `index.html` w przeglądarce albo uruchom serwer (`npx serve`). Skrypty modułowe nie zawsze ładują się z `file://`, więc pełny efekt burzy wymaga serwera. Bez JavaScriptu cała treść jest widoczna.

## Testy

```
npm test            # node --test tests/*.test.mjs && node tests/check.mjs
node tests/shots.mjs  # zrzuty do .impeccable/review/, wymaga Brave/Chromium i Playwrighta
```

`tests/check.mjs` pilnuje ręcznie kopiowanych części: nagłówek i stopka w każdym języku, hreflang i przełącznik języka, linki i kotwice, identyczne zbiory `id` w PL/EN/FR, kolory tylko jako `rgb()`, brak zewnętrznych hostów czcionek.

## Struktura

- `/` strony polskie, `en/` i `fr/` te same nazwy plików; kotwice zostają polskimi slugami.
- `css/site.css` jeden arkusz; `js/` moduły ES (rdzeń burzy, canvas, odsłanianie, opcjonalny grzmot); bez budowania i zależności.
- `docs/projekt.md` specyfikacja, `docs/prawo.md` research prawny ze źródłami.

## Czcionki

Saira, hostowana lokalnie w `fonts/`, licencja SIL OFL (`fonts/OFL.txt`).

## Prawne

RainRP to niezależny projekt fanowski, niepowiązany z Rockstar Games, Take-Two Interactive ani Cfx.re. Miejsca oznaczone `[do uzupełnienia]` na stronie prawnej trzeba wypełnić przed publikacją.
