// Cloudflare Pages Function: Feedback-Kasten unter dem Download (POST /api/feedback).
// Speichert Art (up/down/idea, „+text“ mit Text), Text, Seite und Gerätetyp (touch/desk) in D1 (Bindung LERNEN). Keine IP.
import { SCHEMA, seite } from './e.js';
const ARTEN = new Set(['up', 'down', 'idea', 'up+text', 'down+text', 'idea+text']);

export async function onRequestPost({ request, env }) {
  if (!env.LERNEN) return new Response('Feedback is not set up yet', { status: 503 });
  const body = await request.text();
  if (body.length > 4000) return new Response(null, { status: 413 });
  let j; try { j = JSON.parse(body); } catch (e) { return new Response(null, { status: 400 }); }
  if (!j || !ARTEN.has(j.a)) return new Response(null, { status: 400 });
  if (j.w) return new Response(null, { status: 204 }); // Spam-Falle: unsichtbares Feld ausgefüllt
  const text = String(j.t || '').trim().slice(0, 1000);
  if (j.a.endsWith('+text') && !text) return new Response(null, { status: 400 });
  await env.LERNEN.batch([
    ...SCHEMA.map((q) => env.LERNEN.prepare(q)),
    env.LERNEN.prepare('INSERT INTO feedback (zeit, seite, art, text, geraet) VALUES (?1, ?2, ?3, ?4, ?5)')
      .bind(new Date().toISOString().slice(0, 16).replace('T', ' '), seite(j.p), j.a, text, j.m === 'touch' ? 'touch' : 'desk'),
  ]);
  return new Response(null, { status: 204 });
}
