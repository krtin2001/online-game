import { FART_COOLDOWN, PLAYER_R, RAFT_R } from './config';
import { distanceTo, forward, rightOf, shapesOf } from './course';
import type { Sim } from './sim';
import type { Input } from './types';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Looks down the river and picks where to be, allowing for where moving things will have got to. */
export function plan(sim: Sim): number {
  const { course, state } = sim, r = state.raft;
  const ahead = 30, ds = 2, cell = 0.75, half = 13, width = half * 2 + 1;
  const obstacles = course.between(r.s - 4, r.s + ahead + 6).filter((o) => o.kind !== 'whirlpool');
  const speed = Math.max(4, Math.hypot(r.vx, r.vz));
  const lat = course.project(r.x, r.z, r.s).lat;
  const rows = ahead / ds;
  let cost = new Float64Array(width);
  const steps: Int8Array[] = [];
  // Work backwards from the horizon to the raft.
  cost.fill(0);
  for (let i = rows; i >= 1; i--) {
    const s = r.s + i * ds;
    const c = course.at(s);
    const [rx, rz] = rightOf(c.h);
    const shapes = obstacles.filter((o) => Math.abs(o.s - s) < 7).flatMap((o) => shapesOf(o, state.t + (i * ds) / speed));
    const next = new Float64Array(width);
    const pick = new Int8Array(width);
    for (let k = 0; k < width; k++) {
      const at = (k - half) * cell;
      const x = c.x + rx * at, z = c.z + rz * at;
      let bad = Math.max(0, Math.abs(at) - (c.hw - RAFT_R - 0.5)) * 8 + Math.abs(at) * 0.04;
      for (const h of shapes) { if (h.deck) continue; const d = distanceTo(h, x, z).d - RAFT_R; if (d < 0.9) bad += (0.9 - d) * (h.damage >= 3 ? 10 : 6); }
      let best = Infinity;
      for (let j = Math.max(0, k - 2); j <= Math.min(width - 1, k + 2); j++) { const v = cost[j] + Math.abs(j - k) * 0.35; if (v < best) { best = v; pick[k] = j; } }
      next[k] = best + bad;
    }
    cost = next;
    steps[i] = pick;
  }
  // Then forwards from where we are, a couple of steps, to get something to aim at.
  let k = clamp(Math.round(lat / cell) + half, 0, width - 1);
  let best = Infinity, from = k;
  for (let j = Math.max(0, k - 2); j <= Math.min(width - 1, k + 2); j++) if (cost[j] + Math.abs(j - k) * 0.35 < best) { best = cost[j] + Math.abs(j - k) * 0.35; from = j; }
  k = from;
  for (let i = 1; i <= 3; i++) k = steps[i][k];
  return (k - half) * cell;
}

export interface Brain { jump: number; fart: number; aim: number; think: number; whim: number; wx: number; wz: number; hop: number }
export const newBrain = (seed = 0): Brain => ({ jump: 0, fart: 0, aim: 0, think: seed * 0.07, whim: 2 + seed, wx: 0, wz: 0, hop: 0 });

/**
 * A crewmate with a mind of its own. `pilot` steers as well as it can and
 * stands in for anyone who drops out. `mate` helps a bit, wanders a bit, and
 * leaves the real steering to people.
 */
export function think(sim: Sim, slot: number, brain: Brain, style: 'pilot' | 'mate', dt: number): Input {
  const st = sim.state, r = st.raft, p = st.players[slot];
  const c = sim.course.at(r.s);
  const [fx, fz] = forward(c.h), [rx, rz] = rightOf(c.h);
  const out = (x: number, z: number): Input => { const l = Math.max(1, Math.hypot(x, z)); return { mx: x / l, mz: z / l, jump: brain.jump, fart: brain.fart }; };
  if (st.phase === 'won') { if ((brain.hop -= dt) < 0) { brain.jump++; brain.hop = 0.8 + slot * 0.13; } return out(0, 0); }
  if (p.mode === 'swim') {
    const dx = r.x - p.x, dz = r.z - p.z, d = Math.hypot(dx, dz) || 1;
    if (d > 7 && p.cool <= 0) brain.fart++;
    return out(dx / d, dz / d);
  }
  if (p.mode !== 'aboard' || st.phase !== 'run') return out(0, 0);

  if ((brain.think -= dt) <= 0) { brain.think = style === 'pilot' ? 0.12 : 0.45; brain.aim = plan(sim); }
  if ((brain.whim -= dt) <= 0) {
    // Change of heart: wander, hop, or show off.
    const roll = Math.sin(st.t * 91.7 + slot * 37.1) * 0.5 + 0.5;
    brain.whim = 1.5 + roll * 3;
    brain.wx = Math.cos(roll * 40) * 1.2; brain.wz = Math.sin(roll * 40) * 1.2;
    if (style === 'mate' && roll > 0.72) brain.jump++;
  }

  const { lat } = sim.course.project(r.x, r.z, r.s);
  const drift = r.vx * rx + r.vz * rz;
  const steer = clamp((brain.aim - lat) * 0.62 - drift * 0.34, -1, 1);
  const lean = steer * (style === 'pilot' ? 2.3 : 1.3);
  // Keep out of each other's way by standing at different depths.
  const depth = (slot - (st.players.length - 1) / 2) * 0.9 * Math.sqrt(Math.max(0, 1 - (lean / 2.5) ** 2));
  let wantX = rx * lean + fx * depth, wantZ = rz * lean + fz * depth;
  if (style === 'mate') { wantX += brain.wx * 0.6; wantZ += brain.wz * 0.6; }
  const ox = p.x - r.x, oz = p.z - r.z;

  // Hop over sweeping arms.
  for (const o of sim.course.between(r.s - 12, r.s + 12)) {
    if (o.kind !== 'sweeper') continue;
    for (const ahead of [0.16, 0.24]) for (const h of shapesOf(o, st.t + ahead)) {
      if (h.deck && brain.hop <= 0 && distanceTo(h, p.x + r.vx * ahead, p.z + r.vz * ahead).d < PLAYER_R + 0.25) { brain.jump++; brain.hop = 0.7; }
    }
  }
  brain.hop = Math.max(0, brain.hop - dt);
  // A well-aimed fart gets a pilot out of trouble. A mate just lets rip now and then.
  const crowded = st.players.some((q, i) => i !== slot && q.mode === 'aboard' && Math.hypot(q.x - p.x, q.z - p.z) < 1.7);
  if (p.cool <= 0 && !crowded) {
    const facing = Math.sin(p.face) * rx - Math.cos(p.face) * rz;
    if (style === 'pilot' ? Math.abs(brain.aim - lat) > 3 && facing * Math.sign(brain.aim - lat) > 0.75 : st.t > 6 && Math.sin(st.t * 0.7 + slot * 2.1) > 0.995 && st.t % (FART_COOLDOWN * 3) > 8) brain.fart++;
  }
  const mx = (wantX - ox) * 2.4, mz = (wantZ - oz) * 2.4;
  return Math.hypot(mx, mz) < 0.25 ? out(0, 0) : out(mx, mz);
}
