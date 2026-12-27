import { describe, expect, it } from 'vitest';
import { buildFromSeed } from '@/engines/challenge';
import { Rng } from '@/engines/rng';
import { autoplay, combine, enterCode, escapeEngine, initialState, nextStep, search, useItem } from '@/games/escape-room/engine';
import type { EscapeState } from '@/games/escape-room/types';

const games = Array.from({ length: 400 }, (_, i) => buildFromSeed(escapeEngine, `e${i}`, (i % 10) + 1, undefined));

describe('escape engine', () => {
  it('400 rooms can all be escaped with nothing left over', () => {
    for (const { challenge: g } of games) {
      const { state } = autoplay(g);
      expect(state.escaped).toBe(true);
      expect(state.inventory).toEqual([]);
    }
  });

  it('can’t be softlocked: random play in any order always stays solvable', () => {
    games.slice(0, 200).forEach(({ challenge: g }, i) => {
      const rng = new Rng(`play${i}`);
      let s: EscapeState = initialState();
      for (let k = 0; k < 6000 && !s.escaped; k++) {
        const objects = g.rooms.slice(0, s.room + 1).flatMap((r) => [...r.objects, r.door]);
        const o = rng.pick(objects);
        const inv = s.inventory;
        if (inv.length > 1 && rng.chance(0.3)) s = combine(g, s, rng.pick(inv), rng.pick(inv))?.state ?? s;
        else if (o.lock?.type === 'item' && inv.length) s = useItem(g, s, o, rng.pick(inv)) ?? s;
        else if (o.lock?.type === 'code' && o.lock.clueIds.every((c) => s.clues.includes(c))) s = enterCode(g, s, o, o.lock.answer) ?? s;
        else s = search(s, o);
        if (!s.escaped) expect(nextStep(g, s)).not.toBeNull();
      }
      expect(s.escaped).toBe(true);
    });
  });

  it('wrong codes and wrong items do nothing', () => {
    for (const { challenge: g } of games.slice(0, 50)) {
      const s = initialState();
      for (const o of [...g.rooms[0].objects, g.rooms[0].door]) {
        if (o.lock?.type === 'code') expect(enterCode(g, s, o, 'zzz')).toBeNull();
        if (o.lock?.type === 'item') expect(useItem(g, s, o, o.lock.itemId)).toBeNull();
        if (o.lock) expect(search(s, o)).toBe(s);
      }
    }
  });

  it('covers every environment and many lock types, and scales with difficulty', () => {
    expect(new Set(games.map((x) => x.challenge.envId)).size).toBe(8);
    const kinds = new Set(games.flatMap(({ challenge: g }) => g.rooms.flatMap((r) => [...r.objects, r.door]).flatMap((o) => (o.lock?.type === 'code' ? [o.lock.cipher] : o.lock ? [o.lock.itemId] : []))));
    expect(kinds.size).toBeGreaterThanOrEqual(30);
    const steps = (d: number) => { const xs = games.filter((x) => x.meta.difficulty === d).map((x) => autoplay(x.challenge).steps.length); return xs.reduce((a, b) => a + b, 0) / xs.length; };
    expect(steps(1)).toBeLessThan(steps(5));
    expect(steps(5)).toBeLessThan(steps(10));
  });

  it('is deterministic', () => {
    expect(buildFromSeed(escapeEngine, 'e5', 6, undefined).challenge).toEqual(games[5].challenge);
  });
});
