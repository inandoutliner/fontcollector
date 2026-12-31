# Instagram & TikTok

Beiträge für @inandoutliner (Instagram + TikTok), erstellt mit dem Skill /ig.

- `posts.json` – **die Quelle**: Datum, Format (`carousel` oder `reel`), Farbthema, Folientexte, Caption, Hashtags, Alt-Text. Die Matte auf den Bildern ist die echte Mat-Filler-Vorschau des Pins aus `pins/pins.json` (Feld `pin`).
- `img/<nn>-<id>/` – fertige Beiträge: Karussell `1.jpg … n.jpg` (1080 × 1350), Reel `reel.mp4` + `cover.jpg` (1080 × 1920, stumm), `text.txt` mit Caption, Hashtags und Alt-Texten.
- `img/uebersicht.jpg` – alle Titelbilder mit Datum, `img/uebersicht-<JJJJ-MM>.jpg` nur ein Monatspaket.
- Ab Januar 2027: Feld `paket` (z. B. `2027-01`) fasst einen Monat zusammen. Reels mit Feld `motion` sind animiert (Matte füllt sich, Text in Szenen); `mat` gibt Namen und Schriften direkt an statt über `pin`.

Bauen: `node tools/social-bauen.js` (nur einer: `node tools/social-bauen.js pantry`, ein Monat: `node tools/social-bauen.js 2027-01`), braucht Playwright und ffmpeg.

Die Bilder liegen nach dem Merge online unter `https://inandoutliner.com/social/img/…`, so kann Metricool sie beim Einplanen abholen. Einplanen über Metricool (Marke „inandoutliner“: Instagram, TikTok, Pinterest) nur mit Jonathans Freigabe.
