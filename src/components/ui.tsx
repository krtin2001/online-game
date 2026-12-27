import { AnimatePresence, motion } from 'framer-motion';
import { Lightbulb, X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { play } from '@/utils/sound';

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

/** A dialog that slides up from the bottom on phones and sits centred on larger screens. */
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current();
      if (e.key !== 'Tab' || !panel.current) return;
      const items = panel.current.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input,select');
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      before?.focus?.({ preventScroll: true });
    };
  }, [open]);
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-[#2a1840]/55" onClick={onClose} />
          <motion.div
            ref={panel} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1}
            className={cx('pb-safe relative flex max-h-[88dvh] w-full flex-col overflow-y-auto overscroll-contain rounded-t-[2rem] bg-surface p-5 outline-none sm:rounded-[2rem] sm:p-7', wide ? 'sm:max-w-2xl' : 'sm:max-w-lg')}
            initial={{ y: 60, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 60, opacity: 0 }} transition={{ type: 'spring', damping: 28, stiffness: 320 }}
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <h2 id={id} className="pt-1.5 text-2xl">{title}</h2>
              <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={20} /></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function ProgressBar({ value, max, className, label }: { value: number; max: number; className?: string; label?: string }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className={cx('h-3 overflow-hidden rounded-full bg-tint2', className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={max} aria-label={label}>
      <motion.div className="h-full rounded-full bg-primary" initial={false} animate={{ width: `${pct}%` }} transition={{ type: 'spring', damping: 26, stiffness: 160 }} />
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-2xl bg-tint2 p-1">
      {options.map((o) => (
        <button key={o.id} role="radio" aria-checked={value === o.id} onClick={() => { play('click'); onChange(o.id); }}
          className={cx('min-h-11 rounded-xl px-2 text-[0.9375rem] font-semibold transition-colors', value === o.id ? 'bg-surface text-ink shadow-sm' : 'text-mute')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Three dots that fill with difficulty. */
export function Dots({ n, of = 3, label }: { n: number; of?: number; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold" title={label}>
      <span className="flex gap-1" aria-hidden="true">{Array.from({ length: of }, (_, i) => <span key={i} className={cx('size-2 rounded-full', i < n ? 'bg-primary' : 'bg-line')} />)}</span>
      {label}
    </span>
  );
}

export function HintButton({ onClick, used, total, disabled }: { onClick: () => void; used: number; total?: number; disabled?: boolean }) {
  return (
    <button className="btn btn-soft" disabled={disabled} onClick={() => { play('open'); onClick(); }}>
      <Lightbulb size={18} /> Hint{total !== undefined ? <span className="num text-mute">{total - used} left</span> : used > 0 ? <span className="num text-mute">{used} used</span> : null}
    </button>
  );
}

/** Story and dialogue text: paragraphs, with *asterisks* for emphasis. */
export function Prose({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cx('space-y-3', className)}>
      {text.split('\n\n').map((p, i) => <p key={i}>{p.split('*').map((part, k) => (k % 2 ? <em key={k}>{part}</em> : part))}</p>)}
    </div>
  );
}

export function Loading({ label = 'Setting up the room' }: { label?: string }) {
  return (
    <div className="grid min-h-[60dvh] place-items-center" role="status">
      <div className="text-center">
        <svg viewBox="0 0 96 96" className="mx-auto w-20" aria-hidden="true">
          <path d="M48 6 92 40H4z" fill="var(--primary)" /><rect x="12" y="38" width="72" height="52" rx="6" fill="var(--pink)" />
          {[[20, 45], [51, 45], [20, 67], [51, 67]].map(([x, y], i) => (
            <motion.rect key={i} x={x} y={y} width="25" height="17" rx="4" animate={{ fill: ['#fff8f1', '#ffd98a', '#fff8f1'] }} transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.18 }} />
          ))}
        </svg>
        <p className="mt-3 font-semibold text-mute">{label}</p>
      </div>
    </div>
  );
}
