# Strona RainRP — projekt

Stan: 2026-11-27, zaakceptowany przez Hy4per0. Teksty prawne: najlepsza możliwa staranność, uczciwie i zgodnie z prawem, przed startem do przeczytania przez prawnika (decyzja Hy4per0).

## Po co

Publiczna strona serwera FiveM RainRP. Pełni trzy role:

1. **Prezentacja serwera** dla nowych osób: czym jest RainRP, jakie są frakcje i autorskie systemy, jak dołączyć.
2. **Pomoc dla graczy**: jak zacząć, regulamin, FAQ, klawisze i komendy.
3. **Ciche portfolio**: strona sama jest dowodem umiejętności zespołu. Ma przyciągnąć zlecenia i uwagę rekruterów, ale nigdzie nie mówi tego wprost. Repo jest publiczne właśnie po to, żeby rekruter mógł zajrzeć w kod.

Serwer **jeszcze nie wystartował**. Główna akcja: wejście na Discorda (`https://discord.gg/Z6Whda5hHA`, ten sam link co w menu pauzy w grze).

Inspiracja treścią (nie wyglądem): 77roleplay.pl. Bierzemy listę tego, co pokazują. Wygląd nie może ich przypominać.

## Cele

- Gracz w kilka sekund wie: co to za serwer, że startuje wkrótce i gdzie kliknąć (Discord).
- Gracz znajdzie regulamin, FAQ i „jak zacząć” bez pytania na Discordzie.
- Ktoś z branży po minucie na stronie widzi wykonanie ponad poziom typowej strony RP: własny świat wizualny, płynna animacja, dopracowane detale, czysty kod w repo.

## Nie-cele (na teraz)

- Sklep, kolejka, logowanie / profil gracza, panel zgłoszeń. Każde z nich ma zakładkę **„Wkrótce”**; szczegóły w issue #1138 w repo serwera.
- Statystyki społeczności (liczba postaci, godzin, członków Discorda): nie mamy prawdziwych liczb, więc ich nie pokazujemy.
- Status serwera na żywo / liczba graczy: dopiero po starcie.
- Backend jakiegokolwiek rodzaju.

## Anty-cele (porażka, nawet jeśli działa)

- Strona wygląda jak 77roleplay albo jak typowa strona RP: ciemne zdjęcie miasta nocą, logo, „Dołącz”, rząd kart frakcji.
- Neon jako ozdoba: świecące ramki, fiolet z cyjanem. Świeci tylko błyskawica.
- Zmyślone liczby, opinie i funkcje, których serwer nie ma.
- Napis typu „zatrudnij nas”, cennik albo słowo „zlecenia” na stronie głównej.
- Animacja, która tnie na słabszym laptopie albo telefonie.
- Błyski, które mogą wywołać atak padaczki.

## Ograniczenia

- **Czysty HTML, CSS i JS bez narzędzi budowania** (decyzja Hy4per0). Żadnego frameworka ani npm w produkcji. Wspólne fragmenty (nagłówek, stopka) są powielone w każdym pliku HTML. To świadoma cena tej decyzji, pilnowana testem (patrz „Testy”).
- **Hosting:** statyczny i darmowy (Cloudflare Pages albo GitHub Pages), pod domeną rainrp.eu, gdy zostanie kupiona. Płatny hosting dopiero przy funkcjach z #1138.
- **Osobne publiczne repo** (`rainrp-strona`). Commity z adresu `noreply` GitHuba, nigdy z prywatnego maila. Żadnych sekretów, kluczy ani prywatnych danych z repo serwera.
- **Czcionki zgodne z NUI serwera:** Saira (OFL) jako jedyny krój tekstu, nagłówki w Saira 700 italic (w grze: „Saira HUD”), tekst w Saira 400, odczyty i liczby w kroju mono (Consolas, potem `ui-monospace`). Pliki `.woff2` i `OFL.txt` kopiujemy z `rainrp_menu_pauzy/web/fonts/` w repo serwera, serwujemy z własnego katalogu (bez Google Fonts). Bahnschrift pomijamy, bo jest tylko na Windowsie.
- Język: polski. Teksty krótkie, konkretne, bez wykrzykników (jak w PRODUCT.md serwera).
- Kolory w `rgb()`/`rgba()`, tak jak w NUI (spójność kodu, nie wymóg przeglądarki).

## Podejścia, które rozważyliśmy

| Podejście | Daje | Kosztuje | Wynik |
|---|---|---|---|
| **A. Czysty HTML/CSS/JS** | zero zależności, najszybsza strona, darmowy hosting | długie teksty edytowane w HTML, nagłówek i stopka kopiowane na każdą podstronę | **wybrane przez Hy4per0** |
| B. Astro (generator statyczny) | teksty jako `.md`, wspólny układ, wyspy interaktywne | krok budowania, zależność | odrzucone |
| C. Next.js | gotowe pod konta i sklep | przerost formy, cięższy hosting | odrzucone |

Lokalizacja kodu: osobne publiczne repo (decyzja Hy4per0), nie folder w repo serwera.

## Świat wizualny: burza nad Los Santos (decyzja Hy4per0)

Strona kontynuuje świat, który gracz już zna z gry: loading screen (`rainrp_loadscreen`: szyba w burzy, ulewa, błyski) i wybór postaci („Ulewa”: postać z parasolką w burzy na Vinewood Blvd). Nazwa RainRP: deszcz i pioruny to motyw przewodni.

- **Tło:** nocne, burzowe niebo (gradient jak w loading screenie: `rgb(8,14,26)` → `rgb(24,52,84)`) z animowanym deszczem. Deszcz idzie po skosie i delikatnie reaguje na ruch kursora (wiatr). Na telefonie jest go mniej.
- **Piorun odsłania treść (sygnatura strony).** Po wejściu na stronę uderza błyskawica, na moment rozświetla scenę i w jej świetle pojawia się „RainRP / Start wkrótce” z przyciskiem Discorda. Przy przewijaniu każda główna sekcja wchodzi z mniejszym, lokalnym wyładowaniem: błysk rozświetla dokładnie ten obszar, a treść pojawia się w nim.
- **Dźwięk grzmotu:** opcjonalny, domyślnie wyłączony, z przełącznikiem.
- **Kolor:** łupek i grafit jako baza. Akcent to błękit błyskawicy z NUI serwera: `rgb(69,185,241)`, jasny `rgb(167,234,255)`, biel `rgb(245,248,252)`. Akcent oznacza tylko to, co da się kliknąć, albo stan.
- **Typografia:** jak w „Ograniczeniach”. Nagłówki duże, w pochyłej Sairze, jak napisy w HUD-zie.

### Bezpieczeństwo animacji

- Błysk najwyżej raz na kilka sekund, nigdy więcej niż 3 błyski na sekundę (WCAG 2.3.1). Pełnoekranowe rozjaśnienie jest krótkie i nie skacze do czystej bieli.
- `prefers-reduced-motion: reduce`: deszcz statyczny albo bardzo wolny, bez błysków, treść widoczna od razu.
- Treść nigdy nie zależy od animacji. Bez JS albo przy błędzie wszystko jest widoczne i czytelne.
- Animacja tylko przez `transform`/`opacity` i jeden `<canvas>`. Gdy karta jest w tle, animacja się zatrzymuje (`visibilitychange`).

## Mapa strony

Pliki HTML w katalogu głównym repo:

| Plik | Zawartość |
|---|---|
| `index.html` | góra z piorunem („Start wkrótce”, Discord) → Jak zacząć (ponumerowane kroki) → Frakcje → Autorskie systemy → Galeria → zamknięcie z Discordem |
| `pomoc.html` | Pierwsze kroki, FAQ, klawisze i komendy |
| `regulamin.html` | regulamin w sekcjach z kotwicami i spisem treści |
| `systemy.html` | pełna lista autorskich systemów (rozwinięcie sekcji z głównej) |
| `o-projekcie.html` | ciche portfolio, link tylko ze stopki |
| `prawne.html` | brak powiązań, prywatność, prawa do treści |
| `wkrotce.html` | jedna strona „Wkrótce” dla sklepu, kolejki, profilu i zgłoszeń (kotwica / parametr mówi, która funkcja) |

Nawigacja: Serwer · Systemy · Pomoc · Regulamin · Wkrótce (rozwijane: Sklep, Kolejka, Profil, Zgłoszenia) · przycisk Discord.
Stopka: Discord, O projekcie, Informacje prawne, przełącznik języka, klauzula o braku powiązań (patrz „Informacje prawne”).

### Treść sekcji

- **Jak zacząć:** 4–5 kroków (GTA V + FiveM, Discord, połączenie, stworzenie postaci, wybór drogi). Każdy krok jako ponumerowana „klatka” prowadząca dalej.
- **Frakcje:** tylko te, które serwer naprawdę ma: Policja (LSPD), EMS, Sąd, Więzienie, Mechanik (`rainrp_tuning`), organizacje przestępcze i kartel, praca cywilna i dorywcza. Bez kart w rzędzie: forma jest częścią świata burzy (np. najechanie izoluje frakcję i wycisza resztę, wybrana ma obrys ciągły, pozostałe przerywany, więc stan nie opiera się na samym kolorze).
- **Autorskie systemy:** z `docs/zasoby.md` w repo serwera, tylko nasze (bez map i paczek innych autorów). Każdy system ma krótki opis językiem gracza i dyskretną metryczkę dla fachowca: co zastępuje (np. „w miejsce `qbx_garages`”), jeden konkret techniczny („wyrok liczony na serwerze”). To jest ciche portfolio w treści.
- **Galeria:** zrzuty z gry. Dziś ich nie mamy (PRODUCT.md: brak materiałów). Do czasu dostarczenia są puste ramki z podpisem „zrzut wkrótce”, a nie zmyślone obrazy.
- **Regulamin i FAQ:** treści nie ma w repo serwera. Struktura gotowa, teksty dostarczy Hy4per0. Do tego czasu sekcje z wyraźnym oznaczeniem „do uzupełnienia”. Niczego nie piszemy za serwer.
- **O projekcie:** kto stoi za serwerem (loginy GitHub, role), czym się zajmujemy (FiveM, NUI, Lua, narzędzia), link do tego repo, kontakt przez Discorda. Ton rzeczowy, bez „zatrudnij nas”.

## Testy

Bez narzędzi budowania, ale z jednym skryptem Node w `tests/` (uruchamiany ręcznie albo w CI GitHuba). Node służy tylko do testów, nie trafia do produkcji. Skrypt sprawdza:

- każdy plik HTML ma ten sam nagłówek i stopkę (pilnuje ceny ręcznego kopiowania),
- wszystkie linki wewnętrzne i kotwice prowadzą do istniejących miejsc,
- kolory w CSS tylko w `rgb`/`rgba`, czcionki tylko z własnego katalogu (bez zewnętrznych hostów).

## Rozstrzygnięte po recenzji (decyzje Claude, do sprawdzenia przez Hy4per0)

- **Co wolno pokazać publicznie.** Pomijamy wszystko, co dotyczy ochrony i administracji: `rainrp_ochrona`, `rainrp_antycl`, anty-peek, `rainrp_admin`, `rainrp_discord`, `rainrp_ekonomia`, narzędzia deva (`rainrp_drzwi`, `rainrp_fotograf_glowa`), cudze mapy i paczki. Metryczka mówi tylko, co system zastępuje, i podaje jeden konkret rozgrywki („wyrok liczony na serwerze”). Nigdy nie opisuje, jak coś wykrywamy albo blokujemy, ani jak znaleźć PIN czy komendę.
- **Źródło opisów:** wiersze `docs/zasoby.md`, bez sprawdzania kodu każdego systemu. Pomijamy wiersze oznaczone jako narzędzie wewnętrzne albo „niesprawdzone w grze”. Przed publikacją Hy4per0 przegląda listę.
- **Klawisze i komendy, Pierwsze kroki:** wyciągamy je z repo serwera (klawisze i zasady z konfiguracji `rainrp_loadscreen`, komendy z README zasobów). Każdy wpis ma w kodzie strony komentarz ze źródłem. Regulamin i FAQ zostają „do uzupełnienia”.
- **Dźwięk grzmotu:** syntezowany w przeglądarce (Web Audio: szum z filtrem i obwiednią). Żadnego pliku audio, więc problem licencji znika. Jeśli brzmi źle, wylatuje.
- Pliki czcionek sprawdzone: `rainrp_menu_pauzy/web/fonts/` ma `saira-latin(-ext).woff2`, wersje 700 italic i `OFL.txt`.

## Języki (decyzja Hy4per0)

- Strona po polsku, angielsku i francusku, **osobne pliki na język**: polski w katalogu głównym, `/en/` i `/fr/` z tymi samymi nazwami plików. Przełącznik języka w nagłówku prowadzi do tej samej podstrony w innym języku. W `<head>` są `lang` i `hreflang`.
- **Wiążąca jest wersja polska.** Regulamin w EN i FR ma na górze informację, że to tłumaczenie, a w razie rozbieżności rozstrzyga tekst polski. Tłumaczenia EN i FR robi Claude z polskiego.
- Repo: README w trzech językach. Kod, komentarze i commity po angielsku.
- Test (patrz „Testy”) sprawdza też, że każda strona istnieje we wszystkich trzech językach i że przełącznik oraz `hreflang` wskazują istniejące pliki.

## Informacje prawne (decyzja Hy4per0)

- **W stopce każdej strony:** RainRP to niezależny projekt fanowski, niepowiązany z Rockstar Games, Take-Two Interactive ani Cfx.re / FiveM, nieautoryzowany ani niesponsorowany przez te firmy. „Grand Theft Auto”, „GTA V” i „FiveM” to znaki towarowe ich właścicieli, użyte wyłącznie w celach informacyjnych.
- **Strona `prawne.html`** (w trzech językach) z pełną wersją powyższego oraz:
  - polityką prywatności: strona nie używa cookies ani analityki i nie zbiera danych; dostawca hostingu może prowadzić techniczne logi serwera; linki do Discorda prowadzą do usługi zewnętrznej z własnymi zasadami,
  - prawami do treści: zrzuty pochodzą z gry GTA V w modyfikacji FiveM; czcionka Saira na licencji SIL OFL,
  - kontaktem w sprawach prawnych: przez Discorda.
- Sklep z #1138 będzie wymagał osobnego regulaminu sprzedaży i zgodności z zasadami monetyzacji FiveM. Poza zakresem teraz.
- Treść prawna to rzetelny wzór, nie porada prawna. Przed startem warto, żeby przeczytał ją ktoś znający prawo.

## Do decyzji wykonawcy

- Dokładna technika deszczu (krople na canvasie albo kafel jak `ulewa` w loading screenie) i kształt błyskawicy (generowana łamana na canvasie albo SVG). Warunek: płynne 60 kl./s na zwykłym laptopie.
- Układ sekcji, rytm odstępów, zachowanie na telefonie.
- Czy przenieść `szyba.js` (krople na szybie) z loading screena. To nasz kod, wolno, ale tylko jeśli pasuje.
- Favicon i obrazek do podglądu linku (Open Graph) z `logo.png` loading screena.

## Otwarte (Hy4per0)

- Teksty regulaminu i FAQ.
- Zrzuty i filmy z gry do galerii.
- Data startu (wtedy dochodzi odliczanie w górnej sekcji).
- Kto ma być wymieniony w „O projekcie”.
- Założenie publicznego repo na GitHubie i wdrożenie (to publikacja, wymaga zgody).
