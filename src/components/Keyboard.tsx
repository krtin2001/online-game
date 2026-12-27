import { Delete } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { cx } from './ui';

export type KeyState = 'hit' | 'near' | 'miss';
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

/** On-screen letters that also listen to a real keyboard. Avoids the phone keyboard jumping about. */
export function Keyboard({ onKey, onEnter, onDelete, enterLabel = 'Enter', states = {}, disabled, enabledInDialog }: { onKey: (k: string) => void; onEnter: () => void; onDelete: () => void; enterLabel?: string; states?: Record<string, KeyState | undefined>; disabled?: boolean; enabledInDialog?: boolean }) {
  const cb = useRef({ onKey, onEnter, onDelete });
  cb.current = { onKey, onEnter, onDelete };
  useEffect(() => {
    if (disabled) return;
    const handler = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const at = e.target as HTMLElement | null;
      if (at?.closest?.('input,textarea') || (!enabledInDialog && document.querySelector('[role=dialog]'))) return;
      if (e.key === 'Enter') {
        // Enter on a focused button should press that button.
        if (at?.closest?.('button,a')) return;
        e.preventDefault();
        cb.current.onEnter();
      } else if (e.key === 'Backspace') cb.current.onDelete();
      else if (/^[a-z]$/i.test(e.key)) cb.current.onKey(e.key.toLowerCase());
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [disabled, enabledInDialog]);
  // Keep focus off the tapped key, so a physical Enter still submits.
  const press = (f: () => void) => ({ onPointerDown: (e: React.PointerEvent) => e.preventDefault(), onMouseDown: (e: React.MouseEvent) => e.preventDefault(), onClick: f, disabled });
  return (
    <div className="mx-auto w-full max-w-lg select-none" aria-label="Keyboard" role="group">
      {ROWS.map((row, i) => (
        <div key={row} className="mb-1.5 flex justify-center gap-1 sm:gap-1.5">
          {i === 2 && <button {...press(onEnter)} className="min-h-12 flex-[1.7] rounded-xl bg-primary px-1 text-sm font-bold text-on active:brightness-90">{enterLabel}</button>}
          {[...row].map((k) => {
            const st = states[k];
            return <button key={k} {...press(() => onKey(k))} data-key={k} aria-label={st ? `${k}, ${st === 'hit' ? 'in place' : st === 'near' ? 'in the word' : 'not in the word'}` : k}
              className={cx('min-h-12 min-w-0 flex-1 rounded-xl text-lg font-bold uppercase transition-colors active:brightness-90', st === 'hit' ? 'bg-[#1f7a5a] text-white' : st === 'near' ? 'bg-[#ffc45e] text-[#35204d]' : st === 'miss' ? 'bg-line text-mute opacity-60' : 'bg-tint2')}>{k}</button>;
          })}
          {i === 2 && <button {...press(onDelete)} aria-label="Delete" className="grid min-h-12 flex-[1.4] place-items-center rounded-xl bg-tint2 active:brightness-90"><Delete size={20} /></button>}
        </div>
      ))}
    </div>
  );
}

export function LetterRow({ letters, length, className, marks, active }: { letters: string; length: number; className?: string; marks?: KeyState[]; active?: boolean }) {
  return (
    <div className="flex justify-center gap-1.5" aria-label={letters || 'empty row'} role="img">
      {Array.from({ length }, (_, i) => (
        <span key={i} style={marks ? { transitionDelay: `${i * 90}ms` } : undefined}
          className={cx('grid aspect-square w-full max-w-14 place-items-center rounded-2xl border-2 font-display text-2xl uppercase transition-colors duration-200', className,
            marks ? (marks[i] === 'hit' ? 'border-[#1f7a5a] bg-[#1f7a5a] text-white' : marks[i] === 'near' ? 'border-[#ffc45e] bg-[#ffc45e] text-[#35204d]' : 'border-line bg-line text-mute') : active ? (letters[i] ? 'border-primary bg-surface' : 'border-line bg-surface') : 'border-line bg-tint')}>{letters[i] ?? ''}</span>
      ))}
    </div>
  );
}
