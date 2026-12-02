# Pinterest-Pins

Alles für die Pins von inandoutliner.com. Die Bilder liegen online unter `https://inandoutliner.com/pins/img/…`, deshalb kann Pinterest sie per CSV selbst abholen.

## Dateien

- `pins.json` – **die Quelle**: Boards (EN/DE), Startdatum, Uhrzeit (UTC) und jeder Pin mit Namen, Schriften, Überschrift, Titel, Beschreibung, Keywords und Farbthemen (`paper`, `dark`, `lime`).
- `img/<id>-<thema>.jpg` – fertige Pins, 1000 × 1500. Die Matte darauf ist die echte Mat-Filler-Vorschau mit den Namen und Schriften aus `pins.json`.
- `pinterest.csv` – Datei für Pinterest „Pins in großen Mengen erstellen“ (Spalten: Title, Media URL, Pinterest board, Thumbnail, Description, Link, Publish date, Keywords). Ein Pin pro Tag ab `start`, Link mit UTM (`utm_source=pinterest&utm_campaign=<id>&utm_content=<thema>`).
- `gepostet.txt` – Schlüssel (`<id>-<thema>`, einer pro Zeile) der Pins, die schon hochgeladen sind. Die landen nicht mehr in der CSV.

## Neue Pins

1. Eintrag in `pins.json` ergänzen (Titel ≤ 100, Beschreibung ≤ 500 Zeichen), `start` auf den ersten Tag der neuen Serie setzen.
2. `node tools/pins-bauen.js` (nur ein Motiv: `node tools/pins-bauen.js <id>`), braucht Playwright.
3. Bilder und CSV ansehen, committen, pushen (Bilder müssen online sein, bevor die CSV hochgeladen wird).
4. Jonathan lädt `pinterest.csv` hoch; danach die Schlüssel in `gepostet.txt` eintragen.

## Regeln von Pinterest (Stand 12/2026)

- Max. 200 Pins pro CSV, Upload nur am Computer (Browser).
- Publish date: `2026-12-04T19:00:00` = UTC. Leer = sofort. Fehlerhaftes Datum = Pin wird nicht veröffentlicht.
- Fehlende Boards legt Pinterest beim Upload selbst an.
- Jeder Titel darf in einer CSV nur einmal vorkommen (sonst „Mehrere Zeilen mit dem gleichen Titel“). Zweitvarianten nutzen deshalb `title2`/`description2`.
- API: Testzugang erstellt nur private Pins; öffentlich erst mit „Standard access“ (Antrag mit Demo-Video). Deshalb CSV.
