#!/usr/bin/env python3
"""Baut die deutsche Seite de/index.html aus index.html (englisch).

Aufruf im Repo-Ordner:  python3 tools/seiten-bauen.py

Nach jeder Änderung an index.html erneut ausführen und de/index.html mit committen.
Jeder englische Text unten muss genau einmal in index.html vorkommen. Fehlt einer
(weil er in index.html geändert wurde), bricht das Skript ab und nennt ihn:
dann hier den englischen und den deutschen Text anpassen.
Die Texte, die erst im Skript entstehen (Meldungen, Knöpfe), stehen direkt in
index.html als tr('englisch', 'deutsch').
"""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'index.html'
OUT = ROOT / 'de' / 'index.html'

# (englisch, deutsch) – Reihenfolge egal, jeder Text genau einmal in index.html
PAARE = [
    # Kopf: Sprache, Titel, Beschreibung, Adressen, Pfade eine Ebene höher
    ('<html lang="en">', '<html lang="de">'),
    ('<title>Mat Filler: fill a 12×12 Cricut mat with name tags (free SVG)</title>',
     '<title>Mat Filler: Namensaufkleber plotten – 12×12 Matte füllen (gratis SVG für Cricut)</title>'),
    ('<meta name="description" content="Free name tag generator for Cricut: type your names, pick fonts, and a 12 × 12 in mat fills itself with name labels in many sizes. Download one SVG for Design Space. All fonts free for commercial use.">',
     '<meta name="description" content="Kostenloser Namensaufkleber-Generator für Cricut und Plotter: Namen eintippen, Schriften wählen, und die 12 × 12 Zoll Matte (30 × 30 cm) füllt sich mit Namensschildern in vielen Größen. Eine SVG für Design Space. Alle Schriften auch kommerziell nutzbar.">'),
    ('<meta property="og:title" content="Mat Filler: your perfectly filled vinyl sheet">',
     '<meta property="og:title" content="Mat Filler: deine perfekt gefüllte Vinylfolie">'),
    ('<meta property="og:description" content="Type names, the 12 × 12 in mat fills itself, download one SVG for Cricut. Free, no sign-up, commercial-use fonts only.">',
     '<meta property="og:description" content="Namen eintippen, die 12 × 12 Zoll Matte füllt sich, eine SVG für Cricut herunterladen. Kostenlos, ohne Anmeldung, nur kommerziell nutzbare Schriften.">'),
    ('<meta property="og:url" content="https://inandoutliner.com/">', '<meta property="og:url" content="https://inandoutliner.com/de/">\n<meta property="og:locale" content="de_DE">'),
    ('<link rel="canonical" href="https://inandoutliner.com/">', '<link rel="canonical" href="https://inandoutliner.com/de/">'),
    ('"url": "https://inandoutliner.com/", "description": "Free name tag generator for Cricut: fills a 12 x 12 in mat with names in many fonts and sizes and exports one SVG."',
     '"url": "https://inandoutliner.com/de/", "description": "Kostenloser Namensaufkleber-Generator für Cricut: füllt eine 12 x 12 Zoll Matte mit Namen in vielen Schriften und Größen und speichert eine SVG."'),
    ('"inLanguage": "en"', '"inLanguage": "de"'),
    ('"priceCurrency": "USD"', '"priceCurrency": "EUR"'),
    ("location.replace('https://inandoutliner.com/' + location.hash)", "location.replace('https://inandoutliner.com/de/' + location.hash)"),
    ('<link rel="apple-touch-icon" href="apple-touch-icon.png">', '<link rel="apple-touch-icon" href="../apple-touch-icon.png">'),
    ('<link rel="icon" href="apple-touch-icon.png">', '<link rel="icon" href="../apple-touch-icon.png">'),
    ('<link rel="manifest" href="manifest.webmanifest">', '<link rel="manifest" href="../manifest.webmanifest">'),
    ("fetch('fonts/' + id + '.ttf')", "fetch('../fonts/' + id + '.ttf')"),

    # Kopfleiste
    ('<div class="brand"><a href="https://inandoutliner.com/"', '<div class="brand"><a href="https://inandoutliner.com/de/"'),
    ('<span class="tag mono">your perfectly filled vinyl sheet</span>', '<span class="tag mono">deine perfekt gefüllte Vinylfolie</span>'),
    ('aria-label="Units"', 'aria-label="Einheit"'),
    ('<a class="lang mono" href="https://inandoutliner.com/de/" hreflang="de" lang="de" title="Deutsche Version">DE</a>',
     '<a class="lang mono" href="https://inandoutliner.com/" hreflang="en" lang="en" title="English version">EN</a>'),
    ('rel="noopener">Support ♥</a>', 'rel="noopener">Unterstützen ♥</a>'),

    # Werkzeug
    ('<h1>Name tags</h1><p>Type your names and pick a few fonts. Every name lands on the 12 × 12 in mat at least once, and repeats in many sizes until the sheet is full. Download one SVG and cut it on your Cricut. Free, no sign-up, and every built-in font is licensed for commercial use.</p>',
     '<h1>Namensschilder</h1><p>Namen eintippen und ein paar Schriften wählen. Jeder Name kommt mindestens einmal auf die 12 × 12 Zoll Matte und wiederholt sich in vielen Größen, bis der Bogen voll ist. Eine SVG herunterladen und mit dem Cricut schneiden. Kostenlos, ohne Anmeldung, und jede eingebaute Schrift ist auch kommerziell nutzbar.</p>'),
    ('<label for="nsNames">1 · Names, one per line</label>', '<label for="nsNames">1 · Namen, einer pro Zeile</label>'),
    ('<span>2 · Your fonts</span>', '<span>2 · Deine Schriften</span>'),
    ('aria-label="Selected fonts"', 'aria-label="Ausgewählte Schriften"'),
    ('<span>Add more fonts</span>', '<span>Weitere Schriften</span>'),
    ('placeholder="Search fonts" aria-label="Search fonts"', 'placeholder="Schrift suchen" aria-label="Schrift suchen"'),
    ('aria-label="Available fonts"', 'aria-label="Verfügbare Schriften"'),
    ('style="margin-top:8px">Tap a font to add it. Tap it again to remove it.</p>', 'style="margin-top:8px">Schrift antippen zum Hinzufügen, nochmal antippen zum Entfernen.</p>'),
    ('<button type="button" id="nsClear">Clear fonts</button>', '<button type="button" id="nsClear">Schriften leeren</button>'),
    ('<span>Your own fonts</span>', '<span>Eigene Schriften</span>'),
    ('<span class="desk-only">Drop font files or folders here</span>', '<span class="desk-only">Schriftdateien oder Ordner hierher ziehen</span>'),
    ('<label>Choose files<input', '<label>Dateien wählen<input'),
    ('<label class="desk-only">Choose folder<input', '<label class="desk-only">Ordner wählen<input'),
    ('id="nsUpMsg">TTF, OTF and WOFF. They stay in this browser only. Check their license before you sell anything made with them.</p>',
     'id="nsUpMsg">TTF, OTF und WOFF. Sie bleiben nur in diesem Browser. Vor dem Verkaufen die Lizenz der Schrift prüfen.</p>'),
    ('<button type="button" id="nsMarkAll">Select all</button>', '<button type="button" id="nsMarkAll">Alle markieren</button>'),
    ('<button type="button" id="nsDelMarked" disabled>Delete selected</button>', '<button type="button" id="nsDelMarked" disabled>Markierte löschen</button>'),
    ('<button type="button" id="nsDelSys">Remove Mac system fonts</button>', '<button type="button" id="nsDelSys">Mac-Systemschriften entfernen</button>'),
    ('<span>3 · Fine-tuning (optional)</span>', '<span>3 · Feinschliff (optional)</span>'),
    ('<input type="checkbox" id="nsBox"> Weeding box around each tag</label>', '<input type="checkbox" id="nsBox"> Entgitterrahmen um jedes Schild</label>'),
    ('<label for="nsPad">Box padding</label>', '<label for="nsPad">Abstand im Rahmen</label>'),
    ('<input type="checkbox" id="nsSlit"> Weeding slits: the insides of o, a, e … peel off with the rest</label>',
     '<input type="checkbox" id="nsSlit"> Entgitter-Stege: das Innere von o, a, e … geht mit dem Rest ab</label>'),
    ('<label for="nsSlitW">Slit width</label>', '<label for="nsSlitW">Schlitzbreite</label>'),
    ('<input type="checkbox" id="nsPeel"> Peel corner: small vinyl triangle in each tag to start peeling</label>',
     '<input type="checkbox" id="nsPeel"> Ablöse-Ecke: kleines Folien-Dreieck in jedem Schild zum Anfassen</label>'),
    ('<label for="nsPeelS">Corner size</label>', '<label for="nsPeelS">Größe der Ecke</label>'),
    ('<label for="nsGap">Space between tags</label>', '<label for="nsGap">Abstand zwischen Schildern</label>'),
    ('<label for="nsMin">Smallest letter height</label>', '<label for="nsMin">Kleinste Buchstabenhöhe</label>'),
    ('<label for="nsMax">Largest letter height</label>', '<label for="nsMax">Größte Buchstabenhöhe</label>'),
    ('id="nsBusy">Loading fonts …</div>', 'id="nsBusy">Schriften werden geladen …</div>'),
    ('<b id="nsS1">0</b>Tags</div>', '<b id="nsS1">0</b>Schilder</div>'),
    ('<b id="nsS2">0 %</b>Mat filled</div>', '<b id="nsS2">0 %</b>Matte gefüllt</div>'),
    ('<b id="nsS3">–</b>Smallest text</div>', '<b id="nsS3">–</b>Kleinste Schrift</div>'),
    ('<b id="nsS4">–</b>Largest text</div>', '<b id="nsS4">–</b>Größte Schrift</div>'),
    ('id="nsExport" disabled>Download SVG for Cricut</button>', 'id="nsExport" disabled>SVG für Cricut herunterladen</button>'),
    ('<button type="button" id="nsShuffle">Shuffle</button>', '<button type="button" id="nsShuffle">Neu mischen</button>'),
    ('Free, no sign-up. Did this save you time? <a href="https://ko-fi.com/inandoutliner" target="_blank" rel="noopener">Buy me a coffee on Ko-fi</a>.',
     'Kostenlos, ohne Anmeldung. Hat dir das Zeit gespart? <a href="https://ko-fi.com/inandoutliner" target="_blank" rel="noopener">Spendier mir einen Kaffee auf Ko-fi</a>.'),
    ('<span class="desk-only">Download the SVG</span><span class="touch-only">Share the SVG and choose “Save to Files”</span>',
     '<span class="desk-only">SVG herunterladen</span><span class="touch-only">SVG teilen und „In Dateien sichern“ wählen</span>'),
    ('<li>Design Space: Upload, pick the image, Add to Canvas. It comes in at exactly 12 × 12 in.</li>',
     '<li>Design Space: Hochladen, Bild wählen, Zur Arbeitsfläche hinzufügen. Es kommt genau 12 × 12 Zoll groß an.</li>'),
    ('<li>It is one layer, just like the preview. No boxes wanted? Untick “Weeding box” before downloading.</li>',
     '<li>Es ist eine Ebene, genau wie die Vorschau. Keine Rahmen gewünscht? Vor dem Herunterladen den Haken bei „Entgitterrahmen“ entfernen.</li>'),
    ('<li>Select all, then Attach, so the layout stays as it is</li>', '<li>Alles markieren, dann Anfügen, damit die Anordnung so bleibt</li>'),
    ('<li>Make It: 12 × 12 in mat, material vinyl</li>', '<li>Make It: Matte 12 × 12 Zoll, Material Vinyl</li>'),

    # Fragen und Antworten (für Google)
    ('<h2 id="faqT">Name stickers for Cricut, made easy</h2>', '<h2 id="faqT">Namensaufkleber mit dem Plotter, ganz einfach</h2>'),
    ('<h3>What does Mat Filler do?</h3><p>It is a free name tag generator for cutting machines. You type a list of names, pick fonts, and it packs a 12 × 12 in mat full of name labels in different sizes, so no vinyl goes to waste. Great for school supplies, water bottles, lunch boxes, party favors and classroom labels.</p>',
     '<h3>Was macht Mat Filler?</h3><p>Ein kostenloser Generator für Namensaufkleber für Schneideplotter. Du tippst eine Liste mit Namen, wählst Schriften, und er füllt eine 12 × 12 Zoll Matte (30 × 30 cm) mit Namensschildern in verschiedenen Größen, damit keine Folie verschwendet wird. Ideal für Schulsachen, Trinkflaschen, Brotdosen, Kita-Fächer, Gastgeschenke und Etiketten.</p>'),
    ('<h3>How do I get the names into Cricut Design Space?</h3><p>Download the SVG, then in Design Space choose Upload, pick the file and add it to the canvas. It comes in at exactly 12 × 12 in as one layer. Select all, Attach, then Make It on a 12 × 12 in mat with vinyl.</p>',
     '<h3>Wie kommen die Namen in Cricut Design Space?</h3><p>SVG herunterladen, in Design Space auf Hochladen gehen, die Datei wählen und zur Arbeitsfläche hinzufügen. Sie kommt genau 12 × 12 Zoll groß als eine Ebene an. Alles markieren, Anfügen, dann Make It auf einer 12 × 12 Zoll Matte mit Vinyl.</p>'),
    ('<h3>Can I sell what I make?</h3><p>Yes. All built-in fonts are Google Fonts under the SIL Open Font License, which allows commercial use. If you upload your own fonts, check their license first.</p>',
     '<h3>Darf ich verkaufen, was ich damit mache?</h3><p>Ja. Alle eingebauten Schriften sind Google Fonts unter der SIL Open Font License, die kommerzielle Nutzung erlaubt. Lädst du eigene Schriften hoch, prüfe vorher deren Lizenz.</p>'),
    ('<h3>Does it cost anything?</h3><p>No. Mat Filler is free, needs no account and works in the browser on computer, iPad and iPhone. Your names and fonts stay on your device. If it saves you time, you can buy me a coffee on Ko-fi.</p>',
     '<h3>Kostet das etwas?</h3><p>Nein. Mat Filler ist kostenlos, braucht kein Konto und läuft im Browser auf Computer, iPad und iPhone. Deine Namen und Schriften bleiben auf deinem Gerät. Wenn es dir Zeit spart, kannst du mir auf Ko-fi einen Kaffee spendieren.</p>'),
    ('<h3>What is the weeding box?</h3><p>An optional frame cut around each name. It makes weeding much faster because you can peel the vinyl between the tags in one go. Untick “Weeding box” if you only want the letters.</p>',
     '<h3>Was ist der Entgitterrahmen?</h3><p>Ein optionaler Rahmen, der um jeden Namen geschnitten wird. Das Entgittern geht damit viel schneller, weil sich die Folie zwischen den Schildern in einem Stück abziehen lässt. Nur die Buchstaben gewünscht? Dann den Haken bei „Entgitterrahmen“ entfernen.</p>'),
    ('<h3>Does it work with Silhouette or Brother?</h3><p>The SVG is a plain vector file with one black path, so any cutting software that imports SVG can use it, for example Silhouette Studio (Designer Edition), Brother CanvasWorkspace or Sure Cuts A Lot.</p>',
     '<h3>Geht das auch mit Silhouette oder Brother?</h3><p>Die SVG ist eine einfache Vektordatei mit einem schwarzen Pfad. Jede Plotter-Software, die SVG öffnen kann, kommt damit zurecht, zum Beispiel Silhouette Studio (Designer Edition), Brother CanvasWorkspace oder Sure Cuts A Lot.</p>'),

    # Fußzeile
    ('<span>Built-in fonts: Google Fonts under the SIL Open Font License. What you cut with them, you may sell.</span>',
     '<span>Eingebaute Schriften: Google Fonts unter der SIL Open Font License. Was du damit schneidest, darfst du verkaufen.</span>'),
    ('<span>Mat Filler by In and Out Liner · 12/2026 ·', '<span>Mat Filler von In and Out Liner · 12/2026 ·'),
]


def main():
    s = SRC.read_text(encoding='utf-8')
    fehler = []
    for en, de in PAARE:
        n = s.count(en)
        if n != 1:
            fehler.append(f'{n}× gefunden: {en[:90]}')
            continue
        s = s.replace(en, de)
    if fehler:
        print('Abbruch, diese Texte passen nicht mehr zu index.html:')
        print('\n'.join('  - ' + f for f in fehler))
        sys.exit(1)
    OUT.parent.mkdir(exist_ok=True)
    kopf = '<!-- Automatisch erzeugt aus index.html mit tools/seiten-bauen.py. Nicht von Hand ändern. -->\n'
    OUT.write_text(s.replace('<!DOCTYPE html>\n', '<!DOCTYPE html>\n' + kopf, 1), encoding='utf-8')
    print(f'{OUT.relative_to(ROOT)} geschrieben ({len(PAARE)} Texte übersetzt).')


if __name__ == '__main__':
    main()
