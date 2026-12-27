import { ASSOCIATED, COMPOUND_AFTER, KIND_OF, MAKES, OPPOSITES, PART_OF, SYNONYMS } from './graph-data';

export type Relation = 'compound' | 'associated' | 'kind' | 'part' | 'makes' | 'opposite' | 'synonym';

export interface Edge {
  to: string;
  relation: Relation;
  /** Plain-language reason, shown to the player when the link is made. */
  why: string;
}

const graph = new Map<string, Edge[]>();

function link(a: string, b: string, relation: Relation, why: string) {
  for (const [from, to] of [[a, b], [b, a]]) {
    const edges = graph.get(from) ?? [];
    // The first, most specific reason wins; one edge per pair keeps clues clean.
    if (from !== to && !edges.some((e) => e.to === to)) edges.push({ to, relation, why });
    graph.set(from, edges);
  }
}

const hubs = (raw: string) => raw.trim().split('\n').map((line) => {
  const [hub, rest] = line.split(':');
  return { hub: hub.trim(), words: rest.trim().split(/\s+/) };
});
const pairs = (raw: string) => raw.trim().split('\n').map((l) => l.trim().split(' ') as [string, string]);
const an = (w: string) => `${/^[aeiou]/.test(w) ? 'an' : 'a'} ${w}`;

for (const [a, b] of pairs(OPPOSITES)) link(a, b, 'opposite', `${a} and ${b} are opposites`);
for (const [a, b] of pairs(SYNONYMS)) link(a, b, 'synonym', `${a} and ${b} mean nearly the same thing`);
for (const { hub, words } of hubs(MAKES)) for (const w of words) link(hub, w, 'makes', `${w} comes from ${hub}`);
for (const { hub, words } of hubs(KIND_OF)) for (const w of words) link(hub, w, 'kind', `${w} is a kind of ${hub}`);
for (const { hub, words } of hubs(PART_OF)) for (const w of words) link(hub, w, 'part', `${w} is part of ${an(hub)}`);
for (const { hub, words } of hubs(COMPOUND_AFTER)) for (const w of words) link(hub, w, 'compound', `${hub} + ${w} make “${hub}${w}”`);
for (const { hub, words } of hubs(ASSOCIATED)) for (const w of words) link(hub, w, 'associated', `${hub} and ${w} go together`);

export const GRAPH: ReadonlyMap<string, Edge[]> = graph;
export const GRAPH_WORDS = [...graph.keys()];
export const neighbours = (w: string): Edge[] => graph.get(w) ?? [];
export const edgeBetween = (a: string, b: string) => neighbours(a).find((e) => e.to === b);

/** BFS distances from a word to everything reachable. */
export function distancesFrom(start: string, next: (w: string) => string[] = (w) => neighbours(w).map((e) => e.to)): Map<string, number> {
  const dist = new Map([[start, 0]]);
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    const d = dist.get(queue[i])! + 1;
    for (const n of next(queue[i])) if (!dist.has(n)) { dist.set(n, d); queue.push(n); }
  }
  return dist;
}
