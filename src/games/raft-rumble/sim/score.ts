import type { Course } from './course';
import type { RaceConfig, SimState } from './types';

export interface Row { slot: number; score: number; falls: number; metres: number; checks: number; aboard: boolean; farts: number }
export interface Results {
  won: boolean; time: number; par: number; distance: number; checks: number; clean: number; passed: number; survivors: number;
  /** The crew's score, shared by everyone. */ score: number;
  /** Best first. */ rows: Row[];
}

/** The time a tidy run takes. Beat it for a bonus. */
export const parTime = (course: Course) => Math.round((course.finish / (6 + course.difficulty * 0.24)) * 1.22);

export function scoreRace(config: RaceConfig, st: SimState, course: Course): Results {
  const won = st.phase === 'won';
  const n = st.players.length;
  // The race clock stops at the line, not when the party ends.
  const time = Math.max(0, st.t - st.phaseT);
  const rows = st.players.map((p, slot): Row => {
    const aboard = p.mode === 'aboard' || p.mode === 'climb';
    return { slot, aboard, falls: p.falls, metres: Math.round(p.metres), checks: p.checks, farts: p.farts, score: Math.max(0, Math.round(p.metres + p.checks * 60 + (won && aboard ? 250 : 0) - p.falls * 50)) };
  }).sort((a, b) => b.score - a.score || a.falls - b.falls || a.slot - b.slot);
  const survivors = won ? rows.filter((r) => r.aboard).length : 0;
  const par = course.endless ? 0 : parTime(course);
  const distance = Math.round(Math.min(st.best, course.finish));
  const falls = rows.reduce((a, r) => a + r.falls, 0) / n;
  const raw = distance + st.cp * 100 + st.clean * 40 + (survivors / n) * 300 + (won ? 400 + Math.max(0, par - time) * 8 : 0) - falls * 30;
  const boost = config.rules === 'survival' ? 1 : 1 + (config.difficulty - 1) * 0.08;
  return { won, time, par, distance, checks: st.cp, clean: st.clean, passed: st.passed, survivors, score: Math.max(0, Math.round(raw * boost)), rows };
}

export const xpFor = (config: RaceConfig, r: Results, crewed: boolean) => Math.round(8 + r.distance / 14 + r.checks * 4 + r.clean * 2 + (r.won ? 20 + config.difficulty * 3 : 0) + (crewed ? 10 : 0));
