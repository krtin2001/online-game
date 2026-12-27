import { progressStore, recordGame } from '@/progress/store';
import { storage } from '@/storage/adapter';
import type { Reward } from '@/types';
import type { Race } from './net/room';
import { RULES } from './sim/config';
import { xpFor, type Results } from './sim/score';

export interface Bests { /** seconds, by difficulty */ times: Record<string, number>; survival: number; trial: Record<string, number> }
export const loadBests = (): Bests => ({ times: {}, survival: 0, trial: {}, ...storage.read<Partial<Bests>>('raft:bests', {}) });

export interface Recorded { reward: Reward; xp: number; /** previous best time on this river level */ before: number | null; best: number | null; newTime: boolean }

const alreadyIn = (id: string) => { try { return sessionStorage.getItem('raft:recorded') === id; } catch { return false; } };

/** Turn a finished race into Playroom progress: XP, stats, badges and personal bests. */
export function recordRace(race: Race, r: Results, me: number, solo: boolean): Recorded | null {
  // A refresh on the results screen mustn't pay out twice.
  if (alreadyIn(race.id)) return null;
  try { sessionStorage.setItem('raft:recorded', race.id); } catch { /* private mode */ }
  const mine = r.rows.find((x) => x.slot === me);
  if (!mine) return null;
  const crewed = race.seats.filter((s) => s.id !== null).length > 1;
  const falls = r.rows.reduce((a, x) => a + x.falls, 0);
  const outcome = {
    game: 'raft-rumble' as const, label: `${crewed ? 'Crew race' : RULES[race.rules].name}, ${r.distance} m`, won: r.won, score: r.score, xp: xpFor(race, r, crewed),
    correct: r.clean, attempted: r.passed, difficulty: race.difficulty, skillKey: solo && race.rules === 'adventure' ? 'raft-rumble' : undefined,
    counters: {
      'raft-falls': mine.falls, 'raft-aboard': r.won && mine.aboard ? 1 : 0, 'raft-top': r.won && r.rows.length > 1 && r.rows[0].slot === me ? 1 : 0, 'raft-dry': r.won && mine.falls === 0 ? 1 : 0,
      'raft-fast': r.won && r.time < r.par ? 1 : 0, 'raft-perfect': r.won && r.rows.length > 1 && falls === 0 && r.survivors === r.rows.length ? 1 : 0,
    },
  };
  const bests = loadBests(), key = String(race.difficulty);
  const book = race.rules === 'timetrial' ? bests.trial : bests.times;
  const before = race.rules === 'survival' ? null : book[key] ?? null;
  const newTime = r.won && race.rules !== 'survival' && (before === null || r.time < before);
  if (newTime) book[key] = r.time;
  if (race.rules === 'survival') bests.survival = Math.max(bests.survival, r.distance);
  storage.write('raft:bests', bests);
  return { reward: recordGame(outcome), xp: outcome.xp, before, best: race.rules === 'survival' ? null : book[key] ?? null, newTime };
}
export const racesWon = () => progressStore.get().stats['raft-rumble'].won;
