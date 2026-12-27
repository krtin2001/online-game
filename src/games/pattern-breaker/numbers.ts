import type { Rng } from '@/engines/rng';
import type { Option, Puzzle } from './types';

/**
 * Rival rules. A sequence is only used if every rule here that explains the
 * visible terms also agrees on the answer. This is what keeps "what comes
 * next?" honest: no puzzle has a second, equally sensible reading.
 */
interface Hypothesis { name: string; min: number; next: (s: number[]) => number | null }

const same = (a: number[]) => a.every((x) => Math.abs(x - a[0]) < 1e-9);
const diffs = (s: number[]) => s.slice(1).map((x, i) => x - s[i]);

/** s[i+1] = a*s[i] + b, solved from the first three terms. */
function affine(s: number[]): { a: number; b: number } | null {
  if (s[1] === s[0]) return null;
  const a = (s[2] - s[1]) / (s[1] - s[0]);
  return { a, b: s[1] - a * s[0] };
}
const alternate = (op1: (x: number) => number, op2: (x: number) => number, s: number[]) => {
  for (let i = 1; i < s.length; i++) if (Math.abs((i % 2 ? op1 : op2)(s[i - 1]) - s[i]) > 1e-9) return null;
  return (s.length % 2 ? op1 : op2)(s[s.length - 1]);
};

const HYPOTHESES: Hypothesis[] = [
  { name: 'polynomial', min: 5, next: (s) => {
    // Constant first, second or third differences.
    const rows = [s];
    for (let k = 0; k < 3; k++) {
      const d = diffs(rows[k]);
      if (d.length < 2) return null;
      rows.push(d);
      if (same(d)) return rows.reduce((sum, r) => sum + r[r.length - 1], 0);
    }
    return null;
  } },
  { name: 'affine', min: 4, next: (s) => {
    const r = affine(s);
    if (!r || !Number.isInteger(r.a * 2)) return null;
    return s.slice(1).every((x, i) => Math.abs(r.a * s[i] + r.b - x) < 1e-9) ? r.a * s[s.length - 1] + r.b : null;
  } },
  { name: 'fibonacci', min: 5, next: (s) => (s.slice(2).every((x, i) => x === s[i] + s[i + 1]) ? s[s.length - 1] + s[s.length - 2] : null) },
  { name: 'alternating add', min: 5, next: (s) => alternate((x) => x + s[1] - s[0], (x) => x + s[2] - s[1], s) },
  { name: 'alternating times/add', min: 5, next: (s) => (s[0] ? alternate((x) => (x * s[1]) / s[0], (x) => x + s[2] - s[1], s) : null) },
  { name: 'alternating add/times', min: 5, next: (s) => (s[1] ? alternate((x) => x + s[1] - s[0], (x) => (x * s[2]) / s[1], s) : null) },
  { name: 'interleaved', min: 6, next: (s) => {
    const even = s.filter((_, i) => i % 2 === 0);
    const odd = s.filter((_, i) => i % 2 === 1);
    if (!same(diffs(even)) || !same(diffs(odd))) return null;
    const lane = s.length % 2 ? odd : even;
    return lane[lane.length - 1] + diffs(lane)[0];
  } },
];

/** Every value some rule predicts as the next term. */
export function predictNext(s: number[]): number[] {
  const out = new Set<number>();
  for (const h of HYPOTHESES) {
    if (s.length < h.min) continue;
    const v = h.next(s);
    if (v !== null && Number.isFinite(v)) out.add(v);
  }
  return [...out];
}

/** Every integer that, placed in the gap, makes the whole sequence obey some rule. */
export function fillGap(s: (number | null)[]): number[] {
  const gap = s.indexOf(null);
  const known = s.filter((x): x is number => x !== null);
  const span = Math.max(...known) - Math.min(...known) + 20;
  const out: number[] = [];
  for (let v = Math.min(...known) - span; v <= Math.max(...known) + span; v++) {
    const full = s.map((x, i) => (i === gap ? v : x!));
    // The last term must be predicted by the ones before it, for some rule.
    if (predictNext(full.slice(0, -1)).includes(full[full.length - 1])) out.push(v);
  }
  return out;
}

export function numberOptions(rng: Rng, answer: number, near: number[]): Option[] {
  const pool = [...new Set([...rng.shuffle(near), answer + 1, answer - 1, answer + 2, answer - 2, answer + 10, answer - 10, answer + 5])]
    .filter((x) => x !== answer && Number.isInteger(x) && (answer < 0 || x >= 0));
  return [answer, ...pool.slice(0, 3)].sort((a, b) => a - b).map((x) => ({ id: String(x), label: String(x) }));
}

type Seq = { rule: string; terms: number[]; why: string; hint: string };

const RULES: { min: number; make: (r: Rng, n: number, d: number) => Seq }[] = [
  { min: 1, make: (r, n, d) => {
    const step = r.int(2, 9 + d) * (r.chance(0.35) ? -1 : 1);
    const a = step < 0 ? r.int(5, 40) - step * 7 : r.int(1, 40 + d);
    return { rule: 'arithmetic', terms: Array.from({ length: n }, (_, i) => a + i * step), why: `Each number ${step > 0 ? 'goes up' : 'goes down'} by ${Math.abs(step)}.`, hint: 'Look at the gap between neighbours.' };
  } },
  { min: 1, make: (r, n, d) => {
    const k = d <= 4 ? 2 : r.pick([2, 3]);
    const a = r.int(1, k === 3 ? 12 : 40);
    return { rule: 'geometric', terms: Array.from({ length: n }, (_, i) => a * k ** i), why: `Each number is ${k} times the one before.`, hint: 'The gaps grow fast. Try multiplying.' };
  } },
  { min: 2, make: (r, n) => {
    const a = r.int(2, 9);
    const b = -r.int(1, a - 1);
    const s = [r.int(1, 20)];
    while (s.length < n) s.push(s[s.length - 1] + (s.length % 2 ? a : b));
    return { rule: 'alternating add', terms: s, why: `The steps take turns: add ${a}, then take away ${-b}.`, hint: 'Two different steps are taking turns.' };
  } },
  { min: 3, make: (r, n) => {
    const off = r.int(-2, 9);
    const from = r.int(1, 5);
    return { rule: 'squares', terms: Array.from({ length: n }, (_, i) => (from + i) ** 2 + off), why: `These are square numbers${off ? ` with ${Math.abs(off)} ${off > 0 ? 'added' : 'taken away'}` : ''}: ${from}², ${from + 1}², ${from + 2}² and so on.`, hint: 'The gaps go up by 2 each time. What kind of numbers do that?' };
  } },
  { min: 3, make: (r, n) => {
    const a = r.int(1, 12), s1 = r.int(1, 6), g = r.int(1, 4);
    const s = [a];
    for (let i = 0; i < n - 1; i++) s.push(s[i] + s1 + g * i);
    return { rule: 'growing steps', terms: s, why: `The step itself grows by ${g} each time: +${s1}, +${s1 + g}, +${s1 + 2 * g} and so on.`, hint: 'Write down the gaps, then look at the gaps between the gaps.' };
  } },
  { min: 4, make: (r, n) => {
    const s = [r.int(1, 6), r.int(2, 9)];
    while (s.length < n) s.push(s[s.length - 1] + s[s.length - 2]);
    return { rule: 'fibonacci', terms: s, why: 'Each number is the sum of the two before it.', hint: 'Each number depends on two others.' };
  } },
  { min: 5, make: (r, n) => {
    const k = r.pick([2, 3]), b = r.pick([-1, 1, 2, 3]);
    const s = [r.int(2, 5)];
    while (s.length < n) s.push(s[s.length - 1] * k + b);
    return { rule: 'times and add', terms: s, why: `Multiply by ${k}, then ${b > 0 ? `add ${b}` : `take away ${-b}`}.`, hint: 'It’s almost a multiplication, but not quite.' };
  } },
  { min: 5, make: (r, n) => {
    const k = 2, b = r.int(1, 7);
    const s = [r.int(2, 6)];
    while (s.length < n) s.push(s.length % 2 ? s[s.length - 1] * k : s[s.length - 1] + b);
    return { rule: 'alternating times/add', terms: s, why: `Two rules take turns: multiply by ${k}, then add ${b}.`, hint: 'Odd steps and even steps follow different rules.' };
  } },
  { min: 6, make: (r, n) => {
    const a = r.int(1, 15), da = r.int(2, 7), b = r.int(30, 70), db = r.int(2, 9) * (r.chance(0.6) ? -1 : 1);
    return { rule: 'interleaved', terms: Array.from({ length: n }, (_, i) => (i % 2 ? b + ((i - 1) / 2) * db : a + (i / 2) * da)), why: `Two sequences are shuffled together. One goes up by ${da}, and the other goes ${db > 0 ? 'up' : 'down'} by ${Math.abs(db)}.`, hint: 'Read every second number.' };
  } },
  { min: 7, make: (r, n) => {
    const from = r.int(1, 3), off = r.int(-1, 5);
    return { rule: 'cubes', terms: Array.from({ length: n }, (_, i) => (from + i) ** 3 + off), why: `These are cubes${off ? ` with ${Math.abs(off)} ${off > 0 ? 'added' : 'taken away'}` : ''}: ${from}³, ${from + 1}³, ${from + 2}³ and so on.`, hint: 'Think of 1, 8, 27, 64.' };
  } },
];

const chooseRule = (rng: Rng, d: number) => {
  // Simple rules retire as the level rises, so hard rounds stay hard.
  const open = RULES.filter((x) => x.min <= d && x.min >= d / 2 - 1);
  // Lean towards rules introduced near the current level.
  return rng.weighted(open, (x) => 1 + x.min);
};

export function sequencePuzzle(rng: Rng, d: number): Puzzle {
  const s = chooseRule(rng, d).make(rng, 7, d);
  const shown = s.terms.slice(0, 6);
  const answer = s.terms[6];
  const typed = d >= 5 && rng.chance(0.4);
  return {
    kind: 'sequence', rule: `sequence:${s.rule}`, prompt: 'What number comes next?', visual: { type: 'numbers', items: [...shown, null] },
    answer: String(answer), options: typed ? undefined : numberOptions(rng, answer, [answer + shown[5] - shown[4], shown[5] + shown[1] - shown[0], shown[5] * 2, answer - 3, answer + 4]),
    explanation: `${s.why} So the next one is ${answer}.`, hint: s.hint, solutions: predictNext(shown).map(String),
  };
}

type GridRule = { min: number; f: (a: number, b: number) => number; why: string };
const GRID_RULES: GridRule[] = [
  { min: 1, f: (a, b) => a + b, why: 'In each row, the first two numbers add up to the third.' },
  { min: 1, f: (a, b) => a - b, why: 'In each row, the first number minus the second gives the third.' },
  { min: 3, f: (a, b) => a * b, why: 'In each row, the first two numbers multiply to give the third.' },
  { min: 5, f: (a, b) => 2 * a + b, why: 'In each row, double the first number and add the second.' },
  { min: 5, f: (a, b) => a + 2 * b, why: 'In each row, add the first number to double the second.' },
  { min: 6, f: (a, b) => a * b + 1, why: 'In each row, multiply the first two numbers, then add 1.' },
  { min: 6, f: (a, b) => a * b - a, why: 'In each row, multiply the first two numbers, then take away the first.' },
  { min: 7, f: (a, b) => a * a + b, why: 'In each row, square the first number and add the second.' },
  { min: 7, f: (a, b) => (a + b) * 2, why: 'In each row, add the first two numbers and double the result.' },
  { min: 99, f: (a, b) => a * b + b, why: '' },
  { min: 99, f: (a, b) => a * b - 1, why: '' },
  { min: 99, f: (a, b) => a * b - b, why: '' },
  { min: 99, f: (a, b) => a * b + a, why: '' },
  { min: 99, f: (a, b) => b - a, why: '' },
  { min: 99, f: (a, b) => 2 * a - b, why: '' },
  { min: 99, f: (a, b) => 2 * b - a, why: '' },
  { min: 99, f: (a, b) => a + b + 1, why: '' },
  { min: 99, f: (a, b) => a + b - 1, why: '' },
  { min: 99, f: (a, b) => 3 * a + b, why: '' },
  { min: 99, f: (a, b) => a + b * b, why: '' },
];

export function missingPuzzle(rng: Rng, d: number): Puzzle {
  if (rng.chance(0.55)) {
    const s = chooseRule(rng, d).make(rng, 7, d);
    const gap = rng.int(2, 5);
    const items = s.terms.map((x, i) => (i === gap ? null : x));
    const answer = s.terms[gap];
    return {
      kind: 'missing', rule: `missing:${s.rule}`, prompt: 'Which number is missing?', visual: { type: 'numbers', items },
      answer: String(answer), options: d >= 5 && rng.chance(0.4) ? undefined : numberOptions(rng, answer, [Math.round((s.terms[gap - 1] + s.terms[gap + 1]) / 2), s.terms[gap - 1] + 1, answer + 3, answer - 3]),
      explanation: `${s.why} So the missing number is ${answer}.`, hint: s.hint, solutions: fillGap(items).map(String),
    };
  }
  const rule = rng.weighted(GRID_RULES.filter((g) => g.min <= d && (d < 6 || g.min >= 3)), (g) => 1 + g.min);
  const rows = [0, 1, 2].map(() => {
    const b = rng.int(2, 6 + Math.floor(d / 2));
    const a = rule.f(1, 0) === 1 && rule.f(0, 1) === -1 ? b + rng.int(1, 12) : rng.int(2, 6 + Math.floor(d / 2));
    return [a, b, rule.f(a, b)];
  });
  const answer = rows[2][2];
  const rival = GRID_RULES.filter((g) => g.f(rows[0][0], rows[0][1]) === rows[0][2] && g.f(rows[1][0], rows[1][1]) === rows[1][2]).map((g) => g.f(rows[2][0], rows[2][1]));
  return {
    kind: 'missing', rule: `grid:${rule.why.slice(13, 60)}`, prompt: 'The rule is the same in every row. What’s missing?',
    visual: { type: 'grid', rows: rows.map((r, i) => (i === 2 ? [r[0], r[1], null] : r)) },
    answer: String(answer), options: numberOptions(rng, answer, [rows[2][0] + rows[2][1], rows[2][0] * rows[2][1], answer + rows[2][1], answer - 1]),
    explanation: `${rule.why} So ${rows[2][0]} and ${rows[2][1]} give ${answer}.`, hint: 'Test your rule on the first two rows before you use it on the last.', solutions: [...new Set(rival)].map(String),
  };
}

/* ---------- Odd number out ---------- */

const isPrime = (n: number) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
const digits = (n: number) => String(n).split('').map(Number);
const PROPS: { name: string; min: number; test: (n: number) => boolean; why: (odd: number) => string }[] = [
  { name: 'even', min: 1, test: (n) => n % 2 === 0, why: (o) => `The others are even. ${o} is odd.` },
  { name: 'odd', min: 1, test: (n) => n % 2 === 1, why: (o) => `The others are odd. ${o} is even.` },
  { name: 'fives', min: 1, test: (n) => n % 5 === 0, why: (o) => `The others are multiples of 5. ${o} isn’t.` },
  { name: 'threes', min: 3, test: (n) => n % 3 === 0, why: (o) => `The others are multiples of 3. ${o} isn’t.` },
  { name: 'squares', min: 3, test: (n) => Number.isInteger(Math.sqrt(n)), why: (o) => `The others are square numbers. ${o} isn’t.` },
  { name: 'sevens', min: 4, test: (n) => n % 7 === 0, why: (o) => `The others are multiples of 7. ${o} isn’t.` },
  { name: 'primes', min: 5, test: isPrime, why: (o) => `The others are prime. ${o} can be divided.` },
  { name: 'palindromes', min: 4, test: (n) => n > 10 && String(n) === [...String(n)].reverse().join(''), why: (o) => `The others read the same backwards. ${o} doesn’t.` },
  { name: 'digit sum 9', min: 6, test: (n) => digits(n).reduce((a, b) => a + b, 0) === 9, why: (o) => `In the others, the digits add up to 9. In ${o}, they don’t.` },
  { name: 'digit sum 10', min: 6, test: (n) => digits(n).reduce((a, b) => a + b, 0) === 10, why: (o) => `In the others, the digits add up to 10. In ${o}, they don’t.` },
  { name: 'triangular', min: 8, test: (n) => Number.isInteger(Math.sqrt(8 * n + 1)), why: (o) => `The others are triangular numbers (1, 3, 6, 10, 15…). ${o} isn’t.` },
  { name: 'powers of 2', min: 5, test: (n) => (n & (n - 1)) === 0, why: (o) => `The others are powers of 2. ${o} isn’t.` },
  { name: 'fours', min: 99, test: (n) => n % 4 === 0, why: () => '' },
  { name: 'one digit', min: 99, test: (n) => n < 10, why: () => '' },
  { name: 'three digits', min: 99, test: (n) => n >= 100, why: () => '' },
  { name: 'cubes', min: 99, test: (n) => Number.isInteger(Math.round(Math.cbrt(n) * 1e6) / 1e6), why: () => '' },
  { name: 'repeated digits', min: 99, test: (n) => new Set(digits(n)).size < digits(n).length, why: () => '' },
];

export function oddNumberPuzzle(rng: Rng, d: number): Puzzle {
  const prop = rng.weighted(PROPS.filter((p) => p.min <= d), (p) => 1 + p.min);
  const range = Array.from({ length: d <= 3 ? 60 : 130 }, (_, i) => i + 2);
  const good = rng.sample(range.filter(prop.test), 4);
  const odd = rng.pick(range.filter((n) => !prop.test(n)));
  const items = rng.shuffle([...good, odd]);
  // Any property that isolates one number, either way round, is a rival answer.
  const singled = new Set<number>();
  for (const p of PROPS) {
    const yes = items.filter(p.test);
    if (yes.length === 4) singled.add(items.find((n) => !p.test(n))!);
    if (yes.length === 1) singled.add(yes[0]);
  }
  return {
    kind: 'odd', rule: `odd:${prop.name}`, prompt: 'Four of these share a secret. Which one doesn’t belong?', visual: { type: 'none' },
    options: items.map((n) => ({ id: String(n), label: String(n) })), answer: String(odd), explanation: prop.why(odd),
    hint: 'Try dividing them, then look at the digits themselves.', solutions: [...singled].map(String),
  };
}
