# Grobber

Pomóż Anicie obronić grób przed starymi babami!

[Zagraj w przeglądarce](https://kadece.github.io/grobber/)

![Grobber](art/grobber.jpg)

Wybierz budowlę i kliknij nagrobek z plusem. Zacznij od dwóch zniczy i chryzantemy na zakręcie. Odpal falę, zarabiaj monety i rozbudowuj obronę. Kliknij zajęty nagrobek, by ulepszyć budowlę lub sprzedać ją za 75% wydatków. Raz na falę Anita może odepchnąć całą grupę.

Babcia z torebką i sprinterka zabierają po jednym sercu, babcia z balkonikiem dwa, a Królowa Cmentarza wszystkie pięć. Ukończone poziomy odblokowują kolejne plansze w tej samej przeglądarce.

| Plansza | Nowa obrona | Fale | Muzyka |
| --- | --- | --- | --- |
| Wszystkich Świętych | Znicz i chryzantema | 4 | Dobry Jezu, a nasz Panie · 90 BPM |
| Zaduszki | Znicz XXL i kaktus | 5 | Na cmentarzu mieszkać będę · 108 BPM |
| Cmentarne oblężenie | Tuja bojowa i wieniec zagłady | 6 | Marsz żałobny · 90 BPM |

Gra obsługuje dotyk i mysz. Klawisze 1–6 wybierają budowle, Esc zamyka menu budowli lub włącza pauzę, a M przełącza dźwięk. Po włączeniu pauzy można wyciszyć samą muzykę.

## Muzyka

Aranżacje chiptune powstają lokalnie w przeglądarce. Syntezator w pliku `music.js` odtwarza dwa głosy impulsowe, trójkątny bas i szum perkusyjny. Każdy motyw ma własny akompaniament i wariacje. Tempo wynosi 150% tempa odpowiedniego MIDI. Przełącznik prędkości gry nie wpływa na muzykę.

Melodie i tempa referencyjne pochodzą ze zbioru Nuty Religijne Doroty Pawlukowicz. Gra nie zawiera źródłowych plików MIDI ani nagrań.

- [Dobry Jezu, a nasz Panie](https://www.nuty.religijne.org/nuty-szczegoly.html,277,Dobry%20Jezu,%20a%20nasz%20Panie) – melodia tradycyjna, 60 BPM.
- [Na cmentarzu mieszkać będę](https://www.nuty.religijne.org/nuty-szczegoly.html,2181,Na%20cmentarzu%20mieszka%C4%87%20b%C4%99d%C4%99%20%20%28kurpiowska%20mel.%20ludowa%29) – melodia kurpiowska, 72 BPM.
- [Marsz żałobny](https://www.nuty.religijne.org/nuty-szczegoly.html,1846,Marsz%20%C5%BCa%C5%82obny%20%28Chopin%29) – motyw z III części Sonaty b-moll op. 35 Fryderyka Chopina, 60 BPM.

## Uruchomienie

Otwórz `index.html` w przeglądarce lub udostępnij katalog przez serwer statyczny. Gra nie wymaga instalacji pakietów. Testy rozgrywki i syntezy dźwięku uruchamia polecenie `node tests/check.cjs`.
