import { Rng, hashString, randomSeed } from './rng';
import { readHistory, rememberChallenge } from './history';

/**
 * Shared procedural-generation contract. Each game supplies its own engine;
 * seeding, validation, retry and anti-repetition live here.
 */
export interface ChallengeEngine<T, O = void> {
  id: string;
  generate(rng: Rng, ctx: { difficulty: number; options: O }): T;
  /** Independent checks against the underlying rules. Empty array = valid. */
  validate(challenge: T): string[];
  /** Exact identity. Two challenges a player would call "the same" must match. */
  fingerprint(challenge: T): string;
  /** Coarse axes (theme, rule, cast…) that should rotate between rounds. */
  tags(challenge: T): string[];
}

export interface ChallengeMeta {
  engine: string;
  seed: string;
  difficulty: number;
  fingerprint: string;
  tags: string[];
  attempts: number;
  createdAt: number;
}

export interface Generated<T> {
  challenge: T;
  meta: ChallengeMeta;
}

const MAX_ATTEMPTS = 80;
const CANDIDATES = 10;
/** Keep looking this long if everything so far is an exact repeat. */
const MAX_CANDIDATES = 60;

/**
 * Pure: (engine, seed, difficulty, options) → challenge. Invalid drafts are
 * thrown away and re-rolled from a derived sub-seed, so a seed always resolves
 * to the same *valid* challenge.
 */
export function buildFromSeed<T, O>(
  engine: ChallengeEngine<T, O>,
  seed: string,
  difficulty: number,
  options: O,
): Generated<T> {
  let lastProblems: string[] = [];
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    let challenge: T;
    try {
      challenge = engine.generate(new Rng(`${engine.id}|${seed}|${attempt}`), { difficulty, options });
    } catch (e) {
      // A draft that paints itself into a corner is just another bad draft.
      lastProblems = [String(e)];
      continue;
    }
    lastProblems = engine.validate(challenge);
    if (lastProblems.length > 0) continue;
    return {
      challenge,
      meta: {
        engine: engine.id,
        seed,
        difficulty,
        fingerprint: hashString(engine.fingerprint(challenge)),
        tags: engine.tags(challenge),
        attempts: attempt + 1,
        createdAt: Date.now(),
      },
    };
  }
  throw new Error(`${engine.id}: no valid challenge for seed "${seed}" (${lastProblems.join('; ')})`);
}

/**
 * Next challenge for a player. Several seeds are drafted and the one that
 * overlaps least with recent history wins, which keeps generation itself pure
 * while still steering away from anything seen lately.
 */
export function nextChallenge<T, O>(
  engine: ChallengeEngine<T, O>,
  args: { difficulty: number; options: O; seed?: string },
): Generated<T> {
  const difficulty = Math.min(10, Math.max(1, Math.round(args.difficulty)));
  if (args.seed) {
    const fixed = buildFromSeed(engine, args.seed, difficulty, args.options);
    rememberChallenge(engine.id, fixed.meta);
    return fixed;
  }
  const history = readHistory(engine.id);
  const seen = new Set(history.fingerprints);
  let best: Generated<T> | null = null;
  let bestScore = Infinity;
  for (let i = 0; i < CANDIDATES || (bestScore >= 1000 && i < MAX_CANDIDATES); i++) {
    const candidate = buildFromSeed(engine, randomSeed(), difficulty, args.options);
    let score = seen.has(candidate.meta.fingerprint) ? 1000 : 0;
    history.tags.forEach((tags, age) => {
      // age 0 = previous round, which matters most.
      for (const tag of candidate.meta.tags) if (tags.includes(tag)) score += 1 / (age + 1);
    });
    if (score < bestScore) {
      best = candidate;
      bestScore = score;
    }
    if (score === 0) break;
  }
  rememberChallenge(engine.id, best!.meta);
  return best!;
}
