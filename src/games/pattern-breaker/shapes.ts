import type { Rng } from '@/engines/rng';
import type { Figure, Glyph, Option, Puzzle, ShapeName, Tile } from './types';

/** Shapes whose rotation is visible at every 90° step. */
const POINTED: ShapeName[] = ['triangle', 'arrow', 'moon', 'heart'];
const ALL: ShapeName[] = ['circle', 'square', 'triangle', 'diamond', 'star', 'hexagon', 'heart', 'arrow', 'moon'];
const ROUND: ShapeName[] = ALL.filter((s) => !POINTED.includes(s));

/** Rotation is ignored on shapes where it can't be seen. */
export const glyphKey = (g: Glyph): string =>
  g.type === 'tile' ? `t${g.cells.join('')}` : `${g.shape}|${g.colour}|${POINTED.includes(g.shape) ? g.rotation % 360 : 0}|${g.count}|${g.filled}`;

const COLOURS = ['pink', 'purple', 'gold', 'teal'];

/* ---------- 3×3 tile transformations ---------- */

type Op = { id: string; label: string; f: (c: number[]) => number[] };
const at = (r: number, c: number) => r * 3 + c;
const remap = (src: (r: number, c: number) => [number, number]) => (cells: number[]) =>
  cells.map((_, i) => { const [r, c] = src(Math.floor(i / 3), i % 3); return cells[at(r, c)]; });
const SPATIAL: Op[] = [
  { id: 'cw', label: 'a quarter turn clockwise', f: remap((r, c) => [2 - c, r]) },
  { id: 'half', label: 'a half turn', f: remap((r, c) => [2 - r, 2 - c]) },
  { id: 'ccw', label: 'a quarter turn anticlockwise', f: remap((r, c) => [c, 2 - r]) },
  { id: 'mirror', label: 'a left–right mirror flip', f: remap((r, c) => [r, 2 - c]) },
  { id: 'flip', label: 'an upside-down mirror flip', f: remap((r, c) => [2 - r, c]) },
];
const COLOURING: Op[] = [
  { id: 'swap12', label: 'pink and purple swap places', f: (c) => c.map((x) => (x === 1 ? 2 : x === 2 ? 1 : x)) },
  { id: 'invert', label: 'empty squares fill with pink, and filled ones empty', f: (c) => c.map((x) => (x ? 0 : 1)) },
];
const tile = (cells: number[]): Tile => ({ type: 'tile', cells });
const key = (c: number[]) => c.join('');

/** A tile that looks different under every rotation and reflection. */
function lopsided(rng: Rng, colours: number): number[] {
  for (;;) {
    const n = rng.int(3, 5);
    const on = new Set(rng.sample([0, 1, 2, 3, 4, 5, 6, 7, 8], n));
    const cells = Array.from({ length: 9 }, (_, i) => (on.has(i) ? rng.int(1, colours) : 0));
    const views = SPATIAL.map((o) => key(o.f(cells)));
    if (new Set([...views, key(cells)]).size === 6 && (colours === 1 || (cells.includes(1) && cells.includes(2)))) return cells;
  }
}

function glyphOptions(rng: Rng, answer: Glyph, pool: Glyph[], n = 4): { options: Option[]; answer: string } | null {
  const seen = new Set([glyphKey(answer)]);
  const wrong: Glyph[] = [];
  for (const g of rng.shuffle(pool)) {
    if (wrong.length === n - 1) break;
    if (!seen.has(glyphKey(g))) { seen.add(glyphKey(g)); wrong.push(g); }
  }
  if (wrong.length < n - 1) return null;
  const all = rng.shuffle([answer, ...wrong]);
  return { options: all.map((glyph, i) => ({ id: 'abcdef'[i], glyph })), answer: 'abcdef'[all.indexOf(answer)] };
}

const matching = (options: Option[], ok: (g: Glyph) => boolean) => options.filter((o) => ok(o.glyph!)).map((o) => o.id);
const broken = (kind: Puzzle['kind']): Puzzle => ({ kind, rule: 'invalid', prompt: '', visual: { type: 'none' }, answer: '', explanation: '', hint: '', solutions: [] });

/* ---------- Symbol transformations: A is to B as C is to ? ---------- */

export function transformPuzzle(rng: Rng, d: number): Puzzle {
  const twoStep = d >= 6;
  const colours = d >= 3 ? 2 : 1;
  const moves: Op[][] = [
    ...SPATIAL.map((o) => [o]),
    ...(colours === 1 ? [[COLOURING[1]]] : [[COLOURING[0]]]),
    ...(twoStep ? SPATIAL.map((o) => [o, colours === 1 ? COLOURING[1] : COLOURING[0]]) : []),
  ];
  const run = (ops: Op[], c: number[]) => ops.reduce((x, o) => o.f(x), c);
  const chosen = rng.pick(twoStep ? moves.slice(-SPATIAL.length) : moves);
  const examples = Array.from({ length: d <= 4 ? 2 : 1 }, () => lopsided(rng, colours));
  const from = lopsided(rng, colours);
  const answer = tile(run(chosen, from));
  const opts = glyphOptions(rng, answer, moves.map((m) => tile(run(m, from))));
  if (!opts) return broken('transform');
  // Any move that explains the examples is a rival; all must agree on the answer.
  const rivals = moves.filter((m) => examples.every((e) => key(run(m, e)) === key(run(chosen, e)))).map((m) => key(run(m, from)));
  return {
    kind: 'transform', rule: `transform:${chosen.map((o) => o.id).join('+')}`, prompt: 'The same change happens each time. What does the last tile become?',
    visual: { type: 'analogy', pairs: examples.map((e) => [tile(e), tile(run(chosen, e))]), from: tile(from) }, ...opts,
    explanation: `What happens: ${chosen.map((o) => o.label).join(', and then ')}.`,
    hint: chosen.length > 1 ? 'Two things change at once. Track the shape first, then the colours.' : chosen.every((o) => COLOURING.includes(o)) ? 'Nothing moves. Watch what happens to the colours.' : 'Pick one corner square and follow where it goes.',
    solutions: matching(opts.options, (g) => g.type === 'tile' && rivals.includes(key(g.cells))),
  };
}

/* ---------- Shape sequences: attributes cycling at different speeds ---------- */

export function shapePuzzle(rng: Rng, d: number): Puzzle {
  if (rng.chance(0.3)) {
    // A tile that turns by the same amount each step.
    const op = rng.pick(d <= 3 ? SPATIAL.slice(0, 1) : [SPATIAL[0], SPATIAL[2]]);
    const frames = [lopsided(rng, d >= 4 ? 2 : 1)];
    while (frames.length < 6) frames.push(op.f(frames[frames.length - 1]));
    const answer = tile(frames[5]);
    const opts = glyphOptions(rng, answer, [...SPATIAL.map((o) => tile(o.f(frames[5]))), tile(COLOURING[0].f(frames[5]))]);
    if (!opts) return broken('shapes');
    return { kind: 'shapes', rule: `turning:${op.id}`, prompt: 'What comes next?', visual: { type: 'glyphs', items: [...frames.slice(0, 5).map(tile), null] }, ...opts,
      explanation: `Each tile is ${op.label} from the one before.`, hint: 'Follow one coloured square from tile to tile.', solutions: matching(opts.options, (g) => g.type === 'tile' && key(g.cells) === key(op.f(frames[4]))) };
  }
  const n = 6;
  const active = rng.sample(['shape', 'colour', 'count', 'rotation', 'filled'] as const, d <= 2 ? 1 : d <= 5 ? 2 : 3);
  const pointed = active.includes('rotation');
  const base: Figure = { type: 'figure', shape: rng.pick(pointed ? POINTED : ROUND), colour: rng.int(0, 3), rotation: 0, count: 1, filled: true };
  const shapes = rng.sample(pointed ? POINTED : ALL, rng.int(2, 3));
  const colours = rng.sample([0, 1, 2, 3], shapes.length === 2 ? 3 : 2);
  const turn = rng.pick([90, 270]);
  const counts = rng.pick([[1, 2, 3], [3, 2, 1], [1, 2], [2, 4]]);
  const frame = (i: number): Figure => ({
    ...base,
    shape: active.includes('shape') ? shapes[i % shapes.length] : base.shape,
    colour: active.includes('colour') ? colours[i % colours.length] : base.colour,
    count: active.includes('count') ? counts[i % counts.length] : base.count,
    rotation: active.includes('rotation') ? (i * turn) % 360 : 0,
    filled: active.includes('filled') ? i % 2 === 0 : true,
  });
  const frames = Array.from({ length: n + 1 }, (_, i) => frame(i));
  const answer = frames[n];
  const near: Figure[] = [
    ...frames.slice(0, n), ...shapes.map((shape) => ({ ...answer, shape })), ...colours.map((colour) => ({ ...answer, colour })), ...counts.map((count) => ({ ...answer, count })),
    { ...answer, filled: !answer.filled }, { ...answer, rotation: (answer.rotation + 90) % 360 }, { ...answer, rotation: (answer.rotation + 180) % 360 }, { ...answer, colour: (answer.colour + 1) % 4 },
  ];
  const opts = glyphOptions(rng, answer, near);
  if (!opts) return broken('shapes');
  const why = {
    shape: `the shape cycles through ${shapes.join(', ')}`,
    colour: `the colour cycles through ${colours.map((c) => COLOURS[c]).join(', ')}`,
    count: `the number of shapes cycles through ${counts.join(', ')}`,
    rotation: `it turns ${turn === 90 ? 'clockwise' : 'anticlockwise'} by a quarter each time`,
    filled: 'solid and outline take turns',
  };
  // Every cycle has length ≤ 4 and six frames are shown, so each attribute repeats before the gap.
  const ok = (['shape', 'colour', 'count', 'rotation', 'filled'] as const).every((a) => {
    const seq = frames.slice(0, n).map((f) => f[a]);
    const periods = [1, 2, 3, 4].filter((p) => seq.every((x, i) => i < p || x === seq[i - p]));
    return new Set(periods.map((p) => seq[n - p])).size === 1;
  });
  return { kind: 'shapes', rule: `cycle:${[...active].sort().join('+')}`, prompt: 'What comes next?', visual: { type: 'glyphs', items: [...frames.slice(0, n), null] }, ...opts,
    explanation: `${active.map((a) => why[a]).join('; ').replace(/^./, (c) => c.toUpperCase())}.`, hint: active.length > 1 ? `${active.length} things are changing. Follow them one at a time.` : 'Say the pattern out loud.',
    solutions: ok ? matching(opts.options, (g) => glyphKey(g) === glyphKey(answer)) : [] };
}

/* ---------- Visual matrices ---------- */

type Attr = 'shape' | 'colour' | 'count' | 'rotation';

export function matrixPuzzle(rng: Rng, d: number): Puzzle {
  const active = rng.sample<Attr>(['shape', 'colour', 'count', 'rotation'], d <= 3 ? 2 : d <= 7 ? 3 : 4);
  const pointed = active.includes('rotation');
  const values: Record<Attr, (string | number)[]> = {
    shape: rng.sample(pointed ? POINTED : ALL, 3), colour: rng.sample([0, 1, 2, 3], 3), count: [1, 2, 3], rotation: rng.pick([[0, 90, 180], [0, 270, 180]]),
  };
  // row: fixed along a row · col: fixed down a column · latin: each value once per row and column.
  const rules = active.map((attr, i) => ({ attr, rule: i === 0 ? 'row' as const : i === 1 ? 'col' as const : 'latin' as const }));
  if (d >= 5 && rng.chance(0.5)) rules[0] = { ...rules[0], rule: 'latin' } as unknown as (typeof rules)[0];
  const dir = rng.pick([1, 2]);
  const cell = (r: number, c: number): Figure => {
    const f: Figure = { type: 'figure', shape: pointed ? (values.shape[0] as ShapeName) : 'circle', colour: 1, rotation: 0, count: 1, filled: true };
    rules.forEach(({ attr, rule }, i) => {
      const k = rule === 'row' ? r : rule === 'col' ? c : (r * (i % 2 ? dir : 3 - dir) + c) % 3;
      (f as unknown as Record<string, unknown>)[attr] = values[attr][k];
    });
    return f;
  };
  const cells = Array.from({ length: 9 }, (_, i) => cell(Math.floor(i / 3), i % 3));
  const answer = cells[8];
  const pool = active.flatMap((attr) => values[attr].map((v) => ({ ...answer, [attr]: v }) as Figure)).concat(cells.slice(4, 8));
  const opts = glyphOptions(rng, answer, pool, d >= 6 ? 6 : 4);
  if (!opts) return broken('visual');
  const name: Record<Attr, string> = { shape: 'Shape', colour: 'Colour', count: 'Number', rotation: 'Direction' };
  const says = { row: 'stays the same along each row', col: 'stays the same down each column', latin: 'never repeats within a row or a column' };
  // Re-solve each attribute from the eight visible cells, without using the generator.
  const deduce = (attr: Attr): Set<unknown> => {
    const v = (r: number, c: number) => cells[r * 3 + c][attr];
    const out = new Set<unknown>();
    const rows = [0, 1, 2], full = [0, 1];
    if (full.every((r) => v(r, 0) === v(r, 1) && v(r, 1) === v(r, 2)) && v(2, 0) === v(2, 1)) out.add(v(2, 0));
    if (full.every((c) => v(0, c) === v(1, c) && v(1, c) === v(2, c)) && v(0, 2) === v(1, 2)) out.add(v(0, 2));
    if (full.every((r) => new Set(rows.map((c) => v(r, c))).size === 3) && full.every((c) => new Set(rows.map((r) => v(r, c))).size === 3)) {
      const missing = rows.map((c) => v(0, c)).filter((x) => x !== v(2, 0) && x !== v(2, 1));
      if (missing.length === 1) out.add(missing[0]);
    }
    return out;
  };
  const deduced = (['shape', 'colour', 'count', 'rotation'] as Attr[]).map((a) => [a, deduce(a)] as const);
  return { kind: 'visual', rule: `matrix:${rules.map((r) => `${r.attr}-${r.rule}`).sort().join('+')}`, prompt: 'Which one completes the grid?', visual: { type: 'matrix', cells: [...cells.slice(0, 8), null] }, ...opts,
    explanation: rules.map(({ attr, rule }) => `${name[attr]} ${says[rule]}.`).join(' '), hint: `Look at ${active.map((a) => name[a].toLowerCase()).join(', then ')}. Take them one at a time.`,
    solutions: deduced.every(([, s]) => s.size === 1) ? matching(opts.options, (g) => g.type === 'figure' && deduced.every(([a, s]) => s.has(g[a]))) : [] };
}

/* ---------- Odd shape out ---------- */

export function oddShapePuzzle(rng: Rng, d: number): Puzzle {
  if (d >= 4 && rng.chance(0.5)) {
    // Four rotations of one tile, plus an impostor that's been mirrored.
    const base = lopsided(rng, d >= 7 ? 2 : 1);
    const turns = [base, ...SPATIAL.slice(0, 3).map((o) => o.f(base))];
    const mirror = SPATIAL[3].f(rng.pick(turns));
    const items = rng.shuffle([...turns, mirror]);
    const options = items.map((c, i) => ({ id: 'abcde'[i], glyph: tile(c) }));
    const spins = (c: number[]) => new Set([key(c), ...SPATIAL.slice(0, 3).map((o) => key(o.f(c)))]);
    const lonely = options.filter((o) => { const s = spins((o.glyph as Tile).cells); return items.filter((x) => s.has(key(x))).length === 1; });
    return { kind: 'odd', rule: 'odd:mirror', prompt: 'Four of these are the same tile, turned. Which one is an impostor?', visual: { type: 'none' }, options, answer: 'abcde'[items.indexOf(mirror)],
      explanation: 'Four tiles can be turned to match each other. The impostor is a mirror image, so no amount of turning will do it.', hint: 'Turn each one in your head until its longest line faces up.', solutions: lonely.map((o) => o.id) };
  }
  const attr = rng.pick(['shape', 'colour', 'count', 'filled'] as const);
  const pick = (): Figure => ({ type: 'figure', shape: rng.pick(ROUND), colour: rng.int(0, 3), rotation: 0, count: rng.int(1, 3), filled: rng.chance(0.5) });
  const common = pick();
  const figs = Array.from({ length: 5 }, (_, i) => {
    const f = pick();
    if (i < 4) return { ...f, [attr]: common[attr] } as Figure;
    while (f[attr] === common[attr]) Object.assign(f, { [attr]: pick()[attr] });
    return f;
  });
  const odd = figs[4];
  const items = rng.shuffle(figs);
  const options = items.map((glyph, i) => ({ id: 'abcde'[i], glyph }));
  // An attribute singles out an item if four agree and one doesn't, or if one is unique while the rest pair up.
  const singled = new Set<string>();
  for (const a of ['shape', 'colour', 'count', 'filled'] as const) {
    const groups = new Map<unknown, number[]>();
    items.forEach((f, i) => groups.set(f[a], [...(groups.get(f[a]) ?? []), i]));
    const singles = [...groups.values()].filter((g) => g.length === 1);
    if (singles.length === 1) singled.add('abcde'[singles[0][0]]);
  }
  const what = { shape: 'the same shape', colour: 'the same colour', count: 'the same number of shapes', filled: common.filled ? 'solid' : 'outlines' }[attr];
  return { kind: 'odd', rule: `odd:${attr}`, prompt: 'Four of these share something. Which one doesn’t belong?', visual: { type: 'none' }, options, answer: 'abcde'[items.indexOf(odd)],
    explanation: `The others are all ${what}.`.replace('are all the same', 'all have the same'), hint: 'Check shape, colour, number and outline, one at a time.', solutions: new Set(figs.map(glyphKey)).size === 5 ? [...singled] : [] };
}
