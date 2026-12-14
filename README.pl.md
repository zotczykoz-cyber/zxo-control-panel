# ZXO Control Panel

Lokalny panel sterowania projektami na Maca. Jedno okno (i ikona w pasku menu) zamiast dziesięciu kart terminala i pliku z notatkami: serwery, strony na produkcji i wdrożenia, prawdziwa mapa „co za co odpowiada”, instrukcje krok po kroku z przyciskami, baza danych, Git, sprawdzenia, dziennik marketingu, narzędzia AI (Claude Code, Codex, Gemini, ChatGPT) ze zużyciem i rozmowami, linki i notatnik, a do tego kalendarz wszystkiego, co ma datę, i konta społecznościowe projektu (Instagram, YouTube, TikTok, LinkedIn, GitHub, X).

![Pulpit](docs/assets/promo.png)

## Po co

Żeby prowadzić projekt samodzielnie i mieć go całego przed sobą. Wszystko, co pokazuje aplikacja, pochodzi ze zwykłych plików JSON i Markdown w folderze projektu, a aplikacja prowadzi do nich przyciskami. Zmieniasz plik, klikasz „Odśwież” i gotowe.

- Działa lokalnie. Niczego nie wysyła, poza sprawdzaniem stron, które sam wpiszesz.
- Dane projektu leżą w `<projekt>/.zxo/`, notatki w folderze Dokumenty.
- Wdrożenie, push, akcje bazy i polecenia z instrukcji zawsze pytają o potwierdzenie. Aplikacja nie czyta haseł.
- Cztery języki: angielski, polski, hiszpański i francuski (Ustawienia).

## Jak uruchomić

**Sposób A: pobierz gotową aplikację**

1. Sprawdź swojego Maca: menu Apple  → **Ten Mac**. „Apple M1/M2/M3…” to Apple silicon, „Intel” to Intel.
2. Z [najnowszego wydania](https://github.com/zotczykoz-cyber/zxo-control-panel/releases/latest) pobierz plik `…-arm64.dmg` (Apple silicon) albo `…-x64.dmg` (Intel).
3. Otwórz pobrany plik i przeciągnij **ZXO Control Panel** do folderu **Programy**.
4. Za pierwszym razem: w Finderze kliknij aplikację prawym przyciskiem → **Otwórz** → **Otwórz**. Jeśli nie ma przycisku „Otwórz”: **Ustawienia systemowe → Prywatność i ochrona → Otwórz mimo to**. Aplikacja nie jest jeszcze podpisana certyfikatem Apple, dlatego macOS pyta raz.
5. Aplikacja otwiera zmyślony projekt demonstracyjny, a w pasku menu pojawia się ikona klepsydry.

Gdy macOS mówi, że aplikacja jest „uszkodzona”, uruchom w Terminalu: `xattr -dr com.apple.quarantine "/Applications/ZXO Control Panel.app"`.

**Sposób B: zbuduj ze źródeł**

1. W Terminalu: `xcode-select --install` (instaluje Gita).
2. Zainstaluj Node.js 20 lub nowszy z [nodejs.org](https://nodejs.org) (wersja LTS) i sprawdź: `node --version`.
3. Pobierz kod i uruchom:

```bash
git clone https://github.com/zotczykoz-cyber/zxo-control-panel.git
cd zxo-control-panel
npm install
npm run dev
```

4. Opcjonalnie aplikacja do Docka: `npm run app` (buduje `ZXO Control Panel.app` i kopiuje do Programów).

Narzędzia AI są opcjonalne: `npm install -g @anthropic-ai/claude-code`, `npm install -g @openai/codex`, `npm install -g @google/gemini-cli`. Pełna instrukcja z rozwiązywaniem problemów po angielsku: [README.md](README.md#getting-started).

Nowy projekt: Pulpit pokazuje kartę „Podłącz swój projekt”. Wybierasz folder, kopiujesz gotowe polecenie, wklejasz je w Claude Code, Codex, Gemini albo ChatGPT otwartym w tym folderze, a asystent uzupełnia pliki `.zxo`. Potem „Odśwież”.

Przy pierwszym uruchomieniu aplikacja otwiera `examples/demo-project`: zmyśloną piekarnię z kompletem plików. Asystenci AI pracujący nad tym repozytorium: [`AGENTS.md`](AGENTS.md).

## Pliki projektu

Format każdego pliku opisuje jego pole `_about`. Pełny opis po angielsku: [README.md](README.md#the-zxo-folder). Przykład: [`examples/demo-project/.zxo`](examples/demo-project/.zxo).

## Licencja

[MIT](LICENSE). Nazwa „ZXO” i znak klepsydry nie są objęte licencją.
