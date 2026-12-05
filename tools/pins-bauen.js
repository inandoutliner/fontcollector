#!/usr/bin/env node
// Pinterest-Pins bauen: liest pins/pins.json, rendert für jeden Pin die echte Mat-Filler-Vorschau
// (index.html mit den Namen und Schriften des Pins), setzt sie in ein 1000 x 1500 Pin-Layout
// und schreibt pins/img/<id>-<thema>.jpg sowie pins/pinterest.csv (Pinterest „Pins in großen Mengen erstellen“).
//
// Aufruf im Repo-Ordner:  node tools/pins-bauen.js            (alle Bilder + CSV)
//                         node tools/pins-bauen.js classroom   (nur Pins, deren id das Wort enthält)
// Braucht Playwright (require('playwright')). Bereits gepostete Pins stehen in pins/gepostet.txt
// und landen nicht mehr in der CSV.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, 'pins/pins.json'), 'utf8'));
const OUT = path.join(ROOT, 'pins/img');
const THEMEN = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/themen.json'), 'utf8')).themen;
// Zielseite: passende Themenseite (pin.page = key in tools/themen.json), sonst die Startseite
const ziel = (p) => { const t = p.page && THEMEN.find((x) => x.key === p.page && x.lang === p.lang); if (p.page && !t) throw new Error('Themenseite fehlt: ' + p.page + ' ' + p.lang); return CFG.site + (p.lang === 'de' ? '/de/' : '/') + (t ? t.slug + '/' : ''); };
const ORIGIN = 'https://inandoutliner.com';
const only = process.argv[2] || '';

// Farbthemen: bg Hintergrund, fg Schrift, mat Matte, tag Schilder, grid Raster, acc Akzentfläche (Adresse)
const THEMES = {
  dark:  { bg: '#0b0b0b', fg: '#cee49f', dim: 'rgba(206,228,159,.62)', mat: '#161816', grid: 'rgba(206,228,159,.13)', edge: 'rgba(206,228,159,.4)', tag: '#cee49f', acc: '#cee49f', accFg: '#0b0b0b' },
  paper: { bg: '#f4f1e8', fg: '#0b0b0b', dim: 'rgba(11,11,11,.6)', mat: '#ffffff', grid: 'rgba(11,11,11,.09)', edge: 'rgba(11,11,11,.3)', tag: '#0b0b0b', acc: '#0b0b0b', accFg: '#cee49f' },
  lime:  { bg: '#cee49f', fg: '#0b0b0b', dim: 'rgba(11,11,11,.62)', mat: '#0b0b0b', grid: 'rgba(206,228,159,.13)', edge: 'rgba(206,228,159,.4)', tag: '#cee49f', acc: '#0b0b0b', accFg: '#cee49f' },
};

// CDN-Bibliotheken der Seite lokal bereitstellen (in der Cloud ist das CDN gesperrt, npm nicht)
const VENDOR = path.join(os.homedir(), '.cache/pins-vendor');
const LIBS = {
  'https://cdnjs.cloudflare.com/ajax/libs/opentype.js/1.3.4/opentype.min.js': ['opentype.js@1.3.4', 'dist/opentype.min.js'],
  'https://cdn.jsdelivr.net/npm/clipper-lib@6.4.2/clipper.js': ['clipper-lib@6.4.2', 'clipper.js'],
};
function vendor(url) {
  const [pkg, file] = LIBS[url], dir = path.join(VENDOR, pkg), f = path.join(dir, 'package', file);
  if (!fs.existsSync(f)) {
    fs.mkdirSync(dir, { recursive: true });
    const tgz = execSync(`npm pack ${pkg} --silent`, { cwd: dir }).toString().trim().split('\n').pop();
    execSync(`tar xzf ${tgz}`, { cwd: dir });
  }
  return fs.readFileSync(f);
}
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };

async function route(ctx) {
  await ctx.route('**/*', (r) => {
    const url = r.request().url();
    if (LIBS[url]) return r.fulfill({ body: vendor(url), contentType: 'text/javascript' });
    if (url.startsWith(ORIGIN + '/')) {
      let p = decodeURIComponent(new URL(url).pathname); if (p.endsWith('/')) p += 'index.html';
      const f = path.join(ROOT, p);
      if (f.startsWith(ROOT) && fs.existsSync(f)) return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' });
      return r.fulfill({ status: 404, body: '' });
    }
    return r.abort(); // Google Fonts, Analytics usw. werden für die Bilder nicht gebraucht
  });
}

// Echte Vorschau aus Mat Filler holen: Pfade der Schilder als SVG-Markup
async function matSvg(ctx, pin) {
  const pg = await ctx.newPage();
  const state = { names: pin.names, sel: pin.fonts, box: pin.box !== false, unit: pin.lang === 'de' ? 'cm' : 'in', seed: pin.seed || 0 };
  await pg.addInitScript((s) => localStorage.setItem('fontcollector.ns2', JSON.stringify(s)), state);
  await pg.goto(ORIGIN + (pin.lang === 'de' ? '/de/' : '/'));
  await pg.waitForFunction(() => document.querySelectorAll('#nsMat svg g path').length > 3, null, { timeout: 90000 });
  await pg.waitForTimeout(1500); // Layout ist fertig, wenn sich die Anzahl nicht mehr ändert
  const tags = await pg.evaluate(() => document.querySelector('#nsMat svg g').innerHTML);
  await pg.close();
  return tags;
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function pinHtml(pin, theme, tags) {
  const t = THEMES[theme], U = 100, MAT = 12;
  const grid = []; for (let i = 1; i < MAT; i++) grid.push(`M${i * U} 0V${MAT * U}M0 ${i * U}H${MAT * U}`);
  const de = pin.lang === 'de';
  const size = de ? '30 × 30 cm' : '12 × 12 in';
  const url = 'inandoutliner.com' + (de ? '/de' : '');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'IT'; src: url('${ORIGIN}/fonts/inter-tight.ttf'); font-weight: 700; }
@font-face { font-family: 'JM'; src: url('${ORIGIN}/fonts/jetbrains-mono.ttf'); font-weight: 700; }
* { box-sizing: border-box; margin: 0; }
body { width: 1000px; height: 1500px; background: ${t.bg}; color: ${t.fg}; font-family: 'IT', sans-serif; overflow: hidden; }
.wrap { position: absolute; inset: 64px 70px 60px; display: flex; flex-direction: column; }
.kick { font: 700 24px/1 'JM', monospace; letter-spacing: .06em; text-transform: uppercase; color: ${t.dim}; display: flex; justify-content: space-between; }
h1 { font-weight: 700; font-size: 104px; line-height: .98; letter-spacing: -.035em; margin-top: 26px; text-wrap: balance; }
.mat { margin: auto 0; align-self: center; width: 860px; height: 860px; border-radius: 26px; background: ${t.mat}; padding: 14px; box-shadow: 0 30px 60px -30px rgba(0,0,0,.45); }
.mat svg { width: 100%; height: 100%; display: block; }
.foot { display: flex; justify-content: space-between; align-items: flex-end; gap: 30px; }
.sub { font-size: 33px; line-height: 1.15; letter-spacing: -.01em; max-width: 520px; }
.url { font: 700 26px/1 'JM', monospace; background: ${t.acc}; color: ${t.accFg}; padding: 18px 22px; white-space: nowrap; border-radius: 6px; }
</style></head><body><div class="wrap">
<div class="kick"><span>${esc(pin.kicker)}</span><span>Mat Filler · ${size}</span></div>
<h1 id="h">${esc(pin.headline)}</h1>
<div class="mat"><svg viewBox="0 0 ${MAT * U} ${MAT * U}">
<path d="${grid.join('')}" stroke="${t.grid}" stroke-width="2" fill="none"/>
<rect x="25" y="25" width="1150" height="1150" fill="none" stroke="${t.edge}" stroke-width="2.5" stroke-dasharray="10 10"/>
<g fill="${t.tag}" fill-rule="evenodd">${tags}</g></svg></div>
<div class="foot"><p class="sub">${esc(pin.sub)}</p><span class="url">${url} →</span></div>
</div></body></html>`;
}

// Reihenfolge: erst jedes Motiv in seinem ersten Thema, dann im zweiten usw. (gleiche Motive weit auseinander)
function rows() {
  const out = [], max = Math.max(...CFG.pins.map((p) => p.themes.length));
  for (let k = 0; k < max; k++) for (const p of CFG.pins) if (p.themes[k]) out.push({ pin: p, theme: p.themes[k], key: `${p.id}-${p.themes[k]}`, k });
  return out;
}

// Plan: alle noch nicht geposteten Pins bekommen ab `start` je einen Termin (perDay pro Tag).
// mode "csv": pins/pinterest.csv zum Hochladen. mode "rss": pins/feed.json, daraus liefert
// functions/pins/feed/[file].js die Feeds /pins/feed/en.xml und /pins/feed/de.xml (nur Pins, deren Termin erreicht ist).
function plan(list) {
  const done = new Set((fs.existsSync(path.join(ROOT, 'pins/gepostet.txt')) ? fs.readFileSync(path.join(ROOT, 'pins/gepostet.txt'), 'utf8') : '').split(/\s+/).filter(Boolean));
  const rss = CFG.mode === 'rss', feedFile = path.join(ROOT, 'pins/feed.json');
  // RSS: was schon in feed.json steht, behält Termin und Text (Pinterest hat es evtl. schon geholt); Neues kommt pro Sprache dahinter
  const keep = rss && fs.existsSync(feedFile) ? JSON.parse(fs.readFileSync(feedFile, 'utf8')).items.filter((i) => !done.has(i.key)) : [];
  const kept = new Set(keep.map((i) => i.key));
  const todo = list.filter((r) => !done.has(r.key) && !kept.has(r.key));
  const first = new Date(Date.now() + (rss ? 0 : 864e5)).toISOString().slice(0, 10);
  const start = new Date((CFG.start > first ? CFG.start : first) + 'T00:00:00Z');
  const q = (s) => '"' + String(s).replace(/"/g, '""') + '"';
  const seen = new Set(keep.map((i) => i.title)), items = [...keep], perLang = {}, last = {};
  for (const i of keep) if (!last[i.lang] || i.date > last[i.lang]) last[i.lang] = i.date;
  const lines = [['Title', 'Media URL', 'Pinterest board', 'Thumbnail', 'Description', 'Link', 'Publish date', 'Keywords'].join(',')];
  todo.forEach((r, i) => {
    const p = r.pin, title = ((r.k && p.title2) || p.title).slice(0, 100), desc = ((r.k && p.description2) || p.description).slice(0, 500);
    if (seen.has(title)) throw new Error('Titel doppelt (Pinterest lehnt das ab): ' + title); seen.add(title);
    const n = rss ? (perLang[p.lang] = (perLang[p.lang] ?? -1) + 1) : i; // RSS: jede Sprache (= ein Feed) hat ihre eigene Tagesfolge
    const base = rss && last[p.lang] ? Math.max(start.getTime(), Date.parse(last[p.lang].slice(0, 10) + 'T00:00:00Z') + 864e5) : start.getTime();
    const d = new Date(base + Math.floor(n / (CFG.perDay || 1)) * 864e5).toISOString().slice(0, 10);
    const date = `${d}T${(rss ? CFG.timeUtcRss : CFG.timeUtc)[p.lang]}`;
    const link = `${ziel(p)}?utm_source=pinterest&utm_medium=${rss ? 'rss' : 'social'}&utm_campaign=${p.id}&utm_content=${r.theme}`;
    const img = `${CFG.site}/pins/img/${r.key}.jpg`;
    items.push({ key: r.key, lang: p.lang, date, title, description: desc, link, image: img, keywords: p.keywords });
    lines.push([q(title), q(img), q(CFG.boards[p.board][p.lang]), '', q(desc), q(link), q(date), q(p.keywords)].join(','));
  });
  if (rss) fs.writeFileSync(path.join(ROOT, 'pins/feed.json'), JSON.stringify({ _info: 'Erzeugt von tools/pins-bauen.js, nicht von Hand ändern.', items }, null, 1) + '\n');
  else fs.writeFileSync(path.join(ROOT, 'pins/pinterest.csv'), lines.join('\n') + '\n');
  return `${rss ? 'pins/feed.json' : 'pins/pinterest.csv'}: ${todo.length} neue Pins` + (items.length ? ', ' + ['en', 'de'].map((l) => l + ' bis ' + items.filter((i) => i.lang === l).map((i) => i.date).sort().pop()).join(', ') : '');
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const browser = await chromium.launch(proxy ? { proxy: { server: proxy } } : {});
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 1500 } });
  await route(ctx);
  const list = rows(), cache = new Map();
  for (const r of list) {
    if (only && !r.key.includes(only)) continue;
    if (!cache.has(r.pin.id)) cache.set(r.pin.id, await matSvg(ctx, r.pin));
    const pg = await ctx.newPage();
    await pg.setContent(pinHtml(r.pin, r.theme, cache.get(r.pin.id)), { waitUntil: 'load' });
    await pg.evaluate(() => document.fonts.ready);
    // Überschrift zu lang? Schrift verkleinern, bis sie in 3 Zeilen passt
    await pg.evaluate(() => { const h = document.getElementById('h'); let s = 104; while (h.offsetHeight > s * 0.98 * 3 + 4 && s > 60) { s -= 4; h.style.fontSize = s + 'px'; } });
    await pg.screenshot({ path: path.join(OUT, r.key + '.jpg'), type: 'jpeg', quality: 88 });
    await pg.close();
    console.log('✓', r.key);
  }
  await browser.close();
  console.log(plan(list));
})().catch((e) => { console.error(e); process.exit(1); });
