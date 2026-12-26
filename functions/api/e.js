// Cloudflare Pages Function: Lernschleife, anonyme Zähler (POST /api/e, gesendet von track() in index.html).
// Speichert nur Tag + Seite + Ereignis + kurzes Detail als Zähler in der D1-Datenbank (Bindung LERNEN).
// Keine IP, keine Cookies, keine Namen. Auswertung: /api/auswertung?key=…
const ERLAUBT = new Set(['open', 'names', 'font', 'font_search', 'option', 'unit', 'shuffle', 'own_font', 'warn', 'download_click', 'download',
  'download_cancel', 'download_fail', 'download_names', 'download_fonts', 'feedback_click', 'rage', 'out', 'error']);
export const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS ereignis (tag TEXT NOT NULL, seite TEXT NOT NULL, name TEXT NOT NULL, detail TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (tag, seite, name, detail))',
  'CREATE TABLE IF NOT EXISTS feedback (id INTEGER PRIMARY KEY AUTOINCREMENT, zeit TEXT NOT NULL, seite TEXT NOT NULL, art TEXT NOT NULL, text TEXT NOT NULL, geraet TEXT NOT NULL)',
];
// Crawler und automatisierte Browser getrennt zählen (Name bekommt „bot_“ davor), damit die Auswertung echte Menschen zeigt.
const BOT = /bot|crawl|spider|slurp|preview|pinterest|facebookexternalhit|headless|lighthouse|pagespeed|google-inspectiontool|chrome-lighthouse|bingpreview|yandex|baidu|duckduck|semrush|ahrefs|petal|bytespider|gptbot|claude|perplexity|phantom|puppeteer|playwright|selenium/i;
export const istBot = (request, j) => !!(j && j.b) || BOT.test(request.headers.get('user-agent') || '') || !request.headers.get('user-agent');
export const seite = (p) => (/^\/[a-z0-9\-/]{0,80}$/.test(p || '') ? p : '?');

export async function onRequestPost({ request, env }) {
  if (!env.LERNEN) return new Response(null, { status: 204 });
  const body = await request.text();
  if (body.length > 400) return new Response(null, { status: 413 });
  let j; try { j = JSON.parse(body); } catch (e) { return new Response(null, { status: 400 }); }
  if (!j || !ERLAUBT.has(j.e)) return new Response(null, { status: 400 });
  const detail = String(j.d || '').replace(/[^\p{L}\p{N} .,:@'"_+\-()/]/gu, '').slice(0, 80);
  const tag = new Date().toISOString().slice(0, 10);
  await env.LERNEN.batch([
    ...SCHEMA.map((q) => env.LERNEN.prepare(q)),
    env.LERNEN.prepare('INSERT INTO ereignis (tag, seite, name, detail, n) VALUES (?1, ?2, ?3, ?4, 1) ON CONFLICT (tag, seite, name, detail) DO UPDATE SET n = n + 1')
      .bind(tag, seite(j.p), (istBot(request, j) ? 'bot_' : '') + j.e, detail),
  ]);
  return new Response(null, { status: 204 });
}
