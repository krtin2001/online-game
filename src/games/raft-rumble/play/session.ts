import { newBrain, think, type Brain } from '../sim/bots';
import { FART_COOLDOWN, STEP } from '../sim/config';
import { Course } from '../sim/course';
import { scoreRace, type Results } from '../sim/score';
import { deckAt, moveAboard, Sim } from '../sim/sim';
import type { Input, PlayerState, SimEvent, SimState } from '../sim/types';
import { between, copyState, pack, packEvents, unpack, unpackEvents } from '../net/codec';
import type { InputMessage, Race, Room, SnapMessage } from '../net/room';

const SET = Number(import.meta.env.VITE_RAFT_SNAPSHOT_HZ);
/** Updates per second. A full raft gets a few less, to stay inside Supabase's free message allowance. */
const rate = (people: number) => (SET ? Math.min(30, Math.max(5, SET)) : people > 3 ? 12 : 15);
/** Guests watch this far behind the host, so a late message rarely shows. Seconds. */
const DELAY = 0.13;
const now = () => performance.now() / 1000;

interface Remote { input: Input; q: number; at: number; heard: number }
interface Trail { t: number; ox: number; oz: number }

/**
 * One race on one device. On the host (and in solo) it runs the simulation; on
 * a guest it plays back what the host sends and predicts your own footwork. It
 * can change from guest to host mid-race.
 */
export class Session {
  view: SimState;
  course: Course;
  /** Things that just happened, for sound and splashes. The scene empties it. */
  events: SimEvent[] = [];
  readonly me: number;
  /** What the local player is pressing. */
  readonly input: Input = { mx: 0, mz: 0, jump: 0, fart: 0 };
  paused = false;
  results: Results | null = null;
  /** Smoothed gap between messages, for the connection light. Seconds. */
  lag = 0;
  private sim: Sim | null = null;
  private prev: SimState;
  private acc = 0;
  private brains: Brain[];
  private remote = new Map<string, Remote>();
  private snapAt = 0;
  private outbox: SimEvent[] = [];
  // Guest side
  private buffer: SimState[] = [];
  private due: { t: number; e: SimEvent }[] = [];
  private offset: number | null = null;
  private heard = 0;
  private mine: PlayerState | null = null;
  private trail: Trail[] = [];
  private sent: { q: number; t: number }[] = [];
  private q = 0;
  private lastSent = { x: 9, z: 9, j: 0, f: 0, at: 0 };
  private jumpSeen = 0; private jumpFor = 0; private fartSeen = 0; private coolUntil = 0;

  constructor(readonly race: Race, private room: Room | null, private onDone: (r: Results) => void, me?: number) {
    this.me = me ?? race.seats.findIndex((s) => s.id === room?.me);
    this.brains = race.seats.map((_, i) => newBrain(i));
    const sim = new Sim(race, race.seats.length);
    this.view = copyState(sim.state);
    this.prev = this.view;
    this.course = sim.course;
    if (!room || room.isHost) this.lead(sim);
  }

  /** Start listening to the room. Undone by `dispose`. */
  attach() { if (this.room) { this.room.onInput = (m) => this.takeInput(m); this.room.onSnapshot = (m) => this.takeSnapshot(m); } }

  get hosting() { return Boolean(this.sim); }
  dispose() { if (this.room) { this.room.onInput = null; this.room.onSnapshot = null; } }

  /** Which seats belong to people who are here. */
  private present = (i: number) => {
    const id = this.race.seats[i].id;
    if (!this.room) return i === this.me;
    return id !== null && (id === this.room.me || Boolean(this.room.state?.crew.find((m) => m.id === id)?.online));
  };

  private lead(sim: Sim) {
    this.sim = sim;
    sim.weight = this.race.seats.map((s, i) => (s.id !== null || i === this.me ? 1 : 0.45));
    this.prev = copyState(sim.state);
  }

  frame(dt: number) {
    if (this.paused) return;
    // The helm can pass to this device at any time.
    if (this.room && !this.results) {
      if (this.room.isHost && !this.sim) this.lead(new Sim(this.race, this.race.seats.length, copyState(this.buffer[this.buffer.length - 1] ?? this.view)));
      else if (!this.room.isHost && this.sim) { this.sim = null; this.buffer = []; this.offset = null; this.due = []; this.mine = null; this.trail = []; }
    }
    if (this.sim) this.hostFrame(this.sim, dt); else this.guestFrame(dt);
  }

  // Host -----------------------------------------------------------------------

  private hostFrame(sim: Sim, dt: number) {
    this.acc += Math.min(dt, 0.25);
    const t = now();
    while (this.acc >= STEP) {
      this.acc -= STEP;
      this.prev = copyState(sim.state);
      sim.step(this.race.seats.map((s, i) => {
        if (i === this.me) return this.input;
        if (s.id !== null && this.present(i)) { const r = this.remote.get(s.id); if (r && t - r.heard < 3) return r.input; if (!r && sim.state.t < 4) return { mx: 0, mz: 0, jump: 0, fart: 0 }; }
        return think(sim, i, this.brains[i], s.id !== null ? 'pilot' : 'mate', STEP);
      }));
      this.events.push(...sim.events);
      this.outbox.push(...sim.events);
      sim.events = [];
    }
    this.view = between(this.prev, sim.state, this.acc / STEP);
    if (this.room && t - this.snapAt >= 1 / rate(this.room.humansOnline) - 0.004) {
      this.snapAt = t;
      if (this.race.seats.some((s, i) => i !== this.me && s.id !== null && this.present(i)) || this.room.humansOnline > 1) {
        const acks = this.race.seats.map((s): [number, number] => { const r = s.id ? this.remote.get(s.id) : undefined; return r ? [r.q, Math.round((t - r.at) * 1000)] : [-1, 0]; });
        this.room.sendSnapshot({ r: this.race.id, e: this.room.state!.epoch, s: pack(sim.state), v: packEvents(this.outbox), a: acks });
      }
      this.outbox = [];
    }
    if (sim.over && !this.results) this.end(scoreRace(this.race, sim.state, sim.course));
  }

  private end(r: Results) { this.results = r; if (this.room) this.room.finish(this.race.id, r); this.onDone(r); }

  private takeInput(m: InputMessage) {
    if (![m.q, m.x, m.z, m.j, m.f].every(Number.isFinite)) return;
    const old = this.remote.get(m.id);
    if (old && m.q < old.q && old.q - m.q < 1000) return;
    const l = Math.max(1, Math.hypot(m.x, m.z));
    this.remote.set(m.id, { input: { mx: m.x / l, mz: m.z / l, jump: m.j, fart: m.f }, q: m.q, at: old?.q === m.q ? old.at : now(), heard: now() });
  }

  // Guest ----------------------------------------------------------------------

  private takeSnapshot(m: SnapMessage) {
    if (m.r !== this.race.id || this.sim) return;
    const s = unpack(m.s, this.race.seats.length);
    if (!s) return;
    const t = now();
    if (this.heard) this.lag += (t - this.heard - this.lag) * 0.1;
    this.heard = t;
    const last = this.buffer[this.buffer.length - 1];
    if (last && s.t <= last.t) { if (last.t - s.t < 1) return; this.buffer = []; }
    this.buffer.push(s);
    if (this.buffer.length > 40) this.buffer.shift();
    this.course.ensure(s.raft.s + 260);
    // Track the host's clock: trust early arrivals, since lateness is only ever the network.
    const o = s.t - t;
    this.offset = this.offset === null || Math.abs(o - this.offset) > 0.6 ? o : this.offset + (o - this.offset) * (o > this.offset ? 0.2 : 0.02);
    for (const e of unpackEvents(m.v)) this.due.push({ t: s.t, e });
    if (this.me >= 0) this.reconcile(s, Array.isArray(m.a) ? m.a[this.me] : undefined);
  }

  /** Compare where the host says I was with where I thought I was, and lean towards the host. */
  private reconcile(s: SimState, ack: [number, number] | undefined) {
    const p = s.players[this.me];
    this.coolUntil = Math.max(this.coolUntil - 0.02, now() + p.cool - 0.25);
    const mine = this.mine;
    if (!mine) return;
    if (p.mode !== 'aboard' || p.stun > 0) { this.mine = null; this.trail = []; return; }
    const ox = p.x - s.raft.x, oz = p.z - s.raft.z;
    const sent = ack && this.sent.find((x) => x.q === ack[0]);
    if (!sent) return;
    const when = sent.t + ack![1] / 1000;
    const then = this.trail.findLast((x) => x.t <= when);
    if (!then) return;
    const ex = ox - then.ox, ez = oz - then.oz, off = Math.hypot(ex, ez);
    const k = off > 1.6 ? 1 : off < 0.06 ? 0 : 0.22;
    mine.x += ex * k; mine.z += ez * k;
    for (const x of this.trail) { x.ox += ex * k; x.oz += ez * k; }
  }

  private guestFrame(dt: number) {
    const t = now();
    this.sendInput(t);
    const buf = this.buffer;
    if (!buf.length || this.offset === null) return;
    const at = t + this.offset - DELAY;
    const last = buf[buf.length - 1];
    let shown: SimState;
    if (at >= last.t) {
      // Nothing newer yet: carry on in a straight line, briefly.
      const ahead = Math.min(0.25, at - last.t), r = last.raft;
      shown = copyState(last);
      shown.t += ahead; shown.raft.x += r.vx * ahead; shown.raft.z += r.vz * ahead;
      shown.players.forEach((p) => { const aboard = p.mode === 'aboard' || p.mode === 'climb' || p.mode === 'bubble'; p.x += (aboard ? r.vx + (p.mode === 'aboard' ? p.vx : 0) : p.vx) * ahead; p.z += (aboard ? r.vz + (p.mode === 'aboard' ? p.vz : 0) : p.vz) * ahead; });
    } else {
      let i = buf.length - 2;
      while (i > 0 && buf[i].t > at) i--;
      const a = buf[Math.max(0, i)], b = buf[Math.max(0, i) + 1] ?? a;
      shown = b.t > a.t ? between(a, b, Math.min(1, Math.max(0, (at - a.t) / (b.t - a.t)))) : b;
      if (i > 2) buf.splice(0, i - 1);
    }
    while (this.due.length && this.due[0].t <= at) {
      const { e } = this.due.shift()!;
      // I've already heard my own jump and fart.
      if (!(e.p === this.me && this.mine && (e.k === 'jump' || e.k === 'fart'))) this.events.push(e);
    }
    if (this.me >= 0) this.predict(shown, last.players[this.me], Math.min(dt, 0.1), t);
    this.view = shown;
  }

  private predict(shown: SimState, truth: PlayerState, dt: number, t: number) {
    const r = shown.raft, there = shown.players[this.me];
    const jump = this.input.jump !== this.jumpSeen; this.jumpSeen = this.input.jump;
    const fart = this.input.fart !== this.fartSeen; this.fartSeen = this.input.fart;
    if (truth.mode !== 'aboard' || there.mode !== 'aboard' || truth.stun > 0 || there.stun > 0) { this.mine = null; this.trail = []; return; }
    // `mine` is kept as an offset from the raft, so the raft can move under it.
    const m = (this.mine ??= { ...there, x: there.x - r.x, y: there.y, z: there.z - r.z });
    if (jump) this.jumpFor = 0.28;
    this.jumpFor = Math.max(0, this.jumpFor - dt);
    const p: PlayerState = { ...m, x: r.x + m.x, z: r.z + m.z, stun: 0 };
    if (p.vy <= 0.01) p.y = deckAt(r, m.x, m.z);
    let left = dt;
    while (left > 1e-4) {
      const step = Math.min(STEP, left); left -= step;
      const o = moveAboard(p, r, this.input, this.jumpFor > 0, step);
      if (o.jumped) { this.jumpFor = 0; this.events.push({ k: 'jump', x: p.x, y: p.y, z: p.z, n: 1, p: this.me }); }
      // Only the host decides who's overboard.
      if (o.over) { this.mine = null; return; }
    }
    if (fart && t > this.coolUntil && shown.phase !== 'count') { this.coolUntil = t + FART_COOLDOWN; p.vy = Math.max(p.vy, 2.4); this.events.push({ k: 'fart', x: p.x - Math.sin(p.face) * 0.5, y: p.y + 0.35, z: p.z + Math.cos(p.face) * 0.5, n: p.face, p: this.me }); }
    this.mine = { ...p, x: p.x - r.x, z: p.z - r.z };
    this.trail.push({ t, ox: this.mine.x, oz: this.mine.z });
    while (this.trail.length && this.trail[0].t < t - 2) this.trail.shift();
    shown.players[this.me] = { ...there, x: p.x, y: p.y, z: p.z, vx: p.vx, vy: p.vy, vz: p.vz, face: p.face, cool: Math.max(0, this.coolUntil - t) };
  }

  private sendInput(t: number) {
    if (!this.room || this.me < 0) return;
    // Sixteen directions and three speeds are plenty, and mean far fewer messages.
    const l = Math.hypot(this.input.mx, this.input.mz), a = Math.round(Math.atan2(this.input.mz, this.input.mx) / (Math.PI / 8)) * (Math.PI / 8), m = l < 0.15 ? 0 : l < 0.6 ? 0.5 : 1;
    const x = Math.round(Math.cos(a) * m * 100) / 100, z = Math.round(Math.sin(a) * m * 100) / 100;
    const s = this.lastSent;
    const pressed = this.input.jump !== s.j || this.input.fart !== s.f;
    const turned = x !== s.x || z !== s.z;
    // Every message counts once per person who hears it, so bigger crews send a little less often.
    const gap = 0.05 + this.room.humansOnline * 0.03;
    if (!(pressed || (turned && t - s.at > gap) || t - s.at > 0.6)) return;
    this.lastSent = { x, z, j: this.input.jump, f: this.input.fart, at: t };
    this.q++;
    this.sent.push({ q: this.q, t });
    if (this.sent.length > 60) this.sent.shift();
    this.room.sendInput({ q: this.q, x, z, j: this.input.jump, f: this.input.fart });
  }
}
