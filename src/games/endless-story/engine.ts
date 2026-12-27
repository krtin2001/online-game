import type { ChallengeEngine } from '@/engines/challenge';
import { Rng } from '@/engines/rng';
import { cap, makePeople, obj, poss, subj, verb } from '@/data/people';
import { WORLDS } from '@/data/stories';
import { ECHOES } from '@/data/stories/echoes';
import { INTERLUDES } from '@/data/stories/interludes';
import type { Character, Choice, Ctx, GenreId, RoleId, Scene, StatId, StoryState, Voice, World } from './types';

/** Decisions per chapter: opening, three events, twist, one or two late events, crisis. */
export const BEATS = ['opening', 'event', 'event', 'event', 'twist', 'event', 'crisis'] as const;

const voice = (c: Character): Voice => ({ ...c, sub: subj(c.pronoun), Sub: cap(subj(c.pronoun)), obj: obj(c.pronoun), pos: poss(c.pronoun), v: (a, b) => verb(c.pronoun, a, b) });

export function context(s: StoryState): Ctx {
  return {
    A: voice(s.cast.A), B: voice(s.cast.B), X: voice(s.cast.X), truth: s.truth,
    has: (f) => s.flags.includes(f), stat: (k) => s.stats[k], trust: (r) => s.trust[r],
  };
}
const say = (t: string | ((c: Ctx) => string), c: Ctx) => (typeof t === 'function' ? t(c) : t).trim();
const worldOf = (s: { genre: GenreId }): World => WORLDS.find((w) => w.genre === s.genre)!;

/**
 * The truth behind the story is fixed at the start, before the first scene.
 * Early scenes can foreshadow it and the twist can only ever reveal it.
 */
export function startStory(rng: Rng, genre: GenreId, carry?: { chapter: number; legacy: StoryState['legacy']; flags?: string[] }): StoryState {
  const world = WORLDS.find((w) => w.genre === genre)!;
  const people = makePeople(rng, 3);
  const cast = Object.fromEntries((['A', 'B', 'X'] as RoleId[]).map((role, i) => {
    const base = role === 'A' && carry?.legacy ? { ...carry.legacy.friend } : people[i];
    return [role, { ...base, role, job: rng.pick(world.cast[role].jobs), quirk: rng.pick(world.cast[role].quirks) }];
  })) as Record<RoleId, Character>;
  // A returning friend must not share a first name with a new face.
  for (const r of ['B', 'X'] as RoleId[]) if (cast[r].first === cast.A.first) Object.assign(cast[r], { first: people[0].first, last: people[0].last, name: people[0].name, pronoun: people[0].pronoun, look: people[0].look });
  const s: StoryState = {
    seed: rng.seed, genre, title: rng.pick(world.titles), truth: rng.pick(world.truths), cast, flags: [],
    stats: { nerve: 0, wit: 0, heart: 0 }, trust: { A: carry?.legacy ? 1 : 0, B: 0, X: 0 }, beats: [], echoed: [], chapter: carry?.chapter ?? 1, legacy: carry?.legacy,
  };
  return enterScene(s);
}

function chooseScene(s: StoryState): Scene {
  const world = worldOf(s);
  const c = context(s);
  const kind = BEATS[s.beats.length];
  const rng = new Rng(`${s.seed}|beat${s.beats.length}|${s.flags.join(',')}`);
  if (kind === 'opening') return rng.pick(world.openings);
  if (kind === 'twist') return world.twists[s.truth];
  if (kind === 'crisis') return world.crises[s.truth];
  const seen = new Set(s.beats.map((b) => b.sceneId));
  const pool = world.events.filter((e) => !seen.has(e.id) && (!e.when || e.when(c)));
  // At most one wandering interlude per chapter, never first and never after the twist.
  if ((s.beats.length === 2 || s.beats.length === 3) && !INTERLUDES.some((i) => seen.has(i.id))) pool.push(...INTERLUDES.filter((i) => !i.when || i.when(c)));
  return rng.weighted(pool, (e) => (e.pull ? e.pull(c) : INTERLUDES.includes(e) ? 0.35 : 1));
}

function enterScene(s: StoryState): StoryState {
  const scene = chooseScene(s);
  let text = say(scene.text, context(s));
  if (s.beats.length === 0 && s.legacy) {
    const { friend, endingTitle } = s.legacy;
    text = `It has been a while since “${endingTitle}”. People change. Places change more. ${friend.first} still writes to you, and now and then turns up unannounced, exactly when things get interesting.\n\n${text}`;
  }
  // Bring back the oldest decision that hasn't been heard from. The latest one is skipped: it only just happened.
  const last = s.beats[s.beats.length - 1];
  const recent = last?.choiceIndex === undefined ? [] : sceneById(s.genre, last.sceneId).choices[last.choiceIndex][2].set ?? [];
  const flag = s.flags.find((f) => ECHOES[s.genre][f] && !s.echoed.includes(f) && !recent.includes(f));
  const echo = flag ? say(ECHOES[s.genre][flag], context(s)) : undefined;
  return { ...s, echoed: flag ? [...s.echoed, flag] : s.echoed, beats: [...s.beats, { sceneId: scene.id, text, echo }] };
}

export function sceneById(genre: GenreId, id: string): Scene {
  const w = WORLDS.find((x) => x.genre === genre)!;
  return [...w.openings, ...w.events, ...Object.values(w.twists), ...Object.values(w.crises), ...INTERLUDES].find((x) => x.id === id)!;
}

/** Choices on offer right now. Some only exist because of earlier decisions. */
export function choices(s: StoryState): { index: number; label: string; earned: boolean }[] {
  const beat = s.beats[s.beats.length - 1];
  if (s.ending || beat.choice) return [];
  const c = context(s);
  return sceneById(s.genre, beat.sceneId).choices.flatMap((ch, index) => (!ch[3] || ch[3](c) ? [{ index, label: say(ch[0], c), earned: Boolean(ch[3]) }] : []));
}

export function choose(s: StoryState, index: number): StoryState {
  const beat = s.beats[s.beats.length - 1];
  if (s.ending || beat.choice) return s;
  const before = context(s);
  const choice: Choice = sceneById(s.genre, beat.sceneId).choices[index];
  const [label, result, fx] = choice;
  const stats = { ...s.stats };
  for (const k of ['nerve', 'wit', 'heart'] as StatId[]) stats[k] += fx[k] ?? 0;
  const trust = { ...s.trust };
  for (const r of ['A', 'B', 'X'] as RoleId[]) trust[r] += fx[r] ?? 0;
  const next: StoryState = {
    ...s, stats, trust, flags: [...s.flags, ...(fx.set ?? []).filter((f) => !s.flags.includes(f))],
    beats: [...s.beats.slice(0, -1), { ...beat, choice: say(label, before), choiceIndex: index, result: say(result, before) }],
  };
  if (!fx.end) return next;
  const c = context(next);
  const id = typeof fx.end === 'function' ? fx.end(c) : fx.end;
  const e = worldOf(s).endings[id];
  return { ...next, ending: { id, title: e.title, tone: e.tone, text: say(e.text, c) } };
}

/** Move on to the next scene after reading a result. */
export const advance = (s: StoryState): StoryState => (s.ending || !s.beats[s.beats.length - 1].choice ? s : enterScene(s));

/** The story never ends: a new chapter with an old friend. */
export function nextChapter(s: StoryState, seed: string, genre: GenreId): StoryState {
  return startStory(new Rng(`endless-story|${seed}`), genre, { chapter: s.chapter + 1, legacy: { endingTitle: s.ending!.title, tone: s.ending!.tone, friend: s.cast.A } });
}

export function validateStory(s: StoryState): string[] {
  const text = JSON.stringify(s.beats) + JSON.stringify(s.ending ?? '');
  const out: string[] = [];
  if (/undefined|\[object|=>/.test(text)) out.push('bad text');
  if (!s.beats.length) out.push('no opening');
  if (!s.ending && !s.beats[s.beats.length - 1].choice && choices(s).length < 2) out.push('fewer than two choices');
  if (new Set(s.beats.map((b) => b.sceneId)).size !== s.beats.length) out.push('repeated scene');
  return out;
}

export const storyEngine: ChallengeEngine<StoryState, { genre: GenreId }> = {
  id: 'endless-story',
  generate: (rng, { options }) => startStory(rng, options.genre),
  validate: validateStory,
  // Same opening, same hidden truth and same leads would feel like the same story.
  fingerprint: (s) => [s.genre, s.truth, s.beats[0].sceneId, s.cast.A.job, s.cast.B.job, s.cast.X.job].join('|'),
  tags: (s) => [`truth:${s.genre}:${s.truth}`, `open:${s.beats[0].sceneId}`, `title:${s.title}`],
};
