# ZXO Control Panel

Lokalny panel sterowania projektami na Maca. Jedno okno (i ikona w pasku menu) zamiast dziesięciu kart terminala i pliku z notatkami: serwery, strony na produkcji i wdrożenia, prawdziwa mapa „co za co odpowiada”, instrukcje krok po kroku z przyciskami, baza danych, Git, sprawdzenia, dziennik marketingu, narzędzia AI (Claude Code, Codex, Gemini, ChatGPT) ze zużyciem i rozmowami, linki i notatnik, a do tego kalendarz wszystkiego, co ma datę, i konta społecznościowe projektu (Instagram, YouTube, TikTok, LinkedIn, GitHub, X).

![Pulpit](docs/assets/promo.png)

## Po co

Żeby prowadzić projekt samodzielnie i mieć go całego przed sobą. Wszystko, co pokazuje aplikacja, pochodzi ze zwykłych plików JSON i Markdown w folderze projektu, a aplikacja prowadzi do nich przyciskami. Zmieniasz plik, klikasz „Odśwież” i gotowe.

- Działa lokalnie. Niczego nie wysyła, poza sprawdzaniem stron, które sam wpiszesz.
- Dane projektu leżą w `<projekt>/.zxo/`, notatki w folderze Dokumenty.
- Wdrożenie, push, akcje bazy i polecenia z instrukcji zawsze pytają o potwierdzenie. Aplikacja nie czyta haseł.
- Cztery języki: angielski, polski, hiszpański i francuski (Ustawienia).

## Instalacja

Potrzebne: macOS i Node.js 20 lub nowszy.

```bash
git clone https://github.com/zotczykoz-cyber/zxo-control-panel.git
cd zxo-control-panel
npm install
npm run dev
```

Aplikacja do Docka: `npm run app` (buduje `ZXO Control Panel.app` i kopiuje do `/Applications`).

Nowy projekt: Pulpit pokazuje kartę „Podłącz swój projekt”. Wybierasz folder, kopiujesz gotowe polecenie, wklejasz je w Claude Code, Codex, Gemini albo ChatGPT otwartym w tym folderze, a asystent uzupełnia pliki `.zxo`. Potem „Odśwież”.

Przy pierwszym uruchomieniu aplikacja otwiera `examples/demo-project`: zmyśloną piekarnię z kompletem plików. Asystenci AI pracujący nad tym repozytorium: [`AGENTS.md`](AGENTS.md).

## Pliki projektu

Format każdego pliku opisuje jego pole `_about`. Pełny opis po angielsku: [README.md](README.md#the-zxo-folder). Przykład: [`examples/demo-project/.zxo`](examples/demo-project/.zxo).

## Licencja

[MIT](LICENSE). Nazwa „ZXO” i znak klepsydry nie są objęte licencją.
