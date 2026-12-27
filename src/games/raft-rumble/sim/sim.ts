import { ARM_TOP, BREATH, BUBBLE_TIME, COUNTDOWN, DECK, FART_COOLDOWN, GRAVITY, PLAYER_R, RAFTS, RAFT_R, STEP } from './config';
import { Course, distanceTo, forward, rightOf, shapesOf, type Obstacle, type Sample } from './course';
import type { Input, PlayerState, RaceConfig, RaftState, SimEvent, SimEventKind, SimState } from './types';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const WALK = 4.6;
const RIM = RAFT_R - 0.32;
/** How fast someone has to be going to clear the inflatable rim. */
const TUMBLE = 3.1;
export const TIME_TRIAL = { start: 32, perCheckpoint: 19 };

/** Height of the deck under a point, given its offset from the raft's centre. */
export const deckAt = (r: RaftState, ox: number, oz: number) => r.y + DECK - r.tx * ox - r.tz * oz;

/**
 * One person moving on the deck, in the raft's frame. The host runs this for
 * everyone; each guest also runs it for themselves, so their own controls feel
 * instant while the network catches up. Returns true if they've gone overboard.
 */
export function moveAboard(p: PlayerState, r: RaftState, inp: Input, jump: boolean, dt: number): { over: boolean; jumped: boolean; landed: boolean } {
  let ox = p.x - r.x, oz = p.z - r.z;
  const ground = deckAt(r, ox, oz);
  // Feet stay on the deck as it tilts away, rather than skipping down it.
  const grounded = p.y <= ground + 0.18 && p.vy <= 0.01;
  const dizzy = p.stun > 0;
  let jumped = false, landed = false;
  if (grounded) { landed = p.vy < -3.5; p.y = ground; p.vy = 0; }

  // Walk towards the wanted speed. Off balance, feet barely grip, so knocks carry you.
  const grip = (grounded ? (dizzy ? 7 : 34) : dizzy ? 1.5 : 10) * dt;
  let ax = inp.mx * WALK * (dizzy ? 0.3 : 1) - p.vx, az = inp.mz * WALK * (dizzy ? 0.3 : 1) - p.vz;
  const al = Math.hypot(ax, az);
  if (al > grip) { ax *= grip / al; az *= grip / al; }
  p.vx += ax; p.vz += az;
  if (grounded) { p.vx += r.tx * GRAVITY * 0.35 * dt; p.vz += r.tz * GRAVITY * 0.35 * dt; }
  if (Math.hypot(inp.mx, inp.mz) > 0.15) p.face = Math.atan2(inp.mx, -inp.mz);

  if (jump && grounded && p.stun < 0.25) { p.vy = 6.5; jumped = true; }
  p.vy -= GRAVITY * dt;
  p.y += p.vy * dt;
  ox += p.vx * dt; oz += p.vz * dt;

  // The inflatable rim stops you walking off. A knock or a running jump will carry you over it.
  const d = Math.hypot(ox, oz) || 1e-6;
  if (d > RIM) {
    const nx = ox / d, nz = oz / d;
    const out = p.vx * nx + p.vz * nz;
    if (((grounded && !dizzy && !jumped) || out < TUMBLE) && d < RIM + 0.3) { ox = nx * RIM; oz = nz * RIM; if (out > 0) { p.vx -= out * nx; p.vz -= out * nz; } }
  }
  p.x = r.x + ox; p.z = r.z + oz;
  const over = Math.hypot(ox, oz) > RAFT_R + 0.12;
  if (!over) {
    const g = deckAt(r, ox, oz);
    if (p.y <= g) { landed ||= p.vy < -3.5; p.y = g; p.vy = 0; }
  }
  return { over: over && p.y < r.y + DECK + 0.15, jumped, landed };
}

export const freshPlayer = (slot: number, of: number): PlayerState => {
  const a = (slot / Math.max(1, of)) * Math.PI * 2 + Math.PI / 4;
  const d = of > 1 ? 1.2 : 0;
  return { x: Math.cos(a) * d, y: DECK, z: Math.sin(a) * d, vx: 0, vy: 0, vz: 0, face: 0, mode: 'aboard', stun: 0, cool: 0, timer: 0, falls: 0, checks: 0, metres: 0, farts: 0 };
};

/** The whole race. Knows nothing about rendering or networking: inputs in, state and events out. */
export class Sim {
  readonly course: Course;
  state: SimState;
  events: SimEvent[] = [];
  /** How hard each person leans on the steering. Helpers count for less than people. */
  weight: number[];
  private pressed: ({ jump: number; fart: number } | null)[];
  private jumpFor: number[];
  /** Where the raft last made headway, for how long it hasn't, and which way it's being washed. */
  private snag = { s: 0, t: 0, way: 0 };
  private noise: number;
  private here = {} as Sample;

  constructor(readonly config: RaceConfig, players: number, resume?: SimState) {
    this.course = new Course(config.seed, config.difficulty, config.rules === 'survival');
    this.weight = Array(players).fill(1);
    this.pressed = Array(players).fill(null);
    this.jumpFor = Array(players).fill(0);
    this.noise = 1;
    this.state = resume ?? {
      t: -COUNTDOWN, phase: 'count', phaseT: 0, lives: config.rules === 'survival' ? 1 : RAFTS, clock: config.rules === 'timetrial' ? TIME_TRIAL.start : 0,
      cp: 0, piece: 0, passed: 0, clean: 0, bumped: -1, safe: 0, best: 0,
      raft: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, spin: 0, tx: 0, tz: 0, ux: 0, uz: 0, s: 0, air: 100 },
      players: Array.from({ length: players }, (_, i) => freshPlayer(i, players)),
    };
    if (resume) this.course.ensure(resume.raft.s + 260);
    else this.placeAt(0);
  }

  get over() { return (this.state.phase === 'won' || this.state.phase === 'lost') && this.state.phaseT > (this.state.phase === 'won' ? 4.5 : 3); }

  private emit(k: SimEventKind, at: { x: number; y: number; z: number }, n = 1, p = -1) { this.events.push({ k, x: at.x, y: at.y, z: at.z, n, p }); }
  /** Cheap deterministic noise for choppy water. */
  private rand() { this.noise = (Math.imul(this.noise, 1103515245) + 12345) & 0x7fffffff; return this.noise / 0x7fffffff; }

  /** Put a fresh raft, with everyone on it, at a checkpoint. */
  private placeAt(s: number) {
    const { raft, players } = this.state;
    const c = this.course.at(s);
    Object.assign(raft, { x: c.x, y: c.y, z: c.z, vx: 0, vy: 0, vz: 0, spin: 0, tx: 0, tz: 0, ux: 0, uz: 0, s, air: 100 });
    players.forEach((p, i) => { const f = freshPlayer(i, players.length); Object.assign(p, { x: c.x + f.x, y: c.y + DECK, z: c.z + f.z, vx: 0, vy: 0, vz: 0, mode: 'aboard', stun: 0, timer: 0, face: c.h }); });
  }

  step(inputs: Input[]) {
    const dt = STEP;
    const st = this.state;
    st.t += dt; st.phaseT += dt;
    st.safe = Math.max(0, st.safe - dt);
    if (st.phase === 'count' && st.t >= 0) { this.enter('run'); this.emit('go', st.raft); }
    if (st.phase === 'sinking' && st.phaseT > 1.7) {
      if (st.lives > 0) { this.placeAt(this.course.checkpoints[st.cp]); st.safe = 2; this.enter('run'); this.emit('respawn', st.raft); }
      else { this.enter('lost'); this.emit('lost', st.raft); }
    }
    this.course.ensure(st.raft.s + 260);

    const before = { x: st.raft.x, z: st.raft.z };
    this.moveRaft(dt);
    const dx = st.raft.x - before.x, dz = st.raft.z - before.z;
    st.players.forEach((p, i) => this.movePlayer(p, i, inputs[i] ?? { mx: 0, mz: 0, jump: 0, fart: 0 }, dx, dz, dt));
    this.jostle();
    if (st.phase === 'run') { this.progress(dt); this.checkCrew(); }
  }

  private enter(phase: SimState['phase']) { this.state.phase = phase; this.state.phaseT = 0; }

  private moveRaft(dt: number) {
    const st = this.state, r = st.raft;
    const { s, lat } = this.course.project(r.x, r.z, r.s);
    r.s = s;
    const c = this.course.at(s, this.here);
    const [fx, fz] = forward(c.h), [rx, rz] = rightOf(c.h);
    const moving = st.phase !== 'count';
    const edge = clamp(Math.abs(lat) / c.hw, 0, 1);
    const flow = !moving ? 0 : (st.phase === 'won' ? 2 : c.flow) * (1 - 0.3 * edge * edge);

    // The current carries the raft along.
    r.vx += (fx * flow - r.vx) * 0.95 * dt;
    r.vz += (fz * flow - r.vz) * 0.95 * dt;

    // Steering: the raft slides towards wherever the crew's weight is.
    let lx = 0, lz = 0, crew = 0;
    st.players.forEach((p, i) => { if (p.mode === 'aboard' || p.mode === 'climb') { lx += (p.x - r.x) * this.weight[i]; lz += (p.z - r.z) * this.weight[i]; crew += this.weight[i]; } });
    if (crew > 0) {
      const share = RIM * Math.max(1, crew) ** 0.75;
      lx /= share; lz /= share;
      const l = Math.hypot(lx, lz);
      if (l > 1) { lx /= l; lz /= l; }
    }
    if (moving) {
      // Leaning sideways steers hard; leaning along the river only nudges the pace.
      const side = lx * rx + lz * rz, along = lx * fx + lz * fz;
      r.vx += (rx * side * 7.5 + fx * along * 2.2) * dt;
      r.vz += (rz * side * 7.5 + fz * along * 2.2) * dt;
    }

    // Whirlpools drag you in and round.
    for (const o of moving ? this.course.between(s - 12, s + 12) : []) {
      if (o.kind !== 'whirlpool') continue;
      const ox = r.x - o.x, oz = r.z - o.z, d = Math.hypot(ox, oz) || 1e-6;
      const reach = o.r + 1.5;
      if (d > reach) continue;
      const pull = (1 - d / reach) * 6 + 1;
      r.vx += (-(ox / d) * pull - (oz / d) * o.w * 4.5) * dt;
      r.vz += (-(oz / d) * pull + (ox / d) * o.w * 4.5) * dt;
      r.spin += o.w * 2.2 * dt;
    }

    r.x += r.vx * dt; r.z += r.vz * dt;
    r.yaw += r.spin * dt;
    r.spin *= Math.exp(-0.9 * dt);

    // Up and down: floats back up quickly, falls freely off waterfalls.
    const water = this.course.at(this.course.project(r.x, r.z, s).s).y - (st.phase === 'sinking' || st.phase === 'lost' ? Math.min(3, st.phaseT * 1.6) : 0);
    if (r.y > water + 0.04) r.vy -= GRAVITY * dt;
    else {
      if (r.vy < -4.2) { this.emit('drop', r, -r.vy); this.jolt(0, 0, -r.vy * 0.55, 0.45); r.ux += (this.rand() - 0.5) * 2; r.uz += (this.rand() - 0.5) * 2; }
      r.vy = r.vy < 0 ? r.vy * Math.exp(-14 * dt) : r.vy;
      r.vy += (water - r.y) * 90 * dt - r.vy * 9 * dt;
    }
    r.y += r.vy * dt;

    // Tilt springs towards the crew's weight, with chop on rough water.
    const chop = c.rough * (moving ? 1 : 0);
    r.ux += ((lx * 0.15 - r.tx) * 42 - r.ux * 4.2 + (this.rand() - 0.5) * chop * 26) * dt;
    r.uz += ((lz * 0.15 - r.tz) * 42 - r.uz * 4.2 + (this.rand() - 0.5) * chop * 26) * dt;
    r.tx = clamp(r.tx + r.ux * dt, -0.42, 0.42);
    r.tz = clamp(r.tz + r.uz * dt, -0.42, 0.42);
    // Every so often rapids buck the raft.
    if (chop > 0.5 && this.rand() < 0.9 * dt) { r.vy = Math.max(r.vy, 2.6); this.jolt(0, 0, 2.4, 0.2); }

    if (moving) this.collide(dt, c, lat, s);
  }

  /** Knock everyone on deck. The raft stops; they'd rather not. */
  private jolt(dvx: number, dvz: number, up: number, stun: number) {
    for (const p of this.state.players) {
      if (p.mode !== 'aboard') continue;
      const grounded = p.vy <= 0.01;
      p.vx -= dvx; p.vz -= dvz;
      if (grounded) p.vy = Math.min(4.6, up);
      // Being in the air when it hits is a clever way to keep your feet.
      if (stun > 0) p.stun = Math.max(p.stun, grounded ? stun : stun * 0.4);
    }
  }

  private collide(dt: number, c: Sample, lat: number, s: number) {
    const st = this.state, r = st.raft;
    let pinned: Obstacle | null = null;
    // Banks
    const over = Math.abs(lat) - (c.hw - RAFT_R);
    if (over > 0) {
      const [rx, rz] = rightOf(c.h);
      const k = -Math.sign(lat);
      this.bounce(rx * k, rz * k, over, 0, 0, 0.35, 0.35, 'bank', r.x - rx * k * RAFT_R, r.z - rz * k * RAFT_R);
    }
    for (const o of this.course.between(s - 10, s + 12)) {
      for (const h of shapesOf(o, st.t)) {
        const q = distanceTo(h, r.x, r.z);
        if (h.deck || q.d >= RAFT_R) continue;
        pinned = o;
        const sx = h.vx - h.w * (q.pz - h.cz), sz = h.vz + h.w * (q.px - h.cx);
        this.bounce(q.nx, q.nz, RAFT_R - q.d, sx, sz, h.bounce, h.damage, 'hit', q.px, q.pz);
        if (h.damage >= 3) st.bumped = o.piece; else if (h.damage > 0 && Math.hypot(r.vx, r.vz) > 1) st.bumped = o.piece;
      }
    }
    // Pinned against something? The water works its way round and takes the raft with it.
    const g = this.snag;
    if (s > g.s + 1.5 || s < g.s - 12) { g.s = s; g.t = 0; g.way = 0; } else g.t += dt;
    if (g.t > 1.6) {
      if (!g.way) {
        // Towards the open line past rocks; round the nearer end of anything that moves.
        const o = pinned && (pinned.kind === 'log' || pinned.kind === 'platform' || pinned.kind === 'spinner') ? pinned : null;
        const middle = o ? o.lat + (o.kind === 'spinner' ? 0 : o.amp * Math.sin(o.w * st.t + o.phase)) : 0;
        g.way = Math.sign(o ? lat - middle : this.course.laneAt(s + 4) - lat) || 1;
        if (o && c.hw - Math.sign(g.way) * middle < o.len / 2 + RAFT_R * 2 + 0.6) g.way = -g.way;
      }
      const [rx, rz] = rightOf(c.h);
      r.vx += rx * g.way * 13 * dt; r.vz += rz * g.way * 13 * dt;
      if (g.t > 4.5) { g.t = 1.6; g.way = -g.way; }
    }
  }

  private bounce(nx: number, nz: number, depth: number, sx: number, sz: number, e: number, damage: number, kind: 'hit' | 'bank', px: number, pz: number) {
    const st = this.state, r = st.raft;
    r.x += nx * depth; r.z += nz * depth;
    const vx = r.vx - sx, vz = r.vz - sz;
    const vn = vx * nx + vz * nz;
    if (vn >= 0) return;
    const j = -(1 + (vn < -1 ? e : 0)) * vn;
    // Glancing blows spin the raft.
    const slide = vx * -nz + vz * nx;
    const dvx = nx * j + nz * slide * 0.08, dvz = nz * j - nx * slide * 0.08;
    r.vx += dvx; r.vz += dvz;
    r.spin += clamp(slide * 0.09 * Math.min(1, -vn), -1.6, 1.6);
    const impact = -vn;
    if (impact < 1.3) return;
    r.ux += nx * impact * 0.16; r.uz += nz * impact * 0.16;
    this.jolt(dvx * 0.36, dvz * 0.36, impact * 0.26, impact > 2.2 ? Math.min(1.1, 0.2 + impact * 0.08) : 0);
    this.emit(kind, { x: px, y: r.y + 0.3, z: pz }, impact);
    if (st.phase === 'run' && st.safe <= 0 && damage > 0) {
      const loss = damage >= 3 ? 24 + impact : Math.max(0, impact - 2) * 5 * damage;
      if (loss > 0) { r.air = Math.max(0, r.air - loss); st.safe = 0.5; }
    }
  }

  private movePlayer(p: PlayerState, i: number, inp: Input, dx: number, dz: number, dt: number) {
    const st = this.state, r = st.raft;
    // A new source of input (a new host, or a bot taking over) starts from its own count.
    const seen = (this.pressed[i] ??= { jump: inp.jump, fart: inp.fart });
    if (inp.jump !== seen.jump) { seen.jump = inp.jump; this.jumpFor[i] = 0.28; }
    const wantsFart = inp.fart !== seen.fart;
    seen.fart = inp.fart;
    this.jumpFor[i] = Math.max(0, this.jumpFor[i] - dt);
    p.stun = Math.max(0, p.stun - dt);
    p.cool = Math.max(0, p.cool - dt);
    if (wantsFart && p.cool <= 0 && st.phase !== 'count' && p.mode !== 'bubble' && p.mode !== 'climb') this.fart(p, i);

    if (p.mode === 'aboard') {
      // Carried along, and round, with the deck.
      p.x += dx; p.z += dz;
      const a = r.spin * dt, ox = p.x - r.x, oz = p.z - r.z;
      p.x = r.x + ox * Math.cos(a) - oz * Math.sin(a);
      p.z = r.z + ox * Math.sin(a) + oz * Math.cos(a);
      if (p.vy <= 0.01) p.y += r.vy * dt;
      this.arms(p, i);
      const m = moveAboard(p, r, inp, this.jumpFor[i] > 0, dt);
      if (m.jumped) { this.jumpFor[i] = 0; this.emit('jump', p, 1, i); }
      if (m.landed) this.emit('land', p, 1, i);
      if (st.phase === 'run') p.metres += Math.max(0, r.s - st.best);
      if (m.over) {
        p.mode = 'swim'; p.timer = 0; p.stun = 0;
        p.vx = p.vx * 0.6 + r.vx * 0.8; p.vz = p.vz * 0.6 + r.vz * 0.8;
        if (st.phase === 'run') p.falls++;
        this.emit('splash', p, 1.5, i);
      }
    } else if (p.mode === 'swim') this.swim(p, i, inp, dt);
    else if (p.mode === 'climb') {
      p.timer += dt;
      const u = clamp(p.timer / 0.5, 0, 1);
      const a = Math.atan2(p.z + dz - r.z, p.x + dx - r.x);
      const d = RAFT_R + 0.35 - u * 1.3;
      p.x = r.x + Math.cos(a) * d; p.z = r.z + Math.sin(a) * d;
      p.y = r.y - 0.35 + u * (DECK + 0.35) + Math.sin(u * Math.PI) * 0.35;
      p.vx = p.vy = p.vz = 0;
      if (u >= 1) { p.mode = 'aboard'; p.timer = 0; }
    } else {
      p.timer += dt;
      const a = (i / st.players.length) * Math.PI * 2 + st.t * 0.6;
      const k = 1 - Math.exp(-3 * dt);
      p.x += dx + (r.x + Math.cos(a) * 1.4 - p.x) * k; p.z += dz + (r.z + Math.sin(a) * 1.4 - p.z) * k;
      p.y += (r.y + 3.4 + Math.sin(st.t * 2 + i) * 0.2 - p.y) * k;
      const crew = st.players.some((q) => q.mode === 'aboard');
      if (p.timer > BUBBLE_TIME && crew && st.phase === 'run') { p.mode = 'aboard'; p.timer = 0; p.vx = p.vy = p.vz = 0; this.emit('bubble', p, 0, i); }
    }
  }

  private swim(p: PlayerState, i: number, inp: Input, dt: number) {
    const st = this.state, r = st.raft;
    p.timer += dt;
    const q = this.course.project(p.x, p.z, r.s);
    const c = this.course.at(q.s);
    const [rx, rz] = rightOf(c.h);
    const tox = r.x - p.x, toz = r.z - p.z, d = Math.hypot(tox, toz) || 1e-6;
    // Swimmers drift alongside the raft and are drawn in gently, so paddling always pays off.
    const tow = 1.1, pace = 3.7;
    const tx = r.vx * 0.94 + (tox / d) * tow + inp.mx * pace, tz = r.vz * 0.94 + (toz / d) * tow + inp.mz * pace;
    const k = 1 - Math.exp(-2.6 * dt);
    p.vx += (tx - p.vx) * k; p.vz += (tz - p.vz) * k;
    if (Math.hypot(inp.mx, inp.mz) > 0.15) p.face = Math.atan2(inp.mx, -inp.mz);
    p.x += p.vx * dt; p.z += p.vz * dt;
    const surface = c.y - 0.42 + Math.sin(st.t * 5 + i) * 0.05;
    if (p.y > surface + 0.05) { p.vy -= GRAVITY * dt; p.y += p.vy * dt; if (p.y <= surface) this.emit('splash', p, 1, i); }
    else { p.vy = 0; p.y += (surface - p.y) * (1 - Math.exp(-9 * dt)); }
    const over = Math.abs(q.lat) - (c.hw - PLAYER_R);
    if (over > 0) { p.x -= rx * Math.sign(q.lat) * over; p.z -= rz * Math.sign(q.lat) * over; }
    for (const o of this.course.between(q.s - 8, q.s + 8)) for (const h of shapesOf(o, st.t)) {
      const hit = distanceTo(h, p.x, p.z);
      if (!h.deck && hit.d < PLAYER_R) { p.x += hit.nx * (PLAYER_R - hit.d); p.z += hit.nz * (PLAYER_R - hit.d); }
    }
    const reach = Math.hypot(r.x - p.x, r.z - p.z);
    if (reach < RAFT_R + PLAYER_R + 0.15) {
      if (p.timer > 0.7 && st.phase !== 'sinking' && st.phase !== 'lost') { p.mode = 'climb'; p.timer = 0; this.emit('board', p, 1, i); }
      else { const push = RAFT_R + PLAYER_R + 0.15 - reach; p.x += ((p.x - r.x) / (reach || 1)) * push; p.z += ((p.z - r.z) / (reach || 1)) * push; }
    } else if ((p.timer > BREATH || reach > 24) && st.phase === 'run') { p.mode = 'bubble'; p.timer = 0; p.vx = p.vy = p.vz = 0; this.emit('bubble', p, 1, i); }
  }

  /** Sweeping arms: be in the air as they pass, or be somewhere else entirely. */
  private arms(p: PlayerState, i: number) {
    const st = this.state;
    if (st.phase !== 'run' || p.stun > 0.3) return;
    const r = st.raft;
    if (p.y - deckAt(r, p.x - r.x, p.z - r.z) > ARM_TOP) return;
    for (const o of this.course.between(r.s - 14, r.s + 14)) {
      if (o.kind !== 'sweeper') continue;
      for (const h of shapesOf(o, st.t)) {
        const q = distanceTo(h, p.x, p.z);
        if (!h.deck || q.d > PLAYER_R) continue;
        const dir = Math.sign(h.w), ax = -(p.z - h.cz), az = p.x - h.cx, l = Math.hypot(ax, az) || 1;
        p.vx += (ax / l) * dir * 6; p.vz += (az / l) * dir * 6; p.vy = 3.6; p.stun = 0.9;
        st.bumped = o.piece;
        this.emit('whack', { x: q.px, y: p.y + 0.5, z: q.pz }, 4, i);
        return;
      }
    }
  }

  private fart(p: PlayerState, i: number) {
    const st = this.state, r = st.raft;
    const [fx, fz] = forward(p.face);
    p.cool = FART_COOLDOWN; p.farts++;
    if (p.mode === 'aboard') {
      const [dx, dz] = forward(this.here.h ?? 0);
      // Mostly the way you're facing, with a little help downstream.
      r.vx += fx * 3.6 + dx * 1.4; r.vz += fz * 3.6 + dz * 1.4;
      r.ux -= fx * 0.7; r.uz -= fz * 0.7;
      p.vy = Math.max(p.vy, 2.4);
    } else { p.vx += fx * 6; p.vz += fz * 6; }
    for (const q of st.players) {
      if (q === p || q.mode !== 'aboard') continue;
      const ox = q.x - p.x, oz = q.z - p.z, d = Math.hypot(ox, oz) || 1e-6;
      if (d > 2.4) continue;
      // Worst directly behind.
      const behind = clamp(-(ox * fx + oz * fz) / d, -0.2, 1);
      const push = 1.8 + behind * 2.2;
      q.vx += (ox / d) * push; q.vz += (oz / d) * push; q.stun = Math.max(q.stun, 0.35 + behind * 0.3);
    }
    this.emit('fart', { x: p.x - fx * 0.5, y: p.y + 0.35, z: p.z - fz * 0.5 }, p.face, i);
  }

  /** People take up room, and shoving works. */
  private jostle() {
    const ps = this.state.players;
    for (let a = 0; a < ps.length; a++) for (let b = a + 1; b < ps.length; b++) {
      const p = ps[a], q = ps[b];
      if (p.mode === 'bubble' || p.mode === 'climb' || p.mode !== q.mode || Math.abs(p.y - q.y) > 0.9) continue;
      let nx = q.x - p.x, nz = q.z - p.z;
      const d = Math.hypot(nx, nz) || 1e-6;
      const gap = PLAYER_R * 2 - d;
      if (gap <= 0) continue;
      if (d < 1e-3) { nx = 1; nz = 0; } else { nx /= d; nz /= d; }
      p.x -= (nx * gap) / 2; p.z -= (nz * gap) / 2; q.x += (nx * gap) / 2; q.z += (nz * gap) / 2;
      if (p.mode === 'aboard') { this.keepOn(p); this.keepOn(q); }
      const closing = (p.vx - q.vx) * nx + (p.vz - q.vz) * nz;
      if (closing <= 0) continue;
      const j = closing * 0.85;
      p.vx -= nx * j; p.vz -= nz * j; q.vx += nx * j; q.vz += nz * j;
      if (closing > 5) {
        // Whoever was moving slower comes off worse.
        const loser = Math.hypot(p.vx, p.vz) > Math.hypot(q.vx, q.vz) ? p : q;
        loser.stun = Math.max(loser.stun, 0.3);
        this.emit('bump', { x: (p.x + q.x) / 2, y: p.y + 0.6, z: (p.z + q.z) / 2 }, closing);
      }
    }
  }

  /** A crowd leaning the same way shouldn't squeeze anyone over the rim on its own. */
  private keepOn(p: PlayerState) {
    const r = this.state.raft, ox = p.x - r.x, oz = p.z - r.z, d = Math.hypot(ox, oz);
    if (d > RIM && d < RIM + 0.45 && p.stun <= 0) { p.x = r.x + (ox / d) * RIM; p.z = r.z + (oz / d) * RIM; }
  }

  private progress(dt: number) {
    const st = this.state, r = st.raft, { course } = this;
    st.best = Math.max(st.best, r.s);
    while (course.pieces[st.piece] && r.s > course.pieces[st.piece].to + RAFT_R) {
      if (course.pieces[st.piece].hazard) { st.passed++; if (st.bumped !== st.piece) st.clean++; }
      st.piece++;
    }
    const next = course.checkpoints[st.cp + 1];
    if (next !== undefined && r.s >= next) {
      st.cp++;
      r.air = Math.min(100, r.air + 40);
      if (this.config.rules === 'timetrial') st.clock += TIME_TRIAL.perCheckpoint;
      for (const p of st.players) { if (p.mode === 'aboard' || p.mode === 'climb') p.checks++; if (p.mode === 'bubble') p.timer = BUBBLE_TIME; }
      this.emit('check', r);
    }
    if (r.s >= course.finish) { this.enter('won'); this.emit('won', r); return; }
    if (this.config.rules === 'timetrial') { st.clock = Math.max(0, st.clock - dt); if (st.clock <= 0) { this.enter('lost'); this.emit('lost', r); } }
  }

  private checkCrew() {
    const st = this.state;
    if (st.phase !== 'run') return;
    if (st.raft.air <= 0 || st.players.every((p) => p.mode === 'bubble')) {
      st.lives--;
      this.emit('sink', st.raft);
      this.enter('sinking');
    }
  }
}
