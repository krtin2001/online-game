import { describe, expect, it } from 'vitest';
import { buildFromSeed } from '@/engines/challenge';
import { KINDS, patternEngine } from '@/games/pattern-breaker/engine';
import { fillGap, predictNext } from '@/games/pattern-breaker/numbers';

describe('pattern engine', () => {
  for (const { id } of KINDS)
    it(`${id}: 200 puzzles with exactly one answer`, () => {
      const all = Array.from({ length: 200 }, (_, i) => buildFromSeed(patternEngine, `${id}${i}`, (i % 10) + 1, { kind: id }));
      for (const { challenge: p } of all) {
        expect(p.kind).toBe(id);
        expect(p.solutions).toEqual([p.answer]);
        expect(p.explanation.length).toBeGreaterThan(10);
      }
      expect(new Set(all.map((g) => g.challenge.rule)).size).toBeGreaterThanOrEqual(4);
      expect(all.reduce((a, g) => a + g.meta.attempts, 0) / 200).toBeLessThan(12);
    });
  it('knows its rival rules', () => {
    expect(predictNext([2, 4, 6, 8, 10])).toEqual([12]);
    expect(predictNext([1, 1, 2, 3, 5, 8])).toEqual([13]);
    expect(predictNext([3, 9, 1, 7, 7, 2])).toEqual([]);
    expect(fillGap([2, 4, null, 8, 10, 12, 14])).toEqual([6]);
  });
  it('is deterministic', () => {
    const a = buildFromSeed(patternEngine, 'same', 6, { kind: 'mixed' });
    expect(buildFromSeed(patternEngine, 'same', 6, { kind: 'mixed' }).challenge).toEqual(a.challenge);
  });
});
