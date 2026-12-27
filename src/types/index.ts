export type GameId = 'mystery-room' | 'word-wizard' | 'pattern-breaker' | 'escape-room' | 'endless-story' | 'raft-rumble';
export type DifficultyPref = 'auto' | 'easy' | 'medium' | 'hard';

export interface GameStats {
  played: number;
  won: number;
  correct: number;
  attempted: number;
  best: number;
}

export interface RecentGame {
  game: GameId;
  label: string;
  score: number;
  won: boolean;
  at: number;
  seed?: string;
  difficulty?: number;
}

export interface Progress {
  xp: number;
  streak: { count: number; best: number; lastDay: string };
  stats: Record<GameId, GameStats>;
  /** Free-form tallies ("perfect-cases": 3) used by achievements. */
  counters: Record<string, number>;
  /** Distinct things met ("env:pirate", "genre:romance"). */
  seen: string[];
  /** Adaptive level per game or mode, 1–10. */
  skill: Record<string, number>;
  achievements: Record<string, number>;
  recent: RecentGame[];
  dailyDone: string;
}

export interface Settings {
  sound: boolean;
  motion: 'system' | 'reduced';
  theme: string;
  avatar: string;
  confetti: string;
  difficulty: Partial<Record<GameId, DifficultyPref>>;
  wordTimer: 'relaxed' | 'timed' | 'blitz';
}

/** What a game reports when a round or run ends. */
export interface GameOutcome {
  game: GameId;
  label: string;
  won: boolean;
  score: number;
  xp: number;
  correct?: number;
  attempted?: number;
  seed?: string;
  difficulty?: number;
  skillKey?: string;
  counters?: Record<string, number>;
  seen?: string[];
  daily?: boolean;
}

export interface Reward {
  xp: number;
  levelBefore: number;
  levelAfter: number;
  newBest: boolean;
  achievements: string[];
}
