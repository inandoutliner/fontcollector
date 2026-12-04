# Mat Filler (Repo: fontcollector)

„Mat Filler – your perfectly filled vinyl sheet“: füllt eine 12 × 12″ Cricut-Matte mit Namensschildern. Startseite englisch, Umschalter in/cm (Voreinstellung nach Browsersprache), keine Reiter mehr oben. Der alte Schriftkatalog (kommerziell / privat, Lizenzen, deutsch) ist weiter über `#kommerziell`, `#privat`, `#gemerkt`, `#lizenzen` erreichbar.

**Online:** [inandoutliner.com](https://inandoutliner.com/) (Cloudflare Pages, baut automatisch aus `main`; die alte Adresse inandoutliner.github.io/fontcollector leitet dorthin um) – läuft auch auf dem iPhone (Teilen-Menü → „In Dateien sichern“, dann Design-Space-App), als Web-App auf den Home-Bildschirm legbar.
**Claude-Artefakt:** https://claude.ai/artifact/EtsMPZA8NanfwxWe6fUrMy (gleiche `index.html` + `fonts/`)

## Bereiche

- **Kommerziell / Privat / Gemerkt / Lizenzen:** Schriftenliste mit Vorschau, Merkliste im Browser.
- **Namensschilder** (Startseite, `#namensschilder`): beliebig viele Namen (einer pro Zeile), 1 bis 20 Schriften (Feld 1 „Ausgewählt“, Feld 2 „Schriftsuche“, ein Klick bzw. Tippen verschiebt). Jeder Name kommt mindestens einmal vor, freie Fläche füllen Wiederholungen in den gewählten Schriften und in verschiedenen Größen auf eine 12 × 12″ Matte (0,25″ Rand) verteilt. Passen nicht alle Namen, nennt ein Hinweis, wie viele fehlen. Export: eine SVG für Vinyl auf dem Cricut Maker 4 (`width="12in" height="12in"`, Schrift als Pfade, überlappende Buchstaben verschmolzen, alles schwarz, genau ein Pfad mit `fill-rule="evenodd"`: optionaler Entgitterrahmen um jedes Schild, Namen darin ausgespart wie in der Vorschau). In Design Space: hochladen, alles markieren, Ebenen → Verbinden (Anfügen), Make it. Ohne Rahmen schneiden: vor dem Speichern den Haken bei „Entgitterrahmen“ entfernen. Früher waren Rahmen und Namen zwei gefüllte Pfade, Design Space zeigte dann nur schwarze Rechtecke.
- **Entgitter-Stege** (Haken „Weeding slits“, Standard aus, Schlitzbreite einstellbar, Standard 0,4 mm): feine Schlitze durch den Strich, damit Innenteile beim Entgittern mit dem Restgitter abgehen. Allgemeine Regeln statt Liste pro Buchstabe (Funktion `SL` in `index.html`): Regel A – jedes Innenloch (o, a, e, B, 8 …) bekommt einen Schlitz ins Freie an der dünnsten Stelle, bevorzugt nach unten. Regel B – tiefe, schmale, seitlich offene Buchten (Tiefe ≥ 1,2 × Öffnung, z. B. e unten, a oben, c, s, G) bekommen einen zweiten Schlitz quer über den Strich; unten/oben offene Lücken wie bei m, n, u, M, W bleiben ganz. Für Blockschriften gedacht; Zierschriften wie Monoton bekommen nicht überall Schlitze.
- **Ablöse-Ecke** (Haken „Peel corner“, Standard aus, nur mit Entgitterrahmen, Größe einstellbar, Standard 0,2″): in jedem Schild bleibt ein kleines Folien-Dreieck in einer Rahmenecke stehen (bevorzugt oben links, sonst die Ecke mit dem meisten Platz bis zur Schrift). Daran lassen sich Transferfolie und Trägerpapier leichter trennen. Ersatz für die Diamant-Idee: Die Schilder liegen in Zeilen unterschiedlicher Höhe, deshalb treffen sich selten 4 Ecken in einem Punkt.
- **Eigene Schriften:** TTF/OTF/WOFF einzeln, in Massen oder als Ordner hochladen; bleiben nur im Browser (IndexedDB). Markierte löschen, „Mac-Systemschriften aussortieren“ entfernt alles, was macOS mitbringt.

## Dateien

- `index.html` – die ganze App (opentype.js + Clipper vom CDN).
- `de/index.html` – deutsche Version (inandoutliner.com/de/), **erzeugt** aus `index.html` mit `python3 tools/seiten-bauen.py`. Nie von Hand ändern, sondern nach jeder Änderung an `index.html` das Skript laufen lassen und beide Dateien committen. Statische Texte übersetzt das Skript (Liste `PAARE`), Meldungen im Code stehen in `index.html` als `tr('englisch', 'deutsch')`.
- **Themenseiten** (z. B. `/pantry-labels/`, `/de/vorratsglaeser-etiketten/`, 11 Themen × EN/DE, darunter Geschenkanhänger und Osternest): gleiches Werkzeug mit eigenem Titel, Text und schon eingetragenen Wörtern/Schriften (`window.MF_PRESET`), dazu je eine eigene Anleitung in 3 Schritten und 3 Fragen mit Antworten (Felder `howto`, `steps`, `faq`, auch als FAQPage-Daten für Google), damit keine Seite nur eine Kopie der Startseite ist, für Google und als Ziel der Pinterest-Pins. Daten in `tools/themen.json`, **erzeugt** mit `python3 tools/themen-bauen.py` (ruft `seiten-bauen.py` mit auf, schreibt auch die Link-Leiste „More ideas“ in alle Seiten und `sitemap.xml`). Nach jeder Änderung an `index.html` statt `seiten-bauen.py` dieses Skript laufen lassen.
- `sitemap.xml`, `robots.txt` – für Google (Search Console). Beide Sprachen sind per `hreflang` verknüpft; unten auf der Seite steht ein Frage-Antwort-Block als Suchtext.
- `fonts/*.ttf` – 46 Google-Schriften (SIL Open Font License), auf Latein + Deutsch reduziert, Bold wo vorhanden. Daraus entstehen die Schnittpfade. Fontshare- und Privat-Schriften dürfen laut Lizenz nicht hier liegen, die lädt man als eigene Schrift hoch.
- `fonts.json` – Lizenzliste der Schnittschriften: Lizenz, Designer, Copyright, Quelle, reservierte Namen, ob die Datei verändert ist. Erzeugt und geprüft mit `python3 tools/fonts-pruefen.py` (gleicht mit github.com/google/fonts ab, bricht bei Lizenzproblemen ab). Die Schriften in `CUT` (index.html) müssen alle darin stehen.
- `pins/` – Pinterest-Pins: `pins.json` (Quelle), `img/` (fertige Bilder), `feed.json` (Daten für die RSS-Feeds `/pins/feed/en.xml` und `/de.xml`, ausgeliefert von `functions/pins/feed/[file].js`), `pinterest.csv` (Upload-Datei). Bauen mit `node tools/pins-bauen.js`, Details in `pins/LIESMICH.md`.
- `KARTE.md` – Inhaltsverzeichnis von `index.html` (`python3 werkstatt/werkzeuge/karte.py fontcollector`).

## Gespeichert wird

- Browser: `localStorage` (`fontcollector.*`), eigene Schriften in IndexedDB `fontcollector`.
- Im Claude-Artefakt zusätzlich pro Person in der Artefakt-Datenbank (`data/users/<id>/namensschilder`), damit die Schriftauswahl geräteübergreifend bleibt.
