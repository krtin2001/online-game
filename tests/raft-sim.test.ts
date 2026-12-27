import { describe, expect, it } from 'vitest';
import { between, copyState, pack, packEvents, unpack, unpackEvents } from '@/games/raft-rumble/net/codec';
import { BREATH, FART_COOLDOWN, RAFT_R, STEP } from '@/games/raft-rumble/sim/config';
import { scoreRace } from '@/games/raft-rumble/sim/score';
import { Sim } from '@/games/raft-rumble/sim/sim';
import type { Input, SimEvent } from '@/games/raft-rumble/sim/types';
import { recordRace, loadBests } from '@/games/raft-rumble/record';
import { progressStore, resetEverything } from '@/progress/store';
import { cleanProfile } from '@/games/raft-rumble/characters';
import { isSecretKey } from '@/games/raft-rumble/net/transport';

const still: Input = { mx: 0, mz: 0, jump: 0, fart: 0 };
const make = (crew = 1, over: Partial<ConstructorParameters<typeof Sim>[0]> = {}) => new Sim({ seed: 'unit', difficulty: 1, rules: 'adventure', ...over }, crew);
function run(sim: Sim, secs: number, inputs: Input[] = []) { const seen: SimEvent[] = []; for (let i = 0; i < secs / STEP; i++) { sim.step(inputs); seen.push(...sim.events.splice(0)); } return seen; }
const go = (sim: Sim) => { while (sim.state.phase === 'count') sim.step([]); sim.events.length = 0; return sim; };
const off = (sim: Sim, i = 0) => { const p = sim.state.players[i], r = sim.state.raft; return Math.hypot(p.x - r.x, p.z - r.z); };

describe('raft and crew', () => {
  it('counts down, then the current carries the raft away', () => {
    const sim = make(); const s0 = sim.state.raft.s;
    run(sim, 3); expect(sim.state.phase).toBe('count'); expect(sim.state.raft.s).toBeCloseTo(s0, 0);
    run(sim, 4); expect(sim.state.phase).toBe('run'); expect(sim.state.raft.s).toBeGreaterThan(8);
  });
  it('slides and tilts towards whoever is leaning', () => {
    const left = go(make()), right = go(make());
    run(left, 1.6, [{ ...still, mx: -1 }]); run(right, 1.6, [{ ...still, mx: 1 }]);
    expect(right.state.raft.x - left.state.raft.x).toBeGreaterThan(3);
    expect(right.state.raft.tx).toBeGreaterThan(0.05); expect(left.state.raft.tx).toBeLessThan(-0.05);
  });
  it('the rim stops you walking off, and a jump clears the deck', () => {
    const sim = make(); run(sim, 1.5, [{ ...still, mx: 1 }]);
    expect(sim.state.players[0].mode).toBe('aboard'); expect(off(sim)).toBeLessThan(RAFT_R);
    const before = sim.state.players[0].y; let top = 0;
    for (let i = 0; i < 40; i++) { sim.step([{ ...still, jump: 1 }]); top = Math.max(top, sim.state.players[0].y - before); }
    expect(top).toBeGreaterThan(0.9);
  });
  it('someone knocked overboard swims, climbs back and is charged one fall', () => {
    const sim = go(make(2)), p = sim.state.players[0];
    p.vx = 9; p.stun = 1; p.vy = 2;
    const seen = run(sim, 1.2);
    expect(seen.some((e) => e.k === 'splash' && e.p === 0)).toBe(true); expect(p.falls).toBe(1);
    run(sim, 6); expect(p.mode).toBe('aboard'); expect(p.falls).toBe(1);
  });
  it('someone who can’t get back is rescued by a bubble; if everyone’s gone the raft is lost', () => {
    const sim = go(make(2)), p = sim.state.players[0];
    p.mode = 'swim'; p.timer = BREATH; p.x += 9; sim.step([]); expect(p.mode).toBe('bubble');
    run(sim, 4.2); expect(p.mode).toBe('aboard');
    const solo = go(make()); Object.assign(solo.state.players[0], { mode: 'swim', timer: BREATH }); solo.state.players[0].x += 9;
    solo.step([]); expect(solo.state.phase).toBe('sinking'); expect(solo.state.lives).toBe(2);
    run(solo, 2); expect(solo.state.phase).toBe('run'); expect(solo.state.players[0].mode).toBe('aboard');
  });
  it('a fart shoves the raft and the person behind, then has to recharge', () => {
    const sim = go(make(2)), [a, b] = sim.state.players, r = sim.state.raft;
    Object.assign(a, { x: r.x, z: r.z, face: Math.PI / 2 }); Object.assign(b, { x: r.x - 1, z: r.z });
    const vx = r.vx; sim.step([{ ...still, fart: 0 }]); sim.step([{ ...still, fart: 1 }]);
    expect(r.vx - vx).toBeGreaterThan(3); expect(b.vx).toBeLessThan(-1); expect(a.farts).toBe(1);
    sim.step([{ ...still, fart: 2 }]); expect(a.farts).toBe(1);
    run(sim, FART_COOLDOWN + 0.1, [{ ...still, fart: 2 }]); sim.step([{ ...still, fart: 3 }]); expect(a.farts).toBe(2);
  });
  it('people shove each other', () => {
    const sim = make(2), [a, b] = sim.state.players, r = sim.state.raft;
    Object.assign(a, { x: r.x - 0.5, z: r.z }); Object.assign(b, { x: r.x + 0.4, z: r.z });
    run(sim, 0.6, [{ ...still, mx: 1 }]); expect(b.x - r.x).toBeGreaterThan(1);
  });
  it('time trial ends when the clock does, and survival only has one raft', () => {
    const t = go(make(1, { rules: 'timetrial' })); t.state.clock = 0.05; run(t, 0.2); expect(t.state.phase).toBe('lost');
    const s = go(make(1, { rules: 'survival' })); expect(s.state.lives).toBe(1); s.state.raft.air = 0; run(s, 2); expect(s.state.phase).toBe('lost');
  });
});

describe('sending the race to other people', () => {
  it('fits in under a kilobyte and survives the trip', () => {
    const sim = go(make(4)); run(sim, 5);
    const wire = JSON.stringify(pack(sim.state)); expect(wire.length).toBeLessThan(1000);
    const back = unpack(JSON.parse(wire), 4)!;
    expect(back.raft.x).toBeCloseTo(sim.state.raft.x, 1); expect(back.players.map((p) => p.mode)).toEqual(sim.state.players.map((p) => p.mode)); expect(back.piece).toBe(sim.state.piece);
    const events: SimEvent[] = [{ k: 'fart', x: 1, y: 2, z: 3, n: 1, p: 0 }]; expect(unpackEvents(JSON.parse(JSON.stringify(packEvents(events))))).toEqual(events);
  });
  it('a new host can carry on from what it last received', () => {
    const sim = go(make(2)); run(sim, 6);
    const next = new Sim(sim.config, 2, unpack(pack(sim.state), 2)!);
    run(sim, 1); run(next, 1);
    expect(next.state.raft.s).toBeCloseTo(sim.state.raft.s, 0); expect(next.state.phase).toBe('run');
  });
  it('ignores nonsense', () => {
    for (const bad of [null, 'x', [], [1, 2, 3], pack(make(3).state), pack(make(2).state).map((v, i) => (i === 14 ? NaN : v))]) expect(unpack(bad, 2)).toBeNull();
    expect(unpackEvents([['x'], [99, 0, 0, 0, 0, 0], null])).toEqual([]);
    expect(cleanProfile({ name: '\u202e  a very very long name indeed ', char: 99, colour: -1, hat: 'x' })).toEqual({ name: 'a very very lo', char: 0, colour: 0, hat: 0 });
    expect(cleanProfile(null).name).toBeTruthy();
  });
  it('draws the moments in between, but never glides back to a checkpoint', () => {
    const a = go(make()).state, b = copyState(a); b.raft.x += 2; b.t += 0.1;
    expect(between(a, b, 0.5).raft.x).toBeCloseTo(a.raft.x + 1);
    b.raft.x += 90; expect(between(a, b, 0.5).raft.x).toBe(a.raft.x);
  });
  it('refuses secret keys', () => {
    expect(isSecretKey('sb_secret_abc')).toBe(true); expect(isSecretKey('sb_publishable_abc')).toBe(false);
    const jwt = (role: string) => `x.${btoa(JSON.stringify({ role }))}.y`; expect(isSecretKey(jwt('service_role'))).toBe(true); expect(isSecretKey(jwt('anon'))).toBe(false);
  });
});

describe('results', () => {
  const finished = (falls = 0) => { const sim = go(make(2)); run(sim, 1); Object.assign(sim.state, { phase: 'won', phaseT: 4, t: 44, best: 999, cp: 2 }); sim.state.players[0].metres = 300; sim.state.players[1].metres = 200; sim.state.players[1].falls = falls; return scoreRace(sim.config, sim.state, sim.course); };
  it('stop the clock at the line, rank people, and reward staying dry', () => {
    const r = finished(2); expect(r.time).toBe(40); expect(r.rows.map((x) => x.slot)).toEqual([0, 1]); expect(r.survivors).toBe(2);
    expect(finished(0).score).toBeGreaterThan(r.score);
  });
  it('pay out XP, badges and a personal best, once', () => {
    resetEverything(); sessionStorage.clear();
    const race = { id: 'r1', seed: 'unit', difficulty: 1, rules: 'adventure' as const, seats: [{ id: 'me', profile: cleanProfile(null) }, { id: null, profile: cleanProfile(null) }] };
    const got = recordRace(race, finished(0), 0, true)!;
    expect(got.reward.xp).toBeGreaterThan(20); expect(got.reward.achievements).toEqual(expect.arrayContaining(['raft-survivor', 'raft-dry', 'raft-fast', 'raft-perfect']));
    expect(loadBests().times['1']).toBe(40); expect(recordRace(race, finished(0), 0, true)).toBeNull();
    expect(progressStore.get().stats['raft-rumble']).toMatchObject({ played: 1, won: 1 });
  });
});
