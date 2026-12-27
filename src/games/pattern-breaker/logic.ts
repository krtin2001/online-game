import type { Rng } from '@/engines/rng';
import { numberOptions } from './numbers';
import type { Puzzle } from './types';

const permutations = <T,>(xs: T[]): T[][] => (xs.length <= 1 ? [xs] : xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p])));
const NAMES = ['Ava', 'Ben', 'Cleo', 'Dev', 'Ella', 'Finn', 'Gia', 'Hugo', 'Iris', 'Jude', 'Kai', 'Luna', 'Milo', 'Nia', 'Omar', 'Pia', 'Ravi', 'Suki', 'Theo', 'Uma'];

/**
 * Add clues that are true of the hidden answer until exactly one arrangement is
 * left, then drop any clue that turns out not to be needed.
 */
function clueSet<W>(rng: Rng, worlds: W[], truth: W, pool: { text: string; test: (w: W) => boolean }[]) {
  let chosen: typeof pool = [];
  for (const c of rng.shuffle(pool.filter((p) => p.test(truth)))) {
    const before = worlds.filter((w) => chosen.every((x) => x.test(w))).length;
    if (before === 1) break;
    if (worlds.filter((w) => [...chosen, c].every((x) => x.test(w))).length < before) chosen.push(c);
  }
  for (const c of [...chosen]) {
    const rest = chosen.filter((x) => x !== c);
    if (worlds.filter((w) => rest.every((x) => x.test(w))).length === 1) chosen = rest;
  }
  return { clues: chosen, left: worlds.filter((w) => chosen.every((x) => x.test(w))) };
}

function ordering(rng: Rng, d: number): Puzzle {
  const n = d <= 3 ? 3 : d <= 7 ? 4 : 5;
  const names = rng.sample(NAMES, n);
  const setting = rng.pick([
    { intro: 'finished a race', before: 'finished before', next: 'finished right after', first: 'won', last: 'came last', q: (o: string) => `Who finished ${o}?` },
    { intro: 'are standing in a queue', before: 'is somewhere ahead of', next: 'is directly behind', first: 'is at the front', last: 'is at the back', q: (o: string) => `Who is ${o} in the queue?` },
    { intro: 'arrived at a party', before: 'arrived earlier than', next: 'was the next to arrive after', first: 'arrived first', last: 'arrived last', q: (o: string) => `Who arrived ${o}?` },
  ]);
  const worlds = permutations(names);
  const truth = rng.pick(worlds);
  const pos = (w: string[], x: string) => w.indexOf(x);
  const pool = names.flatMap((a) => [
    ...names.filter((b) => b !== a).flatMap((b) => [
      { text: `${a} ${setting.before} ${b}.`, test: (w: string[]) => pos(w, a) < pos(w, b) },
      { text: `${a} ${setting.next} ${b}.`, test: (w: string[]) => pos(w, a) === pos(w, b) + 1 },
    ]),
    { text: `It isn’t true that ${a} ${setting.first}.`, test: (w: string[]) => pos(w, a) !== 0 },
    { text: `It isn’t true that ${a} ${setting.last}.`, test: (w: string[]) => pos(w, a) !== n - 1 },
  ]);
  const { clues, left } = clueSet(rng, worlds, truth, pool);
  const i = rng.int(0, n - 1);
  const word = ['first', 'second', 'third', 'fourth', 'fifth'];
  return { kind: 'logic', rule: `order:${n}`, prompt: setting.q(i === n - 1 ? 'last' : word[i]), visual: { type: 'statements', lines: [`${names.slice(0, -1).join(', ')} and ${names[n - 1]} ${setting.intro}.`, ...clues.map((c) => c.text)] },
    options: names.map((x) => ({ id: x, label: x })), answer: truth[i], explanation: `The only order that fits every clue is ${truth.join(', ')}.`, hint: 'Start with the clue that puts two people side by side, or rules out an end.',
    solutions: [...new Set(left.map((w) => w[i]))] };
}

function liars(rng: Rng, d: number): Puzzle {
  const n = d <= 5 ? 3 : 4;
  const names = rng.sample(NAMES, n);
  const worlds = Array.from({ length: 2 ** n }, (_, m) => names.map((_, i) => Boolean(m & (1 << i))));
  type Claim = { by: number; text: string; test: (w: boolean[]) => boolean };
  const claims: Claim[] = names.map((_, i) => {
    const others = names.map((_, j) => j).filter((j) => j !== i);
    const [a, b] = rng.sample(others, 2);
    return rng.pick<() => Claim>([
      () => ({ by: i, text: `${names[a]} is lying.`, test: (w) => !w[a] }),
      () => ({ by: i, text: `${names[a]} is telling the truth.`, test: (w) => w[a] }),
      () => ({ by: i, text: `Exactly one of us is lying.`, test: (w) => w.filter((x) => !x).length === 1 }),
      () => ({ by: i, text: `${names[a]} and ${names[b]} are both lying.`, test: (w) => !w[a] && !w[b] }),
      () => ({ by: i, text: `At least one of ${names[a]} and ${names[b]} is truthful.`, test: (w) => w[a] || w[b] }),
    ])();
  });
  const fits = worlds.filter((w) => claims.every((c) => w[c.by] === c.test(w)));
  const truthful = fits.length === 1 ? names.filter((_, i) => fits[0][i]) : [];
  const ok = truthful.length === 1;
  return { kind: 'logic', rule: `liars:${n}`, prompt: 'Each person always lies or always tells the truth. Who is the only truthful one?', visual: { type: 'statements', lines: claims.map((c) => `${names[c.by]}: “${c.text}”`) },
    options: names.map((x) => ({ id: x, label: x })), answer: truthful[0] ?? '', explanation: `If ${truthful[0]} is truthful and the rest are lying, every statement fits. Any other combination contradicts itself.`, hint: 'Suppose one person is truthful, then see whether their statement breaks anything.', solutions: ok ? truthful : [] };
}

function matching(rng: Rng, d: number): Puzzle {
  const n = d <= 6 ? 3 : 4;
  const names = rng.sample(NAMES, n);
  const topic = rng.pick([
    { things: ['a cat', 'a parrot', 'a tortoise', 'a rabbit', 'a goldfish'], owns: 'has', no: 'doesn’t have', q: 'Who has' },
    { things: ['tea', 'cocoa', 'lemonade', 'coffee', 'a milkshake'], owns: 'ordered', no: 'didn’t order', q: 'Who ordered' },
    { things: ['the piano', 'the drums', 'the violin', 'the flute', 'the harp'], owns: 'plays', no: 'doesn’t play', q: 'Who plays' },
    { things: ['a red hat', 'a blue hat', 'a green hat', 'a yellow hat', 'a purple hat'], owns: 'is wearing', no: 'isn’t wearing', q: 'Who is wearing' },
  ]);
  const things = rng.sample(topic.things, n);
  const worlds = permutations(things);
  const truth = rng.pick(worlds);
  const pool = names.flatMap((a, i) => things.flatMap((x) => [
    { text: `${a} ${topic.no} ${x}.`, test: (w: string[]) => w[i] !== x },
    ...names.slice(i + 1).map((b, k) => ({ text: `Either ${a} or ${b} ${topic.owns} ${x}.`, test: (w: string[]) => w[i] === x || w[i + 1 + k] === x })),
  ]));
  const { clues, left } = clueSet(rng, worlds, truth, pool);
  const ask = rng.int(0, n - 1);
  return { kind: 'logic', rule: `match:${n}:${topic.owns}`, prompt: `${topic.q} ${truth[ask]}?`, visual: { type: 'statements', lines: [`${names.slice(0, -1).join(', ')} and ${names[n - 1]} each ${topic.owns === 'is wearing' ? 'wear' : topic.owns === 'has' ? 'have' : topic.owns === 'plays' ? 'play' : 'ordered'} one of these: ${things.join(', ')}. No two are the same.`, ...clues.map((c) => c.text)] },
    options: names.map((x) => ({ id: x, label: x })), answer: names[ask], explanation: `Only one arrangement works: ${names.map((x, i) => `${x} ${topic.owns} ${truth[i]}`).join(', ')}.`, hint: 'Cross off what each person can’t have. Someone will soon have one choice left.',
    solutions: [...new Set(left.map((w) => names[w.indexOf(truth[ask])]))] };
}

export const logicPuzzle = (rng: Rng, d: number): Puzzle => rng.pick(d <= 2 ? [ordering, matching] : [ordering, matching, liars])(rng, d);

/* ---------- Mathematical reasoning ---------- */

const SYMBOLS = ['★', '●', '▲', '♥', '◆', '☾'];

function symbolSums(rng: Rng, d: number): Puzzle {
  const three = d >= 4;
  const [A, B, C] = rng.sample(SYMBOLS, 3);
  const max = d <= 3 ? 9 : 14;
  const [a, b, c] = [rng.int(2, max), rng.int(1, max), rng.int(1, max)];
  const lines = [[A, '+', A, '=', String(2 * a)], [A, '+', B, '=', String(a + b)]];
  if (three) lines.push([B, '+', C, '+', C, '=', String(b + 2 * c)]);
  const finalQ = three ? rng.pick([
    { t: [C, '+', A], f: (x: number, _: number, z: number) => z + x }, { t: [A, '+', B, '+', C], f: (x: number, y: number, z: number) => x + y + z }, { t: [B, '×', C], f: (_: number, y: number, z: number) => y * z }, { t: [A, '+', B, '×', C], f: (x: number, y: number, z: number) => x + y * z },
  ]) : rng.pick([{ t: [B, '+', B, '+', A], f: (x: number, y: number) => 2 * y + x }, { t: [A, '×', B], f: (x: number, y: number) => x * y }, { t: [B, '+', B], f: (_: number, y: number) => 2 * y }]);
  const answer = finalQ.f(a, b, c);
  const sols = new Set<string>();
  for (let x = 0; x <= 40; x++) for (let y = 0; y <= 40; y++) for (let z = 0; z <= (three ? 40 : 0); z++)
    if (2 * x === 2 * a && x + y === a + b && (!three || y + 2 * z === b + 2 * c)) sols.add(String(finalQ.f(x, y, z)));
  const times = finalQ.t.includes('×') && finalQ.t.includes('+');
  return { kind: 'math', rule: `symbols:${finalQ.t.map((t) => (SYMBOLS.includes(t) ? 'x' : t)).join('')}${three}`, prompt: 'Each symbol stands for a number. What’s the total?', visual: { type: 'equations', lines: [...lines, [...finalQ.t, '=', '?']] },
    answer: String(answer), options: d >= 6 ? undefined : numberOptions(rng, answer, [times ? (a + b) * c : answer + a, a + b + c, answer + b, answer - b]),
    explanation: `${A} is ${a}, ${B} is ${b}${three ? ` and ${C} is ${c}` : ''}. That makes ${answer}.${times ? ' Remember that multiplying comes first.' : ''}`, hint: 'The first line gives you one symbol straight away.', solutions: [...sols] };
}

function pyramid(rng: Rng, d: number): Puzzle {
  const size = d <= 4 ? 3 : 4;
  const base = Array.from({ length: size }, () => rng.int(1, 6 + d));
  const rows = [base];
  while (rows[0].length > 1) rows.unshift(rows[0].slice(1).map((x, i) => x + rows[0][i]));
  // Easy: find the top. Hard: find a hidden base brick by working backwards.
  const hideBase = d >= 3 && rng.chance(0.6);
  const k = rng.int(0, size - 1);
  const shown: (number | null)[][] = rows.map((r) => r.map(() => null));
  shown[size - 1] = base.map((x, i) => (hideBase && i === k ? null : x));
  if (hideBase) shown[0] = [rows[0][0]];
  else if (size === 4) shown[1] = shown[1].map(() => null);
  const answer = hideBase ? base[k] : rows[0][0];
  const binom = size === 3 ? [1, 2, 1] : [1, 3, 3, 1];
  const sols: string[] = [];
  for (let v = 0; v < 300; v++) {
    const b = hideBase ? base.map((x, i) => (i === k ? v : x)) : base;
    const top = b.reduce((s, x, i) => s + x * binom[i], 0);
    if (hideBase ? top === rows[0][0] : top === v) sols.push(String(v));
  }
  return { kind: 'math', rule: `pyramid:${size}:${hideBase ? 'base' : 'top'}`, prompt: `Each brick is the sum of the two below it. What’s the ${hideBase ? 'missing brick at the bottom' : 'top brick'}?`, visual: { type: 'pyramid', rows: shown },
    answer: String(answer), options: numberOptions(rng, answer, [answer + 2, answer - 2, answer + 3, answer + base[0], base.reduce((a, b) => a + b, 0)]),
    explanation: `The full pyramid, from the top: ${rows.map((r) => r.join(', ')).join(' / ')}.`, hint: hideBase ? 'Call the missing brick x and build upwards.' : 'Work upwards, one row at a time.', solutions: sols };
}

const OPS: Record<string, (a: number, b: number) => number> = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => a / b };

function operators(rng: Rng, d: number): Puzzle {
  const [a, b, c] = [rng.int(2, 12), rng.int(2, 9), rng.int(2, 9)];
  // Brackets keep the order of working explicit.
  const evalPair = (x: string, y: string) => OPS[y](OPS[x](a, b), c);
  const pairs = Object.keys(OPS).flatMap((x) => Object.keys(OPS).map((y) => [x, y] as const)).filter(([x, y]) => Number.isInteger(OPS[x](a, b)) && Number.isInteger(evalPair(x, y)) && evalPair(x, y) >= 0);
  const [x, y] = rng.pick(pairs.filter(([p, q]) => d > 3 || (p !== '÷' && q !== '÷')));
  const total = evalPair(x, y);
  const id = (p: readonly string[]) => p.join(' ');
  const wrong = rng.sample(Object.keys(OPS).flatMap((p) => Object.keys(OPS).map((q) => [p, q])).filter((p) => id(p) !== id([x, y])), 3);
  const options = rng.shuffle([[x, y], ...wrong]).map((p) => ({ id: id(p), label: `${p[0]}  then  ${p[1]}` }));
  return { kind: 'math', rule: `operators:${x}${y}`, prompt: 'Which two signs make this true?', visual: { type: 'equations', lines: [['(', String(a), '?', String(b), ')', '?', String(c), '=', String(total)]] }, options, answer: id([x, y]),
    explanation: `(${a} ${x} ${b}) ${y} ${c} = ${total}.`, hint: 'Is the total bigger or smaller than you’d expect from adding?',
    solutions: options.filter((o) => { const [p, q] = o.id.split(' '); return Math.abs(evalPair(p, q) - total) < 1e-9; }).map((o) => o.id) };
}

function balance(rng: Rng, d: number): Puzzle {
  const [A, B, C] = rng.sample(SYMBOLS, 3);
  const [m, k] = [rng.int(2, d <= 4 ? 3 : 4), rng.int(2, d <= 4 ? 3 : 5)];
  const q = rng.int(1, 3);
  const answer = m * k * q;
  const many = (s: string, n: number) => Array.from({ length: n }, () => s);
  const cap = answer <= 40;
  return { kind: 'math', rule: `balance:${m}${k}${q}`, prompt: `How many ${C} balance ${q === 1 ? 'one' : q === 2 ? 'two' : 'three'} ${A}?`, visual: { type: 'equations', lines: [[A, '=', ...many(B, m)], [B, '=', ...many(C, k)], [...many(A, q), '=', '?', C]] },
    answer: String(answer), options: numberOptions(rng, answer, [m + k, m * k, (m + k) * q, answer + k, answer + m]),
    explanation: `One ${A} is ${m} ${B}, and each ${B} is ${k} ${C}. So ${q === 1 ? 'one' : q} ${A} is ${q > 1 ? `${q} × ` : ''}${m} × ${k} = ${answer} ${C}.`, hint: `First work out one ${A} in ${C}.`, solutions: cap ? [String(m * k * q)] : [] };
}

function ages(rng: Rng, d: number): Puzzle {
  const [x, y] = rng.sample(NAMES, 2);
  const k = rng.int(2, d <= 5 ? 3 : 4), young = rng.int(3, 12), later = rng.int(2, 10);
  const old = k * young;
  const askSum = rng.chance(0.5);
  const answer = askSum ? old + young + 2 * later : old + later;
  const sols = new Set<string>();
  for (let a = 1; a < 80; a++) for (let b = 1; b < 80; b++) if (a === k * b && a + b === old + young) sols.add(String(askSum ? a + b + 2 * later : a + later));
  return { kind: 'math', rule: `ages:${k}:${askSum}`, prompt: askSum ? `In ${later} years, what will their ages add up to?` : `How old will ${x} be in ${later} years?`, visual: { type: 'statements', lines: [`${x} is ${k === 2 ? 'twice' : k === 3 ? 'three times' : 'four times'} as old as ${y}.`, `Their ages add up to ${old + young}.`] },
    answer: String(answer), options: d >= 6 ? undefined : numberOptions(rng, answer, [old, old + young + later, young + later, answer + later]), explanation: `${y} is ${young} and ${x} is ${old}. ${askSum ? `In ${later} years both have aged, so add ${later} twice: ${answer}.` : `Add ${later} to get ${answer}.`}`, hint: `Split the total into ${k + 1} equal parts.`, solutions: [...sols] };
}

export const mathPuzzle = (rng: Rng, d: number): Puzzle => rng.pick(d <= 2 ? [symbolSums, pyramid, balance] : [symbolSums, pyramid, operators, balance, ages])(rng, d);
