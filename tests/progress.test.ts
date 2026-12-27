import { beforeEach, describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, levelFor } from '@/progress/achievements';
import { applyOutcome, difficultyFor, freshProgress, liveStreak, progressStore, recordGame, resetEverything, settingsStore } from '@/progress/store';
import { dailyChallenge } from '@/progress/daily';
import { storage } from '@/storage/adapter';
import type { GameOutcome } from '@/types';

const win = (over: Partial<GameOutcome> = {}): GameOutcome => ({ game: 'mystery-room', label: 'Case', won: true, score: 100, xp: 50, correct: 1, attempted: 1, ...over });

beforeEach(() => resetEverything());

describe('progress', () => {
  it('saves from before a game was added still load', () => {
    const old = freshProgress(); delete (old.stats as Partial<typeof old.stats>)['raft-rumble']; old.stats['word-wizard'].played = 4;
    storage.write('progress', old); progressStore.reload();
    expect(progressStore.get().stats['raft-rumble'].played).toBe(0); expect(progressStore.get().stats['word-wizard'].played).toBe(4);
  });

  it('levels cost 120, then 160, then 200 XP', () => {
    expect(levelFor(0)).toEqual({ level: 1, into: 0, need: 120 });
    expect(levelFor(119).level).toBe(1);
    expect(levelFor(120)).toEqual({ level: 2, into: 0, need: 160 });
    expect(levelFor(280)).toEqual({ level: 3, into: 0, need: 200 });
  });

  it('streaks grow daily, hold within a day and break after a gap', () => {
    let p = freshProgress();
    p = applyOutcome(p, win(), '2026-02-27').progress;
    p = applyOutcome(p, win(), '2026-02-28').progress;
    p = applyOutcome(p, win(), '2026-02-28').progress;
    expect(p.streak.count).toBe(2);
    p = applyOutcome(p, win(), '2026-03-01').progress;
    expect(p.streak.count).toBe(3);
    expect(p.achievements['streak-3']).toBeTruthy();
    expect(liveStreak(p, '2026-03-02')).toBe(3);
    expect(liveStreak(p, '2026-03-03')).toBe(0);
    p = applyOutcome(p, win(), '2026-03-05').progress;
    expect(p.streak).toMatchObject({ count: 1, best: 3 });
  });

  it('counts stats, bests and accuracy inputs', () => {
    let p = freshProgress();
    p = applyOutcome(p, win({ score: 80, correct: 3, attempted: 4 })).progress;
    const { progress, reward } = applyOutcome(p, win({ score: 120, won: false, correct: 1, attempted: 4 }));
    expect(progress.stats['mystery-room']).toEqual({ played: 2, won: 1, correct: 4, attempted: 8, best: 120 });
    expect(reward.newBest).toBe(true);
  });

  it('the first daily each day pays double, and only once', () => {
    const a = applyOutcome(freshProgress(), win({ daily: true }), '2026-05-01');
    expect(a.reward.xp).toBe(100);
    expect(applyOutcome(a.progress, win({ daily: true }), '2026-05-01').reward.xp).toBe(50);
    expect(applyOutcome(a.progress, win({ daily: true }), '2026-05-02').reward.xp).toBe(100);
  });

  it('every achievement can be earned, once', () => {
    let p = freshProgress();
    const unlocked: string[] = [];
    const go = (o: GameOutcome, day: string) => { const r = applyOutcome(p, o, day); p = r.progress; unlocked.push(...r.reward.achievements); };
    for (let i = 0; i < 12; i++) {
      const day = `2026-06-${String(i + 1).padStart(2, '0')}`;
      go(win({ xp: 200, counters: { 'perfect-case': 1 }, daily: true }), day);
      go(win({ game: 'word-wizard', counters: { 'ladder-par': 1 }, seen: [`word:${i % 5}`] }), day);
      go(win({ game: 'pattern-breaker', correct: 9, attempted: 10, counters: { 'best-run': i + 1 } }), day);
      go(win({ game: 'escape-room', counters: { 'escape-no-hints': 1 }, seen: [`env:${i % 8}`] }), day);
      go(win({ game: 'endless-story', counters: { 'best-chapter': 3 }, seen: [`genre:${i % 8}`] }), day);
      go(win({ game: 'raft-rumble', counters: { 'raft-falls': 1, 'raft-aboard': 1, 'raft-top': 1, 'raft-dry': 1, 'raft-fast': 1, 'raft-perfect': 1 } }), day);
    }
    expect(unlocked.sort()).toEqual(ACHIEVEMENTS.map((a) => a.id).sort());
  });

  it('skill adapts within 1–10 and respects a fixed preference', () => {
    for (let i = 0; i < 30; i++) recordGame(win({ skillKey: 'mystery-room' }));
    expect(difficultyFor('mystery-room')).toBe(10);
    for (let i = 0; i < 40; i++) recordGame(win({ skillKey: 'mystery-room', won: false }));
    expect(difficultyFor('mystery-room')).toBe(1);
    settingsStore.set({ difficulty: { 'mystery-room': 'hard' } });
    expect(difficultyFor('mystery-room')).toBe(8);
  });

  it('persists, and survives corrupt or partial data', () => {
    recordGame(win());
    progressStore.reload();
    expect(progressStore.get().xp).toBeGreaterThan(0);
    localStorage.setItem('playroom:v1:progress', '{broken');
    progressStore.reload();
    expect(progressStore.get()).toEqual(freshProgress());
    storage.write('progress', { xp: 5 });
    progressStore.reload();
    expect(progressStore.get().stats['escape-room'].played).toBe(0);
  });

  it('daily challenge rotates and is the same for everyone', () => {
    expect(dailyChallenge('2026-07-01')).toEqual(dailyChallenge('2026-07-01'));
    expect(new Set(Array.from({ length: 5 }, (_, i) => dailyChallenge(`2026-07-0${i + 1}`).title)).size).toBe(5);
  });
});
