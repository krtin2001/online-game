import type { GameId } from '@/types';
import { dayKey, daysBetween } from '@/utils/dates';

/** One shared challenge a day: the date is the seed, so everyone gets the same one. */
const ROTA: { game: GameId; title: string; query?: string; difficulty: number }[] = [
  { game: 'mystery-room', title: 'Crack today’s case', difficulty: 4 },
  { game: 'word-wizard', title: 'Find today’s hidden word', query: 'mode=hidden', difficulty: 5 },
  { game: 'escape-room', title: 'Escape today’s room', difficulty: 3 },
  { game: 'pattern-breaker', title: 'Break today’s ten patterns', difficulty: 4 },
  { game: 'word-wizard', title: 'Climb today’s word ladder', query: 'mode=ladder', difficulty: 5 },
];

export function dailyChallenge(today = dayKey()) {
  const pick = ROTA[((daysBetween('2026-01-01', today) % ROTA.length) + ROTA.length) % ROTA.length];
  const seed = `daily-${today}`;
  return { ...pick, seed, path: `/${pick.game}?seed=${seed}&d=${pick.difficulty}${pick.query ? `&${pick.query}` : ''}` };
}
export const isDailySeed = (seed?: string | null) => seed === `daily-${dayKey()}`;
