import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { storage } from '@/storage/adapter';

/** Counts seconds. Pauses while the tab is hidden, so nobody loses a round to a phone call. */
export function useTimer(running: boolean, onTick?: (elapsed: number) => void) {
  const [elapsed, setElapsed] = useState(0);
  const cb = useRef(onTick);
  cb.current = onTick;
  const value = useRef(0);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      if (document.hidden) return;
      value.current += 1;
      setElapsed(value.current);
      cb.current?.(value.current);
    }, 1000);
    return () => clearInterval(id);
  }, [running]);
  const reset = useCallback((to = 0) => { value.current = to; setElapsed(to); }, []);
  return { elapsed, reset };
}

/** Number keys pick options; ignored while typing. */
export function useNumberKeys(count: number, onPick: (index: number) => void, enabled = true) {
  const cb = useRef(onPick);
  cb.current = onPick;
  useEffect(() => {
    if (!enabled) return;
    const handler = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement)?.closest?.('input,textarea,[role=dialog]')) return;
      const n = Number(e.key);
      if (n >= 1 && n <= count) cb.current(n - 1);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [count, enabled]);
}

/** State that survives a refresh. Used for games in progress. */
export function useSaved<T>(key: string, initial: T): [T, (v: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => storage.read(key, initial));
  const latest = useRef(value);
  const set = useCallback((v: T | ((prev: T) => T)) => {
    const next = typeof v === 'function' ? (v as (p: T) => T)(latest.current) : v;
    latest.current = next;
    storage.write(key, next);
    setValue(next);
  }, [key]);
  return [value, set];
}

/** ?seed=…&d=… from a shared or daily link, consumed once. */
export function useSeedParams() {
  const [params, setParams] = useSearchParams();
  const [initial] = useState(() => ({ seed: params.get('seed')?.slice(0, 40) || undefined, d: Math.min(10, Math.max(1, Number(params.get('d')) || 4)), mode: params.get('mode') }));
  const clear = useCallback(() => setParams({}, { replace: true }), [setParams]);
  return { ...initial, clear };
}

/** New screen, start at the top: after it has rendered, and without a long smooth ride. */
export const toTop = () => requestAnimationFrame(() => { window.scrollTo({ top: 0, behavior: 'instant' }); });

export function useTitle(title: string) {
  useEffect(() => {
    document.title = title === 'The Playroom' ? title : `${title} · The Playroom`;
  }, [title]);
}
