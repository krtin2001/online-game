import { Anchor, Bird, Bug, Crown, Eye, Feather, Flame, Gem, Heart, Leaf, Moon, Shell, Star, type LucideIcon, type LucideProps } from 'lucide-react';
import { cx } from '@/components/ui';
import type { Emblem } from '@/data/escape/environments';
import { INKS, MORSE, RUNES } from '@/data/escape/mechanics';
import type { ClueView } from './types';

const EMBLEM: Record<Emblem, LucideIcon> = { crown: Crown, moon: Moon, star: Star, anchor: Anchor, flame: Flame, leaf: Leaf, eye: Eye, feather: Feather, shell: Shell, heart: Heart, bee: Bug, gem: Gem };
export const EmblemIcon = ({ e, ...rest }: { e: Emblem } & LucideProps) => { const I = EMBLEM[e] ?? Bird; return <I {...rest} />; };

/** Drawn, not typed: phones disagree wildly about which symbols they have. */
const MARKS = [
  'M12 4a8 8 0 1 0 .01 0zM12 11v2', 'M16 4a8.5 8.5 0 1 0 0 16A9 9 0 0 1 16 4z', 'M8 4v16M4 8h8M8 13c6-6 11 0 7 7', 'M5 7c5-5 9 1 2 9h13M16 5v15', 'M12 4v16M5 5c0 10 14 10 14 0M8 17h8', 'M7 4v11M17 4v11M7 9h10M12 9v7M12 17a2 2 0 1 0 .01 0z', 'M12 8a4 4 0 1 0 .01 0zM8 4c1 5 7 5 8 0M12 16v5M9 19h6', 'M12 4a5 5 0 1 0 .01 0zM12 14v7M8 18h8',
  'M12 4a8 8 0 1 0 .01 0zM12 4v16M4 12h16', 'M12 3v18M4 7l16 10M20 7 4 17', 'M8 8h8v8H8zM8 8a3 3 0 1 0-3-1M16 8a3 3 0 1 1 3-1M8 16a3 3 0 1 1-3 1M16 16a3 3 0 1 0 3 1', 'M12 4 21 20H3zM12 13v2', 'M12 4a8 8 0 1 0 .01 0zM7 7l10 10M17 7 7 17', 'M4 6v12L20 6v12z', 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM9 12h6', 'M12 3l9 9-9 9-9-9zM12 9l3 3-3 3-3-3z',
];
export function Rune({ r, className }: { r: string; className?: string }) {
  const i = RUNES.indexOf(r);
  return <svg viewBox="0 0 24 24" className={cx('inline-block', className)} fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={`sign ${i + 1}`}><path d={MARKS[i]} /></svg>;
}

const inkHex = (id: string) => INKS.find((k) => k.id === id)!.hex;
const cell = 'grid place-items-center rounded-lg bg-[#fff8f1] font-display';

function Tally({ n }: { n: number }) {
  return (
    <svg viewBox="0 0 100 24" className="h-8 w-28" role="img" aria-label={`${n} marks`} stroke="#35204d" strokeWidth="3" strokeLinecap="round">
      {Array.from({ length: n }, (_, i) => { const group = Math.floor(i / 5), k = i % 5, x = 6 + group * 48; return k === 4 ? <path key={i} d={`M${x - 3} 18 ${x + 31} 6`} /> : <path key={i} d={`M${x + k * 9} 4v16`} />; })}
    </svg>
  );
}

/** A piece of paper with exactly what the player can see on it. */
export function ClueArt({ v }: { v: ClueView }) {
  return <div className="overflow-hidden rounded-2xl bg-[#f7e8c9] p-5 text-[#35204d] shadow-inner">{body(v)}</div>;
}
function body(v: ClueView) {
  switch (v.type) {
    case 'text': return <div className={cx(v.big ? 'space-y-2 text-center font-display text-3xl tracking-wide break-words' : 'space-y-1 text-lg', v.mirrored && '-scale-x-100')}>{v.lines.map((l, i) => <p key={i}>{!v.big && v.lines.length > 3 ? <><strong className="text-xl">{l[0]}</strong>{l.slice(1)}</> : l}</p>)}</div>;
    case 'tally': return <div className="mx-auto w-fit space-y-3">{v.rows.map((r) => <div key={r.rune} className="flex items-center gap-5"><Rune r={r.rune} className="size-10" /><Tally n={r.count} /></div>)}</div>;
    case 'runes': return <div className="flex flex-wrap justify-center gap-3">{v.runes.map((r, i) => <Rune key={i} r={r} className="size-11" />)}</div>;
    case 'legend': return <div className="mx-auto grid max-w-xs grid-cols-3 gap-2">{v.rows.map((r) => <div key={r.rune} className={cx(cell, 'grid-flow-col gap-2 p-2 text-xl')}><Rune r={r.rune} className="size-8" />{r.value}</div>)}</div>;
    case 'inks': return <div className="flex flex-wrap justify-center gap-4">{v.items.map((x) => <span key={x.ink} className="text-center font-display text-5xl" style={{ color: inkHex(x.ink) }}>{x.digit}<span className="block font-sans text-sm font-semibold">{x.ink}</span></span>)}</div>;
    case 'stripes': return <div className="mx-auto flex h-24 max-w-xs overflow-hidden rounded-lg">{v.inks.map((k, i) => <span key={i} className="grid flex-1 place-items-end pb-1 text-sm font-semibold text-white" style={{ background: inkHex(k) }}>{k}</span>)}</div>;
    case 'clock': return (
      <svg viewBox="0 0 100 100" className="mx-auto w-44" role="img" aria-label="A clock face with two hands">
        <circle cx="50" cy="50" r="46" fill="#fff8f1" stroke="#35204d" strokeWidth="4" />
        {Array.from({ length: 12 }, (_, i) => { const a = ((i + 1) * Math.PI) / 6; return <text key={i} x={50 + 36 * Math.sin(a)} y={50 - 36 * Math.cos(a)} textAnchor="middle" dominantBaseline="central" fontSize="10" fontWeight="700" fill="#35204d">{i + 1}</text>; })}
        <path d="M50 50V29" stroke="#7a4fd0" strokeWidth="6" strokeLinecap="round" transform={`rotate(${(v.hour % 12) * 30 + v.minute / 2} 50 50)`} />
        <path d="M50 50V18" stroke="#d9487d" strokeWidth="3.500" strokeLinecap="round" transform={`rotate(${v.minute * 6} 50 50)`} /><circle cx="50" cy="50" r="4" fill="#35204d" />
      </svg>
    );
    case 'spines': return <div className="flex items-end justify-center gap-1.5 border-b-8 border-[#84492e]">{v.numerals.map((n, i) => <span key={i} className="grid w-14 place-items-center rounded-t-md font-serif text-xl font-bold text-white" style={{ height: 110 + ((i * 17) % 30), background: ['#7a4fd0', '#b8396a', '#2f7f79', '#a35a12'][i % 4] }}>{n}</span>)}</div>;
    case 'letters': return <div className="mx-auto grid w-fit grid-cols-4 gap-1.5">{v.cells.map((c, i) => <span key={i} className={cx(cell, 'size-12 text-2xl')}>{c}</span>)}</div>;
    case 'mask': return <div className="mx-auto grid w-fit grid-cols-4 gap-1.5 rounded-xl bg-[#7a4fd0] p-1.5">{v.holes.map((h, i) => <span key={i} role="img" aria-label={h ? 'hole' : 'solid'} className={cx('size-12 rounded-lg', h ? 'bg-[#fff8f1]' : 'bg-[#6a40bf]')} />)}</div>;
    case 'route': return <Route steps={v.steps} />;
    case 'morse': return <div className="flex flex-wrap justify-center gap-x-5 gap-y-3">{v.groups.map((g, i) => <Morse key={i} g={g} big />)}</div>;
    case 'morsechart': return <div className="grid grid-cols-3 gap-x-4 gap-y-1 sm:grid-cols-4">{Object.entries(MORSE).map(([k, g]) => <span key={k} className="flex items-center gap-2"><strong className="w-5 uppercase">{k}</strong><Morse g={g} /></span>)}</div>;
    case 'dots': return <div className="flex flex-wrap justify-center gap-2">{v.tiles.map((t) => <span key={t.dots} className={cx(cell, 'h-20 w-16 content-center gap-1 text-3xl')} aria-label={`${t.letter}, ${t.dots} dots`}>{t.letter}<span className="flex max-w-12 flex-wrap justify-center gap-0.5">{Array.from({ length: t.dots }, (_, i) => <i key={i} className="size-1.5 rounded-full bg-[#d9487d]" />)}</span></span>)}</div>;
    case 'plaques': return <div className="space-y-2">{v.rows.map((r) => <p key={r.name} className="num flex justify-between rounded-lg bg-[#e0a03c] px-4 py-2 font-semibold"><span>{r.name}</span><span>{r.year}</span></p>)}</div>;
  }
}

function Morse({ g, big }: { g: string; big?: boolean }) {
  return <span className="inline-flex items-center gap-1" role="img" aria-label={[...g].map((c) => (c === '−' ? 'dash' : 'dot')).join(' ')}>{[...g].map((c, i) => <i key={i} className={cx('rounded-full bg-[#35204d]', big ? 'h-3' : 'h-1.5', c === '−' ? (big ? 'w-8' : 'w-4') : big ? 'w-3' : 'w-1.5')} />)}</span>;
}

function Route({ steps }: { steps: string }) {
  const D: Record<string, [number, number]> = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
  // Nudge each step slightly so a path that crosses itself stays readable.
  const pts: [number, number][] = [[0, 0]];
  [...steps].forEach((s, i) => { const [x, y] = pts[i]; pts.push([x + D[s][0] + 0.12, y + D[s][1] + 0.12]); });
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const [x0, y0] = [Math.min(...xs) - 0.6, Math.min(...ys) - 0.6];
  const [w, h] = [Math.max(...xs) - x0 + 0.6, Math.max(...ys) - y0 + 0.6];
  return (
    <svg viewBox={`${x0} ${y0} ${w} ${h}`} className="mx-auto max-h-56 w-full" role="img" aria-label={`A route: ${[...steps].map((s) => ({ U: 'up', D: 'down', L: 'left', R: 'right' })[s]).join(', ')}`}>
      <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke="#35204d" strokeWidth=".09" strokeLinejoin="round" strokeLinecap="round" />
      {pts.slice(1).map(([x, y], i) => { const [dx, dy] = D[steps[i]]; const a = (Math.atan2(dy, dx) * 180) / Math.PI; const [px, py] = pts[i]; return <g key={i}><path d="M-.13 -.15 .15 0-.13 .15z" fill="#d9487d" transform={`translate(${(px + x) / 2} ${(py + y) / 2}) rotate(${a})`} /><circle cx={x} cy={y} r=".1" fill="#35204d" /></g>; })}
      <circle cx="0" cy="0" r=".2" fill="#f7e8c9" stroke="#7a4fd0" strokeWidth=".09" />
    </svg>
  );
}
