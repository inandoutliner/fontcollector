#!/usr/bin/env python3
"""Baut die Themenseiten (z. B. /pantry-labels/, /de/vorratsglaeser-etiketten/) aus index.html.

Aufruf im Repo-Ordner:  python3 tools/themen-bauen.py

Ruft zuerst tools/seiten-bauen.py auf (de/index.html), dann:
- für jedes Thema in tools/themen.json eine Seite: gleiches Werkzeug, eigener Titel,
  eigene Beschreibung, eigene Überschrift mit Text, Namen und Schriften schon eingetragen
  (window.MF_PRESET, wird in index.html beim Start übernommen),
- die Link-Leiste „More ideas“ / „Weitere Ideen“ in allen Seiten (zwischen <!--THEMEN--> und <!--/THEMEN-->),
- sitemap.xml mit allen Seiten und hreflang-Paaren.

Nach jeder Änderung an index.html oder themen.json laufen lassen und alles mit committen.
Die erzeugten Seiten nie von Hand ändern.
"""
import html
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
import importlib
seiten = importlib.import_module('seiten-bauen')

SITE = 'https://inandoutliner.com'
DATA = json.loads((ROOT / 'tools/themen.json').read_text(encoding='utf-8'))['themen']
HOME = {'en': SITE + '/', 'de': SITE + '/de/'}
TXT = {'en': ('More ideas', 'Name tags'), 'de': ('Weitere Ideen', 'Namensschilder')}
KOPF = '<!-- Automatisch erzeugt mit tools/themen-bauen.py aus index.html und tools/themen.json. Nicht von Hand ändern. -->\n'


def url(t):
    return f"{SITE}{'/de' if t['lang'] == 'de' else ''}/{t['slug']}/"


def partner(t):
    return next((o for o in DATA if o['key'] == t['key'] and o['lang'] != t['lang']), None)


def ideen(lang, current):
    h, home = TXT[lang]
    links = [(HOME[lang], home)] + [(url(t), t['link']) for t in DATA if t['lang'] == lang]
    cur = ' aria-current="page"'
    a = ''.join(f'<a href="{u}"{cur if u == current else ""}>{html.escape(n)}</a>' for u, n in links)
    return f'<!--THEMEN--><h2>{h}</h2>{a}<!--/THEMEN-->'


def setze_ideen(s, lang, current):
    s2, n = re.subn(r'<!--THEMEN-->.*?<!--/THEMEN-->', lambda m: ideen(lang, current), s, flags=re.S)
    if n != 1:
        sys.exit('Abbruch: Platzhalter <!--THEMEN--> fehlt in index.html')
    return s2


def ersetze(s, muster, neu, was):
    s2, n = re.subn(muster, lambda m: neu, s, count=1, flags=re.S)
    if n != 1:
        sys.exit(f'Abbruch: {was} nicht gefunden in index.html')
    return s2


def seite(src, t):
    e = lambda x: html.escape(x, quote=True)
    u, p = url(t), partner(t)
    en_u, de_u = (u, url(p) if p else HOME['de']) if t['lang'] == 'en' else (url(p) if p else HOME['en'], u)
    s = src
    s = ersetze(s, r'<title>.*?</title>', f"<title>{e(t['title'])}</title>", 'title')
    s = ersetze(s, r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{e(t["description"])}">', 'description')
    s = ersetze(s, r'<meta property="og:title" content="[^"]*">', f'<meta property="og:title" content="{e(t["title"])}">', 'og:title')
    s = ersetze(s, r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{e(t["description"])}">', 'og:description')
    s = ersetze(s, r'<meta property="og:url" content="[^"]*">', f'<meta property="og:url" content="{u}">', 'og:url')
    s = ersetze(s, r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{u}">', 'canonical')
    s = ersetze(s, r'<link rel="alternate" hreflang="en" href="[^"]*">', f'<link rel="alternate" hreflang="en" href="{en_u}">', 'hreflang en')
    s = ersetze(s, r'<link rel="alternate" hreflang="de" href="[^"]*">', f'<link rel="alternate" hreflang="de" href="{de_u}">', 'hreflang de')
    s = ersetze(s, r'<link rel="alternate" hreflang="x-default" href="[^"]*">', f'<link rel="alternate" hreflang="x-default" href="{en_u}">', 'hreflang x-default')
    s = ersetze(s, r'"url": "https://inandoutliner\.com/[^"]*", "description": "[^"]*"', f'"url": "{u}", "description": {json.dumps(t["description"], ensure_ascii=False)}', 'JSON-LD')
    # Pfade absolut machen (Seiten liegen eine bzw. zwei Ebenen tiefer)
    for a, b in [('href="../apple-touch-icon.png"', 'href="/apple-touch-icon.png"'), ('href="apple-touch-icon.png"', 'href="/apple-touch-icon.png"'),
                 ('href="../manifest.webmanifest"', 'href="/manifest.webmanifest"'), ('href="manifest.webmanifest"', 'href="/manifest.webmanifest"'),
                 ("fetch('../fonts/'", "fetch('/fonts/'"), ("fetch('fonts/'", "fetch('/fonts/'")]:
        s = s.replace(a, b)
    # Sprachumschalter auf die passende Seite der anderen Sprache
    if t['lang'] == 'en':
        s = ersetze(s, r'<a class="lang mono" href="https://inandoutliner\.com/de/"', f'<a class="lang mono" href="{de_u}"', 'Sprachumschalter')
    else:
        s = ersetze(s, r'<a class="lang mono" href="https://inandoutliner\.com/"', f'<a class="lang mono" href="{en_u}"', 'Sprachumschalter')
    s = ersetze(s, r'<div class="intro"><h1>.*?</h1><p>.*?</p></div>', f'<div class="intro"><h1>{e(t["h1"])}</h1><p>{e(t["intro"])}</p></div>', 'Überschrift')
    preset = json.dumps({'names': t['names'], 'sel': t['fonts']}, ensure_ascii=False)
    s = ersetze(s, r'<script src="https://cdnjs\.cloudflare\.com/ajax/libs/opentype', '<script>window.MF_PRESET = ' + preset + ';</script>\n<script src="https://cdnjs.cloudflare.com/ajax/libs/opentype', 'Skript-Einstieg')
    s = ersetze(s, r'<section class="faq" aria-labelledby="faqT">', thema_block(t) + '\n  <section class="faq" aria-labelledby="faqT">', 'FAQ-Block')
    s = ersetze(s, r'</head>', faq_ld(t) + '\n</head>', '</head>')
    s = setze_ideen(s, t['lang'], u)
    return s.replace('<!DOCTYPE html>\n', '<!DOCTYPE html>\n' + KOPF, 1).replace('<!-- Automatisch erzeugt aus index.html mit tools/seiten-bauen.py. Nicht von Hand ändern. -->\n', '')


def thema_block(t):
    """Eigener Text pro Thema: Anleitung in 3 Schritten + Fragen und Antworten (gegen doppelte Inhalte)."""
    e = html.escape
    steps = ''.join(f'<li>{e(x)}</li>' for x in t['steps'])
    faq = ''.join(f'<div><h3>{e(q)}</h3><p>{e(a)}</p></div>' for q, a in t['faq'])
    return (f'<section class="faq" aria-labelledby="themaT">\n    <h2 id="themaT">{e(t["howto"])}</h2>\n'
            f'    <ol>{steps}</ol>\n    {faq}\n  </section>')


def faq_ld(t):
    data = {'@context': 'https://schema.org', '@type': 'FAQPage', 'inLanguage': t['lang'],
            'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in t['faq']]}
    return '<script type="application/ld+json">' + json.dumps(data, ensure_ascii=False).replace('</', '<\\/') + '</script>'


def sitemap():
    heute = __import__('datetime').date.today().isoformat()
    paare = [(HOME['en'], HOME['en'], HOME['de'])] + [(HOME['de'], HOME['en'], HOME['de'])]
    for t in DATA:
        p = partner(t)
        en_u, de_u = (url(t), url(p)) if t['lang'] == 'en' else (url(p), url(t))
        paare.append((url(t), en_u, de_u))
    out = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for loc, en_u, de_u in paare:
        out += ['  <url>', f'    <loc>{loc}</loc>', f'    <lastmod>{heute}</lastmod>',
                f'    <xhtml:link rel="alternate" hreflang="en" href="{en_u}"/>', f'    <xhtml:link rel="alternate" hreflang="de" href="{de_u}"/>',
                f'    <xhtml:link rel="alternate" hreflang="x-default" href="{en_u}"/>', '  </url>']
    out.append('</urlset>')
    (ROOT / 'sitemap.xml').write_text('\n'.join(out) + '\n', encoding='utf-8')


def main():
    seiten.main()
    src = {'en': (ROOT / 'index.html').read_text(encoding='utf-8'), 'de': (ROOT / 'de/index.html').read_text(encoding='utf-8')}
    # Link-Leiste auf den beiden Startseiten
    (ROOT / 'index.html').write_text(setze_ideen(src['en'], 'en', HOME['en']), encoding='utf-8')
    src['de'] = setze_ideen(src['de'], 'de', HOME['de'])
    (ROOT / 'de/index.html').write_text(src['de'], encoding='utf-8')
    for t in DATA:
        ziel = ROOT / ('de' if t['lang'] == 'de' else '') / t['slug'] / 'index.html'
        ziel.parent.mkdir(parents=True, exist_ok=True)
        ziel.write_text(seite(src[t['lang']], t), encoding='utf-8')
    sitemap()
    print(f'{len(DATA)} Themenseiten, Link-Leisten und sitemap.xml geschrieben.')


if __name__ == '__main__':
    main()
