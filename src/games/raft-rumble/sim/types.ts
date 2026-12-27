import type { Rules } from './config';

export interface RaftState {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  yaw: number; spin: number;
  /** Tilt: the deck drops by tx per metre towards +x and tz per metre towards +z. */
  tx: number; tz: number; ux: number; uz: number;
  /** Distance along the river. */
  s: number;
  /** 0–100. The raft goes down when it runs out. */
  air: number;
}

/** aboard: standing or jumping on deck. swim: in the river. climb: hauling out. bubble: rescued, floating above. */
export type Mode = 'aboard' | 'swim' | 'climb' | 'bubble';
export const MODES: Mode[] = ['aboard', 'swim', 'climb', 'bubble'];

export interface PlayerState {
  x: number; y: number; z: number;
  /** Relative to the raft while aboard, to the world otherwise. */
  vx: number; vy: number; vz: number;
  /** Facing, as an angle whose direction is (sin, -cos). */
  face: number;
  mode: Mode;
  /** Seconds left off balance. */ stun: number;
  /** Seconds until the next fart. */ cool: number;
  /** Seconds spent in the current water, climb or bubble. */ timer: number;
  falls: number;
  checks: number;
  /** Metres travelled while on deck. */ metres: number;
  farts: number;
}

export type Phase = 'count' | 'run' | 'sinking' | 'won' | 'lost';
export const PHASES: Phase[] = ['count', 'run', 'sinking', 'won', 'lost'];

export interface SimState {
  t: number;
  phase: Phase;
  /** Seconds since the phase began. */ phaseT: number;
  /** Rafts left, counting this one. */ lives: number;
  /** Time trial seconds remaining. */ clock: number;
  /** Index of the last checkpoint reached. */ cp: number;
  /** Next section to be scored, sections passed, and how many of those without a bump. */
  piece: number; passed: number; clean: number; bumped: number;
  /** Seconds of grace after damage. */ safe: number;
  best: number;
  raft: RaftState;
  players: PlayerState[];
}

export interface Input {
  /** Direction in world space, length 0–1. */ mx: number; mz: number;
  /** Press counts, so a tap can't be lost between messages. */ jump: number; fart: number;
}
export const NO_INPUT: Input = { mx: 0, mz: 0, jump: 0, fart: 0 };

export type SimEventKind = 'hit' | 'bank' | 'splash' | 'jump' | 'land' | 'fart' | 'board' | 'check' | 'sink' | 'respawn' | 'won' | 'lost' | 'drop' | 'bubble' | 'bump' | 'whack' | 'go';
export interface SimEvent { k: SimEventKind; x: number; y: number; z: number; /** strength */ n: number; /** player slot, or -1 */ p: number }

export interface RaceConfig { seed: string; difficulty: number; rules: Rules }
