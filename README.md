# Farba

Kalkulator zużycia farby do ścian i sufitu. Podajesz wymiary całego pomieszczenia albo jednej ściany, okna i drzwi, liczbę warstw oraz wydajność z puszki. Aplikacja liczy metraż, litry, liczbę puszek i opcjonalny koszt.

Działa w całości w przeglądarce. Nie potrzebuje internetu ani konta. Pomiary zostają w `localStorage` na tym urządzeniu.

## Jak używać

1. Zostaw przykładowy salon albo dodaj własne pomieszczenie.
2. Wpisz długość, szerokość i wysokość w metrach. Możesz też przełączyć zakres na jedną ścianę.
3. Dodaj okna i drzwi, których nie malujesz.
4. Ustaw warstwy, wydajność jednej warstwy (m² z litra, zwykle 8–14) i pojemność puszki.
5. Zapas (domyślnie 10%) dolicza się do powierzchni po warstwach.
6. Odczytaj podsumowanie albo skopiuj listę zakupów.

Wzór: `((ściany + sufit − otwory) × warstwy) × (1 + zapas) / wydajność`.

Przykład startowy: salon 5 × 4 m, wysokość 2,6 m, okno 1,4 × 1,2 m, drzwi 0,9 × 2 m, dwie warstwy, wydajność 10 m²/l, zapas 10%. Wynik to około 9,53 l, czyli 4 puszki po 2,5 l.

## API

Brak. Obliczenia są lokalne, więc aplikacja działa też bez połączenia z siecią.

## Wersja live

https://piolunson.github.io/2026-12-09-farba/

## Licencja

MIT
