# Notatki prawne (research do Task 7)

> To nie jest porada prawna. Notatki robocze autora strony, do weryfikacji przez osobę uprawnioną.
> Data dostępu do wszystkich źródeł: 2026-11-27. Status: **zweryfikowane** = przeczytane w źródle pierwotnym; **częściowo** = tylko źródło wtórne lub streszczenie; **niezweryfikowane** = brak źródła.

## 1. Creator Platform License Agreement (Cfx.re / Rockstar) — zweryfikowane
Źródło: https://fivem.net/terms (przekierowanie na https://static.cfx.re/platform-license-agreement-10-sept-2026.pdf), „Last Updated: Sept. 10 2026".
- Pkt 2.3: „Rockstar operates the only "official" versions of the Covered Games." oraz zakaz użycia znaków Rockstar „in any manner that suggests that a Custom Server is approved, sponsored, or endorsed by Rockstar".
- Pkt 2.3: elementów gry ani znaków Rockstar nie wolno używać w nazwie ani brandingu serwera. Nazwa „RainRP" ich nie zawiera.
- Pkt 2.3 (wymóg dla stron): „All websites, product listings, storefronts, or other user-facing information related to a Custom Server must: (1) clearly and conspicuously identify and provide a valid email contact for the individual(s) or entity that operates such Custom Server; and (2) include a clear and conspicuous disclaimer substantially similar to: "[CUSTOM SERVER NAME] IS NOT APPROVED, SPONSORED, OR ENDORSED BY ROCKSTAR GAMES.""
- Skutek dla strony: stopka na każdej podstronie ma angielską formułę „RAINRP IS NOT APPROVED, SPONSORED, OR ENDORSED BY ROCKSTAR GAMES." oraz sekcja Kontakt z operatorem i e-mailem (do uzupełnienia — adres musi być prawdziwy, inaczej strona jest niezgodna z pkt 2.3).
- Pkt 3: sprzedaż walut/przedmiotów wirtualnych i część innych form monetyzacji jest zakazana („3.1 (3) offering or selling in-game virtual currency for Real Money" i in.). Poza zakresem tej strony (strona nic nie sprzedaje); sprawa dla projektu D53.
- Nie wykryto w tekście wymogu odrębnego zastrzeżenia znaku „FiveM" (nie szukano frazy „FiveM" poza fragmentami; wymaga pełnej lektury) — **częściowo**.

## 2. Polityka Rockstar dot. materiałów (zrzuty, wideo) — częściowo
Źródło (wynik wyszukiwarki, strona nie pobrana z powodu timeoutu): https://support.rockstargames.com/articles/200153756/Grand-Theft-Auto-V-Game-Help („Policy on posting copyrighted Rockstar Games material", wg streszczenia aktualizacja 10.01.2025).
- Streszczenie: Take-Two nie sprzeciwia się wykorzystaniu materiałów przez fanów do celów niekomercyjnych; „non-commercial" = bez zarabiania na materiale i bez użycia w promocji produktu lub usługi; Take-Two zastrzega prawo do żądania usunięcia.
- Skutek: opis w „Prawa do treści" mówi o celach niekomercyjnych i informacyjnych. Przed publikacją zrzutów sprawdzić, czy strona (promująca serwer) nie jest „promocją usługi" — **niezweryfikowane**, wymaga oceny prawnika.
- Cytat dosłowny z oryginału: **niezweryfikowane** (nie udało się pobrać strony).

## 3. RODO art. 13 — zweryfikowane
Źródło: https://gdpr-info.eu/art-13-gdpr/
- Art. 13(1)(a): „the identity and the contact details of the controller and, where applicable, of the controller’s representative".
- Art. 13(1)(c): cele i podstawa prawna; 13(2)(a): „the period for which the personal data will be stored"; 13(2)(b) prawa osoby; 13(2)(d): „the right to lodge a complaint with a supervisory authority".
- Skutek: polityka prywatności ma tożsamość i kontakt administratora (do uzupełnienia), cel, podstawę (art. 6 ust. 1 lit. f — **moja interpretacja**, niezweryfikowana źródłem), okres logów (zależy od hostingu — do uzupełnienia), prawa osoby, skargę do UODO.
- Czy logi hostingu to dane osobowe (adres IP): przyjęto ostrożnie, że tak — **niezweryfikowane** w tej sesji.

## 4. UŚUDE art. 8 (regulamin usług drogą elektroniczną) — zweryfikowane tekst, wniosek niezweryfikowany
Źródło: https://api.sejm.gov.pl/eli/acts/DU/2020/344/text.html (tekst jednolity z 2020 r.; nie sprawdzono późniejszych zmian, ustawa była nowelizowana w związku z Prawem komunikacji elektronicznej — **niezweryfikowane**, czy art. 8 obowiązuje w tym brzmieniu).
- Art. 8 ust. 1: usługodawca „określa regulamin" i „nieodpłatnie udostępnia usługobiorcy regulamin przed zawarciem umowy o świadczenie takich usług".
- Ust. 3: regulamin obejmuje m.in. rodzaje usług, warunki, wymagania techniczne, zasady zawierania i rozwiązywania umów oraz „tryb postępowania reklamacyjnego".
- Wniosek: obowiązek jest związany z „umową o świadczenie usług" drogą elektroniczną. Statyczna strona informacyjna bez kont, formularzy i zamawiania nie zawiera takiej umowy, więc **moja interpretacja (niezweryfikowana orzecznictwem ani komentarzem)** jest taka, że regulamin nie jest wymagany. Dlatego `prawne.html` NIE ma sekcji „Regulamin serwisu". Gdy pojawią się konta, sklep, kolejka lub zgłoszenia (zakładka „Wkrótce"), regulamin trzeba dodać. Plik `regulamin.html` dotyczy zasad gry na serwerze, nie UŚUDE.

## 5. Cookies i localStorage — art. 399 Prawa komunikacji elektronicznej — częściowo
Źródło: https://standardyprawa.pl/akt/532/art/63604
- Ust. 1: przechowywanie informacji w urządzeniu końcowym jest dozwolone, jeśli użytkownik został uprzednio poinformowany i wyraził zgodę (pkt 1-2).
- Ust. 3: warunków z ust. 1 „nie stosuje się, jeżeli przechowywanie lub uzyskanie dostępu do informacji […] jest konieczne do: […] 2) dostarczania […] usługi świadczonej drogą elektroniczną, żądanej przez abonenta lub użytkownika końcowego."
- Wniosek (interpretacja): zapis preferencji dźwięku po kliknięciu przycisku przez użytkownika to funkcja żądana przez niego, więc baner zgody raczej niepotrzebny; strona i tak informuje o tym w polityce prywatności. **Niezweryfikowane**: czy `localStorage` podpada pod art. 399 (wytyczne EDPB 2/2023 o art. 5(3) ePrivacy wskazano w wyszukiwarce, nie przeczytano) oraz czy preferencja dźwięku mieści się w wyjątku. Kod (`js/thunder.js`) zapisuje wartość dopiero po kliknięciu.

## 6. Użycie cudzych znaków towarowych (nominative use, UE) — częściowo
Źródło: rozporządzenie (UE) 2017/1001, art. 14 (https://eur-lex.europa.eu/eli/reg/2017/1001/oj/eng); strony nie udało się pobrać, wnioski ze streszczeń wyszukiwarki.
- Streszczenie: art. 14 ogranicza skutki znaku, gdy osoba trzecia używa go do wskazania towarów lub usług właściciela, zgodnie z uczciwymi praktykami w przemyśle i handlu. Art. 14 odnosi się do postępowań o naruszenie.
- Skutek: nazwy „Rockstar Games", „GTA V", „FiveM" pojawiają się tylko w opisie powiązań i w celach informacyjnych, bez ich logo. Treść przepisu **niezweryfikowana** w źródle pierwotnym.

## 7. Inne punkty z planu
- EULA GTA V dot. zrzutów/materiałów: patrz pkt 2 (osobnego dokumentu EULA nie czytano) — **niezweryfikowane**.
- Cfx.re/FiveM „Server terms" poza Creator PLA: poza lekturą pkt 1 — **niezweryfikowane**.
- Wymagany adres e-mail operatora i dane administratora: brak w repo, w `prawne.html` jako `[do uzupełnienia: …]`.
