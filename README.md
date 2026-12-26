# Mat Filler (Repo: fontcollector)

„Mat Filler – your perfectly filled vinyl sheet“: füllt eine 12 × 12″ Cricut-Matte mit Namensschildern. Startseite englisch, Umschalter in/cm (Voreinstellung nach Browsersprache), keine Reiter mehr oben. Der alte Schriftkatalog (kommerziell / privat, Lizenzen, deutsch) ist weiter über `#kommerziell`, `#privat`, `#gemerkt`, `#lizenzen` erreichbar.

**Online:** [inandoutliner.com](https://inandoutliner.com/) (Cloudflare Pages, baut automatisch aus `main`; die alte Adresse inandoutliner.github.io/fontcollector leitet dorthin um) – läuft auch auf dem iPhone (Teilen-Menü → „In Dateien sichern“, dann Design-Space-App), als Web-App auf den Home-Bildschirm legbar.
**Claude-Artefakt:** https://claude.ai/artifact/EtsMPZA8NanfwxWe6fUrMy (gleiche `index.html` + `fonts/`)

## Bereiche

- **Kommerziell / Privat / Gemerkt / Lizenzen:** Schriftenliste mit Vorschau, Merkliste im Browser.
- **Namensschilder** (Startseite, `#namensschilder`): beliebig viele Namen (einer pro Zeile), 1 bis 20 Schriften (Feld 1 „Ausgewählt“, Feld 2 „Schriftsuche“, ein Klick bzw. Tippen verschiebt). Jeder Name kommt mindestens einmal vor, freie Fläche füllen Wiederholungen in den gewählten Schriften und in verschiedenen Größen auf eine 12 × 12″ Matte (0,25″ Rand) verteilt. Passen nicht alle Namen, nennt ein Hinweis, wie viele fehlen. Export: eine SVG für Vinyl auf dem Cricut Maker 4 (`width="12in" height="12in"`, Schrift als Pfade, überlappende Buchstaben verschmolzen, alles schwarz, genau ein Pfad mit `fill-rule="evenodd"`: optionaler Entgitterrahmen um jedes Schild, Namen darin ausgespart wie in der Vorschau). In Design Space: hochladen, alles markieren, Ebenen → Verbinden (Anfügen), Make it. Ohne Rahmen schneiden: vor dem Speichern den Haken bei „Entgitterrahmen“ entfernen. Früher waren Rahmen und Namen zwei gefüllte Pfade, Design Space zeigte dann nur schwarze Rechtecke.
- **Entgitter-Stege** wurden ausprobiert und wieder entfernt (4.12.2026, zu viele Ausnahmen). Die abgestimmten Regeln stehen in `stencil-regeln.md`, der Stand des Codes in PR 9 (nicht gemergt), als Grundlage für eine mögliche eigene Stencil-Anwendung.
- **Ablöse-Ecke** (Haken „Peel corner“, Standard aus, nur mit Entgitterrahmen, Größe einstellbar, Standard 0,2″): in jedem Schild bleibt ein kleines Folien-Dreieck in einer Rahmenecke stehen (bevorzugt oben links, sonst die Ecke mit dem meisten Platz bis zur Schrift). Daran lassen sich Transferfolie und Trägerpapier leichter trennen. Ersatz für die Diamant-Idee: Die Schilder liegen in Zeilen unterschiedlicher Höhe, deshalb treffen sich selten 4 Ecken in einem Punkt.
- **Eigene Schriften:** TTF/OTF/WOFF einzeln, in Massen oder als Ordner hochladen; bleiben nur im Browser (IndexedDB). Markierte löschen, „Mac-Systemschriften aussortieren“ entfernt alles, was macOS mitbringt.

## Dateien

- `index.html` – die ganze App (opentype.js + Clipper selbst gehostet in `vendor/`, siehe `vendor/LIESMICH.md`).
- `de/index.html` – deutsche Version (inandoutliner.com/de/), **erzeugt** aus `index.html` mit `python3 tools/seiten-bauen.py`. Nie von Hand ändern, sondern nach jeder Änderung an `index.html` das Skript laufen lassen und beide Dateien committen. Statische Texte übersetzt das Skript (Liste `PAARE`), Meldungen im Code stehen in `index.html` als `tr('englisch', 'deutsch')`.
- **Themenseiten** (z. B. `/pantry-labels/`, `/de/vorratsglaeser-etiketten/`, 11 Themen × EN/DE, darunter Geschenkanhänger und Osternest): gleiches Werkzeug mit eigenem Titel, Text und schon eingetragenen Wörtern/Schriften (`window.MF_PRESET`), dazu je eine eigene Anleitung in 3 Schritten und 3 Fragen mit Antworten (Felder `howto`, `steps`, `faq`, auch als FAQPage-Daten für Google), damit keine Seite nur eine Kopie der Startseite ist, für Google und als Ziel der Pinterest-Pins. Daten in `tools/themen.json`, **erzeugt** mit `python3 tools/themen-bauen.py` (ruft `seiten-bauen.py` mit auf, schreibt auch die Link-Leiste „More ideas“ in alle Seiten und `sitemap.xml`). Nach jeder Änderung an `index.html` statt `seiten-bauen.py` dieses Skript laufen lassen.
- `sitemap.xml`, `robots.txt` – für Google (Search Console). Beide Sprachen sind per `hreflang` verknüpft; unten auf der Seite steht ein Frage-Antwort-Block als Suchtext.
- `fonts/*.ttf` – 46 Google-Schriften (SIL Open Font License), auf Latein + Deutsch reduziert, Bold wo vorhanden. Daraus entstehen die Schnittpfade. Fontshare- und Privat-Schriften dürfen laut Lizenz nicht hier liegen, die lädt man als eigene Schrift hoch.
- `fonts.json` – Lizenzliste der Schnittschriften: Lizenz, Designer, Copyright, Quelle, reservierte Namen, ob die Datei verändert ist. Erzeugt und geprüft mit `python3 tools/fonts-pruefen.py` (gleicht mit github.com/google/fonts ab, bricht bei Lizenzproblemen ab). Die Schriften in `CUT` (index.html) müssen alle darin stehen.
- `pins/` – Pinterest-Pins: `pins.json` (Quelle), `img/` (fertige Bilder), `feed.json` (Daten für die RSS-Feeds `/pins/feed/en.xml` und `/de.xml`, ausgeliefert von `functions/pins/feed/[file].js`), `pinterest.csv` (Upload-Datei). Bauen mit `node tools/pins-bauen.js`, Details in `pins/LIESMICH.md`.
- `social/` – Instagram- und TikTok-Beiträge: `posts.json` (Quelle), `img/` (fertige Karussells, Reels, Texte). Bauen mit `node tools/social-bauen.js`, Details in `social/LIESMICH.md`.
- `KARTE.md` – Inhaltsverzeichnis von `index.html` (`python3 werkstatt/werkzeuge/karte.py fontcollector`).

## Lernschleife (seit 12/2026)

Anonym mitzählen, wo Leute hängen bleiben, und Feedback sammeln. Keine Cookies, keine IP, keine eingetippten Namen.
- `track()` in `index.html` schickt kurze Ereignisse (Seite geöffnet, Namen eingetippt, Schrift gewählt, Download geklappt/abgebrochen, Warnungen, Frust-Klicks, Code-Fehler, Links nach außen) an `functions/api/e.js`. Nur auf inandoutliner.com, nicht im Artefakt, nicht bei Do Not Track / Global Privacy Control. Jedes Ereignis zählt höchstens einmal pro Seitenaufruf (Downloads jedes Mal).
- Feedback-Kasten unter dem Download (👍 / 👎 / Idee, optional Text) → `functions/api/feedback.js`.
- Gespeichert in der Cloudflare-D1-Datenbank `lernen` (Bindung `LERNEN` im Pages-Projekt), Tabellen legen sich selbst an.
- Auswertung: `https://inandoutliner.com/api/auswertung?key=<AUSWERTUNG_KEY>` (geheime Variable im Pages-Projekt), mit `&format=json` als Rohdaten.
- Crawler/Bots (Browserkennung oder automatisierter Browser) werden als `bot_…` getrennt gezählt und stehen in der Auswertung extra.
- Besucherzahlen/Herkunft: Cloudflare Web Analytics (im Dashboard eingeschaltet, ohne Cookies).

## Gespeichert wird

- Browser: `localStorage` (`fontcollector.*`), eigene Schriften in IndexedDB `fontcollector`.
- Im Claude-Artefakt zusätzlich pro Person in der Artefakt-Datenbank (`data/users/<id>/namensschilder`), damit die Schriftauswahl geräteübergreifend bleibt.
