import { storage } from '@/storage/adapter';
import type { ChallengeMeta } from './challenge';

/** Ring buffers of what each engine produced recently (newest first). */
interface EngineHistory {
  fingerprints: string[];
  tags: string[][];
  seeds: { seed: string; difficulty: number; at: number }[];
}

const KEY = 'history';
const MAX_FINGERPRINTS = 300;
const MAX_TAGS = 8;
const MAX_SEEDS = 20;

const empty = (): EngineHistory => ({ fingerprints: [], tags: [], seeds: [] });

export function readHistory(engineId: string): EngineHistory {
  const all = storage.read<Record<string, EngineHistory>>(KEY, {});
  return { ...empty(), ...all[engineId] };
}

export function rememberChallenge(engineId: string, meta: ChallengeMeta): void {
  const all = storage.read<Record<string, EngineHistory>>(KEY, {});
  const h = { ...empty(), ...all[engineId] };
  all[engineId] = {
    fingerprints: [meta.fingerprint, ...h.fingerprints].slice(0, MAX_FINGERPRINTS),
    tags: [meta.tags, ...h.tags].slice(0, MAX_TAGS),
    seeds: [{ seed: meta.seed, difficulty: meta.difficulty, at: meta.createdAt }, ...h.seeds].slice(0, MAX_SEEDS),
  };
  storage.write(KEY, all);
}
