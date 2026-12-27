import type { Figure, Glyph, ShapeName, Visual } from './types';
import { cx } from '@/components/ui';

export const COLOURS = ['#ec5f94', '#7a4fd0', '#dc8a12', '#1f8f88'];
const TILE = ['transparent', '#f58bb0', '#8a62da', '#e9a63a'];

const PATHS: Record<ShapeName, string> = {
  circle: 'M50 14a36 36 0 1 0 .01 0z',
  square: 'M22 16h56a6 6 0 0 1 6 6v56a6 6 0 0 1-6 6H22a6 6 0 0 1-6-6V22a6 6 0 0 1 6-6z',
  triangle: 'M50 14 88 82H12z',
  diamond: 'M50 8 86 50 50 92 14 50z',
  star: 'M50 8l12.500 27 29.500 3.500-21.800 20.200L76 88 50 73.500 24 88l5.800-29.300L8 38.500 37.500 35z',
  hexagon: 'M50 10l35 20v40L50 90 15 70V30z',
  heart: 'M50 88C-8 48 18 10 50 34 82 10 108 48 50 88z',
  arrow: 'M50 8 86 46H64v44H36V46H14z',
  moon: 'M66 12a40 40 0 1 0 22 58A32 32 0 0 1 66 12z',
};
const NAMES = ['pink', 'purple', 'gold', 'teal'];

export function describe(g: Glyph): string {
  if (g.type === 'tile') return `tile ${g.cells.map((c) => ['blank', 'pink', 'purple', 'gold'][c]).join(' ')}`;
  return `${g.count > 1 ? `${g.count} ` : ''}${g.filled ? 'solid' : 'outlined'} ${NAMES[g.colour]} ${g.shape}${g.rotation % 360 ? ` turned ${g.rotation}°` : ''}`;
}

function Shape({ f, x, y, s }: { f: Figure; x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={PATHS[f.shape]} transform={`rotate(${f.rotation} 50 50)`} fill={f.filled ? COLOURS[f.colour] : `${COLOURS[f.colour]}22`} stroke={COLOURS[f.colour]} strokeWidth={f.filled ? 4 : 9} strokeLinejoin="round" />
    </g>
  );
}

const SPOTS: Record<number, [number, number, number][]> = {
  1: [[10, 10, 0.8]],
  2: [[3, 26, 0.48], [49, 26, 0.48]],
  3: [[28, 3, 0.45], [4, 50, 0.45], [51, 50, 0.45]],
  4: [[4, 4, 0.45], [51, 4, 0.45], [4, 51, 0.45], [51, 51, 0.45]],
};

export function GlyphView({ g, className }: { g: Glyph; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label={describe(g)}>
      {g.type === 'tile'
        ? g.cells.map((c, i) => <rect key={i} x={6 + (i % 3) * 30} y={6 + Math.floor(i / 3) * 30} width="27" height="27" rx="6" fill={TILE[c]} stroke={c ? TILE[c] : 'var(--mute)'} strokeOpacity={c ? 1 : 0.4} strokeWidth="1.500" />)
        : SPOTS[g.count].map(([x, y, s], i) => <Shape key={i} f={g} x={x} y={y} s={s} />)}
    </svg>
  );
}

const Missing = ({ className }: { className?: string }) => <span className={cx('grid place-items-center rounded-2xl border-[3px] border-dashed border-primary font-display text-2xl text-primary', className)} aria-label="missing">?</span>;

/** Draws whatever the puzzle shows. */
export function PuzzleVisual({ v }: { v: Visual }) {
  switch (v.type) {
    case 'none': return null;
    case 'numbers':
      return <div className="num flex flex-wrap items-center justify-center gap-2 sm:gap-3">{v.items.map((n, i) => (n === null ? <Missing key={i} className="h-14 min-w-14 px-3 sm:h-16 sm:min-w-16" /> : <span key={i} className="grid h-14 min-w-14 place-items-center rounded-2xl bg-tint2 px-3 font-display text-2xl sm:h-16 sm:min-w-16 sm:text-3xl">{n}</span>))}</div>;
    case 'glyphs':
      return <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">{v.items.map((g, i) => (g ? <GlyphView key={i} g={g} className="size-[clamp(3.25rem,17vw,5.5rem)] rounded-2xl bg-tint p-1" /> : <Missing key={i} className="size-[clamp(3.25rem,17vw,5.5rem)]" />))}</div>;
    case 'matrix':
      return <div className="mx-auto grid w-full max-w-72 gap-2" style={{ gridTemplateColumns: `repeat(${Math.round(Math.sqrt(v.cells.length))}, minmax(0, 1fr))` }}>{v.cells.map((g, i) => (g ? <GlyphView key={i} g={g} className="aspect-square w-full rounded-2xl bg-tint p-1.5" /> : <Missing key={i} className="aspect-square w-full" />))}</div>;
    case 'grid':
      return <div className="num mx-auto grid w-fit gap-2" style={{ gridTemplateColumns: `repeat(${v.rows[0].length}, auto)` }}>{v.rows.flat().map((n, i) => (n === null ? <Missing key={i} className="h-14 min-w-16 sm:h-16 sm:min-w-20" /> : <span key={i} className="grid h-14 min-w-16 place-items-center rounded-2xl bg-tint2 px-2 font-display text-2xl sm:h-16 sm:min-w-20">{n}</span>))}</div>;
    case 'pyramid':
      return <div className="num space-y-1.5">{v.rows.map((r, i) => <div key={i} className="flex justify-center gap-1.5">{r.map((n, k) => (n === null ? <Missing key={k} className="h-12 w-16 sm:h-14 sm:w-20" /> : <span key={k} className="grid h-12 w-16 place-items-center rounded-2xl bg-tint2 font-display text-xl sm:h-14 sm:w-20">{n}</span>))}</div>)}</div>;
    case 'equations':
      return <div className="num mx-auto w-fit space-y-2 font-display text-2xl">{v.lines.map((l, i) => <p key={i} className="flex min-h-12 items-center justify-center gap-3">{l.map((x, k) => <span key={k} className={x === '?' ? 'text-primary' : ''}>{x.replace(/[★●▲♥◆☾]/g, '$&\uFE0E')}</span>)}</p>)}</div>;
    case 'analogy': {
      const cell = 'size-[clamp(4rem,20vw,5.5rem)] rounded-2xl';
      const Arrow = () => <span className="font-display text-2xl text-mute" aria-label="becomes">→</span>;
      return <div className="space-y-2">{v.pairs.map(([a, b], i) => <div key={i} className="flex items-center justify-center gap-3"><GlyphView g={a} className={cx(cell, 'bg-tint p-1.5')} /><Arrow /><GlyphView g={b} className={cx(cell, 'bg-tint p-1.5')} /></div>)}<div className="flex items-center justify-center gap-3"><GlyphView g={v.from} className={cx(cell, 'bg-tint p-1.5')} /><Arrow /><Missing className={cell} /></div></div>;
    }
    case 'statements':
      return <ul className="space-y-2 text-left text-lg">{v.lines.map((l) => <li key={l} className="rounded-2xl bg-tint px-4 py-2.5">{l}</li>)}</ul>;
  }
}
