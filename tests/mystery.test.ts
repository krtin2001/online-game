import { describe, expect, it } from 'vitest';
import { buildFromSeed } from '@/engines/challenge';
import { ask, confront, isKeyEvidence, mysteryEngine, solve } from '@/games/mystery-room/engine';

const cases = Array.from({ length: 400 }, (_, i) => ({ d: (i % 10) + 1, m: buildFromSeed(mysteryEngine, `t${i}`, (i % 10) + 1, undefined) }));

describe('mystery engine', () => {
  it('has exactly one logical solution in 400 cases', () => {
    for (const { m } of cases) expect(solve(m.challenge)).toEqual([m.challenge.culpritId]);
  });
  it('rarely needs regeneration', () => {
    const avg = cases.reduce((a, c) => a + c.m.meta.attempts, 0) / cases.length;
    expect(avg).toBeLessThan(3);
  });
  it('is deterministic', () => {
    for (let i = 0; i < 30; i++) expect(buildFromSeed(mysteryEngine, `t${i}`, (i % 10) + 1, undefined).challenge).toEqual(cases[i].m.challenge);
  });
  it('gets structurally harder', () => {
    const n = (d: number) => cases.find((c) => c.d === d)!.m.challenge.suspects.length;
    expect([n(1), n(5), n(9)]).toEqual([3, 4, 5]);
  });
  it('catches only the culprit when confronted, and gives everyone something to say', () => {
    for (const { m } of cases) {
      const c = m.challenge;
      for (const s of c.suspects) {
        const caught = c.clues.some((k) => confront(c, s, k).outcome === 'caught');
        expect(caught).toBe(s.id === c.culpritId);
        for (const topic of ['alibi', 'relation', 'noticed', 'gossip'] as const) expect(ask(c, s, topic)).not.toMatch(/undefined|\{/);
      }
      expect(c.clues.filter((k) => isKeyEvidence(c, k)).length).toBeGreaterThanOrEqual(3);
    }
  });
  it('is varied', () => {
    expect(new Set(cases.map((c) => c.m.meta.fingerprint)).size).toBeGreaterThan(396);
    expect(new Set(cases.map((c) => c.m.challenge.themeId)).size).toBe(8);
  });
});
