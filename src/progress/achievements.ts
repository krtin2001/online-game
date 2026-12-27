import type { GameId, Progress } from '@/types';

export interface Achievement {
  id: string;
  name: string;
  text: string;
  icon: 'search' | 'eye' | 'archive' | 'wand' | 'ladder' | 'brain' | 'bolt' | 'key' | 'feather' | 'compass' | 'book' | 'masks' | 'infinity' | 'home' | 'dice' | 'medal' | 'flame' | 'star' | 'crown' | 'sun' | 'waves' | 'buoy' | 'trophy' | 'shield' | 'timer' | 'users' | 'boat';
  /** [now, needed] */
  progress: (p: Progress) => [number, number];
}

const seen = (p: Progress, prefix: string) => p.seen.filter((s) => s.startsWith(prefix)).length;
export const totalPlayed = (p: Progress) => Object.values(p.stats).reduce((a, s) => a + s.played, 0);
const count = (p: Progress, k: string) => p.counters[k] ?? 0;
const won = (p: Progress, g: GameId) => p.stats[g].won;

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-case', name: 'First Detective Case', text: 'Solve a mystery.', icon: 'search', progress: (p) => [won(p, 'mystery-room'), 1] },
  { id: 'sharp-eye', name: 'Sharp Eye', text: 'Solve a case first time, with perfect evidence and no hints.', icon: 'eye', progress: (p) => [count(p, 'perfect-case'), 1] },
  { id: 'cold-cases', name: 'Cold Case Cabinet', text: 'Solve ten mysteries.', icon: 'archive', progress: (p) => [won(p, 'mystery-room'), 10] },
  { id: 'word-wizard', name: 'Word Wizard', text: 'Win ten word challenges.', icon: 'wand', progress: (p) => [won(p, 'word-wizard'), 10] },
  { id: 'on-par', name: 'Top of the Ladder', text: 'Finish a word ladder at par or better.', icon: 'ladder', progress: (p) => [count(p, 'ladder-par'), 1] },
  { id: 'all-spells', name: 'Full Spellbook', text: 'Win in all five word modes.', icon: 'wand', progress: (p) => [seen(p, 'word:'), 5] },
  { id: 'brainiac', name: 'Brainiac', text: 'Solve fifty patterns.', icon: 'brain', progress: (p) => [p.stats['pattern-breaker'].correct, 50] },
  { id: 'hot-hand', name: 'Hot Hand', text: 'Solve ten patterns in a row.', icon: 'bolt', progress: (p) => [count(p, 'best-run'), 10] },
  { id: 'escape-artist', name: 'Escape Artist', text: 'Escape from a room.', icon: 'key', progress: (p) => [won(p, 'escape-room'), 1] },
  { id: 'houdini', name: 'No Help Needed', text: 'Escape without a single hint.', icon: 'feather', progress: (p) => [count(p, 'escape-no-hints'), 1] },
  { id: 'world-tour', name: 'World Tour', text: 'Escape from five different places.', icon: 'compass', progress: (p) => [seen(p, 'env:'), 5] },
  { id: 'story-explorer', name: 'Story Explorer', text: 'Reach the end of a story.', icon: 'book', progress: (p) => [p.stats['endless-story'].played, 1] },
  { id: 'genre-hopper', name: 'Genre Hopper', text: 'Finish stories in four genres.', icon: 'masks', progress: (p) => [seen(p, 'genre:'), 4] },
  { id: 'never-ends', name: 'It Never Ends', text: 'Reach chapter three of one story.', icon: 'infinity', progress: (p) => [count(p, 'best-chapter'), 3] },
  { id: 'first-splash', name: 'First Splash', text: 'Fall off the raft. It happens to everyone.', icon: 'waves', progress: (p) => [count(p, 'raft-falls'), 1] },
  { id: 'raft-survivor', name: 'Survivor', text: 'Be aboard when the raft crosses the finish.', icon: 'buoy', progress: (p) => [count(p, 'raft-aboard'), 1] },
  { id: 'raft-champion', name: 'Raft Champion', text: 'Finish top of your crew five times.', icon: 'trophy', progress: (p) => [count(p, 'raft-top'), 5] },
  { id: 'raft-dry', name: 'No Falls', text: 'Reach the finish without getting wet.', icon: 'shield', progress: (p) => [count(p, 'raft-dry'), 1] },
  { id: 'raft-fast', name: 'Speed Demon', text: 'Beat the target time on a river.', icon: 'timer', progress: (p) => [count(p, 'raft-fast'), 1] },
  { id: 'raft-perfect', name: 'Perfect Crew', text: 'Finish with everyone aboard and nobody ever in the water.', icon: 'users', progress: (p) => [count(p, 'raft-perfect'), 1] },
  { id: 'raft-10', name: '10 Races Completed', text: 'Reach the finish ten times.', icon: 'boat', progress: (p) => [won(p, 'raft-rumble'), 10] },
  { id: 'every-room', name: 'Full House', text: 'Play all six games.', icon: 'home', progress: (p) => [Object.values(p.stats).filter((s) => s.played > 0).length, 6] },
  { id: 'daily', name: 'Daily Player', text: 'Finish a daily challenge.', icon: 'sun', progress: (p) => [count(p, 'dailies'), 1] },
  { id: 'games-10', name: '10 Games Completed', text: 'Finish ten games.', icon: 'dice', progress: (p) => [totalPlayed(p), 10] },
  { id: 'games-50', name: '50 Games Completed', text: 'Finish fifty games.', icon: 'medal', progress: (p) => [totalPlayed(p), 50] },
  { id: 'streak-3', name: '3-Day Streak', text: 'Play three days running.', icon: 'flame', progress: (p) => [p.streak.best, 3] },
  { id: 'streak-7', name: '7-Day Streak', text: 'Play seven days running.', icon: 'flame', progress: (p) => [p.streak.best, 7] },
  { id: 'level-5', name: 'Regular', text: 'Reach level 5.', icon: 'star', progress: (p) => [levelFor(p.xp).level, 5] },
  { id: 'level-10', name: 'Toast of the House', text: 'Reach level 10.', icon: 'crown', progress: (p) => [levelFor(p.xp).level, 10] },
];

/** Level n → n+1 costs 80 + 40n XP, so early levels come quickly. */
export function levelFor(xp: number): { level: number; into: number; need: number } {
  let level = 1;
  let into = xp;
  let need = 120;
  while (into >= need) {
    into -= need;
    level++;
    need = 80 + 40 * level;
  }
  return { level, into, need };
}
