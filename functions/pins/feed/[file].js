// Cloudflare Pages Function: RSS-Feeds für Pinterest („Automatisch veröffentlichen“).
// /pins/feed/en.xml und /pins/feed/de.xml liefern alle Pins aus pins/feed.json, deren Termin erreicht ist.
// So erscheint jeden Tag ein neuer Pin, ohne dass jemand etwas hochlädt. Daten: tools/pins-bauen.js (mode "rss").
const NAMES = { en: 'Mat Filler – free Cricut name & label SVGs', de: 'Mat Filler – Namen & Etiketten gratis plotten' };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function onRequest({ params, request, env }) {
  const m = /^(en|de)\.xml$/.exec(params.file || '');
  if (!m) return new Response('Not found', { status: 404 });
  const lang = m[1], site = new URL(request.url).origin;
  const res = await env.ASSETS.fetch(new URL('/pins/feed.json', request.url));
  const data = res.ok ? await res.json() : { items: [] };
  const now = Date.now();
  const items = data.items.filter((i) => i.lang === lang && Date.parse(i.date + 'Z') <= now).sort((a, b) => b.date.localeCompare(a.date));
  const home = lang === 'de' ? 'https://inandoutliner.com/de/' : 'https://inandoutliner.com/';
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
<channel>
<title>${esc(NAMES[lang])}</title>
<link>${home}</link>
<description>${esc(NAMES[lang])}</description>
<language>${lang}</language>
${items.map((i) => `<item>
<title>${esc(i.title)}</title>
<link>${esc(i.link)}</link>
<guid isPermaLink="false">${esc(i.key)}</guid>
<pubDate>${new Date(i.date + 'Z').toUTCString()}</pubDate>
<description>${esc(i.description)}</description>
<enclosure url="${esc(i.image)}" type="image/jpeg" length="0"/>
<media:content url="${esc(i.image)}" medium="image" type="image/jpeg" width="1000" height="1500"/>
</item>`).join('\n')}
</channel>
</rss>
`;
  return new Response(xml, { headers: { 'content-type': 'application/rss+xml; charset=utf-8', 'cache-control': 'public, max-age=900' } });
}
