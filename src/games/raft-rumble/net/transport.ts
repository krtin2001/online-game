/**
 * How messages get between browsers. Rooms and matchmaking are written against
 * this and nothing else, so the service behind it can change.
 */
export type LinkStatus = 'connecting' | 'online' | 'reconnecting';
export interface Present { id: string; conn: string; at: number }

export interface Link {
  readonly status: LinkStatus;
  /** Quietly does nothing while offline: everything that matters is sent again. */
  send(type: string, data: unknown): void;
  close(): void;
}
export interface LinkEvents {
  onMessage(type: string, data: any): void;
  onPresence(here: Present[]): void;
  onStatus(status: LinkStatus): void;
}
export interface Transport { readonly name: 'supabase' | 'local'; open(channel: string, me: Present, on: LinkEvents): Link }

const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;

/** Secret keys must never reach a browser. If one is pasted in by mistake, refuse to use it. */
export function isSecretKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) return true;
  try { return JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role'; } catch { return false; }
}

const local = () => typeof location !== 'undefined' && new URLSearchParams(location.search).get('net') === 'local';
export const onlineReady = () => local() || Boolean(URL_ && KEY && !isSecretKey(KEY));
export const usingLocal = local;
export async function getTransport(): Promise<Transport | null> {
  if (local()) return localTransport;
  if (!URL_ || !KEY) return null;
  if (isSecretKey(KEY)) { console.error('Raft Rumble: that is a Supabase secret key. Use the publishable key, and rotate the secret one.'); return null; }
  return supabaseTransport(URL_, KEY);
}

let client: Promise<import('@supabase/supabase-js').SupabaseClient> | undefined;

/** Supabase Realtime: Broadcast for messages, Presence for who's here. No tables are read or written. */
function supabaseTransport(url: string, key: string): Transport {
  return {
    name: 'supabase',
    open(name, me, on) {
      let status: LinkStatus = 'connecting';
      let channel: import('@supabase/supabase-js').RealtimeChannel | null = null;
      let closed = false, tries = 0, timer: ReturnType<typeof setTimeout> | undefined;
      const set = (s: LinkStatus) => { if (s !== status && !closed) { status = s; on.onStatus(s); } };
      client ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }));

      const join = async () => {
        const sb = await client!;
        if (closed) return;
        const ch = sb.channel(name, { config: { broadcast: { self: false, ack: false }, presence: { key: me.conn } } });
        channel = ch;
        ch.on('broadcast', { event: '*' }, (m: { event: string; payload?: unknown }) => { if (channel === ch) on.onMessage(m.event, m.payload); });
        ch.on('presence', { event: 'sync' }, () => {
          if (channel !== ch) return;
          on.onPresence(Object.values(ch.presenceState<Partial<Present>>()).flat().filter((p) => typeof p.id === 'string' && typeof p.conn === 'string').map((p) => ({ id: p.id!, conn: p.conn!, at: Number(p.at) || 0 })));
        });
        ch.subscribe((s) => {
          if (closed || channel !== ch) return;
          if (s === 'SUBSCRIBED') { tries = 0; set('online'); void ch.track(me); return; }
          // The library retries dropped sockets itself, but a channel the server closed needs a new one.
          set(status === 'connecting' ? 'connecting' : 'reconnecting');
          clearTimeout(timer);
          timer = setTimeout(() => {
            if (closed || channel !== ch || status === 'online') return;
            channel = null;
            void sb.removeChannel(ch).finally(() => { if (!closed && !channel) void join(); });
          }, Math.min(10_000, 1500 * 2 ** tries++));
        });
      };
      void join().catch(() => set('reconnecting'));
      return {
        get status() { return status; },
        send(event, payload) { if (status === 'online' && channel) void channel.send({ type: 'broadcast', event, payload }); },
        close() { closed = true; clearTimeout(timer); const ch = channel; channel = null; if (ch) void client?.then((sb) => sb.removeChannel(ch)); },
      };
    },
  };
}

/** Test mode: tabs and frames of one browser talk to each other directly. */
const localTransport: Transport = {
  name: 'local',
  open(name, me, on) {
    const bus = new BroadcastChannel(`playroom:${name}`);
    const here = new Map<string, { who: Present; seen: number }>();
    let status: LinkStatus = 'connecting', closed = false;
    const tell = () => on.onPresence([me, ...[...here.values()].map((h) => h.who)]);
    const beat = () => bus.postMessage({ k: 'here', who: me });
    bus.onmessage = ({ data }) => {
      if (closed) return;
      if (data.k === 'msg') return on.onMessage(data.type, data.data);
      if (data.k === 'gone') { if (here.delete(data.conn)) tell(); return; }
      const fresh = !here.has(data.who.conn);
      here.set(data.who.conn, { who: data.who, seen: Date.now() });
      if (fresh) { beat(); tell(); }
    };
    const id = setInterval(() => { beat(); let lost = false; for (const [k, v] of here) if (Date.now() - v.seen > 5000) { here.delete(k); lost = true; } if (lost) tell(); }, 800);
    const close = () => { if (closed) return; bus.postMessage({ k: 'gone', conn: me.conn }); closed = true; clearInterval(id); bus.close(); window.removeEventListener('pagehide', close); };
    window.addEventListener('pagehide', close);
    setTimeout(() => { if (closed) return; status = 'online'; on.onStatus('online'); beat(); tell(); }, 30);
    return { get status() { return status; }, send(type, data) { if (!closed && status === 'online') bus.postMessage({ k: 'msg', type, data }); }, close };
  },
};
