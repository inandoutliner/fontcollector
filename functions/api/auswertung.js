// Cloudflare Pages Function: Auswertung der Lernschleife (GET /api/auswertung?key=…, mit &format=json als Rohdaten).
// Der Schlüssel steht als geheime Variable AUSWERTUNG_KEY in Cloudflare Pages. Ohne passenden Schlüssel: 404.
import { SCHEMA } from './e.js';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const NAMEN = {
  open: 'Seite geöffnet', names: 'Namen eingetippt', font: 'Schrift gewählt/entfernt', font_search: 'Schriftsuche benutzt', option: 'Einstellung geändert',
  unit: 'in/cm umgeschaltet', shuffle: 'Neu mischen', own_font: 'Eigene Schrift hochgeladen', warn: 'Warnung angezeigt', download_click: 'Download-Knopf gedrückt',
  download: 'Download geklappt', download_cancel: 'Download abgebrochen', download_fail: 'Download fehlgeschlagen', download_names: 'Namen pro Download',
  download_fonts: 'Schriften pro Download', feedback_click: 'Feedback-Knopf', rage: 'Frust-Klicks (3× schnell)', out: 'Link nach außen', error: 'Fehler im Code',
};

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  if (!env.AUSWERTUNG_KEY || url.searchParams.get('key') !== env.AUSWERTUNG_KEY) return new Response('Not found', { status: 404 });
  if (!env.LERNEN) return new Response('Die D1-Datenbank ist noch nicht als LERNEN verbunden.', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const tage = Math.min(365, Math.max(1, +url.searchParams.get('tage') || 30));
  const ab = new Date(Date.now() - (tage - 1) * 864e5).toISOString().slice(0, 10);
  const db = env.LERNEN;
  await db.batch(SCHEMA.map((q) => db.prepare(q)));
  const [summen, seiten, details, verlauf, fb] = await db.batch([
    db.prepare('SELECT name, SUM(n) n FROM ereignis WHERE tag >= ?1 GROUP BY name').bind(ab),
    db.prepare("SELECT seite, SUM(CASE WHEN name='open' THEN n ELSE 0 END) offen, SUM(CASE WHEN name='names' THEN n ELSE 0 END) namen, SUM(CASE WHEN name='download' THEN n ELSE 0 END) dl FROM ereignis WHERE tag >= ?1 GROUP BY seite ORDER BY offen DESC").bind(ab),
    db.prepare("SELECT name, detail, SUM(n) n FROM ereignis WHERE tag >= ?1 AND detail != '' GROUP BY name, detail ORDER BY name, n DESC").bind(ab),
    db.prepare("SELECT tag, SUM(CASE WHEN name='open' THEN n ELSE 0 END) offen, SUM(CASE WHEN name='download' THEN n ELSE 0 END) dl, SUM(CASE WHEN name IN ('rage','error','download_fail') THEN n ELSE 0 END) frust, SUM(CASE WHEN name='bot_open' THEN n ELSE 0 END) bots FROM ereignis WHERE tag >= ?1 GROUP BY tag ORDER BY tag DESC").bind(ab),
    db.prepare('SELECT zeit, seite, art, text, geraet FROM feedback WHERE zeit >= ?1 ORDER BY id DESC LIMIT 300').bind(ab),
  ]);
  const data = { tage, ab, summen: summen.results, seiten: seiten.results, details: details.results, verlauf: verlauf.results, feedback: fb.results };
  if (url.searchParams.get('format') === 'json') return Response.json(data, { headers: { 'cache-control': 'no-store' } });

  const sum = Object.fromEntries(data.summen.map((r) => [r.name, r.n]));
  const bots = data.summen.filter((r) => r.name.startsWith('bot_')).map((r) => [NAMEN[r.name.slice(4)] || r.name.slice(4), r.n]);
  const pct = (a, b) => (b ? Math.round((a / b) * 100) + ' %' : '–');
  const trichter = [['open', 'Seite geöffnet'], ['names', 'Namen eingetippt'], ['font', 'Schrift gewählt'], ['download_click', 'Download gedrückt'], ['download', 'Download geklappt']];
  const tab = (kopf, zeilen) => `<table><tr>${kopf.map((k) => `<th>${esc(k)}</th>`).join('')}</tr>${zeilen.map((z) => `<tr>${z.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`;
  const daumen = { up: '👍', down: '👎', idea: '💡' };
  const html = `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Mat Filler – Auswertung</title><style>body{font:15px/1.45 system-ui,sans-serif;max-width:900px;margin:24px auto;padding:0 16px;color:#222}h2{margin-top:32px}
table{border-collapse:collapse;width:100%;margin:8px 0}th,td{text-align:left;padding:5px 8px;border-bottom:1px solid #ddd;vertical-align:top}td:not(:first-child){white-space:nowrap}
.fb td:nth-child(4){white-space:normal}small{color:#666}</style></head><body>
<h1>Mat Filler – Auswertung</h1><p>Letzte ${tage} Tage (ab ${ab}, Zeiten in UTC). Andere Zeiträume: <a href="?key=${esc(url.searchParams.get('key'))}&tage=7">7</a> · <a href="?key=${esc(url.searchParams.get('key'))}&tage=30">30</a> · <a href="?key=${esc(url.searchParams.get('key'))}&tage=90">90</a> Tage · <a href="?key=${esc(url.searchParams.get('key'))}&tage=${tage}&format=json">Rohdaten (JSON) für Claude</a></p>
<h2>Trichter: Wo steigen Leute aus?</h2>
<small>Jeder Schritt zählt höchstens einmal pro Seitenaufruf (Downloads jedes Mal). Auf Themenseiten sind Namen schon eingetragen, dort fehlt „Namen eingetippt“ oft zu Recht.</small>
${tab(['Schritt', 'Anzahl', 'vom Öffnen'], trichter.map(([k, t]) => [t, sum[k] || 0, pct(sum[k] || 0, sum.open)]))}
<h2>Bots und Crawler (nicht im Trichter)</h2><small>Erkannt an der Browserkennung (Google, Pinterest, Bing …) oder an automatisierten Browsern. Gezählt erst seit 12/2026, ältere Zeilen sind gemischt.</small>
${bots.length ? tab(['Ereignis', 'Anzahl'], bots) : '<p>Noch keine.</p>'}
<h2>Feedback (${data.feedback.length})</h2>
${data.feedback.length ? `<div class="fb">${tab(['Zeit', 'Art', 'Seite', 'Text', 'Gerät'], data.feedback.map((f) => [f.zeit, (daumen[f.art.split('+')[0]] || '') + (f.art.endsWith('+text') ? ' mit Text' : ''), f.seite, f.text || '–', f.geraet]))}</div>` : '<p>Noch kein Feedback.</p>'}
<h2>Pro Seite</h2>${tab(['Seite', 'Geöffnet', 'Namen eingetippt', 'Downloads', 'Download-Quote'], data.seiten.map((r) => [r.seite, r.offen, r.namen, r.dl, pct(r.dl, r.offen)]))}
<h2>Alle Ereignisse</h2>${tab(['Ereignis', 'Anzahl'], Object.keys(NAMEN).filter((k) => sum[k]).map((k) => [NAMEN[k], sum[k]]))}
<h2>Details (Frust, Fehler, Einstellungen, Links …)</h2>${tab(['Ereignis', 'Detail', 'Anzahl'], data.details.map((r) => [NAMEN[r.name] || r.name, r.detail, r.n]))}
<h2>Verlauf pro Tag</h2>${tab(['Tag', 'Geöffnet', 'Downloads', 'Frust/Fehler', 'Bots geöffnet'], data.verlauf.map((r) => [r.tag, r.offen, r.dl, r.frust, r.bots]))}
</body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
}
