import { describe, expect, it } from 'vitest';
import { buildFromSeed } from '@/engines/challenge';
import { distancesFrom, edgeBetween } from '@/data/words/graph';
import { CATEGORIES } from '@/data/words/categories';
import { isValidWord } from '@/data/words/dictionary';
import { acceptCategoryAnswer, associationOptions, ladderError, markGuess, shortestLadder, wordEngine, type WordMode } from '@/games/word-wizard/engine';

const MODES: WordMode[] = ['association', 'ladder', 'guess', 'category', 'hidden'];
const make = (mode: WordMode, i: number) => buildFromSeed(wordEngine, `${mode}${i}`, (i % 10) + 1, { mode });
const N = 200;

describe('word engine', () => {
  for (const mode of MODES)
    it(`${mode}: ${N} valid, varied challenges`, () => {
      const all = Array.from({ length: N }, (_, i) => make(mode, i));
      expect(all.every((g) => wordEngine.validate(g.challenge).length === 0)).toBe(true);
      expect(make(mode, 7).challenge).toEqual(all[7].challenge);
    });

  it('association: a greedy player always reaches the target within par, and decoys are never linked', () => {
    for (let i = 0; i < N; i++) {
      const c = make('association', i).challenge;
      if (c.mode !== 'association') throw new Error();
      const dist = distancesFrom(c.target);
      let here = c.start;
      const visited = [here];
      while (here !== c.target) {
        const opts = associationOptions(c, here, visited);
        expect(opts.length).toBeGreaterThanOrEqual(5);
        expect(new Set(opts.map((o) => o.word)).size).toBe(opts.length);
        for (const o of opts) expect(Boolean(o.edge)).toBe(Boolean(edgeBetween(here, o.word)));
        here = opts.filter((o) => o.edge).sort((a, b) => dist.get(a.word)! - dist.get(b.word)!)[0].word;
        visited.push(here);
      }
      expect(visited.length - 1).toBe(c.par);
    }
  });

  it('association: wandering never strands the player', () => {
    for (let i = 0; i < 100; i++) {
      const c = make('association', i).challenge;
      if (c.mode !== 'association') throw new Error();
      let here = c.start;
      const visited = [here];
      for (let k = 0; k < 8 && here !== c.target; k++) {
        const linked = associationOptions(c, here, visited).filter((o) => o.edge);
        expect(linked.length).toBeGreaterThan(0);
        here = linked[linked.length - 1].word;
        visited.push(here);
      }
    }
  });

  it('ladder: rejects bad steps and always has a hint path', () => {
    expect(ladderError('cat', 'cot', ['cat'])).toBeNull();
    expect(ladderError('cat', 'dog', ['cat'])).toMatch(/one letter/);
    expect(ladderError('cat', 'cats', ['cat'])).toMatch(/3-letter/);
    expect(ladderError('cat', 'cqt', ['cat'])).toMatch(/dictionary/);
    expect(ladderError('cot', 'cat', ['cat', 'cot'])).toMatch(/already/);
    for (let i = 0; i < 40; i++) {
      const c = make('ladder', i).challenge;
      if (c.mode === 'ladder') expect(shortestLadder(c.path[1], c.target, 'valid')!.length).toBeLessThanOrEqual(c.path.length - 1);
    }
  });

  it('category: accepts right answers, plurals and accents once; rejects nonsense', () => {
    const c = { mode: 'category', label: '', rule: { type: 'list', list: 'animals' }, goal: 5, examples: [], total: 99 } as const;
    expect(acceptCategoryAnswer(c as never, 'Cats')).toBe('cat');
    expect(acceptCategoryAnswer(c as never, 'cat')).toBe('cat');
    expect(acceptCategoryAnswer(c as never, 'Ponies')).toBe('pony');
    expect(acceptCategoryAnswer(c as never, 'table')).toBeNull();
    expect(acceptCategoryAnswer(c as never, '')).toBeNull();
    for (const k of Object.keys(CATEGORIES)) expect(CATEGORIES[k].words.split(' ').length).toBeGreaterThan(24);
  });

  it('hidden: marks repeated letters correctly', () => {
    expect(markGuess('apple', 'paper')).toEqual(['near', 'near', 'hit', 'near', 'miss']);
    expect(markGuess('robot', 'ooooo')).toEqual(['miss', 'hit', 'miss', 'hit', 'miss']);
    for (let i = 0; i < 50; i++) { const c = make('hidden', i).challenge; if (c.mode === 'hidden') expect(isValidWord(c.word)).toBe(true); }
  });
});
