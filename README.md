# CappyVoiceLab – ucho kapibary

🌐 **Opis, zrzuty ekranu i wskazówki dla nauczycieli:** [CappyVoiceLab na CappySoft.pl](https://cappysoft.pl/2026/12/25/cappyvoicelab/)

**Aplikacja: https://app.cappysoft.pl/CappyVoiceLab/**

Wspólne ucho i głos aplikacji Kapi. To dwie rzeczy w jednym:

- **aplikacja dla klasy** – sprawdzanie mikrofonu i sali, miernik ciszy na rzutnik i zabawy głosem dla dzieci,
- **moduł `kapivoicelab.js`** – jeden plik bez zależności, który daje grze gotowe zdarzenia: klaśnięcie, tupnięcie, pstryknięcie, wysokość głosu, głośność i ciszę.

Otwórz `index.html` w przeglądarce. Nie trzeba niczego instalować ani zakładać konta. Aplikacja działa po polsku i po angielsku.

## Zabawy

- **Sprawdzamy!** – kapibara prosi o ciszę, klaskanie, tupanie i nucenie. Na końcu pokazuje zielone, żółte albo czerwone światło i mówi, co poprawić.
- **Kapibara ciszy** – śpi w gorącym źródle, gdy jest cicho, zerka przy szmerze i zatyka uszy przy hałasie. Nauczyciel ma wykres.
- **Kapibara-papuga** – powtarza słowa dzieci sześcioma śmiesznymi głosami.
- **Orkiestra** – klaskanie, tupanie i pstrykanie uruchamiają muzyków.
- **Malowanie głosem** – śpiew zostawia tęczowy ślad. Obraz można zapisać.
- **Balon na głos** – ćwiczenie szeptu, zwykłego głosu i wołania.
- **Marsz kapibar** – kapibary idą w tempie klaskania.
- **Mały mówca** – kapibary słuchają wystąpienia, a potem widać czas i pauzy.
- **Dźwięk pod lupą** – fala, widmo i wysokość w hercach, także na lekcję fizyki.
- **Kapibara mówi** – czyta wpisany tekst i podświetla słowa.

Każda zabawa poza papugą działa też bez mikrofonu: palcem, przyciskami, strzałkami i klawiszami 1, 2, 3.

## Prywatność

Dźwięk nie opuszcza komputera i nie jest zapisywany. Papuga trzyma kilka sekund głosu w pamięci tylko do końca zabawy. Profil sali to kilkanaście liczb. Czytają tylko głosy zapisane w komputerze.

## Moduł

```html
<script src="kapivoicelab.js"></script>
<script>
  const ear = await CappyVoice.start({ profile: 'Sala 12' });
  ear.on('hit', e => move(e.kind));            // 'clap' | 'stomp' | 'snap'
  ear.on('pitch', p => draw(p.semitone));      // ok. 50 razy na sekundę, null przy ciszy
  ear.on('tooLoud', () => coverEars());
</script>
```

Albo `import { CappyVoice } from './kapivoicelab.mjs'` (moduły ES wymagają serwera, zwykły skrypt działa też z pliku).

| Wywołanie | Co robi |
| --- | --- |
| `CappyVoice.start({ profile, microphone, sensitivity, kinds, loud })` | włącza ucho; `microphone: false` daje sam tryb awaryjny |
| `ear.on(typ, f)` | `hit`, `pitch`, `level`, `soundStart`, `soundEnd`, `tooLoud`, `calm`, `lost`; zwraca funkcję odłączającą |
| `ear.level`, `ear.semitone` | bieżąca głośność 0–1 i wysokość w półtonach (69 = A4) |
| `ear.fallbackKeys({ 1: 'clap' })`, `ear.fire(typ, dane)`, `ear.voice({ level, semitone })` | tryb awaryjny z tymi samymi zdarzeniami |
| `ear.listen({ ms })` | `{ frames, notes, contour }`, same liczby |
| `CappyVoice.compareContour(a, b)` | podobieństwo melodii 0–1 |
| `ear.measureNoise()`, `ear.learnHits(rodzaj)`, `ear.learnRange()` | kalibracja sali |
| `CappyVoice.rooms` | `list`, `get`, `save`, `use`, `rename`, `remove`, `toCode`, `fromCode` |
| `CappyVoice.Tempo`, `CappyVoice.Speaker`, `CappyVoice.LoudGate` | tempo klaskania, pauzy mówcy, cierpliwy próg hałasu |
| `ear.record(ms)`, `CappyVoice.playAs(bufor, głos)` | krótkie echo z pamięci zabawnym głosem |
| `CappyVoice.synth` | `note`, `melody`, `play('success')`, `stop`, `volume` |
| `CappyVoice.say(tekst, { lang, rate, onword })` | czyta głosem z komputera; wybór głosu jest wspólny dla aplikacji Kapi z tej samej strony |
| `ear.stop()` | wyłącza mikrofon |

Gdy aplikacja sama gra albo mówi, ucho nie zgłasza zdarzeń, więc gra nie reaguje na własne dźwięki.

Rozpoznawanie sprawdzano na sztucznych dźwiękach (jedno dziecko, klasa 25 osób, śpiew, szum). Prawdziwa sala i mikrofon mogą wymagać kalibracji i zmiany czułości. Moduł nie rozpoznaje słów.

## Testy

    node tools/test-modul.js
    node tools/przegladarka.js

Drugi wymaga Chrome; części (`mikrofon`, `sala`, `zabawy`, `strony`, `plynnosc`) można uruchamiać osobno. `node tools/ogladanie.js` zapisuje zrzuty ekranów w `tools/out`.

Licencja MIT. © 2026 [CappySoft.pl](https://cappysoft.pl/)

## Program na Windows, macOS i Linux

Gotowe wersje, które działają bez internetu i przeglądarki, są w [wydaniach](https://github.com/thecappiestsoft/CappyVoiceLab/releases/latest). Nie mają płatnego podpisu, więc przy pierwszym uruchomieniu system pokaże ostrzeżenie.

Buduje je GitHub Actions z folderu [`desktop/`](desktop): podnieś wersję w `desktop/package.json`, scal zmianę i dodaj tag z tym samym numerem, np. `v1.0.1`. Paczki trafią do szkicu wydania.
