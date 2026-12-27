import { Rng } from '@/engines/rng';
import { PLAYER_R, RAFT_R } from './config';

/** Spacing of the river's centreline samples. */
export const DS = 2;
/** The river starts a little upstream, so there's something behind you at the start. */
const S0 = -40;

export type ObstacleKind = 'rock' | 'spikes' | 'log' | 'gate' | 'bridge' | 'platform' | 'spinner' | 'sweeper' | 'whirlpool';
export type PieceKind = 'calm' | 'slalom' | 'narrows' | 'spikes' | 'logs' | 'gate' | 'bridge' | 'bumpers' | 'spinner' | 'sweeper' | 'whirlpool' | 'rapids' | 'waterfall' | 'bend';

export interface Sample { x: number; z: number; /** heading; 0 runs towards -z */ h: number; /** half width */ hw: number; /** water height */ y: number; /** current, m/s */ flow: number; /** 0–1 */ rough: number }
export interface Obstacle {
  id: number; kind: ObstacleKind; piece: number;
  s: number; lat: number; x: number; z: number; y: number; h: number;
  /** Radius, or thickness for bars. */ r: number;
  len: number; amp: number; w: number; phase: number;
  /** Which bank it grows from: -1 left, 1 right, 0 neither. */ side: number;
}
export interface Piece { kind: PieceKind; from: number; to: number; /** Something here can be bumped into. */ hazard: boolean }
export interface Drop { s: number; height: number }

/** Something solid at one moment: a circle, or a bar with rounded ends. */
export interface Shape {
  ax: number; az: number; bx: number; bz: number; r: number;
  /** Surface motion: straight-line, plus spin about (cx, cz). */
  vx: number; vz: number; w: number; cx: number; cz: number;
  bounce: number; damage: number;
  /** Sweeps over the deck and hits people instead of the raft. */
  deck: boolean; from: Obstacle;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const forward = (h: number) => [Math.sin(h), -Math.cos(h)] as const;
export const rightOf = (h: number) => [Math.cos(h), Math.sin(h)] as const;

const MENU: { kind: PieceKind; min: number; weight: number }[] = [
  { kind: 'slalom', min: 1, weight: 3 }, { kind: 'logs', min: 1, weight: 2 }, { kind: 'sweeper', min: 1, weight: 2 }, { kind: 'rapids', min: 1, weight: 2 },
  { kind: 'waterfall', min: 1, weight: 1.6 }, { kind: 'bumpers', min: 1, weight: 1.5 }, { kind: 'bend', min: 1, weight: 1.2 }, { kind: 'bridge', min: 2, weight: 2 },
  { kind: 'narrows', min: 2, weight: 1.5 }, { kind: 'spikes', min: 2, weight: 2.2 }, { kind: 'whirlpool', min: 3, weight: 2 }, { kind: 'gate', min: 3, weight: 2 }, { kind: 'spinner', min: 4, weight: 2.2 },
];

export const courseLength = (difficulty: number) => 300 + difficulty * 42;

/**
 * A river grown from a seed. Every device builds the identical river from the
 * same seed, so only the seed ever crosses the network. Obstacle motion is a
 * pure function of race time for the same reason.
 */
export class Course {
  readonly samples: Sample[] = [];
  readonly obstacles: Obstacle[] = [];
  readonly pieces: Piece[] = [];
  readonly drops: Drop[] = [];
  readonly checkpoints: number[] = [0];
  /** The line the solver found through each section: lateral offset per sample. */
  readonly lane: number[] = [];
  readonly finish: number;
  private rng: Rng;
  private end = 0;
  private recent: PieceKind[] = [];
  private lastCheckpoint = 0;

  constructor(readonly seed: string, readonly difficulty: number, readonly endless = false) {
    this.rng = new Rng(`raft-${seed}-${difficulty}-${endless ? 'endless' : 'finish'}`);
    this.finish = endless ? Infinity : courseLength(difficulty);
    this.samples.push({ x: 0, z: -S0, h: 0, hw: 9, y: 0, flow: this.baseFlow(difficulty), rough: 0 });
    this.lane.push(0);
    this.end = S0;
    this.calm(-S0 + 26);
    this.ensure(endless ? 260 : this.finish + 90);
  }

  private baseFlow = (d: number) => 6 + d * 0.24;
  private get d() { return this.endless ? clamp(1 + this.end / 130, 1, 10) : this.difficulty; }

  /** Grow the river until it reaches at least `s`. */
  ensure(s: number) {
    while (this.end < s) {
      if (!this.endless && this.end >= this.finish - 24) { this.lay(this.finish + 130 - this.end, { hw: 11, flow: 0.8 }); this.pieces.push({ kind: 'calm', from: this.finish, to: this.end, hazard: false }); continue; }
      if (this.end - this.lastCheckpoint > 105) {
        const at = this.end + 8;
        this.calm(24);
        this.checkpoints.push(at);
        this.lastCheckpoint = at;
      } else {
        this.addPiece();
        this.calm(lerp(20, 12, (this.d - 1) / 9));
      }
    }
  }

  private calm(len: number) {
    const from = this.end;
    this.lay(len, { hw: 9 });
    this.pieces.push({ kind: 'calm', from, to: this.end, hazard: false });
  }

  /** Append `len` metres of water. */
  private lay(len: number, o: { hw: number | ((u: number) => number); turn?: number; flow?: number; rough?: number; slope?: number; drop?: { u: number; height: number } }) {
    const n = Math.max(1, Math.round(len / DS));
    const base = this.baseFlow(this.d);
    const dropAt = o.drop ? Math.round(n * o.drop.u) : -9;
    for (let i = 1; i <= n; i++) {
      const p = this.samples[this.samples.length - 1];
      const u = i / n;
      // Ease in and out of turns so the bank never kinks.
      const h = clamp(p.h + ((o.turn ?? 0) / n) * (1 - Math.cos(u * Math.PI * 2)), -1, 1);
      const mid = (p.h + h) / 2;
      const want = typeof o.hw === 'function' ? o.hw(u) : o.hw;
      const falling = i === dropAt || i === dropAt + 1;
      this.samples.push({
        x: p.x + Math.sin(mid) * DS, z: p.z - Math.cos(mid) * DS, h,
        hw: p.hw + clamp(want - p.hw, -1.1, 1.1),
        y: p.y - (o.slope ?? 0.012) * DS - (falling ? o.drop!.height / 2 : 0),
        flow: p.flow + clamp(base * (o.flow ?? 1) * (falling ? 1.5 : 1) - p.flow, -0.9, 0.9),
        rough: p.rough + clamp((o.rough ?? 0) - p.rough, -0.25, 0.25),
      });
      this.lane.push(0);
      if (i === dropAt) this.drops.push({ s: this.end + (i - 1) * DS, height: o.drop!.height });
    }
    this.end += n * DS;
  }

  private place(piece: number, kind: ObstacleKind, s: number, lat: number, o: Partial<Obstacle> = {}) {
    const c = this.at(s);
    const [rx, rz] = rightOf(c.h);
    this.obstacles.push({ id: 0, kind, piece, s, lat, x: c.x + rx * lat, z: c.z + rz * lat, y: c.y, h: c.h, r: 1, len: 0, amp: 0, w: 0, phase: 0, side: 0, ...o });
  }

  private addPiece() {
    const rng = this.rng;
    const d = this.d;
    const t = (d - 1) / 9;
    const options = MENU.filter((m) => m.min <= d && !this.recent.includes(m.kind));
    const kind = rng.weighted(options, (m) => m.weight).kind;
    this.recent = [kind, ...this.recent].slice(0, 3);
    /** The least open water ever left for the raft. */
    const gap = RAFT_R * 2 + lerp(3.4, 1.7, t);
    const index = this.pieces.length;
    const from = this.end;
    const firstObstacle = this.obstacles.length;

    // Twists that turn one kind of section into another: a bend here, fast water there.
    const h = this.samples[this.samples.length - 1].h;
    const away = h > 0.35 ? -1 : h < -0.35 ? 1 : rng.chance(0.5) ? 1 : -1;
    const turn = away * (rng.chance(0.25 + t * 0.5) ? lerp(0.3, 0.75, rng.float()) : 0.12);
    const quick = kind !== 'waterfall' && kind !== 'bend' && rng.chance(t * 0.45) ? { flow: 1.22, rough: 0.6 } : ({} as { flow?: number; rough?: number });

    const build: Record<Exclude<PieceKind, 'calm'>, () => (() => void)> = {
      slalom: () => {
        const rows = rng.int(3, 3 + Math.round(t * 2));
        // Faster water needs more room to change direction in.
        const apart = lerp(11, 16, t) * (quick.flow ?? 1);
        this.lay(rows * apart + 6, { hw: 9.5, turn, ...quick });
        return () => {
          let lane = rng.pick([-3, 0, 3]);
          for (let i = 0; i < rows; i++) {
            const s = from + 8 + i * apart;
            const hw = this.at(s).hw;
            lane = clamp(lane + rng.pick([-1, 1]) * lerp(2.4, 3.8, t), -hw + gap / 2, hw - gap / 2);
            for (const side of [-1, 1]) {
              if (!rng.chance(lerp(0.65, 1, t))) continue;
              // Rocks step outwards from the edge of the gap to the bank.
              let edge = lane + side * (gap / 2);
              for (let k = 0; k < (d > 3 ? 2 : 1); k++) {
                const r = rng.pick([1, 1.35, 1.8]);
                const lat = edge + side * r;
                if (Math.abs(lat) > hw + 0.6) break;
                this.place(index, 'rock', s + rng.float() * 2 - 1, lat, { r, phase: rng.float() * 6 });
                edge = lat + side * (r + 0.6);
              }
            }
          }
        };
      },
      narrows: () => {
        const squeeze = gap / 2 + 0.3;
        this.lay(38, { hw: (u) => (u > 0.2 && u < 0.75 ? squeeze : 9), turn: turn * 0.7, flow: 1.12, rough: 0.3 });
        return () => { if (d > 4) this.place(index, 'rock', from + 5, rng.pick([-1, 1]) * 5.5, { r: 1.2, phase: 1 }); };
      },
      spikes: () => {
        const rows = rng.int(2, 2 + Math.round(t * 1.4));
        this.lay(rows * 14 + 8, { hw: 9, turn, ...quick });
        return () => {
          let side = rng.pick([-1, 1]);
          for (let i = 0; i < rows; i++) {
            const s = from + 10 + i * 14;
            const hw = this.at(s).hw;
            const len = Math.min(2 * hw - gap, lerp(6.5, 11, t) * (0.85 + rng.float() * 0.3));
            this.place(index, 'spikes', s, side * (hw - len / 2), { len, r: 0.55, side });
            side = -side;
          }
        };
      },
      logs: () => {
        const n = rng.int(2, 3 + Math.round(t * 2));
        this.lay(n * 10 + 10, { hw: 9.5, turn, ...quick });
        return () => { for (let i = 0; i < n; i++) this.place(index, 'log', from + 9 + i * 10, rng.pick([-3, 0, 3]), { len: lerp(3.6, 5.2, rng.float()), r: 0.6, amp: lerp(1.5, 3.4, t) * (0.7 + rng.float() * 0.5), w: lerp(0.6, 1.1, t), phase: rng.float() * 6.3 }); };
      },
      gate: () => {
        const n = d > 6 ? 2 : 1;
        this.lay(20 + n * 18, { hw: 8.5, turn: turn * 0.5 });
        return () => { for (let i = 0; i < n; i++) this.place(index, 'gate', from + 16 + i * 18, rng.pick([-1.5, 0, 1.5]), { len: gap + 1.8, amp: lerp(3.2, 1.6, t), r: 0.5, w: lerp(1.0, 1.55, t), phase: rng.float() * 6.3 }); };
      },
      bridge: () => {
        const twin = rng.chance(0.5);
        // Two arches with a pillar between them, or one arch in a pinched channel.
        this.lay(32, { hw: (u) => (u > 0.15 && u < 0.85 ? (twin ? gap + 1.1 : gap / 2 + 1.9) : 9), turn: turn * 0.4, ...quick });
        return () => {
          const s = from + 17;
          const hw = this.at(s).hw;
          for (const lat of twin ? [0] : [-1, 1].map((k) => k * Math.max(gap / 2 + 0.75, hw - 0.6))) this.place(index, 'bridge', s, lat, { r: 0.75, len: 3, amp: hw });
        };
      },
      bumpers: () => {
        const n = rng.int(3, 4 + Math.round(t));
        this.lay(n * 9 + 10, { hw: 10, turn, ...quick });
        return () => { for (let i = 0; i < n; i++) this.place(index, 'platform', from + 9 + i * 9, rng.pick([-4, 0, 4]) + rng.float() - 0.5, { r: 1.5, amp: lerp(0.8, 2.6, t), w: lerp(0.7, 1.2, t), phase: rng.float() * 6.3 }); };
      },
      spinner: () => {
        const n = d > 6 ? 2 : 1;
        this.lay(n * 16 + 16, { hw: 10, turn: turn * 0.5 });
        return () => {
          let side = rng.pick([-1, 1]);
          for (let i = 0; i < n; i++) { this.place(index, 'spinner', from + 14 + i * 16, side * 6.4, { len: 3.3, r: 0.5, w: side * lerp(1.1, 1.9, t), phase: rng.float() * 6.3 }); side = -side; }
        };
      },
      sweeper: () => {
        const arms = d > 5 ? 2 : 1;
        this.lay(34, { hw: gap + 0.9, turn: turn * 0.3 });
        return () => this.place(index, 'sweeper', from + 18, 0, { r: 0.8, len: gap + 1.2, amp: arms, w: rng.pick([-1, 1]) * lerp(1.0, 1.6, t), phase: rng.float() * 6.3 });
      },
      whirlpool: () => {
        this.lay(38, { hw: 10, turn: turn * 0.5 });
        return () => {
          const side = rng.pick([-1, 1]);
          this.place(index, 'whirlpool', from + 18, side * 4, { r: lerp(5, 6.2, t), w: side * lerp(0.75, 1.1, t) });
          if (d > 5) this.place(index, 'rock', from + 34, -side * 6, { r: 1.5, phase: 2 });
        };
      },
      rapids: () => {
        this.lay(48, { hw: 8.5, turn, flow: 1.5, rough: 1, slope: 0.055 });
        return () => { for (let i = 0; i < Math.round(1 + t * 3); i++) this.place(index, 'rock', from + 14 + i * 9, (i % 2 ? 1 : -1) * rng.pick([5, 6]), { r: rng.pick([1, 1.4]), phase: rng.float() * 6 }); };
      },
      waterfall: () => {
        this.lay(40, { hw: (u) => (u < 0.5 ? 7 : 10.5), flow: 1.1, drop: { u: 0.45, height: lerp(2.2, 4, t) * (0.85 + rng.float() * 0.3) } });
        return () => { if (d > 3) this.place(index, 'platform', from + 34, rng.pick([-4, 4]), { r: 1.5, amp: 1.2, w: 0.8, phase: 1 }); };
      },
      bend: () => {
        // Swing towards the middle when already well off course.
        this.lay(rng.pick([24, 34]), { hw: 8.5, turn: away * lerp(0.75, 1.05, rng.float()), flow: 1.1, rough: 0.3 });
        return () => { if (d > 2) this.place(index, 'rock', from + 14, away * 6, { r: 1.5, phase: 3 }); };
      },
    };

    const populate = build[kind as Exclude<PieceKind, 'calm'>]();
    // Fill the section, prove there's a way through, and refill it if there isn't.
    let lane: number[] | null = null;
    for (let tries = 0; tries < 8 && !lane; tries++) {
      this.obstacles.length = firstObstacle;
      populate();
      lane = this.solve(from, this.end, firstObstacle);
    }
    if (!lane) { this.obstacles.length = firstObstacle; lane = this.solve(from, this.end, firstObstacle); }
    const first = this.index(from);
    lane?.forEach((lat, i) => { this.lane[first + i] = lat; });
    for (let i = firstObstacle; i < this.obstacles.length; i++) this.obstacles[i].id = i;
    this.pieces.push({ kind, from, to: this.end, hazard: this.obstacles.length > firstObstacle || kind === 'narrows' });
  }

  private index = (s: number) => Math.round((s - S0) / DS);

  /**
   * Finds a line down a section that keeps the whole raft clear of everything
   * that stays put, without asking it to swerve faster than leaning allows.
   * Returns a lateral offset per sample, or null when there's no such line.
   */
  solve(from: number, to: number, firstObstacle = 0): number[] | null {
    const cell = 0.5, half = 24, width = half * 2 + 1;
    const rows: { s: number; prev: Int16Array; cost: Float64Array }[] = [];
    const solid = this.obstacles.slice(firstObstacle).filter((o) => o.kind !== 'whirlpool' && o.kind !== 'log' && o.kind !== 'platform' && o.s > from - 10 && o.s < to + 10);
    const swerve = Math.round((DS * 0.62) / cell);
    for (let s = from; s <= to; s += DS) {
      const c = this.at(s);
      const [rx, rz] = rightOf(c.h);
      const prev = new Int16Array(width).fill(-1);
      const cost = new Float64Array(width).fill(Infinity);
      const last = rows[rows.length - 1];
      const near = solid.filter((o) => Math.abs(o.s - s) < 11);
      for (let k = 0; k < width; k++) {
        const lat = (k - half) * cell;
        if (Math.abs(lat) > c.hw - RAFT_R - 0.15) continue;
        const x = c.x + rx * lat, z = c.z + rz * lat;
        if (near.some((o) => this.blocked(o, x, z))) continue;
        const here = Math.abs(lat) * 0.02;
        if (!last) { cost[k] = here; continue; }
        for (let j = Math.max(0, k - swerve); j <= Math.min(width - 1, k + swerve); j++) {
          const v = last.cost[j] + here + Math.abs(j - k) * 0.1;
          if (v < cost[k]) { cost[k] = v; prev[k] = j; }
        }
      }
      rows.push({ s, prev, cost });
    }
    const end = rows[rows.length - 1];
    let k = end.cost.indexOf(Math.min(...end.cost));
    if (!Number.isFinite(end.cost[k])) return null;
    const out: number[] = [];
    for (let i = rows.length - 1; i >= 0; i--) { out.push((k - half) * cell); k = rows[i].prev[k]; }
    return out.reverse();
  }

  private blocked(o: Obstacle, x: number, z: number) {
    const room = RAFT_R + 0.25;
    // A spinner is only fair if you can stay out of its reach altogether.
    if (o.kind === 'spinner') return Math.hypot(x - o.x, z - o.z) < o.len + o.r + room;
    return shapesOf(o, 0, true).some((h) => !h.deck && distanceTo(h, x, z).d < room);
  }

  /** The river at a distance along it. */
  at(s: number, out: Sample = {} as Sample): Sample {
    const f = clamp((s - S0) / DS, 0, this.samples.length - 1.001);
    const i = Math.floor(f), u = f - i;
    const a = this.samples[i], b = this.samples[Math.min(i + 1, this.samples.length - 1)];
    out.x = lerp(a.x, b.x, u); out.z = lerp(a.z, b.z, u); out.h = lerp(a.h, b.h, u); out.hw = lerp(a.hw, b.hw, u);
    out.y = lerp(a.y, b.y, u); out.flow = lerp(a.flow, b.flow, u); out.rough = lerp(a.rough, b.rough, u);
    return out;
  }

  laneAt(s: number) {
    const f = clamp((s - S0) / DS, 0, this.lane.length - 1.001), i = Math.floor(f);
    return lerp(this.lane[i], this.lane[Math.min(i + 1, this.lane.length - 1)], f - i);
  }

  /** Where a point is in river terms. `guess` should be near the answer. */
  project(x: number, z: number, guess: number): { s: number; lat: number } {
    let s = guess;
    const c = {} as Sample;
    for (let i = 0; i < 4; i++) {
      this.at(s, c);
      const [fx, fz] = forward(c.h);
      const along = (x - c.x) * fx + (z - c.z) * fz;
      s += clamp(along, -8, 8) * 0.95;
      if (Math.abs(along) < 0.01) break;
    }
    this.at(s, c);
    const [rx, rz] = rightOf(c.h);
    return { s, lat: (x - c.x) * rx + (z - c.z) * rz };
  }

  /** Obstacles between two distances. They're in order, so this stays cheap on long rivers. */
  between(a: number, b: number): Obstacle[] {
    const list = this.obstacles;
    let lo = 0, hi = list.length;
    // Within a section obstacles may be a metre or two out of order, hence the slack.
    while (lo < hi) { const m = (lo + hi) >> 1; if (list[m].s < a - 3) lo = m + 1; else hi = m; }
    const out: Obstacle[] = [];
    for (let i = lo; i < list.length && list[i].s < b + 3; i++) if (list[i].s >= a && list[i].s <= b) out.push(list[i]);
    return out;
  }
}

/** How open a gate is at a moment: the width of the gap. */
export const gateGap = (o: Obstacle, t: number) => o.amp + (o.len - o.amp) * clamp(0.62 + 0.75 * Math.sin(o.w * t + o.phase), 0, 1);

/** Exactly what an obstacle occupies at race time `t`. `open` shows gates at their widest. */
export function shapesOf(o: Obstacle, t: number, open = false): Shape[] {
  const [rx, rz] = rightOf(o.h);
  const [fx, fz] = forward(o.h);
  const base = { r: o.r, vx: 0, vz: 0, w: 0, cx: o.x, cz: o.z, bounce: 0.4, damage: 0, deck: false, from: o };
  const across = (from: number, to: number, x = o.x, z = o.z) => ({ ax: x + rx * from, az: z + rz * from, bx: x + rx * to, bz: z + rz * to });
  switch (o.kind) {
    case 'rock': return [{ ...base, ...across(0, 0), damage: 1 }];
    case 'spikes': return [{ ...base, ...across(-o.len / 2, o.len / 2), damage: 3, bounce: 0.55 }];
    case 'platform':
    case 'log': {
      const off = o.amp * Math.sin(o.w * t + o.phase), v = o.amp * o.w * Math.cos(o.w * t + o.phase);
      const x = o.x + rx * off, z = o.z + rz * off, half = o.kind === 'log' ? o.len / 2 : 0;
      return [{ ...base, ...across(-half, half, x, z), vx: rx * v, vz: rz * v, cx: x, cz: z, damage: o.kind === 'log' ? 0.5 : 0, bounce: o.kind === 'log' ? 0.35 : 0.95 }];
    }
    case 'gate': {
      const g = (open ? o.len : gateGap(o, t)) / 2;
      const v = open ? 0 : (gateGap(o, t + 0.02) - gateGap(o, t - 0.02)) / 0.08;
      return [-1, 1].map((side) => ({ ...base, ...across(side * (g + o.r), side * 16), vx: rx * v * side, vz: rz * v * side, damage: 0.5 }));
    }
    case 'bridge': return [{ ...base, ax: o.x - (fx * o.len) / 2, az: o.z - (fz * o.len) / 2, bx: o.x + (fx * o.len) / 2, bz: o.z + (fz * o.len) / 2, damage: 0.7 }];
    case 'spinner':
    case 'sweeper': {
      const a = o.w * t + o.phase;
      const cos = Math.cos(a) * o.len, sin = Math.sin(a) * o.len;
      if (o.kind === 'spinner') return [
        { ...base, ax: o.x - cos, az: o.z - sin, bx: o.x + cos, bz: o.z + sin, w: o.w, bounce: 0.6, damage: 0.4 },
        { ...base, ax: o.x + sin, az: o.z - cos, bx: o.x - sin, bz: o.z + cos, w: o.w, bounce: 0.6, damage: 0.4 },
      ];
      const post: Shape = { ...base, ...across(0, 0), damage: 0.5 };
      const arm = (k: number): Shape => ({ ...base, ax: o.x, az: o.z, bx: o.x + cos * k, bz: o.z + sin * k, r: 0.3, w: o.w, deck: true });
      return o.amp > 1 ? [post, arm(1), arm(-1)] : [post, arm(1)];
    }
    default: return [];
  }
}

/** Distance from a point to a shape's surface, with the outward direction and contact point. */
export function distanceTo(h: Shape, x: number, z: number) {
  const ex = h.bx - h.ax, ez = h.bz - h.az;
  const l2 = ex * ex + ez * ez;
  const u = l2 ? clamp(((x - h.ax) * ex + (z - h.az) * ez) / l2, 0, 1) : 0;
  const px = h.ax + ex * u, pz = h.az + ez * u;
  let nx = x - px, nz = z - pz;
  const l = Math.hypot(nx, nz) || 1e-6;
  nx /= l; nz /= l;
  return { d: l - h.r, nx, nz, px: px + nx * h.r, pz: pz + nz * h.r };
}

export const REACH = RAFT_R + PLAYER_R;
