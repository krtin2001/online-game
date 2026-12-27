import { describe, expect, it } from 'vitest';
import { newBrain, think } from '@/games/raft-rumble/sim/bots';
import { RAFT_R, STEP } from '@/games/raft-rumble/sim/config';
import { Course, distanceTo, gateGap, shapesOf } from '@/games/raft-rumble/sim/course';
import { Sim } from '@/games/raft-rumble/sim/sim';

const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const rivers = LEVELS.flatMap((d) => Array.from({ length: 12 }, (_, k) => new Course(`test-${k}`, d)));

describe('rivers', () => {
  it('are identical for everyone with the same seed, however they’re grown', () => {
    for (const d of [1, 6, 10]) {
      const a = new Course('same', d, true), b = new Course('same', d, true);
      for (let s = 0; s < 1500; s += 37) a.ensure(s);
      b.ensure(1500);
      const n = Math.min(a.obstacles.length, b.obstacles.length);
      expect(n).toBeGreaterThan(30);
      expect(a.obstacles.slice(0, n)).toEqual(b.obstacles.slice(0, n));
      expect(a.at(900)).toEqual(b.at(900));
    }
  });

  it('differ from seed to seed, and get longer, busier and more varied with difficulty', () => {
    const shape = (c: Course) => c.pieces.map((p) => p.kind).join();
    expect(new Set(rivers.map(shape)).size).toBeGreaterThan(rivers.length * 0.9);
    const kinds = (d: number) => new Set(rivers.filter((c) => c.difficulty === d).flatMap((c) => c.pieces.map((p) => p.kind))).size;
    expect(kinds(10)).toBeGreaterThan(kinds(1));
    expect(new Set(rivers.flatMap((c) => c.obstacles.map((o) => o.kind))).size).toBe(9);
    expect(rivers.some((c) => c.drops.length > 0)).toBe(true);
  });

  it('always leave a way through for the whole raft', () => {
    for (const c of rivers) {
      expect(c.solve(-20, c.finish + 10), `${c.seed} at ${c.difficulty}`).not.toBeNull();
      // The recorded line really is clear of everything that stays put.
      for (const o of c.obstacles) {
        if (o.kind !== 'rock' && o.kind !== 'spikes' && o.kind !== 'bridge') continue;
        const at = c.at(o.s), lat = c.laneAt(o.s);
        const x = at.x + Math.cos(at.h) * lat, z = at.z + Math.sin(at.h) * lat;
        for (const h of shapesOf(o, 0)) expect(distanceTo(h, x, z).d).toBeGreaterThan(RAFT_R * 0.96);
      }
    }
  });

  it('open every gate wide enough, never pinch shut on the banks, and keep checkpoints clear', () => {
    for (const c of rivers) {
      for (const s of c.samples) expect(s.hw).toBeGreaterThan(RAFT_R + 0.6);
      for (const o of c.obstacles) if (o.kind === 'gate') expect(Math.max(...Array.from({ length: 200 }, (_, i) => gateGap(o, i * 0.05)))).toBeGreaterThan(RAFT_R * 2 + 1.5);
      for (const cp of c.checkpoints.slice(1)) expect(c.between(cp - 5, cp + 5).filter((o) => o.kind !== 'whirlpool')).toEqual([]);
    }
  });
});

describe('racing', () => {
  const run = (seed: string, difficulty: number, crew: number) => {
    const sim = new Sim({ seed, difficulty, rules: 'adventure' }, crew);
    const brains = Array.from({ length: crew }, (_, i) => newBrain(i));
    for (let n = 0; n < 60 * 240 && !sim.over; n++) { sim.step(brains.map((b, i) => think(sim, i, b, 'pilot', STEP))); sim.events.length = 0; }
    return sim.state;
  };
  it.each(LEVELS)('a careful player can finish level %i', (d) => {
    const results = Array.from({ length: 8 }, (_, k) => run(`fair-${k}`, d, 1));
    for (const st of results) { expect(st.phase).toBe('won'); expect(Number.isFinite(st.raft.x)).toBe(true); }
  });
  it('a full crew can finish too', () => { for (const d of [1, 4, 7]) expect(run('crew', d, 4).phase).toBe('won'); });
});
