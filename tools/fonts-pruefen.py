#!/usr/bin/env python3
"""Prüft die Schnittschriften in fonts/ gegen google/fonts und schreibt fonts.json.

Aufruf im Repo-Ordner:  python3 tools/fonts-pruefen.py
Braucht nur Python 3 und Internet (raw.githubusercontent.com).

Pro Schrift: Lizenz, Designer, Copyright, Quelle, reservierte Schriftnamen (RFN)
und ob die Datei gegenüber dem Original verändert ist. Eine veränderte Datei
(z. B. verkleinert) darf laut OFL keinen reservierten Namen tragen: dann bricht
das Skript mit Fehler ab.
"""
import datetime, hashlib, json, os, re, sys, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = 'https://raw.githubusercontent.com/google/fonts/main/'
LIC = {'OFL': ('SIL Open Font License 1.1', 'OFL-1.1', 'https://openfontlicense.org', 'ofl'),
       'APACHE2': ('Apache License 2.0', 'Apache-2.0', 'https://www.apache.org/licenses/LICENSE-2.0', 'apache'),
       'UFL': ('Ubuntu Font Licence 1.0', 'UFL-1.0', 'https://ubuntu.com/legal/font-licence', 'ufl')}


def get(url):
    with urllib.request.urlopen(url, timeout=60) as r:
        return r.read()


def field(pb, key):
    m = re.search(r'^%s: "(.*)"$' % key, pb, re.M)
    return m.group(1) if m else ''


def fonts_blocks(pb):
    return [dict(re.findall(r'(\w+): "?([^"\n]*)"?', b)) for b in re.findall(r'^fonts \{\n(.*?)^\}', pb, re.M | re.S)]


def rfn(ofl):
    head = ofl.split('This Font Software is licensed')[0]
    names = []
    for line in head.splitlines():
        m = re.search(r'Reserved Font Names?\s*(.*)', line, re.I)
        if m:
            names += re.findall(r'["“\'‘]([^"”\'’]+)["”\'’]', m.group(1))
    return sorted(set(names))


def main():
    html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    cut = json.loads(re.search(r'const CUT = (\{.*?\});', html).group(1))
    out, fehler = [], []
    for fid in sorted(cut):
        path = os.path.join(ROOT, 'fonts', fid + '.ttf')
        if not os.path.exists(path):
            fehler.append(f'{fid}: Datei fonts/{fid}.ttf fehlt'); continue
        data = open(path, 'rb').read()
        pb = None
        for lic_dir in ('ofl', 'apache', 'ufl'):
            try:
                pb = get(f'{RAW}{lic_dir}/{fid.replace("-", "")}/METADATA.pb').decode('utf-8'); break
            except Exception:
                pass
        if pb is None:
            fehler.append(f'{fid}: nicht bei google/fonts gefunden'); continue
        lic_key = field(pb, 'license')
        if lic_key not in LIC:
            fehler.append(f'{fid}: unbekannte Lizenz {lic_key}'); continue
        lic_name, spdx, lic_url, lic_dir = LIC[lic_key]
        base = f'{RAW}{lic_dir}/{fid.replace("-", "")}/'
        lic_txt = get(base + ('OFL.txt' if lic_key == 'OFL' else 'LICENSE.txt')).decode('utf-8', 'replace')
        reserved = rfn(lic_txt) if lic_key == 'OFL' else []
        blocks = [b for b in fonts_blocks(pb) if b.get('style') == 'normal']
        want = cut[fid]
        b = next((b for b in blocks if b.get('weight') == str(want)), None) or (blocks[0] if blocks else {})
        orig = b.get('filename', '')
        unveraendert = False
        if orig and '[' not in orig:
            try:
                unveraendert = hashlib.sha256(get(base + orig)).hexdigest() == hashlib.sha256(data).hexdigest()
            except Exception:
                pass
        repo = re.search(r'repository_url: "([^"]+)"', pb)
        name = field(pb, 'name')
        eintrag = {
            'id': fid, 'name': name, 'datei': f'fonts/{fid}.ttf', 'schnitt': want,
            'lizenz': lic_name, 'spdx': spdx, 'lizenz_url': lic_url,
            'kommerziell': True,
            'designer': field(pb, 'designer'),
            'copyright': b.get('copyright', ''),
            'quelle': 'https://fonts.google.com/specimen/' + name.replace(' ', '+'),
            'repo': repo.group(1) if repo else '',
            'lizenztext': base + ('OFL.txt' if lic_key == 'OFL' else 'LICENSE.txt'),
            'reservierte_namen': reserved,
            'original': orig,
            'veraendert': not unveraendert,
        }
        # Konflikt nur, wenn die veränderte Datei einen reservierten Namen trägt (z. B. „Source“ betrifft DM Serif nicht)
        if not unveraendert and any(r.lower() in name.lower() for r in reserved):
            fehler.append(f'{fid}: veränderte Datei, aber reservierter Name {reserved} – unverändertes Original nehmen')
        out.append(eintrag)
        print(f'{fid:24} {spdx:10} {"verändert" if not unveraendert else "original":9} {",".join(reserved)}')
    doc = {
        'stand': datetime.date.today().isoformat(),
        'hinweis': 'Schnittschriften des Font Collectors. Erzeugt mit tools/fonts-pruefen.py aus google/fonts (METADATA.pb, OFL.txt). '
                   'Was man mit den Schriften gestaltet und schneidet (SVG, Sticker, Vinyl), darf verkauft werden; nur die Schriftdateien selbst nicht.',
        'schriften': out,
    }
    with open(os.path.join(ROOT, 'fonts.json'), 'w', encoding='utf-8') as f:
        json.dump(doc, f, ensure_ascii=False, indent=1); f.write('\n')
    print(f'\n{len(out)} Schriften in fonts.json')
    if fehler:
        print('\nFEHLER:\n' + '\n'.join(fehler)); sys.exit(1)


if __name__ == '__main__':
    main()
