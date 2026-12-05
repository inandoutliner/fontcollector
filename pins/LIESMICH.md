# Pinterest-Pins

Alles für die Pins von inandoutliner.com. Die Bilder liegen online unter `https://inandoutliner.com/pins/img/…`, deshalb kann Pinterest sie per CSV selbst abholen.

## Dateien

- `pins.json` – **die Quelle**: Boards (EN/DE), Startdatum, Uhrzeit (UTC) und jeder Pin mit Namen, Schriften, Überschrift, Titel, Beschreibung, Keywords und Farbthemen (`paper`, `dark`, `lime`).
- `img/<id>-<thema>.jpg` – fertige Pins, 1000 × 1500. Die Matte darauf ist die echte Mat-Filler-Vorschau mit den Namen und Schriften aus `pins.json`.
- `pinterest.csv` – Datei für Pinterest „Pins in großen Mengen erstellen“ (Spalten: Title, Media URL, Pinterest board, Thumbnail, Description, Link, Publish date, Keywords). Ein Pin pro Tag ab `start`, Link mit UTM (`utm_source=pinterest&utm_campaign=<id>&utm_content=<thema>`).
- `gepostet.txt` – Schlüssel (`<id>-<thema>`, einer pro Zeile) der Pins, die schon hochgeladen sind. Die landen nicht mehr in der CSV.

## Zwei Wege zu Pinterest (`mode` in pins.json)

- **`rss` (Standard seit 2.12.2026):** Das Skript schreibt `pins/feed.json`. Die Cloudflare-Pages-Function `functions/pins/feed/[file].js` liefert daraus `https://inandoutliner.com/pins/feed/en.xml` und `/de.xml`, jeweils nur Pins, deren Termin erreicht ist (pro Sprache 1 Pin pro Tag ab `start`, Uhrzeit `timeUtcRss`). Pinterest liest die Feeds (bei Pinterest verknüpft unter Einstellungen → Inhalte importieren → RSS-Feed, en.xml → Board „Free Cricut Tools & SVGs“, de.xml → „Plotter Ideen & Gratis-Tools“) und erstellt neue Pins innerhalb von 24 Stunden selbst. Jonathan muss nichts hochladen.
- **`csv`:** Das Skript schreibt `pins/pinterest.csv` für den manuellen Upload, mit Themen-Boards.

Was schon bei Pinterest ist (per CSV oder über den Feed), gehört in `gepostet.txt`, sonst kommt es doppelt. Pins im Feed nicht wieder entfernen oder umbenennen (Schlüssel = guid).

Lokal testen: `npx wrangler pages dev .` im Repo, dann `http://localhost:8788/pins/feed/en.xml`.

## Neue Pins

1. Eintrag in `pins.json` ergänzen (Titel ≤ 100, Beschreibung ≤ 500 Zeichen), `start` auf den ersten Tag der neuen Serie setzen.
2. `node tools/pins-bauen.js` (nur ein Motiv: `node tools/pins-bauen.js <id>`), braucht Playwright.
3. Bilder ansehen, committen, pushen. Bei `rss` ist das alles: Ab `start` erscheint täglich ein Pin pro Sprache.
4. Bei `csv`: Jonathan lädt `pinterest.csv` hoch (Bilder müssen vorher online sein), danach die Schlüssel in `gepostet.txt` eintragen.
5. Neue Serie: einfach Motive in `pins.json` ergänzen und das Skript laufen lassen. Was schon in `feed.json` steht, behält Termin und Text; Neues kommt pro Sprache hinter den letzten Termin. Nichts aus `feed.json` von Hand löschen.

## Regeln von Pinterest (Stand 12/2026)

- Max. 200 Pins pro CSV, Upload nur am Computer (Browser).
- Publish date: `2026-12-04T19:00:00` = UTC. Leer = sofort. Fehlerhaftes Datum = Pin wird nicht veröffentlicht.
- Fehlende Boards legt Pinterest beim Upload selbst an.
- Jeder Titel darf in einer CSV nur einmal vorkommen (sonst „Mehrere Zeilen mit dem gleichen Titel“). Zweitvarianten nutzen deshalb `title2`/`description2`.
- API: Testzugang erstellt nur private Pins; öffentlich erst mit „Standard access“ (Antrag mit Demo-Video). Deshalb CSV.
