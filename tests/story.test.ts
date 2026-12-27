import { describe, expect, it } from 'vitest';
import { WORLDS } from '@/data/stories';
import { ECHOES } from '@/data/stories/echoes';
import { buildFromSeed } from '@/engines/challenge';
import { Rng } from '@/engines/rng';
import { advance, BEATS, choices, choose, context, nextChapter, sceneById, startStory, storyEngine, validateStory } from '@/games/endless-story/engine';
import type { StoryState } from '@/games/endless-story/types';

function playthrough(genre: (typeof WORLDS)[number]['genre'], seed: string, check?: (s: StoryState) => void): StoryState {
  const rng = new Rng(`walk${seed}`);
  let s = startStory(new Rng(seed), genre);
  while (!s.ending) {
    check?.(s);
    s = choose(s, rng.pick(choices(s)).index);
    if (!s.ending) s = advance(s);
  }
  check?.(s);
  return s;
}

describe('story engine', () => {
  for (const w of WORLDS) {
    it(`${w.genre}: 400 playthroughs all finish cleanly, and every scene and ending is reachable`, () => {
      const scenes = new Set<string>(), endings = new Set<string>(), paths = new Set<string>();
      for (let i = 0; i < 400; i++) {
        const s = playthrough(w.genre, `${w.genre}${i}`, (st) => expect(validateStory(st)).toEqual([]));
        expect(s.beats.length).toBe(BEATS.length);
        s.beats.forEach((b) => scenes.add(b.sceneId));
        endings.add(s.ending!.id);
        paths.add(s.beats.map((b) => b.sceneId + b.choiceIndex).join());
      }
      const all = [...w.openings, ...w.events, ...Object.values(w.twists), ...Object.values(w.crises)].map((x) => x.id);
      expect(all.filter((id) => !scenes.has(id))).toEqual([]);
      expect(Object.keys(w.endings).filter((id) => !endings.has(id))).toEqual([]);
      expect(paths.size).toBeGreaterThan(395);
    });

    it(`${w.genre}: choices matter`, () => {
      // Every non-final choice changes tracked state; every flag that text or gates look for can be set.
      const src = JSON.stringify(w, (_, v) => (typeof v === 'function' ? v.toString() : v));
      const read = new Set([...[...src.matchAll(/has\((?:\\?["'`])([\w-]+)/g)].map((m) => m[1]), ...Object.keys(ECHOES[w.genre])]);
      const written = new Set([...w.openings, ...w.events, ...Object.values(w.twists), ...Object.values(w.crises)].flatMap((s) => s.choices.flatMap((c) => c[2].set ?? [])).concat(['buttons', 'clock', 'photo']));
      expect([...read].filter((f) => !written.has(f))).toEqual([]);
      expect(read.size).toBeGreaterThanOrEqual(15);
      for (const s of [...w.openings, ...w.events, ...Object.values(w.twists)]) for (const c of s.choices) expect(Object.keys(c[2]).length).toBeGreaterThan(0);
      for (const s of Object.values(w.crises)) for (const c of s.choices) expect(c[2].end).toBeTruthy();
    });

    it(`${w.genre}: the same final choice can end differently`, () => {
      const outcomes = new Map<string, Set<string>>();
      for (let i = 0; i < 400; i++) {
        const s = playthrough(w.genre, `end${i}`);
        const last = s.beats[s.beats.length - 1];
        const k = `${last.sceneId}/${last.choiceIndex}`;
        outcomes.set(k, (outcomes.get(k) ?? new Set()).add(s.ending!.id));
      }
      expect([...outcomes.values()].filter((x) => x.size > 1).length).toBeGreaterThanOrEqual(3);
    });
  }

  it('later scenes refer back to earlier decisions in every playthrough', () => {
    let echoes = 0;
    for (const w of WORLDS) for (let i = 0; i < 50; i++) {
      const s = playthrough(w.genre, `echo${i}`);
      echoes += s.beats.filter((b) => b.echo).length;
      expect(new Set(s.echoed).size).toBe(s.echoed.length);
    }
    expect(echoes / 400).toBeGreaterThan(2);
  });

  it('saves survive a JSON round trip mid-story', () => {
    let s = startStory(new Rng('save'), 'fantasy');
    s = advance(choose(s, choices(s)[0].index));
    const loaded = JSON.parse(JSON.stringify(s)) as StoryState;
    const pick = choices(loaded)[1].index;
    expect(advance(choose(loaded, pick))).toEqual(advance(choose(s, pick)));
  });

  it('earlier choices open and close later ones', () => {
    const s = startStory(new Rng('x'), 'mystery');
    const crisis = sceneById('mystery', 'm-c-witness');
    const gated = crisis.choices.find((c) => c[3])!;
    expect(gated[3]!(context(s))).toBe(false);
    expect(gated[3]!(context({ ...s, flags: ['vial'] }))).toBe(true);
  });

  it('chapters carry a friend and a memory forward', () => {
    const one = playthrough('scifi', 'carry');
    const two = nextChapter(one, 'next', 'comedy');
    expect(two.chapter).toBe(2);
    expect(two.cast.A.name).toBe(one.cast.A.name);
    expect(two.beats[0].text).toContain(one.ending!.title);
    expect(new Set(Object.values(two.cast).map((c) => c.first)).size).toBe(3);
  });

  it('is deterministic', () => {
    const a = buildFromSeed(storyEngine, 'z', 1, { genre: 'romance' });
    expect(buildFromSeed(storyEngine, 'z', 1, { genre: 'romance' }).challenge).toEqual(a.challenge);
  });
});
