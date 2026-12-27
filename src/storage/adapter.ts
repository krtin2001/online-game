/**
 * Everything the app persists goes through this interface. To sync with
 * Supabase (or anything else) later, implement StorageAdapter with a local
 * cache plus background sync and swap the export at the bottom.
 */
export interface StorageAdapter {
  read<T>(key: string, fallback: T): T;
  write<T>(key: string, value: T): void;
  remove(key: string): void;
  clear(): void;
}

const PREFIX = 'playroom:v1:';

class LocalStorageAdapter implements StorageAdapter {
  /** Used when storage is blocked or full (e.g. strict private browsing). */
  private memory = new Map<string, string>();

  read<T>(key: string, fallback: T): T {
    let raw: string | null = this.memory.get(key) ?? null;
    if (raw === null) {
      try {
        raw = localStorage.getItem(PREFIX + key);
      } catch {
        raw = null;
      }
    }
    if (raw === null) return structuredClone(fallback);
    try {
      return JSON.parse(raw) as T;
    } catch {
      return structuredClone(fallback);
    }
  }

  write<T>(key: string, value: T): void {
    const raw = JSON.stringify(value);
    try {
      localStorage.setItem(PREFIX + key, raw);
      this.memory.delete(key);
    } catch {
      this.memory.set(key, raw);
    }
  }

  remove(key: string): void {
    this.memory.delete(key);
    try {
      localStorage.removeItem(PREFIX + key);
    } catch {
      /* nothing stored */
    }
  }

  clear(): void {
    this.memory.clear();
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith(PREFIX))
        .forEach((k) => localStorage.removeItem(k));
    } catch {
      /* nothing stored */
    }
  }
}

export const storage: StorageAdapter = new LocalStorageAdapter();
