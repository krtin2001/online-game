import { useSyncExternalStore } from 'react';
import { storage } from '@/storage/adapter';
import type { GameId, GameOutcome, GameStats, Progress, Reward, Settings } from '@/types';
import { dayKey, daysBetween } from '@/utils/dates';
import { ACHIEVEMENTS, levelFor } from './achievements';

const GAME_IDS: GameId[] = ['mystery-room', 'word-wizard', 'pattern-breaker', 'escape-room', 'endless-story', 'raft-rumble'];
const noStats = (): GameStats => ({ played: 0, won: 0, correct: 0, attempted: 0, best: 0 });

export const freshProgress = (): Progress => ({
  xp: 0, streak: { count: 0, best: 0, lastDay: '' }, stats: Object.fromEntries(GAME_IDS.map((g) => [g, noStats()])) as Progress['stats'],
  counters: {}, seen: [], skill: {}, achievements: {}, recent: [], dailyDone: '',
});
export const freshSettings = (): Settings => ({ sound: false, motion: 'system', theme: 'blush', avatar: 'cat', confetti: 'classic', difficulty: {}, wordTimer: 'timed' });

/** A tiny persistent store: merge over defaults on load, save on every change. `mend` fills in what older saves lack, such as a game added since. */
function createStore<T extends object>(key: string, fresh: () => T, mend: (v: T) => T = (v) => v) {
  const load = (): T => mend({ ...fresh(), ...storage.read<Partial<T>>(key, {}) });
  let value = load();
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());
  // Keep two open tabs in step.
  if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key?.endsWith(key)) { value = load(); emit(); } });
  const store = {
    get: () => value,
    set(update: Partial<T> | ((v: T) => Partial<T>)) {
      value = { ...value, ...(typeof update === 'function' ? update(value) : update) };
      storage.write(key, value);
      emit();
    },
    reload() { value = load(); emit(); },
    use: () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => value),
  };
  return store;
}

export const progressStore = createStore<Progress>('progress', freshProgress, (p) => ({ ...p, stats: { ...freshProgress().stats, ...p.stats } }));
export const settingsStore = createStore<Settings>('settings', freshSettings);

/** Counters that record a personal best rather than a running total. */
const isBest = (k: string) => k.startsWith('best-');

/** Pure: progress + outcome → new progress. */
export function applyOutcome(p: Progress, o: GameOutcome, today = dayKey(), now = Date.now()): { progress: Progress; reward: Reward } {
  const s = p.stats[o.game] ?? noStats();
  const firstDaily = Boolean(o.daily) && p.dailyDone !== today;
  const xp = Math.round(o.xp * (firstDaily ? 2 : 1));
  const gap = p.streak.lastDay ? daysBetween(p.streak.lastDay, today) : Infinity;
  const count = gap === 0 ? p.streak.count : gap === 1 ? p.streak.count + 1 : 1;
  const counters = { ...p.counters };
  for (const [k, v] of Object.entries({ ...o.counters, ...(firstDaily ? { dailies: 1 } : {}) })) counters[k] = isBest(k) ? Math.max(counters[k] ?? 0, v) : (counters[k] ?? 0) + v;

  const next: Progress = {
    ...p,
    xp: p.xp + xp,
    streak: { count, best: Math.max(p.streak.best, count), lastDay: today },
    stats: { ...p.stats, [o.game]: { played: s.played + 1, won: s.won + (o.won ? 1 : 0), correct: s.correct + (o.correct ?? 0), attempted: s.attempted + (o.attempted ?? 0), best: Math.max(s.best, o.score) } },
    counters,
    seen: [...new Set([...p.seen, ...(o.seen ?? [])])],
    // The recipe for adapting: climb quickly, fall gently.
    skill: o.skillKey ? { ...p.skill, [o.skillKey]: Math.min(10, Math.max(1, (p.skill[o.skillKey] ?? 2) + (o.won ? 0.7 : -0.5))) } : p.skill,
    recent: [{ game: o.game, label: o.label, score: o.score, won: o.won, at: now, seed: o.seed, difficulty: o.difficulty }, ...p.recent].slice(0, 12),
    dailyDone: o.daily ? today : p.dailyDone,
  };
  const earned = ACHIEVEMENTS.filter((a) => { const [have, need] = a.progress(next); return have >= need && !next.achievements[a.id]; }).map((a) => a.id);
  next.achievements = { ...next.achievements, ...Object.fromEntries(earned.map((id) => [id, now])) };
  return { progress: next, reward: { xp, levelBefore: levelFor(p.xp).level, levelAfter: levelFor(next.xp).level, newBest: o.score > s.best && s.played > 0, achievements: earned } };
}

type RewardListener = (r: Reward) => void;
const rewardListeners = new Set<RewardListener>();
export const onReward = (l: RewardListener) => { rewardListeners.add(l); return () => { rewardListeners.delete(l); }; };

export function recordGame(o: GameOutcome): Reward {
  const { progress, reward } = applyOutcome(progressStore.get(), o);
  progressStore.set(progress);
  rewardListeners.forEach((l) => l(reward));
  return reward;
}

const FIXED = { easy: 2, medium: 5, hard: 8 };

export function difficultyFor(game: GameId, skillKey: string = game): number {
  const pref = settingsStore.get().difficulty[game] ?? 'auto';
  return pref === 'auto' ? Math.round(progressStore.get().skill[skillKey] ?? 2) : FIXED[pref];
}

export function nudgeSkill(skillKey: string, by: number) {
  progressStore.set((p) => ({ skill: { ...p.skill, [skillKey]: Math.min(10, Math.max(1, (p.skill[skillKey] ?? 2) + by)) } }));
}

export function resetEverything() {
  storage.clear();
  progressStore.reload();
  settingsStore.reload();
}

/** A streak only counts while it can still be continued. */
export const liveStreak = (p: Progress, today = dayKey()) => (p.streak.lastDay && daysBetween(p.streak.lastDay, today) <= 1 ? p.streak.count : 0);
