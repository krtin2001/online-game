/**
 * A stand-in for Supabase Realtime, for development and tests only.
 *
 * It speaks enough of the same websocket protocol (join, leave, heartbeat,
 * broadcast, presence) for the real supabase-js client to use it unchanged, so
 * multiplayer can be tried across browsers and devices with no account.
 *
 *   PORT=54399 LATENCY=60 JITTER=30 node scripts/realtime-standin.mjs
 *
 * LATENCY and JITTER, in milliseconds, are added to every delivery. SERVE names
 * a folder holding a built copy of the site, to serve from the same address.
 * GET /stats reports message counts the way Supabase meters them: one for each
 * message sent, and one for each person it reaches.
 */
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { WebSocketServer } from 'ws';

const PORT = Number(process.env.PORT ?? 54399), LATENCY = Number(process.env.LATENCY ?? 0), JITTER = Number(process.env.JITTER ?? 0);
const topics = new Map(); // topic -> Set of members { ws, joinRef, key, metas, due }
let refs = 0, sent = 0, delivered = 0, since = Date.now();

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const http = createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.url?.startsWith('/stats')) {
    const secs = (Date.now() - since) / 1000;
    res.end(JSON.stringify({ secs, sent, delivered, perSecond: (sent + delivered) / secs, topics: Object.fromEntries([...topics].map(([t, m]) => [t, m.size])) }));
    if (req.url.includes('reset')) { sent = delivered = 0; since = Date.now(); }
    return;
  }
  // Lets a test cut everyone off, as a network failure would.
  if (req.url === '/drop') { for (const c of wss.clients) c.terminate(); res.end('ok'); return; }
  if (!process.env.SERVE) return void res.end('Realtime stand-in');
  // Real files as they are; every other address is the app, which does its own routing.
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  const send = async (file) => { const body = await readFile(join(process.env.SERVE, file)); res.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream'); res.end(body); };
  await send(path).catch(() => send('index.html')).catch(() => { res.statusCode = 404; res.end('Build the site first'); });
});
const wss = new WebSocketServer({ server: http });

const deliver = (m, data) => {
  // Later messages never overtake earlier ones, just like a real socket.
  const at = Math.max(m.due ?? 0, Date.now() + LATENCY + Math.random() * JITTER);
  m.due = at;
  const go = () => { if (m.ws.readyState === 1) m.ws.send(data); };
  if (at - Date.now() < 1) go(); else setTimeout(go, at - Date.now());
};
const text = (m, ref, topic, event, payload) => deliver(m, JSON.stringify([m.joinRef ?? null, ref, topic, event, payload]));
const others = (topic, me) => [...(topics.get(topic) ?? [])].filter((m) => m !== me);

function frame(topic, event, payload, encoding) {
  const t = Buffer.from(topic), e = Buffer.from(event);
  return Buffer.concat([Buffer.from([4, t.length, e.length, 0, encoding]), t, e, payload]);
}
function broadcast(topic, me, event, payload, encoding) {
  sent++;
  for (const m of others(topic, me)) { delivered++; deliver(m, frame(topic, event, payload, encoding)); }
}
function diff(topic, joins, leaves) { for (const m of topics.get(topic) ?? []) text(m, null, topic, 'presence_diff', { joins, leaves }); }
function leave(topic, me) {
  const set = topics.get(topic);
  if (!set?.delete(me)) return;
  if (set.size === 0) topics.delete(topic);
  if (me.metas) diff(topic, {}, { [me.key]: { metas: [me.metas] } });
}

wss.on('connection', (ws) => {
  const joined = new Map();
  ws.on('message', (raw, binary) => {
    if (binary) {
      const b = Buffer.from(raw);
      if (b[0] !== 3) return;
      const [, j, r, t, e, meta, encoding] = b;
      let o = 7 + j + r;
      const topic = b.toString('utf8', o, (o += t)), event = b.toString('utf8', o, (o += e));
      const me = joined.get(topic);
      if (me) broadcast(topic, me, event, b.subarray(o + meta), encoding);
      return;
    }
    const [joinRef, ref, topic, event, payload] = JSON.parse(raw.toString());
    const reply = (m) => text(m, ref, topic, 'phx_reply', { status: 'ok', response: event === 'phx_join' ? { postgres_changes: [] } : {} });
    if (event === 'heartbeat') return reply({ ws });
    if (event === 'phx_join') {
      if (joined.has(topic)) leave(topic, joined.get(topic));
      const me = { ws, joinRef, key: payload?.config?.presence?.key || `anon-${++refs}`, metas: null, due: 0 };
      joined.set(topic, me);
      if (!topics.has(topic)) topics.set(topic, new Set());
      topics.get(topic).add(me);
      reply(me);
      const state = {};
      for (const m of others(topic, me)) if (m.metas) (state[m.key] ??= { metas: [] }).metas.push(m.metas);
      return text(me, null, topic, 'presence_state', state);
    }
    const me = joined.get(topic);
    if (!me) return;
    if (event === 'phx_leave') { reply(me); leave(topic, me); joined.delete(topic); return; }
    if (event === 'presence') {
      reply(me);
      const old = me.metas;
      me.metas = payload.event === 'untrack' ? null : { phx_ref: `ref${++refs}`, ...(old ? { phx_ref_prev: old.phx_ref } : {}), ...payload.payload };
      return diff(topic, me.metas ? { [me.key]: { metas: [me.metas] } } : {}, old ? { [me.key]: { metas: [old] } } : {});
    }
    if (event === 'broadcast') broadcast(topic, me, payload.event, Buffer.from(JSON.stringify(payload.payload ?? {})), 1);
  });
  ws.on('close', () => { for (const [topic, me] of joined) leave(topic, me); });
});
http.listen(PORT, () => console.log(`Realtime stand-in on http://localhost:${PORT} (latency ${LATENCY}ms, jitter ${JITTER}ms)`));
