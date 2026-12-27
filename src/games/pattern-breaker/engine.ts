import type { ChallengeEngine } from '@/engines/challenge';
import type { Rng } from '@/engines/rng';
import { logicPuzzle, mathPuzzle } from './logic';
import { missingPuzzle, oddNumberPuzzle, sequencePuzzle } from './numbers';
import { matrixPuzzle, oddShapePuzzle, shapePuzzle, transformPuzzle } from './shapes';
import type { Puzzle, PuzzleKind } from './types';

export const KINDS: { id: PuzzleKind; label: string }[] = [
  { id: 'sequence', label: 'Number sequences' },
  { id: 'missing', label: 'Missing numbers' },
  { id: 'shapes', label: 'Shape patterns' },
  { id: 'transform', label: 'Transformations' },
  { id: 'odd', label: 'Odd one out' },
  { id: 'logic', label: 'Deduction' },
  { id: 'math', label: 'Number reasoning' },
  { id: 'visual', label: 'Visual grids' },
];

const MAKERS: Record<PuzzleKind, (rng: Rng, d: number) => Puzzle> = {
  sequence: sequencePuzzle,
  missing: missingPuzzle,
  shapes: shapePuzzle,
  transform: transformPuzzle,
  odd: (rng, d) => (rng.chance(0.5) ? oddNumberPuzzle : oddShapePuzzle)(rng, d),
  logic: logicPuzzle,
  math: mathPuzzle,
  visual: matrixPuzzle,
};

export const patternEngine: ChallengeEngine<Puzzle, { kind: PuzzleKind | 'mixed' }> = {
  id: 'pattern-breaker',
  generate(rng, { difficulty, options }) {
    const kind = options.kind === 'mixed' ? rng.pick(KINDS).id : options.kind;
    return MAKERS[kind](rng, difficulty);
  },
  validate(p) {
    const out: string[] = [];
    // The key check: solving the visible puzzle from scratch gives one answer, and it's ours.
    if (p.solutions.length !== 1 || p.solutions[0] !== p.answer) out.push(`answers: ${p.solutions.join(', ') || 'none'} vs ${p.answer}`);
    if (p.options) {
      if (p.options.length < 3) out.push('too few options');
      if (p.options.filter((o) => o.id === p.answer).length !== 1) out.push('answer not offered exactly once');
      if (new Set(p.options.map((o) => o.id)).size !== p.options.length) out.push('duplicate options');
    } else if (!/^-?\d+$/.test(p.answer)) out.push('typed answers must be whole numbers');
    if (/undefined|NaN/.test(JSON.stringify(p))) out.push('bad text');
    return out;
  },
  fingerprint: (p) => JSON.stringify([p.rule, p.visual, p.visual.type === 'none' ? [...p.options!].map((o) => o.label ?? JSON.stringify(o.glyph)).sort() : 0, p.prompt]),
  tags: (p) => [`kind:${p.kind}`, `rule:${p.rule}`],
};
