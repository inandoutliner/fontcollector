#!/usr/bin/env node
// Instagram/TikTok-Beiträge bauen: liest social/posts.json, holt für jeden Beitrag die echte Mat-Filler-Vorschau
// (Namen und Schriften aus pins/pins.json, Feld "pin") und schreibt nach social/img/<nn>-<id>/:
//   Karussell: 1.jpg … n.jpg (1080 × 1350, 4:5)        Reel: reel.mp4 + cover.jpg (1080 × 1920, 9:16, stumm)
//   text.txt (Datum, Caption, Hashtags, Alt-Text, Link)  sowie social/img/uebersicht.jpg (alle Beiträge auf einen Blick)
//
// Aufruf im Repo-Ordner:  node tools/social-bauen.js            (alles)
//                         node tools/social-bauen.js pantry     (nur Beiträge, deren id das Wort enthält)
// Braucht Playwright und ffmpeg (nur für Reels).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execSync, execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, 'social/posts.json'), 'utf8'));
const PINS = JSON.parse(fs.readFileSync(path.join(ROOT, 'pins/pins.json'), 'utf8')).pins;
const THEMEN = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/themen.json'), 'utf8')).themen;
const OUT = path.join(ROOT, 'social/img');
const ORIGIN = 'https://inandoutliner.com';
const only = process.argv[2] || '';

// Farben wie bei den Pins (tools/pins-bauen.js)
const THEMES = {
  dark:  { bg: '#0b0b0b', fg: '#cee49f', dim: 'rgba(206,228,159,.62)', mat: '#161816', grid: 'rgba(206,228,159,.13)', edge: 'rgba(206,228,159,.4)', tag: '#cee49f', acc: '#cee49f', accFg: '#0b0b0b' },
  paper: { bg: '#f4f1e8', fg: '#0b0b0b', dim: 'rgba(11,11,11,.6)', mat: '#ffffff', grid: 'rgba(11,11,11,.09)', edge: 'rgba(11,11,11,.3)', tag: '#0b0b0b', acc: '#0b0b0b', accFg: '#cee49f' },
  lime:  { bg: '#cee49f', fg: '#0b0b0b', dim: 'rgba(11,11,11,.62)', mat: '#0b0b0b', grid: 'rgba(206,228,159,.13)', edge: 'rgba(206,228,159,.4)', tag: '#cee49f', acc: '#0b0b0b', accFg: '#cee49f' },
};

// CDN-Bibliotheken lokal bereitstellen (wie pins-bauen.js)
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
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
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
    return r.abort();
  });
}

async function matSvg(ctx, pin) {
  const pg = await ctx.newPage();
  const state = { names: pin.names, sel: pin.fonts, box: pin.box !== false, unit: 'in', seed: pin.seed || 0 };
  await pg.addInitScript((s) => localStorage.setItem('fontcollector.ns2', JSON.stringify(s)), state);
  await pg.goto(ORIGIN + '/');
  await pg.waitForFunction(() => document.querySelectorAll('#nsMat svg g path').length > 3, null, { timeout: 90000 });
  await pg.waitForTimeout(1500);
  const tags = await pg.evaluate(() => document.querySelector('#nsMat svg g').innerHTML);
  await pg.close();
  return tags;
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const link = (p) => { const t = p.page && THEMEN.find((x) => x.key === p.page && x.lang === 'en'); if (p.page && !t) throw new Error('Themenseite fehlt: ' + p.page); return CFG.site + '/' + (t ? t.slug + '/' : ''); };

function mat(t, tags, size) {
  const U = 100, M = 12, grid = [];
  for (let i = 1; i < M; i++) grid.push(`M${i * U} 0V${M * U}M0 ${i * U}H${M * U}`);
  return `<div class="mat" style="width:${size}px;height:${size}px"><svg viewBox="0 0 1200 1200">
<path d="${grid.join('')}" stroke="${t.grid}" stroke-width="2" fill="none"/>
<rect x="25" y="25" width="1150" height="1150" fill="none" stroke="${t.edge}" stroke-width="2.5" stroke-dasharray="10 10"/>
<g fill="${t.tag}" fill-rule="evenodd">${tags}</g></svg></div>`;
}

// Eine Folie. k = 0 Aufhänger, 1 … n Tipps, n+1 Handlungsaufruf. H = 1350 (4:5) oder 1920 (9:16, mit Rand für die App-Bedienelemente)
function slideHtml(post, k, tags, H) {
  const t = THEMES[post.theme], tall = H > 1500, n = post.slides.length, total = n + 2;
  const pad = tall ? '200px 80px 360px' : '72px 80px 70px';
  const head = `<div class="kick"><span>${esc(post.kicker)}</span><span>${k + 1}/${total}</span></div>`;
  let body;
  if (k === 0) {
    body = `${head}<h1 id="h">${esc(post.headline)}</h1>${mat(t, tags, tall ? 900 : 760)}
<div class="foot"><span class="url">inandoutliner.com</span><span class="swipe">${post.format === 'reel' ? 'Free · no sign-up' : 'Swipe →'}</span></div>`;
  } else if (k <= n) {
    const [ti, tx] = post.slides[k - 1];
    body = `${head}<div class="step"><div class="num">${String(k).padStart(2, '0')}</div><h2 id="h">${esc(ti.replace(/^\d+ · /, ''))}</h2><p class="tx">${esc(tx)}</p></div>
<div class="foot"><span class="url">inandoutliner.com</span>${mat(t, tags, tall ? 420 : 330)}</div>`;
  } else {
    body = `${head}<div class="step"><h2 class="cta" id="h">Free. No sign-up.<br>No watermark.</h2>
<p class="tx">Try it with your own names:</p><span class="url big">inandoutliner.com</span>
<p class="tx small">Link in bio · ${esc(CFG.handle)}<br>Save this for later ↓</p></div>
<div class="foot"><span></span>${mat(t, tags, tall ? 420 : 330)}</div>`;
  }
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'IT'; src: url('${ORIGIN}/fonts/inter-tight.ttf'); font-weight: 700; }
@font-face { font-family: 'JM'; src: url('${ORIGIN}/fonts/jetbrains-mono.ttf'); font-weight: 700; }
* { box-sizing: border-box; margin: 0; }
body { width: 1080px; height: ${H}px; background: ${t.bg}; color: ${t.fg}; font-family: 'IT', sans-serif; overflow: hidden; }
.wrap { position: absolute; inset: 0; padding: ${pad}; display: flex; flex-direction: column; }
.kick { font: 700 26px/1 'JM', monospace; letter-spacing: .06em; text-transform: uppercase; color: ${t.dim}; display: flex; justify-content: space-between; }
h1 { font-weight: 700; font-size: 96px; line-height: .98; letter-spacing: -.035em; margin-top: 30px; text-wrap: balance; }
.mat { align-self: center; margin: auto 0; border-radius: 24px; background: ${t.mat}; padding: 12px; box-shadow: 0 30px 60px -30px rgba(0,0,0,.45); flex: none; }
.foot .mat { margin: 0; }
.mat svg { width: 100%; height: 100%; display: block; }
.foot { display: flex; justify-content: space-between; align-items: flex-end; gap: 30px; }
.url { font: 700 30px/1 'JM', monospace; background: ${t.acc}; color: ${t.accFg}; padding: 20px 24px; border-radius: 6px; white-space: nowrap; }
.url.big { font-size: 44px; align-self: flex-start; margin: 10px 0 34px; }
.swipe { font: 700 30px/1 'JM', monospace; color: ${t.fg}; }
.step { margin: auto 0; display: flex; flex-direction: column; }
.num { font: 700 46px/1 'JM', monospace; color: ${t.dim}; margin-bottom: 26px; }
h2 { font-weight: 700; font-size: 92px; line-height: 1; letter-spacing: -.035em; text-wrap: balance; }
h2.cta { margin-bottom: 40px; }
.tx { font-size: 50px; line-height: 1.22; letter-spacing: -.01em; margin-top: 30px; text-wrap: pretty; max-width: 900px; }
.tx.small { font-size: 36px; color: ${t.dim}; margin-top: 0; }
</style></head><body><div class="wrap">${body}</div></body></html>`;
}

async function render(ctx, post, k, tags, H, file) {
  const pg = await ctx.newPage();
  await pg.setViewportSize({ width: 1080, height: H });
  await pg.setContent(slideHtml(post, k, tags, H), { waitUntil: 'load' });
  await pg.evaluate(() => document.fonts.ready);
  // Zu viel Text? Überschrift verkleinern, bis nichts mehr übersteht
  await pg.evaluate(() => {
    const h = document.getElementById('h'), w = document.querySelector('.wrap');
    let s = parseFloat(getComputedStyle(h).fontSize);
    while ((w.scrollHeight > w.clientHeight + 1 || h.offsetHeight > s * 3.1) && s > 52) { s -= 4; h.style.fontSize = s + 'px'; }
  });
  const over = await pg.evaluate(() => { const w = document.querySelector('.wrap'); return w.scrollHeight > w.clientHeight + 1; });
  if (over) throw new Error(`Folie ${k + 1} von ${post.id} ist zu voll`);
  await pg.screenshot({ path: file, type: 'jpeg', quality: 86 });
  await pg.close();
}

function reel(dir, frames) {
  // Diashow: Aufhänger 2,6 s, sonst 2,2 s, 0,4 s Überblendung, stumme Tonspur (AAC), H.264
  const durs = frames.map((_, i) => (i === 0 ? 2.6 : 2.2)), X = 0.4, args = ['-y'];
  frames.forEach((f, i) => args.push('-loop', '1', '-t', String(durs[i] + X), '-i', f));
  args.push('-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo');
  let chain = '', prev = '[0:v]', off = 0;
  for (let i = 1; i < frames.length; i++) {
    off += durs[i - 1];
    const out = i === frames.length - 1 ? '[v]' : `[x${i}]`;
    chain += `${prev}[${i}:v]xfade=transition=fade:duration=${X}:offset=${off.toFixed(2)}${out};`;
    prev = out;
  }
  const total = durs.reduce((a, b) => a + b, 0) + X;
  args.push('-filter_complex', chain.replace(/;$/, '') + ';[v]format=yuv420p,fps=30[vo]', '-map', '[vo]', '-map', `${frames.length}:a`,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-c:a', 'aac', '-b:a', '96k', '-t', total.toFixed(2), '-movflags', '+faststart', path.join(dir, 'reel.mp4'));
  execFileSync('ffmpeg', args, { stdio: 'ignore' });
}

function text(post, nn) {
  const n = post.slides.length;
  const alts = post.format === 'reel' ? [post.alt] : [post.alt, ...post.slides.map(([a, b]) => `${a.replace(/^\d+ · /, '')}: ${b}`), 'Free, no sign-up, no watermark. Try it at inandoutliner.com. Link in bio.'];
  return [
    `Beitrag ${nn} · ${post.format === 'reel' ? 'Reel' : `Karussell (${n + 2} Bilder)`} · ${post.date} ${CFG.time} (${CFG.timezone})`,
    `Link (für Bio/Story): ${link(post)}?utm_source=instagram&utm_campaign=${post.id}`,
    '', '--- Caption (inkl. Hashtags) ---', `${post.caption}\n\n${post.hashtags}`,
    '', '--- Alt-Text ---', ...alts.map((a, i) => (alts.length > 1 ? `Bild ${i + 1}: ` : '') + a), '',
  ].join('\n');
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const browser = await chromium.launch(proxy ? { proxy: { server: proxy } } : {});
  const ctx = await browser.newContext({ viewport: { width: 1080, height: 1350 } });
  await route(ctx);
  const cache = new Map(), covers = [];
  for (const [i, post] of CFG.posts.entries()) {
    const nn = String(i + 1).padStart(2, '0'), dir = path.join(OUT, `${nn}-${post.id}`);
    covers.push({ nn, post, file: path.join(dir, post.format === 'reel' ? 'cover.jpg' : '1.jpg') });
    if (only && !post.id.includes(only)) continue;
    const pin = PINS.find((p) => p.id === post.pin); if (!pin) throw new Error('Pin fehlt: ' + post.pin);
    if (!cache.has(pin.id)) cache.set(pin.id, await matSvg(ctx, pin));
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const count = post.slides.length + 2;
    if (post.format === 'reel') {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-')), frames = [];
      for (let k = 0; k < count; k++) { const f = path.join(tmp, k + '.jpg'); await render(ctx, post, k, cache.get(pin.id), 1920, f); frames.push(f); }
      fs.copyFileSync(frames[0], path.join(dir, 'cover.jpg'));
      reel(dir, frames);
      fs.rmSync(tmp, { recursive: true, force: true });
    } else {
      for (let k = 0; k < count; k++) await render(ctx, post, k, cache.get(pin.id), 1350, path.join(dir, `${k + 1}.jpg`));
    }
    fs.writeFileSync(path.join(dir, 'text.txt'), text(post, nn));
    console.log('✓', nn, post.id);
  }
  // Übersicht: alle Titelbilder mit Datum
  const pg = await ctx.newPage();
  const cells = covers.filter((c) => fs.existsSync(c.file)).map((c) => `<figure><img src="data:image/jpeg;base64,${fs.readFileSync(c.file).toString('base64')}"><figcaption>${c.nn} · ${c.post.date.slice(5).split('-').reverse().join('.')} · ${c.post.format === 'reel' ? 'Reel' : 'Karussell'}</figcaption></figure>`).join('');
  await pg.setViewportSize({ width: 1500, height: 800 });
  await pg.setContent(`<body style="margin:0;background:#1a1a1a;padding:24px;font:600 15px system-ui;color:#ddd"><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:18px">${cells}</div>
<style>figure{margin:0}img{width:100%;aspect-ratio:4/5;object-fit:cover;object-position:top;border-radius:6px;display:block}figcaption{margin-top:6px}</style></body>`);
  await pg.screenshot({ path: path.join(OUT, 'uebersicht.jpg'), type: 'jpeg', quality: 82, fullPage: true });
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
