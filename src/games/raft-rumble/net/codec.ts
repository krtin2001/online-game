import { MODES, PHASES, type PlayerState, type SimEvent, type SimState } from '../sim/types';

/**
 * Game state as a flat list of short numbers: about half a kilobyte for four
 * players. It carries everything a new host needs to pick the race up.
 */
const r2 = (n: number) => Math.round(n * 100) / 100;
const r3 = (n: number) => Math.round(n * 1000) / 1000;
const HEAD = 28, EACH = 15;

export function pack(s: SimState): number[] {
  const r = s.raft;
  const out = [r3(s.t), PHASES.indexOf(s.phase), r2(s.phaseT), s.lives, r2(s.clock), s.cp, s.piece, s.passed, s.clean, s.bumped, r2(s.safe), r2(s.best),
    r2(r.x), r2(r.y), r2(r.z), r2(r.vx), r2(r.vy), r2(r.vz), r3(r.yaw), r2(r.spin), r3(r.tx), r3(r.tz), r2(r.ux), r2(r.uz), r2(r.s), r2(r.air), s.players.length, 0];
  for (const p of s.players) out.push(r2(p.x), r2(p.y), r2(p.z), r2(p.vx), r2(p.vy), r2(p.vz), r2(p.face), MODES.indexOf(p.mode), r2(p.stun), r2(p.cool), r2(p.timer), p.falls, p.checks, Math.round(p.metres), p.farts);
  return out;
}

export function unpack(a: unknown, players: number): SimState | null {
  if (!Array.isArray(a) || a.length !== HEAD + players * EACH || a[26] !== players || !a.every(Number.isFinite)) return null;
  const phase = PHASES[a[1]];
  if (!phase) return null;
  const list: PlayerState[] = [];
  for (let i = 0; i < players; i++) {
    const o = HEAD + i * EACH;
    const mode = MODES[a[o + 7]];
    if (!mode) return null;
    list.push({ x: a[o], y: a[o + 1], z: a[o + 2], vx: a[o + 3], vy: a[o + 4], vz: a[o + 5], face: a[o + 6], mode, stun: a[o + 8], cool: a[o + 9], timer: a[o + 10], falls: a[o + 11], checks: a[o + 12], metres: a[o + 13], farts: a[o + 14] });
  }
  return {
    t: a[0], phase, phaseT: a[2], lives: a[3], clock: a[4], cp: a[5], piece: a[6], passed: a[7], clean: a[8], bumped: a[9], safe: a[10], best: a[11],
    raft: { x: a[12], y: a[13], z: a[14], vx: a[15], vy: a[16], vz: a[17], yaw: a[18], spin: a[19], tx: a[20], tz: a[21], ux: a[22], uz: a[23], s: a[24], air: a[25] },
    players: list,
  };
}

const KINDS: SimEvent['k'][] = ['hit', 'bank', 'splash', 'jump', 'land', 'fart', 'board', 'check', 'sink', 'respawn', 'won', 'lost', 'drop', 'bubble', 'bump', 'whack', 'go'];
export const packEvents = (list: SimEvent[]) => list.slice(-24).map((e) => [KINDS.indexOf(e.k), r2(e.x), r2(e.y), r2(e.z), r2(e.n), e.p]);
export const unpackEvents = (list: unknown): SimEvent[] => (Array.isArray(list) ? list.slice(0, 24).filter((e) => Array.isArray(e) && e.length === 6 && e.every(Number.isFinite) && KINDS[e[0]]).map((e) => ({ k: KINDS[e[0]], x: e[1], y: e[2], z: e[3], n: e[4], p: e[5] })) : []);

const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const turn = (a: number, b: number, u: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * u;

/** The state part-way between two moments, for drawing. */
export function between(a: SimState, b: SimState, u: number): SimState {
  // Being put back at a checkpoint is a jump, not a journey.
  if (Math.hypot(a.raft.x - b.raft.x, a.raft.z - b.raft.z) > 6) return u < 1 ? a : b;
  const r = {} as SimState['raft'];
  for (const k of Object.keys(b.raft) as (keyof SimState['raft'])[]) r[k] = k === 'yaw' ? turn(a.raft.yaw, b.raft.yaw, u) : mix(a.raft[k], b.raft[k], u);
  return {
    ...b, t: mix(a.t, b.t, u), raft: r,
    players: b.players.map((q, i) => { const p = a.players[i]; return { ...q, x: mix(p.x, q.x, u), y: mix(p.y, q.y, u), z: mix(p.z, q.z, u), vx: mix(p.vx, q.vx, u), vz: mix(p.vz, q.vz, u), face: turn(p.face, q.face, u) }; }),
  };
}
export const copyState = (s: SimState): SimState => ({ ...s, raft: { ...s.raft }, players: s.players.map((p) => ({ ...p })) });
