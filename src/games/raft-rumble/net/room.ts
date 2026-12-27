import { randomSeed } from '@/engines/rng';
import { botProfiles, cleanProfile, COLOURS, type Profile } from '../characters';
import { MAX_PLAYERS, RULES, type Rules } from '../sim/config';
import type { Results } from '../sim/score';
import type { Link, LinkStatus, Present, Transport } from './transport';

export interface Member { id: string; conn: string; profile: Profile; ready: boolean; online: boolean; crowns: number }
/** A place on the raft. `id` is null for computer crewmates. */
export interface Seat { id: string | null; profile: Profile }
export interface Race { id: string; seed: string; difficulty: number; rules: Rules; seats: Seat[] }
export interface RoomSettings { difficulty: number; rules: Rules; bots: number }
export interface RoomState {
  code: string;
  /** Goes up each time the host changes, so stale hosts can tell. */ epoch: number;
  host: string;
  /** Whoever opened the room gets it back when they return to the lobby. */ owner: string;
  phase: 'lobby' | 'race' | 'results';
  crew: Member[];
  settings: RoomSettings;
  race: Race | null;
  results: Results | null;
  /** Quick Play rooms start themselves. Seconds left, or null. */ autoStart: number | null;
  quick: boolean;
}
export type RoomProblem = 'closed' | 'full' | 'elsewhere' | 'offline';
export interface InputMessage { id: string; q: number; x: number; z: number; j: number; f: number }
export interface SnapMessage { r: string; e: number; s: number[]; v: number[][]; a: [number, number][] }

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map((b) => ALPHABET[b % ALPHABET.length]).join('');
export const cleanCode = (c: string | null | undefined) => (c ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
export const validCode = (c: string) => /^[A-Z0-9]{6}$/.test(c);

const sid = () => crypto.getRandomValues(new Uint32Array(2)).reduce((a, n) => a + n.toString(36), '').slice(0, 10);
/** One identity per tab: a refresh keeps your place, a second tab is a second person. */
export function tabId(): string {
  const as = new URLSearchParams(location.search).get('as');
  if (as) return `test-${as.slice(0, 8)}`;
  try {
    let id = sessionStorage.getItem('raft:id');
    if (!id) sessionStorage.setItem('raft:id', (id = sid()));
    return id;
  } catch { return (fallbackId ||= sid()); }
}
let fallbackId = '';
const remember = (code: string, owner: boolean) => { try { sessionStorage.setItem('raft:room', JSON.stringify({ code, owner })); } catch { /* private mode */ } };
const remembered = (code: string) => { try { const r = JSON.parse(sessionStorage.getItem('raft:room') ?? 'null'); return r?.code === code && r.owner === true; } catch { return false; } };
export const forgetRoom = () => { try { sessionStorage.removeItem('raft:room'); } catch { /* private mode */ } };

/** Timings, in milliseconds. */
export const TIMING = { tick: 400, beat: 1500, hello: 1200, closedAfter: 7000, gone: 1200, silentRace: 3000, /** loading the river can freeze a slow phone for a while */ silentStart: 9000, start: 12_000, silentLobby: 6500, turn: 1800, dropFromLobby: 9000 };

/**
 * One room, as seen from one browser. The host keeps the only true copy and
 * sends the whole of it whenever it changes. Everyone else asks. When the host
 * goes, the next in line takes over with a higher epoch, which settles arguments.
 */
export class Room {
  state: RoomState | null = null;
  problem: RoomProblem | null = null;
  status: LinkStatus = 'connecting';
  onInput: ((m: InputMessage) => void) | null = null;
  onSnapshot: ((m: SnapMessage) => void) | null = null;
  readonly me = tabId();
  private readonly conn = sid();
  private link: Link;
  private here = new Map<string, Present>();
  private lastSeen = new Map<string, number>();
  private heardHost = performance.now();
  private onlineSince = 0;
  private sentBeat = 0;
  private sentHello = 0;
  private started = performance.now();
  private timer: ReturnType<typeof setInterval>;
  private listeners = new Set<() => void>();
  private closed = false;
  private autoAt = 0;
  private raceSeen = { id: '', at: 0 };
  version = 0;

  constructor(transport: Transport, readonly code: string, private profile: Profile, opts: { create?: boolean; quick?: boolean } = {}) {
    if (opts.create) { this.found(opts.quick); remember(code, true); }
    this.link = transport.open(`raft-room-${code}`, { id: this.me, conn: this.conn, at: Date.now() }, {
      onMessage: (t, d) => this.receive(t, d),
      onPresence: (list) => { this.here = new Map(list.map((p) => [p.conn, p])); if (list.length) this.checkPresence(); },
      onStatus: (s) => {
        this.status = s;
        const now = performance.now();
        if (s === 'online') { this.onlineSince = now; this.heardHost = now; if (this.isHost) this.publish(); else this.hello(); }
        this.changed();
      },
    });
    this.timer = setInterval(() => this.tick(), TIMING.tick);
    document.addEventListener('visibilitychange', this.onVisibility);
    window.addEventListener('pagehide', this.onHide);
  }

  // What the screens use ----------------------------------------------------

  subscribe = (l: () => void) => { this.listeners.add(l); return () => { this.listeners.delete(l); }; };
  get isHost() { return this.state?.host === this.me; }
  get mine() { return this.state?.crew.find((m) => m.id === this.me); }
  /** People whose connection is up, me included. */
  get humansOnline() { return this.state?.crew.filter((m) => m.online).length ?? 0; }

  setProfile(profile: Profile) {
    this.profile = profile;
    this.editMine((m) => ({ ...m, profile }));
  }
  setReady(ready: boolean) { this.editMine((m) => ({ ...m, ready })); }
  private editMine(edit: (m: Member) => Member) {
    if (!this.state) return;
    this.state = { ...this.state, crew: this.state.crew.map((m) => (m.id === this.me ? edit(m) : m)) };
    if (this.isHost) this.publish(); else { const m = this.mine; if (m) this.link.send('edit', { id: this.me, profile: m.profile, ready: m.ready }); this.changed(); }
  }
  setSettings(s: Partial<RoomSettings>) { if (this.isHost && this.state) this.update({ settings: { ...this.state.settings, ...s } }); }

  start() {
    const st = this.state;
    if (!st || !this.isHost || st.phase === 'race') return;
    const people = st.crew.filter((m) => m.online);
    const seats: Seat[] = people.map((m) => ({ id: m.id, profile: m.profile }));
    const bots = Math.min(MAX_PLAYERS - seats.length, st.settings.bots);
    seats.push(...botProfiles(bots, seats.map((s) => s.profile)).map((profile) => ({ id: null, profile })));
    this.update({ phase: 'race', results: null, autoStart: null, race: { id: sid(), seed: randomSeed(), difficulty: st.settings.difficulty, rules: st.settings.rules, seats } });
  }
  finish(raceId: string, results: Results) {
    const st = this.state;
    if (!st || !this.isHost || st.phase !== 'race' || st.race?.id !== raceId) return;
    const top = st.race.seats[results.rows[0]?.slot];
    this.update({ phase: 'results', results, crew: st.crew.map((m) => ({ ...m, ready: false, crowns: m.crowns + (top?.id === m.id ? 1 : 0) })) });
  }
  toLobby() { if (this.isHost) this.update({ phase: 'lobby', race: null, results: null }); }

  sendInput(m: Omit<InputMessage, 'id'>) { this.link.send('in', { ...m, id: this.me }); }
  sendSnapshot(m: SnapMessage) { this.link.send('snap', m); }

  leave() {
    if (this.closed) return;
    this.goodbye();
    forgetRoom();
    this.dispose();
  }
  /** Stop without telling anyone, as when the page is being torn down. */
  dispose() {
    if (this.closed) return;
    this.closed = true;
    clearInterval(this.timer);
    document.removeEventListener('visibilitychange', this.onVisibility);
    window.removeEventListener('pagehide', this.onHide);
    // Let a final message out before the line closes.
    setTimeout(() => this.link.close(), 60);
  }

  // Being host ---------------------------------------------------------------

  /** No two people the same colour: first come, first served. */
  private distinct(profile: Profile, id: string): Profile {
    const taken = this.state?.crew.filter((m) => m.id !== id).map((m) => m.profile.colour) ?? [];
    if (!taken.includes(profile.colour)) return profile;
    const had = this.state?.crew.find((m) => m.id === id)?.profile.colour;
    return { ...profile, colour: had !== undefined && !taken.includes(had) ? had : COLOURS.findIndex((_, i) => !taken.includes(i)) };
  }
  private member = (id: string, conn: string, profile: Profile): Member => ({ id, conn, profile, ready: false, online: true, crowns: 0 });

  private found(quick = false) {
    this.state = { code: this.code, epoch: 1, host: this.me, owner: this.me, phase: 'lobby', crew: [this.member(this.me, this.conn, this.profile)], settings: { difficulty: 2, rules: 'adventure', bots: 0 }, race: null, results: null, autoStart: null, quick };
    this.problem = null;
    this.changed();
  }
  private update(patch: Partial<RoomState>) { if (this.state) { this.state = { ...this.state, ...patch }; this.publish(); } }
  private publish() { this.sentBeat = performance.now(); this.link.send('room', this.state); this.changed(); }
  private changed() { this.version++; this.listeners.forEach((l) => l()); }

  private takeOver() {
    const st = this.state!;
    this.update({ epoch: st.epoch + 1, host: this.me, crew: st.crew.map((m) => (m.id === this.me ? { ...m, online: true, conn: this.conn } : m.id === st.host ? { ...m, online: this.isHere(m.id) } : m)) });
  }
  private handTo(id: string) { this.update({ epoch: this.state!.epoch + 1, host: id }); this.heardHost = performance.now(); }

  private isHere = (id: string) => id === this.me || [...this.here.values()].some((p) => p.id === id);

  private hostTick(now: number) {
    const st = this.state!;
    let crew = st.crew;
    for (const m of crew) {
      if (this.isHere(m.id)) this.lastSeen.set(m.id, now);
      const away = now - (this.lastSeen.get(m.id) ?? now);
      if (!this.lastSeen.has(m.id)) this.lastSeen.set(m.id, now);
      const online = away < TIMING.gone;
      if (online !== m.online) crew = crew.map((x) => (x.id === m.id ? { ...x, online } : x));
      // Keep a place on the raft for anyone who drops mid-race. The lobby is stricter.
      if (st.phase !== 'race' && away > TIMING.dropFromLobby) crew = crew.filter((x) => x.id !== m.id);
    }
    let autoStart = st.autoStart;
    if (st.quick && st.phase === 'lobby') {
      const people = crew.filter((m) => m.online);
      if (people.length < 2) { this.autoAt = 0; autoStart = null; }
      else {
        if (!this.autoAt) this.autoAt = now + 15_000;
        if (people.every((m) => m.ready)) this.autoAt = Math.min(this.autoAt, now + 1500);
        autoStart = Math.max(0, Math.ceil((this.autoAt - now) / 1000));
        if (now >= this.autoAt) { this.autoAt = 0; this.state = { ...st, crew }; this.start(); return; }
      }
    }
    if (crew !== st.crew || autoStart !== st.autoStart) this.update({ crew, autoStart });
    else if (now - this.sentBeat > TIMING.beat) this.publish();
  }

  // Everyone -----------------------------------------------------------------

  private hello(back = false) { this.sentHello = performance.now(); this.link.send('hello', { id: this.me, conn: this.conn, profile: this.profile, back }); }
  private goodbye() {
    if (this.isHost && this.state) {
      const crew = this.state.crew.filter((m) => m.id !== this.me);
      const next = crew.find((m) => m.online && this.isHere(m.id));
      if (next) { this.state = { ...this.state, epoch: this.state.epoch + 1, host: next.id, owner: next.id, crew: this.state.phase === 'race' ? this.state.crew.map((m) => (m.id === this.me ? { ...m, online: false } : m)) : crew }; this.link.send('room', this.state); }
    } else this.link.send('bye', { id: this.me });
  }

  private tick() {
    if (this.closed || this.problem === 'full' || this.problem === 'elsewhere') return;
    const now = performance.now();
    if (this.status !== 'online') {
      if (!this.state && now - this.started > 12_000 && this.problem !== 'offline') { this.problem = 'offline'; this.changed(); }
      return;
    }
    if (this.problem === 'offline') { this.problem = null; this.started = now; this.changed(); }
    if (this.isHost) return this.hostTick(now);
    if (!this.state) {
      if (now - this.sentHello > TIMING.hello) this.hello();
      const waited = now - Math.max(this.started, this.onlineSince);
      const alone = ![...this.here.values()].some((p) => p.id !== this.me);
      // I opened this room and refreshed while alone in it: open it again.
      if (alone && waited > 2200 && remembered(this.code)) { this.found(); this.publish(); return; }
      // Keep asking even after saying so, in case the host was only looking at another app.
      if (waited > TIMING.closedAfter && !this.problem) { this.problem = 'closed'; this.changed(); }
      return;
    }
    if (!this.mine && now - this.sentHello > TIMING.hello) this.hello();
    this.watchHost(now);
  }

  /** Has the host gone? If so, is it my turn? */
  private watchHost(now: number) {
    const st = this.state!;
    const silent = now - Math.max(this.heardHost, this.onlineSince);
    if (st.race && st.race.id !== this.raceSeen.id) this.raceSeen = { id: st.race.id, at: now };
    const racing = now - this.raceSeen.at < TIMING.start ? TIMING.silentStart : TIMING.silentRace;
    const limit = this.isHere(st.host) ? (st.phase === 'race' ? racing : TIMING.silentLobby) : TIMING.gone;
    if (silent < limit) return;
    const line = st.crew.filter((m) => m.id !== st.host && this.isHere(m.id));
    // If the first in line doesn't step up, the next one does.
    const turn = Math.floor((silent - limit) / TIMING.turn) % Math.max(1, line.length);
    if (line[turn]?.id === this.me) this.takeOver();
  }

  private checkPresence() { if (this.status === 'online' && this.isHost) this.hostTick(performance.now()); }

  private onVisibility = () => {
    const st = this.state;
    if (!st || this.closed) return;
    if (document.hidden) {
      // Browsers all but stop hidden tabs, so pass the helm before the race freezes for everyone.
      const next = st.crew.find((m) => m.id !== this.me && m.online && this.isHere(m.id));
      if (this.isHost && next) this.handTo(next.id);
    } else if (!this.isHost) this.hello(true);
    else this.publish();
  };
  private onHide = (e: PageTransitionEvent) => { if (!e.persisted && this.isHost) { const st = this.state!; const next = st.crew.find((m) => m.id !== this.me && m.online && this.isHere(m.id)); if (next) this.link.send('room', { ...st, epoch: st.epoch + 1, host: next.id }); } };

  private receive(type: string, d: any) {
    if (this.closed || !d || typeof d !== 'object') return;
    const now = performance.now();
    if (type === 'snap') { if (this.state && d.e === this.state.epoch && !this.isHost) { this.heardHost = now; this.onSnapshot?.(d); } return; }
    if (type === 'in') { if (this.isHost && typeof d.id === 'string') this.onInput?.(d); return; }
    if (type === 'room') return this.receiveRoom(d, now);
    if (type === 'no') { if (d.conn === this.conn) { this.problem = d.why === 'full' ? 'full' : 'elsewhere'; this.state = null; this.link.close(); this.changed(); } return; }
    if (!this.isHost) return;
    const st = this.state!;
    if (type === 'hello' && typeof d.id === 'string' && typeof d.conn === 'string') {
      const known = st.crew.find((m) => m.id === d.id);
      if (d.id === this.me) { if (d.conn !== this.conn) { this.link.send('no', { conn: d.conn, why: 'elsewhere' }); } return; }
      this.lastSeen.set(d.id, now);
      if (known) {
        // The same person in two places: the newest wins.
        if (known.conn !== d.conn && this.here.has(known.conn)) this.link.send('no', { conn: known.conn, why: 'elsewhere' });
        const crew = st.crew.map((m) => (m.id === d.id ? { ...m, conn: d.conn, online: true, profile: this.distinct(cleanProfile(d.profile), d.id) } : m));
        if (d.back && st.owner === d.id && st.phase !== 'race') { this.state = { ...st, crew }; this.handTo(d.id); }
        else this.update({ crew });
      } else if (st.crew.length >= MAX_PLAYERS) this.link.send('no', { conn: d.conn, why: 'full' });
      else this.update({ crew: [...st.crew, this.member(d.id.slice(0, 24), d.conn.slice(0, 24), this.distinct(cleanProfile(d.profile), d.id))] });
    } else if (type === 'edit') this.update({ crew: st.crew.map((m) => (m.id === d.id ? { ...m, profile: this.distinct(cleanProfile(d.profile), d.id), ready: Boolean(d.ready) } : m)) });
    else if (type === 'bye') this.update({ crew: st.phase === 'race' ? st.crew.map((m) => (m.id === d.id ? { ...m, online: false } : m)) : st.crew.filter((m) => m.id !== d.id) });
  }

  private receiveRoom(d: RoomState, now: number) {
    if (d.code !== this.code || !Number.isFinite(d.epoch) || !Array.isArray(d.crew) || d.crew.length > MAX_PLAYERS || !d.settings || !(d.settings.rules in RULES)) return;
    const st = this.state;
    if (st && (d.epoch < st.epoch || (d.epoch === st.epoch && d.host !== st.host && d.host > st.host))) { if (this.isHost) this.publish(); return; }
    this.heardHost = now;
    const next: RoomState = { ...d, crew: d.crew.map((m) => ({ ...m, profile: cleanProfile(m.profile) })), race: d.race && { ...d.race, seats: d.race.seats.slice(0, MAX_PLAYERS).map((s) => ({ id: s.id, profile: cleanProfile(s.profile) })) } };
    // Don't let an update that crossed with my own change undo it on screen.
    this.state = next;
    if (this.problem) this.problem = null;
    remember(this.code, next.owner === this.me);
    if (!next.crew.some((m) => m.id === this.me)) this.hello();
    if (next.host === this.me) { for (const m of next.crew) this.lastSeen.set(m.id, now); this.publish(); return; }
    this.changed();
  }
}
