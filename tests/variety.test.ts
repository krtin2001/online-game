import { beforeEach, describe, expect, it } from 'vitest';
import { nextChallenge, type ChallengeEngine } from '@/engines/challenge';
import { mysteryEngine } from '@/games/mystery-room/engine';
import { escapeEngine } from '@/games/escape-room/engine';
import { storyEngine } from '@/games/endless-story/engine';
import { GENRES } from '@/data/stories';
import { KINDS, patternEngine } from '@/games/pattern-breaker/engine';
import { wordEngine } from '@/games/word-wizard/engine';

/** What a player actually meets: consecutive rounds at one level, through the real history. */
function play<T, O>(engine: ChallengeEngine<T, O>, options: O, difficulty: number, rounds: number) {
  return Array.from({ length: rounds }, () => nextChallenge(engine, { difficulty, options }).meta);
}

beforeEach(() => localStorage.clear());

describe('no repeats in long sessions', () => {
  for (const difficulty of [1, 5, 10]) {
    for (const mode of ['association', 'ladder', 'guess', 'category', 'hidden'] as const)
      it(`word ${mode} @${difficulty}: 100 rounds`, () => {
        expect(new Set(play(wordEngine, { mode }, difficulty, 100).map((m) => m.fingerprint)).size).toBe(100);
      });
    for (const { id } of KINDS)
      it(`pattern ${id} @${difficulty}: 100 rounds`, () => {
        expect(new Set(play(patternEngine, { kind: id }, difficulty, 100).map((m) => m.fingerprint)).size).toBe(100);
      });
    it(`mystery @${difficulty}: 100 cases, and the theme changes nearly every time`, () => {
      const metas = play(mysteryEngine, undefined, difficulty, 100);
      expect(new Set(metas.map((m) => m.fingerprint)).size).toBe(100);
      const theme = (i: number) => metas[i].tags.find((t) => t.startsWith('theme:'));
      expect(metas.filter((_, i) => i && theme(i) === theme(i - 1)).length).toBeLessThan(5);
    });
    it(`escape @${difficulty}: 100 rooms, never the same place twice running`, () => {
      const metas = play(escapeEngine, undefined, difficulty, 100);
      expect(new Set(metas.map((m) => m.fingerprint)).size).toBe(100);
      const env = (i: number) => metas[i].tags.find((t) => t.startsWith('env:'));
      expect(env(0)).toBeTruthy();
      expect(metas.filter((_, i) => i && env(i) === env(i - 1)).length).toBeLessThan(5);
    });
  }
  for (const { id } of GENRES)
    it(`story ${id}: 100 openings deal a new cast every time`, () => {
      expect(new Set(play(storyEngine, { genre: id }, 1, 100).map((m) => m.fingerprint)).size).toBe(100);
    });
});
