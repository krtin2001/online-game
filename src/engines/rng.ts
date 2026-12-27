/**
 * Seeded pseudo-random numbers. Every generator in the app draws from one of
 * these and never from Math.random, so a seed always rebuilds the same content.
 */
function hashSeed(str: string): () => number {
  // xmur3: turns any string into a stream of well-mixed 32-bit integers.
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
}

export class Rng {
  private a: number;
  private b: number;
  private c: number;
  private d: number;

  constructor(readonly seed: string) {
    const next = hashSeed(seed);
    this.a = next();
    this.b = next();
    this.c = next();
    this.d = next();
    for (let i = 0; i < 12; i++) this.float();
  }

  /** sfc32: uniform in [0, 1). */
  float(): number {
    const t = (((this.a + this.b) | 0) + this.d) | 0;
    this.d = (this.d + 1) | 0;
    this.a = this.b ^ (this.b >>> 9);
    this.b = (this.c + (this.c << 3)) | 0;
    this.c = (this.c << 21) | (this.c >>> 11);
    this.c = (this.c + t) | 0;
    return (t >>> 0) / 4294967296;
  }

  /** Inclusive integer range. */
  int(min: number, max: number): number {
    return min + Math.floor(this.float() * (max - min + 1));
  }

  chance(p: number): boolean {
    return this.float() < p;
  }

  pick<T>(list: readonly T[]): T {
    if (list.length === 0) throw new Error('Rng.pick: empty list');
    return list[Math.floor(this.float() * list.length)];
  }

  shuffle<T>(list: readonly T[]): T[] {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.float() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  sample<T>(list: readonly T[], n: number): T[] {
    return this.shuffle(list).slice(0, n);
  }

  weighted<T>(list: readonly T[], weight: (item: T) => number): T {
    const weights = list.map((x) => Math.max(0, weight(x)));
    let roll = this.float() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < list.length; i++) {
      roll -= weights[i];
      if (roll < 0) return list[i];
    }
    return list[list.length - 1];
  }
}

/** The one place real randomness enters: a fresh, short, shareable seed. */
export function randomSeed(): string {
  const bytes = crypto.getRandomValues(new Uint32Array(2));
  return (bytes[0].toString(36) + bytes[1].toString(36)).slice(0, 10);
}

/** Compact, stable identity for a challenge, small enough to keep in history. */
export function hashString(str: string): string {
  const next = hashSeed(str);
  return next().toString(36) + next().toString(36);
}
