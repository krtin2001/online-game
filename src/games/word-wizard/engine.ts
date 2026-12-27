import type { ChallengeEngine } from '@/engines/challenge';
import { Rng } from '@/engines/rng';
import { CATEGORIES } from '@/data/words/categories';
import { COMMON, VALID, isValidWord, wordsOfLength } from '@/data/words/dictionary';
import { GRAPH_WORDS, distancesFrom, edgeBetween, neighbours, type Edge } from '@/data/words/graph';
import { RIDDLES } from '@/data/words/riddles';

export type WordMode = 'association' | 'ladder' | 'guess' | 'category' | 'hidden';

export interface AssociationChallenge { mode: 'association'; start: string; target: string; par: number; moves: number; key: string }
export interface LadderChallenge { mode: 'ladder'; start: string; target: string; par: number; path: string[] }
export interface GuessChallenge { mode: 'guess'; word: string; kind: string; clues: string[] }
export type CategoryRule =
  | { type: 'list'; list: string; initials?: string }
  | { type: 'starts'; text: string }
  | { type: 'ends'; text: string }
  | { type: 'contains'; text: string }
  | { type: 'length'; length: number; initial: string };
export interface CategoryChallenge { mode: 'category'; label: string; rule: CategoryRule; goal: number; examples: string[]; total: number }
export interface HiddenChallenge { mode: 'hidden'; word: string; tries: number; clues: string[] }
export type WordChallenge = AssociationChallenge | LadderChallenge | GuessChallenge | CategoryChallenge | HiddenChallenge;

/* ---------- Word association ---------- */

const CONNECTED = [...distancesFrom('sun').keys()].filter((w) => neighbours(w).length >= 2);

function association(rng: Rng, difficulty: number): AssociationChallenge {
  const par = difficulty <= 3 ? 2 : difficulty <= 5 ? 3 : difficulty <= 8 ? 4 : 5;
  const start = rng.pick(CONNECTED);
  const dist = distancesFrom(start);
  const targets = CONNECTED.filter((w) => dist.get(w) === par);
  const target = targets.length ? rng.pick(targets) : start;
  return { mode: 'association', start, target, par, moves: par + (difficulty <= 3 ? 4 : 3), key: rng.int(0, 1e9).toString(36) };
}

export interface AssociationOption { word: string; edge: Edge | null }

/**
 * The tiles offered at one step. At least one always leads closer to the
 * target, so no position is a dead end. Decoys are three or more links away,
 * so nothing marked "wrong" has a sensible connection in the graph.
 */
export function associationOptions(c: AssociationChallenge, current: string, visited: string[]): AssociationOption[] {
  const rng = new Rng(`${c.key}|${current}|${visited.length}`);
  const toTarget = distancesFrom(c.target);
  const here = toTarget.get(current)!;
  const linked = neighbours(current).filter((e) => toTarget.has(e.to));
  const direct = linked.find((e) => e.to === c.target);
  const good = direct ?? rng.pick(linked.filter((e) => toTarget.get(e.to)! < here));
  const others = rng.sample(linked.filter((e) => e !== good && !visited.includes(e.to)), 2);
  const near = distancesFrom(current);
  const decoys = rng.sample(CONNECTED.filter((w) => (near.get(w) ?? 99) >= 3 && w !== c.target && !visited.includes(w)), 6 - 1 - others.length);
  return rng.shuffle([good, ...others].map((edge): AssociationOption => ({ word: edge.to, edge })).concat(decoys.map((word) => ({ word, edge: null }))));
}

/* ---------- Word ladder ---------- */

const ladderIndex = new Map<string, Map<string, string[]>>();
function buckets(length: number, source: 'common' | 'valid') {
  const key = `${source}${length}`;
  let index = ladderIndex.get(key);
  if (!index) {
    index = new Map();
    for (const w of wordsOfLength(length, source))
      for (let i = 0; i < length; i++) {
        const k = `${w.slice(0, i)}_${w.slice(i + 1)}`;
        const list = index.get(k);
        if (list) list.push(w);
        else index.set(k, [w]);
      }
    ladderIndex.set(key, index);
  }
  return index;
}

export function oneLetterApart(word: string, source: 'common' | 'valid' = 'common'): string[] {
  const index = buckets(word.length, source);
  const out: string[] = [];
  for (let i = 0; i < word.length; i++) for (const w of index.get(`${word.slice(0, i)}_${word.slice(i + 1)}`) ?? []) if (w !== word) out.push(w);
  return out;
}

export function shortestLadder(from: string, to: string, source: 'common' | 'valid' = 'common'): string[] | null {
  const dist = distancesFrom(to, (w) => oneLetterApart(w, source));
  if (!dist.has(from)) {
    // `from` may only exist in the wider dictionary; step into the known graph if possible.
    const step = oneLetterApart(from, source).filter((w) => dist.has(w)).sort((a, b) => dist.get(a)! - dist.get(b)!)[0];
    if (!step) return null;
    dist.set(from, dist.get(step)! + 1);
  }
  const path = [from];
  while (path[path.length - 1] !== to) {
    const here = path[path.length - 1];
    path.push(oneLetterApart(here, source).find((w) => (dist.get(w) ?? 99) === dist.get(here)! - 1)!);
  }
  return path;
}

function ladder(rng: Rng, difficulty: number): LadderChallenge {
  const length = difficulty <= 2 ? 3 : difficulty <= 7 ? 4 : rng.pick([4, 5]);
  const par = difficulty <= 2 ? 3 : difficulty <= 4 ? rng.pick([3, 4]) : difficulty <= 7 ? rng.pick([4, 5]) : length === 5 ? rng.pick([4, 5]) : rng.pick([6, 7]);
  const start = rng.pick(wordsOfLength(length).filter((w) => oneLetterApart(w).length >= 2));
  const dist = distancesFrom(start, oneLetterApart);
  const targets = [...dist].filter(([w, d]) => d === par && [...w].every((ch, i) => par < length || ch !== start[i])).map(([w]) => w);
  const target = targets.length ? rng.pick(targets) : start;
  return { mode: 'ladder', start, target, par, path: target === start ? [start] : shortestLadder(start, target)! };
}

/** Why a ladder step is rejected, or null if it's fine. */
export function ladderError(current: string, next: string, used: string[]): string | null {
  if (next.length !== current.length) return `Use a ${current.length}-letter word.`;
  if ([...next].filter((ch, i) => ch !== current[i]).length !== 1) return 'Change exactly one letter.';
  if (used.includes(next)) return 'You’ve already used that word.';
  if (!isValidWord(next)) return `“${next}” isn’t in the dictionary.`;
  return null;
}

/* ---------- Guess the word ---------- */

const riddles = RIDDLES.trim().split('\n').map((line) => {
  const [word, kind, a, b] = line.split('|');
  return { word, kind, hints: [a, b] };
});
const RIDDLE_WORDS = new Set(riddles.map((r) => r.word));
const RICH = GRAPH_WORDS.filter((w) => neighbours(w).length >= 5 && w.length >= 3 && !RIDDLE_WORDS.has(w));

function graphClue(word: string, e: Edge): string {
  const other = e.to;
  switch (e.relation) {
    case 'compound': return e.why.startsWith(`${word} +`) ? `Put it in front of “${other}” to make a new word.` : `Put it after “${other}” to make a new word.`;
    case 'associated': return `It goes together with “${other}”.`;
    case 'opposite': return `It’s the opposite of “${other}”.`;
    case 'synonym': return `It means nearly the same as “${other}”.`;
    case 'kind': return e.why.startsWith(`${word} is`) ? `It’s a kind of ${other}.` : `“${other}” is one kind of it.`;
    case 'part': return e.why.startsWith(`${word} is`) ? `It’s part of a ${other}.`.replace(/a ([aeiou])/, 'an $1') : `One of its parts is “${other}”.`;
    case 'makes': return e.why.startsWith(`${word} comes`) ? `It comes from “${other}”.` : `“${other}” comes from it.`;
  }
}

function guess(rng: Rng, difficulty: number): GuessChallenge {
  const useRiddle = rng.chance(0.6);
  const entry = useRiddle ? rng.pick(riddles) : { word: rng.pick(RICH), kind: '', hints: [] as string[] };
  const { word } = entry;
  const links = rng.sample(neighbours(word), useRiddle ? 2 : difficulty <= 5 ? 4 : 3).map((e) => graphClue(word, e));
  const vowels = [...word].filter((c) => 'aeiou'.includes(c)).length;
  const letters = [
    `It has ${word.length} letters, and ${vowels} of them ${vowels === 1 ? 'is a vowel' : 'are vowels'}.`,
    rng.chance(0.5) ? `It ends with “${word.slice(-1).toUpperCase()}”.` : `The letter “${word[Math.floor(word.length / 2)].toUpperCase()}” is in the middle, or just past it.`,
    `It starts with “${word[0].toUpperCase()}”.`,
  ];
  const kind = entry.kind ? [`Think of: ${entry.kind}.`] : [];
  // Harder rounds open with the vaguest clue; easier ones give the kind away first.
  const clues = difficulty <= 4 ? [...kind, ...entry.hints, ...links, ...letters] : [...entry.hints, ...links, letters[0], ...kind, ...letters.slice(1)];
  return { mode: 'guess', word, kind: entry.kind, clues };
}

/* ---------- Category challenge ---------- */

export const normalise = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '');
const LISTS = Object.fromEntries(Object.entries(CATEGORIES).map(([k, c]) => [k, new Set(c.words.split(' ').map(normalise))]));

const matches = (rule: CategoryRule, w: string): boolean => {
  switch (rule.type) {
    case 'list': return LISTS[rule.list].has(w) && (!rule.initials || rule.initials.includes(w[0]));
    case 'starts': return w.length > rule.text.length && w.startsWith(rule.text) && VALID.has(w);
    case 'ends': return w.length > rule.text.length && w.endsWith(rule.text) && VALID.has(w);
    case 'contains': return w.includes(rule.text) && VALID.has(w);
    case 'length': return w.length === rule.length && w[0] === rule.initial && VALID.has(w);
  }
};

/** The canonical form of an accepted answer, or null. "Cats" and "cat" count once. */
export function acceptCategoryAnswer(c: CategoryChallenge, raw: string): string | null {
  const w = normalise(raw);
  if (!w) return null;
  if (c.rule.type !== 'list') return matches(c.rule, w) ? w : null;
  const forms = [w];
  if (w.endsWith('ies')) forms.push(w.slice(0, -3) + 'y');
  if (w.endsWith('es')) forms.push(w.slice(0, -2));
  if (w.endsWith('s')) forms.push(w.slice(0, -1));
  forms.push(w + 's');
  const hit = forms.find((f) => matches(c.rule, f));
  if (!hit) return null;
  // Prefer the singular when both forms are listed.
  const singular = hit.endsWith('s') && matches(c.rule, hit.slice(0, -1)) ? hit.slice(0, -1) : hit;
  return singular;
}

/** Every letter group that enough everyday words share, found from the dictionary itself. */
function commonGroups(groupsOf: (w: string) => string[], min: number): string[] {
  const counts = new Map<string, number>();
  for (const w of COMMON) for (const g of new Set(groupsOf(w))) counts.set(g, (counts.get(g) ?? 0) + 1);
  return [...counts].filter(([, n]) => n >= min).map(([g]) => g).sort();
}
const lazy = <T,>(make: () => T) => { let v: T | undefined; return () => (v ??= make()); };
const STARTS = lazy(() => commonGroups((w) => (w.length > 4 ? [w.slice(0, 2), w.slice(0, 3)] : []), 32));
const ENDS = lazy(() => commonGroups((w) => (w.length > 4 ? [w.slice(-2), w.slice(-3)] : []), 32));
const CONTAINS = lazy(() => [...commonGroups((w) => [...w].slice(1).map((c, i) => w[i] + c).filter((g) => g[0] === g[1]), 32), ...'ght x z j v ph ck ou ai oa ow ea'.split(' ')]);

function category(rng: Rng, difficulty: number): CategoryChallenge {
  const style = rng.weighted(['list', 'letters', 'rule'] as const, (s) => (s === 'list' ? 3 : s === 'letters' ? 4 : 4));
  let rule: CategoryRule;
  let label: string;
  if (style === 'list') {
    const list = rng.pick(Object.keys(CATEGORIES));
    rule = { type: 'list', list };
    label = CATEGORIES[list].label;
  } else if (style === 'letters') {
    const list = rng.pick(Object.keys(CATEGORIES));
    const initials = rng.sample([...new Set([...LISTS[list]].map((w) => w[0]))], difficulty >= 7 ? 2 : 3).sort().join('');
    rule = { type: 'list', list, initials };
    label = `${CATEGORIES[list].label} starting with ${[...initials].map((c) => c.toUpperCase()).join(' or ')}`;
  } else {
    rule = rng.pick<() => CategoryRule>([
      () => ({ type: 'starts', text: rng.pick(STARTS()) }),
      () => ({ type: 'ends', text: rng.pick(ENDS()) }),
      () => ({ type: 'contains', text: rng.pick(CONTAINS()) }),
      () => ({ type: 'length', length: rng.int(4, 7), initial: rng.pick([...'abcdefghilmnoprstw']) }),
    ])();
    label =
      rule.type === 'starts' ? `Words starting with ${rule.text.toUpperCase()}`
      : rule.type === 'ends' ? `Words ending in ${rule.text.toUpperCase()}`
      : rule.type === 'contains' ? `Words containing ${rule.text.toUpperCase()}`
      : rule.type === 'length' ? `${rule.length}-letter words starting with ${rule.initial.toUpperCase()}` : '';
  }
  const pool = rule.type === 'list' ? [...LISTS[rule.list]].filter((w) => matches(rule, w)) : COMMON.filter((w) => matches(rule, w));
  const base = difficulty <= 3 ? 5 : difficulty <= 6 ? 8 : 12;
  return { mode: 'category', label, rule, goal: style === 'letters' ? Math.ceil(base * 0.7) : base, examples: rng.sample(pool, 8), total: pool.length };
}

/* ---------- Hidden word ---------- */

export type Mark = 'hit' | 'near' | 'miss';

/** Standard two-pass marking, so repeated letters are never over-credited. */
export function markGuess(word: string, guessWord: string): Mark[] {
  const marks: Mark[] = Array(word.length).fill('miss');
  const spare: Record<string, number> = {};
  [...word].forEach((ch, i) => {
    if (guessWord[i] === ch) marks[i] = 'hit';
    else spare[ch] = (spare[ch] ?? 0) + 1;
  });
  [...guessWord].forEach((ch, i) => {
    if (marks[i] !== 'hit' && spare[ch]) {
      marks[i] = 'near';
      spare[ch]--;
    }
  });
  return marks;
}

function hidden(rng: Rng, difficulty: number): HiddenChallenge {
  const length = difficulty <= 2 ? 4 : difficulty <= 7 ? 5 : 6;
  // Plurals make dull secrets.
  const word = rng.pick(wordsOfLength(length).filter((w) => !(w.endsWith('s') && !w.endsWith('ss'))));
  const vowels = [...word].filter((c) => 'aeiou'.includes(c)).length;
  const pos = rng.int(0, length - 1);
  const ordinal = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
  const repeats = new Set(word).size < length;
  const half = (ch: string) => (ch <= 'm' ? 'first half (A–M)' : 'second half (N–Z)');
  const pool = rng.shuffle([
    `It has ${vowels} vowel${vowels === 1 ? '' : 's'} (A, E, I, O, U).`,
    repeats ? 'At least one letter appears more than once.' : 'No letter appears twice.',
    `The ${ordinal[pos]} letter is a ${'aeiou'.includes(word[pos]) ? 'vowel' : 'consonant'}.`,
    `The first letter is in the ${half(word[0])} of the alphabet.`,
  ]);
  const gift = `The ${ordinal[pos]} letter is ${word[pos].toUpperCase()}.`;
  const letter = rng.pick([...word]);
  const clues = difficulty <= 3 ? [gift, pool[0], pool[1]] : difficulty <= 6 ? [`The letter ${letter.toUpperCase()} is in there somewhere.`, pool[0]] : [pool[0]];
  return { mode: 'hidden', word, tries: 6, clues };
}

/* ---------- Engine ---------- */

const makers = { association, ladder, guess, category, hidden };

function validate(c: WordChallenge): string[] {
  const p: string[] = [];
  const need = (ok: unknown, msg: string) => { if (!ok) p.push(msg); };
  switch (c.mode) {
    case 'association':
      need(c.start !== c.target, 'start is target');
      need(distancesFrom(c.start).get(c.target) === c.par, 'par is wrong');
      need(!edgeBetween(c.start, c.target), 'already linked');
      need(!c.start.includes(c.target) && !c.target.includes(c.start), 'overlap');
      break;
    case 'ladder':
      need(c.start !== c.target, 'no target');
      need(c.path.length === c.par + 1 && c.path[0] === c.start && c.path[c.par] === c.target, 'path mismatch');
      c.path.forEach((w, i) => { if (i) need(ladderError(c.path[i - 1], w, c.path.slice(0, i)) === null, `bad step ${w}`); });
      break;
    case 'guess':
      need(c.clues.length >= 5, 'too few clues');
      need(!c.clues.some((x) => new RegExp(`\\b${c.word}`, 'i').test(x)), 'clue gives the word away');
      need(new Set(c.clues).size === c.clues.length, 'repeated clue');
      break;
    case 'category':
      need(c.total >= c.goal * 2.5 && c.total >= 12, 'too few answers');
      need(c.examples.every((w) => acceptCategoryAnswer(c, w)), 'example rejected');
      break;
    case 'hidden':
      need(isValidWord(c.word), 'not a word');
      need(markGuess(c.word, c.word).every((m) => m === 'hit'), 'marking broken');
      break;
  }
  return p;
}

export const wordEngine: ChallengeEngine<WordChallenge, { mode: WordMode }> = {
  id: 'word-wizard',
  generate: (rng, { difficulty, options }) => makers[options.mode](rng, difficulty),
  validate,
  fingerprint: (c) =>
    c.mode === 'association' || c.mode === 'ladder' ? `${c.mode}:${[c.start, c.target].sort().join('-')}`
    : c.mode === 'category' ? `category:${JSON.stringify(c.rule)}`
    : `${c.mode}:${c.word}`,
  tags: (c) =>
    c.mode === 'association' || c.mode === 'ladder' ? [`w:${c.start}`, `w:${c.target}`]
    : c.mode === 'category' ? [`rule:${c.rule.type}`, `cat:${c.rule.type === 'list' ? c.rule.list : JSON.stringify(c.rule)}`]
    : c.mode === 'guess' ? [`kind:${c.kind || 'graph'}`] : [`first:${c.word[0]}`],
};
